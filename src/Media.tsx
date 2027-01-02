import { PhotoNavigation } from "./StoryNavigation";
import { ThumbnailImage, getImagePreview, rememberImagePreview, previewScope } from "./ThumbnailImage";
import { localize as l } from "./languages";
import { PhotoViewer } from "./PhotoViewer";
import { videoFrame } from "./useVideoPosters";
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
export function StoryPhoto({
  children,
  uri,
  photos,
  label,
}: {
  children?: React.ReactNode;
  photos?: (string | number)[];
  uri: string | number;
  label: string;
}) {
  const [open, show] = useState(false);
  useTranslation();
  return (
    <>
      <PhotoNavigation>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={l("Tam ekran aç: ", "Open full screen: ") + label}
        onPress={() => show(true)}
      >
        {children ?? <PostImage uri={uri} label={label} />}
      </Pressable>
      </PhotoNavigation>
      {open && (
        <PhotoViewer
          photos={photos}
          uri={uri}
          label={label}
          close={() => show(false)}
        />
      )}
    </>
  );
}
export function PostImage({
  uri,
  label,
  radius = 16,
  video = false,
}: {
  uri: string | number;
  label: string;
  radius?: number;
  video?: boolean;
}) {
  const bundled =
    typeof uri === "number" && Platform.OS !== "web"
      ? Image.resolveAssetSource(uri)
      : null;
  const displayUri = typeof uri === "string" ? getImagePreview(uri) ?? uri : uri;
  const [ratio, change] = useState(1.4);
  useEffect(() => {
    let live = true;
    if (Platform.OS === "web" && typeof displayUri === "string")
      Image.getSize(
        displayUri,
        (w, h) => {
          if (live && h) change(Math.max(0.55, Math.min(2.3, w / h)));
        },
        () => {},
      );
    return () => {
      live = false;
    };
  }, [displayUri]);
  return (
    <View
      style={{
        width: "100%",
        aspectRatio:
          bundled?.width && bundled.height
            ? bundled.width / bundled.height
            : ratio,
        overflow: "hidden",
        borderRadius: radius,
      }}
    >
      {Platform.OS === "web" ? (
        <img
          alt={label}
          src={typeof displayUri === "string" ? displayUri : String(displayUri)}
          onLoad={({ currentTarget }) => {
            const { naturalWidth, naturalHeight } = currentTarget;
            if (naturalHeight)
              change(
                Math.max(0.55, Math.min(2.3, naturalWidth / naturalHeight)),
              );
          }}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            objectFit: "contain",
            borderRadius: radius,
          }}
        />
      ) : (
        <ThumbnailImage
          accessibilityLabel={label}
          source={typeof uri === "number" ? uri : { uri }}
          resizeMode="contain"
          onLoad={({ nativeEvent: { source } }) => {
            if (source?.width && source.height)
              change(
                Math.max(0.55, Math.min(2.3, source.width / source.height)),
              );
          }}
          style={{
            width: "100%",
            height: "100%",
            borderRadius: radius,
            backgroundColor: "#8794AB10",
          }}
        />
      )}
      {video && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 10,
            right: 10,
            borderRadius: 20,
            backgroundColor: "#0F2B4CBA",
            padding: 9,
          }}
        >
          <Play size={18} color="white" />
        </View>
      )}
    </View>
  );
}
export function Clip({ db, source }: { db: DB | null; source: string }) {
  const [url, set] = useState(""),
    [waiting, wait] = useState(false),
    [error, fail] = useState(false);
  useTranslation();
  return url ? (
    <Player uri={url} autoPlay />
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
        backgroundColor: "#0F2B4C",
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
            ? l("Tekrar dene", "Retry")
            : l("Videoyu aç", "Open video")}
      </Text>
    </Pressable>
  );
}
function Player({
  uri,
  autoPlay = false,
  showPoster = false,
}: {
  uri: string;
  autoPlay?: boolean;
  showPoster?: boolean;
}) {
  const [poster, setPoster] = useState("");
  const [started, start] = useState(false);
  useTranslation();
  const player = useVideoPlayer(uri, (p) => {
    if (autoPlay) p.play();
  });
  const visible = useContext(SlideVisible);
  useEffect(() => {
    if (!visible) player.pause();
  }, [visible, player]);
  useEffect(() => {
    if (!showPoster || !visible || started || poster) return;
    let live = true;
    void videoFrame(uri)
      .then((image) => {
        if (live) setPoster(image);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [uri, visible, started, poster, showPoster]);
  useEffect(() => {
    const sub = player.addListener("playingChange", ({ isPlaying }) => {
      if (isPlaying) start(true);
    });
    return () => sub.remove();
  }, [player]);
  return (
    <View>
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
      {poster && !started && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={l("Videoyu oynat", "Play video")}
          onPress={() => {
            start(true);
            player.play();
          }}
          style={{
            position: "absolute",
            inset: 0,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#0F2B4C",
            borderRadius: 18,
            overflow: "hidden",
          }}
        >
          <Image
            source={{ uri: poster }}
            resizeMode="contain"
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
          <View
            style={{
              padding: 14,
              borderRadius: 30,
              backgroundColor: "#0F2B4CBA",
            }}
          >
            <Play color="white" size={26} />
          </View>
        </Pressable>
      )}
    </View>
  );
}
export function Preview({
  photos,
  uri,
  mime,
  name,
}: {
  uri: string;
  photos?: string[];
  mime: string;
  name: string;
}) {
  const { s, c } = useDesign();
  return (
    <View style={{ gap: 6 }}>
      {mime.startsWith("image/") ? (
        <StoryPhoto uri={uri} photos={photos} label={name} />
      ) : mime.startsWith("video/") || mime.startsWith("audio/") ? (
        <Player key={uri} uri={uri} showPoster={mime.startsWith("video/")} />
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
  fit = "cover",
}: {
  category: string;
  uri?: string | number;
  height?: number;
  video?: boolean;
  fit?: "cover" | "contain";
}) {
  const { c } = useDesign();
  const Icon =
    category === "certificate" || category === "achievement"
      ? Medal
      : category === "activity"
        ? Palette
        : category === "project"
          ? Orbit
          : BookOpen;
  useTranslation();
  if (uri)
    return (
      <ThumbnailImage
        fadeDuration={0}
        resizeMode={fit}
        accessibilityLabel={l("Kayıt görseli", "Entry image")}
        style={{ width: "100%", height, borderRadius: 18, backgroundColor: fit === "contain" ? c.soft : undefined }}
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
          ? "#FCE9E5"
          : category === "certificate" || category === "achievement"
            ? "#FAE9D8"
            : "#E6EDF4",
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
          color={dark ? "#FF6F61" : "#526174"}
          strokeWidth={1.25}
        />
      )}
    </View>
  );
}
type DB = SupabaseClient<Database>;
export function useCovers(db: DB | null, ids: string, refresh = 0) {
  const [videos, setVideos] = useState<Record<string, string[]>>({});
  const [videoPreviews, setVideoPreviews] = useState<Record<string, string>>({});
  const [extraKeys, setExtraKeys] = useState<Record<string, string[]>>({});
  const [resolved, resolve] = useState("");
  const [covers, set] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!db || !ids) return;
    let live = true;
    let busy = false;
    const scope = previewScope();
    const keys = ids.split(",");
    type Asset = { id: string; moment_id: string; storage_key: string; mime: string };
    function merge<T>(previous: Record<string, T>, batch: string[], next: Record<string, T>) {
      const result = { ...previous };
      for (const key of batch) delete result[key];
      return { ...result, ...next };
    }
    async function load() {
      if (busy) return;
      busy = true;
      try {
        // The first six entries are enough to fill the initial home view.
        // Do not wait for the entire archive before showing them.
        for (let i = 0; i < keys.length && live;) {
          const batch = keys.slice(i, i + (i === 0 ? 6 : 24));
          i += batch.length;
          const response = await db!
            .from("assets")
            .select("id,moment_id,storage_key,mime")
            .in("moment_id", batch)
            .eq("status", "ready")
            .order("storage_key")
            .throwOnError();
          if (!live || scope !== previewScope()) return;
          const firstImage = new Map<string, Asset>();
          const firstVideo = new Map<string, Asset>();
          const clips: Record<string, string[]> = {};
          const extras: Record<string, string[]> = {};
          for (const file of response.data) {
            if (file.mime.startsWith("video/")) {
              (clips[file.moment_id] ??= []).push(file.storage_key);
              if (!firstVideo.has(file.moment_id)) firstVideo.set(file.moment_id, file);
            } else if (file.mime.startsWith("image/")) {
              if (!firstImage.has(file.moment_id)) firstImage.set(file.moment_id, file);
              else (extras[file.moment_id] ??= []).push(file.storage_key);
            }
          }
          const images = batch.flatMap((key) => {
            const asset = firstImage.get(key);
            return asset ? [asset] : [];
          });
          const onlyVideos = batch.flatMap((key) => {
            const asset = firstVideo.get(key);
            return !firstImage.has(key) && asset ? [asset] : [];
          });
          const selected = [...images, ...onlyVideos];
          resolve(ids);
          const [signed, previews] = await Promise.all([
            images.length ? db!.storage.from("everfolio").createSignedUrls(
              images.map((a) => a.storage_key), 3600,
            ) : Promise.resolve(null),
            selected.length ? db!.from("asset_previews")
              .select("asset_id,jpeg").in("asset_id", selected.map((a) => a.id))
              : Promise.resolve(null),
          ]);
          if (!live || scope !== previewScope()) return;
          // Missing previews (older uploads or older servers) retain the old
          // signed-original fallback. Never substitute a thumbnail in export URLs.
          const byAsset = new Map((previews?.data ?? []).map((row) => [row.asset_id, row.jpeg]));
          const next: Record<string, string> = {};
          signed?.data?.forEach((result, index) => {
            const asset = images[index];
            if (!asset || !result.signedUrl) return;
            const jpeg = byAsset.get(asset.id);
            if (jpeg) rememberImagePreview(result.signedUrl, jpeg, scope);
            next[asset.moment_id] = result.signedUrl;
          });
          const nextVideo: Record<string, string> = {};
          for (const asset of onlyVideos) {
            const jpeg = byAsset.get(asset.id);
            if (jpeg) nextVideo[asset.moment_id] = "data:image/jpeg;base64," + jpeg;
          }
          set((previous) => merge(previous, batch, next));
          setVideoPreviews((previous) => merge(previous, batch, nextVideo));
          setVideos((previous) => merge(previous, batch, clips));
          setExtraKeys((previous) => merge(previous, batch, extras));
        }
      } finally {
        busy = false;
      }
    }
    void load().catch(() => {
      if (live) resolve(ids);
    });
    const timer = setInterval(() => {
      if (live) void load().catch(() => {});
    }, 50 * 60 * 1000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [db, ids, refresh]);
  // Do not keep other students' covers in this hook after profile switches.
  const allowed = new Set(ids ? ids.split(",") : []);
  const current = <T,>(values: Record<string, T>) =>
    Object.fromEntries(Object.entries(values).filter(([key]) => allowed.has(key)));
  return {
    covers: current(covers), videos: current(videos),
    videoPreviews: current(videoPreviews), extraKeys: current(extraKeys),
    ready: !db || !ids || resolved === ids,
  };
}
export function useExtraPhotos(db: DB | null, keys?: string[]) {
  const [photos, update] = useState<{ keys: string[]; urls: string[] }>();
  useEffect(() => {
    if (!db || !keys?.length) return;
    let active = true;
    db.storage
      .from("everfolio")
      .createSignedUrls(keys, 300)
      .then(({ data }) => {
        if (active && data)
          update({
            keys,
            urls: data.flatMap((row) => (row.signedUrl ? [row.signedUrl] : [])),
          });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [db, keys]);
  return photos && keys === photos.keys ? photos.urls : [];
}

