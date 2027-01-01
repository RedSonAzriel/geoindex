import { test } from "node:test";
import assert from "node:assert/strict";
import * as P from "../src/forecast/projects.js";
import { PROJECTS } from "../src/data/projects.js";
import { BASINS } from "../src/data/basins.js";
import { npv } from "../src/forecast/economics.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);
const near = (a, b, pct) => assert.ok(Math.abs(a / b - 1) <= pct / 100, a + " vs " + b);
const v = { oilPrice: 60, oilCost: 12, lngPrice: 9, lngCost: 2.5, rate: 0.1, decline: 0.12, build: 4 };
const get = (id) => PROJECTS.find((p) => p.id === id);

test("every project has a known basin, sources and a note, and gaps stay null", () => {
  assert.equal(new Set(PROJECTS.map((p) => p.id)).size, PROJECTS.length);
  for (const p of PROJECTS) {
    const b = BASINS.find((x) => x.id === p.basin);
    assert.ok(b && [b.country].concat(b.also || []).includes(p.country), p.id);
    assert.ok(p.note && p.sources.length && p.sources.every((s) => s[0] && /^https:/.test(s[1])), p.id);
    assert.ok(["oil", "lng"].includes(p.kind) && p.output > 0);
    for (const k of ["start", "recoverable", "capex"]) assert.ok(p[k] === null || p[k] > 0, p.id + " " + k);
  }
});

test("oil output never passes the plateau or the barrels in the ground, and only falls after the peak", () => {
  for (const p of PROJECTS.filter((x) => x.kind === "oil" && x.recoverable)) {
    const q = P.oilProfile({ ...p, decline: 0.12, years: 200 });
    near(sum(q), p.recoverable * 1e6, 0.1);
    assert.ok(Math.max(...q) <= p.output * 365.25 + 1, p.id);
    const top = q.lastIndexOf(Math.max(...q)); for (let i = top + 1; i < q.length; i++) assert.ok(q[i] <= q[i - 1] + 1e-6, p.id);
  }
});

test("at the break-even price the project earns exactly the discount rate", () => {
  const p = get("kaminho"), r = P.assess(p, v), q = P.oilProfile({ ...p, decline: v.decline });
  const flow = [1, 1, 1, 1].map(() => -p.capex * 1e9 / 4).concat(q.map((x) => x * (r.breakEven - v.oilCost)));
  near(npv(flow, v.rate) + 1e9, 1e9, 0.1);
});

test("the most a project could cost equals its real cost when the price is the break-even price", () => {
  const p = get("moz_lng"), r = P.assess(p, v);
  near(P.assess(p, { ...v, lngPrice: r.breakEven }).affordable, p.capex * 1e9, 0.1);
});

test("nothing is worked out from a figure nobody published", () => {
  assert.equal(P.assess(get("venus"), v).breakEven, undefined);
  assert.ok(P.assess(get("venus"), v).affordable > 0);
  assert.equal(P.assess(get("baleine"), v).profile, null);
  assert.equal(sum(P.onCalendar(get("tz_lng"), P.assess(get("tz_lng"), v).profile, 2026, 2045)), 0);
});

test("a delay moves output without changing it, and a pipeline tariff raises the price needed", () => {
  const p = get("coral_north"), r = P.assess(p, v), a = P.onCalendar(p, r.profile, 2026, 2060), b = P.onCalendar(p, r.profile, 2026, 2060, 3);
  near(sum(a), sum(b), 0.001); assert.ok(a[2] > 0 && b[4] === 0 && b[5] > 0);
  const u = get("albert"); near(P.assess(u, v).breakEven - P.assess({ ...u, transport: 0 }, v).breakEven, 12.77, 0.1);
});

test("invented spending figures are gone from the page, the data and the database setup", async () => {
  const { readFileSync } = await import("node:fs"), read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
  for (const f of ["src/data/ofsMetrics.js", "src/components/OFSMetrics.jsx"]) assert.ok(!/OFS_SPENDING|usd_m/.test(read(f)), f);
  assert.match(read("db/setup.mjs"), /DELETE FROM ofs_spending WHERE is_placeholder/);
});

test("every published cost has a source named as its cost source", async () => {
  const { PROJECTS } = await import("../src/data/projects.js");
  for (const p of PROJECTS) if (p.capex) assert.ok(p.sources.some((s) => /cost/i.test(s[0])), p.id);
});
