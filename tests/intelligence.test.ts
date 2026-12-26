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
test("A4 only embeds selected JPEG data, never storage URLs", () => {
  const photos = new Map([
    ["1", "AQID"],
    ["2", "BAUG"],
  ]);
  const html = exportHtml("Yıllık", "Çağrı", 2, [x], true, photos);
  assert.match(html, /size:A4/);
  assert.match(html, /Çağrı/);
  assert.equal(html.match(/data:image\/jpeg;base64,AQID/g)?.length, 2);
  assert.doesNotMatch(html, /BAUG|private.invalid/);
  photos.set("1", 'https://private.invalid/" onerror="bad');
  assert.doesNotMatch(
    exportHtml("A", "B", 1, [x], false, photos),
    /<img|private.invalid/,
  );
});
test("color PDF embeds every photo for the selected moment", () => {
  const html = exportHtml(
    "A",
    "B",
    0,
    [x],
    true,
    new Map([[x.id, ["AQID", "BAUG"]]]),
  );
  assert.match(html, /print-color-adjust:exact/);
  assert.equal(html.match(/base64,AQID/g)?.length, 2);
  assert.equal(html.match(/base64,BAUG/g)?.length, 1);
});
test("PDF layout and palette are independently configurable", () => {
  const album = exportHtml("A", "B", 1, [x], false, undefined, "album");
  const compact = exportHtml("A", "B", 1, [x], false, undefined, "compact");
  assert.match(album, /background:#E8F4ED/);
  assert.match(compact, /background:#E8F4ED/);
  assert.match(album, /width:46%/);
  assert.match(compact, /break-before:auto/);
});
test("100 entries retain order, long text and missing covers", () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({
    ...x,
    id: String(i),
    title: "Entry " + i,
    description: `Kayit-${i}: ` + "ş".repeat(5000),
  }));
  const html = exportHtml("A", "B", 0, rows, false);
  const sections = [
    ...html.matchAll(/<section id="p(\d+)">([\s\S]*?)<\/section>/g),
  ];
  assert.equal(sections.length, rows.length);
  for (const [index, row] of rows.entries()) {
    const [, page, body] = sections[index];
    assert.equal(Number(page), index + 1);
    assert.ok(body.includes(`<h2>${row.title}</h2>`));
    assert.ok(body.includes(`<p>${row.description}</p>`));
    assert.doesNotMatch(body, /<img\b/);
  }
});
test("audio limits and schema failure", () => {
  assert.equal(fileKind("a.mp3", 100000000), "audio/mpeg");
  assert.throws(() => fileKind("a.wav", 100000001));
  assert.throws(() => resultSchema.parse({ fields: { title: "unvalidated" } }));
});
