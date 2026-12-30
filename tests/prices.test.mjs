import test from "node:test";
import assert from "node:assert/strict";
import { pricePath, spreadAfter, priceRisk, PRICE } from "../src/forecast/prices.js";
import { makeRng } from "../src/forecast/montecarlo.js";
import { split, assessTerms } from "../src/forecast/terms.js";
import { assess, MMBTU_PER_TONNE } from "../src/forecast/projects.js";
import { irr } from "../src/forecast/economics.js";
import { PROJECTS } from "../src/data/projects.js";
import { TERMS } from "../src/data/terms.js";
const v = { oilPrice: 60, oilCost: 12, lngPrice: 9, lngCost: 2.5, rate: 0.1, decline: 0.12, build: 4, delay: 0 };

test("the spread of simulated prices matches the formula, and the middle stays at the user's price", () => {
  const rng = makeRng(5), n = 20000, one = [], ten = [];
  for (let i = 0; i < n; i++) { const p = pricePath(60, 1, 10, PRICE.oil, rng); one.push(Math.log(p[0] / 60)); ten.push(Math.log(p[9] / 60)); }
  const sd = (a) => Math.sqrt(a.reduce((t, x) => t + x * x, 0) / n);
  assert.ok(Math.abs(sd(one) / spreadAfter(1, PRICE.oil) - 1) < 0.02); assert.ok(Math.abs(sd(ten) / spreadAfter(10, PRICE.oil) - 1) < 0.02);
  assert.ok(Math.abs(spreadAfter(1, PRICE.oil) - 0.23) < 1e-9);
  assert.ok(Math.abs(ten.slice().sort((a, b) => a - b)[n / 2]) < 0.02);
});
test("with no price movement the result is the flat-price value", () => {
  for (const p of PROJECTS) {
    const a = assess(p, v), r = priceRisk(p, a.profile, v, TERMS[p.id], MMBTU_PER_TONNE, { runs: 3, ahead: 2, move: { shock: 0, half: 7 } });
    if (!r) continue;
    const flat = assessTerms(p, a.profile, v, TERMS[p.id], MMBTU_PER_TONNE).companyValue;
    assert.ok(Math.abs(r.company.mid - flat) < 1 + Math.abs(flat) * 1e-9 && r.company.low === r.company.high, p.id);
  }
});
test("the quicker return test picks the same profit share as working out the return itself", () => {
  const t = TERMS.kaminho, units = Array.from({ length: 20 }, (_, i) => 2.7e7 * 0.93 ** i), capex = [1.5e9, 1.5e9, 1.5e9, 1.5e9], seen = new Set();
  for (const price of [30, 40, 50, 60, 75, 90, 110, 140, 220]) {
    const r = split({ units, price, opex: 12, capex, t });
    units.forEach((_, i) => {
      const x = irr(r.company.slice(0, capex.length + i)), want = (t.returns.find(([top]) => (x === null ? 0 : x) < top) || t.returns.at(-1))[1];
      assert.equal(r.share[i], want, price + " year " + i); seen.add(want);
    });
  }
  assert.ok(seen.size >= 3, "the test reaches several tiers, not " + [...seen]);
});
