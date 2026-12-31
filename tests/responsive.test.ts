import assert from "node:assert/strict";
import { test } from "node:test";
import { responsiveLayout } from "../src/responsive";

test("narrow Android layout uses stacked actions and two home cards", () => {
  const r = responsiveLayout(320, 1);
  assert.equal(r.stackLogin, true);
  assert.equal(r.stackCapture, true);
  assert.equal(r.homeColumns, 2);
  assert.equal(r.entryColumns, 3);
});
test("typical 360dp screen keeps two capture choices and wraps home cards", () => {
  const r = responsiveLayout(360, 1);
  assert.equal(r.stackLogin, false);
  assert.equal(r.stackCapture, false);
  assert.equal(r.homeColumns, 2);
});
test("412dp standard-size screen keeps four home cards", () => {
  const r = responsiveLayout(412, 1);
  assert.equal(r.compact, false);
  assert.equal(r.homeColumns, 4);
  assert.equal(r.entryColumns, 5);
});
test("larger accessibility text reduces column count", () => {
  const r = responsiveLayout(393, 1.3);
  assert.equal(r.stackLogin, true);
  assert.equal(r.stackCapture, true);
  assert.equal(r.homeColumns, 2);
});
test("very large text permits full-width cards and fewer actions", () => {
  const r = responsiveLayout(360, 2);
  assert.equal(r.homeColumns, 1);
  assert.equal(r.entryColumns, 2);
});
test("wide displays use the same max width as portfolio screen", () => {
  assert.deepEqual(responsiveLayout(1000, 1), responsiveLayout(600, 1));
});
