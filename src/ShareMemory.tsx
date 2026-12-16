import { useState } from "react";
import { Platform, Share, Text } from "react-native";
import { Asset } from "expo-asset";
import { Directory, File as LocalFile, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Moment } from "./auth";
import { Button, useDesign } from "./design";
import { displayDate } from "./timeline";
import { fileExtensions } from "./Attachments";

type Attachment = { uri: string; mime: string; name: string };

export function ShareMemory({
  db,
  item,
  tr,
  local,
  cover,
}: {
  db: SupabaseClient<Database> | null;
  item: Moment;
  tr: boolean;
  local?: Attachment[];
  cover?: string | number;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const { c } = useDesign();
  async function share() {
    if (busy) return;
    setBusy(true);
    setError(false);
    let folder: Directory | undefined;
    try {
      const message = [
        item.title,
        displayDate(item.event_date, tr),
        item.description,
        item.tags.map((t) => "#" + t).join(" "),
        item.link,
      ]
        .filter(Boolean)
        .join("\n\n");
      const files: Attachment[] = [];
      if (db) {
        const { data } = await db
          .from("assets")
          .select("storage_key,mime,status")
          .eq("moment_id", item.id)
          .throwOnError();
        if (data.some((a) => a.status !== "ready"))
          throw Error("Unavailable attachment");
        for (const a of data) {
          const signed = await db.storage
            .from("everfolio")
            .createSignedUrl(a.storage_key, 300);
          if (!signed.data) throw Error("File unavailable");
          files.push({
            uri: signed.data.signedUrl,
            mime: a.mime,
            name:
              "Everfolio-" +
              (files.length + 1) +
              "." +
              (fileExtensions[a.mime] ?? "bin"),
          });
        }
      } else if (local?.length) files.push(...local);
      else if (typeof cover === "number") {
        const asset = await Asset.fromModule(cover).downloadAsync();
        files.push({
          uri: asset.localUri ?? asset.uri,
          mime: asset.type === "png" ? "image/png" : "image/jpeg",
          name: "Everfolio." + asset.type,
        });
      }
      if (Platform.OS === "web") {
        const attachments: File[] = [];
        for (const f of files) {
          const res = await fetch(f.uri);
          if (!res.ok) throw Error();
          attachments.push(
            new File([await res.blob()], f.name, { type: f.mime }),
          );
        }
        const payload = {
          text: message,
          ...(attachments.length ? { files: attachments } : {}),
        };
        if (
          !navigator.share ||
          (navigator.canShare && !navigator.canShare(payload))
        )
          throw Error();
        await navigator.share(payload);
      } else if (!files.length) await Share.share({ message });
      else {
        const urls: string[] = [];
        for (const f of files) {
          if (!db) {
            urls.push(f.uri);
            continue;
          }
          if (!folder) {
            folder = new Directory(
              Paths.cache,
              "everfolio-share-" + randomUUID(),
            );
            folder.create();
          }
          const downloaded = await LocalFile.downloadFileAsync(
            f.uri,
            new LocalFile(folder, f.name),
          );
          urls.push(downloaded.uri);
        }
        const nativeShare = (await import("react-native-share")).default;
        await nativeShare.open({
          message,
          title: item.title,
          urls,
          type: files.every((f) => f.mime === files[0].mime)
            ? files[0].mime
            : "*/*",
          failOnCancel: false,
        });
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setError(true);
    } finally {
      const temp = folder;
      if (temp) {
        const remove = () => {
          try {
            if (temp.exists) temp.delete();
          } catch {
            /* Cache may have been cleared. */
          }
        };
        if (Platform.OS === "android") setTimeout(remove, 300000);
        else remove();
      }
      setBusy(false);
    }
  }
  return (
    <>
      <Button
        disabled={busy}
        text={
          busy
            ? tr
              ? "Hazırlanıyor…"
              : "Preparing…"
            : tr
              ? "Anıyı paylaş"
              : "Share memory"
        }
        press={() => void share()}
      />
      {error && (
        <Text accessibilityRole="alert" style={{ color: c.danger }}>
          {tr
            ? "Anı paylaşılamadı. Eklerin hazır olduğunu ve cihazın dosya paylaşımını desteklediğini kontrol et."
            : "Could not share. Check attachment availability and device sharing support."}
        </Text>
      )}
    </>
  );
}
