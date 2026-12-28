// Yearly project money: cash flow, production sharing, present value, rate of return and break-even price.
// Real terms (no inflation). docs/scenario-planner.md has the method and checks. No DOM, no dependencies.

const sum = (a) => a.reduce((x, y) => x + y, 0);

// Value today of yearly cash flows, each counted at the middle of its year.
export const npv = (flows, rate) => flows.reduce((t, v, i) => t + v / Math.pow(1 + rate, i + 0.5), 0);

// Yearly rate of return. Null when money never goes out or never comes back.
export function irr(flows) {
  if (!(flows.some((v) => v < 0) && sum(flows) > 0)) return null;
  let lo = 0, hi = 10;
  if (npv(flows, hi) > 0) return null;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (npv(flows, m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// First year after which the running total stays at or above zero. Null if it never does.
export function paybackYear(flows, firstYear) {
  let run = 0, year = null;
  flows.forEach((v, i) => { run += v; if (run < 0) year = null; else if (year === null) year = firstYear + i; });
  return year;
}

// Price at which value(price) reaches zero. Null outside the range searched.
export function breakEven(value, lo = 10, hi = 300) {
  if (value(lo) > 0 || value(hi) < 0) return null;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (value(m) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

// Government share of profit oil from daily tiers: [[top of tier in barrels a day, share], ...].
export function tierShare(bpd, tiers) {
  let left = bpd, below = 0, got = 0;
  for (const [top, share] of tiers) { const v = Math.min(left, top - below); got += v * share; left -= v; below = top; if (left <= 0) break; }
  return bpd > 0 ? got / bpd : 0;
}

// Kenyan production sharing, year by year. oil: { block: [barrels per year] }. costs: [dollars per year].
// terms: { block: { ceiling, tiers, windfall, trigger } }, or one shared entry under "all" when blocks are unitised.
// Oil first pays recoverable costs, up to the ceiling. What is left is profit oil, shared by daily tier. Costs that
// do not fit wait for later years. Windfall: contractor's profit barrels x rate x (price above the trigger).
export function shareProduction({ oil, costs, pastCosts, fees, price, discount, transport, terms }) {
  const years = costs.length, value = price - discount, net = value - transport, blocks = {};
  if (terms.all) blocks.all = costs.map((_, i) => sum(Object.values(oil).map((a) => a[i]))); else Object.assign(blocks, oil);
  let pool = pastCosts;
  const out = { revenue: [], transport: [], government: [], windfall: [], recovered: [], contractor: [], unrecovered: 0 };
  for (let i = 0; i < years; i++) {
    pool += costs[i] + fees;
    const worth = Object.entries(blocks).map(([k, a]) => ({ t: terms[k], bbl: a[i], money: Math.max(0, a[i] * net) }));
    const room = sum(worth.map((w) => w.money * w.t.ceiling)), used = Math.min(pool, room), f = room > 0 ? used / room : 0;
    let gov = 0, wind = 0;
    worth.forEach((w) => {
      const rest = 1 - w.t.ceiling * f, share = tierShare(w.bbl * rest / 365.25, w.t.tiers), mine = 1 - share;
      gov += w.money * rest * share;
      if (w.money > 0) wind += w.bbl * rest * mine * w.t.windfall * Math.max(0, value - w.t.trigger);
    });
    pool -= used;
    const bbl = sum(worth.map((w) => w.bbl));
    out.revenue.push(bbl * value); out.transport.push(bbl * transport); out.government.push(gov + wind + fees); out.windfall.push(wind); out.recovered.push(used);
    out.contractor.push(bbl * net - costs[i] - gov - wind - fees);
  }
  out.unrecovered = pool;
  return out;
}

// Texas lease: royalty and production taxes come off income, then running costs and new wells.
export function lease({ oil, wells, price, extra, royalty, tax, opex, wellCost }) {
  return oil.map((b, i) => b * (price + extra) * (1 - royalty) * (1 - tax) - b * opex - wells[i] * wellCost);
}
