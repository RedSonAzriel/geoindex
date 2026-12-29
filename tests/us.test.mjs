import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as S from "../src/forecast/section.js";
import * as M from "../src/forecast/marcellus.js";
import * as P from "../src/forecast/porosity.js";
const read = (n) => JSON.parse(readFileSync(new URL("../public/" + n + ".json", import.meta.url)));

for (const a of S.AREAS) test(a.name + ": data is whole, layers in order, every named place has wells", () => {
  const d = read(a.file), g = read("logs-" + a.id), n = S.layersOf(d);
  assert.equal(d.wells.length % (d.per || 8), 0); assert.equal(g.wells.length % 3, 0); assert.ok(n.includes(a.top));
  for (const l of n) assert.equal(d.layers[l].length, d.nx * d.ny);
  for (const [name, lat, lon] of a.places) {
    const r = S.slice(d, { lat, lon, half: 1 }); assert.ok(r.wells.length >= 1, name + " has no wells");
    for (const p of r.line) { const t = n.map((l) => p.tops[l]).filter(Boolean); assert.deepEqual(t, [...t].sort((x, y) => x - y), name); }
    for (const w of r.wells) assert.ok(w.tvd >= 500 && w.tvd <= 20000 && w.oil < 200 && w.gas < 5000, name + " " + JSON.stringify(w));
    assert.ok(S.logsNear(g, lat, lon).length >= 1, name + " has no logs near");
  }
});
test("distances use the area's own latitude", () => {
  const d = { ...read("section-marcellus"), wells: [] }, lat = 39.5, lon = -80.5, x = lon * d.cx - d.origin[0], y = lat * 69 - d.origin[1];
  for (const k of [0, 1]) d.wells.push((x + k) * 100, (y - 1) * 100, (x + k) * 100, (y + 1) * 100, 550, 100, 0, 100001, 3500);
  const r = S.slice(d, { lat, lon, half: 2 }); assert.equal(r.wells.length, 2); assert.ok(Math.abs(r.wells[1].at - r.wells[0].at - 5280) < 60); assert.equal(r.wells[0].gas, 350);
});
test("West Virginia well numbers and links", () => { assert.equal(S.apiLabel(100124, "WV"), "47-001-00124"); assert.ok(S.logUrl(100124, "WV").endsWith("=4700100124")); });

const md = read("marcellus"), wells = M.read(md);
test("Marcellus wells are complete", () => {
  assert.equal(wells.length, 16248);
  assert.deepEqual(["PA", "WV", "OH"].map((s) => wells.filter((w) => w.st === s).length), [12174, 4013, 61]);
  assert.ok(wells.every((w) => w.op !== undefined && w.gas < 25000 && w.len < 30000));
});
test("forecast: length counts only where it is public, and it stops where there are no wells", () => {
  const at = (la, lo, o) => { const [x, y] = M.toXY(md, la, lo); return M.forecast(wells, x, y, o); };
  const a = at(39.3, -80.75, { length: 10000 }), b = at(39.3, -80.75, { length: 5000 }); assert.equal(a.way, "foot"); assert.ok(Math.abs(a.gas / b.gas - 2) < 1e-9);
  const c = at(41.75, -75.85, { length: 10000 }), e = at(41.75, -75.85, { length: 5000 }); assert.equal(c.way, "well"); assert.equal(c.gas, e.gas);
  for (const f of [a, c]) assert.ok(f.low < f.gas && f.gas < f.high && f.gas > 500 && f.gas < 20000);
  assert.equal(at(39.9, -76), null);
});
test("forecast is a weighted middle of like wells", () => {
  const w = Array.from({ length: 25 }, (_, i) => ({ x: i / 10, y: 0, st: "WV", api: i, first: 180, gas: 2000, len: 10000 }));
  const f = M.forecast(w, 0, 0, { length: 10000, asOf: 204 }); assert.ok(Math.abs(f.gas - 2000 * Math.exp(0.1)) < 1e-6);
  assert.equal(M.forecast(w, 0, 0, { asOf: 185 }), null, "wells without a full year must not count");
});
test("porosity: a rock built from known parts gives its porosity back", () => {
  const phi = 0.08, vk = 0.07, s = { grain: 2.78, kerogen: 1.3, fluid: 1 }, bulk = phi * 1 + vk * 1.3 + (1 - phi - vk) * 2.78, toc = vk * 1.3 / bulk / P.PER_CARBON * 100;
  assert.ok(Math.abs(P.porosity(bulk, { ...s, toc }) - phi) < 1e-12); assert.ok(Math.abs(P.grainFromCore(bulk, phi, { toc }) - 2.78) < 1e-12);
  assert.ok(Math.abs(P.porosity(2.71)) < 1e-12); assert.ok(Math.abs(P.porosity(2.71 - 1.71 * 0.1) - 0.1) < 1e-12);
});
test("porosity page claims match the data", () => {
  const d = read("porosity"); assert.equal(d.core.length, 38); assert.equal(d.marcellus.length, 28);
  assert.equal(P.mean(d.core.map((c) => c[1])).toFixed(1), "8.2"); assert.equal(P.mean(d.core.map((c) => c[2])).toFixed(1), "4.1");
  const t = d.marcellus.filter((w) => w.phie !== null); assert.equal(t.length, 10); assert.equal(P.mean(t.map((w) => w.toc)).toFixed(1), "3.1");
  const miss = (g) => Math.abs(P.mean(t.map((w) => P.porosity(w.rhob, { grain: g, toc: w.toc }) - w.phie))); assert.ok(miss(2.76) < miss(2.74) && miss(2.76) < miss(2.78));
});
test("layer wording never claims more than the map knows", () => {
  const d = { order: ["A", "B", "C"], miss: { A: [50, 100], B: [50, 100], C: [50, 100] } };
  assert.equal(S.zoneText({}, 9000, d), "No layer map here");
  assert.equal(S.zoneText({ A: 5000, B: 6000, C: 7000 }, 5500, d), "A");
  assert.equal(S.zoneText({ A: 5000, B: 6000, C: 7000 }, 4000, d), "Above the A");
  assert.equal(S.zoneText({ A: 5000, C: 7000 }, 6000, d), "A or a layer under it");
  assert.equal(S.zoneText({ A: 5000, B: 6000 }, 9000, d), "B or a layer under it");
  assert.equal(S.zoneText({ A: 5000, B: 5060, C: 5110 }, 5080, d), "A, B or C (within map error)");
  const wv = read("section-marcellus"), h = S.slice(wv, { lat: 39.19, lon: -80.5 }); assert.match(S.zoneText(h.line[12].tops, 5970, wv), /Marcellus.*within map error/);
  const e = read("section-southtexas"), r = S.slice(e, { lat: 28.35, lon: -99.1 }); assert.equal(S.zoneText(r.line[12].tops, 10030, e), "No layer map here");
});
test("a well that changed hands mid-year keeps all its months", () => {
  const at = (n) => wells.find((w) => w.st === "WV" && w.api === n).gas; assert.equal(at(5102103), 2264); assert.equal(at(4105707), 7720);
});

