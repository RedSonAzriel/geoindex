// One three-phase separator, minute by minute: levels, pressure, three control valves, alarms and the automatic shutdown.
// Simple physics: what comes in, minus what each valve lets out. docs/walk-a-site.md has the equations. For learning, not for design. No DOM.
// Units inside: metres, cubic metres a second, bar absolute. Levels, signals and valve positions are percent.
const BPD = 0.158987 / 86400, MMSCFD = 28316.85 / 86400; // to m3/s. Gas is counted at standard conditions
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Share of a lying cylinder filled to height h (0 to 1), and the height for a share.
export const fill = (h) => { const x = clamp(h, 0, 1); return (Math.acos(1 - 2 * x) - (1 - 2 * x) * 2 * Math.sqrt(Math.max(0, x - x * x))) / Math.PI; };
export const height = (share) => { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (fill(m) < share) a = m; else b = m; } return (a + b) / 2; };

export const TAGS = {
  water: { valve: "LV-101", loop: "LIC-101", name: "Water valve", reads: "Water level", unit: "%", fail: 0, service: "Lets water out of the bottom" },
  oil: { valve: "LV-102", loop: "LIC-102", name: "Oil valve", reads: "Oil level", unit: "%", fail: 0, service: "Lets oil out to the next step" },
  gas: { valve: "PV-103", loop: "PIC-103", name: "Gas valve", reads: "Pressure", unit: "bar", fail: 100, service: "Lets gas out and holds the pressure" }
};
export const IDS = ["water", "oil", "gas"];
// What can go wrong, which part is to blame, and how it shows.
export const FAULTS = {
  stuck: { name: "Stuck where it is", part: "plug", cause: "Scale and sand have jammed the plug in its cage.", sign: "The signal moves but the valve position does not." },
  sticky: { name: "Sticks, then jumps", part: "packing", cause: "The packing is too tight and grips the stem.", sign: "The position moves in steps, and the level swings back and forth." },
  air: { name: "Lost its air", part: "diaphragm", cause: "The rubber diaphragm is torn, so air cannot push it.", sign: "The valve goes to its safe position, whatever the signal says." },
  worn: { name: "Worn through", part: "seat", cause: "Sand has cut a groove through the seat.", sign: "The signal sits lower than usual, because the valve passes more than it should." }
};
export const LIMITS = { low: 30, high: 70, tripLow: 12, tripHigh: 88, pLow: 0.9, pHigh: 1.1, pTrip: 1.2, relief: 1.3 };
const WEIR = 0.84; // share of the normal total level at which water starts to spill over with the oil

export function create(spec, seed = 7) {
  const P0 = spec.psia * 0.0689476, V = Math.PI / 4 * spec.D * spec.D * spec.L, q = { water: spec.each.water * BPD, oil: spec.each.oil * BPD, gas: spec.each.gas * MMSCFD };
  const s = { t: 0, P0, V, q, D: spec.D, L: spec.L, P: P0, Vw: fill(0.25) * V, Vo: (fill(0.5) - fill(0.25)) * V, inflow: 1, waterUp: 1, slug: 0, sloshing: 0, seed, inlet: true, tripped: null, flare: 0, alarms: [], log: [], history: [], next: 0, worst: null, out: { water: 0, oil: 0, gas: 0 } };
  s.loops = {}; for (const k of IDS) s.loops[k] = { sp: k === "gas" ? P0 : 50, auto: true, op: 50, sum: 50, pos: 50, fault: null, isolated: false, bypass: 50, scaled: 0 };
  read(s); sample(s); return s;
}
function read(s) {
  const sl = s.sloshing ? s.sloshing * (Math.sin(s.t / 1.7) + 0.5 * Math.sin(s.t / 2.9)) : 0;
  s.hw = height(s.Vw / s.V); s.h = height(Math.min(1, (s.Vw + s.Vo) / s.V)); s.pv = { water: clamp(s.hw * 200 + sl, 0, 100), oil: clamp(s.h * 100 + sl, 0, 100), gas: s.P };
}
function sample(s) { s.history.push({ t: s.t, water: s.pv.water, oil: s.pv.oil, gas: s.P, ...Object.fromEntries(IDS.flatMap((k) => [[k + "Op", s.loops[k].op], [k + "Pos", s.loops[k].isolated ? 0 : s.loops[k].pos]])), flare: s.flare }); if (s.history.length > 1440) s.history.shift(); s.next = s.t + 5; }
const say = (s, text, bad) => { s.log.unshift({ t: s.t, text, bad: !!bad }); if (s.log.length > 40) s.log.pop(); };

