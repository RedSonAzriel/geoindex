// New venture screen: ranks basins on five things this site already knows, with weights the visitor sets. No DOM.
// It sorts what to look at first. It does not predict a discovery, and it says nothing about security, politics or contract terms.
import { readinessScore } from "./infrastructure.js";
import { ROUNDS, roundStatus } from "./rounds.js";
import { PROJECTS } from "./projects.js";
import { EVENTS } from "./changes.js";
export const PARTS = [
  ["size", "How much may be left", "Published recoverable oil and gas, as barrels of oil equivalent. No published figure scores zero."],
  ["proof", "Has oil or gas been proved", "From the basin's stage: production, development, appraisal, exploration or frontier."],
  ["reach", "Pipelines, ports and roads nearby", "The Development Readiness score, measured from the middle of the basin."],
  ["entry", "A way in", "A licensing round that names this basin: open or dated scores most, planned scores half."],
  ["pace", "Activity in the last year", "Projects under way and news that names this basin."]
];
export const EQUAL = { size: 3, proof: 2, reach: 2, entry: 3, pace: 1 };
const STAGE = { Production: 1, Development: 0.85, Appraisal: 0.7, Exploration: 0.4, Frontier: 0.15 };
export const boe = (b) => ["undiscovered", "contingent"].includes(b.est) ? (b.estimated_oil_mmbo.p50 || 0) + (b.estimated_gas_tcf.p50 || 0) * 1000 / 6 : 0; // million barrels; 6,000 cubic feet a barrel

export function screen(basins, w = EQUAL, now = Date.now()) {
  const total = PARTS.reduce((s, [k]) => s + Math.max(0, w[k] || 0), 0), year = new Date(now - 365 * 864e5).toISOString().slice(0, 10);
  return basins.map((b) => {
    const size = boe(b), mine = ROUNDS.filter((r) => (r.basins || []).includes(b.id)).map((r) => ({ r, s: roundStatus(r, new Date(now)).status })), entry = mine.reduce((m, x) => Math.max(m, { open: 1, upcoming: 0.8, planned: 0.5, prequalified: 0.3 }[x.s] || 0), 0);
    const projects = PROJECTS.filter((p) => p.basin === b.id), news = EVENTS.filter((e) => e.basin === b.id && e.date >= year.slice(0, e.date.length)), ready = readinessScore(b.lat, b.lng).score;
    const parts = { size: size > 0 ? Math.min(1, Math.max(0, Math.log10(size / 50) / Math.log10(400))) : 0, proof: STAGE[b.status] ?? 0.2, reach: ready / 100, entry, pace: Math.min(1, (projects.length * 2 + news.length) / 4) };
    const why = [size ? Math.round(size).toLocaleString("en-US") + " million barrels of oil equivalent, middle estimate" : "No published recoverable figure", b.status + " stage", "Readiness " + ready + " of 100"].concat(mine.filter((x) => !["closed", "past"].includes(x.s)).map((x) => x.r.name), projects.map((p) => p.name));
    return { b, parts, score: total ? Math.round(PARTS.reduce((s, [k]) => s + Math.max(0, w[k] || 0) * parts[k], 0) / total * 100) : 0, why };
  }).sort((x, y) => y.score - x.score || x.b.name.localeCompare(y.b.name));
}
