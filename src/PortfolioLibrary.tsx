import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  Moment,
  PublishedPortfolio,
  SavedPortfolio,
} from "./auth";
import { Button, Field, useDesign } from "./design";

export function PortfolioLibrary({
  db,
  studentId,
  uid,
  tr,
  open,
  moments,
}: {
  db: SupabaseClient<Database>;
  studentId: string;
  uid: string;
  tr: boolean;
  open: (portfolio: SavedPortfolio) => void;
  moments: Moment[];
}) {
  const { s } = useDesign();
  const l = (a: string, b: string) => (tr ? a : b);
  const [feed, setFeed] = useState(!uid);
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
    fail(false);
    async function load() {
      const saved = feed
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
      const totals = feed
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
      setMine(saved);
      setPages(published);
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
  }, [db, studentId, feed, uid, revision]);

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
        {!!uid && (
          <Button
            text={l("Portfolyolarım", "My portfolios")}
            primary={!feed}
            press={() => {
              setFeed(false);
              setDraft(undefined);
            }}
          />
        )}
        <Button
          text={l("Herkese Açık Portfolyolar", "Public portfolios")}
          primary={feed}
          press={() => {
            setFeed(true);
            setDraft(undefined);
          }}
        />
      </View>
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
      {loading && <Text style={s.meta}>{l("Yükleniyor…", "Loading…")}</Text>}
      {!loading &&
        !feed &&
        mine.map((p) => {
          const page = pages.find((x) => x.id === p.id);
          return (
            <View style={s.card} key={p.id}>
              <Text style={s.heading}>{p.title}</Text>
              <View style={s.wrap}>
                <Button text={l("Aç", "Open")} press={() => open(p)} />
                <Button
                  disabled={saving}
                  text={
                    page
                      ? l("Yayını kaldır", "Unpublish")
                      : l("Herkese aç", "Publish")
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
                    else setDraft({ id: p.id, title: "", description: "" });
                  }}
                />
              </View>
              {draft?.id === p.id && (
                <>
                  <Text style={s.body}>
                    {l(
                      "Aşağıdaki başlık ve tanıtım herkese görünür. Çocuğun kişisel bilgilerini eklemeden önce metni gözden geçir.",
                      "The title and introduction below are public. Review the text for your child’s personal information.",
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
                  <Button
                    text={l(
                      "Seçili anıların metnini ekle",
                      "Add selected memory text",
                    )}
                    press={() => {
                      const excerpts = p.settings.ids.flatMap((id) => {
                        const moment = moments.find(
                          (entry) =>
                            entry.id === id && entry.status === "published",
                        );
                        if (!moment) return [];
                        const edit = p.settings.edits[id];
                        return [
                          [
                            edit?.title ?? moment.title,
                            edit?.description ?? moment.description,
                          ]
                            .filter(Boolean)
                            .join("\n"),
                        ];
                      });
                      setDraft({
                        ...draft,
                        description: [draft.description, ...excerpts]
                          .filter(Boolean)
                          .join("\n\n")
                          .slice(0, 4000),
                      });
                    }}
                  />
                  <Button
                    primary
                    disabled={
                      saving || !draft.title.trim() || !draft.description.trim()
                    }
                    text={l("Herkese açık yayınla", "Publish publicly")}
                    press={() =>
                      void update(async () => {
                        await db
                          .from("published_portfolios")
                          .insert({
                            id: p.id,
                            title: draft.title.trim(),
                            description: draft.description.trim(),
                          })
                          .throwOnError();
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
        pages.map((p) => (
          <View style={s.card} key={p.id}>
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
                      ? l("Beğen", "Like")
                      : l("Beğenme", "Dislike")) +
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
        <Text style={s.meta}>
          {l("Henüz portfolyo yok.", "No portfolios yet.")}
        </Text>
      )}
    </View>
  );
}
