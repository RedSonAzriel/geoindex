// The ontology: GeoIndex's own records as typed objects joined by typed links. docs/ontology.md explains it. No DOM, no dependencies.
//
// Nothing is typed in here twice. build() reads the data files every time, so an object cannot drift from its record, and each
// object carries the page to open and the source it came from. tests/ontology.test.mjs holds the rules every build must pass.
import { BASINS } from "../data/basins.js";
import { PROJECTS } from "../data/projects.js";
import { LEADS, startText } from "../data/leads.js";
import { ROUNDS } from "../data/rounds.js";
import { TERMS } from "../data/terms.js";
import { PUBLISHED } from "../data/published.js";
import { INFRA, INFRA_LAYERS, nearby, haversineKm } from "../data/infrastructure.js";
import { WELLS_KENYA, WELLS_KENYA_SOURCE } from "../data/wellsKenya.js";
import { WELLS_ROVUMA } from "../data/wellsRovuma.js";
import { OFS_WELLS } from "../data/ofsMetrics.js";
import { countryPath } from "../data/countries.js";
import { LICENCES, OWNED } from "../data/licences.js";
import { RIGS, span } from "../data/rigs.js";
import { REGULATORS } from "../data/regulators.js";
import { LEADS_CHECKED } from "../data/leads.js";
import { PROJECTS_CHECKED } from "../data/projects.js";

// kind follows the ten general kinds used by published industrial ontologies, so the model can be read alongside them.
export const TYPES = {
  country: { one: "Country", many: "Countries", kind: "site", color: "#a78bfa" },
  basin: { one: "Basin", many: "Basins", kind: "site", color: "#34d399" },
  setting: { one: "Basin type", many: "Basin types", kind: "document", color: "#9aa3aa" },
  formation: { one: "Rock formation", many: "Rock formations", kind: "material", color: "#d3a544" },
  play: { one: "Play", many: "Plays", kind: "material", color: "#c98a5a" },
  study: { one: "Resource study", many: "Resource studies", kind: "document", color: "#9aa3aa" },
  figure: { one: "Published figure", many: "Published figures", kind: "measure", color: "#9aa3aa" },
  project: { one: "Project", many: "Projects", kind: "asset", color: "#fbbf24" },
  work: { one: "Upcoming work", many: "Upcoming work", kind: "record", color: "#fb923c" },
  company: { one: "Company", many: "Companies", kind: "actor", color: "#60a5fa" },
  round: { one: "Licensing round", many: "Licensing rounds", kind: "event", color: "#f472b6" },
  contract: { one: "Contract terms", many: "Contract terms", kind: "document", color: "#22d3ee" },
  licence: { one: "Licence or venture", many: "Licences and ventures", kind: "document", color: "#4ade80" },
  field: { one: "Field", many: "Fields", kind: "site", color: "#fde047" },
  rig: { one: "Rig", many: "Rigs", kind: "asset", color: "#38bdf8" },
  regulator: { one: "Regulator", many: "Regulators", kind: "actor", color: "#f0abfc" },
  well: { one: "Well", many: "Wells", kind: "asset", color: "#e4e8ea" },
  infra: { one: "Infrastructure", many: "Infrastructure", kind: "asset", color: "#7dd3fc" },
  flare: { one: "Gas flare", many: "Gas flares", kind: "measure", color: "#f87171" }
};
// name: [types it may leave, types it may reach, words going out, words coming back]
export const RELS = {
  lies_in: [["basin"], ["country"], "Lies in", "Basins"],
  is_a: [["basin"], ["setting"], "Type", "Basins of this type"],
  has_rock: [["basin"], ["formation"], "Rock formations", "Found in"],
  has_play: [["basin"], ["play"], "Plays", "Found in"],
  assessed_by: [["basin"], ["study"], "Volumes from", "Basins it covers"],
  measures: [["figure"], ["basin"], "Is part of", "Published figures"],
  project_in: [["project", "work"], ["basin"], "Basin", "Projects and work"],
  in_country: [["project", "work", "round", "well", "flare", "rig"], ["country"], "Country", "Activity"],
  part_of: [["work"], ["project"], "Part of", "Work on it"],
  run_by: [["work", "rig"], ["company"], "Run by", "Runs"],
  awarded_to: [["work"], ["company"], "Contracts awarded", "Contracts won"],
  offers: [["round"], ["basin"], "Blocks in", "Licensing rounds"],
  sets_terms: [["contract"], ["project"], "Sets terms for", "Contract terms"],
  drilled_in: [["well"], ["basin"], "Drilled in", "Wells"],
  drilled_by: [["well"], ["company"], "Drilled by", "Wells drilled"],
  near: [["basin"], ["infra"], "Infrastructure nearby", "Basins nearby"],
  burns_in: [["flare"], ["basin"], "Nearest basin", "Gas flares"],
  holds: [["company"], ["licence"], "Holds shares in", "Held by"],
  owns: [["company"], ["company"], "Owns part of", "Owned by"],
  covers: [["licence"], ["project", "field"], "Covers", "Under licence"],
  field_in: [["field"], ["basin"], "Basin", "Fields"],
  licence_in: [["licence"], ["country"], "Country", "Licences"],
  works_for: [["rig"], ["company"], "Working for", "Rigs on hire"],
  regulates: [["regulator"], ["country"], "Regulates oil and gas in", "Regulator"]
};
// How sure a link is. A reported link always has a source. Every link carries one of these.
export const HOW = {
  reported: { label: "Reported", text: "A named source says so." },
  worked: { label: "Worked out", text: "Calculated by GeoIndex from positions, which are approximate." },
  ours: { label: "Our reading", text: "Sorted or entered by GeoIndex. No source is held for this link itself." }
};
const WORKED = ["near", "burns_in"], REPORTED = ["assessed_by", "measures", "in_country", "run_by", "awarded_to", "sets_terms", "drilled_by", "holds", "owns", "covers", "licence_in", "works_for", "regulates"];

