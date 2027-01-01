// Lays out a simple oil processing plant for a given flow: what equipment, how big, where it stands and what feeds what.
// docs/plant.md has every rule and source. Typical layout only: not a design, and not any real plant. No DOM, no dependencies.
import { sizeSeparator } from "../lib/separator.js";

export const M3 = 0.158987, FT = 0.3048;            // cubic metres in a barrel, metres in a foot
export const START = { oil: 20000, water: 10000, gas: 10, days: 3 };
export const SETS = [["Small test plant", { oil: 5000, water: 1000, gas: 2, days: 3 }], ["20,000 barrels a day", START], ["Large plant", { oil: 60000, water: 40000, gas: 40, days: 3 }]];
// Fixed inputs, shown on the page.
export const FIXED = { inlet_psia: 300, temp_F: 120, api: 34, train_bpd: 30000, tank_m: 14.6, tank_fill: 0.85, export_bar: 70, inject_bar: 100, pump: 0.7, gas_in_psia: 50, gas_out_psia: 1000 };
const TANKS = [6, 9, 12, 15, 18, 21, 24, 27, 30, 36, 42, 48, 54, 60];

export const pumpKw = (bpd, bar, eff = FIXED.pump) => bpd * M3 / 86400 * bar * 1e5 / eff / 1000;
// Quick estimate used for first sizing: horsepower = 22 x pressure ratio per stage x stages x million cubic feet a day x F.
export function compressorKw(mmscfd, p1 = FIXED.gas_in_psia, p2 = FIXED.gas_out_psia) { let n = 1; while (Math.pow(p2 / p1, 1 / n) > 4) n++; const r = Math.pow(p2 / p1, 1 / n); return { stages: n, ratio: r, kW: 22 * r * n * mmscfd * [1, 1, 1.08, 1.1][Math.min(n, 3)] * 0.7457 }; }
export function tanks(bpd, days, least = 2) { const need = bpd * days * M3 / FIXED.tank_fill; for (let n = least; ; n++) { const d = TANKS.find((x) => n * Math.PI / 4 * x * x * FIXED.tank_m >= need); if (d) return { n, d, need }; } }

