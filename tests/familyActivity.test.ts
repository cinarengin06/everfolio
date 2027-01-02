import test from "node:test";
import assert from "node:assert/strict";
import { familyActivityMessage, relationshipOf } from "../src/familyActivity";

test("family notifications use the selected relationship and record category", () => {
  assert.equal(familyActivityMessage("memory", "father", "project", true), "Babası yeni bir proje ekledi.");
  assert.equal(familyActivityMessage("memory", "mother", "certificate", true), "Annesi yeni bir sertifika ekledi.");
  assert.equal(familyActivityMessage("edit", "child", "memory", true), "Çocuk bir anı kaydını güncelledi.");
  assert.equal(familyActivityMessage("memory", null, "activity", true), "Bir aile üyesi yeni bir etkinlik ekledi.");
  assert.equal(familyActivityMessage("like", "father", "memory", true), null);
  assert.equal(familyActivityMessage("memory", "father", "__proto__", true), null);
  assert.equal(relationshipOf("owner"), null);
  assert.equal(relationshipOf("father"), "father");
});
