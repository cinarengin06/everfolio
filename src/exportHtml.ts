import { currentLanguage } from "./languages";
import { localize as l } from "./languages";
import type { Moment } from "./auth";
import { displayDate } from "./timeline";
import { portfolioPalettes, ornaments } from "./palettes";
export { portfolioPalettes };
export type PdfLayout = "story" | "album" | "compact";
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function exportHtml(
  title: string,
  name: string,
  theme: number,
  entries: Moment[],
  tr: boolean,
  photos: ReadonlyMap<string, string | string[]> = new Map(),
  layout: PdfLayout = "story",
  digital = false,
  videos: ReadonlyMap<string, string[]> = new Map(),
  music = "",
) {
  const { ink, accent, cover } =
    portfolioPalettes[theme] ?? portfolioPalettes[0];
  function photo(r: Moment, cover = false) {
    const source = photos.get(r.id);
    const images = typeof source === "string" ? [source] : (source ?? []);
    return (cover ? images.slice(0, 1) : images)
      .map((data) =>
        /^[A-Za-z0-9+/]+={0,2}$/.test(data)
          ? `<img alt="${esc(r.title)}" src="data:image/jpeg;base64,${data}">`
          : "",
      )
      .join("");
  }
  return `<!doctype html><html lang="${currentLanguage()}" dir="${currentLanguage() === "ar" ? "rtl" : "ltr"}"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title><style>
  @page{size:A4;margin:18mm;@bottom-right{content:counter(page);font:10pt Arial}}
  body{margin:0;color:${ink};font:12pt/1.55 ${layout === "compact" ? "Arial, sans-serif" : "Georgia, serif"};overflow-wrap:anywhere;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  header,section{border-top:3pt solid ${accent};padding-top:7mm}
  header{background:${cover};padding:9mm;text-align:${layout === "album" ? "center" : "left"}}
  section{break-before:page}
  small{font:700 10pt Arial;letter-spacing:1pt}
  h1{font-size:32pt;line-height:1.15;margin:12mm 0 5mm}
  h2{font-size:22pt;line-height:1.2;break-after:avoid}
  img{display:block;width:100%;height:auto;max-height:132mm;object-fit:contain;margin:7mm auto;break-inside:avoid}
  p{white-space:pre-wrap;widows:3;orphans:3}
  ${layout === "album" ? "section{text-align:center}section img{display:inline-block;width:46%;margin:2%;max-height:85mm}section p{text-align:left}" : ""}
  ${layout === "compact" ? "section{break-before:auto;margin-top:5mm;padding-top:3mm}section img{display:inline-block;width:30%;margin:1%;max-height:52mm}h2{font-size:16pt;margin:2mm 0}" : ""}
  ${digital ? `@media screen{html{background:${cover};scroll-snap-type:y proximity}body{max-width:760px;margin:auto}header,section{scroll-snap-align:start;box-sizing:border-box;min-height:100svh;padding:clamp(22px,6vw,56px);display:flex;flex-direction:column;justify-content:center}section{background:white;margin:0}section img,header img{max-height:53vh;width:100%;margin:12px auto}nav{display:flex;gap:14px;justify-content:space-between;margin-top:24px}a{background:${ink};color:white;text-decoration:none;border-radius:24px;padding:12px 20px;font:16px sans-serif}}@media print{nav{display:none}}` : ""}
  </style></head><body><header id="p0"><small style="color:${accent}">${ornaments[theme] ?? ""}　EVERFOLIO</small>
  ${digital && /^data:audio\/(mpeg|mp4|wav|aac);base64,/.test(music) ? `<audio controls loop style="max-width:100%" src="${esc(music)}"></audio>` : ""}
  <h1>${esc(title)}</h1><h2>${esc(name)}</h2>
  ${entries.length ? photo(entries[0], true) + "<p>" + l("Kapak", "Cover") + " · " + esc(entries[0].title) + "</p>" : ""}
  ${digital ? `<nav><a href="#p1">${l("Sunuma başla", "Start")} →</a></nav>` : ""}
  </header>${entries
    .map(
      (r, i) => `<section id="p${i + 1}">
  <small>${i + 1} / ${entries.length} · ${esc(displayDate(r.event_date, tr))}</small>
  <h2>${esc(r.title)}</h2>${photo(r)}${digital ? (videos.get(r.id) ?? []).map((url) => `<video controls playsinline preload="metadata" style="width:100%;max-height:68vh;border-radius:14px" src="${esc(url)}"></video>`).join("") : ""}<p>${esc(r.description)}</p>${digital ? `<small>${r.tags.map((t) => "#" + esc(t)).join(" ")}</small><nav><a href="#p${i}">← ${l("Geri", "Back")}</a><a href="#p${i + 1 === entries.length ? 0 : i + 2}">${i + 1 === entries.length ? l("Kapak", "Cover") : l("İleri", "Next")} →</a></nav>` : ""}</section>`,
    )
    .join("")}</body></html>`;
}
