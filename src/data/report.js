// What goes into a printed report for one country or a set of basins. No DOM, no dependencies on the page.
// Only published figures are used. Nothing from the forecast or the Lab goes in: no engineer has reviewed those.
import { inCountry, estOf } from "./estimates.js";
import { sortedRounds, fmtDay, STATUS } from "./rounds.js";
import { findLeads } from "./leads.js";
import { PROJECTS } from "./projects.js";
import { TERMS, MATCH_TEXT } from "./terms.js";
import { STATUS_ORDER } from "./status.js";
import { readinessScore } from "./infrastructure.js";

export const MAX_BASINS = 8;
const stageRank = (b) => STATUS_ORDER.indexOf(b.status);
const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");
const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

export function countriesOf(basins) {
  return [...new Set(basins.flatMap((b) => [b.country].concat(b.also || [])))].sort((a, b) => a.localeCompare(b));
}

// what: { country } or { basins: [ids] }. Returns null when nothing matches.
export function buildReport(all, what, now) {
  const picked = what.country ? all.filter((b) => inCountry(b, what.country))
    : (what.basins || []).map((id) => all.find((b) => b.id === id)).filter(Boolean).slice(0, MAX_BASINS);
  if (!picked.length) return null;
  const basins = what.country ? picked.slice().sort((a, b) => stageRank(b) - stageRank(a) || a.name.localeCompare(b.name)) : picked;
  const ids = new Set(basins.map((b) => b.id));
  const mine = (r) => what.country ? r.countries.includes(what.country) : r.basins.some((id) => ids.has(id));
  const rounds = sortedRounds(now).filter((r) => r.status !== "past" && mine(r));
  const projects = PROJECTS.filter((p) => what.country ? p.country === what.country : ids.has(p.basin));
  const leads = findLeads().filter((l) => what.country ? l.country === what.country : ids.has(l.basin));
  const terms = projects.filter((p) => TERMS[p.id]).map((p) => ({ project: p, terms: TERMS[p.id], match: MATCH_TEXT[TERMS[p.id].match] }));

  const usgs = basins.filter((b) => b.est === "undiscovered");
  const add = (k) => usgs.reduce((t, b) => t + (b[k].p50 || 0), 0);
  const totals = { basins: usgs.length, oil: add("estimated_oil_mmbo"), gas: add("estimated_gas_tcf"), shared: usgs.filter((b) => (b.also || []).length).length };

  const producing = basins.filter((b) => b.status === "Production");
  const points = [];
  points.push(producing.length ? plural(producing.length, "basin") + " producing today: " + list(producing.map((b) => b.name)) + "." : "No basin here is producing oil or gas for sale today.");
  if (totals.basins) points.push("USGS mid-case estimates for " + plural(totals.basins, "basin") + " come to " + Math.round(totals.oil).toLocaleString("en-US") + " million barrels of oil and " + (totals.gas >= 10 ? Math.round(totals.gas) : totals.gas.toFixed(1)).toLocaleString("en-US") + " Tcf of gas still to be found" + (what.country && totals.shared ? ". These cover whole basins, including parts outside " + what.country : "") + ".");
  else points.push("There is no USGS estimate of undiscovered oil and gas for these basins.");
  const next = rounds.find((r) => r.next);
  if (next) points.push(next.name + ": " + next.next.label.toLowerCase() + " " + fmtDay(next.next.date) + ".");
  else points.push(rounds.length ? rounds[0].name + ": " + STATUS[rounds[0].status].label.toLowerCase() + (rounds[0].when ? ", " + rounds[0].when.toLowerCase() : "") + "." : "No current licensing round was found.");
  if (projects.length) points.push(plural(projects.length, "major project") + " under way or planned: " + list(projects.map((p) => p.name)) + ".");

  return {
    title: what.country || (basins.length === 1 ? basins[0].name : plural(basins.length, "basin") + " compared"),
    subtitle: what.country ? "Oil and gas country report" : "Oil and gas basin report",
    names: what.country ? null : basins.map((b) => b.name),
    country: what.country || null, basins, rounds, projects, leads, terms, totals, points,
    rows: basins.map((b) => ({ b, est: estOf(b), ready: readinessScore(b.lat, b.lng).score }))
  };
}

export function reportPath(what) {
  return "/report?" + (what.country ? "country=" + encodeURIComponent(what.country) : "basins=" + what.basins.map(encodeURIComponent).join(","));
}
export function readReport(search) {
  const p = new URLSearchParams(search), c = p.get("country");
  return c ? { country: c } : { basins: [...new Set((p.get("basins") || "").split(",").filter(Boolean))].slice(0, MAX_BASINS) };
}
