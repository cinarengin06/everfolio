import { localize as l } from "./languages";
import { useState } from "react";
import { Platform } from "react-native";
import * as Print from "expo-print";
import Printer from "lucide-react-native/icons/printer";
import { EntryAction } from "./EntryActions";
import { exportHtml } from "./exportHtml";
import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
import type { Moment } from "./auth";

export function PrintMemory({
  item,
  name,
  cover,
  db,
  localPhotos,
  tr,
  reportError,
}: {
  item: Moment;
  name: string;
  cover?: string | number;
  db: Parameters<typeof loadPdfPhotoSources>[0] | null;
  localPhotos?: string[];
  tr: boolean;
  reportError: (failed: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  async function print() {
    if (busy) return;
    setBusy(true);
    reportError(false);
    let page: Window | null = null;
    try {
      if (Platform.OS === "web") {
        page = window.open("", "_blank");
        if (!page) throw new Error("Print window unavailable");
        page.opener = null;
      }
      const sources = db
        ? await loadPdfPhotoSources(db, [item.id])
        : localPhotos?.length
          ? new Map([[item.id, localPhotos]])
          : undefined;
      const images = await pdfPhotos(
        [item.id],
        cover ? { [item.id]: cover } : {},
        sources,
      );
      const html = exportHtml(
        item.title,
        name,
        0,
        [item],
        tr,
        images,
        "compact",
      );
      if (page) {
        page.document.write(html);
        page.document.close();
        await Promise.all(
          Array.from(page.document.images, (image) => image.decode()),
        );
        page.focus();
        page.print();
      } else await Print.printAsync({ html });
    } catch {
      page?.close();
      reportError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <EntryAction
      icon={Printer}
      tone={2}
      label={l("Yazdır", "Print")}
      disabled={busy}
      hint={l("Anıyı yazdır", "Print memory")}
      run={() => void print()}
    />
  );
}