// How far open a valve really is, 0 to 1, counting wear and the bypass.
export function opening(l) { if (l.isolated) return l.bypass / 100; return clamp(l.pos / 100 + (l.fault && l.fault.type === "worn" ? 0.22 : 0), 0, 1.22); }
function moveValve(l, k, dt) {
  const f = l.fault && l.fault.type; if (l.isolated || f === "stuck") return;
  const aim = f === "air" ? TAGS[k].fail : l.op, rate = (f === "air" ? 6 : 9) * dt;
  if (f === "sticky") { if (!l.slip && Math.abs(aim - l.pos) > 9) l.slip = true; if (!l.slip) return; if (Math.abs(aim - l.pos) < 0.5) { l.slip = false; return; } l.pos += clamp(aim - l.pos, -5 * rate, 5 * rate); return; }
  l.pos += clamp(aim - l.pos, -rate, rate);
}
function control(l, k, s, dt) {
  const e = k === "gas" ? (s.pv.gas - l.sp) / l.sp * 100 : s.pv[k] - l.sp; if (!l.auto || s.tripped) { l.sum = l.op; return; }
  const [kp, ti] = k === "gas" ? [3, 90] : [1.6, 500]; l.sum = clamp(l.sum + kp * e / ti * dt, 0, 100); l.op = clamp(l.sum + kp * e, 0, 100);
}
export function step(s, dt) {
  for (let left = dt; left > 1e-9; left -= 0.5) one(s, Math.min(0.5, left));
  return s;
}
function one(s, dt) {
  s.t += dt; if (s.slug > 0) s.slug = Math.max(0, s.slug - dt);
  const wob = (a, b) => 1 + 0.05 * Math.sin(s.t / a + s.seed) + 0.03 * Math.sin(s.t / b + 2 * s.seed), on = s.inlet && !s.tripped ? s.inflow : 0, L = s.loops;
  const into = { water: s.q.water * on * s.waterUp * wob(210, 67) * (s.slug ? 2.6 : 1), oil: s.q.oil * on * wob(260, 83) * (s.slug ? 1.5 : 1), gas: s.q.gas * on * wob(190, 51) * (s.slug ? 0.7 : 1) };
  for (const k of IDS) { control(L[k], k, s, dt); moveValve(L[k], k, dt); }
  // Valves are sized to pass the normal flow half open. In a shutdown separate valves close every outlet.
  const shut = !!s.tripped, push = (down) => Math.sqrt(Math.max(0, s.P - down) / (s.P0 - down)), x = (k) => (shut ? 0 : opening(L[k]) * 2);
  let w = s.q.water * x("water") * push(3), o = s.q.oil * x("oil") * push(5), g = s.q.gas * x("gas") * s.P / s.P0;
  // src/sim/plant.js sets s.take: the most each line can pass on, as a share of normal flow.
  if (s.take) { w = Math.min(w, s.take.water * s.q.water); o = Math.min(o, s.take.oil * s.q.oil); g = Math.min(g, s.take.gas * s.q.gas); }
  const wHere = s.Vw / dt + into.water, oHere = s.Vo / dt + into.oil;
  s.oily = 0; if (w > wHere) { s.oily = w - wHere; w = wHere; } // the water ran out, so oil leaves with it
  s.wet = s.hw > s.h * WEIR * 0.98 && o > 0 ? Math.min(1, (s.hw / s.h - WEIR) / 0.1) : 0; if (s.wet < 0) s.wet = 0;
  s.blowby = 0; if (o > oHere) { s.blowby = (o - oHere) / Math.max(o, 1e-9); o = oHere; } if (!shut && s.h < 0.14) s.blowby = Math.max(s.blowby, L.oil.pos / 100);
  s.carry = s.h > 0.84 ? 1 : 0;
  s.flare = s.P > s.P0 * LIMITS.relief ? clamp((s.P / s.P0 - LIMITS.relief) * 8, 0, 1.5) : 0;
  const gasOut = g + s.q.gas * (s.flare + 1.5 * s.blowby);
  s.Vw = clamp(s.Vw + (into.water - w - o * s.wet * 0.6) * dt, 0, s.V); s.Vo = clamp(s.Vo + (into.oil - o * (1 - s.wet * 0.6) - s.oily) * dt, 0, s.V);
  const was = s.V - (s.vLiq === undefined ? s.Vw + s.Vo : s.vLiq), now = Math.max(0.03 * s.V, s.V - s.Vw - s.Vo); s.vLiq = s.Vw + s.Vo;
  if (s.vLiq > 0.97 * s.V) { const k = 0.97 * s.V / s.vLiq; s.Vw *= k; s.Vo *= k; s.vLiq = 0.97 * s.V; }
  // Boyle's law with the gas counted at standard conditions (1.01325 bar). Temperature and z are held.
  s.P = clamp((s.P * Math.max(0.03 * s.V, was) + (into.gas - gasOut) * 1.01325 * dt) / now, 1, 3 * s.P0);
  s.in = into; s.out = { water: w, oil: o, gas: g }; read(s); watch(s); if (s.t >= s.next) sample(s);
}
function watch(s) {
  const a = [], z = LIMITS, p = s.P / s.P0;
  for (const k of ["water", "oil"]) { const v = s.h === undefined ? 50 : k === "water" ? s.hw * 200 : s.h * 100; if (v > z.high) a.push([k, "high", TAGS[k].reads + " high"]); if (v < z.low) a.push([k, "low", TAGS[k].reads + " low"]); if (!s.tripped && (v > z.tripHigh || v < z.tripLow)) trip(s, TAGS[k].reads + (v > z.tripHigh ? " too high" : " too low")); }
  if (p > z.pHigh) a.push(["gas", "high", "Pressure high"]); if (p < z.pLow && !s.tripped) a.push(["gas", "low", "Pressure low"]); if (!s.tripped && p > z.pTrip) trip(s, "Pressure too high");
  if (s.oily) a.push(["water", "quality", "Oil leaving with the water"]); if (s.wet > 0.2 && !s.tripped) a.push(["oil", "quality", "Water leaving with the oil"]); if (s.blowby > 0.05) a.push(["oil", "quality", "Gas blowing through the oil valve"]); if (s.flare) a.push(["gas", "relief", "Relief valve open to the flare"]);
  const old = new Set(s.alarms.map((x) => x[2])), now = new Set(a.map((x) => x[2])); a.forEach((x) => { if (!old.has(x[2])) say(s, x[2], true); }); s.alarms.forEach((x) => { if (!now.has(x[2])) say(s, x[2] + ": back to normal"); }); s.alarms = a;
}
function trip(s, why) { s.tripped = why; say(s, "Automatic shutdown: " + why.toLowerCase(), true); }

