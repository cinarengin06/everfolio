import ThumbsUp from "lucide-react-native/icons/thumbs-up";
import ThumbsDown from "lucide-react-native/icons/thumbs-down";
import Pencil from "lucide-react-native/icons/pencil";
import EyeOff from "lucide-react-native/icons/eye-off";
import BookOpen from "lucide-react-native/icons/book-open";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlbumArt } from "./AlbumArt";
import { Cover } from "./Media";
import { portfolioPalettes } from "./exportHtml";
import { useEffect, useState } from "react";
import { Text, View, Pressable, Modal, ScrollView } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  Moment,
  PublishedPortfolio,
  SavedPortfolio,
} from "./auth";
import { Button, Field, useDesign, Loading } from "./design";

function PortfolioCard({
  title,
  description,
  meta,
  theme = 0,
  image,
  onOpen,
}: {
  title: string;
  description: string;
  meta: string;
  theme?: number;
  image?: string | number;
  onOpen: () => void;
}) {
  const { s } = useDesign();
  const palette = portfolioPalettes[theme] ?? portfolioPalettes[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + ", " + meta}
      onPress={onOpen}
      style={({ pressed }) => ({ gap: 12, opacity: pressed ? 0.76 : 1 })}
    >
      <View style={s.row}>
        <View
          style={{
            backgroundColor: palette.cover,
            borderRadius: 14,
            padding: 11,
          }}
        >
          <BookOpen color={palette.ink} size={23} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={s.heading} numberOfLines={2}>
            {title}
          </Text>
          <Text style={s.meta}>{meta}</Text>
        </View>
        <Text style={[s.meta, { fontSize: 24 }]}>›</Text>
      </View>
      {!!description.trim() && (
        <Text style={[s.body, { lineHeight: 23 }]} numberOfLines={4}>
          {description.trim()}
        </Text>
      )}
      {!!image && <Cover category="memory" height={190} uri={image} />}
    </Pressable>
  );
}

