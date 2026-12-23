import { inferSkills } from "./skills";
import { ProfileRow } from "./ProfileMenu";
import Download from "lucide-react-native/icons/download";
import Chart from "lucide-react-native/icons/chart-no-axes-column";
import Messages from "lucide-react-native/icons/messages-square";
import Heart from "lucide-react-native/icons/heart";
import Undo2 from "lucide-react-native/icons/undo-2";
import { favoriteKey, isFavorite, setFavorite } from "./favoriteStore";
import { PortfolioCard } from "./PortfolioLibrary";
import Bell from "lucide-react-native/icons/bell";
import { Pressable } from "react-native";
import { useState, useEffect, useRef } from "react";
import { Text, View, AppState, Linking, Alert } from "react-native";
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
  const [open, show] = useState(false),
    [n, progress] = useState(-1),
    [failed, fail] = useState(false);
  const { s } = useDesign();
  const busy = n >= 0;
  return (
    <>
      {!!rows.length && (
        <ProfileRow
          tone={5}
          icon={Download}
          label={tr ? "Arşivi indir" : "Download archive"}
          value="ZIP"
          press={() => show(true)}
        />
      )}
      <Sheet
        open={open}
        close={() => {
          if (!busy) show(false);
        }}
      >
        <Text style={s.heading}>
          {name} · {rows.length}
        </Text>
        <Text style={s.body}>
          {tr
            ? "Tüm yıllardaki erişilebilir anılar, taslaklar ve hazır orijinal ekler bu cihazda ZIP olarak hazırlanır. Arşiv özel bilgiler içerir."
            : "All accessible years, drafts and available original files will be archived locally. This archive contains private information."}
        </Text>
        {failed && (
          <Text style={s.body}>
            {tr
              ? "Arşiv hazırlanamadı. Depolama alanını ve bağlantıyı kontrol et."
              : "Check free space and connection."}
          </Text>
        )}
        <Button
          disabled={busy}
          text={
            busy ? n + " / " + rows.length : tr ? "ZIP oluştur" : "Create ZIP"
          }
          press={async () => {
            progress(0);
            fail(false);
            try {
              await archive(db, rows, progress);
              show(false);
            } catch {
              fail(true);
            } finally {
              progress(-1);
            }
          }}
        />
        <Button
          disabled={busy}
          text={tr ? "Kapat" : "Close"}
          press={() => show(false)}
        />
      </Sheet>
    </>
  );
}

export function Collections({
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
  onPhoto?: (r: Moment) => void;
  view: (r: Moment) => void;
}) {
  const { s, c } = useDesign();
  const l = (a: string, b: string) => (tr ? a : b);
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
  const [skill, chooseSkill] = useState("");
  const active = rows.filter((r) => r.status === "published");
  const past = active.filter(
    (r) =>
      r.event_date?.slice(5) === monthDay &&
      Number(r.event_date.slice(0, 4)) < now.getFullYear(),
  );
  const family = active.filter(
    (r) => db && "created_by" in r && r.created_by !== uid,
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
    wait(true);
    fail(false);
    void Promise.all(
      rows.map(async (row) => {
        return (await isFavorite(favoriteKey(uid, row.id))) ? row : undefined;
      }),
    )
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
  const list = panel === "family" ? family : past;
  const titles: Record<string, string> = {
    family: l("Aileden", "Family"),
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
          {db && (
            <ProfileRow
              tone={3}
              icon={Messages}
              label={titles.family}
              press={() => open("family")}
            />
          )}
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
          <>
            <Text style={s.body}>
              {[
                ["project", "proje", "projects"],
                ["memory", "anı", "memories"],
                ["certificate", "sertifika", "certificates"],
                ["activity", "etkinlik", "activities"],
                ["achievement", "başarı", "achievements"],
              ]
                .flatMap(([key, a, b]) => {
                  const n = active.filter((r) => r.category === key).length;
                  return n ? [n + " " + l(a, b)] : [];
                })
                .join(" · ") || l("Henüz kayıt yok.", "No entries yet.")}
            </Text>
            <Text style={s.heading}>
              {l("Beceriler ve ilgi alanları", "Skills and interests")}
            </Text>
            <View style={s.wrap}>
              <Text style={s.meta}>
                {l(
                  "Anılardan önerilen bir alana dokunarak ilgili kayıtları açabilirsin.",
                  "Tap a suggested topic to see related memories.",
                )}
              </Text>
              {Array.from(groups)
                .sort((a, b) => b[1].length - a[1].length)
                .map(([name, items]) => (
                  <Button
                    key={name}
                    primary={skill === name}
                    text={name + " · " + items.length}
                    press={() => chooseSkill(name === skill ? "" : name)}
                  />
                ))}
            </View>
            {(groups.get(skill) ?? active).map((r) => (
              <Button
                key={r.id}
                text={r.title}
                press={() => {
                  open("");
                  view(r);
                }}
              />
            ))}
          </>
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
