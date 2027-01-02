import { dateLocale, localize as l } from "./languages";
import { normalizeGrade } from "./grade";
import type { Moment } from "./auth";
export type Entry = Moment & { created_by?: string; created_at?: string };
export function entryYear(row: Pick<Moment, "event_date" | "school_year">) {
  return (row.event_date || row.school_year).match(/^\d{4}/)?.[0] ?? "";
}

export function filterRows(
  rows: Entry[],
  q: string,
  category: string,
  year: string,
  grade: string,
) {
  const fold = (s: string) =>
    s
      .toLocaleLowerCase("tr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("ı", "i");
  const terms = fold(q.trim()).split(/\s+/);
  return rows
    .filter((r) => {
      const text = fold(
        [r.title, r.description, r.school_year, r.grade, ...r.tags].join(" "),
      );
      return (
        (!category || r.category === category || (category === "achievement" && r.category === "certificate")) &&
        (!year || entryYear(r) === year) &&
        (!grade || normalizeGrade(r.grade) === normalizeGrade(grade)) &&
        terms.every((t) => text.includes(t))
      );
    })
    .sort((a, b) => (b.event_date ?? "").localeCompare(a.event_date ?? ""));
}
export function displayDate(d: string | null, tr: boolean) {
  if (!d) return l("Tarihsiz", "Undated");
  if (d.length === 4) return d;
  const [, m, day] = d.split("-");
  // The middle of the month avoids month-boundary shifts in native Intl formatters.
  const month = new Date(Date.UTC(2000, Number(m) - 1, 15, 12)).toLocaleString(
    dateLocale("en-US"),
    { month: "long", timeZone: "UTC", calendar: "gregory" },
  );
  return (day ? Number(day) + " " : "") + month + " " + d.slice(0, 4);
}
