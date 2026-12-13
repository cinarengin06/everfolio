import { Preview } from "./Media";
import { useDesign } from "./design";
import { useState } from "react";
import { Text, View, Pressable, Linking } from "react-native";
import { useTranslation } from "react-i18next";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Student } from "./auth";
type Entry = {
  title: string;
  id: string;
  status: string;
  storage_key: string;
  mime: string;
  bytes: number;
};
export function Attachments({
  db,
  students,
  moment,
}: {
  db: SupabaseClient<Database>;
  students: Student[];
  moment?: { id: string; title: string };
}) {
  const { i18n } = useTranslation();
  const l = (tr: string, en: string) => (i18n.language === "tr" ? tr : en);
  const { s, c } = useDesign();
  const [urls, update] = useState<Record<string, string>>({});
  const [rows, set] = useState<Entry[]>();
  const [error, fail] = useState(false);
  async function load() {
    fail(false);
    try {
      const { data: m } = moment
        ? { data: [moment] }
        : await db
            .from("moments")
            .select("id,title")
            .in(
              "student_id",
              students.map((x) => x.id),
            )
            .order("created_at", { ascending: false })
            .limit(20)
            .throwOnError();
      if (!m.length) {
        set([]);
        return;
      }
      const { data: a } = await db
        .from("assets")
        .select("id,moment_id,status,storage_key,mime,bytes")
        .in(
          "moment_id",
          m.map((x) => x.id),
        )
        .in("status", ["ready", "rejected", "quarantine"])
        .throwOnError();
      if (moment) {
        const pairs = await Promise.all(
          a
            .filter((x) => x.status === "ready")
            .map(async (x) => [
              x.id,
              (
                await db.storage
                  .from("everfolio")
                  .createSignedUrl(x.storage_key, 180)
              ).data?.signedUrl,
            ]),
        );
        update(Object.fromEntries(pairs));
      }
      set(
        m.flatMap((x) =>
          a
            .filter((y) => y.moment_id === x.id)
            .map((y) => ({ ...y, title: x.title })),
        ),
      );
    } catch {
      set(undefined);
      fail(true);
    }
  }
  async function download(item: Entry) {
    try {
      const { data, error } = await db.storage
        .from("everfolio")
        .createSignedUrl(item.storage_key, 60, { download: true });
      if (error) throw error;
      await Linking.openURL(data.signedUrl);
    } catch {
      fail(true);
    }
  }
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        style={{ paddingVertical: 14 }}
        onPress={() => (rows ? set(undefined) : load())}
      >
        <Text style={{ color: c.ink, fontWeight: "600" }}>
          {rows
            ? l("Ekleri kapat", "Hide files")
            : moment
              ? l("Ekleri göster", "Show files")
              : l("Son 20 kaydın ekleri", "Files from the last 20 entries")}
        </Text>
      </Pressable>
      {rows?.length === 0 && (
        <Text style={s.body}>{l("Henüz ek yok.", "No attachments yet.")}</Text>
      )}
      {rows?.map((item) => (
        <View key={item.id} style={{ paddingVertical: 8, gap: 4 }}>
          {urls[item.id] && (
            <Preview uri={urls[item.id]} name={item.title} mime={item.mime} />
          )}
          <Text style={s.body}>
            {item.title} · {(item.bytes / 1e6).toFixed(2)} MB
          </Text>
          {item.status === "ready" ? (
            <Pressable
              accessibilityRole="button"
              style={{ paddingVertical: 12 }}
              onPress={() => download(item)}
            >
              <Text style={{ color: c.ink }}>
                {l("Orijinali indir", "Download original")}
              </Text>
            </Pressable>
          ) : (
            <Text style={s.body}>
              {item.status === "rejected"
                ? l("Reddedildi", "Rejected")
                : l("Tarama bekliyor", "Pending scan")}
            </Text>
          )}
        </View>
      ))}
      {error && (
        <Text accessibilityRole="alert">
          {l("Dosyaya erişilemedi.", "File unavailable.")}
        </Text>
      )}
    </View>
  );
}
