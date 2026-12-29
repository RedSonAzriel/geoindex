// Simple output and cost comparison for announced projects. docs/scenario-planner.md lists what is assumed.
import { npv, breakEven } from "./economics.js";

export const RAMP = [0.4, 0.8];      // share of full output in the first two years
export const LNG_LIFE = 25;          // years at full output
export const MMBTU_PER_TONNE = 52;   // energy in a tonne of LNG

// Yearly output. Oil: plateau, then a steady fall that uses up the recoverable barrels. Returns barrels a year.
export function oilProfile({ output, recoverable, decline, years = 40 }) {
  let left = recoverable * 1e6;
  const keep = 1 - Math.exp(-decline), full = output * 365.25;
  return Array.from({ length: years }, (_, i) => { const q = Math.min(full * (RAMP[i] || 1), i < RAMP.length ? left : left * keep); left -= q; return q; });
}
// LNG: flat after the ramp. Returns tonnes a year.
export const lngProfile = ({ output }) => Array.from({ length: LNG_LIFE }, (_, i) => output * 1e6 * (RAMP[i] || 1));

// v: oilPrice, oilCost ($ a barrel), lngPrice, lngCost ($ per million Btu), rate, decline, build (years).
// Everything is before royalties, profit shares and taxes: what is left for government and companies together.
export function assess(p, v) {
  if (p.kind === "oil" && !p.recoverable) return { profile: null };
  const lng = p.kind === "lng", profile = lng ? lngProfile(p) : oilProfile({ ...p, decline: v.decline });
  if (p.buysGas) return { profile }; // a plant that buys gas at an unpublished price: show output only
  const units = profile.map((q) => (lng ? q * MMBTU_PER_TONNE : q)), cost = lng ? v.lngCost : v.oilCost + p.transport, price = lng ? v.lngPrice : v.oilPrice;
  const wait = new Array(v.build).fill(0), earned = (x) => npv(wait.concat(units.map((u) => u * (x - cost))), v.rate);
  // Building cost is spread evenly over the years before first output.
  const spread = npv(new Array(v.build).fill(1 / v.build), v.rate), out = { profile, affordable: Math.max(0, earned(price) / spread) };
  if (p.capex) {
    const value = (x) => earned(x) - p.capex * 1e9 * spread;
    out.value = value(price); out.breakEven = breakEven(value, 0, 400);
  }
  return out;
}

// Places a project's yearly output on calendar years, with an optional delay.
export function onCalendar(p, profile, first, last, delay = 0) {
  const out = new Array(last - first + 1).fill(0);
  if (!profile || !p.start) return out;
  profile.forEach((q, i) => { const y = p.start + delay + i - first; if (y >= 0 && y < out.length) out[y] = q; });
  return out;
}
