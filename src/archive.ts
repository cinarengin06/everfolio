import { Zip, ZipPassThrough, strToU8 } from "fflate";
import { Directory, File, FileMode, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { randomUUID } from "expo-crypto";
import * as Sharing from "expo-sharing";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Moment } from "./auth";
import { fileExtensions } from "./Attachments";

export async function archive(
  db: SupabaseClient<Database>,
  rows: Moment[],
  progress: (n: number) => void,
) {
  const web = Platform.OS === "web";
  const dir = web ? null : new Directory(Paths.cache, randomUUID());
  dir?.create();
  const out = dir ? new File(dir, "Everfolio.zip") : null;
  const blobs: BlobPart[] = [];
  try {
    out?.create();
    const handle = out?.open(FileMode.WriteOnly);
    let pending: Uint8Array[] = [];
    const zip = new Zip((err, chunk) => {
      if (err) throw err;
      pending.push(chunk);
    });
    async function flush() {
      for (const chunk of pending) {
        if (handle) await handle.writeBytes(chunk);
        else blobs.push(new Uint8Array(chunk));
      }
      pending = [];
    }
    const manifest = [];
    try {
      for (const [i, row] of rows.entries()) {
        const { data } = await db
          .from("assets")
          .select("id,storage_key,mime,bytes,status")
          .eq("moment_id", row.id)
          .order("id")
          .throwOnError();
        const files = [];
        for (const [j, asset] of data.entries()) {
          progress(i + (j + 0.05) / data.length);
          const path =
            row.id +
            "/" +
            asset.id +
            "." +
            (fileExtensions[asset.mime] ?? "bin");
          if (asset.status !== "ready") {
            files.push({ status: asset.status, mime: asset.mime });
            continue;
          }
          const { data: link, error } = await db.storage
            .from("everfolio")
            .createSignedUrl(asset.storage_key, 300);
          if (error || !link) throw Error();
          const entry = new ZipPassThrough(path);
          zip.add(entry);
          if (dir) {
            const file = await File.downloadFileAsync(
              link.signedUrl,
              new File(dir, asset.id),
            );
            if (file.size !== asset.bytes) throw Error();
            const reader = file.open(FileMode.ReadOnly);
            try {
              let left = file.size;
              while (left > 0) {
                const bytes = await reader.readBytes(Math.min(left, 262144));
                if (!bytes.length) throw Error();
                left -= bytes.length;
                entry.push(bytes, left === 0);
                await flush();
                if (left === 0 || left % 1048576 < 262144)
                  progress(
                    i +
                      (j + 0.05 + 0.95 * (1 - left / file.size)) / data.length,
                  );
              }
            } finally {
              reader.close();
              file.delete();
            }
          } else {
            const res = await fetch(link.signedUrl);
            if (!res.ok) throw Error();
            const bytes = new Uint8Array(await res.arrayBuffer());
            if (bytes.length !== asset.bytes) throw Error();
            entry.push(bytes, true);
            await flush();
          }
          files.push({ path, mime: asset.mime, bytes: asset.bytes });
        }
        manifest.push({ ...row, files });
        progress(i + 1);
      }
      const index = new ZipPassThrough("memories.json");
      zip.add(index);
      index.push(strToU8(JSON.stringify(manifest, null, 2)), true);
      zip.end();
      await flush();
    } finally {
      handle?.close();
    }
    return {
      dispose: () => {
        if (dir?.exists) dir.delete();
      },
      share: async () => {
        if (out)
          await Sharing.shareAsync(out.uri, {
            mimeType: "application/zip",
            UTI: "public.zip-archive",
          });
        else {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob(blobs, { type: "application/zip" }),
          );
          a.download = "Everfolio.zip";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        }
      },
    };
  } catch (error) {
    if (dir?.exists) dir.delete();
    throw error;
  }
}
