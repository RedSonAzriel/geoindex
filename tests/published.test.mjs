import test from "node:test";
import assert from "node:assert/strict";
import { BASINS } from "../src/data/basins.js";
import { PUBLISHED, NOTHING_FOUND, KIND, publishedFor, line } from "../src/data/published.js";
import { factsFor } from "../src/data/specialists.js";

test("every figure names its kind, maker, date and source, and sits in a basin with no range", () => {
  for (const x of PUBLISHED) {
    const b = BASINS.find((y) => y.id === x.basin); assert.ok(b, x.basin);
    assert.equal(b.est, "none", x.basin);
    assert.ok(KIND[x.kind] && x.by && /^20\d\d(-\d\d){0,2}$/.test(x.date) && /^https:/.test(x.url), x.what);
    assert.ok(/\d/.test(x.figure) && !x.figure.endsWith("."));
  }
});
test("the figures do not leak into the basin's own range", () => {
  for (const id of new Set(PUBLISHED.map((x) => x.basin))) { const b = BASINS.find((y) => y.id === id); for (const k of ["estimated_oil_mmbo", "estimated_gas_tcf"]) assert.deepEqual(Object.values(b[k]), [null, null, null], id); }
});
test("specialists can quote them, with the kind attached", () => {
  const f = factsFor("How much oil is in the Walvis Basin?", "reservoir", BASINS, {}, Date.parse("2026-12-30T12:00:00Z")).facts.find((x) => /PEL 94/.test(x.text));
  assert.ok(f, "missing"); assert.match(f.text, /Not yet found/); assert.match(f.url, /^https/);
  assert.equal(publishedFor("lamu").length, 0); assert.match(line(publishedFor("orange_na")[0]), /Mopane: high case/);
});
test("every basin without a range either has a figure or is recorded as searched, never both", () => {
  const have = new Set(PUBLISHED.map((x) => x.basin)), none = BASINS.filter((b) => b.est === "none").map((b) => b.id);
  for (const id of none) assert.notEqual(have.has(id), NOTHING_FOUND.includes(id), id);
  assert.equal(have.size + NOTHING_FOUND.length, none.length);
});
