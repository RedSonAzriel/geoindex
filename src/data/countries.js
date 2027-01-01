// One page per country, put together from what the rest of the site already holds. No DOM. Used by the page, and by server/page.js for search engines.
import { buildReport, producers } from "./report.js";
import { INFRA } from "./infrastructure.js";
import { EVENTS } from "./changes.js";
import { screen } from "./ventures.js";
import { NATION_LIST } from "./nationList.js";

export const slug = (name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const countryPath = (name) => "/country/" + slug(name);
export const fromSlug = (s) => (NATION_LIST.find((n) => slug(n[1]) === s) || [0, null])[1];

export function countryIndex(basins, now = new Date()) {
  return NATION_LIST.map(([code, name]) => { const r = buildReport(basins, { country: name }, now); if (!r) return { code, name, basins: 0, producing: false, open: 0, planned: 0, projects: 0, work: 0 }; return { code, name, basins: r.basins.length, producing: r.basins.some((b) => producers(b).includes(name)), open: r.rounds.filter((x) => x.status === "open" || x.status === "prequalified").length, planned: r.rounds.filter((x) => x.status === "planned" || x.status === "upcoming").length, projects: r.projects.length, work: r.leads.length }; });
}
// extra: { flares, dams } site lists, when loaded.
export function countryPage(name, basins, extra = {}, now = new Date()) {
  const r = buildReport(basins, { country: name }, now); if (!r) return null; const order = screen(basins, undefined, +now), ids = new Set(r.basins.map((b) => b.id));
  return {
    ...r, name,
    news: EVENTS.filter((e) => e.country === name || (!e.country && ids.has(e.basin))).slice(0, 8),
    ranks: order.map((x, i) => ({ ...x, rank: i + 1 })).filter((x) => ids.has(x.b.id)), ranked: order.length,
    ports: INFRA.ports.filter((p) => p.country === name).map((p) => p.name),
    dams: (extra.dams || []).filter((d) => d.c === name && d.mw).slice(0, 6), damCount: (extra.dams || []).filter((d) => d.c === name && d.mw).length,
    flares: (extra.flares || []).filter((f) => f.c === name && f.kind === "oil")
  };
}
export const describe = (p) => p.points.join(" ");