// ---- What a person can do ----
export function breakValve(s, k, type, at) { const l = s.loops[k]; l.fault = { type, since: s.t, opened: false }; l.slip = false; if (type === "stuck" && at !== undefined) l.pos = at; }
export function isolate(s, k) { const l = s.loops[k]; if (l.isolated) return; l.bypass = clamp(s.q[k] * (s.tripped ? 1 : s.inflow) * (k === "water" ? s.waterUp : 1) / (2 * s.q[k]) * 100, 5, 100); l.isolated = true; say(s, TAGS[k].valve + " isolated, flow sent round it"); }
export function repair(s, k, part) { const l = s.loops[k]; if (!l.isolated) return "Isolate the valve first. Opening a valve under pressure can kill."; if (!l.fault) return "Nothing is wrong with this valve."; if (FAULTS[l.fault.type].part !== part) return "This part is in good order. Look for the one that is not."; l.fault = null; say(s, TAGS[k].valve + " repaired"); return null; }
export function restore(s, k) { const l = s.loops[k]; if (!l.isolated) return; l.isolated = false; l.pos = l.fault && l.fault.type === "stuck" ? l.pos : l.bypass; l.op = l.sum = l.bypass; say(s, TAGS[k].valve + " back in service"); }
// Starting again needs the cause dealt with: levels are brought back to normal with the inlet closed, which a real crew does by hand.
export function restart(s) { if (!s.tripped) return; s.tripped = null; s.Vw = fill(0.25) * s.V; s.Vo = (fill(0.5) - fill(0.25)) * s.V; s.vLiq = s.Vw + s.Vo; s.P = s.P0; for (const k of IDS) { const l = s.loops[k]; l.op = l.sum = 50; if (!l.fault) l.pos = 50; } say(s, "Restarted at normal levels"); }
// Rough time until a level reaches its shutdown, at the rate of the last minute. Seconds, or null.
export function timeLeft(s, k) { const h = s.history, a = h[h.length - 1], b = h[h.length - 13]; if (!a || !b || s.tripped || k === "gas") return null; const r = (a[k] - b[k]) / (a.t - b.t); if (Math.abs(r) < 0.004) return null; return Math.max(0, ((r > 0 ? LIMITS.tripHigh : LIMITS.tripLow) - a[k]) / r); }
