import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseForest, features, classify, beds, matchCurves, toUnits, CURVES, ROCKS } from "../src/lib/litho.js";
const url = (p) => new URL("../" + p, import.meta.url), raw = readFileSync(url("public/litho.bin")), forest = parseForest(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), T = JSON.parse(readFileSync(url("tests/litho-check.json")));

test("the browser copy makes the same features and the same calls as the Python that trained it", () => {
  const X = features(T.depth, T.curves), r = classify(forest, X), rows = T.depth.map((_, i) => i).filter((i) => i % 25 === 0);
  rows.forEach((i, k) => T.features[k].forEach((v, j) => assert.ok(Math.abs(X[i * 12 + j] - v) < 2e-3 * Math.max(1, Math.abs(v)), i + " " + j + " " + X[i * 12 + j] + " " + v)));
  rows.forEach((i, k) => { if (r.rock[i] >= 0) assert.ok(Math.abs(r.sure[i] - Math.max(...T.probs[k])) < 0.01, i + ""); });
  const same = T.classes.filter((c, i) => r.rock[i] === c).length, seen = [...r.rock].filter((c) => c >= 0).length; assert.ok(seen > 300 && same / seen > 0.99, same + " of " + seen);
});
test("a stretch with no gamma ray, or nothing but gamma ray, gets no answer", () => {
  const n = 50, d = Array.from({ length: n }, (_, i) => i * 0.15); assert.ok([...classify(forest, features(d, { GR: Array(n).fill(80) })).rock].every((c) => c === -1)); assert.ok([...classify(forest, features(d, { RHOB: Array(n).fill(2.4) })).rock].every((c) => c === -1));
});
test("curve names and units", () => {
  assert.deepEqual(matchCurves(["DEPT", "GR", "RHOZ", "TNPH", "DTCO", "AT90", "PEFZ", "CALI"].map((name) => ({ name }))), { GR: 1, RHOB: 2, NPHI: 3, DTC: 4, RDEP: 5, PEF: 6 });
  assert.deepEqual(toUnits("NPHI", [15, 30], "%").map((x) => +x.toFixed(3)), [0.15, 0.3]); assert.deepEqual(toUnits("RHOB", [2300, 2400], ""), [2.3000000000000003, 2.4]); assert.deepEqual(toUnits("DTC", [80, 90], "us/ft"), [80, 90]); assert.ok(Math.abs(toUnits("DTC", [300], "US/M")[0] - 91.44) < 1e-9); assert.equal(CURVES.length, 6); assert.equal(ROCKS.length, forest.nc);
});
test("beds cover the log without gaps, and thin ones are joined", () => {
  const d = [0, 1, 2, 3, 3.2, 4, 5], b = beds(d, { rock: [0, 0, 1, 1, 0, 1, -1], sure: [1, 1, 1, 1, 1, 1, 0] }); assert.equal(b[0].from, 0); b.slice(1).forEach((x, i) => assert.equal(x.from, b[i].to)); assert.equal(b.at(-1).to, 5);
  assert.equal(beds([0, 1, 2, 2.1, 3, 4], { rock: [1, 1, 0, 1, 1, 1], sure: [1, 1, 1, 1, 1, 1] }).length, 1);
});
