import { test } from "node:test";
import assert from "node:assert/strict";
import { DIGITIZED_WELLS } from "../src/data/realWellLogs.js";
import { WELL_LOCATIONS } from "../src/data/wellLocations.js";
import { WELLS_KENYA } from "../src/data/wellsKenya.js";
import { LOG_RESULTS, RATING_RESULTS } from "../src/data/correlationResults.js";
import * as C from "../src/lib/correlate.js";

const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ""} ${a} is not within ${e} of ${b}`);
const logs = Object.fromEntries(DIGITIZED_WELLS.map((w) => [w.well, C.prepareLog(w)]));
const placed = WELL_LOCATIONS.filter((w) => w.lat !== null);

// WGS84 latitude/longitude to UTM zone 36N (standard series).
function utm36(lat, lng) {
  const f = 1 / 298.257223563, e = 2 * f - f * f, p = lat * Math.PI / 180, ep = e / (1 - e), k = 0.9996, a = 6378137;
  const N = a / Math.sqrt(1 - e * Math.sin(p) ** 2), T = Math.tan(p) ** 2, K = ep * Math.cos(p) ** 2, A = (lng - 33) * Math.PI / 180 * Math.cos(p);
  const M = a * ((1 - e / 4 - 3 * e * e / 64) * p - (3 * e / 8 + 3 * e * e / 32) * Math.sin(2 * p) + (15 * e * e / 256) * Math.sin(4 * p));
  return [500000 + k * N * (A + (1 - T + K) * A ** 3 / 6), k * (M + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * K) * A ** 4 / 24))];
}

test("41 wells have positions, and each agrees with the table's own X/Y", () => {
  assert.equal(placed.length, 41);
  assert.equal(placed.filter((w) => w.kind === "Exploration").length, 14);
  let close = 0;
  for (const w of placed) {
    const [x, y] = utm36(w.lat, w.lng), off = Math.hypot(x - w.utm36n[0], y - w.utm36n[1]);
    assert.ok(off < 62, `${w.name} is ${off.toFixed(0)} m off`);
    if (off < 5.2) close++; else assert.ok(w.note, w.name + " needs a note");
  }
  assert.equal(close, 33);
  assert.equal(WELL_LOCATIONS.find((w) => w.name === "Loperot-1").lat, null);
});

test("positions match the Kenya well table on name, type and outcome", () => {
  for (const w of placed) {
    const k = WELLS_KENYA.find((x) => x.name === w.name);
    assert.ok(k && k.basin === "Lokichar Basin", w.name);
    assert.equal(k.kind, w.kind, w.name);
    assert.equal(/^(Discovery|Appraisal oil)$/.test(k.outcome), w.success, w.name);
  }
});

test("a log aligns with itself, and with a shifted copy at the right depth", () => {
  const a = logs["Emekuya-1"], self = C.alignLogs(a, a);
  near(self.score, 1, 1e-9);
  assert.equal(self.shift_m, 0);
  const src = DIGITIZED_WELLS.find((w) => w.well === "Emekuya-1"), cut = 80; // the copy starts lower, off the 1 m grid
  const part = C.prepareLog({ well: "part", depth: src.depth.slice(cut), curves: Object.fromEntries(Object.entries(src.curves).map(([k, v]) => [k, v.slice(cut)])) });
  const r = C.alignLogs(a, part);
  assert.ok(r.score > 0.9, "score " + r.score);
  near(r.shift_m, 0, 4, "same depths in both");
});

test("alignment paths only move down, and stay inside the allowed stretch", () => {
  const r = C.alignLogs(logs["Etom-1"], logs["Emekuya-1"]);
  r.path.forEach(([i, j], k) => {
    assert.ok(Math.abs(i - j - r.shift) <= C.LOG_DEFAULTS.band);
    if (k) assert.ok(i >= r.path[k - 1][0] && j >= r.path[k - 1][1] && i + j > r.path[k - 1][0] + r.path[k - 1][1]);
  });
});

test("nulls stay null and never become zeros", () => {
  const p = C.prepareLog({ well: "x", depth: [0, 1, 2, 3], curves: { GR: [10, null, 30, 20], VSH: [null, null, null, null] } });
  assert.deepEqual(p.raw.GR, [10, null, 30, 20]);
  assert.ok(p.z.VSH.every((v) => v === null) && p.z.DT.every((v) => v === null));
});

test("the null model separates a true match from an unrelated pair", () => {
  const a = logs["Etom-1"];
  assert.ok(C.nullTest(a, C.distortedCopy(a, 1, C.rng(3)), { runs: 39 }).p <= 0.05);
  assert.ok(C.nullTest(logs["Ekales-2"], logs["Agete-1"], { runs: 39 }).p > 0.2);
});

test("saved results are current, and no log pair is claimed as proven", () => {
  assert.equal(LOG_RESULTS.length, 6);
  for (const r of LOG_RESULTS) {
    near(C.alignLogs(logs[r.a], logs[r.b]).score, r.score, 0.001, r.a + " " + r.b);
    assert.ok(r.pAdjusted > 0.05, "a pair now passes: rewrite the page text and docs/correlation.md");
  }
  const v = C.validateRating(WELL_LOCATIONS, { draws: 50 });
  near(v.brier, RATING_RESULTS.brier, 0.001);
  near(v.brierBase, RATING_RESULTS.brierBase, 0.001);
  assert.ok(RATING_RESULTS.diff > 0, "the rating now beats the average: rewrite the page text and docs/correlation.md");
});

test("beta quantiles match known values", () => {
  near(C.betaQuantile(1, 1, 0.1), 0.1, 0.002);
  near(C.betaQuantile(2, 1, 0.5), Math.SQRT1_2, 0.002);
  near(C.betaQuantile(0.5, 0.5, 0.1), Math.sin(Math.PI * 0.05) ** 2, 0.002);
});

test("the held-out field never informs its own prediction", () => {
  const flip = WELL_LOCATIONS.map((w) => (w.field === "Etom" ? { ...w, success: false } : w));
  const p = (list) => C.leaveFieldOut(list).filter((r) => r.field === "Etom").map((r) => r.p);
  assert.deepEqual(p(flip), p(WELL_LOCATIONS));
});

test("appraisal wells never change the rate", () => {
  const at = { lat: 2.3, lng: 35.78 }, all = C.rateLocation(at, WELL_LOCATIONS);
  assert.ok(all.ok);
  assert.equal(all.rate, C.rateLocation(at, WELL_LOCATIONS.filter((w) => w.kind === "Exploration")).rate);
});

test("a deep target widens the range and never raises the rate by dropping dry holes", () => {
  const at = { lat: 2.3, lng: 35.78 }, any = C.rateLocation(at, WELL_LOCATIONS), deep = C.rateLocation({ ...at, depth_m: 2300 }, WELL_LOCATIONS);
  assert.ok(deep.ok && deep.evidence < any.evidence && deep.rate <= any.rate);
  assert.ok(deep.high - deep.low > any.high - any.low);
});

test("the range widens as evidence thins, then the tool refuses", () => {
  const mid = C.rateLocation({ lat: 2.42, lng: 35.72 }, WELL_LOCATIONS), edge = C.rateLocation({ lat: 2.08, lng: 35.83 }, WELL_LOCATIONS);
  assert.ok(mid.ok && edge.ok && mid.evidence > edge.evidence);
  assert.ok(edge.high - edge.low > mid.high - mid.low);
  for (const at of [{ lat: 3.2, lng: 35.8 }, { lat: 2.3, lng: 36.4 }, { lat: -10, lng: 40.5 }, { lat: 2.3, lng: 35.78, basin: "rovuma" }, { lat: 2.3, lng: 35.78, depth_m: 5000 }]) {
    const r = C.rateLocation(at, WELL_LOCATIONS);
    assert.equal(r.ok, false);
    assert.match(r.reason, /Not enough data/);
    assert.equal(r.rate, undefined);
  }
  for (const bad of [{ lat: undefined, lng: 35 }, { lat: NaN, lng: 35 }, { lat: 95, lng: 35 }, { lat: 2.3, lng: 35.78, depth_m: -1 }]) assert.equal(C.rateLocation(bad, WELL_LOCATIONS).ok, false);
});
