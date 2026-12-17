import { useState, useEffect } from "react";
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
function Player({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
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
        <Image
          accessibilityLabel={name}
          source={{ uri }}
          resizeMode="contain"
          style={{ height: 232, borderRadius: 18 }}
        />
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
  const [resolved, resolve] = useState("");
  const [covers, set] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!db || !ids) return;
    let live = true;
    async function load() {
      const { data } = await db!
        .from("assets")
        .select("moment_id,storage_key,mime")
        .in("moment_id", ids.split(","))
        .eq("status", "ready")
        .like("mime", "image/%")
        .order("storage_key")
        .limit(1000);
      const pairs = await Promise.all(
        Array.from(
          new Map((data ?? []).map((a) => [a.moment_id, a])).values(),
        ).map(async (a) => [
          a.moment_id,
          (
            await db!.storage
              .from("everfolio")
              .createSignedUrl(a.storage_key, 180)
          ).data?.signedUrl,
        ]),
      );
      if (live) set(Object.fromEntries(pairs));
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
  return { covers, ready: !db || !ids || resolved === ids };
}
