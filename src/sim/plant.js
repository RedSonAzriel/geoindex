// The plant downstream of the separator: gas compressor, oil tank and export pump, water treatment, and flare. Joined to src/sim/vessel.js,
// so a fault in one place pushes back on the next. Simple balances, for learning. docs/walk-a-site.md has the rules. No DOM.
// Each part says how much of the normal flow it can take (1 is normal). The separator cannot send on more than that.
import { step as stepVessel, create as createVessel, opening } from "./vessel.js";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const UNITS = {
  compressor: { tag: "C-301", name: "Gas compressor", does: "Raises the gas pressure for sale, fuel or injection." },
  pump: { tag: "P-201", name: "Export pump", does: "Sends the oil from its tank to the pipeline or ship." },
  water: { tag: "X-401", name: "Water treatment", does: "Takes the last oil out of the water before it goes back to sea or underground." },
  flare: { tag: "F-501", name: "Flare", does: "Burns gas the plant cannot send on, safely away from people." }
};
export const PLANT_FAULTS = {
  compressor: { trip: ["Compressor stops", "It shut itself down. The gas has nowhere to go but the flare.", "Find out why it stopped, then start it again."], fouled: ["Compressor fouled", "Dirt on the wheels cuts what it can move.", "Cut the flow to what it can take, then plan a wash."] },
  pump: { trip: ["Pump stops", "The oil tank fills, and in time the oil valve has to close.", "Start the spare pump before the tank is full."], worn: ["Pump worn", "It moves less than comes in, so the tank creeps up.", "Start the spare pump."] },
  water: { blocked: ["Water treatment blocked", "The filters are plugged. Less water gets through, with more oil in it.", "Wash the filters."] }
};
export const SPEC = { oilInWater: 30, tankHigh: 75, tankTrip: 92, drumTrip: 80, flareCap: 1.25 }; // parts per million, percent, percent, share of normal gas
const TANK_MIN = 90; // minutes of normal oil the tank holds

export function create(spec, seed) {
  const s = createVessel(spec, seed);
  s.plant = { tank: 50, drum: 5, ppm: 15, press: 1, flared: 0, flareNow: 0.01, dirty: 0, faults: {}, spare: false, run: { compressor: 1, pump: 1, water: 1 }, alarms: [], made: { oil: 0, gas: 0 }, lost: 0 };
  s.take = { water: 9, oil: 9, gas: 9 }; return s;
}
export function breakUnit(s, unit, type) { s.plant.faults[unit] = type; note(s, PLANT_FAULTS[unit][type][0], true); }
export function fixUnit(s, unit) { const p = s.plant; if (!p.faults[unit]) return "Nothing is wrong here."; if (unit === "compressor" && p.drum > SPEC.drumTrip * 0.6) return "Drain the liquid from the gas drum first. Liquid wrecks a compressor."; delete p.faults[unit]; note(s, UNITS[unit].name + " back in service"); return null; }
export function drain(s) { s.plant.drum = 5; note(s, "Gas drum drained"); }
export function sparePump(s, on) { s.plant.spare = on; note(s, on ? "Spare pump started" : "Spare pump stopped"); }
const note = (s, text, bad) => { s.log.unshift({ t: s.t, text, bad: !!bad }); if (s.log.length > 40) s.log.pop(); };

export function step(s, dt) { for (let left = dt; left > 1e-9; left -= 1) one(s, Math.min(1, left)); return s; }
function one(s, dt) {
  const p = s.plant, f = p.faults, q = s.q, go = (k, aim, rate) => { p.run[k] += clamp(aim - p.run[k], -rate * dt, rate * dt); };
  // Liquid carried over with the gas collects in a drum. A full drum stops the compressor, which is what protects it.
  p.drum = clamp(p.drum + (s.carry ? 0.5 * dt : -0.01 * dt), 2, 100); if (p.drum > SPEC.drumTrip && !f.compressor) breakUnit(s, "compressor", "trip");
  go("compressor", f.compressor === "trip" ? 0 : f.compressor === "fouled" ? 0.65 : 1, 0.2); go("pump", (f.pump === "trip" ? 0 : f.pump === "worn" ? 0.7 : 1) + (p.spare ? 1 : 0), 0.2); go("water", f.water === "blocked" ? 0.55 : 1, 0.05);
  // What the separator may send on. Gas beyond the compressor goes to the flare, up to what the flare line can carry.
  s.take.gas = 1.35 * p.run.compressor + SPEC.flareCap; s.take.oil = p.tank > SPEC.tankTrip ? 0 : 9; s.take.water = 1.5 * p.run.water;
  stepVessel(s, dt);
  const gas = s.out.gas / q.gas, oil = s.out.oil / q.oil, on = !s.tripped, toC = Math.min(gas, 1.35 * p.run.compressor);
  p.flareNow = on ? Math.max(0.01, gas - toC) + s.flare : 0.4 * Math.exp(-(s.t - (s.tripAt === undefined ? (s.tripAt = s.t) : s.tripAt)) / 300); if (on) s.tripAt = undefined; p.flared += p.flareNow * dt;
  const pumped = Math.min(1.25 * p.run.pump, p.tank > 5 ? 9 : oil) * (p.tank > 50 ? 1 : p.tank / 50); p.tank = clamp(p.tank + (oil - pumped) * dt / 60 / TANK_MIN * 100, 0, 100);
  // Oil in the water: worse when the water level is low, the treatment is blocked, or oil leaves with the water.
  const aim = on ? 15 + (s.pv.water < 35 ? (35 - s.pv.water) * 3 : 0) + (f.water ? 35 : 0) + (s.oily ? 400 : 0) + 25 * Math.max(0, s.out.water / q.water - 1.6) : 0; p.ppm += (aim - p.ppm) * Math.min(1, dt / 120);
  if (p.ppm > SPEC.oilInWater && on) p.dirty += dt; p.made.oil += oil * dt; p.made.gas += toC * dt; p.lost += (1 - Math.min(1, oil)) * dt;
  const a = []; if (f.compressor === "trip") a.push(["compressor", "Compressor stopped"]); if (p.flareNow > 0.2 && on) a.push(["flare", "Gas going to the flare"]); if (p.tank > SPEC.tankHigh) a.push(["pump", p.tank > SPEC.tankTrip ? "Oil tank full, oil valve held shut" : "Oil tank high"]); if (p.ppm > SPEC.oilInWater && on) a.push(["water", "Too much oil in the water"]); if (p.drum > 40) a.push(["compressor", "Liquid in the gas drum"]);
  const old = new Set(p.alarms.map((x) => x[1])); a.forEach((x) => { if (!old.has(x[1])) note(s, x[1], true); }); p.alarms = a;
}
export const calm = (s) => !s.tripped && !s.alarms.length && !s.plant.alarms.length && !Object.keys(s.plant.faults).length && Object.values(s.loops).every((l) => !l.fault && !l.isolated);
export { opening };