// One company, one object. Names that hold two companies, or the same company written two ways, are listed here.
// A test fails when a new record has a joined-up name that is missing from this table.
const NAMES = {
  "Shell and Sunlink Energies": ["Shell", "Sunlink Energies"], "PTTEP and Sonatrach": ["PTTEP", "Sonatrach"], "VAALCO Energy and partners": ["VAALCO Energy"],
  "Mellitah Oil & Gas (Eni and NOC)": ["Mellitah Oil & Gas", "Eni"], "WAEP (Dangote Group)": ["WAEP (Dangote Group)"], "OneSubsea": ["SLB OneSubsea"],
  "OneSubsea, with Aker Solutions Mozambique": ["SLB OneSubsea", "Aker Solutions"], "Saipem and Jan De Nul": ["Saipem", "Jan De Nul"], "ENH-Saipem Drilling": ["Saipem", "ENH"],
  "Saipem, with KOA Oil & Gas and Aveon Offshore": ["Saipem", "KOA Oil & Gas", "Aveon Offshore"], "Aveon Offshore and 2H": ["Aveon Offshore", "2H Offshore"],
  "Petrojet and Arkad": ["Petrojet", "Arkad"], "Rosetti Marino and partners": ["Rosetti Marino"], "Tungsten Explorer drillship": [], // a ship, its owner is not in the record
  "Tullow Kenya": ["Tullow Oil"], "Tullow & Africa Oil": ["Tullow Oil", "Africa Oil"], "Africa Oil (BG Group)": ["Africa Oil", "BG Group"], "Total Kenya": ["TotalEnergies"],
  "Anadarko Kenya": ["Anadarko"], "BP/Shell": ["BP", "Shell"], "CEPSA & ERHC": ["CEPSA", "ERHC"], "Ophir (BG 60%)": ["Ophir Energy", "BG Group"], "BG (60%, Ophir 40%)": ["BG Group", "Ophir Energy"],
  "Mehta & Co.": ["Mehta & Co."], "Union Oil of Kenya": ["Union Oil"], "Texas Pacific Kenya": ["Texas Pacific"], "Kenya Cities Service": ["Cities Service"]
};
export const companies = (name) => NAMES[name] || [name];
export const joined = (name) => !NAMES[name] && /( and |,|\/| with |\(|%)/.test(name) && !/^[^,/%]*\([A-Z]{2,6}\)$/.test(name);
export const slugOf = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Which announced project a piece of work belongs to, where the two ids differ.
const WORK_OF = { tilenga: "albert", kingfisher: "albert", baleine_3: "baleine" };
const WELL_BASIN = { "Anza Graben": "anza", "Lamu Basin": "lamu", "Mandera-Lugh Basin": "mandera", "Lokichar Basin": "lokichar", "Rovuma Basin (Offshore)": "rovuma_off", "Offshore Tanzania": "tz_deep" };

// How far to look for infrastructure: the basin's own radius, as if it were round, plus 100 km. Flares use the radius alone.
export const radiusKm = (b) => Math.sqrt(b.area_km2 / Math.PI);
export const REACH = 100;

export function build({ basins = BASINS, flares = null } = {}) {
  const nodes = new Map(), links = [];
  const add = (type, key, name, more = {}) => { const id = type + ":" + key; if (!nodes.has(id)) nodes.set(id, { id, type, name, facts: [], ...more }); return id; };
  // src: [[label, address]] the link was read from. as: the date it was true or last checked. share: percent, for owners.
  const link = (from, rel, to, note, src, as, more) => {
    const s = (src || []).filter((x) => x && x[1]), how = WORKED.includes(rel) || from.startsWith("flare:") ? "worked" : REPORTED.includes(rel) && s.length ? "reported" : "ours";
    links.push({ from, rel, to, ...(note ? { note } : {}), how, ...(how === "reported" ? { src: s } : {}), ...(as ? { as } : {}), ...more });
  };
  const land = (c) => add("country", slugOf(c), c, { open: countryPath(c) });
  const firm = (raw) => companies(raw).map((n) => add("company", slugOf(n), n));

  for (const b of basins) {
    const have = b.est !== "none" && b.estimated_oil_mmbo.p50 !== null;
    const id = add("basin", b.id, b.name, { open: "/map?basin=" + b.id, source: b.source_url ? [b.source, b.source_url] : null, facts: [["Stage", b.status], ["Area", Math.round(b.area_km2).toLocaleString("en-US") + " km²"]].concat(have ? [["Oil, middle case", b.estimated_oil_mmbo.p50.toLocaleString("en-US") + " million barrels"], ["Gas, middle case", b.estimated_gas_tcf.p50 + " trillion cubic feet"]] : [["Volumes", "No published range"]]) });
    for (const c of [b.country].concat(b.also || [])) link(id, "lies_in", land(c));
    link(id, "is_a", add("setting", slugOf(b.type), b.type));
    for (const f of b.formations) link(id, "has_rock", add("formation", slugOf(f), f));
    for (const p of b.plays) link(id, "has_play", add("play", slugOf(p), p));
    if (have && b.source_url) link(id, "assessed_by", add("study", slugOf(b.source_url.split("/").pop() || b.source), b.source, { source: [b.source, b.source_url] }), null, [[b.source, b.source_url]]);
    for (const l of INFRA_LAYERS) if (INFRA[l.id]) for (const n of nearby(b.lat, b.lng, l.id)) { if (n.dist > radiusKm(b) + REACH) break; link(id, "near", add("infra", l.id + "-" + slugOf(n.name), n.name, { layer: l.id, facts: [["Kind", l.label], ["Status", n.status]] }), Math.round(n.dist) + " km from the centre" + (n.credit === 0 ? ", " + n.status.toLowerCase() : "")); }
  }
  const has = (id) => nodes.has("basin:" + id);
  for (const p of PROJECTS) if (has(p.basin)) {
    const id = add("project", p.id, p.name, { open: "/ofs", source: p.sources[0], facts: [["Stage", p.stage], ["Output", p.output.toLocaleString("en-US") + (p.kind === "lng" ? " million tonnes of LNG a year" : " barrels a day")], ["Start", p.start || "Not published"], ["Cost", p.capex ? "$" + p.capex + " billion" : "Not published"]] });
    link(id, "project_in", "basin:" + p.basin, null, null, PROJECTS_CHECKED); link(id, "in_country", land(p.country), null, p.sources, PROJECTS_CHECKED);
    if (TERMS[p.id]) link(add("contract", p.id, TERMS[p.id].label + " (" + p.name + ")", { open: "/lab", source: TERMS[p.id].sources[0] }), "sets_terms", id, null, TERMS[p.id].match === "stand-in" ? null : TERMS[p.id].sources);
  }
  for (const l of LEADS) if (has(l.basin)) {
    const id = add("work", l.id, l.name, { open: "/leads", source: l.sources[0], facts: [["Start", startText(l.start)], ["Wells", l.wells === null ? "Not published" : l.done ? l.done + " of " + l.wells + " drilled" : l.wells + " planned"], ["May still be open", l.open]] });
    const at = [l.sources, l.checked || LEADS_CHECKED]; link(id, "project_in", "basin:" + l.basin, null, null, at[1]); link(id, "in_country", land(l.country), null, ...at);
    for (const c of firm(l.operator)) link(id, "run_by", c, null, ...at);
    for (const [who, what] of l.won) for (const c of firm(who)) link(id, "awarded_to", c, what, ...at);
    const p = "project:" + (WORK_OF[l.id] || l.id); if (nodes.has(p)) link(id, "part_of", p);
  }
  for (const r of ROUNDS) { const id = add("round", r.id, r.name, { open: "/rounds", source: [r.sources[0].label, r.sources[0].url], facts: [["Run by", r.agency], ["On offer", r.offer]] }); r.countries.forEach((c) => link(id, "in_country", land(c), null, r.sources.map((s) => [s.label, s.url]), r.checked)); r.basins.filter(has).forEach((b) => link(id, "offers", "basin:" + b)); }
  PUBLISHED.forEach((f, i) => { if (has(f.basin)) link(add("figure", f.basin + "-" + i, f.what + ": " + f.figure, { open: "/map?basin=" + f.basin, source: [f.source, f.url], facts: [["Given by", f.by], ["Date", f.date]] }), "measures", "basin:" + f.basin, null, [[f.source, f.url]], f.date); });
  const well = (w, country, src, result) => {
    const key = slugOf(w.name); if (nodes.has("well:" + key)) return;
    const id = add("well", key, w.name, { source: src, facts: [["Result", result || "Not stated"], ["Year", w.year || (w.date || "").slice(0, 4) || "Not stated"]], outcome: result });
    link(id, "in_country", land(country), null, [src]); if (WELL_BASIN[w.basin] && has(WELL_BASIN[w.basin])) link(id, "drilled_in", "basin:" + WELL_BASIN[w.basin]);
    if (w.operator) for (const c of firm(w.operator)) link(id, "drilled_by", c, null, [src]);
  };
  const ke = WELLS_KENYA_SOURCE.url ? [WELLS_KENYA_SOURCE.label || WELLS_KENYA_SOURCE.name || "Kenyan well list", WELLS_KENYA_SOURCE.url] : null;
  WELLS_KENYA.forEach((w) => well(w, "Kenya", ke, w.result));
  WELLS_ROVUMA.forEach((w) => well({ ...w, basin: "Rovuma Basin (Offshore)" }, "Mozambique", w.source ? ["Source", w.source] : null, w.note));
  OFS_WELLS.forEach((w) => well(w, w.country, null, w.result));
  for (const f of flares || []) {
    let best = null; for (const b of basins) { const km = haversineKm([f.lat, f.lng], [b.lat, b.lng]); if (km <= Math.max(150, radiusKm(b)) && (!best || km / radiusKm(b) < best[1])) best = [b.id, km / radiusKm(b)]; }
    if (!best) continue; // outside every basin we hold
    const id = add("flare", f.id, "Flare near " + (f.town || f.c), { open: "/flares", facts: [["Heat in 2025", f.mw25 + " MW"], ["Nights seen in 2025", f.n25]] }); link(id, "burns_in", "basin:" + best[0]); link(id, "in_country", land(f.c));
  }
  const firmOf = (n) => add("company", slugOf(n), n);
  for (const l of LICENCES) if (has(l.basin)) {
    const id = add("licence", l.id, l.name + ", " + l.country, { source: l.source, facts: [["Run by", l.operator], ["Shares as of", l.asOf || "Source gives no date"]].concat(l.gap ? [["Not split further", l.gap[0] + "%: " + l.gap[1]]] : [], l.note ? [["Note", l.note]] : []) }), src = [l.source], all = src.concat(l.more || []);
    link(id, "licence_in", land(l.country), null, src, l.asOf);
    for (const [who, pct] of l.shares) link(firmOf(who), "holds", id, pct + "%" + (who === l.operator ? ", operator" : ""), src, l.asOf, { share: pct });
    for (const p of l.projects) if (nodes.has("project:" + p)) link(id, "covers", "project:" + p, null, src, l.asOf);
    for (const [f, deep] of l.fields) { const k = add("field", l.id + "-" + slugOf(f), f, { open: "/map?basin=" + l.basin, source: all[all.length - 1], facts: deep ? [["Water depth", "about " + deep.toLocaleString("en-US") + " m"]] : [] }); link(id, "covers", k, null, all, l.asOf); link(k, "field_in", "basin:" + l.basin); }
  }
  for (const [what, by, src, as] of OWNED) for (const [who, pct] of by) link(firmOf(who), "owns", firmOf(what), pct + "%", [src], as, { share: pct });
  for (const r of RIGS) {
    const id = add("rig", slugOf(r.name), r.name, { open: "/leads?view=rigs", source: r.source, facts: [["Kind", r.kind], ["On hire", span(r)], ["As of", r.asOf]].concat(r.note ? [["Note", r.note]] : []) }), at = [[r.source], r.asOf];
    link(id, "in_country", land(r.country), null, ...at); link(id, "run_by", firmOf(r.owner), null, ...at); if (r.customer) link(id, "works_for", firmOf(r.customer), span(r), ...at);
  }
  for (const r of REGULATORS) { const id = add("regulator", slugOf(r.country + " " + r.name), r.name, { source: r.source, facts: r.does ? [["Role", r.does]] : [] }); link(id, "regulates", land(r.country), null, r.source ? [r.source] : null, r.asOf); }
  return index(nodes, links);
}

function index(nodes, links) {
  const out = new Map(), back = new Map(), push = (m, k, v) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
  links.forEach((l) => { push(out, l.from, l); push(back, l.to, l); });
  return { nodes, links, out, back };
}

// Everything joined to one object, grouped by what the link means. Busiest objects first inside a group.
export function around(g, id) {
  const groups = new Map(), put = (rel, way, other, note, l) => { const k = rel + way; if (!groups.has(k)) groups.set(k, { rel, way, title: RELS[rel][way === "out" ? 2 : 3], items: new Map() }); const m = groups.get(k).items, had = m.get(other); if (had) { if (note) had.notes.push(note); } else m.set(other, { node: g.nodes.get(other), notes: note ? [note] : [], link: l }); };
  (g.out.get(id) || []).forEach((l) => put(l.rel, "out", l.to, l.note, l)); (g.back.get(id) || []).forEach((l) => put(l.rel, "in", l.from, l.note, l));
  return [...groups.values()].map((x) => ({ ...x, items: [...x.items.values()] }));
}
export const degree = (g, id) => (g.out.get(id) || []).length + (g.back.get(id) || []).length;

// The shortest chain of links from one object to another, or null. Countries and basin types join almost everything, so a chain may
// start or end at one but not pass through it.
const HUBS = ["country", "setting", "infra"];
export function path(g, from, to) {
  if (!g.nodes.has(from) || !g.nodes.has(to)) return null;
  const prev = new Map([[from, null]]), line = [from];
  while (line.length) {
    const at = line.shift(); if (at === to) { const r = []; for (let k = at; k; ) { const p = prev.get(k); r.unshift({ node: g.nodes.get(k), via: p ? p.link : null, way: p ? p.way : null }); k = p ? p.from : null; } return r; }
    if (at !== from && HUBS.includes(g.nodes.get(at).type)) continue;
    for (const [list, way] of [[g.out.get(at), "out"], [g.back.get(at), "in"]]) for (const l of list || []) { const n = way === "out" ? l.to : l.from; if (!prev.has(n)) { prev.set(n, { from: at, link: l, way }); line.push(n); } }
  }
  return null;
}
export function find(g, q, limit = 12) {
  const s = q.trim().toLowerCase(); if (!s) return [];
  return [...g.nodes.values()].filter((n) => n.name.toLowerCase().includes(s)).sort((a, b) => (b.name.toLowerCase().startsWith(s) - a.name.toLowerCase().startsWith(s)) || degree(g, b.id) - degree(g, a.id)).slice(0, limit);
}
// What is wrong with a build. Empty when every rule holds.
export function problems(g) {
  const bad = [];
  for (const n of g.nodes.values()) { if (!TYPES[n.type]) bad.push(n.id + ": unknown type"); if (!n.name) bad.push(n.id + ": no name"); if (!degree(g, n.id)) bad.push(n.id + ": joined to nothing"); }
  for (const l of g.links) { const r = RELS[l.rel], a = g.nodes.get(l.from), b = g.nodes.get(l.to); if (!r || !a || !b) bad.push("broken link " + l.from + " " + l.rel + " " + l.to); else if (!r[0].includes(a.type) || !r[1].includes(b.type)) bad.push(l.rel + " cannot join " + a.type + " to " + b.type); if (!HOW[l.how]) bad.push("no certainty on " + l.from + " " + l.rel + " " + l.to); else if (l.how === "reported" && !(l.src || []).some((s) => /^https:\/\//.test(s[1]))) bad.push("reported without a source: " + l.from + " " + l.rel + " " + l.to); }
  return bad;
}
export function counts(g) { const c = {}; for (const n of g.nodes.values()) c[n.type] = (c[n.type] || 0) + 1; return c; }
// The model as a file another program can read.
export const toJson = (g, made) => ({ name: "GeoIndex ontology", made, types: TYPES, links: Object.fromEntries(Object.entries(RELS).map(([k, r]) => [k, { from: r[0], to: r[1], means: r[2] }])), certainty: HOW, objects: [...g.nodes.values()], joins: g.links });

// ---- Questions the server, the Ask page and alerts put to the model ----
const from = (g, id, rel) => (g.out.get(id) || []).filter((l) => l.rel === rel), into = (g, id, rel) => (g.back.get(id) || []).filter((l) => l.rel === rel), uniq = (a) => [...new Set(a)];
// What a company has a hand in: licences held, projects and fields under them, work it runs and contracts it won.
export function reach(g, company) {
  const ids = [company].concat(from(g, company, "owns").map((l) => l.to)), held = ids.flatMap((c) => from(g, c, "holds")), under = held.flatMap((l) => from(g, l.to, "covers").map((x) => x.to));
  return { held, projects: uniq(under.filter((i) => i.startsWith("project:"))), fields: uniq(under.filter((i) => i.startsWith("field:"))), runs: uniq(ids.flatMap((c) => into(g, c, "run_by").map((l) => l.from))), won: uniq(into(g, company, "awarded_to").map((l) => l.from)) };
}
export function basinsOf(g, company) { const r = reach(g, company); return uniq([...r.projects, ...r.runs, ...r.won].flatMap((i) => from(g, i, "project_in").map((l) => l.to)).concat(r.fields.flatMap((i) => from(g, i, "field_in").map((l) => l.to)))); }
// Companies at work in a basin today. Old wells do not count.
export function activeIn(g, basin) {
  const things = into(g, basin, "project_in").map((l) => l.from).concat(into(g, basin, "field_in").map((l) => l.from));
  return uniq(things.flatMap((i) => from(g, i, "run_by").concat(from(g, i, "awarded_to")).map((l) => l.to).concat(into(g, i, "covers").flatMap((l) => into(g, l.from, "holds").map((h) => h.from)))));
}
// Basins whose edges, drawn as circles, touch or nearly touch. Nearest first.
export function beside(basins, id, gap = 50) {
  const b = basins.find((x) => x.id === id); if (!b) return [];
  return basins.filter((x) => x.id !== id).map((x) => ({ id: x.id, km: haversineKm([b.lat, b.lng], [x.lat, x.lng]), edge: haversineKm([b.lat, b.lng], [x.lat, x.lng]) - radiusKm(b) - radiusKm(x) })).filter((x) => x.edge <= gap).sort((a, c) => a.km - c.km);
}
