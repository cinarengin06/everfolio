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

test("calendar month labels preserve the stored date at month boundaries", () => {
  assert.equal(displayDate("2026-12-31", true), "31 Aralık 2026");
  assert.equal(displayDate("2027-01-01", true), "1 Ocak 2027");
  assert.equal(displayDate("2026-11-30", true), "30 Kasım 2026");
  assert.equal(displayDate("2026-12", true), "Aralık 2026");
});
