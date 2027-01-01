import test from "node:test";
import assert from "node:assert/strict";
import { formatShareMessage } from "../src/shareMessage";

test("Turkish portfolio sharing uses the sender, student and title", () => {
  assert.equal(formatShareMessage({sender: "Ceyda", student: "Çınar", title: "akademik portfolyo"}, true),
    "Ceyda, Çınar'ın akademik portfolyo isimli portfolyosunu paylaştı. Everfolio üzerinden hemen görüntüle!");
});

test("memory links use the right noun and vowel harmony", () => {
  assert.equal(formatShareMessage({sender: "Murat", student: "Ece", title: "Yılbaşı", memory: true}, true),
    "Murat, Ece'nin Yılbaşı isimli anısını paylaştı. Everfolio üzerinden hemen görüntüle!");
});

test("missing sender and title have neutral fallbacks", () => {
  assert.equal(formatShareMessage({}, true),
    "Bir aile üyesi, bir portfolyo paylaştı. Everfolio üzerinden hemen görüntüle!");
  assert.equal(formatShareMessage({student: "Çınar · 6. sınıf"}, true),
    "Bir aile üyesi, Çınar'ın portfolyosunu paylaştı. Everfolio üzerinden hemen görüntüle!");
});
