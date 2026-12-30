// Upcoming work for service companies and suppliers, by project. Checked 30 December 2026.
// wells: planned in this phase; done: drilled so far (asOf). null means nothing was published.
// start: when this work starts or goes on from, "YYYY", "YYYY-Hn", "YYYY-Qn" or "now". null = no date published.
// won: contracts reported as awarded [who, what]. open: work with no award found. An award we missed is possible, so the page says so.
// services: which kinds of company this matters to, from SERVICES.
import { LOKICHAR } from "./lokicharPlan.js";

import { CHECKED } from "./fresh.js";
export const LEADS_CHECKED = CHECKED.leads.date;
export const SERVICES = {
  drilling: "Rigs and drilling", wells: "Well services", subsea: "Subsea and pipelines", marine: "Vessels, ports and logistics", build: "Plant and construction", survey: "Seismic surveys"
};
export const STAGE = { firm: { label: "Going ahead", color: "#34d399" }, likely: { label: "Planned", color: "#60a5fa" }, waiting: { label: "Waiting on approval", color: "#fbbf24" } };

const sum = (from, to) => LOKICHAR.fields.reduce((t, f) => t + f.wells.reduce((s, [y, n]) => s + (y >= from && y <= to ? n : 0), 0), 0);
// The plan's busiest year and the rigs it takes at the plan's own days per well.
const lokicharYears = {};
LOKICHAR.fields.forEach((f) => f.wells.forEach(([y, n]) => { lokicharYears[y] = (lokicharYears[y] || 0) + n; }));
export const LOKICHAR_PEAK = Object.entries(lokicharYears).map(([y, n]) => ({ year: +y, wells: n, rigs: Math.ceil(n * LOKICHAR.daysPerWell / 365) })).sort((a, b) => b.wells - a.wells)[0];

