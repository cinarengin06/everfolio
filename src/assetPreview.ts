import { Platform } from "react-native";
import { File } from "expo-file-system";
import { pdfPhotos } from "./pdfPhotos";
import { videoFrame } from "./useVideoPosters";

export const maxPreviewLength = 100000;

// Generate before the original is needed on another device. The source is
// the selected local file, never a second download from Storage.
export async function makeAssetPreview(uri: string, mime: string) {
  if (!uri || !/^(image|video)\//.test(mime)) return;
  let frame: string | undefined;
  try {
    if (mime.startsWith("video/")) frame = await videoFrame(uri);
    const source = frame ?? uri;
    for (const [dimension, quality] of [[480, 0.68], [320, 0.5]]) {
      const encoded = (await pdfPhotos(
        ["cover"], { cover: source }, undefined, 1, dimension, quality,
      )).get("cover")?.[0];
      if (encoded && encoded.length <= maxPreviewLength && encoded.startsWith("/9j/"))
        return encoded;
    }
  } catch {
    // An unsupported codec or preview failure must never block the original.
  } finally {
    if (frame && Platform.OS !== "web") {
      try {
        new File(frame).delete();
      } catch {
        // The temporary thumbnail is disposable.
      }
    }
  }
}
