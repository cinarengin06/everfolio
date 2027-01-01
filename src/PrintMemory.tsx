import { Platform } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File } from "expo-file-system";
import { exportHtml } from "./exportHtml";
import { loadPdfPhotoSources, pdfPhotos } from "./pdfPhotos";
import type { Moment } from "./auth";

export async function exportMemoryDocument({ item, name, cover, db, localPhotos, tr }: {
  item: Moment;
  name: string;
  cover?: string | number;
  db: Parameters<typeof loadPdfPhotoSources>[0] | null;
  localPhotos?: string[];
  tr: boolean;
}, pdf: boolean) {
  let page: Window | null = null;
  try {
    if (Platform.OS === "web") {
      page = window.open("", "_blank");
      if (!page) throw Error("Print window unavailable");
      page.opener = null;
    }
    const sources = db ? await loadPdfPhotoSources(db, [item.id]) :
      localPhotos?.length ? new Map([[item.id, localPhotos]]) : undefined;
    const images = await pdfPhotos([item.id], cover ? { [item.id]: cover } : {}, sources);
    const html = exportHtml(item.title, name, 0, [item], tr, images, "compact");
    if (page) {
      page.document.write(html);
      page.document.close();
      await Promise.all(Array.from(page.document.images, image => image.decode()));
      page.focus();
      page.print();
    } else if (pdf) {
      const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
      try {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
      } finally {
        setTimeout(() => { try { const file = new File(uri); if (file.exists) file.delete(); } catch {} }, 300000);
      }
    } else await Print.printAsync({ html });
  } catch (error) {
    page?.close();
    throw error;
  }
}
