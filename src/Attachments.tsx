import { Preview } from "./Media";
import { useDesign, Button } from "./design";
import { useEffect, useState } from "react";
import { Text, View, Pressable, Linking, Platform } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import * as Sharing from "expo-sharing";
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
export const fileExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/flac": "flac",
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
};
export function Attachments({
  db,
  students,
  hasCover = false,
  moment,
}: {
  hasCover?: boolean;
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
  const [sharing, setSharing] = useState(false);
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
        .order("storage_key")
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
  useEffect(() => {
    if (moment) void load();
  }, [moment?.id, db]);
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
  async function share(item: Entry) {
    if (sharing) return;
    setSharing(true);
    fail(false);
    const folder = new Directory(
      Paths.cache,
      "everfolio-share-" + randomUUID(),
    );
    try {
      const { data } = await db.storage
        .from("everfolio")
        .createSignedUrl(item.storage_key, 60);
      if (!data) throw Error("unavailable");
      const extension = fileExtensions[item.mime] ?? "bin";
      folder.create();
      const file = await File.downloadFileAsync(
        data.signedUrl,
        new File(folder, "Everfolio." + extension),
      );
      await Sharing.shareAsync(file.uri, { mimeType: item.mime });
    } catch {
      fail(true);
    } finally {
      try {
        if (folder.exists) folder.delete();
      } finally {
        setSharing(false);
      }
    }
  }
  const coverId = hasCover
    ? rows
        ?.filter((r) => r.status === "ready" && r.mime.startsWith("image/"))
        .slice(-1)[0]?.id
    : undefined;
  return (
    <View style={s.stack}>
      <Pressable
        accessibilityRole="button"
        style={[s.card, { paddingVertical: 14 }]}
        onPress={() => (rows ? set(undefined) : load())}
      >
        <Text style={s.label}>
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
        <View key={item.id} style={s.card}>
          {item.id !== coverId && urls[item.id] && (
            <Preview uri={urls[item.id]} name={item.title} mime={item.mime} />
          )}
          <Text style={s.body}>
            {item.title} · {(item.bytes / 1e6).toFixed(2)} MB
          </Text>
          {item.status === "ready" ? (
            <>
              <View style={s.wrap}>
                <Button
                  text={l("Orijinali indir", "Download original")}
                  press={() => void download(item)}
                />
                {Platform.OS !== "web" && (
                  <Button
                    primary
                    disabled={sharing}
                    text={l("Dosyayı paylaş", "Share file")}
                    press={() => void share(item)}
                  />
                )}
              </View>
            </>
          ) : (
            <Text style={s.body}>
              {item.status === "rejected"
                ? l("Reddedildi", "Rejected")
                : l("Ek hazır değil", "File unavailable")}
            </Text>
          )}
        </View>
      ))}
      {error && (
        <Text accessibilityRole="alert" style={[s.body, { color: c.danger }]}>
          {l("Dosyaya erişilemedi.", "File unavailable.")}
        </Text>
      )}
    </View>
  );
}
