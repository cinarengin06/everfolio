import { test } from "node:test";
import assert from "node:assert/strict";
import { dateValue, fileKind, urlValue } from "../src/captureRules";
test("date precision and links", () => {
  for (const d of ["2024", "2024-02", "2024-02-29"])
    assert.equal(dateValue.parse(d), d);
  assert.equal(dateValue.parse(""), null);
  for (const d of ["2023-02-29", "2024-13", "2024-04-31"])
    assert.throws(() => dateValue.parse(d));
  assert.throws(() => urlValue.parse("javascript:void(0)"));
});
test("attachment types and boundaries", () => {
  for (const [ext, n] of Object.entries({
    JPG: 20,
    png: 20,
    webp: 20,
    heic: 20,
    mp4: 100,
    mov: 100,
    pdf: 30,
    docx: 30,
    pptx: 30,
  })) {
    assert.ok(fileKind("demo." + ext, n * 1e6));
    assert.throws(() => fileKind("demo." + ext, n * 1e6 + 1));
  }
  for (const name of ["demo.exe", "demo.docm", "demo.pdf.exe"])
    assert.throws(() => fileKind(name, 1));
});
