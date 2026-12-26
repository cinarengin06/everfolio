import { localize as l } from "./languages";
import { createContext, useContext, type ReactNode } from "react";
import { Growth } from "./Growth";
import { inferSkills } from "./skills";
import { ProfileRow } from "./ProfileMenu";
import Download from "lucide-react-native/icons/download";
import Chart from "lucide-react-native/icons/chart-no-axes-column";

import Heart from "lucide-react-native/icons/heart";
import Undo2 from "lucide-react-native/icons/undo-2";
import { favoriteKey, isFavorite, setFavorite } from "./favoriteStore";
import { PortfolioCard } from "./PortfolioLibrary";
import Bell from "lucide-react-native/icons/bell";
import { Pressable, Text, View, AppState, Linking, Alert } from "react-native";
import { useState, useEffect, useRef } from "react";
import type { Database, Moment } from "./auth";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button, Sheet, useDesign } from "./design";

import { archive } from "./archive";
import { displayDate } from "./timeline";
type DB = SupabaseClient<Database>;
export function ArchiveButton({
  db,
  rows,
  tr,
  name,
}: {
  db: DB;
  rows: Moment[];
  tr: boolean;
  name: string;
}) {
  const [open, show] = useState(false);
  const { s } = useDesign();
  const { busy, start } = useContext(ArchiveContext);
  return (
    <>
      {!!rows.length && (
        <ProfileRow
          tone={5}
          icon={Download}
          label={l("Arşivi indir", "Download archive")}
          value="ZIP"
          press={() => show(true)}
        />
      )}
      <Sheet
        open={open}
        close={() => {
          show(false);
        }}
      >
        <Text style={s.heading}>
          {name} · {rows.length}
        </Text>
        <Text style={s.body}>
          {l(
            "Tüm yıllardaki erişilebilir anılar, taslaklar ve hazır orijinal ekler bu cihazda ZIP olarak hazırlanır. Arşiv özel bilgiler içerir.",
            "All accessible years, drafts and available original files will be archived locally. This archive contains private information.",
          )}
        </Text>
        <Button
          disabled={busy}
          text={l("ZIP oluştur", "Create ZIP")}
          press={() => {
            show(false);
            start(db, rows, name);
          }}
        />
        <Button text={l("Kapat", "Close")} press={() => show(false)} />
      </Sheet>
    </>
  );
}

