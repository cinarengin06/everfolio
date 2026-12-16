import { decode } from "jpeg-js";
import { GIFEncoder, applyPalette, quantize } from "gifenc";

export async function createReel(frames: string[], background: string) {
  if (!frames.length) throw Error("no photos");
  const width = 240,
    height = 426;
  const encoder = GIFEncoder();
  const color = Number.parseInt(background.slice(1), 16);
  const fill = [(color >> 16) & 255, (color >> 8) & 255, color & 255, 255];
  for (const base64 of frames) {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = decode(bytes, { useTArray: true, maxResolutionInMP: 3 });
    const scale = Math.min(width / image.width, height / image.height);
    const frameWidth = Math.max(1, Math.round(image.width * scale));
    const frameHeight = Math.max(1, Math.round(image.height * scale));
    const left = Math.floor((width - frameWidth) / 2);
    const top = Math.floor((height - frameHeight) / 2);
    const rgba = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const target = (y * width + x) * 4;
        if (
          x < left ||
          x >= left + frameWidth ||
          y < top ||
          y >= top + frameHeight
        ) {
          rgba.set(fill, target);
          continue;
        }
        const sourceY = Math.floor(((y - top) * image.height) / frameHeight);
        const sourceX = Math.floor(((x - left) * image.width) / frameWidth);
        const source = (sourceY * image.width + sourceX) * 4;
        rgba.set(image.data.subarray(source, source + 4), target);
      }
    }
    const palette = quantize(rgba, 256);
    encoder.writeFrame(applyPalette(rgba, palette), width, height, {
      palette,
      delay: 1250,
      repeat: 0,
    });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
  encoder.finish();
  return encoder.bytes();
}
