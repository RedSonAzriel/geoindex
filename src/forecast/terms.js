// Splits a project's yearly money between the government and the companies under published contract terms.
// docs/scenario-planner.md lists what is left out. No DOM, no dependencies.
import { npv, irr, breakEven, tierShare } from "./economics.js";

const sum = (a) => a.reduce((x, y) => x + y, 0);
const band = (v, tiers) => (tiers.find(([top]) => v < top) || tiers[tiers.length - 1])[1];

// Average rate on a slice of cumulative output, when the rate steps up as more is produced (millions of barrels).
export function cumulativeShare(from, amount, tiers) {
  let got = 0, at = from, left = amount;
  for (const [top, share] of tiers) { const v = Math.min(left, Math.max(0, top - at)); got += v * share; at += v; left -= v; if (left <= 0) break; }
  return amount > 0 ? got / amount : 0;
}
// Rate read off a line drawn between points: [[price, rate], ...].
export function priceRate(price, pts) {
  if (price <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (price <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (price - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
  return pts[pts.length - 1][1];
}

// units: sold per year from the first year of output (barrels, or million Btu for gas). price and opex per unit; either may be a list by year.
// capex: dollars in each year before output. t: one entry of TERMS. Real money, no loans.
// off: dollars between the world price and the price in the country (a pipeline tariff). A windfall tax looks at the world price.
export function split({ units, price, opex, capex, t, unitsPerDay = 365.25, off = 0 }) {
  const n = capex.length, at = (v, i) => (Array.isArray(v) ? v[i] : v);
  const out = { royalty: [], profit: [], tax: [], government: [], company: capex.map((c) => -c), ratio: [], share: [], spent: sum(capex) };
  let pool = sum(capex) * (t.uplift || 1), soFar = 0, loss = 0, inflow = 0, outflow = sum(capex);
  units.forEach((u, i) => {
    const p = at(price, i), gross = u * p, cost = u * at(opex, i), daily = u / unitsPerDay, m = u / 1e6;
    let rate = t.royalty ? tierShare(daily, t.royalty) : 0;
    if (t.cumulativeRoyalty) rate += cumulativeShare(soFar, m, t.cumulativeRoyalty);
    if (t.priceRoyalty) rate += priceRate(p, t.priceRoyalty);
    const royalty = gross * rate, after = gross - royalty;
    pool += cost;
    const room = Math.min(after, (t.limitAfterRoyalty ? after : gross) * (t.costLimitFirst && i < t.costLimitYears ? t.costLimitFirst : t.costLimit)), used = Math.min(pool, Math.max(0, room)); pool -= used;
    const rest = Math.max(0, after - used), ratio = outflow > 0 ? inflow / outflow : 0;
    let share;
    if (t.daily) share = tierShare(gross > 0 ? daily * rest / gross : 0, t.daily);
    else if (t.cumulative) share = cumulativeShare(soFar, m, t.cumulative);
    else if (t.returns) {
      // The band the return so far falls in: money that is still ahead at a tier's rate has earned more than that rate. Same answer as
      // working out the return itself, and far quicker when prices are run hundreds of times.
      const ahead = sum(out.company) > 0; let k = 0;
      while (ahead && k < t.returns.length - 1 && npv(out.company, t.returns[k][0]) >= 0) k++;
      share = t.returns[k][1];
    }
    else share = band(ratio, t.ratio);
    const profit = rest * share, mine = rest - profit;
    let tax;
    const rateNow = t.tax.first && i < t.tax.firstYears ? t.tax.first : t.tax.rate;
    if (t.tax.base === "profit") tax = mine * rateNow; // companies pay on their part of the profit oil
    else {
      const wear = i < t.tax.years ? sum(capex) / t.tax.years : 0, base = used + mine - cost - wear - loss;
      loss = Math.max(0, -base); tax = Math.max(0, base) * rateNow;
    }
    // Extra tax on what is left after income tax, in years when the world price reaches the trigger.
    if (t.windfall && p + off >= t.windfall.price) tax += Math.max(0, mine - tax) * t.windfall.rate;
    inflow += used + mine - cost - tax; soFar += m; if (outflow === 0) outflow = 1;
    out.royalty.push(royalty); out.profit.push(profit); out.tax.push(tax); out.ratio.push(ratio); out.share.push(share);
    out.government.push(royalty + profit + tax); out.company.push(gross - cost - royalty - profit - tax);
  });
  out.years = n;
  return out;
}

// One project at the page's assumptions. Null when its cost, output or terms are not published.
export function assessTerms(p, profile, v, t, perTonne) {
  if (!p.capex || !profile || !t) return null;
  const lng = p.kind === "lng", units = lng ? profile.map((q) => q * perTonne) : profile;
  const capex = new Array(v.build).fill(p.capex * 1e9 / v.build);
  // Oil is shared at its value in the country, so a pipeline tariff comes off the price first.
  const run = (price) => split({ units, price: Math.max(0, price - (lng ? 0 : p.transport)), opex: lng ? v.lngCost : v.oilCost, capex, t, off: lng ? 0 : p.transport });
  const r = run(lng ? v.lngPrice : v.oilPrice), gov = sum(r.government), co = sum(r.company);
  return { ...r, governmentTotal: gov, companyTotal: co, take: gov + co > 0 ? gov / (gov + co) : null, companyValue: npv(r.company, v.rate), companyReturn: irr(r.company), breakEven: breakEven((x) => npv(run(x).company, v.rate), 0, 400) };
}
