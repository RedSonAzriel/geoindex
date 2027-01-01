// Upcoming work for service companies and suppliers, by project. Checked 30 and 31 December 2026.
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
    note: "Wells are from the 2025 field plan, which allows 14 days a well. Drilling began on 20 November 2026.",
    sources: [["Nairobi Law Monthly: drilling begins", "https://nairobilawmonthly.com/gulf-energy-begins-oil-drilling-in-kenya/"], ["The Standard, Sept 2026", "https://www.standardmedia.co.ke/article/2001558703/oil-rig-arrives-in-mombasa-ahead-of-kenya-s-first-commercial-drilling"], ["allAfrica, 25 Sept 2026", "https://allafrica.com/stories/202609250341.html"], ["Field development plan, rev. 6.2", LOKICHAR.source]] },
  { id: "lokichar_2", name: "South Lokichar, phase 2", country: "Kenya", basin: "lokichar", operator: "Gulf Energy", place: "onshore", stage: "likely", start: "2031", wells: sum(2031, 2051), done: 0,
    services: ["drilling", "wells", "build"], won: [],
    open: "Nothing found as awarded. The plan needs a main plant for 50,000 barrels a day and about " + LOKICHAR_PEAK.rigs + " rigs in its busiest year, " + LOKICHAR_PEAK.year + ", for " + LOKICHAR_PEAK.wells + " wells.",
    note: "Half of the wells are water injectors. The plan's peak need for make-up water is " + LOKICHAR.waterMakeUp.toLocaleString("en-US") + " barrels a day.",
    sources: [["Field development plan, rev. 6.2", LOKICHAR.source]] },
  { id: "tilenga", name: "Tilenga", country: "Uganda", basin: "albertine_ug", operator: "TotalEnergies", place: "onshore", stage: "firm", start: "now", wells: 420, done: 306, asOf: "December 2026",
    services: ["drilling", "wells", "build"], won: [["Sinopec", "land rigs; three are running"], ["SLB", "directional drilling, completions and artificial lift"]],
    open: "Contracts for the wells still to drill after first oil were not found.",
    note: "The project was 91.6% complete on 28 December 2026, with first oil aimed at 30 April 2027. Drilling goes on for years after first oil.",
    sources: [["UG Bulletin, 31 Dec 2026", "https://www.ugbulletin.co.ug/minister-musenero-assures-ugandans-first-oil-will-flow-on-january-22/"], ["JPT: rigs", "https://jpt.spe.org/uganda-drilling-operations-progress-for-tilenga-kingfisher-projects"], ["JPT: SLB contract", "https://jpt.spe.org/totalenergies-spuds-first-of-hundreds-of-wells-in-uganda-megaproject"]] },
  { id: "kingfisher", name: "Kingfisher", country: "Uganda", basin: "albertine_ug", operator: "CNOOC", place: "onshore", stage: "firm", start: "now", wells: 31, done: 22, asOf: "December 2026",
    services: ["drilling", "wells"], won: [], open: "One rig was running in May 2026. The rig owner was not named in the sources we read.", note: "A well takes 20 to 30 days. First oil is planned for 22 January 2027.",
    sources: [["UG Bulletin, 31 Dec 2026", "https://www.ugbulletin.co.ug/minister-musenero-assures-ugandans-first-oil-will-flow-on-january-22/"], ["Pan African Visions, May 2026: rig", "https://panafricanvisions.com/2026/05/ugandas-oil-industry-faces-historic-turning-point/"], ["allAfrica, 22 April 2026", "https://allafrica.com/stories/202604220055.html"], ["Business Focus: rig and days per well", "https://businessfocus.co.ug/?p=80166"]] },
  { id: "moz_lng", name: "Mozambique LNG, Golfinho-Atum wells", country: "Mozambique", basin: "rovuma_off", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 18, done: 0,
    services: ["drilling", "marine", "subsea", "build"], won: [["CCS JV", "onshore LNG plant"]],
    open: "The project asked for interest in a drilling rig (closed January 2026), port services, a multipurpose supply vessel and field operations. No winners were found.",
    note: "15 new wells, and 3 wells from 2015 to re-enter and complete, in 750 to 1,200 m of water. Contracts with Mozambican companies are expected to pass $4 billion. Suppliers must register with the project first.",
    sources: [["Project notice: rig", "https://www.mozambiquelng.co.mz/app/uploads/2026/10/EOI-%E2%80%93-Provision-of-Rig-Services.pdf"], ["Project notice: supply vessel", "https://www.mozambiquelng.co.mz/app/uploads/2026/10/Manifestacao-de-Interesse-Expression-of-Interest-Multipurpose-Supply-Vessel-MPSV.pdf"], ["Upstream: port services and well count", "https://www.upstreamonline.com/lng/totalenergies-in-market-for-key-mozambique-lng-services/2-1-1956190"], ["Supplier registration", "https://www.mozambiquelng.co.mz/opportunities/suppliers/"]] },
  { id: "coral_north", name: "Coral North wells", country: "Mozambique", basin: "rovuma_off", operator: "Eni", place: "deepwater", stage: "firm", start: "now", wells: null, done: null,
    services: ["wells", "marine"], won: [["ENH-Saipem Drilling", "Saipem 12000 drillship, about 10 months"]], open: "Well services and support vessels were not found as awarded.", note: "Drilling and completion began in November 2026 for the second floating LNG plant, due to start in 2028.",
    sources: [["World Oil, 4 Nov 2026", "https://www.worldoil.com/news/2026/11/4/eni-begins-drilling-for-coral-north-flng-offshore-mozambique-targets-2028-startup/"]] },
  { id: "rovuma_lng", name: "Rovuma LNG, phase 1", country: "Mozambique", basin: "rovuma_off", operator: "ExxonMobil", place: "deepwater", stage: "waiting", start: null, wells: 18, done: 0,
    services: ["drilling", "marine", "subsea", "build"],
    won: [["OneSubsea, with Aker Solutions Mozambique", "subsea production systems"], ["Saipem and Jan De Nul", "subsea pipelines and manifolds, letter of intent"], ["CFML Logistic", "logistics base at Pemba"], ["Alistair Group Mozambique", "logistics for the drilling campaign"]],
    open: "No rig award was found.", note: "About $1.1 billion of work was awarded before the final decision, which ExxonMobil aimed to make by the end of 2026. We found no announcement by 31 December. Eni gave up its share in October 2026.",
    sources: [["Club of Mozambique: ExxonMobil and Eni swap", "https://clubofmozambique.com/news/exxonmobil-doubles-stake-in-mozambiques-rovuma-lng-project-to-50-through-eni-asset-swap/"], ["ExxonMobil Mozambique: subsea contracts", "https://corporate.exxonmobil.com/locations/mozambique/mozambique-newsroom/exxonmobil-mozambique-and-area-4-coventurers-award-over-1-b-usd-in-contracts-for-rovuma-lng"], ["ExxonMobil Mozambique: upstream contractor", "https://corporate.exxonmobil.com/locations/mozambique/mozambique-newsroom/exxonmobil-mozambique-ltd-and-area-4-coventures-select-rovuma-lng-epc-contractor-service-providers"], ["Club of Mozambique: logistics", "https://clubofmozambique.com/news/mozambique-exxonmobil-chooses-two-local-companies-for-mega-lng-project/"]] },
  { id: "bonga_north", name: "Bonga North", country: "Nigeria", basin: "niger_delta", operator: "Shell", place: "deepwater", stage: "firm", start: "now", wells: 16, done: null,
    services: ["drilling", "wells", "subsea"], won: [["Saipem, with KOA Oil & Gas and Aveon Offshore", "risers, flowlines and umbilicals, $1 billion"], ["TechnipFMC", "subsea production systems, $250 to $500 million"]],
    open: "The rig contractor was not confirmed in the sources we read.", note: "Eight producers and eight water injectors. Shell expected drilling to run four to five years from 2025.",
    sources: [["Arise News: Saipem", "https://arise.tv/saipem-secures-1-billion-contract-for-shells-bonga-north-deepwater-project-in-nigeria"], ["Riviera: wells and timing", "https://www.rivieramm.com/news-content-hub/shell-starts-new-deepwater-oil-development-offshore-nigeria-83338"], ["Splash247: TechnipFMC", "https://splash247.com/?p=217168"]] },
  { id: "total_ng", name: "TotalEnergies deepwater campaign", country: "Nigeria", basin: "niger_delta", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 4, done: null,
    services: ["wells", "marine"], won: [["Noble", "BlackRhino drillship, about 150 days"]], open: "Six more wells are options. Well services were not found as awarded.",
    note: "Drilling began in November 2026 with an exploration well.", sources: [["Offshore Energy: drilling begins", "https://offshore-energy.biz/2026/11/16/totalenergies-spuds-nigerias-first-deepwater-exploration-well-in-a-decade"], ["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55414871/noble-nets-drilling-contracts-offshore-uruguay-peru-with-apache-occidental"]] },
  { id: "esso_ng", name: "ExxonMobil deepwater drilling", country: "Nigeria", basin: "niger_delta", operator: "ExxonMobil", place: "deepwater", stage: "firm", start: "2026", wells: null, done: null,
    services: ["wells", "marine"], won: [["Noble", "Gerry de Souza drillship, two years plus up to three"]], open: "The number of wells is not published. Well services were not found as awarded.",
    note: "Awarded in January 2026, with work aimed to start in mid-2026. We found no report that it had begun.", sources: [["Oil & Gas Journal", "https://ogj.com/drilling-production/news/55353412/exxonmobil-lets-rig-contracts-for-nigeria-guyana-work"]] },
  { id: "waep_ng", name: "West African E&P shallow-water drilling", country: "Nigeria", basin: "niger_delta", operator: "WAEP (Dangote Group)", place: "shallow", stage: "firm", start: "2026-H2", wells: null, done: null,
    services: ["wells", "marine"], won: [["ADES", "three jackup rigs for three years, $729 million with options"]], open: "The number of wells is not published. Well services were not found as awarded.",
    note: "Due to start in the second half of 2026, with a two-year option. Valiant Offshore is the local partner for crews and supplies.", sources: [["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55371787/ades-gains-contracts-for-four-jackup-drilling-rigs-offshore-nigeria"]] },
  { id: "tullow_gh", name: "Tullow campaign off Ghana", country: "Ghana", basin: "gulf_guinea", operator: "Tullow Oil", place: "deepwater", stage: "firm", start: "2027-H1", wells: 5, done: 0,
    services: ["wells", "marine"], won: [["Noble", "Faye Kozack drillship, 250 days"]], open: "Five more wells are options. Well services were not found as awarded.",
    note: "Due to start in mid-2027.", sources: [["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55414871/noble-nets-drilling-contracts-offshore-uruguay-peru-with-apache-occidental"]] },
  { id: "eg_2026", name: "Chevron two-well campaign", country: "Equatorial Guinea", basin: "douala", operator: "Chevron", place: "deepwater", stage: "firm", start: "2027-Q1", wells: 2, done: null,
    services: ["wells", "marine"], won: [["Transocean", "Deepwater Conqueror drillship, 170 days, $80 million"]], open: "Well services were not found as awarded.",
    note: "Due to start in January 2027, after the rig finishes work in the US Gulf. The source does not name the block.", sources: [["Westwood: operator and wells", "https://www.westwoodenergy.com/news/infographics/offshore-energy-data-dashboard"], ["Upstream, 15 Sept 2026", "https://www.upstreamonline.com/rigs-and-vessels/transocean-secures-80-million-ultra-deepwater-rig-contract/2-1-2043813"]] },
  { id: "kaminho", name: "Kaminho (Cameia and Golfinho)", country: "Angola", basin: "kwanza", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 13, done: null,
    services: ["drilling", "wells", "subsea"], won: [["Saipem", "production vessel, its operation for 12 years, and subsea lines, $3.7 billion in all"], ["SLB OneSubsea", "subsea production system for 13 wells"]], open: "Rig and well services were not found in the sources we read.",
    note: "In 1,700 m of water. First oil is expected in 2028.", sources: [["Offshore Technology: Saipem", "https://www.offshore-technology.com/news/saipem-totalenergies-angola-contracts/"], ["SLB", "https://www.slb.com/newsroom/press-release/2024/slb-onesubsea-awarded-contract-for-totalenergies%E2%80%99-kaminho-deepwater-project"], ["Oil & Gas Journal: water depth", "https://www.ogj.com/exploration-development/article/55093500/totalenergies-lets-subsea-production-contract-for-deepwater-project-offshore-angola"]] },
  { id: "lwi_ao", name: "Light well intervention, first call-off", country: "Angola", basin: "lower_congo", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "2027-H2", wells: null, done: null,
    services: ["marine"], won: [["Halliburton", "well intervention services"], ["Noble", "Globetrotter I drillship for at least 150 days a year for three years"]], open: "Support vessels and supply base were not found as awarded.",
    note: "First work is expected off Angola in the third or fourth quarter of 2027.", sources: [["Ocean Energy Resources: Noble and Halliburton", "https://ocean-energyresources.com/2026/11/05/noble-globetrotter-i-to-support-subsea-well-intervention-operations/"], ["Offshore Magazine", "https://www.offshore-mag.com/rigs/news/55414871/noble-nets-drilling-contracts-offshore-uruguay-peru-with-apache-occidental"]] },
  { id: "baleine_3", name: "Baleine, phase 3", country: "Côte d'Ivoire", basin: "gulf_guinea", operator: "Eni", place: "deepwater", stage: "firm", start: "2027-H1", wells: 13, done: 0,
    services: ["wells", "subsea", "marine"], won: [["Saipem", "Santorini drillship from early 2027, about $260 million"], ["Saipem", "pipelines and subsea installation, about three years"], ["OneSubsea", "subsea production systems for 13 wells"], ["TechnipFMC", "flexible flowlines and risers"], ["Altera Infrastructure", "production vessel"], ["Baker Hughes", "integrated well construction"]],
    open: "Supply base, support vessels and local fabrication were not found as awarded.", note: "Approved in May 2026. Water is up to 1,300 m deep. Output is due to rise from 60,000 to 150,000 barrels a day.",
    sources: [["Offshore Energy: awards and wells", "https://www.offshore-energy.biz/eni-strengthens-team-for-cote-divoire-project-with-saipem-now-on-board/"], ["Africa Sustainability Matters: drillship", "https://africasustainabilitymatters.com/eni-awards-260-million-baleine-drilling-contract-as-cote-divoire-accelerates-offshore-energy-expansion/"], ["Ecofin Agency: drilling", "https://www.ecofinagency.com/news-industry/2307-57672-eni-speeds-up-development-of-cote-d-ivoire-s-baleine-oil-field-with-260-million-drilling-deal"], ["Baker Hughes filing", "https://www.sec.gov/Archives/edgar/data/0001701605/000170160526000033/earningsreleaseex991093020.htm"]] },
  { id: "baobab_ci", name: "Baobab, phase 5", country: "Côte d'Ivoire", basin: "gulf_guinea", operator: "VAALCO Energy and partners", place: "deepwater", stage: "firm", start: "now", wells: null, done: null,
    services: ["wells", "marine"], won: [], open: "Drilling started in September 2026. The rig and service companies were not named in the source we read.", note: "The first well was due by the end of 2026, with more coming on line in the first half of 2027.",
    sources: [["VAALCO, 5 Nov 2026", "https://www.vaalco.com/investors/news-events/press-releases/detail/456/vaalco-energy-inc-announces-third-quarter-2026-results"]] },
  { id: "greater_paj", name: "Greater PAJ", country: "Angola", basin: "lower_congo", operator: "Azule Energy", place: "deepwater", stage: "firm", start: null, wells: 17, done: 0,
    services: ["drilling", "wells", "marine"], won: [["CIMC Raffles", "production vessel"], ["Baker Hughes", "subsea production systems"], ["OneSubsea", "umbilicals"], ["TechnipFMC", "flexible risers and flowlines"], ["Vallourec", "rigid pipe"], ["Saipem", "transport and installation, about $1 billion"]],
    open: "The rig, well services and supply base were not found as awarded.", note: "Approved in June 2026 at $5.1 billion. Ten producers and seven water injectors, in up to 2,000 m of water. First oil is expected in the first half of 2029; no date for drilling was found.",
    sources: [["Azule Energy: approval and six contracts", "https://www.azule-energy.com/news-articles/anpg-azule-energy-fid-greater-paj-project"], ["Offshore Technology: Saipem's work", "https://www.offshore-technology.com/news/azule-sanction-greater-paj-angola"]] },
  { id: "block15_ao", name: "Block 15: Kizomba A and B, and Likembe", country: "Angola", basin: "lower_congo", operator: "ExxonMobil", place: "deepwater", stage: "firm", start: "now", wells: null, done: null,
    services: ["wells", "subsea", "marine"], won: [["Valaris", "DS-9 drillship, two years from July 2026"]], open: "The number of wells is not published. Subsea work and well services were not found as awarded.",
    note: "A $4 billion redevelopment was approved in November 2026.", sources: [["The Energy Year: approval", "https://theenergyyear.com/news/exxonmobil-and-partners-take-4-billion-fid-on-angolas-block-15-and-announce-discovery/"], ["Valaris filing: drillship", "https://www.sec.gov/Archives/edgar/data/0000314808/000031480826000018/fsrex99_1february2026.htm"]] },
  { id: "azule_ao", name: "Azule Energy five-well campaign", country: "Angola", basin: "lower_congo", operator: "Azule Energy", place: "deepwater", stage: "firm", start: "2026-Q4", wells: 5, done: null,
    services: ["wells", "marine"], won: [["Valaris", "DS-7 drillship, 325 days, about $125 million"]], open: "Five more wells are options. Well services were not found as awarded.", note: "Due to start in October 2026. We found no report that it had begun, and the source does not say which project the wells are for.",
    sources: [["Valaris filing", "https://www.sec.gov/Archives/edgar/data/0000314808/000031480826000018/fsrex99_1february2026.htm"]] },
  { id: "total_ao", name: "TotalEnergies seven-well campaign", country: "Angola", basin: "lower_congo", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "2027-Q1", wells: 7, done: null,
    services: ["wells", "marine"], won: [["Seadrill", "Sonangol Quenguela drillship, 480 days from February 2027"]], open: "Well services were not found as awarded.", note: "The source does not name the block, so some of these wells may belong to Kaminho.",
    sources: [["Westwood", "https://www.westwoodenergy.com/news/infographics/offshore-energy-data-dashboard"]] },
  { id: "hi_ng", name: "HI gas field", country: "Nigeria", basin: "niger_delta", operator: "Shell and Sunlink Energies", place: "shallow", stage: "firm", start: null, wells: 4, done: 0,
    services: ["drilling", "marine", "build"], won: [["Halliburton", "integrated drilling services"], ["COOEC", "platform"]], open: "The jackup rig, the pipeline to Bonny and the gas plant there were not found as awarded.",
    note: "A platform with four wells for Nigeria LNG, costing about $2 billion. Gas is expected by 2028; no date for drilling was found.",
    sources: [["Offshore Technology: plan and platform", "https://www.offshore-technology.com/projects/hi-gas-field-nigeria/"], ["Rigzone: scope", "https://www.rigzone.com/news/totalenergies_approves_new_upstream_project_for_nigeria_lng-23-sep-2026-184683-article/"]] },
  { id: "ubeta_ng", name: "Ubeta gas field", country: "Nigeria", basin: "niger_delta", operator: "TotalEnergies", place: "onshore", stage: "firm", start: "2026-Q2", wells: 6, done: null,
    services: ["drilling", "wells", "build"], won: [], open: "No awards were found in the sources we read.", note: "One rig for about 18 months, plus an 11 km pipeline to the Obite plant. Drilling was planned from the second quarter of 2026; we found no report that it began. Gas is expected in 2027.",
    sources: [["Offshore Technology: wells and timing", "https://www.offshore-technology.com/projects/ubeta-gas-field-nigeria/"], ["Rigzone: pipeline and start", "https://www.rigzone.com/news/totalenergies_approves_new_upstream_project_for_nigeria_lng-23-sep-2026-184683-article/"]] },
  { id: "ima_ng", name: "Ima gas field", country: "Nigeria", basin: "niger_delta", operator: "TotalEnergies", place: "shallow", stage: "firm", start: null, wells: null, done: null,
    services: ["drilling", "wells", "subsea", "build"], won: [["Aveon Offshore and 2H", "platform"]], open: "The rig, the pipeline and well services were not found as awarded. TotalEnergies says all the main contractors are Nigerian companies.", note: "Approved in September 2026. A new platform and a 22 km pipeline, with gas expected in 2028. The number of wells is not published.",
    sources: [["Westwood: platform", "https://www.westwoodenergy.com/news/infographics/offshore-energy-data-dashboard"], ["Rigzone, 23 Sept 2026", "https://www.rigzone.com/news/totalenergies_approves_new_upstream_project_for_nigeria_lng-23-sep-2026-184683-article/"]] },
  { id: "hbr_2", name: "Hassi Bir Rekaiz, phase 2", country: "Algeria", basin: "ghadames", operator: "PTTEP and Sonatrach", place: "onshore", stage: "firm", start: "now", wells: null, done: null,
    services: ["drilling", "wells", "build"], won: [["Petrojet and Arkad", "processing plant, 217 km of pipeline and roads, $1.1 billion"]], open: "Drilling and well services were not found as awarded, and the number of wells is not published.",
    note: "Signed in May 2026, with 39 months to finish. The new plant handles 31,500 barrels a day.", sources: [["Zawya Projects: contract", "https://www.zawya.com/en/projects/oil-and-gas/sonatrach-pttep-awards-11bln-epc-contract-for-hassi-bir-rekaiz-phase-2-mx4omn6g"], ["Dispatch Risk: duration", "https://dispatchrisk.com/sonatrach-awards-contract-for-production-expansion-at-hassi-bir-rekaiz/"]] },
  { id: "struct_ae", name: "Structures A and E gas", country: "Libya", basin: "pelagian", operator: "Mellitah Oil & Gas (Eni and NOC)", place: "mixed", stage: "firm", start: "now", wells: 31, done: null,
    services: ["subsea", "marine", "build", "wells"], won: [["Hill International", "project management, $235 million"], ["Rosetti Marino and partners", "top part of platform A, over €400 million"]],
    open: "Mellitah was choosing bidders in December 2026 for 110 km of 16-inch line pipe, subsea systems, and laying the sea lines. Those lists closed that month; the main contracts were still to come.",
    note: "An $8 billion project. First gas is scheduled for 2028. The 31 wells are from an earlier plan; we did not find how many have been drilled.",
    sources: [["The Energy Circle, 7 Dec 2026: tenders", "https://energycircle.org/articles/libyas-structures-a-e-gas-project-moves-ahead-as-mellitah-oil-gas-opens-bidding-for-110-kilometre-co2-pipeline"], ["Offshore Technology: wells", "https://www.offshore-technology.com/projects/structures-a-and-e-gas-fields-development-libya/"], ["Libya summit: Hill International", "https://libyasummit.com/news/libya-advances-8b-offshore-gas-development-sector-gains-momentum"]] },
  { id: "ntorya_tz", name: "Ntorya gas field", country: "Tanzania", basin: "tz_coast", operator: "ARA Petroleum", place: "onshore", stage: "firm", start: "2026-Q4", wells: 2, done: 0,
    services: ["drilling", "wells"], won: [], open: "No rig or well service award was found.",
    note: "A new well, NT-Central, was planned for December 2026, then Chikumbi-1. We found no report that drilling began.",
    sources: [["Oil Review Africa: schedule", "https://oilreviewafrica.com/gas/gas/development-work-accelerates-at-ntorya-gas-field-in-tanzania"]] },
  { id: "moho_cg", name: "Moho infill wells and tie-backs", country: "Republic of the Congo", basin: "lower_congo", operator: "TotalEnergies", place: "deepwater", stage: "likely", start: null, wells: null, done: null,
    services: ["drilling", "wells", "subsea"], won: [], open: "No awards were found.", note: "A drilling programme of $500 to $600 million aims for about 40,000 barrels a day more. Two new finds, Moho F and G, would be tied to the platforms already there.",
    sources: [["Energy Capital & Power: programme", "https://energycapitalandpower.africa-newsroom.com/press/congo-is-turning-reserves-into-bankable-projects--and-the-investment-window-is-opening?lang=en"], ["Drilling Contractor: tie-back", "https://drillingcontractor.org/totalenergies-makes-hydrocarbon-discovery-in-republic-of-congo-77713"]] },
  { id: "dussafu_ga", name: "Dussafu, MaBoMo phase 2", country: "Gabon", basin: "gabon", operator: "BW Energy", place: "shallow", stage: "likely", start: null, wells: 5, done: 0,
    services: ["drilling", "wells", "marine"], won: [], open: "A replacement jackup rig is needed. None had been named when we checked.",
    note: "The rig hired for this work sank on 24 October 2026, with loss of life, before drilling began. No new timetable has been published. The five wells are from the plan before the accident.",
    sources: [["BW Energy, third quarter 2026", "https://storage.mfn.se/66803ce0-a5e7-4c1a-812c-0c7d9deab44d/bw-energy-q3-2026-presentation.pdf"], ["Offshore Magazine: wells", "https://www.offshore-mag.com/regional-reports/africa/news/55412345/africa-roundup-new-gabon-oil-volumes-cameroon-drilling-plans-angola-milestones"], ["Africa Oil+Gas Report: the accident", "https://africaoilgasreport.com/2026/10/oil-patch-sub-sahara/bw-energy-resumes-production-in-gabon-three-people-confirmed-dead-after-rig-incident/"], ["Discovery Alert: rig and timing", "https://discoveryalert.com/news/bw-energy-dussafu-capex-guidance-suspended-october-2026/"]] },
  { id: "bourdon_ga", name: "Bourdon", country: "Gabon", basin: "gabon", operator: "BW Energy", place: "shallow", stage: "firm", start: null, wells: 3, done: 0,
    services: ["drilling", "wells", "marine"], won: [], open: "BW Energy said in October 2026 that it was looking for a rig.", note: "Approved in May 2026, with first oil aimed at the first quarter of 2028.",
    sources: [["Offshore Magazine: approval", "https://www.offshore-mag.com/regional-reports/africa/news/55394769/bw-energy-bw-energy-plans-four-new-dussafu-wells-as-gabon-expansion-campaign-nears"], ["BW Energy call: rig search", "https://feed.mfn.se/v1/archive/deb690c1-aaf0-48dc-9c83-7a22adc81ca1/quartr-transcript/v3/4383630/uyWrV1U3/q3-2026.pdf"]] },
  { id: "thali_cm", name: "Thali, NJOM-3 well", country: "Cameroon", basin: "bioko", operator: "Tower Resources", place: "shallow", stage: "waiting", start: "2027-Q2", wells: 1, done: 0,
    services: ["drilling", "wells", "marine"], won: [], open: "Tower was looking for a rig in October 2026.", note: "It still needed final government approval, and to complete the sale of a 42.5% share.",
    sources: [["Offshore Magazine, Oct 2026", "https://www.offshore-mag.com/regional-reports/africa/news/55412345/africa-roundup-new-gabon-oil-volumes-cameroon-drilling-plans-angola-milestones"]] },
  { id: "eni_eg", name: "Eni wells in Egypt, 2026 and 2027", country: "Egypt", basin: "nile_delta", operator: "Eni", place: "mixed", stage: "firm", start: "now", wells: 230, done: null,
    services: ["drilling", "wells", "marine"], won: [["Saipem", "Saipem 10000 drillship, for work on two wells at Zohr"]], open: "No other awards were named in the source we read.", note: "30 exploration and 200 development wells, in the Mediterranean, Nile Delta, Western Desert and off Sinai. Listed here under the Nile Delta. Part of an $8 billion plan over five years.",
    sources: [["JPT", "https://jpt.spe.org/eni-commits-8-billion-to-egypt-targets-230-new-oil-and-gas-wells"]] },
  { id: "venus", name: "Venus, phase 1", country: "Namibia", basin: "orange_na", operator: "TotalEnergies", place: "deepwater", stage: "waiting", start: null, wells: 40, done: 0,
    services: ["drilling", "wells", "subsea", "marine", "build"], won: [], open: "TotalEnergies says it has chosen its main contractors, and holds offers for the production vessel, subsea equipment and wells. We found no names published.",
    note: "About 40 wells in roughly 3,000 m of water. In December 2026 the companies and the government had still not agreed tax terms.",
    sources: [["Yerepouni News, Dec 2026: contractors", "https://www.yerepouni-news.com/six-weeks-that-will-decide-namibias-oil-future/"], ["Upstream: bids and wells", "https://www.upstreamonline.com/field-development/pouyanne-contractor-bids-for-venus-project-in-namibia-are-very-attractive/2-1-1871374"], ["Upstream: SBM", "https://www.upstreamonline.com/exclusive/sbm-lines-up-yards-for-totalenergies-venus-fpso-as-july-fid-nears/2-1-1999996"], ["Offshore Magazine: tax terms", "https://www.offshore-mag.com/field-development/news/55398042/totalenergies-awaits-fiscal-accord-before-venus-fid-offshore-namibia"]] },
  { id: "mopane", name: "Mopane appraisal", country: "Namibia", basin: "orange_na", operator: "TotalEnergies", place: "deepwater", stage: "firm", start: "now", wells: 3, done: null,
    services: ["wells", "marine"], won: [["Tungsten Explorer drillship", "drilling the first well"]], open: "Two more wells are due in the first half of 2027. Well services were not found as awarded.",
    note: "A decision to build is aimed at 2028.", sources: [["Offshore Magazine, 16 Dec 2026", "https://www.offshore-mag.com/regional-reports/africa/news/55425736/totalenergies-advances-mopane-drilling-as-exploration-expands-offshore-namibia"]] },
  { id: "eni_ly", name: "Eni exploration wells", country: "Libya", basin: "sirte", operator: "Eni", place: "mixed", stage: "likely", start: "2027", wells: 3, done: 0,
    services: ["drilling", "wells", "survey"], won: [], open: "No awards were found.", note: "One well onshore in the Sirte Basin, one offshore Sirte and one in the Ghadames Basin, plus one re-entry and 1,150 km² of 3D seismic.",
    sources: [["Tunisie Numerique, 16 Dec 2026", "https://www.tunisienumerique.com/petrole-libyen-eni-prevoit-trois-nouveaux-forages/"]] },
  { id: "waha_ly", name: "Waha exploration wells", country: "Libya", basin: "sirte", operator: "Waha Oil Company", place: "onshore", stage: "likely", start: "2027", wells: 3, done: 0,
    services: ["drilling", "wells", "survey"], won: [], open: "No drilling awards were found. No budget has been published.", note: "Proposed to the state oil company in November 2026. The seismic covers two concessions in the Sirte Basin. NAGECO was the contractor for earlier surveys there.",
    sources: [["Ecofin Agency: plan and NAGECO", "https://www.ecofinagency.com/news-industry/1611-60862-libya-s-waha-plans-three-exploration-wells-under-concessions-running-to-2050"], ["Rio Times, 14 Nov 2026", "https://www.riotimesonline.com/libya-waha-oil-three-exploratory-wells-2027/"], ["Energy News: seismic", "https://energynews.pro/en/waha-oil-company-proposes-2027-exploration-program-across-two-libyan-concessions"]] }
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
