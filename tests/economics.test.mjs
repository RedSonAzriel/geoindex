import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "../src/forecast/economics.js";
import * as S from "../src/forecast/scenarios.js";
import { LOKICHAR as L } from "../src/data/lokicharPlan.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);
const near = (a, b, pct) => assert.ok(Math.abs(a / b - 1) <= pct / 100, a + " vs " + b);
const base = { price: 60, transport: 20, pastCosts: 2.5e9, terms: "approved", wellCost: 1, rate: 0.1 };
const plan = Object.values(L.planOutput).map((v) => v * 1e6), none = plan.map(() => 0);
const share = (terms, oil) => E.shareProduction({ oil, costs: plan.map(() => 1e9), pastCosts: 9e9, fees: 0, price: 60, discount: 3.5, transport: 20, terms });

test("value today, return, payback and break-even match hand calculations", () => {
  near(E.npv([110], 0.21), 100, 0.01);
  near(E.irr([-100, 0, 121]), 0.1, 0.01);
  assert.equal(E.irr([-100, 50]), null);
  assert.equal(E.irr([5, 5]), null);
  assert.equal(E.paybackYear([-10, 5, 5, 1], 2026), 2028);
  assert.equal(E.paybackYear([5, -10, 20], 2026), 2028);
  assert.equal(E.paybackYear([-10, 5], 2026), null);
  near(E.breakEven((p) => p - 47), 47, 0.01);
  assert.equal(E.breakEven((p) => p - 400), null);
});

test("profit oil tiers apply to each slice of output", () => {
  near(E.tierShare(22500, L.terms.old.T6.tiers), (20000 * 0.55 + 2500 * 0.6) / 22500, 0.001);
});

test("every dollar is accounted for", () => {
  const r = E.shareProduction({ oil: { T6: [1e6, 2e6], T7: [0, 1e6] }, costs: [3e7, 1e7], pastCosts: 1e7, fees: 1e6, price: 95, discount: 3.5, transport: 20, terms: L.terms.old });
  for (const i of [0, 1]) near(r.government[i] + r.contractor[i] + [3e7, 1e7][i] + r.transport[i], r.revenue[i], 0.0001);
  assert.ok(r.windfall[0] > 0);
});

test("old terms reproduce the plan's cash flow table for 2027 to 2034", () => {
  const g = share(L.terms.old, { T6: plan, T7: none }).government;
  for (let i = 1; i <= 8; i++) near(g[i] / 1e6, L.planCash.government[i], 0.5);
});

test("approved terms reproduce the plan's own government income of $923 million at $60", () => {
  near(sum(S.lokicharMoney(S.lokichar({}), base).government) / 1e6, 923, 8);
});

test("unchanged spending follows the plan", () => {
  const c = S.lokicharCosts(S.lokichar({}), {});
  near(sum(c.capex) / 1e6, 5794, 2);
  near(sum(c.opex.slice(0, 25)) / 1e6, 1719.9, 2);
  near(sum(c.decommissioning) / 1e6, 343, 4);
  L.planCash.capex.forEach((v, i) => assert.ok(Math.abs(c.capex[i] / 1e6 - v) < 10, 2026 + i + ": " + c.capex[i] / 1e6 + " vs " + v));
});

test("money moves the right way", () => {
  const run = S.lokichar({}), m = (o) => S.lokicharMoney(run, { ...base, ...o }), b = m({});
  assert.ok(m({ price: 80 }).npv > b.npv && m({ transport: 10 }).npv > b.npv && m({ wellCost: 1.3 }).npv < b.npv);
  assert.ok(sum(m({ terms: "old" }).government) > sum(b.government));
  assert.ok(sum(m({ pastCosts: 0 }).government) > 2 * sum(b.government));
  assert.equal(sum(b.windfall), 0);
  assert.ok(sum(m({ price: 100 }).windfall) > 0);
  near(m({ price: b.breakEven }).npv + 1e9, 1e9, 0.1);
});

test("Midland: new wells only, and dearer wells need a higher price", () => {
  const read = (f) => JSON.parse(readFileSync(new URL("../public/" + f, import.meta.url)));
  const r = S.midland(read("midland.json"), read("midland-wells.json"), { lat: 32.05, lon: -101.95, radius: 5, tvd_ft: 8800, length_ft: 10000, sand: 2000, water: 46, codev: 4, spacing_ft: 880, perYear: 12, firstYear: 2027, maxWells: 60 }, 2036);
  const v = { price: 80, extra: 13, royalty: 0.25, tax: 0.06, opex: 14.4, perFoot: 550, rate: 0.1 }, a = S.midlandMoney(r, v, 10000), b = S.midlandMoney(r, { ...v, perFoot: 900 }, 10000);
  assert.equal(a.first, 2027); assert.equal(a.flow.length, 10);
  assert.ok(b.breakEven > a.breakEven && b.npv < a.npv);
  near(sum(a.flow), sum(r.planned) * (93 * 0.75 * 0.94 - 14.4) - 60 * 5.5e6, 0.1);
});