export function PortfolioLibrary({
  db,
  publicOnly = false,
  covers = {},
  localBooks,
  studentId,
  uid,
  tr,
  open,
  moments,
}: {
  db: SupabaseClient<Database> | null;
  localBooks: SavedPortfolio[];
  publicOnly?: boolean;
  covers?: Record<string, string | number>;
  studentId: string;
  uid: string;
  tr: boolean;
  open: (portfolio: SavedPortfolio) => void;
  moments: Moment[];
}) {
  const { s, c } = useDesign();
  const [reading, read] = useState<PublishedPortfolio>();
  const close = () => read(undefined);
  const l = (a: string, b: string) => (tr ? a : b);
  const [feed, setFeed] = useState(publicOnly);
  const [mine, setMine] = useState<SavedPortfolio[]>([]);
  const [pages, setPages] = useState<PublishedPortfolio[]>([]);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [scores, setScores] = useState<
    Record<string, { likes: number; dislikes: number }>
  >({});
  const [draft, setDraft] =
    useState<Pick<PublishedPortfolio, "id" | "title" | "description">>();
  const [loading, wait] = useState(true);
  const [removing, setRemoving] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, fail] = useState(false);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    let active = true;
    wait(true);
    setPages([]);
    setMine([]);
    fail(false);
    async function load() {
      if (!uid && !feed) {
        setMine(localBooks.filter((p) => p.student_id === studentId));
        setPages([]);
        return;
      }
      if (!db) throw Error();
      const saved =
        !uid || publicOnly
          ? []
          : (
              await db
                .from("portfolios")
                .select("*")
                .eq("student_id", studentId)
                .order("created_at", { ascending: false })
                .throwOnError()
            ).data;
      const query = db
        .from("published_portfolios")
        .select("*")
        .order("published_at", { ascending: false });
      const published = feed
        ? (await query.limit(50).throwOnError()).data
        : saved.length
          ? (
              await query
                .in(
                  "id",
                  saved.map((p) => p.id),
                )
                .throwOnError()
            ).data
          : [];
      if (feed && saved.length) {
        const missing = saved.filter(
          (book) => !published.some((page) => page.id === book.id),
        );
        if (missing.length) {
          const { data } = await db
            .from("published_portfolios")
            .select("*")
            .in(
              "id",
              missing.map((book) => book.id),
            )
            .throwOnError();
          published.push(...data);
        }
        const ids = new Set(saved.map((book) => book.id));
        published.sort((a, b) => Number(ids.has(b.id)) - Number(ids.has(a.id)));
      }
      if (!active) return;
      setMine(saved);
      setPages(published);
      const own =
        uid && published.length
          ? (
              await db
                .from("portfolio_votes")
                .select("portfolio_id,value")
                .in(
                  "portfolio_id",
                  published.map((p) => p.id),
                )
                .throwOnError()
            ).data
          : [];
      const totals = published.length
        ? await Promise.all(
            published.map(async (p) => {
              const { data } = await db
                .rpc("portfolio_score", { pid: p.id })
                .throwOnError();
              return [p.id, data[0]] as const;
            }),
          )
        : [];
      if (!active) return;
      setVotes(Object.fromEntries(own.map((v) => [v.portfolio_id, v.value])));
      setScores(Object.fromEntries(totals));
    }
    void load()
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [db, studentId, feed, publicOnly, uid, revision, localBooks]);

  async function update(action: () => Promise<unknown>) {
    if (saving) return;
    setSaving(true);
    fail(false);
    try {
      await action();
      setDraft(undefined);
      refresh((n) => n + 1);
    } catch {
      fail(true);
    } finally {
      setSaving(false);
    }
  }
  const footer = [
    s.row,
    { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6, gap: 4 },
  ];
  function reactions(p: PublishedPortfolio) {
    if (!db) return null;
    return ([1, -1] as const).map((value) => {
      const Icon = value === 1 ? ThumbsUp : ThumbsDown;
      const active = votes[p.id] === value;
      const color = active ? c.accent : c.sub;
      const count = scores[p.id]?.[value === 1 ? "likes" : "dislikes"] ?? 0;
      const label =
        value === 1 ? l("Beğen", "Like") : l("Beğenmedim", "Dislike");
      return (
        <Pressable
          key={value}
          accessibilityRole="button"
          accessibilityLabel={label + ", " + count}
          accessibilityState={{ selected: active }}
          disabled={saving || !uid}
          style={({ pressed }) => [
            s.row,
            {
              minHeight: 44,
              paddingHorizontal: 12,
              borderRadius: 22,
              backgroundColor: active || pressed ? c.soft : "transparent",
            },
          ]}
          onPress={() =>
            void update(async () => {
              const table = db.from("portfolio_votes");
              if (votes[p.id] === value)
                await table
                  .delete()
                  .eq("portfolio_id", p.id)
                  .eq("voter_id", uid)
                  .throwOnError();
              else if (votes[p.id])
                await table
                  .update({ value })
                  .eq("portfolio_id", p.id)
                  .eq("voter_id", uid)
                  .throwOnError();
              else
                await table
                  .insert({ portfolio_id: p.id, value })
                  .throwOnError();
            })
          }
        >
          <Icon size={19} color={color} fill={active ? color : "none"} />
          <Text style={[s.label, { color }]}>{count}</Text>
        </Pressable>
      );
    });
  }
  return (
    <View style={s.stack}>
      {!publicOnly && !!db && (
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: "row",
            backgroundColor: c.soft,
            padding: 4,
            borderRadius: 18,
          }}
        >
          {[false, true].map((shared) => {
            const active = feed === shared;
            return (
              <Pressable
                key={String(shared)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (!active) {
                    setDraft(undefined);
                    setRemoving(undefined);
                    setFeed(shared);
                  }
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 14,
                  backgroundColor: active ? c.card : "transparent",
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text
                  style={[
                    s.label,
                    { textAlign: "center", color: active ? c.ink : c.sub },
                  ]}
                >
                  {shared
                    ? l("Paylaşılanlar", "Shared")
                    : l("Benimkiler", "Mine")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {publicOnly && (
        <Text style={s.meta}>
          {l("Oy vermek için giriş yapın.", "Sign in to vote.")}
        </Text>
      )}
      {!publicOnly && !uid && (
        <Text style={s.meta}>
          {l(
            "Demo · Kaydedilenler bu oturumda kalır. Yayınlamak ve oy vermek için giriş yapın.",
            "Demo · Saved for this session. Sign in to publish or vote.",
          )}
        </Text>
      )}
      {error && (
        <View style={s.stack}>
          <Text accessibilityRole="alert" style={s.body}>
            {l(
              "Portfolyo işlemi tamamlanamadı.",
              "Portfolio operation failed.",
            )}
          </Text>
          <Button
            text={l("Yenile", "Refresh")}
            press={() => refresh((n) => n + 1)}
          />
        </View>
      )}
      {loading && <Loading label={l("Yükleniyor…", "Loading…")} />}
      {!loading &&
        !feed &&
        mine.map((p) => {
          const page = pages.find((x) => x.id === p.id);
          const excerpts = p.settings.ids
            .flatMap((id) => {
              const m = moments.find(
                (x) => x.id === id && x.status === "published",
              );
              if (!m) return [];
              const edit = p.settings.edits[id];
              return [
                [
                  edit?.title ?? m.title,
                  m.event_date,
                  edit?.description ?? m.description,
                  m.tags.map((t) => "#" + t).join(" "),
                ]
                  .filter(Boolean)
                  .join("\n"),
              ];
            })
            .join("\n\n");
          return (
            <View style={s.card} key={p.id}>
              <PortfolioCard
                title={p.title}
                description={page?.description || excerpts}
                theme={p.settings.theme}
                image={
                  p.settings.photos ? covers[p.settings.ids[0]] : undefined
                }
                meta={[
                  p.settings.ids.length + " " + l("anı", "entries"),
                  page ? l("Herkese açık", "Public") : l("Özel", "Private"),
                ].join(" · ")}
                onOpen={() => open(p)}
              />
              {!!uid &&
                db &&
                (page ? (
                  <View style={footer}>
                    {reactions(page)}
                    <View style={{ flex: 1 }} />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={l(
                        "Yayını düzenle",
                        "Edit publication",
                      )}
                      disabled={saving}
                      onPress={() => setDraft({ ...page })}
                      style={({ pressed }) => ({
                        padding: 12,
                        borderRadius: 22,
                        backgroundColor: pressed ? c.soft : "transparent",
                      })}
                    >
                      <Pencil size={19} color={c.sub} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={l("Yayını kaldır", "Unpublish")}
                      disabled={saving}
                      onPress={() => setRemoving(p.id)}
                      style={({ pressed }) => ({
                        padding: 12,
                        borderRadius: 22,
                        backgroundColor: pressed ? c.soft : "transparent",
                      })}
                    >
                      <EyeOff size={19} color={c.sub} />
                    </Pressable>
                  </View>
                ) : (
                  <Button
                    disabled={saving}
                    text={l("Herkese açık yap", "Make public")}
                    press={() =>
                      setDraft({
                        id: p.id,
                        title: p.title,
                        description: excerpts.slice(0, 4000),
                      })
                    }
                  />
                ))}
              {db && page && removing === p.id && (
                <View style={s.stack}>
                  <Text style={s.body}>
                    {l(
                      "Yayın ve aldığı oylar kaldırılsın mı? Portfolyon sende kalacak.",
                      "Remove the publication and its votes? Your portfolio will remain private.",
                    )}
                  </Text>
                  <View style={s.wrap}>
                    <Button
                      disabled={saving}
                      text={l("İptal", "Cancel")}
                      press={() => setRemoving(undefined)}
                    />
                    <Button
                      disabled={saving}
                      text={l("Yayını kaldır", "Unpublish")}
                      press={() =>
                        void update(async () => {
                          await db
                            .from("published_portfolios")
                            .delete()
                            .eq("id", p.id)
                            .throwOnError();
                          setRemoving(undefined);
                        })
                      }
                    />
                  </View>
                </View>
              )}
              {db && draft?.id === p.id && (
                <>
                  <Text style={s.body}>
                    {l(
                      "Yalnızca aşağıdaki metin herkese görünür. Fotoğraflar ve dosyalar gizli kalır. Kişisel bilgileri kontrol edin.",
                      "Only this text is public. Photos and files stay private. Review personal information.",
                    )}
                  </Text>
                  <Field
                    label={l("Herkese açık başlık", "Public title")}
                    value={draft.title}
                    maxLength={120}
                    onChangeText={(title) => setDraft({ ...draft, title })}
                  />
                  <Field
                    label={l("Herkese açık tanıtım", "Public introduction")}
                    value={draft.description}
                    multiline
                    maxLength={4000}
                    onChangeText={(description) =>
                      setDraft({ ...draft, description })
                    }
                  />
                  {excerpts.length > 4000 && (
                    <Text style={s.meta}>
                      {l(
                        "Metin 4000 karakterle sınırlı. Sonunu kontrol edin.",
                        "Text limited to 4000 characters. Check the ending.",
                      )}
                    </Text>
                  )}
                  <Button
                    text={l("Anılardan yeniden doldur", "Refresh from entries")}
                    press={() =>
                      setDraft({
                        ...draft,
                        description: excerpts.slice(0, 4000),
                      })
                    }
                  />
                  <Button
                    text={l("Vazgeç", "Cancel")}
                    press={() => setDraft(undefined)}
                  />
                  <Button
                    primary
                    disabled={
                      saving || !draft.title.trim() || !draft.description.trim()
                    }
                    text={l("Herkese açık yayınla", "Publish publicly")}
                    press={() =>
                      void update(async () => {
                        const table = db.from("published_portfolios");
                        const values = {
                          title: draft.title.trim(),
                          description: draft.description.trim(),
                        };
                        await (
                          page
                            ? table.update(values).eq("id", p.id)
                            : table.insert({ id: p.id, ...values })
                        ).throwOnError();
                      })
                    }
                  />
                </>
              )}
            </View>
          );
        })}
      {!loading &&
        feed &&
        db &&
        pages.map((p) => (
          <View style={s.card} key={p.id}>
            <PortfolioCard
              title={p.title}
              description={p.description}
              theme={mine.find((book) => book.id === p.id)?.settings.theme ?? 0}
              meta={[
                mine.some((book) => book.id === p.id)
                  ? l("Portfolyom", "My portfolio")
                  : l("Herkese açık", "Public"),
                new Date(p.published_at).toLocaleDateString(
                  tr ? "tr-TR" : "en-US",
                ),
              ].join(" · ")}
              onOpen={() => read(p)}
            />
            <View style={footer}>{reactions(p)}</View>
          </View>
        ))}
      {reading && (
        <Modal visible animationType="slide" onRequestClose={close}>
          <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
            <View
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                alignItems: "flex-start",
              }}
            >
              <Button text={l("‹ Paylaşılanlar", "‹ Shared")} press={close} />
            </View>
            <ScrollView
              contentContainerStyle={{
                width: "100%",
                maxWidth: 600,
                alignSelf: "center",
                padding: 16,
                paddingBottom: 48,
                gap: 16,
              }}
            >
              <View style={[s.card, { backgroundColor: c.soft, padding: 24 }]}>
                <Text style={[s.meta, { color: c.accent }]}>
                  EVERFOLIO ·{" "}
                  {new Date(reading.published_at).toLocaleDateString(
                    tr ? "tr-TR" : "en-US",
                  )}
                </Text>
                <Text style={s.title}>{reading.title}</Text>
              </View>
              {reading.description
                .split(/\n\s*\n/)
                .filter((part) => part.trim())
                .map((part, index) => {
                  const [heading, ...body] = part.trim().split("\n");
                  return (
                    <View key={index} style={s.card}>
                      {body.length > 0 && (
                        <Text style={s.heading}>{heading}</Text>
                      )}
                      <Text selectable style={s.body}>
                        {body.length ? body.join("\n") : heading}
                      </Text>
                    </View>
                  );
                })}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
      {!loading && !error && (feed ? !pages.length : !mine.length) && (
        <View style={s.card}>
          <AlbumArt />
          <Text style={[s.meta, { textAlign: "center" }]}>
            {l("Henüz portfolyo yok.", "No portfolios yet.")}
          </Text>
        </View>
      )}
    </View>
  );
}
