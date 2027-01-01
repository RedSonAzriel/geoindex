import { test } from "node:test";
import assert from "node:assert/strict";
import { split, assessTerms, cumulativeShare, priceRate } from "../src/forecast/terms.js";
import { TERMS, MATCH_TEXT } from "../src/data/terms.js";
import { PROJECTS } from "../src/data/projects.js";
import { assess, MMBTU_PER_TONNE } from "../src/forecast/projects.js";
import { npv } from "../src/forecast/economics.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);
const near = (a, b, pct, m) => assert.ok(Math.abs(a / b - 1) <= pct / 100, (m || "") + " " + a + " vs " + b);
const v = { oilPrice: 70, oilCost: 12, lngPrice: 11, lngCost: 2.5, rate: 0.1, decline: 0.12, build: 4 };
const all = PROJECTS.filter((p) => TERMS[p.id]).map((p) => ({ p, r: assessTerms(p, assess(p, v).profile, v, TERMS[p.id], MMBTU_PER_TONNE), q: assess(p, v) }));

test("every set of terms belongs to a project and says how close it is", () => {
  for (const [id, t] of Object.entries(TERMS)) { assert.ok(PROJECTS.some((p) => p.id === id), id); assert.ok(MATCH_TEXT[t.match] && t.label && t.note && t.sources.length >= 2 && t.sources.every((s) => /^https:/.test(s[1])), id); }
  assert.equal(all.filter((x) => x.r).length, 6);
});
test("government and companies add up to all the money, and nothing is counted twice", () => {
  for (const { p, r, q } of all) {
    const units = q.profile.map((u) => (p.kind === "lng" ? u * MMBTU_PER_TONNE : u)), margin = p.kind === "lng" ? v.lngPrice - v.lngCost : v.oilPrice - p.transport - v.oilCost;
    near(r.governmentTotal + r.companyTotal, sum(units) * margin - p.capex * 1e9, 0.001, p.id);
    for (const k of ["royalty", "profit", "tax"]) assert.ok(r[k].every((x) => x >= 0), p.id + " " + k);
  }
});
test("at the companies' break-even price they earn exactly the discount rate, and it is above the pre-tax price", () => {
  for (const { p, r, q } of all) {
    const w = { ...v, [p.kind === "lng" ? "lngPrice" : "oilPrice"]: r.breakEven }, x = assessTerms(p, q.profile, w, TERMS[p.id], MMBTU_PER_TONNE);
    assert.ok(Math.abs(x.companyValue) < p.capex * 1e9 * 0.005, p.id + " " + x.companyValue); assert.ok(r.breakEven > q.breakEven, p.id);
  }
});
test("repeats the published study of Coral South", () => {
  const mt = [0.10, 2.6, 3.45, 3.49, ...new Array(8).fill(3.37)]; for (let i = 1; i <= 15; i++) mt.push(3.37 * Math.pow(0.92, i));
  const price = [4.24, 9.05, 9.52, 8.73, ...new Array(23).fill(12)], units = mt.map((m) => m * 52e6), opex = mt.map((m, i) => (i ? (395.56e6 + 72.8e6 * m) / (m * 52e6) : 1) * Math.pow(1.03, Math.max(0, i - 2)));
  const r = split({ units, price, opex, capex: [11.669e9], t: TERMS.coral_north });
  near(sum(r.royalty), 799e6, 4, "royalty"); near(sum(r.profit), 1875e6, 3, "profit gas"); near(sum(r.tax), 1347e6, 11, "tax"); near(sum(r.government), 4021e6, 3, "total");
  assert.equal(2022 + r.ratio.findIndex((x) => x >= 1), 2034);
});
test("a hand-worked year under Uganda's contract", () => {
  // 10,000 barrels a day at $50 with no costs: royalty tiers 5, 7.5, 10 and 12.5% on 2,500 each = 8.75%, plus 2.5% for the first 50 million barrels.
  const u = 10000 * 365.25, r = split({ units: [u], price: 50, opex: 0, capex: [0], t: TERMS.albert }), gross = u * 50, roy = 0.1125;
  near(r.royalty[0], gross * roy, 0.01);
  const daily = 10000 * (1 - roy), share = (5000 * 0.45 + (daily - 5000) * 0.475) / daily; near(r.profit[0], gross * (1 - roy) * share, 0.01);
  near(r.tax[0], gross * (1 - roy) * (1 - share) * 0.3, 0.01);
});
test("stepped and sliding rates", () => {
  near(cumulativeShare(40, 20, [[50, 0.1], [100, 0.2]]), 0.15, 0.001); near(cumulativeShare(0, 10, [[50, 0.1]]), 0.1, 0.001);
  const pts = TERMS.bonga_north.priceRoyalty; assert.equal(priceRate(40, pts), 0); near(priceRate(81.18, pts), 0.025, 0.01); assert.equal(priceRate(500, pts), 0.1);
  assert.ok(Math.abs(npv([0], 0.1)) < 1e-9);
});
test("Uganda's windfall tax starts at a world price of $75, before the pipeline tariff", () => {
  const p = PROJECTS.find((x) => x.id === "albert"), prof = assess(p, v).profile, run = (oilPrice, t = TERMS.albert) => assessTerms(p, prof, { ...v, oilPrice }, t, MMBTU_PER_TONNE), { windfall, ...plain } = TERMS.albert;
  assert.deepEqual(run(74).tax, run(74, plain).tax);
  const a = run(75), b = run(75, plain); a.tax.forEach((x, i) => near(x - b.tax[i], (b.tax[i] / 0.3) * 0.7 * 0.15, 0.01)); assert.ok(a.take > b.take);
});
test("easier Angolan terms leave the companies more and still share out all the money", () => {
  const p = PROJECTS.find((x) => x.id === "kaminho"), prof = assess(p, v).profile, a = assessTerms(p, prof, v, TERMS.kaminho, MMBTU_PER_TONNE), e = assessTerms(p, prof, v, { ...TERMS.kaminho, ...TERMS.kaminho.easier }, MMBTU_PER_TONNE);
  assert.ok(e.take < a.take && e.breakEven < a.breakEven); near(e.governmentTotal + e.companyTotal, a.governmentTotal + a.companyTotal, 0.001);
});
