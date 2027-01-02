import test from "node:test";
import assert from "node:assert/strict";
import cameroon from "../src/components/sand/cameroon.js";

test("Cameroon's sand story is in order, sourced, and names who did the harm", () => {
  const ys = cameroon.map((e) => parseInt(e.y, 10)); assert.deepEqual(ys, [...ys].sort((a, b) => a - b)); assert.equal(cameroon.length, 14);
  for (const e of cameroon) { assert.ok(e.src.length && e.src.every((s) => s[1].startsWith("https://")), e.y); assert.equal(typeof e.draw, "function"); assert.ok(e.tone >= 0 && e.tone <= 1); }
  for (const e of cameroon.filter((e) => ["1700s", "1884", "1895", "1914", "1916", "1955"].includes(e.y))) assert.ok(e.by.length > 5, e.y);
});
test("every scene draws from start to end without an error", () => {
  const c = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { if (typeof v === "string") assert.doesNotMatch(v, /NaN|undefined/); o[k] = v; return true; } });
  for (const e of cameroon) for (let t = 0; t < 30; t += 0.7) e.draw(c, t, [[[200, 40], [400, 40], [420, 260], [220, 260]]]);
});
