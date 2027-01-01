import { localize as l } from "./languages";
import { BookMenu } from "./Distribution";
import { useState } from "react";
import { Platform, Share, Text, View } from "react-native";
import { Asset } from "expo-asset";
import { Directory, File as LocalFile, Paths } from "expo-file-system";
import { randomUUID } from "expo-crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Moment } from "./auth";
import ShareIcon from "lucide-react-native/icons/share";
import { EntryAction } from "./EntryActions";
import { displayDate } from "./timeline";
import { fileExtensions } from "./Attachments";
import { ShareOptions } from "./ShareOptions";
import { Button, Loading, Sheet, useDesign } from "./design";
import { exportMemoryDocument } from "./PrintMemory";
import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
import { portfolioPalettes } from "./exportHtml";
import { media } from "./smart";
import * as Sharing from "expo-sharing";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Film from "lucide-react-native/icons/film";
import Images from "lucide-react-native/icons/images";

type Attachment = { uri: string; mime: string; name: string };

export function ShareMemory({
  direct = false,
  db,
  item,
  name,
  tr,
  videos,
  local,
  cover,
  reportError,
}: {
  direct?: boolean;
  db: SupabaseClient<Database> | null;
  item: Moment;
  name: string;
  tr: boolean;
  videos: Record<string, string[]>;
  local?: Attachment[];
  cover?: string | number;
  reportError: (failed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<false | "choose" | "link" | "video" | "pdf">(false);
  const { s } = useDesign();
  const localPhotos = local?.filter((file) => file.mime.startsWith("image/")).map((file) => file.uri);
  async function share(videoOnly = false) {
    if (busy) return;
    setBusy(true);
    reportError(false);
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
        const selected = videoOnly ? data.filter((a) => a.mime.startsWith("video/")) : data;
        if (selected.some((a) => a.status !== "ready"))
          throw Error("Unavailable attachment");
        for (const a of selected) {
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
      } else if (local?.length) files.push(...local.filter((f) => !videoOnly || f.mime.startsWith("video/")));
      else if (!videoOnly && typeof cover === "number") {
        const asset = await Asset.fromModule(cover).downloadAsync();
        files.push({
          uri: asset.localUri ?? asset.uri,
          mime: asset.type === "png" ? "image/png" : "image/jpeg",
          name: "Everfolio." + asset.type,
        });
      }
      if (videoOnly && !files.length) throw Error("No original video");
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
      if (!(e instanceof Error && e.name === "AbortError")) reportError(true);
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
  async function document(pdf: boolean) {
    if (busy) return;
    setBusy(true);
    reportError(false);
    try {
      await exportMemoryDocument({ item, name, cover, db, localPhotos, tr }, pdf);
    } catch {
      reportError(true);
    } finally {
      setBusy(false);
    }
  }
  async function reel(mp4: boolean) {
    if (busy) return;
    setBusy(true);
    reportError(false);
    try {
      const sources = db ? await loadPdfPhotoSources(db, [item.id]) :
        localPhotos?.length ? new Map([[item.id, localPhotos]]) : undefined;
      const images = await pdfPhotos([item.id], cover ? { [item.id]: cover } : {}, sources,
        mp4 ? Infinity : 10, mp4 ? 1920 : 1440, mp4 ? 0.93 : 0.8);
      const palette = portfolioPalettes[0];
      if (mp4) {
        if (!media?.renderReel) throw Error("Video unavailable");
        const file = new LocalFile(Paths.cache, "Everfolio-" + randomUUID() + ".mp4");
        try {
          const pages = (images.get(item.id)?.length ? images.get(item.id)! : [""]).map(photo => ({
            ...palette, album: name, photo, title: item.title,
            date: displayDate(item.event_date, tr), body: item.description,
            tags: item.tags.map(t => "#" + t).join("  "),
          }));
          await media.renderReel(pages, file.uri);
          await Sharing.shareAsync(file.uri, { mimeType: "video/mp4", UTI: "public.mpeg-4" });
        } finally {
          setTimeout(() => { try { if (file.exists) file.delete(); } catch {} }, 300000);
        }
      } else {
        const { createReel } = await import("./reel");
        const bytes = await createReel([item], images, item.title, palette, tr);
        if (Platform.OS === "web") {
          const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "image/gif" }));
          const link = window.document.createElement("a");
          link.href = url;
          link.download = "Everfolio.gif";
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        } else {
          const file = new LocalFile(Paths.cache, "Everfolio-" + randomUUID() + ".gif");
          file.create();
          try {
            file.write(bytes);
            await Sharing.shareAsync(file.uri, { mimeType: "image/gif", UTI: "com.compuserve.gif" });
          } finally {
            setTimeout(() => { try { if (file.exists) file.delete(); } catch {} }, 300000);
          }
        }
      }
    } catch {
      reportError(true);
    } finally {
      setBusy(false);
    }
  }
  const close = () => { if (!busy) setMenu(false); };
  const content = <>
    <Text style={s.heading}>{menu === "link" ? l("Link olarak", "As a link") :
      menu === "video" ? l("Video olarak", "As a video") :
      menu === "pdf" ? l("PDF olarak", "As a PDF") : l("Paylaş", "Share")}</Text>
    {busy && <Loading label={l("Dosya hazırlanıyor…", "Preparing file…")} />}
    {menu === "choose" && <ShareOptions disabled={busy}
      onLink={() => setMenu("link")} onVideo={() => setMenu("video")}
      onPdf={() => setMenu("pdf")} onPrint={() => { setMenu(false); void document(false); }} />}
    {menu === "link" && <>
      {db && item.status === "published" ?
        <BookMenu inline linkOnly studentName={name} db={db} memory={item} videos={videos} tr={tr}
          sharing={busy} shareFiles={() => share()} /> :
        <Text style={s.body}>{l("Bağlantı oluşturmak için anıyı kaydedip yayınlayın.", "Save and publish the memory to create a link.")}</Text>}
      <Button icon={ShareIcon} disabled={busy} text={l("Orijinal ekleri paylaş", "Share original attachments")}
        press={() => { setMenu(false); void share(); }} />
    </>}
    {menu === "video" && <>
      {(videos[item.id]?.length || local?.some(f => f.mime.startsWith("video/"))) ? (
        <Button icon={Film} disabled={busy} text={l("Orijinal videoyu paylaş", "Share original video")}
          press={() => { setMenu(false); void share(true); }} />
      ) : null}
      <Button icon={Film} disabled={busy || !media?.renderReel} text={l("MP4 slayt videosu oluştur", "Create MP4 slideshow")}
        press={() => { setMenu(false); void reel(true); }} />
      {!media?.renderReel && <Text style={s.meta}>{l("MP4 için mobil uygulamayı kullanın.", "Use the mobile app for MP4.")}</Text>}
      <Button icon={Images} disabled={busy} text={l("Hareketli GIF oluştur", "Create animated GIF")}
        press={() => { setMenu(false); void reel(false); }} />
    </>}
    {menu === "pdf" && <>
      <Text style={s.body}>{l("Öğrenci adı, anı metni ve fotoğrafları PDF olarak paylaşılır.", "The student name, memory text and photos will be shared as a PDF.")}</Text>
      <Button primary disabled={busy} text={l("PDF hazırla ve paylaş", "Prepare and share PDF")}
        press={() => { setMenu(false); void document(true); }} />
    </>}
    {menu !== "choose" && <Button icon={ArrowLeft} disabled={busy} text={l("Geri", "Back")} press={() => setMenu("choose")} />}
    <Button disabled={busy} text={l("Kapat", "Close")} press={close} />
  </>;
  if (direct) return <View style={{ gap: 12 }}>
    {menu ? content : <Button icon={ShareIcon} disabled={busy} text={busy ? l("Hazırlanıyor…", "Preparing…") : l("Paylaş", "Share")} press={() => setMenu("choose")} />}
  </View>;
  return <>
    <EntryAction icon={ShareIcon} tone={5} disabled={busy}
      label={busy ? l("Hazırlanıyor", "Preparing") : l("Paylaş", "Share")}
      hint={l("Anıyı paylaş", "Share memory")} run={() => setMenu("choose")} />
    <Sheet open={!!menu} close={close}>{content}</Sheet>
  </>;
}