export const LEADS = [
  { id: "lokichar_1", name: "South Lokichar, phase 1", country: "Kenya", basin: "lokichar", operator: "Gulf Energy", place: "onshore", stage: "firm", start: "now", wells: sum(2026, 2030), done: null,
    services: ["drilling", "wells", "marine", "build"],
    won: [["Great Wall Drilling (GWDC)", "GW70 land rig, long lease"], ["Baker Hughes", "integrated well services"], ["SLB", "early production facility"]],
    open: "Civil works, camps, trucking of crude to Mombasa, and supplies were not found as awarded.",
    note: "Wells are from the 2025 field plan, which allows 14 days a well. Drilling was due to start in November 2026.",
    sources: [["The Standard, Sept 2026", "https://www.standardmedia.co.ke/article/2001558703/oil-rig-arrives-in-mombasa-ahead-of-kenya-s-first-commercial-drilling"], ["allAfrica, 25 Sept 2026", "https://allafrica.com/stories/202609250341.html"], ["Field development plan, rev. 6.2", LOKICHAR.source]] },
  { id: "lokichar_2", name: "South Lokichar, phase 2", country: "Kenya", basin: "lokichar", operator: "Gulf Energy", place: "onshore", stage: "likely", start: "2031", wells: sum(2031, 2051), done: 0,
    services: ["drilling", "wells", "build"], won: [],
    open: "Nothing found as awarded. The plan needs a main plant for 50,000 barrels a day and about " + LOKICHAR_PEAK.rigs + " rigs in its busiest year, " + LOKICHAR_PEAK.year + ", for " + LOKICHAR_PEAK.wells + " wells.",
    note: "Half of the wells are water injectors. The plan's peak need for make-up water is " + LOKICHAR.waterMakeUp.toLocaleString("en-US") + " barrels a day.",
    sources: [["Field development plan, rev. 6.2", LOKICHAR.source]] },
  { id: "tilenga", name: "Tilenga", country: "Uganda", basin: "albertine_ug", operator: "TotalEnergies", place: "onshore", stage: "firm", start: "now", wells: 420, done: 234, asOf: "June 2026",
    services: ["drilling", "wells", "build"], won: [["Sinopec", "land rigs; three are running"], ["SLB", "directional drilling, completions and artificial lift"]],
    open: "Contracts for the wells still to drill after first oil were not found.",
    note: "The project was 74% complete at the end of June 2026. Drilling goes on for years after first oil.",
    sources: [["Uganda Investment Authority portal, June 2026", "https://ugandainvest.go.ug/uganda-oil-update-progress-towards-first-oil"], ["JPT: rigs", "https://jpt.spe.org/uganda-drilling-operations-progress-for-tilenga-kingfisher-projects"], ["JPT: SLB contract", "https://jpt.spe.org/totalenergies-spuds-first-of-hundreds-of-wells-in-uganda-megaproject"]] },
  { id: "kingfisher", name: "Kingfisher", country: "Uganda", basin: "albertine_ug", operator: "CNOOC", place: "onshore", stage: "firm", start: "now", wells: 31, done: 21, asOf: "April 2026",
    services: ["drilling", "wells"], won: [], open: "One rig is running. The rig owner was not named in the sources we read.", note: "A well takes 20 to 30 days. The regulator has said the remaining wells will be drilled after production starts.",
    sources: [["allAfrica, 22 April 2026", "https://allafrica.com/stories/202604220055.html"], ["Business Focus: rig and days per well", "https://businessfocus.co.ug/?p=80166"], ["Petroleum Authority of Uganda: later wells", "https://ugandainvest.go.ug/?p=4837"]] },
  { id: "moz_lng", name: "Mozambique LNG, Golfinho-Atum wells", country: "Mozambique", basin: "rovuma_off", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 18, done: 0,
    services: ["drilling", "marine", "subsea", "build"], won: [["CCS JV", "onshore LNG plant"]],
    open: "In 2026 the project asked for interest in a drilling rig, port services, a multipurpose supply vessel and field operations. No winners were found.",
    note: "15 new wells and 3 re-entries in 750 to 1,200 m of water. Contracts with Mozambican companies are expected to pass $4 billion. Suppliers must register with the project first.",
    sources: [["Project notice: rig", "https://www.mozambiquelng.co.mz/wp-content/uploads/2026/01/EOI-–-Provision-of-Rig-Services.pdf"], ["Project notice: supply vessel", "https://www.mozambiquelng.co.mz/wp-content/uploads/2026/04/Manifestacao-de-Interesse-Expression-of-Interest-Multipurpose-Supply-Vessel-MPSV.pdf"], ["Upstream: port services and well count", "https://www.upstreamonline.com/lng/totalenergies-in-market-for-key-mozambique-lng-services/2-1-1956190"], ["Supplier registration", "https://www.mozambiquelng.co.mz/local-content/procurement-of-goods-and-services/"]] },
  { id: "rovuma_lng", name: "Rovuma LNG, phase 1", country: "Mozambique", basin: "rovuma_off", operator: "ExxonMobil and Eni", place: "deepwater", stage: "waiting", start: null, wells: 18, done: 0,
    services: ["drilling", "marine", "subsea", "build"],
    won: [["OneSubsea, with Aker Solutions Mozambique", "subsea production systems"], ["Saipem and Jan De Nul", "subsea pipelines and manifolds, letter of intent"], ["CFM Logistics", "logistics base at Pemba"], ["Alistair Group Mozambique", "logistics for the drilling campaign"]],
    open: "No rig award was found.", note: "About $1.1 billion of work was awarded before the final decision, which had not been announced when we checked.",
    sources: [["ExxonMobil Mozambique: subsea contracts", "https://corporate.exxonmobil.com/locations/mozambique/mozambique-newsroom/exxonmobil-mozambique-and-area-4-coventurers-award-over-1-b-usd-in-contracts-for-rovuma-lng"], ["ExxonMobil Mozambique: upstream contractor", "https://corporate.exxonmobil.com/locations/mozambique/mozambique-newsroom/exxonmobil-mozambique-ltd-and-area-4-coventures-select-rovuma-lng-epc-contractor-service-providers"], ["Club of Mozambique: logistics", "https://clubofmozambique.com/news/mozambique-exxonmobil-chooses-two-local-companies-for-mega-lng-project/"]] },
  { id: "bonga_north", name: "Bonga North", country: "Nigeria", basin: "niger_delta", operator: "Shell", place: "deepwater", stage: "firm", start: "now", wells: 16, done: null,
    services: ["drilling", "wells", "subsea"], won: [["TechnipFMC", "subsea production systems, $250 to $500 million"]],
    open: "The rig contractor was not confirmed in the sources we read.", note: "Eight producers and eight water injectors. Shell expected drilling to run four to five years from 2025.",
    sources: [["Riviera: wells and timing", "https://www.rivieramm.com/news-content-hub/shell-starts-new-deepwater-oil-development-offshore-nigeria-83338"], ["Splash247: TechnipFMC", "https://splash247.com/?p=217168"]] },
  { id: "total_ng", name: "TotalEnergies deepwater campaign", country: "Nigeria", basin: "niger_delta", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 4, done: null,
    services: ["wells", "marine"], won: [["Noble", "BlackRhino drillship, about 150 days"]], open: "Six more wells are options. Well services were not found as awarded.",
    note: "Work was due to start in the last quarter of 2026.", sources: [["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55414871/noble-nets-drilling-contracts-offshore-uruguay-peru-with-apache-occidental"]] },
  { id: "esso_ng", name: "ExxonMobil deepwater drilling", country: "Nigeria", basin: "niger_delta", operator: "ExxonMobil", place: "deepwater", stage: "firm", start: "now", wells: null, done: null,
    services: ["wells", "marine"], won: [["Noble", "Gerry de Souza drillship, two years plus up to three"]], open: "The number of wells is not published. Well services were not found as awarded.",
    note: "Awarded in January 2026.", sources: [["Oil & Gas Journal", "https://ogj.com/drilling-production/news/55353412/exxonmobil-lets-rig-contracts-for-nigeria-guyana-work"]] },
  { id: "waep_ng", name: "West African E&P shallow-water drilling", country: "Nigeria", basin: "niger_delta", operator: "WAEP (Dangote Group)", place: "shallow", stage: "firm", start: "now", wells: null, done: null,
    services: ["wells", "marine"], won: [["ADES", "three jackup rigs for three years, $729 million with options"]], open: "The number of wells is not published. Well services were not found as awarded.",
    note: "Due to start in the second half of 2026, with a two-year option.", sources: [["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55371787/ades-gains-contracts-for-four-jackup-drilling-rigs-offshore-nigeria"]] },
  { id: "tullow_gh", name: "Tullow campaign off Ghana", country: "Ghana", basin: "gulf_guinea", operator: "Tullow Oil", place: "deepwater", stage: "firm", start: "2027-H1", wells: 5, done: 0,
    services: ["wells", "marine"], won: [["Noble", "Faye Kozack drillship, 250 days"]], open: "Five more wells are options. Well services were not found as awarded.",
    note: "Due to start in mid-2027.", sources: [["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55414871/noble-nets-drilling-contracts-offshore-uruguay-peru-with-apache-occidental"]] },
  { id: "eg_2026", name: "Deepwater campaign, operator not named", country: "Equatorial Guinea", basin: "douala", operator: "Not disclosed", place: "deepwater", stage: "firm", start: null, wells: null, done: null,
    services: ["wells", "marine"], won: [["Transocean", "Deepwater Conqueror drillship, $80 million"]], open: "Operator, wells and services are not public.",
    note: "Starts when the rig finishes its present work in the US Gulf.", sources: [["Upstream, 15 Sept 2026", "https://www.upstreamonline.com/rigs-and-vessels/transocean-secures-80-million-ultra-deepwater-rig-contract/2-1-2043813"]] },
  { id: "kaminho", name: "Kaminho (Cameia and Golfinho)", country: "Angola", basin: "kwanza", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 13, done: null,
    services: ["drilling", "wells", "subsea"], won: [["SLB OneSubsea", "subsea production system for 13 wells"]], open: "Rig and well services were not found in the sources we read.",
    note: "In 1,700 m of water. First oil is expected in 2028.", sources: [["SLB", "https://www.slb.com/newsroom/press-release/2024/slb-onesubsea-awarded-contract-for-totalenergies%E2%80%99-kaminho-deepwater-project"], ["Oil & Gas Journal: water depth", "https://www.ogj.com/exploration-development/article/55093500/totalenergies-lets-subsea-production-contract-for-deepwater-project-offshore-angola"]] },
  { id: "lwi_ao", name: "Light well intervention, first call-off", country: "Angola", basin: "lower_congo", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "2027-H2", wells: null, done: null,
    services: ["wells"], won: [["Noble", "drillship for at least 150 days a year for three years"]], open: "Intervention equipment and services were not found as awarded.",
    note: "First work is expected off Angola in the third or fourth quarter of 2027.", sources: [["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55414871/noble-nets-drilling-contracts-offshore-uruguay-peru-with-apache-occidental"]] },
  { id: "venus", name: "Venus, phase 1", country: "Namibia", basin: "orange_na", operator: "TotalEnergies", place: "deepwater", stage: "waiting", start: null, wells: 40, done: 0,
    services: ["drilling", "wells", "subsea", "marine", "build"], won: [], open: "Bids are in for the production vessel and subsea equipment. SBM Offshore has lined up shipyards for the vessel. No award was found.",
    note: "About 40 wells in roughly 3,000 m of water. In December 2026 the companies and the government had still not agreed tax terms.",
    sources: [["Upstream: bids and wells", "https://www.upstreamonline.com/field-development/pouyanne-contractor-bids-for-venus-project-in-namibia-are-very-attractive/2-1-1871374"], ["Upstream: SBM", "https://www.upstreamonline.com/exclusive/sbm-lines-up-yards-for-totalenergies-venus-fpso-as-july-fid-nears/2-1-1999996"], ["Offshore Magazine: tax terms", "https://www.offshore-mag.com/field-development/news/55398042/totalenergies-awaits-fiscal-accord-before-venus-fid-offshore-namibia"]] },
  { id: "mopane", name: "Mopane appraisal", country: "Namibia", basin: "orange_na", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 3, done: null,
    services: ["wells", "marine"], won: [["Tungsten Explorer drillship", "drilling the first well"]], open: "Two more wells are due in the first half of 2027. Well services were not found as awarded.",
    note: "A decision to build is aimed at 2028.", sources: [["Offshore Magazine, 16 Dec 2026", "https://www.offshore-mag.com/regional-reports/africa/news/55425736/totalenergies-advances-mopane-drilling-as-exploration-expands-offshore-namibia"]] },
  { id: "eni_ly", name: "Eni exploration wells", country: "Libya", basin: "sirte", operator: "Eni", place: "mixed", stage: "likely", start: "2027", wells: 3, done: 0,
    services: ["drilling", "wells", "survey"], won: [], open: "No awards were found.", note: "One well onshore in the Sirte Basin, one offshore Sirte and one in the Ghadames Basin, plus one re-entry and 1,150 km² of 3D seismic.",
    sources: [["Tunisie Numerique, 16 Dec 2026", "https://www.tunisienumerique.com/petrole-libyen-eni-prevoit-trois-nouveaux-forages/"]] },
  { id: "waha_ly", name: "Waha exploration wells", country: "Libya", basin: "sirte", operator: "Waha Oil Company", place: "onshore", stage: "likely", start: "2027", wells: 3, done: 0,
    services: ["drilling", "wells", "survey"], won: [["NAGECO", "3D seismic surveys"]], open: "No drilling awards were found. No budget has been published.", note: "Proposed to the state oil company in November 2026. Seismic covers concessions NC 12 and NC 13.",
    sources: [["Rio Times, 14 Nov 2026", "https://www.riotimesonline.com/libya-waha-oil-three-exploratory-wells-2027/"], ["Energy News: seismic", "https://energynews.pro/en/waha-oil-company-proposes-2027-exploration-program-across-two-libyan-concessions"]] }
];

// Sorts and filters by when the work starts. "now" first, unknown last.
export function startRank(s) {
  if (s === "now") return 0;
  if (!s) return 9999;
  const [y, p] = s.split("-");
  return +y + (p === "H2" ? 0.5 : p && p[0] === "Q" ? (+p[1] - 1) / 4 : 0);
}
export function startText(s) {
  if (s === "now") return "Under way";
  if (!s) return "No date published";
  const [y, p] = s.split("-");
  return p === "H1" ? "First half of " + y : p === "H2" ? "Second half of " + y : p ? p + " " + y : y;
}
export const wellsLeft = (l) => l.wells === null || l.done === null ? null : l.wells - l.done;
export function wellsText(l) {
  if (l.wells === null) return "Not published";
  if (l.done === null) return l.wells + " planned";
  return l.done === 0 ? l.wells + " to drill" : wellsLeft(l) + " of " + l.wells + " left (" + l.asOf + ")";
}
export function findLeads({ country, service, stage } = {}) {
  return LEADS.filter((l) => (!country || country === "All" || l.country === country) && (!service || service === "All" || l.services.includes(service)) && (!stage || stage === "All" || l.stage === stage))
    .sort((a, b) => startRank(a.start) - startRank(b.start) || a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
}