const n0 = (x) => Math.round(x).toLocaleString("en-US");
// Returns { items, pipes, notes } or { bad }. Metres; x runs from the wells to the tanks, z across.
export function plant(v) {
  if (!(v.oil > 0 && v.water >= 0 && v.gas >= 0 && v.days > 0)) return { bad: "Oil flow and days of storage must be above zero." };
  const items = [], pipes = [], F = FIXED, add = (o) => { items.push({ facts: [], sized: true, ...o }); return o.id; };
  const trains = Math.max(1, Math.ceil((v.oil + v.water) / F.train_bpd)), each = { oil: v.oil / trains, water: v.water / trains, gas: v.gas / trains };
  const s = sizeSeparator({ ...each, psia: F.inlet_psia, tempF: F.temp_F, api: F.api, sg: 0.7, waterSG: 1.05, gasCp: 0.012, oilCp: 6, waterCp: 0.6, tOil: 10, tWater: 10, micronGas: 140, micronWater: 500, micronOil: 200 }, "horizontal");
  if (s.bad.length || !s.pick) return { bad: s.bad[0] || "No standard separator fits these flows. Try less water or more oil." };
  const D = s.pick.d / 12 * FT, L = s.pick.L * FT, gap = Math.max(9, D + 6), mid = (i, n) => (i - (n - 1) / 2) * gap;
  const pipe = (from, to, what, flow) => { pipes.push({ from, to, what, flow }); };
  add({ id: "wells", name: "Inlet manifold", shape: "manifold", x: -62, z: 0, l: 8, d: 1.2, sized: false, does: "Gathers the flow from every well and sends it to the separators.", facts: [["Oil", n0(v.oil) + " barrels a day"], ["Water", n0(v.water) + " barrels a day"], ["Gas", v.gas + " million cubic feet a day"]] });
  for (let i = 0; i < trains; i++) {
    const a = "sep" + i, b = "heat" + i, z = mid(i, trains);
    add({ id: a, name: "Separator " + (i + 1), shape: "drum", x: -34, z, l: L, d: D, does: "Lets gas rise, water sink and oil float between them.", facts: [["Size", s.pick.d + " in across, " + s.pick.L.toFixed(1) + " ft long"], ["Handles", n0(each.oil) + " barrels of oil a day"], ["Set by", s.pick.by]] });
    add({ id: b, name: "Heater treater " + (i + 1), shape: "drum", x: -8, z, l: L * 0.9, d: D * 1.05, sized: false, does: "Warms the oil so that the last of the water drops out.", facts: [["Size", "drawn near the separator's size"]] });
    pipe("wells", a, "mixed", 1 / trains); pipe(a, b, "oil", 1 / trains);
  }
  const t = tanks(v.oil, v.days), cols = Math.ceil(t.n / 2), step = t.d * 1.5;
  for (let i = 0; i < t.n; i++) {
    const id = "tank" + i; add({ id, name: "Oil tank " + (i + 1), shape: "tank", x: 32 + t.d / 2 + Math.floor(i / 2) * step, z: t.n === 1 ? 0 : (i % 2 ? 1 : -1) * step / 2, d: t.d, h: F.tank_m, does: "Holds treated oil until it is pumped or trucked away.", facts: [["Size", t.d + " m across, " + F.tank_m + " m high"], ["Together", n0(t.n * Math.PI / 4 * t.d * t.d * F.tank_m * F.tank_fill / M3) + " barrels usable"], ["Needed", n0(v.oil * v.days) + " barrels for " + v.days + (v.days === 1 ? " day" : " days")]] });
    pipe("heat" + (i % trains), id, "oil", 1 / t.n);
  }
  const end = 32 + cols * step, side = Math.max(26, trains * gap / 2 + 16), kw = pumpKw(v.oil, F.export_bar);
  add({ id: "pump", name: "Export pumps", shape: "pump", x: end + 12, z: 0, l: 5, d: 2.4, n: 2, does: "Push the oil down the export line.", facts: [["Power", n0(kw) + " kW"], ["Pressure rise", F.export_bar + " bar"]] });
  for (let i = 0; i < t.n; i++) pipe("tank" + i, "pump", "oil", 1 / t.n);
  if (v.water > 0) {
    const w = tanks(v.water, 0.5, 1); add({ id: "water", name: "Water tank", shape: "tank", x: -18, z: side + w.d / 2, d: w.d, h: F.tank_m * 0.7, does: "Settles the last oil out of the water before it goes back underground.", facts: [["Size", w.d + " m across"], ["Holds", "half a day of water"]] });
    add({ id: "inject", name: "Water injection pumps", shape: "pump", x: -18 - w.d / 2 - 14, z: side + w.d / 2, l: 5, d: 2.2, n: 2, does: "Put the water back into the reservoir, which also keeps its pressure up.", facts: [["Power", n0(pumpKw(v.water, F.inject_bar)) + " kW"], ["Pressure rise", F.inject_bar + " bar"]] });
    for (let i = 0; i < trains; i++) { pipe("sep" + i, "water", "water", 0.8 / trains); pipe("heat" + i, "water", "water", 0.2 / trains); } pipe("water", "inject", "water", 1);
  }
  if (v.gas > 0) {
    const c = compressorKw(v.gas); add({ id: "comp", name: "Gas compressor", shape: "block", x: -28, z: -side - 4, l: 10, d: 5, h: 5, does: "Squeezes the gas so it can be sold, used for power or put back underground.", facts: [["Power", n0(c.kW) + " kW"], ["Stages", c.stages]] });
    add({ id: "power", name: "Gas generators", shape: "block", x: 2, z: -side - 4, l: 9, d: 4, h: 4, sized: false, does: "Burn some of the gas to run the plant.", facts: [["Pumps and compressor need", n0(c.kW + kw + (v.water > 0 ? pumpKw(v.water, F.inject_bar) : 0)) + " kW"]] });
    add({ id: "flare", name: "Flare", shape: "flare", x: -62, z: -side - 60, h: 35, d: 0.8, sized: false, does: "Burns gas safely in an emergency. In a good plant it is almost always only a pilot flame.", facts: [["Height", "35 m, drawn"], ["Distance", "set by heat and smoke studies in a real plant"]] });
    for (let i = 0; i < trains; i++) pipe("sep" + i, "comp", "gas", 1 / trains); pipe("comp", "power", "gas", 0.2); pipe("comp", "flare", "gas", 0);
  }
  add({ id: "control", name: "Control room", shape: "block", x: end + 6, z: -side - 8, l: 14, d: 8, h: 4, sized: false, does: "Where people watch and run the plant, kept well away from the process.", facts: [] });
  return { items, pipes, trains, bounds: { x0: -72, x1: end + 24, z0: -side - 66, z1: side + 30 } };
}
// A pipe's corners: up to the rack, along it, and down again.
export function route(a, b, k, rack = 7) { const y = rack + (k % 5) * 0.55, ay = top(a), by = top(b), x = (a.x + b.x) / 2; return [[a.x, ay, a.z], [a.x, y, a.z], [x, y, a.z], [x, y, b.z], [b.x, y, b.z], [b.x, by, b.z]]; }
export const top = (o) => (o.shape === "drum" ? 1.5 + o.d : o.shape === "manifold" ? 1.6 : o.shape === "pump" ? o.d : Math.min(o.h, 5));
// What feeds an item and what it feeds.
export const feeds = (p, id) => ({ from: [...new Set(p.pipes.filter((q) => q.to === id).map((q) => q.from))], to: [...new Set(p.pipes.filter((q) => q.from === id).map((q) => q.to))] });
