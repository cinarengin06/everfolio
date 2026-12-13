import test from "node:test";
import assert from "node:assert/strict";
import { filterRows, displayDate, type Entry } from "../src/timeline";
const base: Entry = {
  id: "1",
  student_id: "demo",
  title: "İlk gösteri",
  category: "activity",
  tags: ["Tiyatro"],
  description: "Sahne",
  grade: "6",
  event_date: "2026",
  link: null,
  status: "published",
  school_year: "",
};
const rows = [
  { ...base, event_date: null },
  base,
  { ...base, event_date: "2026-05", grade: "5" },
];
test("Turkish search across title, tags and grade", () => {
  assert.deepEqual(
    filterRows(rows, "ilk tiyatro GOSTERI", "activity", "2026", "6"),
    [base],
  );
  assert.equal(filterRows(rows, "", "project", "", "").length, 0);
});
test("unknown dates last without inventing precision", () => {
  assert.deepEqual(
    filterRows(rows, "", "", "", "").map((x) =>
      displayDate(x.event_date, true),
    ),
    ["Mayıs 2026", "2026", "Tarihsiz"],
  );
});
