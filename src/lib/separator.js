// First-pass sizes for oil and gas separators. No DOM, no dependencies but the gas equation. Our own code, from settling speed and plain geometry.
// Methods are the standard ones in Arnold and Stewart, "Surface Production Operations", and the SPE PetroWiki page on separator sizing.
// Units: gas million standard cubic feet a day, liquids barrels a day, psia, deg F, lb/ft3, cP, microns, minutes. Diameters in inches, lengths in feet.
import { gasVolumeFactor } from "../forecast/gas.js";
const BBL = 5.614583, DAY = 86400, WATER = 62.4;
export const SIZES = [16, 20, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102, 108, 114, 120, 132, 144];
export const oilGravity = (api) => 141.5 / (131.5 + api);

// Falling speed of a drop in gas, ft/s. The drag depends on the speed, so it is worked out by repetition.
export function dropSpeed({ rhoL, rhoG, micron, cp }) {
  let cd = 0.34, v = 0;
  for (let i = 0; i < 200; i++) {
    v = 0.0119 * Math.sqrt((rhoL - rhoG) / rhoG * micron / cd);
    const re = 0.0049 * rhoG * micron * v / cp, next = 24 / re + 3 / Math.sqrt(re) + 0.34; if (Math.abs(next - cd) < 1e-9) break; cd = next;
  }
  return { v, cd };
}
// Speed of a drop of water in oil or oil in water, ft/s (Stokes).
export const liquidSpeed = (dSG, micron, cp) => 1.78e-6 * dSG * micron * micron / cp;
// Height of water as a share of the diameter, when it fills `share` of a full circle (share up to 0.5).
export function chord(share) { let lo = 0, hi = 0.5; for (let i = 0; i < 60; i++) { const h = (lo + hi) / 2, a = Math.acos(1 - 2 * h), s = (a - Math.sin(a) * Math.cos(a)) / Math.PI; if (s < share) lo = h; else hi = h; } return (lo + hi) / 2; }

export function check(v) {
  const bad = [], pos = [["gas", "Gas flow", 0], ["oil", "Oil flow", 1], ["water", "Water flow", 0], ["psia", "Pressure", 1], ["api", "Oil gravity", 1], ["sg", "Gas gravity", 1], ["gasCp", "Gas viscosity", 1], ["oilCp", "Oil viscosity", 1], ["waterCp", "Water viscosity", 1], ["waterSG", "Water gravity", 1], ["tOil", "Oil holding time", 1], ["tWater", "Water holding time", 1], ["micronGas", "Drop size in gas", 1], ["micronWater", "Water drop size", 1], ["micronOil", "Oil drop size", 1]];
  pos.forEach(([k, n, strict]) => { if (!(isFinite(v[k]) && (strict ? v[k] > 0 : v[k] >= 0))) bad.push(n + (strict ? " must be above zero." : " cannot be below zero.")); });
  if (!isFinite(v.tempF)) bad.push("Temperature is missing."); if (bad.length) return bad;
  const g = v.gas > 0 ? gasVolumeFactor({ psia: v.psia, tempF: v.tempF, sg: v.sg }) : { z: 1 }; if (!g || !(g.z > 0)) bad.push("The gas equation does not cover this pressure and temperature.");
  if (v.water > 0 && v.waterSG <= oilGravity(v.api)) bad.push("The oil is as heavy as the water, so they will not separate by settling.");
  return bad;
}

// kind: "vertical" or "horizontal" (half full). water: 0 for a two-phase vessel.
export function sizeSeparator(v, kind) {
  const bad = check(v); if (bad.length) return { bad };
  const g = v.gas > 0 ? gasVolumeFactor({ psia: v.psia, tempF: v.tempF, sg: v.sg }) : { z: 1 }, z = g.z, so = oilGravity(v.api), R = v.tempF + 459.67, three = v.water > 0;
  const rhoO = so * WATER, rhoG = 2.7 * v.sg * v.psia / (R * z); if (rhoG >= rhoO) return { bad: ["The gas is as dense as the oil at this pressure."] };
  const drop = dropSpeed({ rhoL: rhoO, rhoG, micron: v.micronGas, cp: v.gasCp }), Qg = v.gas * 1e6 * (14.7 / v.psia) * (R * z / 519.67) / DAY; // actual ft3/s
  const Qo = v.oil * BBL / DAY, Qw = v.water * BBL / DAY, dSG = v.waterSG - so, hold = Qo * v.tOil * 60 + Qw * v.tWater * 60; // ft3 of liquid
  const vw = three ? liquidSpeed(dSG, v.micronWater, v.oilCp) : null, vo = three ? liquidSpeed(dSG, v.micronOil, v.waterCp) : null, need = [], dia = (area) => 12 * Math.sqrt(4 * area / Math.PI);
  const range = kind === "vertical" ? (three ? [1.5, 3] : [3, 4]) : [3, 5]; let maxD = Infinity;
  if (kind === "vertical") {
    if (v.gas > 0) need.push(["Gas slow enough for oil drops to fall", dia(Qg / drop.v)]);
    if (three) need.push(["Water drops fall through the oil", dia(Qo / vw)], ["Oil drops rise through the water", dia(Qw / vo)]);
  } else if (three) {
    // Drops of water must cross the oil layer in the time the oil is held, which caps the layer's thickness and so the diameter.
    const share = 0.5 * Qw * v.tWater / (Qo * v.tOil + Qw * v.tWater), oilLayer = 0.5 - chord(share), waterLayer = chord(share);
    maxD = 12 * Math.min(vw * v.tOil * 60 / oilLayer, waterLayer > 0 ? vo * v.tWater * 60 / waterLayer : Infinity);
  }
  const minD = need.length ? Math.max(...need.map((n) => n[1])) : 0;
  const rows = SIZES.map((d) => {
    const area = Math.PI / 4 * (d / 12) ** 2; let L, by;
    if (kind === "vertical") { const h = hold / area * 12; L = (d <= 36 ? h + 76 : h + d + 40) / 12; by = "holding time"; }
    else {
      const liquid = hold / (area / 2), gas = v.gas > 0 ? Qg / (area / 2) * (d / 24) / drop.v : 0; // the gas crosses the vessel while a drop falls half the diameter
      const a = liquid * 4 / 3, b = gas + d / 12; L = Math.max(a, b); by = a >= b ? "holding time" : "gas";
    }
    const slim = 12 * L / d; return { d, L, slim, by, fits: d >= minD && d <= maxD, good: d >= minD && d <= maxD && slim >= range[0] && slim <= range[1], steel: Math.PI * (d / 12) * L };
  });
  const good = rows.filter((r) => r.good), off = (r) => Math.max(range[0] / r.slim, r.slim / range[1]), fits = rows.filter((r) => r.fits);
  // The least steel among the usual shapes. When no standard size has the usual shape, the closest one, if it is within a quarter.
  const next = fits.length ? fits.reduce((a, b) => (off(b) < off(a) ? b : a)) : null, pick = good.length ? good.reduce((a, b) => (b.steel < a.steel ? b : a)) : next && off(next) <= 1.25 ? next : null;
  return { bad: [], z, rhoG, rhoO, drop, Qg, need, minD, maxD, rows, pick, unusual: !!pick && !pick.good, range, three };
}
export const EXAMPLE = { gas: 10, oil: 2000, water: 0, psia: 1000, tempF: 60, api: 40, sg: 0.6, waterSG: 1.07, gasCp: 0.013, oilCp: 5, waterCp: 1, tOil: 3, tWater: 5, micronGas: 140, micronWater: 500, micronOil: 200 };
