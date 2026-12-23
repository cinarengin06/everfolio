import { Asset } from "expo-asset";
import { Platform } from "react-native";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./auth";

export async function loadPdfPhotoSources(
  db: SupabaseClient<Database>,
  ids: string[],
) {
  const sources = new Map<string, string[]>();
  for (const id of ids) {
    const { data, error } = await db
      .from("assets")
      .select("storage_key,status")
      .eq("moment_id", id)
      .like("mime", "image/%")
      .in("status", ["ready", "quarantine", "reserved"])
      .order("storage_key");
    if (error) throw error;
    const photos: string[] = [];
    for (const asset of data) {
      if (asset.status !== "ready") throw new Error("pending photos");
      const result = await db.storage
        .from("everfolio")
        .createSignedUrl(asset.storage_key, 180);
      if (result.error) throw result.error;
      photos.push(result.data.signedUrl);
    }
    sources.set(id, photos);
  }
  return sources;
}

// Re-encode photos one at a time. Storage URLs stay outside the document.
export async function pdfPhotos(
  ids: string[],
  covers: Record<string, string | number>,
  sources?: ReadonlyMap<string, string[]>,
  maxPhotos = Infinity,
  dimension = 1440,
  quality = 0.8,
) {
  const photos = new Map<string, string[]>();
  let size = 0;
  let count = 0;
  for (const id of ids) {
    const cover = covers[id];
    const encoded: string[] = [];
    for (const source of sources
      ? (sources.get(id) ?? [])
      : cover
        ? [cover]
        : []) {
      if (count >= maxPhotos) break;
      const uri =
        typeof source === "number" ? Asset.fromModule(source).uri : source;
      const context = ImageManipulator.manipulate(uri, {
        maxWidth: dimension,
        maxHeight: dimension,
      });
      try {
        const image = await context.renderAsync();
        try {
          const result = await image.saveAsync({
            format: SaveFormat.JPEG,
            compress: quality,
            base64: true,
          });
          if (Platform.OS === "web") URL.revokeObjectURL(result.uri);
          else new File(result.uri).delete();
          if (!result.base64 || (size += result.base64.length) > 16_000_000)
            throw Error("PDF image budget");
          encoded.push(result.base64);
          count++;
        } finally {
          image.release();
        }
      } finally {
        context.release();
      }
    }
    photos.set(id, encoded);
    if (count >= maxPhotos) break;
  }
  return photos;
}
