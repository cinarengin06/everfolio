import test from "node:test";
import assert from "node:assert/strict";
import { profileFields, withProfile, studentRecords } from "../src/profiles";

test("trim profile fields and reject blank names", () => {
  assert.equal(profileFields("  ", "5", "School"), null);
  assert.deepEqual(profileFields(" Ada Su ", " ", ""), {
    display_name: "Ada Su",
    grade: null,
    school: null,
  });
});
test("editing one student keeps namesakes and avoids duplicate rows", () => {
  const ada = {
    id: "a",
    family_id: "f",
    archived_at: null,
    ...profileFields("Ada", "", "")!,
  };
  const other = { ...ada, id: "b" };
  const before = withProfile([other], ada);
  const updated = { ...ada, ...profileFields("Ada Su", " 5 ", " Okul ")! };
  assert.deepEqual(withProfile(before, updated), [
    other,
    { ...ada, display_name: "Ada Su", grade: "5", school: "Okul" },
  ]);
  assert.equal(before[1].display_name, "Ada");
});
test("first memory and duplicate checks follow the selected student", () => {
  const rows = [
    { student_id: "a", title: "Concert" },
    { student_id: "b", title: "Drawing" },
  ];
  assert.deepEqual(studentRecords(rows, "new"), []);
  assert.deepEqual(studentRecords(rows, "b"), [rows[1]]);
  assert.deepEqual(studentRecords(rows, "a"), [rows[0]]);
});
