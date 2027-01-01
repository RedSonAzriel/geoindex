// A practice facility for every basin and announced project: what kind of site, how much flows, and the size of one separator.
// It is made from GeoIndex's own records plus the stand-in numbers below, which are always listed with the site. It is never a real plant.
// docs/walk-a-site.md has the rules. No DOM.
import { BASINS } from "../data/basins.js";
import { PROJECTS } from "../data/projects.js";
import { LICENCES } from "../data/licences.js";
import { sizeSeparator } from "../lib/separator.js";

export const BASES = { land: "On land", fixed: "Fixed platform", semi: "Floating platform", ship: "Production ship" };
// Where a discovery would most likely be developed. Everything not listed is on land. A reader can switch.
const DEEP = "lower_congo kwanza namibe douala gulf_guinea liberia morocco_off rovuma_off moz_chan orange_na orange_za walvis msgbc somalia_coast tz_deep outeniqua niger_delta".split(" ");
const SHELF = "gulf_suez gabon pelagian bioko nile_delta keta dahomey red_sea_er seychelles mudugh lamu tarfaya majunga".split(" ");
const ONSHORE_PLANT = ["moz_lng", "rovuma_lng", "tz_lng", "albert"]; // gas or oil is processed on land
export const STAND_IN = { oil: { land: 20000, fixed: 40000, semi: 90000, ship: 90000 }, gasSite: 300, gor: 700, water: 0.5, wetGas: 15, shelfM: 60, deepM: 1500, lng: 133 };
export const KINDS_OF = (b) => (DEEP.includes(b.id) ? "deep" : SHELF.includes(b.id) ? "shelf" : "land");

export function siteList() {
  return PROJECTS.map((p) => ({ id: "project-" + p.id, name: p.name, country: p.country, kind: "Project" })).concat(BASINS.map((b) => ({ id: "basin-" + b.id, name: b.name, country: b.country, kind: "Basin" })));
}
const n0 = (x) => Math.round(x).toLocaleString("en-US");
export const MOST_GAS = 250; // million cubic feet a day through one separator, so that one vessel never carries a whole LNG plant
// Splits the flow between equal separators until one standard vessel fits.
export function train(f, psia) {
  for (let n = Math.max(1, Math.ceil((f.oil + f.water) / 30000), Math.ceil(f.gas / MOST_GAS)); n <= 60; n++) {
    const e = { oil: Math.max(1, f.oil / n), water: Math.max(1, f.water / n), gas: f.gas / n };
    const s = sizeSeparator({ ...e, psia, tempF: 120, api: 34, sg: 0.7, waterSG: 1.05, gasCp: 0.012, oilCp: 6, waterCp: 0.6, tOil: 10, tWater: 10, micronGas: 140, micronWater: 500, micronOil: 200 }, "horizontal");
    if (!s.bad.length && s.pick) return { n, each: e, D: s.pick.d * 0.0254, L: s.pick.L * 0.3048, inches: s.pick.d, feet: s.pick.L };
  }
  return null;
}
export function site(id, base) {
  const [, kind, key] = /^(project|basin)-(.+)$/.exec(id || "") || [], p = kind === "project" ? PROJECTS.find((x) => x.id === key) : null, b = BASINS.find((x) => x.id === (p ? p.basin : key)); if (!b || (kind === "project" && !p)) return null;
  const S = STAND_IN, from = [], guess = [], lic = p && LICENCES.find((l) => l.projects.includes(p.id) && l.fields.some((f) => f[1])), named = lic && (lic.fields.find((f) => f[0] === p.name || p.name.startsWith(f[0])) || lic.fields[0]);
  const where = p && ONSHORE_PLANT.includes(p.id) ? "land" : KINDS_OF(b), usual = where === "land" ? "land" : where === "shelf" ? "fixed" : p ? "ship" : "semi", use = BASES[base] ? base : usual;
  const depth = use === "land" ? 0 : where === "deep" && named && named[1] ? named[1] : use === "fixed" ? S.shelfM : S.deepM;
  if (depth) { if (named && named[1] === depth) from.push("Water depth " + n0(depth) + " m, from the field's own record"); else guess.push("Water depth " + depth + " m"); }
  let oil, gas;
  const o = b.estimated_oil_mmbo.p50, g = b.estimated_gas_tcf.p50, gor = o && g ? g * 1e6 / o : null;
  if (p && p.kind === "lng") { gas = p.output * S.lng; oil = gas * S.wetGas; from.push("Gas for " + p.output + " million tonnes of LNG a year, the announced size"); guess.push("133 million cubic feet of gas a day for each million tonnes of LNG a year", S.wetGas + " barrels of light oil with each million cubic feet"); }
  else if (!p && ((g && !o) || gor > 15000)) { gas = S.gasSite; oil = gas * S.wetGas; from.push("A gas site, because the basin holds mostly gas"); guess.push(S.gasSite + " million cubic feet of gas a day", S.wetGas + " barrels of light oil with each million cubic feet"); }
  else {
    oil = p ? p.output : S.oil[use]; if (p) from.push(n0(oil) + " barrels of oil a day, the announced output"); else guess.push(n0(oil) + " barrels of oil a day");
    const r = !p && gor ? Math.max(300, Math.min(5000, gor)) : S.gor; gas = oil * r / 1e6; if (!p && gor) from.push("Gas with the oil, from the basin's own estimate" + (r === gor ? "" : ", kept within a usual range")); else guess.push(S.gor + " cubic feet of gas with each barrel");
  }
  const gassy = gas * 1e6 / oil > 15000, psia = gassy ? 1000 : 300, flow = { oil, gas, water: oil * S.water }; guess.push("Half a barrel of water with each barrel of oil", "Separator at " + psia + " psi and 120°F");
  const t = train(flow, psia); if (!t) return null;
  return { id, name: p ? p.name : b.name, place: p ? p.country : b.country, basin: b.id, project: p ? p.id : null, where, usual, base: use, depth, flow, gassy, psia, trains: t.n, each: t.each, D: t.D, L: t.L, inches: t.inches, feet: t.feet, from, guess };
}
