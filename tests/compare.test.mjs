import test from "node:test";
import assert from "node:assert/strict";
import { compareRows, readSet } from "../src/data/compare.js";
import { BASINS } from "../src/data/basins.js";
import { readUrl, toUrl } from "../src/route.js";
const by = (...ids) => ids.map((id) => BASINS.find((b) => b.id === id)), row = (r, l) => r.find((x) => x.label.startsWith(l));

test("a leader is marked only when the figures are the same kind", () => {
  const same = compareRows(by("sirte", "niger_delta")), mixed = compareRows(by("sirte", "rovuma_off"));
  assert.equal(row(same, "Oil").best, 0); assert.equal(row(same, "Gas").best, 1);
  assert.equal(row(mixed, "Gas").best, null); assert.match(row(mixed, "What").note, /different kinds/);
});
test("any two basins compare with no blanks or broken text", () => {
  for (let i = 0; i + 3 < BASINS.length; i += 3) for (const r of compareRows(BASINS.slice(i, i + 4))) {
    assert.equal(r.cells.length, 4);
    for (const c of r.cells) assert.ok(c.text && !/undefined|NaN|null/.test(c.text + (c.small || "")), r.label + ": " + c.text);
  }
});
test("the chosen basins live in the address, unknown ones are dropped, and four is the limit", () => {
  assert.equal(readUrl(new URL(toUrl({ page: "compare", set: "lamu,anza" }), "https://x.y")).set, "lamu,anza");
  assert.deepEqual(readSet("lamu,nope,lamu,anza", BASINS), ["lamu", "anza"]);
  assert.equal(readSet(BASINS.slice(0, 9).map((b) => b.id).join(","), BASINS).length, 4);
});
