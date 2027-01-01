// What a project is worth when prices move. No DOM, no dependencies. docs/gas-and-prices.md has the method and data.
//
// The log of the yearly price is pulled back towards a long-run level (a one-factor mean-reverting model, as in Schwartz 1997).
// The middle path stays at the price the user set. Everything is in real money.
import { makeRng } from "./montecarlo.js";
import { split } from "./terms.js";
import { npv } from "./economics.js";

// Fitted to World Bank yearly averages in real dollars: Brent 1986-2025, and Japan LNG 1986-2025 (tools/prices/fit.py).
// shock: size of a typical yearly surprise. half: years to drift halfway back. The half-lives are poorly known.
export const PRICE = { oil: { shock: 0.23, half: 7 }, lng: { shock: 0.19, half: 9 } };

const normal = (rng) => { let u = 0; while (u === 0) u = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng()); };

// Spread of the log price after n years, starting from a known price today.
export function spreadAfter(n, { shock, half }) { const f = Math.pow(0.5, 1 / half); return shock * Math.sqrt((1 - f ** (2 * n)) / (1 - f * f)); }

// One price for each year from `first` years ahead. Exact at yearly steps, so step size adds no error.
export function pricePath(level, first, years, { shock, half }, rng) {
  const f = Math.pow(0.5, 1 / half), out = new Array(years); let x = 0;
  for (let i = 1; i < first + years; i++) { x = f * x + shock * normal(rng); if (i >= first) out[i - first] = level * Math.exp(x); }
  if (first < 1) out[0] = level;
  return out;
}

// Runs a project's contract over many price paths. ahead: years from today to the first output. Returns null without cost, output or terms.
export function priceRisk(p, profile, v, t, perTonne, { runs = 600, seed = 2026, ahead = 1, move } = {}) {
  if (!p.capex || !profile || !t) return null;
  const lng = p.kind === "lng", units = lng ? profile.map((q) => q * perTonne) : profile, capex = new Array(v.build).fill(p.capex * 1e9 / v.build), rng = makeRng(seed);
  const m = move || PRICE[lng ? "lng" : "oil"], level = lng ? v.lngPrice : v.oilPrice, company = [], government = [];
  for (let i = 0; i < runs; i++) {
    const price = pricePath(level, Math.max(1, ahead), units.length, m, rng).map((x) => Math.max(0, x - (lng ? 0 : p.transport)));
    const r = split({ units, price, opex: lng ? v.lngCost : v.oilCost, capex, t, off: lng ? 0 : p.transport });
    company.push(npv(r.company, v.rate)); government.push(npv(new Array(v.build).fill(0).concat(r.government), v.rate));
  }
  const q = (a) => { const s = a.slice().sort((x, y) => x - y), at = (f) => s[Math.round(f * (s.length - 1))]; return { low: at(0.1), mid: at(0.5), high: at(0.9), mean: s.reduce((x, y) => x + y, 0) / s.length }; };
  return { company: q(company), government: q(government), loss: company.filter((x) => x < 0).length / runs, runs };
}
