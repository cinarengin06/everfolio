import { Asset } from "expo-asset";
import { Platform } from "react-native";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";

// Re-encode one cover at a time. Never interpolate a storage URL in the PDF.
export async function pdfPhotos(
  ids: string[],
  covers: Record<string, string | number>,
) {
  const photos = new Map<string, string>();
  let size = 0;
  for (const id of ids) {
    const source = covers[id];
    if (!source) continue;
    const uri =
      typeof source === "number" ? Asset.fromModule(source).uri : source;
    const context = ImageManipulator.manipulate(uri, {
      maxWidth: 1440,
      maxHeight: 1440,
    });
    try {
      const image = await context.renderAsync();
      try {
        const result = await image.saveAsync({
          format: SaveFormat.JPEG,
          compress: 0.8,
          base64: true,
        });
        if (Platform.OS === "web") URL.revokeObjectURL(result.uri);
        else new File(result.uri).delete();
        if (!result.base64 || (size += result.base64.length) > 16_000_000)
          throw Error("PDF image budget");
        photos.set(id, result.base64);
      } finally {
        image.release();
      }
    } finally {
      context.release();
    }
  }
  return photos;
}
