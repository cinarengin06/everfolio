import type { Moment } from "./auth";
import { displayDate } from "./timeline";
export const portfolioPalettes = [
  { ink: "#0F2B4C", accent: "#A5372F", cover: "#FFF4E6" },
  { ink: "#193C33", accent: "#267D78", cover: "#E8F4ED" },
  { ink: "#563D29", accent: "#A86D43", cover: "#FFE4D3" },
] as const;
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
  return `<!doctype html><html lang="${tr ? "tr" : "en"}"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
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
  </style></head><body><header><small>EVERFOLIO</small>
  <h1>${esc(title)}</h1><h2>${esc(name)}</h2>
  ${entries.length ? photo(entries[0], true) + "<p>" + (tr ? "Kapak" : "Cover") + " · " + esc(entries[0].title) + "</p>" : ""}
  </header>${entries
    .map(
      (r, i) => `<section>
  <small>${i + 1} / ${entries.length} · ${esc(displayDate(r.event_date, tr))}</small>
  <h2>${esc(r.title)}</h2>${photo(r)}<p>${esc(r.description)}</p></section>`,
    )
    .join("")}</body></html>`;
}