export function Collections({
  onHold,
  onPhoto,
  placement,
  covers,
  rows,
  tr,
  db,
  uid,
  view,
}: {
  placement: "bell" | "profile" | "favorites";
  covers?: Record<string, string | number>;
  rows: Moment[];
  tr: boolean;
  db: DB | null;
  uid: string;
  onHold?: (r: Moment) => void;
  onPhoto?: (r: Moment) => void;
  view: (r: Moment) => void;
}) {
  const { s, c } = useDesign();
  const [loading, wait] = useState(false);
  const [panel, open] = useState(""),
    [favorites, set] = useState<Moment[]>([]),
    [failure, fail] = useState(false);
  const [removedFavorite, setRemovedFavorite] = useState<Moment>();
  const [changingFavorite, setChangingFavorite] = useState(false);
  const [favoriteError, setFavoriteError] = useState(false);
  const favoriteLock = useRef(false);

  async function changeFavorite(row: Moment, selected: boolean) {
    if (favoriteLock.current) return;
    favoriteLock.current = true;
    setChangingFavorite(true);
    setFavoriteError(false);
    try {
      await setFavorite(favoriteKey(uid, row.id), selected);
      set((old) => {
        const ids = new Set(old.map((favorite) => favorite.id));
        if (selected) ids.add(row.id);
        else ids.delete(row.id);
        return rows.filter((favorite) => ids.has(favorite.id));
      });
      setRemovedFavorite(selected ? undefined : row);
    } catch {
      setFavoriteError(true);
    } finally {
      favoriteLock.current = false;
      setChangingFavorite(false);
    }
  }
  const [inbox, receive] = useState<
    Database["public"]["Tables"]["activity_inbox"]["Row"][]
  >([]);
  const [reports, queue] = useState<
    { id: string; title: string; reason: string }[] | null
  >(null);
  const [revision, refresh] = useState(0);
  const now = new Date(),
    monthDay =
      String(now.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(now.getDate()).padStart(2, "0");

  const active = rows.filter((r) => r.status === "published");
  const past = active.filter(
    (r) =>
      r.event_date?.slice(5) === monthDay &&
      Number(r.event_date.slice(0, 4)) < now.getFullYear(),
  );
  useEffect(() => {
    if (!db || placement !== "bell") return;
    let live = true;
    async function load() {
      const result = await db!
        .from("activity_inbox")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (live && result.data) receive(result.data);
      if (live && result.error) fail(true);
    }
    void load();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void load();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [db, revision, panel, placement]);
  async function review(target?: string, decision?: string) {
    if (!db) return;
    const { data, error } = await db.rpc("review_publications", {
      target,
      decision,
    });
    if (error) fail(true);
    else queue(data);
  }
  useEffect(() => {
    if (placement !== "favorites") return;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (!active) return [];
        wait(true);
        fail(false);
        return Promise.all(
          rows.map(async (row) => {
            return (await isFavorite(favoriteKey(uid, row.id)))
              ? row
              : undefined;
          }),
        );
      })
      .then((items) => {
        if (active)
          set(items.filter((row): row is Moment => row !== undefined));
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [placement, rows, uid]);

  if (placement === "favorites")
    return (
      <View style={s.stack}>
        {removedFavorite && (
          <View style={s.card}>
            <Text accessibilityLiveRegion="polite" style={s.body}>
              {removedFavorite.title} ·{" "}
              {l("Favoriden çıkarıldı", "Removed from favorites")}
            </Text>
            <Button
              icon={Undo2}
              text={l("Geri al", "Undo")}
              disabled={changingFavorite}
              press={() => void changeFavorite(removedFavorite, true)}
            />
          </View>
        )}
        {favoriteError && (
          <Text accessibilityRole="alert" style={{ color: c.danger }}>
            {l(
              "Favori güncellenemedi. Tekrar dene.",
              "Could not update favorite. Try again.",
            )}
          </Text>
        )}
        {loading ? (
          <Text style={s.meta}>{l("Yükleniyor…", "Loading…")}</Text>
        ) : failure ? (
          <Text style={{ color: c.danger }}>
            {l("Favoriler açılamadı.", "Could not load favorites.")}
          </Text>
        ) : !favorites.length ? (
          <Text style={s.meta}>
            {l("Henüz favori anı yok.", "No favorite memories yet.")}
          </Text>
        ) : (
          favorites.map((row) => (
            <View key={row.id} style={s.card}>
              <PortfolioCard
                title={row.title}
                description={row.description}
                image={covers?.[row.id]}
                meta={displayDate(row.event_date, tr)}
                onPhoto={onPhoto ? () => onPhoto(row) : undefined}
                onHold={onHold ? () => onHold(row) : undefined}
                onOpen={() => view(row)}
              />
              <View style={{ alignItems: "flex-end" }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    l("Favoriden çıkar", "Remove from favorites") +
                    " · " +
                    row.title
                  }
                  disabled={changingFavorite}
                  onPress={() => void changeFavorite(row, false)}
                  style={{
                    width: 44,
                    height: 44,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Heart size={23} color="#F45860" fill="#F45860" />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>
    );
  const names: Record<string, string> = {
    memory: l("Aileye yeni anı eklendi", "New family memory"),
    edit: l("Anı güncellendi", "Memory updated"),
    like: l("Portfolyon beğenildi", "Portfolio liked"),
    dislike: l("Portfolyona olumsuz oy geldi", "Portfolio downvoted"),
  };
  const list = past;
  const titles: Record<string, string> = {
    past: l("Geçmişten bugün", "On this day"),
    summary: l("Gelişim özeti", "Growth summary"),
    inbox: l("Bildirimler", "Notifications"),
  };
  const count = inbox.filter((n) => !n.seen).length + past.length;

  const groups = new Map<string, Moment[]>();
  if (panel === "summary")
    for (const r of active) {
      const facts = r.intelligence?.facts.skills ?? "";
      const text = [r.title, r.description, ...r.tags, facts].join(" ");
      const labels = new Set(inferSkills(text, tr));
      for (const token of facts
        .split(/[,;\n]/)
        .map((t) => t.trim())
        .filter(Boolean))
        if (token.length <= 36 && !inferSkills(token, tr).length)
          labels.add(token);
      for (const label of labels)
        groups.set(label, [...(groups.get(label) ?? []), r]);
    }
  return (
    <>
      {placement === "bell" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={titles.inbox + " " + count}
          onPress={() => {
            open("inbox");
            void review();
          }}
          style={{
            width: 44,
            height: 44,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Bell size={22} color={c.ink} />
          {count > 0 && (
            <Text
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                color: "white",
                backgroundColor: "#CC4147",
                borderRadius: 10,
                paddingHorizontal: 5,
                fontSize: 12,
                overflow: "hidden",
              }}
            >
              {count}
            </Text>
          )}
        </Pressable>
      ) : (
        <>
          <ProfileRow
            tone={0}
            icon={Chart}
            label={titles.summary}
            press={() => open("summary")}
          />
        </>
      )}
      <Sheet open={!!panel} close={() => open("")}>
        <Text style={s.heading}>{titles[panel]}</Text>
        {failure && (
          <Text style={{ color: c.danger }}>
            {l("İşlem tamamlanamadı", "Action failed")}
          </Text>
        )}
        {panel === "inbox" && db ? (
          <>
            {!!past.length && (
              <Button
                text={titles.past + " · " + past.length}
                press={() => open("past")}
              />
            )}
            {inbox.some((n) => !n.seen) && (
              <Button
                text={l("Okundu işaretle", "Mark read")}
                press={async () => {
                  const { error } = await db
                    .from("activity_inbox")
                    .update({ seen: true })
                    .in(
                      "id",
                      inbox.map((n) => n.id),
                    );
                  if (error) fail(true);
                  else refresh((n) => n + 1);
                }}
              />
            )}
            {!inbox.length && !past.length && (
              <Text style={s.meta}>
                {l("Bildirim yok", "No notifications")}
              </Text>
            )}
            {inbox.map((n) => {
              const record = rows.find((r) => r.id === n.moment_id);
              return (
                <View key={n.id} style={s.card}>
                  <Text style={s.label}>
                    {!n.seen ? "● " : ""}
                    {names[n.kind]}
                  </Text>
                  <Text style={s.meta}>
                    {new Date(n.created_at).toLocaleString()}
                  </Text>
                  {record && (
                    <Button
                      text={record.title}
                      press={() => {
                        open("");
                        view(record);
                      }}
                    />
                  )}
                </View>
              );
            })}
            {reports && (
              <Text style={s.heading}>{l("Moderasyon", "Moderation")}</Text>
            )}
            {reports?.map((r, i) => (
              <View key={i} style={s.card}>
                <Text style={s.label}>{r.title}</Text>
                <Text style={s.body}>{r.reason}</Text>
                <Button
                  text={l("Yayını incele", "Inspect publication")}
                  press={() =>
                    void Linking.openURL(
                      "https://cinarengin06.github.io/everfolio/#p/" + r.id,
                    ).catch(() => fail(true))
                  }
                />
                <Button
                  text={l("İncelemeyi kapat", "Dismiss")}
                  press={() => void review(r.id, "dismiss")}
                />
                <Button
                  text={l("Yayını kaldır", "Remove publication")}
                  press={() =>
                    Alert.alert(
                      l("Yayın kaldırılsın mı?", "Remove publication?"),
                      r.title,
                      [
                        { text: l("İptal", "Cancel"), style: "cancel" },
                        {
                          text: l("Kaldır", "Remove"),
                          style: "destructive",
                          onPress: () => void review(r.id, "remove"),
                        },
                      ],
                    )
                  }
                />
              </View>
            ))}
          </>
        ) : panel === "summary" ? (
          <Growth
            rows={active}
            groups={groups}
            view={(r) => {
              open("");
              view(r);
            }}
          />
        ) : (
          <>
            {loading && (
              <Text style={s.meta}>{l("Yükleniyor…", "Loading…")}</Text>
            )}
            {!loading && !list.length && (
              <Text style={s.meta}>
                {l("Henüz kayıt yok.", "No entries yet.")}
              </Text>
            )}
            {list.map((r) => (
              <Button
                key={r.id}
                text={r.title + " · " + displayDate(r.event_date, tr)}
                press={() => {
                  open("");
                  view(r);
                }}
              />
            ))}
          </>
        )}
        <Button text={l("Kapat", "Close")} press={() => open("")} />
      </Sheet>
    </>
  );
}

const ArchiveContext = createContext<{
  busy: boolean;
  start: (db: DB, rows: Moment[], name: string) => void;
}>({ busy: false, start: () => {} });
export function ArchiveProvider({ children }: { children: ReactNode }) {
  const { s, c } = useDesign();
  const [job, setJob] = useState<{
    name: string;
    total: number;
    n: number;
    state: "running" | "ready" | "failed" | "sharing";
  }>();
  const file = useRef<Awaited<ReturnType<typeof archive>> | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      file.current?.dispose();
    };
  }, []);
  function clear() {
    file.current?.dispose();
    file.current = null;
    setJob(undefined);
  }
  async function start(db: DB, rows: Moment[], name: string) {
    if (job) return;
    const base = { name, total: rows.length, n: 0 };
    setJob({ ...base, state: "running" });
    try {
      const result = await archive(db, rows, (n) => {
        if (!alive.current) throw Error();
        setJob({ ...base, n, state: "running" });
      });
      if (!alive.current) {
        result.dispose();
        return;
      }
      file.current = result;
      setJob({ ...base, n: rows.length, state: "ready" });
    } catch {
      if (alive.current) setJob({ ...base, state: "failed" });
    }
  }
  async function share() {
    if (!file.current || job?.state !== "ready") return;
    setJob({ ...job, state: "sharing" });
    try {
      await file.current.share();
      clear();
    } catch {
      setJob(job);
    }
  }
  const percent = job
    ? Math.max(1, Math.min(99, Math.round((job.n * 100) / job.total)))
    : 0;
  return (
    <ArchiveContext.Provider value={{ busy: !!job, start }}>
      {job && (
        <View
          style={{
            marginHorizontal: 16,
            padding: 12,
            gap: 8,
            backgroundColor: c.card,
            borderRadius: 16,
          }}
        >
          <View style={s.between}>
            <Text numberOfLines={1} style={[s.label, { flex: 1 }]}>
              ZIP · {job.name}{" "}
              {job.state === "running"
                ? percent + "%"
                : job.state === "failed"
                  ? l("Hazırlanamadı", "Failed")
                  : "✓"}
            </Text>
            {job.state === "ready" && (
              <Pressable onPress={share} hitSlop={8}>
                <Text style={s.label}>{l("Paylaş", "Share")}</Text>
              </Pressable>
            )}
            {(job.state === "ready" || job.state === "failed") && (
              <Pressable
                accessibilityLabel={l("Kapat", "Close")}
                onPress={clear}
                style={{ paddingHorizontal: 12 }}
              >
                <Text style={s.heading}>×</Text>
              </Pressable>
            )}
          </View>
          {job.state === "running" && (
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 100, now: percent }}
              style={{
                height: 6,
                borderRadius: 4,
                backgroundColor: "#F4764233",
              }}
            >
              <View
                style={{
                  width: `${percent}%`,
                  height: 6,
                  borderRadius: 4,
                  backgroundColor: "#F47642",
                }}
              />
            </View>
          )}
        </View>
      )}
      {children}
    </ArchiveContext.Provider>
  );
}
