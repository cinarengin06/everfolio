import { SlideVisible } from "./AttachmentGallery";
import { useState, useEffect, useContext } from "react";
import { Text, Image, Pressable, View, Platform, Linking } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";
import FileText from "lucide-react-native/icons/file-text";
import Medal from "lucide-react-native/icons/medal";
import Orbit from "lucide-react-native/icons/orbit";
import Palette from "lucide-react-native/icons/palette";
import BookOpen from "lucide-react-native/icons/book-open";
import Play from "lucide-react-native/icons/play";
import { useDesign, tokens } from "./design";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./auth";
import { useTranslation } from "react-i18next";
export function PostImage({
  uri,
  label,
  radius = 16,
}: {
  uri: string | number;
  label: string;
  radius?: number;
}) {
  const [ratio, change] = useState(1.4);
  useEffect(() => {
    let live = true;
    if (Platform.OS === "web" && typeof uri === "string")
      Image.getSize(
        uri,
        (w, h) => {
          if (live && h) change(Math.max(0.55, Math.min(2.3, w / h)));
        },
        () => {},
      );
    return () => {
      live = false;
    };
  }, [uri]);
  return (
    <Image
      accessibilityLabel={label}
      source={typeof uri === "number" ? uri : { uri }}
      resizeMode="contain"
      onLoad={({ nativeEvent: { source } }) => {
        if (source?.width && source.height)
          change(Math.max(0.55, Math.min(2.3, source.width / source.height)));
      }}
      style={{
        width: "100%",
        aspectRatio: ratio,
        borderRadius: radius,
        backgroundColor: "#8794AB10",
      }}
    />
  );
}
export function Clip({ db, source }: { db: DB | null; source: string }) {
  const [url, set] = useState(""),
    [waiting, wait] = useState(false),
    [error, fail] = useState(false);
  const { i18n } = useTranslation(),
    tr = i18n.language === "tr";
  return url ? (
    <Player uri={url} />
  ) : (
    <Pressable
      accessibilityRole="button"
      disabled={waiting}
      onPress={async () => {
        wait(true);
        try {
          if (!db) {
            set(source);
            return;
          }
          const res = await db.storage
            .from("everfolio")
            .createSignedUrl(source, 3600);
          if (!res.data) throw Error();
          set(res.data.signedUrl);
        } catch {
          fail(true);
        } finally {
          wait(false);
        }
      }}
      style={{
        borderRadius: 18,
        backgroundColor: "#102B4C",
        alignItems: "center",
        padding: 22,
        gap: 8,
      }}
    >
      <Play size={28} color="white" />
      <Text style={{ color: "white" }}>
        {waiting
          ? "…"
          : error
            ? tr
              ? "Tekrar dene"
              : "Retry"
            : tr
              ? "Videoyu aç"
              : "Open video"}
      </Text>
    </Pressable>
  );
}
function Player({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  const visible = useContext(SlideVisible);
  useEffect(() => {
    if (!visible) player.pause();
  }, [visible, player]);
  return (
    <VideoView
      player={player}
      style={{
        width: "100%",
        height: 210,
        borderRadius: 18,
        overflow: "hidden",
      }}
      nativeControls
      contentFit="contain"
    />
  );
}
export function Preview({
  uri,
  mime,
  name,
}: {
  uri: string;
  mime: string;
  name: string;
}) {
  const { s, c } = useDesign();
  return (
    <View style={{ gap: 6 }}>
      {mime.startsWith("image/") ? (
        <PostImage uri={uri} label={name} />
      ) : mime.startsWith("video/") || mime.startsWith("audio/") ? (
        <Player uri={uri} />
      ) : mime === "application/pdf" && Platform.OS === "web" ? (
        <iframe
          title={name}
          sandbox=""
          src={uri}
          style={{ height: 200, border: 0, width: "100%" }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        style={[s.row, { minHeight: 48 }]}
        onPress={async () => {
          if (Platform.OS !== "web" && uri.startsWith("file:")) {
            const sharing = await import("expo-sharing");
            await sharing.shareAsync(uri, { mimeType: mime });
          } else if (Platform.OS === "web" && uri.startsWith("blob:")) {
            const a = document.createElement("a");
            a.href = uri;
            a.download = name;
            a.click();
          } else if (uri.startsWith("https://")) await Linking.openURL(uri);
        }}
      >
        <FileText size={20} color={c.accent} />
        <Text style={[s.label, { flex: 1 }]}>{name}</Text>
      </Pressable>
    </View>
  );
}
export function Cover({
  category,
  uri,
  height = 130,
  video = false,
}: {
  category: string;
  uri?: string | number;
  height?: number;
  video?: boolean;
}) {
  const Icon =
    category === "certificate"
      ? Medal
      : category === "activity"
        ? Palette
        : category === "project"
          ? Orbit
          : BookOpen;
  const { i18n } = useTranslation();
  if (uri)
    return (
      <Image
        fadeDuration={180}
        accessibilityLabel={
          i18n.language === "tr" ? "Kayıt görseli" : "Entry image"
        }
        style={{ width: "100%", height, borderRadius: 18 }}
        source={typeof uri === "string" ? { uri } : uri}
      />
    );
  const dark = category === "project" || category === "memory";
  return (
    <View
      style={{
        height,
        width: "100%",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: dark
          ? "#E1EEFB"
          : category === "certificate"
            ? "#F3E5C8"
            : "#CAD6DC",
        overflow: "hidden",
        borderRadius: 18,
      }}
    >
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            width: height * (1.3 + i * 0.31),
            height: height * (0.65 + i * 0.15),
            borderRadius: 500,
            borderWidth: 1,
            borderColor: dark ? "#356DA526" : "#97703840",
            transform: [{ rotate: "-32deg" }],
          }}
        />
      ))}
      {video ? (
        <Play size={30} color={tokens.gold} />
      ) : (
        <Icon
          size={height * 0.42}
          color={dark ? "#315C91" : "#65491C"}
          strokeWidth={1.25}
        />
      )}
    </View>
  );
}
type DB = SupabaseClient<Database>;
export function useCovers(db: DB | null, ids: string, refresh = 0) {
  const [videos, setVideos] = useState<Record<string, string[]>>({});
  const [resolved, resolve] = useState("");
  const [covers, set] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!db || !ids) return;
    let live = true;
    async function load() {
      const data: { moment_id: string; storage_key: string; mime: string }[] =
        [];
      const keys = ids.split(",");
      for (let i = 0; i < keys.length && live; i += 70) {
        const response = await db!
          .from("assets")
          .select("moment_id,storage_key,mime")
          .in("moment_id", keys.slice(i, i + 70))
          .eq("status", "ready")
          .order("storage_key")
          .throwOnError();
        data.push(...response.data);
      }
      if (!live) return;
      const clips: Record<string, string[]> = {};
      for (const file of data ?? [])
        if (file.mime.startsWith("video/"))
          (clips[file.moment_id] ??= []).push(file.storage_key);
      if (live) setVideos(clips);
      const images = Array.from(
        new Map(
          data
            .filter((a) => a.mime.startsWith("image/"))
            .map((a) => [a.moment_id, a]),
        ).values(),
      );
      const next: Record<string, string> = {};
      for (let i = 0; i < images.length && live; i += 70) {
        const chunk = images.slice(i, i + 70);
        const urls = await db!.storage.from("everfolio").createSignedUrls(
          chunk.map((a) => a.storage_key),
          300,
        );
        urls.data?.forEach((result, index) => {
          if (result.signedUrl) next[chunk[index].moment_id] = result.signedUrl;
        });
      }
      if (live) set(next);
    }
    const refreshImages = () =>
      load()
        .catch(() => {})
        .finally(() => {
          if (live) resolve(ids);
        });
    void refreshImages();
    const timer = setInterval(refreshImages, 150000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [db, ids, refresh]);
  return { covers, videos, ready: !db || !ids || resolved === ids };
}
