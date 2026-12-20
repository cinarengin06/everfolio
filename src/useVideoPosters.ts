import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./auth";

export async function videoFrame(uri: string) {
  if (Platform.OS === "web") {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    return new Promise<string>((resolve, reject) => {
      timer = setTimeout(reject, 12000);
      video.onerror = () => reject();
      video.onloadedmetadata = () => {
        video.currentTime = Math.min(0.5, video.duration / 2);
      };
      video.onseeked = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = Math.min(900, video.videoWidth);
          canvas.height = (canvas.width * video.videoHeight) / video.videoWidth;
          canvas
            .getContext("2d")!
            .drawImage(video, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.75));
        } catch (error) {
          reject(error);
        }
      };
      video.src = uri;
    }).finally(() => {
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
    });
  }
  const { getThumbnailAsync } = await import("expo-video-thumbnails");
  const extract = (time: number) =>
    getThumbnailAsync(uri, { time, quality: 0.72 });
  return (await extract(500).catch(() => extract(0))).uri;
}

export function useVideoPosters(
  db: SupabaseClient<Database> | null,
  videos: Record<string, string[]>,
  photos: Record<string, string | number>,
) {
  const sources = Object.entries(videos)
    .filter(([id, files]) => !photos[id] && files.length)
    .map(([id, files]) => [id, files[0]]);
  const request = JSON.stringify(sources);
  const cache = useRef(new Map<string, string>());
  const [posters, set] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    const items: string[][] = JSON.parse(request);
    async function load() {
      for (const [, source] of items) {
        if (!live) return;
        try {
          let uri = cache.current.get(source);
          if (!uri) {
            const url = db
              ? (
                  await db.storage
                    .from("everfolio")
                    .createSignedUrl(source, 300)
                ).data?.signedUrl
              : source;
            if (!url || !live) continue;
            uri = await videoFrame(url);
            cache.current.set(source, uri);
          }
          if (live)
            set((old) =>
              old[source] === uri ? old : { ...old, [source]: uri! },
            );
        } catch {
          // Leave the play icon available if the codec cannot be decoded.
        }
      }
    }
    void load();
    return () => {
      live = false;
    };
  }, [db, request]);
  return Object.fromEntries(
    sources.flatMap(([id, source]) =>
      posters[source] ? [[id, posters[source]]] : [],
    ),
  ) as Record<string, string>;
}
