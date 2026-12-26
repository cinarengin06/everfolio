import { localize as l } from "./languages";
import { AttachmentGallery } from "./AttachmentGallery";
import Download from "lucide-react-native/icons/download";
import { StoryPhoto, Preview } from "./Media";
import { useDesign, Button } from "./design";
import { useEffectEvent, useEffect, useState } from "react";
import {
  Text,
  View,
  Linking,
  Pressable,
  ActivityIndicator,
} from "react-native";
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
  fallback,
  moment,
}: {
  fallback?: React.ReactNode;
  db: SupabaseClient<Database>;
  students: Student[];
  moment?: { id: string; title: string };
}) {
  useTranslation();
  const { s, c } = useDesign();
  const [urls, update] = useState<Record<string, string>>({});
  const [rows, set] = useState<Entry[]>();
  const [error, fail] = useState(false);
  const [downloading, setDownloading] = useState<string>();
  async function load(active = () => true) {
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
      if (!active()) return;
      fail(false);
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
                  .createSignedUrl(x.storage_key, 3600)
              ).data?.signedUrl,
            ]),
        );
        if (active()) update(Object.fromEntries(pairs));
      }
      if (active())
        set(
          m.flatMap((x) =>
            a
              .filter((y) => y.moment_id === x.id)
              .map((y) => ({ ...y, title: x.title })),
          ),
        );
    } catch {
      if (!active()) return;
      set(undefined);
      fail(true);
    }
  }
  const loadOnOpen = useEffectEvent(load);
  const momentId = moment?.id;
  useEffect(() => {
    let live = true;
    if (momentId)
      void Promise.resolve().then(() => {
        if (live) return loadOnOpen(() => live);
      });
    return () => {
      live = false;
    };
  }, [momentId, db]);
  async function download(item: Entry) {
    if (downloading) return;
    setDownloading(item.id);
    fail(false);
    try {
      const { data, error } = await db.storage
        .from("everfolio")
        .createSignedUrl(item.storage_key, 60, { download: true });
      if (error) throw error;
      await Linking.openURL(data.signedUrl);
    } catch {
      fail(true);
    } finally {
      setDownloading(undefined);
    }
  }
  const photos = rows?.flatMap((item) =>
    item.status === "ready" && item.mime.startsWith("image/") && urls[item.id]
      ? [urls[item.id]]
      : [],
  );
  if (!rows?.length && !error) return <>{fallback}</>;
  return (
    <View style={s.stack}>
      {!rows?.length && fallback}
      <AttachmentGallery>
        {rows?.map((item) => {
          const uri = urls[item.id];
          const photo = !!uri && item.mime.startsWith("image/");
          const ready = item.status === "ready";
          const control = ready && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={l("Orijinali indir", "Download original")}
              disabled={!!downloading}
              onPress={() => void download(item)}
              style={({ pressed }) => [
                {
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.65 : 1,
                },
                photo
                  ? {
                      position: "absolute",
                      right: 10,
                      top: 10,
                      backgroundColor: "#091829B8",
                    }
                  : { backgroundColor: c.soft },
              ]}
            >
              {downloading === item.id ? (
                <ActivityIndicator color={photo ? "white" : c.ink} />
              ) : (
                <Download size={22} color={photo ? "white" : c.ink} />
              )}
            </Pressable>
          );
          return (
            <View key={item.id} style={photo ? { gap: 6 } : s.card}>
              {photo ? (
                <View>
                  <StoryPhoto photos={photos} uri={uri} label={item.title} />
                  {control}
                </View>
              ) : uri ? (
                <Preview uri={uri} name={item.title} mime={item.mime} />
              ) : null}
              {!item.mime.startsWith("image/") ? (
                <View style={s.row}>
                  <Text style={[s.meta, { flex: 1 }]}>
                    {item.title} · {(item.bytes / 1e6).toFixed(2)} MB
                  </Text>
                  {control}
                </View>
              ) : !photo ? (
                control
              ) : null}
              {!ready && (
                <Text style={s.body}>
                  {item.status === "rejected"
                    ? l("Reddedildi", "Rejected")
                    : l("Ek hazır değil", "File unavailable")}
                </Text>
              )}
            </View>
          );
        })}
      </AttachmentGallery>
      {error && (
        <Text accessibilityRole="alert" style={[s.body, { color: c.danger }]}>
          {l("Dosyaya erişilemedi.", "File unavailable.")}
        </Text>
      )}
      {error && (
        <Button text={l("Tekrar dene", "Retry")} press={() => void load()} />
      )}
    </View>
  );
}