test("Utica: Ohio wells carry a length and a first year, and the forecast scales with length", () => {
  const u = read("utica"), w = M.read(u), [x, y] = M.toXY(u, 40.02, -80.95), f = (length) => M.forecast(w, x, y, { length, play: "utica" });
  assert.deepEqual(["OH", "PA", "WV"].map((s) => w.filter((q) => q.st === s).length), [3641, 478, 126]);
  assert.equal(f(10000).way, "foot"); assert.ok(Math.abs(f(10000).gas / f(5000).gas - 2) < 1e-9); assert.ok(f(10000).gas > 1000 && f(10000).gas < 15000);
  const mar = new Set(wells.map((q) => q.st + q.api)); assert.equal(w.filter((q) => mar.has(q.st + q.api)).length, 0, "a well must not be in both plays");
});
test("West Virginia Utica keeps its 2020 gas, which the state posts as a zip", () => {
  const w = M.read(read("utica")), g = (n) => w.find((q) => q.st === "WV" && q.api === n).gas; assert.equal(g(5101938), 4036); assert.equal(g(5102147), 4359);
});
test("3D scene: paths, rock columns, ground and sun", async () => {
  const T = await import("../src/forecast/scene3d.js"), d = read("midland-section"), w = T.wellList(d);
  assert.equal(w.length, 27436); assert.ok(w.every((q, i) => !i || w[i - 1].month <= q.month), "oldest first");
  const p = T.wellPath({ x1: 0, y1: 0, x2: 2, y2: 0, tvd: 9000 }); assert.deepEqual(p[0], [0, 0, 0]);
  assert.ok(Math.abs(p[p.length - 1][0] - 2) < 1e-9 && p[p.length - 1][2] === 9000); assert.ok(p.every((q, i) => !i || q[2] >= p[i - 1][2] - 1e-9), "never goes back up");
  assert.equal(T.inside(p, 50, 50, 5), null); assert.ok(T.inside(p, 1, 0, 0.8).every((q) => Math.abs(q[0] - 1) <= 0.8));
  const [x, y] = T.toXY(d, 32.05, -101.95), c = T.column(d, x, y, 12500); assert.deepEqual(c.map((q) => q[0]), [null, "Upper Spraberry", "Lower Spraberry", "Dean", "Wolfcamp", "Strawn"]);
  assert.ok(c.every((q, i) => q[2] > q[1] && (!i || q[1] === c[i - 1][2]))); assert.equal(c[5][2], 12500);
  const [la, lo] = T.toLatLon(d, x, y); assert.ok(Math.abs(la - 32.05) < 1e-9 && Math.abs(lo + 101.95) < 1e-9);
  const b = readFileSync(new URL("../public/midland-ground.bin", import.meta.url)), g = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); assert.equal(g.length, T.GROUND.w * T.GROUND.h);
  const h = T.groundAt(g, 31.9425, -102.2019); assert.ok(h > 2820 && h < 2920, "Midland airport is 2,871 ft up, got " + h); assert.equal(T.groundAt(g, 40, -100), null);
  const u = new URL(T.photoUrl(d, x, y, 5, 2048)), [w0, s0, e0, n0] = u.searchParams.get("bbox").split(",").map(Number), [pw, ph] = u.searchParams.get("size").split(",").map(Number);
  assert.ok(Math.abs((e0 - w0) / pw - (n0 - s0) / ph) < 1e-7, "photo pixels must be square in degrees, or the server widens the box");
  assert.ok(c[5][3], "nothing is mapped below the Strawn");
  const noon = T.sun(new Date("2026-06-21T18:50:00Z"), 32, -102); assert.ok(Math.abs(noon.up - 81.4) < 1 && Math.abs(noon.az - 180) < 12, JSON.stringify(noon));
  const night = T.sun(new Date("2026-12-21T07:00:00Z"), 32, -102); assert.ok(night.up < -60);
  const rise = T.sun(new Date("2026-03-20T13:00:00Z"), 32, -102); assert.ok(Math.abs(rise.up) < 4 && Math.abs(rise.az - 90) < 4, JSON.stringify(rise));
});
