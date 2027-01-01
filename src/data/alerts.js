// What an alert subscriber gets. A follow list is { countries: [names], basins: [ids], companies: [names] }. No DOM.
import { log, ahead } from "./changes.js";
import { ROUNDS, daysTo, fmtDay } from "./rounds.js";
import { build, reach, slugOf } from "../model/ontology.js";

export const REMIND = [1, 7, 14]; // days before a date on which a bidder must act
export const RECENT = 21;         // updates older than this are never sent
export const MAX_FOLLOW = 60;

let model = null;
const graph = () => (model ||= build());
const plain = (s) => " " + s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
// Companies with something to report on: they hold a licence, run work or won a contract. Names seen only on old wells are left out.
export function companyNames() { const g = graph(); return [...g.nodes.values()].filter((n) => n.type === "company").filter((n) => { const r = reach(g, n.id); return r.held.length + r.runs.length + r.won.length; }).map((n) => n.name).sort((a, b) => a.localeCompare(b)); }
// What a company is known by in the news: its own name, and the projects, fields and work it holds, runs or supplies.
const known = new Map();
function words(name) {
  if (known.has(name)) return known.get(name);
  const g = graph(), id = "company:" + slugOf(name), r = reach(g, id), out = [[name, null]];
  for (const i of [...r.projects, ...r.fields, ...r.runs, ...r.won]) { const n = g.nodes.get(i).name, inner = /\((.*?)\)/.exec(n); for (const w of [n.replace(/\(.*?\)|,.*$/g, "").trim()].concat(inner ? inner[1].split(/ and |, /) : [])) if (w.length > 3) out.push([w, w]); }
  known.set(name, out.map(([w, via]) => [plain(w), via])); return known.get(name);
}
// Why an item concerns a followed company, or null.
export function because(f, x) {
  if (x.kind === "data" || x.kind === "licensing") return null;
  const t = plain(x.title + " " + (x.text || ""));
  for (const c of f.companies || []) for (const [w, via] of words(c)) if (t.includes(w)) return via ? c + " is involved in " + via + "." : "You follow " + c + ".";
  return null;
}
export function follows(f, x) {
  if (x.all) return true;
  const lands = x.countries || (x.country ? [x.country] : []), basins = x.basins || (x.basin ? [x.basin] : []);
  return lands.some((c) => f.countries.includes(c)) || basins.some((b) => f.basins.includes(b)) || !!because(f, x);
}
// Each item has a key, so nothing is ever sent twice. A reminder has one key per step: 14, 7 and 1 days.
export function alertItems(f, now) {
  const soon = ahead(now, REMIND[REMIND.length - 1]).filter((x) => x.bid && follows(f, x)).map((x) => {
    const d = daysTo(x.date, now), step = REMIND.find((r) => d <= r);
    return { key: "due:" + x.title + ":" + x.date + ":" + step, due: true, date: x.date, title: x.title, text: (d === 0 ? "Today" : d === 1 ? "Tomorrow" : "In " + d + " days") + ", " + fmtDay(x.date) + (x.time ? ", " + x.time : "") + ". Confirm the date with the regulator.", source: x.source, url: x.url };
  });
  const news = log(now, RECENT).filter((x) => (x.kind !== "data" || x.all || x.basin) && follows(f, x))
    .map((x) => ({ key: "log:" + x.title + ":" + x.date, due: false, date: x.date, title: x.title, text: [x.text, because(f, x)].filter(Boolean).join(" "), source: x.source || "GeoIndex", url: x.url || "" }));
  return soon.concat(news);
}
export function roundsFor(f) { return ROUNDS.filter((r) => follows(f, r)); }

// Keeps only names and ids that exist, so nothing typed by a visitor is stored or sent back as it came.
export function cleanFollow(raw, basins) {
  const ids = new Set(basins.map((b) => b.id)), lands = new Set(basins.flatMap((b) => [b.country].concat(b.also || [])).concat(ROUNDS.flatMap((r) => r.countries)));
  const take = (v, ok) => [...new Set([].concat(v === undefined || v === null ? [] : v).flatMap((s) => String(s).split(",")).filter((s) => ok.has(s)))].slice(0, MAX_FOLLOW);
  const o = raw || {};
  return { countries: take(o.countries, lands), basins: take(o.basins, ids), companies: take(o.companies, new Set(companyNames())) };
}
export function followQuery(f) {
  return [["countries", f.countries], ["basins", f.basins], ["companies", f.companies || []]].filter((q) => q[1].length).map((q) => q[0] + "=" + q[1].map(encodeURIComponent).join(",")).join("&");
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const web = (u) => (/^https?:\/\//.test(u) ? u : "");
export function toRss(f, site, now) {
  const at = (d) => new Date((d + "-01").slice(0, 10) + "T06:00:00Z").toUTCString();
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>GeoIndex alerts</title><link>' + esc(site) + '/alerts</link><description>Licensing deadlines, project decisions and data updates for the places you follow</description>' +
    alertItems(f, now).map((x) => "<item><title>" + esc(x.title) + "</title><description>" + esc(x.text) + "</description><link>" + esc(web(x.url) || site + "/changes") + '</link><guid isPermaLink="false">' + esc(x.key) + "</guid>" + (x.due ? "" : "<pubDate>" + at(x.date) + "</pubDate>") + "</item>").join("") + "</channel></rss>\n";
}
export function toEmail(items, site, stopUrl) {
  const due = items.filter((x) => x.due), rest = items.filter((x) => !x.due);
  const subject = due.length ? due[0].title + (items.length > 1 ? " and " + (items.length - 1) + " more" : "") : items.length === 1 ? items[0].title : items.length + " updates for the places you follow";
  const part = (h, l) => l.length ? "<h2 style=\"font-size:16px;margin:22px 0 8px\">" + h + "</h2>" + l.map((x) => "<p style=\"margin:0 0 14px\"><b>" + esc(x.title) + "</b><br>" + esc(x.text) + (web(x.url) ? (x.text ? " " : "") + '<a href="' + esc(x.url) + '">' + esc(x.source) + "</a>" : "") + "</p>").join("") : "";
  const plain = (h, l) => l.length ? h + "\n\n" + l.map((x) => x.title + "\n" + [x.text, web(x.url)].filter(Boolean).join("\n")).join("\n\n") + "\n\n" : "";
  return { subject: subject.slice(0, 160),
    html: '<div style="font:14px/1.5 Arial,sans-serif;color:#1f2933;max-width:600px">' + part("Dates coming up", due) + part("What changed", rest) + '<p style="font-size:12px;color:#52606d;border-top:1px solid #d5dbe1;padding-top:10px">You asked GeoIndex for these alerts. <a href="' + esc(site) + '/alerts">Change what you follow</a> or <a href="' + esc(stopUrl) + '">stop these emails</a>.</p></div>',
    text: plain("DATES COMING UP", due) + plain("WHAT CHANGED", rest) + "Change what you follow: " + site + "/alerts\nStop these emails: " + stopUrl + "\n" };
}
