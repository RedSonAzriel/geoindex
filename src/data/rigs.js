// Offshore rigs on hire in Africa, from the rig owners' own fleet reports where possible. from/to: month on hire, null where not given.
// Rig news goes stale quickly: every entry carries the date of its report, and the page says so once a report is over STALE days old.
export const RIGS_CHECKED = "2027-01-01";
export const STALE = 120;
const V = ["Valaris fleet report, 2 November 2026", "https://s23.q4cdn.com/956522167/files/content_files/11022026-Fleet-Status-Report_FINAL.pdf"], B = ["Borr Drilling fleet report, November 2026", "https://mb.cision.com/Public/16983/4426619/9258ccc0a4e29d3a.pdf"], N = ["Noble third quarter results, 26 October 2026", "https://noble.gcs-web.com/news-releases/news-release-details/noble-corporation-plc-announces-third-quarter-2026-results"];
export const RIGS = [
  { name: "Valaris DS-7", owner: "Valaris", kind: "Drillship", customer: "Azule Energy", country: "Angola", from: "2026-10", to: "2027-07", asOf: "2026-11-02", source: V },
  { name: "Valaris DS-9", owner: "Valaris", kind: "Drillship", customer: "ExxonMobil", country: "Angola", from: "2026-07", to: "2028-07", asOf: "2026-11-02", note: "Two six-month options.", source: V },
  { name: "Valaris DS-10", owner: "Valaris", kind: "Drillship", customer: "Shell", country: "Nigeria", from: "2026-06", to: "2028-07", asOf: "2026-11-02", note: "Two one-year options. About 45 days off hire for upgrades in early 2027.", source: V },
  { name: "Valaris DS-12", owner: "Valaris", kind: "Drillship", customer: "BP", country: "Egypt", from: "2026-04", to: "2028-02", asOf: "2026-11-02", note: "Includes a 60-day extension. Two option wells remain.", source: V },
  { name: "Valaris DS-15", owner: "Valaris", kind: "Drillship", customer: "CNR", country: "Côte d'Ivoire", from: "2026-09", to: "2027-05", asOf: "2026-11-02", note: "Options of 80 to 100 days.", source: V },
  { name: "Valaris 144", owner: "Valaris", kind: "Jackup", customer: "Azule Energy", country: "Angola", from: "2025-09", to: "2027-10", asOf: "2026-11-02", note: "Three-well option.", source: V },
  { name: "West Gemini", owner: "Seadrill", kind: "Drillship", customer: "Sonangol", country: "Angola", from: "2026-02", to: "2027-01", asOf: "2026-11-04", note: "Seadrill is looking for its next job in Angola, elsewhere in West Africa, and Asia.", source: ["Seadrill third quarter call, 4 November 2026", "https://www.fool.com/earnings/call-transcripts/2026/11/04/seadrill-sdrl-q3-2026-earnings-call-transcript/"] },
  { name: "Sonangol Libongos", owner: "Seadrill", kind: "Drillship", customer: null, country: "Angola", from: "2020-12", to: "2030", asOf: "2026-11-03", note: "Owned by Sonangol and run with Seadrill. The customer is not named.", source: ["Seadrill third quarter results", "https://www.sec.gov/Archives/edgar/data/1737706/000173770626000029/seadrillpressreleaseq32026.htm"] },
  { name: "Sonangol Quenguela", owner: "Seadrill", kind: "Drillship", customer: "TotalEnergies", country: "Angola", from: null, to: "2028-07", asOf: "2026-11-03", note: "Owned by Sonangol and run with Seadrill. The customer is from a May 2026 report.", source: ["Seadrill fleet page", "https://www.seadrill.com/fleet/"] },
  { name: "Noble BlackRhino", owner: "Noble", kind: "Drillship", customer: "TotalEnergies", country: "Nigeria", from: "2026-10", to: "2027-04", asOf: "2026-10-26", note: "Four wells, about 150 days, starting in the last quarter of 2026. Six option wells.", source: ["Offshore Energy", "https://www.offshore-energy.biz/2026/10/30/noble-rigs-dollar560-million-drilling-gigs-push-fleet-backlog-to-dollar67-billion"] },
  { name: "Noble Faye Kozack", owner: "Noble", kind: "Drillship", customer: "Tullow Oil", country: "Ghana", from: "2027-06", to: "2028-02", asOf: "2026-10-26", note: "Five wells, about 250 days from mid-2027. Five option wells.", source: N },
  { name: "Borr Grid", owner: "Borr Drilling", kind: "Jackup", customer: "Halliburton", country: "Angola", from: "2026-03", to: "2026-12", asOf: "2026-11-20", note: "Drilling for the Sonangol-led Block 3/05 group.", source: B },
  { name: "Borr Vali", owner: "Borr Drilling", kind: "Jackup", customer: "Mellitah Oil & Gas", country: "Libya", from: "2026-10", to: "2027-09", asOf: "2026-11-20", source: B },
  { name: "Borr Natt", owner: "Borr Drilling", kind: "Jackup", customer: "Shell", country: "Nigeria", from: null, to: "2027-08", asOf: "2026-11-20", note: "An option was taken up for May to August 2027. The report extract we read does not show the start of the current job.", source: B },
  { name: "Borr Hild", owner: "Borr Drilling", kind: "Jackup", customer: null, country: "Nigeria", from: "2027-03", to: "2028-03", asOf: "2026-11-19", note: "365 days from early 2027 for an unnamed customer. Dates are approximate.", source: ["Splash247", "https://splash247.com/borr-drilling-adds-269m-in-jackup-contracts-across-nine-rigs/"] },
  { name: "ADES Main Pass IV", owner: "ADES", kind: "Jackup", customer: "Belbop Nigeria", country: "Nigeria", from: null, to: null, asOf: "2026-11-26", note: "A 365-day contract was awarded in July 2026. The start date was not given.", source: ["Westwood Global Energy", "https://www.westwoodenergy.com/news/infographics/offshore-energy-data-dashboard"] },
  { name: "Stena Forth", owner: "Stena Drilling", kind: "Drillship", customer: "Chevron", country: "Namibia", from: null, to: null, asOf: "2026-10-28", note: "Planned to move from Egypt for one well. We have not confirmed that it arrived.", source: ["Drilling Contractor", "https://drillingcontractor.org/floater-outlook-optimistic-while-jackup-market-faces-more-unknowns-80567"] }
];
const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const month = (s) => (s ? (s.length === 4 ? s : M[+s.slice(5) - 1] + " " + s.slice(0, 4)) : null);
export const span = (r) => (r.from || r.to ? (month(r.from) || "start not given") + " to " + (month(r.to) || "end not given") : "dates not given");
// working, due (not started), free (ends within `soon` months), ended, or unknown.
export function rigState(r, now = new Date(), soon = 6) {
  const at = now.getUTCFullYear() * 12 + now.getUTCMonth(), n = (s, end) => (s.length === 4 ? +s * 12 + (end ? 11 : 0) : +s.slice(0, 4) * 12 + +s.slice(5) - 1);
  if (!r.from && !r.to) return "unknown"; if (r.to && n(r.to, true) < at) return "ended"; if (r.from && n(r.from) > at) return "due"; if (r.to && n(r.to, true) - at <= soon) return "free"; return "working";
}
export const stale = (r, now = new Date()) => (now - new Date(r.asOf)) / 864e5 > STALE;
