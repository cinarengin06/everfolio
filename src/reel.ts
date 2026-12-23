import { localize as l } from "./languages";
import { decode } from "jpeg-js";
import { GIFEncoder, applyPalette, quantize } from "gifenc";
import type { Moment } from "./auth";
import { displayDate } from "./timeline";

// The bundled Inter SemiBold glyphs are 30px high alpha masks. Rasterizing
// locally keeps private captions and photos on the device, including offline.
const masks: Record<string, string> = require("./reelGlyphs.json");
const width = 360,
  height = 640;
const glyphs = new Map<string, string>();
function glyph(ch: string) {
  const key = masks[ch] ? ch : "?";
  if (!glyphs.has(key)) glyphs.set(key, atob(masks[key]));
  return glyphs.get(key)!;
}
function rgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
function caption(
  buffer: Uint8Array,
  value: string,
  y: number,
  size: number,
  lines: number,
  hex: string,
) {
  const color = rgb(hex),
    scale = size / 30;
  const advance = (ch: string) => Math.ceil((glyph(ch).length / 30) * scale);
  const measure = (s: string) =>
    Array.from(s).reduce((n, ch) => n + advance(ch), 0);
  let rest = Array.from(value.trim().normalize("NFC").replace(/\s+/g, " "));
  for (let line = 0; line < lines && rest.length; line++) {
    let end = 0,
      space = 0,
      w = 0;
    while (end < rest.length && (w += advance(rest[end])) <= 320) {
      if (rest[end] === " ") space = end;
      end++;
    }
    if (end < rest.length && space) end = space;
    const row = rest.splice(0, end);
    while (rest[0] === " ") rest.shift();
    if (line === lines - 1 && rest.length) {
      while (measure(row.join("") + "…") > 320) row.pop();
      row.push("…");
    }
    let x = 20;
    for (const ch of row) {
      const mask = glyph(ch),
        stride = mask.length / 30;
      for (let j = 0; j < size; j++)
        for (let i = 0; i < advance(ch); i++) {
          const alpha =
            mask.charCodeAt(
              Math.floor(j / scale) * stride + Math.floor(i / scale),
            ) / 255;
          const offset = ((y + j) * width + x + i) * 4;
          for (let k = 0; k < 3; k++)
            buffer[offset + k] = Math.round(
              color[k] * alpha + buffer[offset + k] * (1 - alpha),
            );
        }
      x += advance(ch);
    }
    y += size + 2;
  }
}
function photo(buffer: Uint8Array, source: string) {
  const image = decode(
    Uint8Array.from(atob(source), (c) => c.charCodeAt(0)),
    { useTArray: true, maxResolutionInMP: 3 },
  );
  const scale = Math.min(width / image.width, 302 / image.height);
  const w = Math.round(image.width * scale),
    h = Math.round(image.height * scale);
  const left = Math.floor((width - w) / 2),
    top = 54 + Math.floor((302 - h) / 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i =
        (Math.floor(y / scale) * image.width + Math.floor(x / scale)) * 4;
      buffer.set(
        image.data.subarray(i, i + 4),
        ((top + y) * width + left + x) * 4,
      );
    }
}
export async function createReel(
  entries: Moment[],
  images: Map<string, string[]>,
  title: string,
  palette: { cover: string; ink: string; accent: string },
  tr: boolean,
) {
  const encoder = GIFEncoder();
  const fill = [...rgb(palette.cover), 255];
  const categories: Record<string, string> = {
    memory: "Anı",
    activity: "Etkinlik",
    project: "Proje",
    certificate: "Sertifika",
  };
  for (const [index, m] of entries.entries()) {
    const pictures = images.get(m.id) ?? [];
    // Include text-only entries and give single-frame reels a closing card.
    const frames: (string | undefined)[] = pictures.length
      ? [...pictures]
      : [undefined];
    if (entries.length === 1 && frames.length === 1) frames.push(undefined);
    for (const [i, pic] of frames.entries()) {
      const rgba = new Uint8Array(width * height * 4);
      for (let n = 0; n < rgba.length; n += 4) rgba.set(fill, n);
      caption(rgba, title, 14, 25, 1, palette.ink);
      if (pic) photo(rgba, pic);
      const y = pic ? 368 : 86;
      const category = l(categories[m.category] ?? m.category, m.category);
      caption(
        rgba,
        [m.event_date && displayDate(m.event_date, tr), category, m.school_year]
          .filter(Boolean)
          .join(" · "),
        y,
        20,
        1,
        palette.accent,
      );
      caption(rgba, m.title, y + 28, 31, 2, palette.ink);
      caption(rgba, m.description, y + 102, 22, pic ? 4 : 13, palette.ink);
      caption(
        rgba,
        m.tags.map((tag) => "#" + tag).join("  "),
        560,
        20,
        2,
        palette.accent,
      );
      caption(
        rgba,
        "Everfolio   /   " +
          (index + 1) +
          " · " +
          entries.length +
          (frames.length > 1 ? "     " + (i + 1) + "/" + frames.length : ""),
        609,
        17,
        1,
        palette.ink,
      );
      const colors = quantize(rgba, 253);
      colors.push(rgb(palette.ink), rgb(palette.accent), rgb(palette.cover));
      encoder.writeFrame(applyPalette(rgba, colors), width, height, {
        palette: colors,
        delay: pic ? 3000 : 4500,
        repeat: 0,
      });
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
  }
  encoder.finish();
  return encoder.bytes();
}
