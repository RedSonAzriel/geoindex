import test from "node:test";
import assert from "node:assert/strict";
import { NATIONS } from "../src/data/nations.js";
import { SCENES } from "../src/data/scenes.js";
import { draw } from "../src/components/nation/scenes.js";

test("every timeline entry has a drawing, and every drawing is used", () => {
  const used = new Set();
  for (const [code, n] of Object.entries(NATIONS)) { assert.equal(SCENES[code].length, n.then.length, code); for (const s of SCENES[code]) { assert.equal(typeof draw[s], "function", code + " " + s); used.add(s); } }
  assert.deepEqual(Object.keys(draw).filter((s) => !used.has(s)), []);
});
test("entries about mass killing or famine never use a celebratory drawing", () => {
  for (const [code, n] of Object.entries(NATIONS)) n.then.forEach(([y, t], i) => { if (/genocide|massacre|are murdered|kills? (hundreds|more|about|up to|nearly|[0-9])|tens of thousands die/i.test(t)) assert.doesNotMatch(SCENES[code][i], /^(flag|ball|wed|free|coins|king|book)$/, code + " " + y); });
});
