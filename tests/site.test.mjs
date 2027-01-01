import test from "node:test";
import assert from "node:assert/strict";
import { site, siteList, BASES, MOST_GAS } from "../src/sim/site.js";
import * as V from "../src/sim/vessel.js";
import * as P from "../src/sim/plant.js";
import { LESSONS, blank, score } from "../src/sim/lessons.js";
import * as H from "../src/sim/records.js";
import { BASINS } from "../src/data/basins.js";
import { PROJECTS } from "../src/data/projects.js";
import { readUrl, toUrl } from "../src/route.js";

const venus = site("project-venus"), run = (s, sec) => V.step(s, sec);
test("every basin and project has a site that fits, says what is assumed, and runs two hours untouched", () => {
  const all = siteList(); assert.equal(all.length, BASINS.length + PROJECTS.length);
  for (const x of all) { const s = site(x.id); assert.ok(s, x.id); assert.ok(s.guess.length && s.each.gas <= MOST_GAS + 1e-9 && s.D > 0.3 && s.D < 4, x.id); const v = run(V.create(s), 7200); assert.ok(!v.tripped && !v.alarms.length, x.id + " " + v.tripped); }
  for (const b of Object.keys(BASES)) assert.equal(site("basin-lamu", b).base, b); assert.equal(site("basin-nowhere"), null); assert.equal(site("x"), null);
});
test("recorded figures are used where they exist", () => { assert.equal(venus.depth, 3000); assert.equal(venus.flow.oil, 150000); assert.match(venus.from.join(), /announced output/); assert.equal(site("project-moz_lng").base, "land"); });
test("nothing is made or lost: what goes in, less what comes out, is what the vessel gained", () => {
  const s = V.create(venus); run(s, 60); const a = s.Vw + s.Vo; let net = 0; s.waterUp = 1.2; for (let i = 0; i < 1200; i++) { run(s, 0.5); net += (s.in.water + s.in.oil - s.out.water - s.out.oil - s.oily) * 0.5; } assert.ok(Math.abs(s.Vw + s.Vo - a - net) < 1e-3 * s.V, String(s.Vw + s.Vo - a - net));
});
test("half full by height is half full by volume, and height undoes fill", () => { assert.ok(Math.abs(V.fill(0.5) - 0.5) < 1e-9); for (const h of [0.1, 0.25, 0.8]) assert.ok(Math.abs(V.height(V.fill(h)) - h) < 1e-6); });
test("controllers bring a healthy separator back after more water and after a slug", () => { const s = V.create(venus); s.waterUp = 1.4; s.slug = 90; run(s, 7200); assert.ok(!s.tripped && Math.abs(s.pv.water - 50) < 4, String(s.pv.water)); });
test("each fault shows the way its description says", () => {
  const go = (k, f) => { const s = V.create(venus); run(s, 600); V.breakValve(s, k, f); if (k === "water") s.waterUp = 1.45; else s.inflow = 1.25; run(s, 1500); return s; };
  const a = go("water", "stuck"); assert.ok(a.loops.water.op - a.loops.water.pos > 15 && a.pv.water > 60);
  assert.ok(go("water", "air").tripped); assert.equal(go("water", "air").loops.water.pos, 0); assert.ok(go("gas", "air").loops.gas.pos > 99); assert.match(go("gas", "stuck").tripped, /Pressure/);
  const w = V.create(venus); run(w, 600); const was = w.loops.water.op; V.breakValve(w, "water", "worn"); run(w, 5000); assert.ok(was - w.loops.water.op > 10);
  const j = V.create(venus); V.breakValve(j, "water", "sticky"); j.waterUp = 1.4; const seen = new Set(); for (let i = 0; i < 300; i++) { run(j, 10); seen.add(Math.round(j.loops.water.pos)); } assert.ok(seen.size > 1 && seen.size < 40);
});
test("a valve cannot be repaired under pressure, or by changing the wrong part", () => {
  const s = V.create(venus); run(s, 300); V.breakValve(s, "water", "stuck"); assert.match(V.repair(s, "water", "plug"), /Isolate/); V.isolate(s, "water"); assert.match(V.repair(s, "water", "spring"), /good order/); assert.equal(V.repair(s, "water", "plug"), null); V.restore(s, "water"); run(s, 3600); assert.ok(!s.tripped && !s.alarms.length);
});
test("a shutdown stops every flow until someone restarts", () => { const s = V.create(venus); V.breakValve(s, "oil", "air"); run(s, 3000); assert.ok(s.tripped); const v = s.Vw; run(s, 600); assert.equal(s.Vw, v); s.loops.oil.fault = null; V.restart(s); run(s, 3600); assert.ok(!s.tripped); });
test("a recording is read back, columns are guessed, and the stuck valve is found", () => {
  const s = V.create(venus); run(s, 600); V.breakValve(s, "water", "stuck"); s.waterUp = 1.45; run(s, 2400); const f = H.parse(H.toCsv(s.history)), m = H.guess(f); assert.equal(Object.keys(m).length, 9); const k = H.findStuck(f, m); assert.equal(k.length, 1); assert.equal(k[0].valve, "water"); assert.ok(k[0].from >= 595 && k[0].from < 1000);
  const healthy = run(V.create(venus), 3600); const g = H.parse(H.toCsv(healthy.history)); assert.deepEqual(H.findStuck(g, H.guess(g)), []);
});
test("odd files are handled: dates, semicolons with decimal commas, gaps, wrong order and nonsense", () => {
  const f = H.parse('Time;Water level;Pressure PT-103\n2026-12-20 10:02;51,5;20,1\n2026-12-20 10:00;50,5;20,0\n2026-12-20 10:01;;20,2\n'); assert.ok(f.clock && !f.bad); assert.equal(f.rows[0].v[1], 50.5); const m = H.guess(f); assert.equal(H.at(f, m, f.rows[1].t).water, 50.5); assert.equal(H.at(f, m, f.rows[1].t).gas, 20.2);
  assert.ok(H.parse("").bad); assert.ok(H.parse("a,b\nx,y\nx,y\nx,y").bad); assert.ok(H.parse("t,a\n1,2\n1,3\n1,4").bad);
});
test("a site has its own address", () => { assert.equal(toUrl({ page: "site", site: "basin-rovuma_off" }), "/site/basin-rovuma_off"); const r = readUrl(new URL("https://x.test/site/project-venus")); assert.deepEqual([r.page, r.site], ["site", "project-venus"]); assert.equal(readUrl(new URL("https://x.test/site")).page, "site"); });
test("the whole plant runs steadily everywhere when nothing is broken", () => { for (const x of siteList()) { const s = P.create(site(x.id)); P.step(s, 3600); assert.ok(P.calm(s), x.id + " " + s.tripped); } });
test("a stopped pump spreads: full tank, flooded separator, liquid to the compressor; the spare pump prevents it", () => {
  const go = (spare) => { const s = P.create(venus); P.step(s, 1800); P.breakUnit(s, "pump", "trip"); if (spare) P.sparePump(s, true); P.step(s, 5400); return s; }, bad = go(false), good = go(true);
  assert.ok(bad.plant.tank > 90 && bad.tripped && bad.plant.faults.compressor); assert.ok(!good.tripped && good.plant.tank < 60);
  assert.match(P.fixUnit(bad, "compressor"), /Drain/); P.drain(bad); assert.equal(P.fixUnit(bad, "compressor"), null);
});
test("a stopped compressor sends the gas to the flare and not into the sales line", () => { const s = P.create(venus); P.step(s, 1800); P.breakUnit(s, "compressor", "trip"); P.step(s, 600); const made = s.plant.made.gas; P.step(s, 600); assert.ok(s.plant.flareNow > 0.8); assert.ok(s.plant.made.gas - made < 1); });
test("every lesson can be finished well, and scores badly when ignored", () => {
  for (const l of LESSONS) {
    const play = (act) => { const s = P.create(venus); P.step(s, 1800); l.start(s); s.plant.flared = s.plant.dirty = 0; const r = blank(), t0 = s.t; let down = false; while (s.t - t0 < l.minutes * 60) { P.step(s, 10); if (s.tripped && !down) r.trips++; down = !!s.tripped; if (act && s.t - t0 > 120) { act(s); act = null; r.found = s.t - t0; } if (P.calm(s)) { r.done = s.t - t0; break; } } return score(r, s.plant, l).total; };
    const good = play((s) => { if (l.valve) { const k = l.valve, f = s.loops[k].fault; V.isolate(s, k); if (f) V.repair(s, k, V.FAULTS[f.type].part); V.restore(s, k); } if (l.unit) P.fixUnit(s, l.unit); }), none = play(null);
    assert.ok(good >= 85, l.id + " good " + good); assert.ok(none <= 55, l.id + " ignored " + none); }
});
