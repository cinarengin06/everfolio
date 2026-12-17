import { File } from "expo-file-system";
import { Platform } from "react-native";
import type { Database } from "./auth";
import type { SupabaseClient } from "@supabase/supabase-js";

// Package private media only with explicit consent. Signed URLs never leave the device.
export async function videoCopies(
  db: SupabaseClient<Database> | null,
  ids: string[],
  videos: Record<string, string[]>,
  budget = 24_000_000,
) {
  const result = new Map<string, string[]>();
  for (const id of ids) {
    const encoded: string[] = [];
    for (const key of videos[id] ?? []) {
      let uri = key;
      if (db) {
        const res = await db.storage
          .from("everfolio")
          .createSignedUrl(key, 300);
        if (!res.data) throw Error("video");
        uri = res.data.signedUrl;
      }
      let url: string;
      if (Platform.OS !== "web" && uri.startsWith("file:")) {
        const file = new File(uri);
        if (file.size > budget) throw Error("video size");
        budget -= file.size;
        url = "data:" + file.type + ";base64," + (await file.base64());
      } else {
        const response = await fetch(uri);
        if (!response.ok) throw Error("video");
        if (Number(response.headers.get("content-length")) > budget)
          throw Error("video size");
        const blob = await response.blob();
        if (blob.size > budget) throw Error("video size");
        budget -= blob.size;
        url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(Error("video"));
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(blob);
        });
      }
      if (!/^data:video\/(mp4|quicktime|webm);base64,/i.test(url))
        throw Error("video");
      encoded.push(url);
    }
    result.set(id, encoded);
  }
  return result;
}
