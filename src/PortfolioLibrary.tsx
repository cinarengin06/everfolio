import { AlbumArt } from "./AlbumArt";
import { Cover } from "./Media";
import { portfolioPalettes } from "./exportHtml";
import { useEffect, useState } from "react";
import { Text, View, Pressable } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  Moment,
  PublishedPortfolio,
  SavedPortfolio,
} from "./auth";
import { Button, Field, useDesign, Loading } from "./design";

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
  const { s } = useDesign();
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
        feed && uid && published.length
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
  return (
    <View style={s.stack}>
      <View style={s.wrap}>
        {!publicOnly && (
          <Button
            text={l("Portfolyolarım", "My portfolios")}
            primary={!feed}
            press={() => {
              setFeed(false);
              setDraft(undefined);
            }}
          />
        )}
        {!!db && (
          <Button
            text={l("Herkese Açık Portfolyolar", "Public portfolios")}
            primary={feed}
            press={() => {
              setFeed(true);
              setDraft(undefined);
            }}
          />
        )}
      </View>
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
              <Pressable
                accessibilityRole="button"
                onPress={() => open(p)}
                style={[
                  s.row,
                  {
                    backgroundColor: portfolioPalettes[p.settings.theme]?.cover,
                    padding: 12,
                    borderRadius: 16,
                  },
                ]}
              >
                <View style={{ width: "30%" }}>
                  <Cover
                    category="memory"
                    height={85}
                    uri={
                      p.settings.photos ? covers[p.settings.ids[0]] : undefined
                    }
                  />
                </View>
                <Text
                  style={[
                    s.heading,
                    {
                      flex: 1,
                      color: portfolioPalettes[p.settings.theme]?.ink,
                    },
                  ]}
                >
                  {p.title}
                </Text>
              </Pressable>
              <Text style={s.meta}>
                {p.settings.ids.length} {l("anı", "entries")} ·{" "}
                {page ? l("Herkese açık", "Public") : l("Özel", "Private")}
                {page
                  ? "   👍 " +
                    (scores[p.id]?.likes ?? 0) +
                    "   👎 " +
                    (scores[p.id]?.dislikes ?? 0)
                  : ""}
              </Text>
              <View style={s.wrap}>
                <Button
                  text={l("Sunumu aç", "Open presentation")}
                  press={() => open(p)}
                />
                {!!uid && db && (
                  <>
                    <Button
                      disabled={saving}
                      text={
                        page
                          ? l("Yayını kaldır", "Unpublish")
                          : l("Herkese açık yap", "Make public")
                      }
                      press={() => {
                        if (page)
                          void update(async () => {
                            await db
                              .from("published_portfolios")
                              .delete()
                              .eq("id", p.id)
                              .throwOnError();
                          });
                        else
                          setDraft({
                            id: p.id,
                            title: p.title,
                            description: excerpts.slice(0, 4000),
                          });
                      }}
                    />
                    {page && (
                      <Button
                        text={l("Yayını düzenle", "Edit publication")}
                        press={() => setDraft({ ...page })}
                      />
                    )}
                  </>
                )}
              </View>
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
          <View
            style={[s.card, { borderTopWidth: 4, borderTopColor: "#FFB27D" }]}
            key={p.id}
          >
            {mine.some((book) => book.id === p.id) && (
              <Text style={s.meta}>{l("Portfolyom", "My portfolio")}</Text>
            )}
            <Text style={s.heading}>{p.title}</Text>
            <Text style={s.body}>{p.description}</Text>
            <View style={s.wrap}>
              {([1, -1] as const).map((value) => (
                <Button
                  key={value}
                  disabled={saving || !uid}
                  primary={votes[p.id] === value}
                  text={
                    (value === 1
                      ? l("👍 Beğen", "👍 Like")
                      : l("👎 Beğenmedim", "👎 Dislike")) +
                    " · " +
                    (scores[p.id]?.[value === 1 ? "likes" : "dislikes"] ?? 0)
                  }
                  press={() =>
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
                />
              ))}
            </View>
          </View>
        ))}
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
