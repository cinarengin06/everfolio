import { z } from "zod";
export const dateValue = z
  .string()
  .trim()
  .refine((v) => {
    if (!v) return true;
    if (!/^[1-9]\d{3}(-\d{2}(-\d{2})?)?$/.test(v)) return false;
    const full = v + (v.length === 4 ? "-01-01" : v.length === 7 ? "-01" : "");
    const d = new Date(full + "T00:00:00Z");
    return Number.isFinite(d.valueOf()) && d.toISOString().startsWith(full);
  })
  .transform((v) => v || null);
export const urlValue = z
  .union([z.literal(""), z.url({ protocol: /^https$/ })])
  .transform((v) => v || null);
const types: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  flac: "audio/flac",
  mov: "video/quicktime",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
export function fileKind(name: string, size: number) {
  const ext = name.toLowerCase().split(".").pop()!;
  if (!name.includes(".") || !Object.hasOwn(types, ext)) throw Error("file");
  const mime = types[ext];
  const max = /^(audio|video)\//.test(mime)
    ? 100
    : mime.startsWith("image/")
      ? 20
      : 30;
  if (!Number.isSafeInteger(size) || size < 1 || size > max * 1e6)
    throw Error("file");
  return mime;
}
