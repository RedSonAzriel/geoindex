// Two to four basins side by side. No DOM. Published figures only: no forecast is used.
import { cases, estOf, num } from "./estimates.js";
import { readinessScore } from "./infrastructure.js";
import { sortedRounds, fmtDay, STATUS } from "./rounds.js";
import { PROJECTS } from "./projects.js";
import { TERMS } from "./terms.js";
import { findLeads, wellsText } from "./leads.js";

export const MIN = 2, MAX = 4;
export function readSet(text, basins) { return [...new Set(String(text || "").split(","))].filter((id) => basins.some((b) => b.id === id)).slice(0, MAX); }

const vol = (b, v) => v.p50 === null ? { text: "No published figure" } : { text: num(v.p50), small: v.p90 === null || v.p10 === null ? "Single figure" : num(v.p90) + " to " + num(v.p10) + " (" + cases(b)[0] + " to " + cases(b)[2] + ")", n: v.p50 };

// Each row: { label, group, cells: [{ text, small, n }], best: index or null, note }.
// best is set only where the numbers mean the same thing in every column and one is clearly ahead.
export function compareRows(basins, now) {
  const rows = [], add = (group, label, cells, opt = {}) => {
    let best = null;
    if (opt.rank && cells.every((c) => typeof c.n === "number")) {
      const v = cells.map((c) => c.n), top = opt.rank === "low" ? Math.min(...v) : Math.max(...v);
      if (v.filter((x) => x === top).length === 1) best = v.indexOf(top);
    }
    rows.push({ group, label, cells, best, note: opt.note });
  };
  const same = basins.every((b) => b.est === basins[0].est) && !["none", "screening"].includes(basins[0].est);
  add("Basics", "Countries", basins.map((b) => ({ text: [b.country].concat(b.also || []).join(", ") })));
  add("Basics", "Stage", basins.map((b) => ({ text: b.status })));
  add("Basics", "Type", basins.map((b) => ({ text: b.type })));
  add("Basics", "Area (km²)", basins.map((b) => ({ text: num(b.area_km2) })));
  add("Basics", "Depth (m)", basins.map((b) => ({ text: num(b.depth_m[0]) + " to " + num(b.depth_m[1]) })));
  add("Basics", "Wells drilled", basins.map((b) => ({ text: b.wells_drilled === null ? "Not known" : num(b.wells_drilled) })));
  add("Basics", "First discovery", basins.map((b) => ({ text: b.discovery_year ? String(b.discovery_year) : "None listed" })));

  add("Resources", "What the figures are", basins.map((b) => ({ text: estOf(b).label })), { note: same ? null : "These figures are of different kinds, so they cannot be ranked against each other." });
  add("Resources", "Oil, mid case (million barrels)", basins.map((b) => vol(b, b.estimated_oil_mmbo)), { rank: same && "high" });
  add("Resources", "Gas, mid case (Tcf)", basins.map((b) => vol(b, b.estimated_gas_tcf)), { rank: same && "high" });

  const ready = basins.map((b) => readinessScore(b.lat, b.lng));
  add("Infrastructure", "Readiness (0 to 100)", ready.map((r) => ({ text: String(r.score), n: r.score })), { rank: "high", note: "Straight-line distance from the basin's centre, with GeoIndex's own weights." });
  ready[0].parts.forEach((p, i) => add("Infrastructure", "Nearest " + p.label.toLowerCase(), ready.map((r) => ({ text: num(r.parts[i].dist) + " km", small: r.parts[i].name, n: r.parts[i].dist })), { rank: "low" }));

  const rounds = sortedRounds(now).filter((r) => r.status !== "past");
  add("Activity", "Licensing", basins.map((b) => { const l = rounds.filter((r) => r.basins.includes(b.id)); return l.length ? { text: l.map((r) => r.name + ": " + (r.next ? r.next.label.toLowerCase() + " " + fmtDay(r.next.date) : STATUS[r.status].label.toLowerCase())).join("; ") } : { text: "No current round found" }; }));
  const mine = (b) => PROJECTS.filter((p) => p.basin === b.id);
  add("Activity", "Major projects", basins.map((b) => ({ text: mine(b).map((p) => p.name + " (" + p.stage.toLowerCase() + ")").join("; ") || "None of the 11 we follow" })));
  add("Activity", "Drilling and service work", basins.map((b) => ({ text: findLeads().filter((l) => l.basin === b.id).map((l) => l.name + ": " + wellsText(l).toLowerCase()).join("; ") || "None found" })));
  add("Activity", "Contract terms", basins.map((b) => ({ text: mine(b).filter((p) => TERMS[p.id]).map((p) => p.name + ": " + TERMS[p.id].label + ", costs repaid from up to " + Math.round(TERMS[p.id].costLimit * 100) + "% of income").join("; ") || "None on file" })), { note: "Terms belong to one project. Other blocks in the basin may differ." });
  return rows;
}
