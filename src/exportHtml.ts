import type { Moment } from "./auth";
import { displayDate } from "./timeline";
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
) {
  return (
    '<!doctype html><meta charset="utf-8"><style>@page{margin:18mm}body{color:' +
    ["#26344D", "#343434", "#65491C"][theme] +
    ";font:16px/1.6 " +
    (theme === 1 ? "Arial" : "Georgia") +
    ";overflow-wrap:anywhere}header{border-bottom:3px solid #D6B47C;padding:30px 0}h1{font-size:36px}section{break-inside:avoid;padding:18px 0;border-bottom:1px solid #ddd}p{white-space:pre-wrap}</style><header>everfolio. &nbsp; / &nbsp; " +
    esc(name) +
    "<h1>" +
    esc(title) +
    "</h1>" +
    (entries.length
      ? "<small>" +
        (tr ? "Kapak" : "Cover") +
        " · " +
        esc(entries[0].title) +
        "</small>"
      : "") +
    "</header>" +
    entries
      .map(
        (r) =>
          "<section><small>" +
          esc(displayDate(r.event_date, tr)) +
          "</small><h2>" +
          esc(r.title) +
          "</h2><p>" +
          esc(r.description) +
          "</p></section>",
      )
      .join("")
  );
}
