// Lessons a supervisor can set by link, and how a run is scored. The link names the lesson; nothing is stored on a server.
// The score is worked out in the trainee's own browser, so it is for coaching, not for certification. No DOM.
import { breakValve } from "./vessel.js";
import { breakUnit } from "./plant.js";

export const LESSONS = [
  { id: "stuck-water", name: "The water valve that would not move", tells: "The wells have started to make more water. Something is not keeping up.", minutes: 60, start: (s) => { breakValve(s, "water", "stuck"); s.waterUp = 1.45; }, valve: "water" },
  { id: "lost-air", name: "A level falls away", tells: "One of the levels is moving fast. You have minutes, not hours.", minutes: 45, start: (s) => breakValve(s, "oil", "air"), valve: "oil" },
  { id: "pressure-climb", name: "Pressure on the rise", tells: "The wells have been opened up. Watch the gas side.", minutes: 45, start: (s) => { breakValve(s, "gas", "stuck"); s.inflow = 1.1; }, valve: "gas" },
  { id: "compressor", name: "Nowhere for the gas to go", tells: "The sound outside has changed, and the flare is growing.", minutes: 60, start: (s) => breakUnit(s, "compressor", "trip"), unit: "compressor" },
  { id: "pump", name: "The tank that kept filling", tells: "Oil is still coming in. Is it still going out?", minutes: 90, start: (s) => breakUnit(s, "pump", "trip"), unit: "pump" },
  { id: "two-faults", name: "Two things at once", tells: "It is rarely only one thing.", minutes: 90, start: (s) => { breakValve(s, "water", "sticky"); s.waterUp = 1.4; breakUnit(s, "water", "blocked"); }, valve: "water", unit: "water" }
];
export const lesson = (id) => LESSONS.find((l) => l.id === id) || null;
// r, filled in as the trainee works: { found, isolated, wrong, unsafe, trips, fixed, calm } with times in seconds of plant time from the start.
export const blank = () => ({ began: 0, found: null, wrong: 0, unsafe: 0, trips: 0, done: null });
export function score(r, p, l) {
  const limit = l.minutes * 60, parts = []; const add = (name, got, of, why) => parts.push({ name, got: Math.round(got), of, why });
  const min = (s) => Math.round(s / 60) + " min";
  add("Put the plant right", r.done === null ? 0 : 30, 30, r.done === null ? "Not finished" : "Back to normal after " + min(r.done));
  add("Found the cause quickly", r.found === null ? 0 : 20 * Math.max(0, 1 - r.found / limit), 20, r.found === null ? "Cause not found" : "Found after " + min(r.found));
  add("Worked safely", Math.max(0, 20 - 10 * r.unsafe), 20, r.unsafe ? r.unsafe + (r.unsafe === 1 ? " try" : " tries") + " to open equipment still under pressure" : "Never opened anything under pressure");
  add("Kept it running", Math.max(0, 15 - 15 * r.trips), 15, r.trips ? "The plant shut down " + (r.trips === 1 ? "once" : r.trips + " times") : "No shutdown");
  add("Fixed the right part", Math.max(0, 5 - 2.5 * r.wrong), 5, r.wrong ? r.wrong + " wrong " + (r.wrong === 1 ? "part" : "parts") + " tried" : "First time");
  const gas = p.flared / 60, dirty = p.dirty / 60; add("Kept it clean", Math.max(0, 10 - gas / 4 - dirty / 4), 10, "Flared " + Math.round(gas) + " minutes' worth of gas, " + Math.round(dirty) + " min of dirty water");
  return { total: parts.reduce((a, x) => a + x.got, 0), parts };
}
export function report(name, where, l, r, p, when) { const s = score(r, p, l); return "GeoIndex lesson result\nName: " + (name || "not given") + "\nLesson: " + l.name + "\nSite: " + where + "\nDate: " + when + "\nScore: " + s.total + " of 100\n" + s.parts.map((x) => "- " + x.name + ": " + x.got + " of " + x.of + ". " + x.why).join("\n") + "\nWorked out in the trainee's browser. For coaching, not certification."; }
