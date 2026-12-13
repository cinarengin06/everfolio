import { test } from "node:test";
import assert from "node:assert/strict";
import { duplicate, matchingStudents, resultSchema } from "../src/intelligence";
import { exportHtml } from "../src/exportHtml";
import { fileKind } from "../src/captureRules";
import type { Student, Moment } from "../src/auth";
const x: Moment = {
  id: "1",
  title: "Robotik",
  grade: "",
  student_id: "a",
  category: "activity",
  description: "<img src=x>",
  tags: [],
  event_date: null,
  link: "https://private.invalid",
  school_year: "",
  status: "draft",
  intelligence: { hashes: ["abc"], facts: { event: "Fuar" } },
};
test("same file, related event and unrelated file", () => {
  assert.equal(duplicate([x], "other", "", ["abc"]), x);
  assert.equal(duplicate([x], "robotik", "", []), x);
  assert.equal(duplicate([x], "basketbol", "", []), undefined);
});
test("ambiguous printed names require confirmation", () => {
  const students = [
    { display_name: "Deniz" },
    { display_name: "Ege" },
  ] as Student[];
  assert.equal(matchingStudents(students, "Deniz Ege").length, 2);
  assert.equal(matchingStudents(students, "").length, 0);
});
test("PDF uses edited text without source URLs or HTML injection", () => {
  const html = exportHtml(
    "STEM",
    "D",
    0,
    [{ ...x, title: "Yeni başlık" }],
    true,
  );
  assert.match(html, /Yeni başlık/);
  assert.doesNotMatch(html, /private.invalid|<img|Robotik/);
});
test("audio limits and schema failure", () => {
  assert.equal(fileKind("a.mp3", 100000000), "audio/mpeg");
  assert.throws(() => fileKind("a.wav", 100000001));
  assert.throws(() => resultSchema.parse({ fields: { title: "unvalidated" } }));
});
