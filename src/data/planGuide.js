// How drilling, completion and production plans are put together: a taxonomy of decisions, inputs and dependencies.
// It is an outline and a checklist. It holds no recommended engineering values. Any number quoted here is a reported
// fact about the South Lokichar project, not advice for another well.
//
//   dependsOn   sections whose first-pass output must exist before this one starts. No cycles (tested).
//   revisits    sections that are normally reopened once this one is done. Real plans loop; dependsOn does not.
//   inputs.tag  "have"      GeoIndex holds something useful, in the field named by `from`. Screening level only.
//               "user"      the company has to supply it
//               "engineer"  a qualified engineer has to calculate, choose or sign it
//   fill        "outline"   a draft may list what is known and what is missing
//               "engineer"  the draft may show the questions, but every value comes from an engineer
//               "never"     well control, barriers, abandonment and process safety. Never filled in by software.
//   changes     how a condition alters the section. These notes are general engineering practice written for this
//               guide. They are not quoted from a source and need checking by a well engineer.
//   sources     where the section's place in a plan comes from. Legal texts were read through a summarising tool, so
//               check section numbers against the original before relying on them.

import { cases, estOf, num } from "./estimates.js";
import { INFRA, nearestInfra } from "./infrastructure.js";
import { WELLS_KENYA, LOKICHAR_PLAN } from "./wellsKenya.js";
import { WELLS_ROVUMA } from "./wellsRovuma.js";
import { WELLS_TZ_BLOCK2 } from "./wellsTanzania.js";
import { DIGITIZED_WELLS } from "./realWellLogs.js";
import { ROUNDS } from "./rounds.js";

export const NOTICE = "This is an outline, not a plan. A real plan must be prepared and signed by qualified well, reservoir and facilities engineers and approved by the regulator before any work starts.";
export const NEVER_NOTICE = "Never filled in automatically. A qualified engineer must write this section and an independent person should check it.";
export const CHANGES_NOTICE = "Condition notes are general practice written for this guide and have not yet been reviewed by a well engineer.";

export const SOURCES = {
  lokichar: { title: LOKICHAR_PLAN.name, url: LOKICHAR_PLAN.url, read: "Drilling, completions, facilities and reservoir management sections read in full text" },
  nstaContent: { title: "NSTA (UK): Guidance on the content of offshore oil and gas Field Development Plans, October 2021", url: "https://www.nstauthority.co.uk/media/7801/guidance-on-the-content-of-offshore-oil-and-gas-field-development-plans.pdf", read: "Opened" },
  nstaProcess: { title: "NSTA (UK): Requirements for the planning of and consent to UKCS Field Developments, updated October 2021", url: "https://www.nstauthority.co.uk/media/7803/fdp_guidance_111021.pdf", read: "Opened" },
  iso16530: { title: "ISO 16530-1:2017, Petroleum and natural gas industries, Well integrity, Part 1: Life cycle governance", url: "https://www.iso.org/standard/63192.html", read: "ISO's public summary only. The standard is paid for and was not read" },
  norsokD010: { title: "NORSOK D-010, Well integrity in drilling and well operations", url: "https://file.streaming.spe.org/wp-content/uploads/2024/02/22133740/Updated-NORSOK-Standard-D-010.pdf", read: "SPE slides about the 2021 update only. The standard was not read" },
  api: { title: "API publications catalogue 2024: Spec 6A (Wellhead and Tree Equipment), Spec 5CT (Casing and Tubing)", url: "https://API.org/-/media/Files/Publications/2024-Catalog/2024-Exploration-and-Production.pdf", read: "Titles only" },
  apiOffshore: { title: "API standards for safe offshore operations: Standard 53, RP 59 (well control), RP 14C (production safety systems)", url: "https://API.org/-/media/Files/Oil-and-Natural-Gas/Exploration/Offshore/API-standards-for-safe-offshore-operations-brochure.pdf", read: "Titles only" },
  casing: { title: "SPE PetroWiki: Casing design", url: "https://petrowiki.spe.org/Casing_design", read: "Opened" },
  tubing: { title: "SPE PetroWiki: Tubing selection, design and installation", url: "https://petrowiki.spe.org/PEH:Tubing_Selection,_Design,_and_Installation", read: "Opened" },
  kenyaAct: { title: "Kenya: Petroleum Act, 2019", url: "https://new.kenyalaw.org/akn/ke/act/2019/2/eng@2022-12-31", read: "Opened, up to about section 78" },
  kenyaDraft: { title: "Kenya: Draft Petroleum (Upstream Petroleum Operations) Regulations, 2026 (a draft, not law)", url: "https://epra.go.ke/extras/legal/web/uploads/6a6cade49e5f3_5.%20Draft%20Petroleum%20(Upstream%20Petroleum%20Operations)%20Regulations,%202026.pdf", read: "First part only" },
  nigeria: { title: "Nigeria: Acreage Management, Petroleum (Drilling and Production) Regulations 2022 (NUPRC)", url: "https://www.nuprc.gov.ng/wp-content/uploads/2022/08/Acreage-Management-Drilling-and-Production-Regulations.pdf", read: "Opened. The copy has no commencement date, so confirm it is the version in force" },
  nigeriaEnv: { title: "Nigeria: Upstream Petroleum Environmental Regulations 2022 (NUPRC)", url: "https://www.nuprc.gov.ng/wp-content/uploads/2022/08/Upstream-Petroleum-Environmental-Regulations.pdf", read: "Opened" },
  ugandaAct: { title: "Uganda: Petroleum (Exploration, Development and Production) Act, 2013", url: "https://ulii.org/akn/ug/act/2013/3", read: "Opened, up to section 101" },
  angolaLaw: { title: "Angola: Petroleum Activities Law, Law 10/04 (English translation of the 2004 text)", url: "https://faolex.fao.org/docs/pdf/ang81903e.pdf", read: "Opened. Law 5/19 has since amended it and was not read" }
};

export const CONDITIONS = [
  { id: "setting", label: "Setting", options: [{ id: "onshore", label: "Onshore" }, { id: "shallow", label: "Shallow water" }, { id: "deep", label: "Deepwater" }] },
  { id: "stage", label: "Well stage", options: [{ id: "exploration", label: "Exploration" }, { id: "appraisal", label: "Appraisal" }, { id: "development", label: "Development" }] },
  { id: "fluid", label: "Fluid", options: [{ id: "oil", label: "Oil" }, { id: "gas", label: "Gas" }, { id: "waxy", label: "Heavy or waxy oil" }] },
  { id: "rock", label: "Reservoir", options: [{ id: "conventional", label: "Conventional" }, { id: "tight", label: "Tight" }] },
  { id: "pt", label: "Pressure and temperature", options: [{ id: "normal", label: "Shown to be normal" }, { id: "hpht", label: "High pressure or temperature" }] },
  { id: "access", label: "Export access", options: [{ id: "connected", label: "Pipeline available" }, { id: "remote", label: "Remote, no pipeline" }] }
];

// Every GeoIndex field an input may point at. `get` returns display text for a basin, or null when nothing is held.
const range = (r) => (r && r.p50 !== null ? r : null);
const volume = (key, unit) => (b) => {
  const r = range(b[key]);
  if (!r) return null;
  const c = cases(b);
  return `${num(r.p90)} / ${num(r.p50)} / ${num(r.p10)} ${unit} (${c.join(" / ")}). ${b.est === "in_place" && key === "estimated_oil_mmbo" ? "Basis not recorded for the oil figure" : estOf(b).label}`;
};
const kenya = (b) => WELLS_KENYA.filter((w) => w.basin === b.name);
const deep = (b) => (b.id === "rovuma_off" ? WELLS_ROVUMA.filter((w) => w.country === "Mozambique") : b.id === "tz_deep" ? WELLS_ROVUMA.filter((w) => w.country === "Tanzania").concat(WELLS_TZ_BLOCK2) : []);
const span = (list, unit) => (list.length ? (Math.min(...list) === Math.max(...list) ? num(list[0]) : num(Math.min(...list)) + " to " + num(Math.max(...list))) + " " + unit : null);
const near = (key) => (b) => {
  const n = nearestInfra(b.lat, b.lng, key);
  return `${n.name}, about ${num(Math.round(n.dist))} km in a straight line from the basin centre${n.status ? " (" + n.status.toLowerCase() + ")" : ""}`;
};
const list = (key) => (b) => (b[key] && b[key].length ? b[key].join(", ") : null);

export const FIELDS = {
  location: { file: "basins.js", export: "BASINS", path: "lat", get: (b) => `${b.lat}, ${b.lng} (basin centre, not a well site)` },
  depth: { file: "basins.js", export: "BASINS", path: "depth_m", get: (b) => `${num(b.depth_m[0])} to ${num(b.depth_m[1])} m, approximate, whole basin` },
  status: { file: "basins.js", export: "BASINS", path: "status", get: (b) => b.status },
  formations: { file: "basins.js", export: "BASINS", path: "formations", get: list("formations") },
  plays: { file: "basins.js", export: "BASINS", path: "plays", get: list("plays") },
  oil: { file: "basins.js", export: "BASINS", path: "estimated_oil_mmbo", get: volume("estimated_oil_mmbo", "MMBO") },
  gas: { file: "basins.js", export: "BASINS", path: "estimated_gas_tcf", get: volume("estimated_gas_tcf", "Tcf") },
  offsetWells: { file: "wellsKenya.js", export: "WELLS_KENYA", path: "result", get: (b) => {
    const w = kenya(b);
    if (!w.length) return null;
    const dry = w.filter((x) => /dry/i.test(x.outcome)).length;
    return `${w.length} wells listed to 2017, ${dry} recorded as dry. Results only, no drilling problems recorded`;
  } },
  offsetDepths: { file: "wellsKenya.js", export: "WELLS_KENYA", path: "td_m", get: (b) => span(kenya(b).map((w) => w.td_m).filter((x) => x), "m total depth in listed wells") },
  waterDepth: { file: "wellsRovuma.js", export: "WELLS_ROVUMA", path: "wd_m", also: { file: "wellsTanzania.js", export: "WELLS_TZ_BLOCK2", path: "wd_m" }, get: (b) => span(deep(b).map((w) => w.wd_m).filter((x) => x), "m of water at listed discovery wells") },
  pay: { file: "wellsRovuma.js", export: "WELLS_ROVUMA", path: "pay", get: (b) => {
    const w = deep(b).filter((x) => x.pay);
    return w.length ? w.map((x) => x.name + ": " + x.pay).join(". ") : null;
  } },
  logs: { file: "realWellLogs.js", export: "DIGITIZED_WELLS", path: "curves", get: (b) => {
    const w = DIGITIZED_WELLS.filter((x) => x.basin === b.id);
    return w.length ? "Traced log curves for " + w.map((x) => x.well).join(", ") + ". Approximate copies of published plots, not the operator's data" : null;
  } },
  port: { file: "infrastructure.js", export: "INFRA", path: "ports", get: near("ports") },
  pipeline: { file: "infrastructure.js", export: "INFRA", path: "pipelines", get: near("pipelines") },
  road: { file: "infrastructure.js", export: "INFRA", path: "roads", get: near("roads") },
  power: { file: "infrastructure.js", export: "INFRA", path: "power", get: near("power") },
  airport: { file: "infrastructure.js", export: "INFRA", path: "airports", get: near("airports") },
  roundTerms: { file: "rounds.js", export: "ROUNDS", path: "terms", get: (b) => {
    const r = ROUNDS.filter((x) => x.basins.indexOf(b.id) >= 0);
    return r.length ? r.map((x) => x.name + " (" + x.agency + ")" + (x.terms.length ? ": " + x.terms.join("; ") : "")).join(". ") : null;
  } }
};

// What GeoIndex holds for one input in one basin. Null means nothing is held, even if other basins have it.
export function known(input, basin) { return input.tag === "have" && basin ? FIELDS[input.field].get(basin) : null; }

const have = (id, label, field) => ({ id, label, tag: "have", by: "GeoIndex, to be replaced by project data", field, from: [FIELDS[field], FIELDS[field].also].filter(Boolean).map((f) => f.file + " " + f.export + "." + f.path).join(", ") });
const user = (id, label, by) => ({ id, label, tag: "user", by });
const eng = (id, label, by) => ({ id, label, tag: "engineer", by });
const src = (id, at) => ({ id, at });
const L = (text, ref) => ({ text, ref });

export const PLAN_TYPES = [
  { id: "drilling", label: "Drilling", color: "#60a5fa", question: "How is the hole made safely, to the right place, at the right size?",
    why: "It starts with why the well exists, then what the rock will do, then where the rig stands and the path of the hole. The pressure picture and fluids come before casing because casing depths depend on them. Cement, wellhead and barriers follow because they protect the casing scheme. Rig, risk, time and cost come last because they price what was chosen." },
  { id: "completion", label: "Completion", color: "#fbbf24", question: "How is the finished hole turned into a well that can flow or inject?",
    why: "It starts with the job and rate the well must deliver and how the fluid behaves. The reservoir connection and the lift method come next, because they set the tubing size. Metals, zone control and stimulation follow. Barriers, installation and future repairs close it out." },
  { id: "production", label: "Production", color: "#34d399", question: "How is the field produced, processed, exported and finally closed?",
    why: "It starts with what is in the ground and how it will be recovered. That gives the number of wells and the forecast. The forecast and the export route size the gathering and processing plant. Water, gas and power balance the system. Operations, monitoring, phasing, closure and economics come last because they need all of it." }
];

const ALL = ["exploration", "appraisal", "development"];
const APP = ["appraisal", "development"];
const DEV = ["development"];

const drilling = [
  { id: "drl-objective", title: "Well purpose and data needed", stages: ALL, fill: "outline",
    decision: "Why drill this well, what target must it reach, and what must be known at the end?",
    why: "Everything else is judged against this. An information well and a producing well are built differently.",
    inputs: [have("formations", "Known formations", "formations"), have("plays", "Play types", "plays"), have("offsets", "Nearby well results", "offsetWells"), user("target", "Mapped target location, depth and size", "Geologist and geophysicist"), user("success", "What counts as success and what happens next", "Company management")],
    output: "A one-page statement of the target, the data to collect and the success test.", dependsOn: ["prd-basis", "prd-wells"], revisits: [],
    changes: { exploration: "The goal is to prove or disprove hydrocarbons. There is no completion or production plan to serve yet.", appraisal: "The goal is to reduce uncertainty in volume and flow, so testing and coring carry more weight.", development: "The well has a set position in the producing pattern and a target rate." },
    sources: [src("nstaContent", "2.8 and 3.2"), src("nigeria", "reg. 47(2)")],
    lokichar: L("The plan separates field appraisal, near-field appraisal, near-field exploration and exploration wells. It ranks 25 possible locations by risk, volume and what each would teach, and puts eight first.", "Section 5.2") },

  { id: "drl-prognosis", title: "Rock, pressure and hazard forecast", stages: ALL, fill: "engineer",
    decision: "What rocks, pressures, temperatures and hazards will the hole meet, and how sure are we?",
    why: "Pressure and rock strength control the fluid, the casing depths and the barriers.",
    inputs: [have("depth", "Basin depth range", "depth"), have("formations", "Known formations", "formations"), have("offset-depths", "Depths of nearby wells", "offsetDepths"), have("logs", "Traced well logs", "logs"), user("offset-reports", "Drilling reports from nearby wells, including losses, kicks and stuck pipe", "Company, regulator or data room"), user("seismic", "Seismic and shallow hazard surveys", "Geophysicist"), eng("pore-pressure", "Pore pressure, fracture pressure and temperature forecast", "Pore pressure specialist and well engineer")],
    output: "A depth forecast with a pressure and temperature range and a hazard list.", dependsOn: ["drl-objective"], revisits: [],
    changes: { shallow: "Needs seabed and shallow gas surveys.", deep: "Needs seabed and shallow hazard surveys. The gap between pore and fracture pressure is often narrow.", exploration: "Uncertainty is widest here, so the forecast needs a clear low and high case.", hpht: "Small errors matter more. Pressure is normally updated while drilling.", tight: "Rock stress and natural fractures need their own study." },
    sources: [src("casing", "Data checklist"), src("lokichar", "7.1.9")],
    lokichar: L("Earlier wells met heavy mud losses in fractures, volcanic rock and faults, and unstable shale. Most of the Ngamia aquifer is treated as normally pressured, but some sands were overpressured.", "Sections 4.2.1, 4.6.1.1, 4.6.1.11 and 7.1.9") },

  { id: "drl-site", title: "Location, access and pads", stages: ALL, fill: "outline",
    decision: "Where does the rig stand, how does it get there, and are wells drilled one by one or from shared pads?",
    why: "The surface point has to be fixed before a well path can be drawn.",
    inputs: [have("centre", "Approximate location", "location"), have("road", "Nearest main road", "road"), have("port", "Nearest port", "port"), have("airport", "Nearest airport", "airport"), have("water-depth", "Water depth at known wells", "waterDepth"), user("land", "Land rights, community agreements and no-go areas", "Land and community team"), user("site-survey", "Site, soil, flood or seabed survey", "Survey contractor"), user("water", "Water source for drilling", "Company and water authority")],
    output: "Surface locations, pad or slot layout and an access plan.", dependsOn: ["drl-objective", "drl-prognosis"], revisits: ["prd-gathering"],
    changes: { onshore: "Roads, land, water and waste dominate.", shallow: "The choice is usually between a jack-up, a platform or an artificial island.", deep: "Needs a floating rig. Pads become subsea drill centres.", development: "Shared pads cut land use and rig moves but need more deviated wells.", remote: "Camp, fuel, water and medical cover all have to be brought in." },
    sources: [src("lokichar", "7.1.1"), src("nigeria", "reg. 47(2)")],
    lokichar: L("Phase 1 uses four pads of 12 wells, six producers and six injectors each. Phase 2 allows up to 24 wells on a pad. Old exploration sites are reused where possible.", "Sections 7.1 and 7.1.1") },

  { id: "drl-trajectory", title: "Well path", stages: ALL, fill: "engineer",
    decision: "Vertical, deviated or horizontal, and what path links the surface point to the target?",
    why: "Path length and angle feed the casing, fluid and time estimates.",
    inputs: [user("targets", "Target coordinates and tolerance", "Geologist"), user("nearby-paths", "Surveys of nearby wells", "Company or regulator"), eng("path", "Directional design and collision check", "Directional and well engineer")],
    output: "A planned path with a collision check.", dependsOn: ["drl-objective", "drl-prognosis", "drl-site", "cmp-lift"], revisits: ["cmp-lift"],
    changes: { exploration: "Often vertical, to keep risk and data quality under control.", tight: "Often horizontal, to touch more rock.", deep: "Wells may fan out from one subsea centre.", development: "Many wells share a pad, so spacing between them has to be managed." },
    sources: [src("lokichar", "7.1.2"), src("casing", "Data checklist")],
    lokichar: L("S-shaped wells were first planned but limited the choice of pump. The path was changed to enter the reservoir at 20 degrees and then drop towards vertical.", "Section 7.1.2") },

  { id: "drl-fluids", title: "Drilling fluids", stages: ALL, fill: "engineer",
    decision: "Which fluid system suits each hole section, and what happens to the waste?",
    why: "The mud programme is needed before casing depths can be chosen. Some plans, including Lokichar's, present it after casing.",
    inputs: [eng("pressure-window", "Safe pressure window for each section", "Well engineer"), eng("mud", "Fluid type and properties", "Fluids engineer"), user("waste-rules", "Waste and discharge rules", "Environmental adviser"), user("clay", "Rock and clay test results", "Laboratory")],
    output: "A fluid programme by section and a waste route.", dependsOn: ["drl-prognosis", "drl-trajectory"], revisits: ["cmp-sandface"],
    changes: { onshore: "Shallow drinking water has to be protected.", shallow: "Discharge limits often decide the fluid.", deep: "Cold seabed temperatures affect fluid behaviour and hydrate risk.", hpht: "Fluid must stay stable at high temperature.", remote: "Long supply lines make stock levels part of the plan." },
    sources: [src("casing", "Preliminary design"), src("lokichar", "7.1.6")],
    lokichar: L("Water-based mud is planned for the surface hole and synthetic oil-based mud for the reservoir hole. The synthetic mud is reused and its cuttings go to heat treatment and an engineered landfill.", "Section 7.1.6") },

  { id: "drl-casing", title: "Hole and casing scheme", stages: ALL, fill: "engineer",
    decision: "How many casing strings, what sizes, and how deep is each one set?",
    why: "Casing is sized from the inside out: tubing first, then the casing that fits around it, then the hole.",
    inputs: [eng("loads", "Load cases and strength checks", "Well engineer"), eng("setting-depths", "Setting depths from the pressure window", "Well engineer"), user("tubing-need", "Largest tubing, pump or tool that must fit", "Completion engineer"), user("stock", "Available casing and connections", "Supply team")],
    output: "A casing table and a well sketch.", dependsOn: ["drl-prognosis", "drl-trajectory", "drl-fluids", "cmp-tubing", "cmp-sandface"], revisits: ["drl-fluids", "cmp-tubing"],
    changes: { exploration: "Spare strings are usually allowed for because the forecast is uncertain. There is no production tubing to size around.", deep: "A narrow pressure window often means more strings.", hpht: "Usually more strings and heavier pipe, with extra checks on heat and trapped pressure.", tight: "Production casing must withstand fracturing pressure if it is used.", gas: "Gas-tight connections are normally considered." },
    sources: [src("casing", "Preliminary and detailed design"), src("api", "Spec 5CT"), src("nstaContent", "3.2")],
    lokichar: L("Three strings: 13 3/8 inch conductor, 9 5/8 inch surface casing and 7 inch production casing. The plan says tubing size sets the casing and hole sizes, and standardises them across fields.", "Sections 7.1.3 and 7.1.4, Tables 7-3 and 7-4") },

  { id: "drl-cement", title: "Cementing and isolation", stages: ALL, fill: "engineer",
    decision: "Which zones must be sealed from each other, and how will the seal be proved?",
    why: "It needs the casing scheme, and the barrier plan relies on it.",
    inputs: [user("zones", "Water, gas and reservoir zones to isolate", "Geologist"), eng("cement-design", "Cement design, height and test method", "Cementing and well engineer")],
    output: "A cement plan for each string with a proof method.", dependsOn: ["drl-casing", "drl-fluids"], revisits: [],
    changes: { onshore: "Protecting freshwater zones is a main aim.", deep: "Weak shallow sediment and low temperature need special attention.", hpht: "Long-term strength under heat has to be shown.", tight: "The seal must hold during fracturing." },
    sources: [src("lokichar", "7.1.7"), src("casing", "Preliminary design"), src("norsokD010", "Barrier element slides")],
    lokichar: L("Surface cement is there to protect freshwater and support the well. Production cement is there to separate zones and to last through production and injection cycles.", "Section 7.1.7") },

  { id: "drl-wellhead", title: "Wellhead and tree", stages: ALL, fill: "engineer",
    decision: "What equipment closes the well at the top, and will it suit the completion and later repairs?",
    why: "It must fit the casing below and the completion inside, and it supports the pressure control equipment.",
    inputs: [eng("rating", "Pressure and temperature rating", "Well engineer"), user("access", "How often the well will be re-entered", "Production engineer"), user("standard-kit", "Supplier options and delivery times", "Supply team")],
    output: "A wellhead and tree specification.", dependsOn: ["drl-casing", "cmp-lift"], revisits: [],
    changes: { deep: "Subsea wellhead and tree, with far harder access for repairs.", shallow: "Trees may sit on a platform or on the seabed.", exploration: "A production tree is normally not needed.", hpht: "Higher rated equipment with long delivery times." },
    sources: [src("api", "Spec 6A"), src("lokichar", "7.1.5 and 7.2.9")],
    lokichar: L("A compact wellhead with a horizontal tree sits inside a buried cellar. This keeps the pad surface flat for the rig and lets pumps be changed without removing the tree.", "Sections 7.1.5 and 7.2.9") },

  { id: "drl-barriers", title: "Well control and barriers", stages: ALL, fill: "never",
    decision: "What stops an uncontrolled flow at every step, how is each barrier tested, and what is done if one fails?",
    why: "It draws on the pressure forecast, fluid, casing, cement and wellhead, so it can only be finished after them.",
    inputs: [eng("barrier-drawings", "Barrier drawings for every stage of the work", "Well engineer"), eng("control-equipment", "Pressure control equipment choice and test programme", "Well control specialist"), eng("limits", "Operating limits and response procedures", "Well engineer and rig contractor"), user("examiner", "Independent checker", "Company management"), user("relief", "Relief well and emergency support arrangements", "Company and contractors")],
    output: "A signed barrier and well control plan, independently checked.", dependsOn: ["drl-prognosis", "drl-fluids", "drl-casing", "drl-cement", "drl-wellhead"], revisits: ["drl-casing"],
    changes: { deep: "Pressure control equipment sits on the seabed and the rig may have to disconnect.", hpht: "Less room for error and special equipment and crew training.", gas: "Gas moves and expands quickly, so detection and response are more demanding.", exploration: "The pressure forecast is least certain here." },
    sources: [src("norsokD010", "Clause 5 and activity clauses, as listed in the slides"), src("iso16530", "Design and construction phases"), src("apiOffshore", "Standard 53 and RP 59, titles"), src("kenyaDraft", "regs. 28, 29 and 32 (draft)")],
    lokichar: L("No well control plan or barrier drawing was found in the published text. That detail normally sits in the well programme, so do not treat the plan as an example for this section.", "Text search of the published plan") },

  { id: "drl-evaluation", title: "Logging, coring and testing", stages: ALL, fill: "outline",
    decision: "What data will be collected, and is the well tested?",
    why: "It follows from the purpose of the well and has to fit the hole size and path.",
    inputs: [have("logs", "Traced well logs", "logs"), user("data-gaps", "Questions the data must answer", "Geologist and reservoir engineer"), eng("test-design", "Well test design and safety review", "Well test engineer")],
    output: "A data programme and test decision.", dependsOn: ["drl-objective", "drl-trajectory", "drl-casing", "drl-barriers"], revisits: ["prd-basis"],
    changes: { exploration: "Data is the main product of the well, so the programme is fuller.", appraisal: "Cores, fluid samples and flow tests are usually central.", development: "Kept lean, enough to pick the intervals to open.", gas: "Testing means flaring, which often needs permission.", waxy: "Fluid samples must stay warm to be useful." },
    sources: [src("lokichar", "Appendix E, drilling phase data acquisition"), src("nigeria", "reg. 47(2)")],
    lokichar: L("Most development wells will be logged while drilling to save rig time. The logs decide which intervals are opened in each well.", "Section 6.3 and Appendix E (Section 18)") },

  { id: "drl-rig", title: "Rig, services and logistics", stages: ALL, fill: "outline",
    decision: "Which rig and contractors can do this work, and how are they supplied?",
    why: "The rig must handle the depth, loads and barrier equipment already chosen.",
    inputs: [have("depth", "Basin depth range", "depth"), have("port", "Nearest port", "port"), have("road", "Nearest main road", "road"), have("airport", "Nearest airport", "airport"), user("rig-market", "Rigs available, rates and dates", "Contracts team"), eng("rig-check", "Rig capacity check", "Well engineer"), user("local-content", "Local content commitments", "Company and regulator")],
    output: "Rig specification, contract plan and supply plan.", dependsOn: ["drl-site", "drl-casing", "drl-barriers", "drl-evaluation"], revisits: ["drl-site"],
    changes: { onshore: "Road limits can decide which rig is possible.", shallow: "Water depth and seabed strength limit jack-ups.", deep: "Few rigs qualify, so lead times and rates dominate.", development: "A separate lighter rig may do the completions.", remote: "Spare parts and fuel stock matter as much as the rig." },
    sources: [src("lokichar", "7, 7.1 and 7.1.1"), src("nstaContent", "3.2"), src("kenyaAct", "s. 50")],
    lokichar: L("Phase 1 uses one drilling rig and one workover rig. Phase 2 uses three drilling rigs and two workover rigs. In Phase 1 the workover rig starts on a pad only after the drilling rig has left it.", "Sections 7 and 7.1") },

  { id: "drl-risk", title: "Risks, waste and emergency response", stages: ALL, fill: "never",
    decision: "What could go wrong, who acts, and how are people, water and land protected?",
    why: "It needs the full design to be known, and it can send any part of it back for change.",
    inputs: [user("esia", "Approved environmental assessment and its conditions", "Environmental adviser and regulator"), eng("risk-register", "Risk register with owners", "Well engineer and safety lead"), user("emergency", "Emergency and spill response plan", "Safety lead and local authorities")],
    output: "Risk register, waste plan and emergency plan.", dependsOn: ["drl-site", "drl-barriers", "drl-rig"], revisits: ["drl-casing", "drl-fluids"],
    changes: { shallow: "Spill planning covers nearby coast and fishing.", deep: "Capping and relief well arrangements need long planning.", remote: "Medical evacuation and security need their own plan.", hpht: "Expect a longer and more detailed independent review." },
    sources: [src("lokichar", "7.1.9 and 10.5.7"), src("nigeriaEnv", "paras 10, 11 and 109"), src("ugandaAct", "s. 94(3)")],
    lokichar: L("The two main drilling risks are mud losses and unstable shale. The plan answers with fluid choice, steerable drilling tools and logging while drilling. An emergency plan is promised but not included.", "Sections 7.1.9 and 10.5.7") },

  { id: "drl-time-cost", title: "Time and cost", stages: ALL, fill: "engineer",
    decision: "How long will it take, what will it cost, and how much allowance is needed?",
    why: "It can only be priced once the design, rig and risks are set.",
    inputs: [eng("time-steps", "Time for each step, from nearby wells", "Well engineer"), user("prices", "Quotes for rig, services and materials", "Contracts team"), user("allowance", "Contingency policy", "Company management")],
    output: "A time-depth chart and cost estimate with its accuracy class.", dependsOn: ["drl-trajectory", "drl-casing", "drl-evaluation", "drl-rig", "drl-risk"], revisits: ["drl-objective"],
    changes: { exploration: "Few nearby wells, so a wide range is honest.", development: "Repeat wells get faster, so a learning curve is used.", deep: "The day rate dominates cost.", remote: "Mobilisation can be a large share of cost." },
    sources: [src("lokichar", "7.1.8"), src("nstaContent", "3.7")],
    lokichar: L("The problem-free estimate is 12.5 days a well. Adding learning, 8% for downtime and 5% contingency gives 14 days. The cost estimate is described as class 4, an early-stage estimate.", "Sections 7.1.8.1 and 7.1.8.2, Table 7-6") },

  { id: "drl-handover", title: "Suspension, handover or abandonment", stages: ALL, fill: "never",
    decision: "Is the well handed to the completion team, suspended or permanently plugged, and what barriers are left in it?",
    why: "The end state has to be agreed before the well is started.",
    inputs: [eng("end-barriers", "Barriers for suspension or plugging and how they are tested", "Well engineer"), user("permission", "Regulator permission to suspend or abandon", "Regulatory lead"), user("records", "Handover records", "Drilling team")],
    output: "Handover file, or an approved abandonment programme.", dependsOn: ["drl-casing", "drl-cement", "drl-barriers", "drl-evaluation"], revisits: [],
    changes: { exploration: "Many wells are plugged straight after testing, so this is part of the main programme.", development: "Wells may wait in batches for the completion rig.", deep: "Re-entry is costly, so the choice is made early." },
    sources: [src("iso16530", "Abandonment phase"), src("kenyaAct", "s. 28"), src("nigeria", "reg. 50"), src("lokichar", "7.1.8 and 7.2.11")],
    lokichar: L("Wells are drilled, cased and suspended in batches. A second rig comes later to clean out, open and complete them. Final plugging protects groundwater and restores the pad.", "Sections 7.1.8 and 7.2.11") }
];

const completion = [
  { id: "cmp-basis", title: "Well duty and design basis", stages: APP, fill: "outline",
    decision: "Is this a producer or an injector, what rate must it handle, and for how long?",
    why: "The duty and life of the well drive every later choice.",
    inputs: [have("oil", "Oil volume range for the basin", "oil"), have("gas", "Gas volume range for the basin", "gas"), user("rates", "Expected rate per well over time", "Reservoir engineer"), user("life", "Required well life and number of repairs accepted", "Production engineer")],
    output: "A completion design basis for each well type.", dependsOn: ["prd-basis", "prd-wells", "prd-profile"], revisits: [],
    changes: { appraisal: "Often a temporary test string, not a permanent completion.", gas: "Rate and erosion limits usually decide the size.", deep: "High rates and few repairs are the aim, because each re-entry is costly." },
    sources: [src("lokichar", "7.2 and 7.2.1"), src("nstaContent", "2.8 and 3.2")],
    lokichar: L("Producers are designed for up to 3,000 barrels of fluid a day and a life of no more than 25 years. Low reservoir energy means a pump is part of the first completion.", "Sections 7.1.10 and 7.2.1") },

  { id: "cmp-flow", title: "Fluid behaviour in the well", stages: APP, fill: "engineer",
    decision: "Will wax, scale, hydrates, emulsions or corrosion block or damage the well?",
    why: "Fluid problems can rule out a pump, a tubing size or a metal.",
    inputs: [user("samples", "Laboratory results on oil, gas and water samples", "Laboratory and reservoir engineer"), eng("flow-study", "Flow and temperature study for start-up, steady flow and shutdown", "Flow assurance engineer")],
    output: "A list of fluid threats with a chosen control for each.", dependsOn: ["prd-basis", "cmp-basis"], revisits: [],
    changes: { waxy: "Heat, insulation, hot water circulation and restart after shutdown become central.", gas: "Hydrates and liquid build-up in the tubing are the main concerns.", deep: "Cold water makes wax and hydrates more likely.", hpht: "Scale and corrosion need testing at real conditions." },
    sources: [src("nstaContent", "2.8"), src("lokichar", "7.2.3 and 8.4")],
    lokichar: L("The crude contains 30 to 33% wax and begins to form wax at about 62 to 67 C. Studies found that electric heating inside the well was not needed. Hot water circulation is planned instead.", "Section 7.2.3 and Table 8-3") },

  { id: "cmp-sandface", title: "Connection to the reservoir", stages: APP, fill: "engineer",
    decision: "Is the reservoir section left open, cased and perforated, or fitted with sand control?",
    why: "It sets the size and type of the last casing or liner, so drilling needs the answer early.",
    inputs: [have("formations", "Reservoir formations", "formations"), have("pay", "Reported pay thickness", "pay"), user("rock-tests", "Core strength and grain size tests", "Laboratory"), eng("sand-study", "Sand production study", "Completion engineer")],
    output: "A chosen reservoir connection with its reason.", dependsOn: ["cmp-basis", "prd-basis"], revisits: ["drl-fluids"],
    changes: { tight: "The design has to suit fracturing many intervals.", deep: "Sand control is often built in from the start because later repair is hard.", waxy: "Cold fluids can damage the rock near the well.", gas: "High gas speed makes sand more damaging." },
    sources: [src("lokichar", "7.2.4"), src("casing", "Completion needs in casing sizing")],
    lokichar: L("Cemented and perforated casing is the base case. Tests showed low to moderate rock strength and an acceptable sand risk, so no sand control is fitted at first, but room is left to add it.", "Sections 7.2.1 and 7.2.4") },

  { id: "cmp-lift", title: "Natural flow or artificial lift", stages: DEV, fill: "engineer",
    decision: "Will the well flow by itself, and if not, which lift method suits it?",
    why: "The pump sets the tubing and casing size, limits the well path and loads the power supply.",
    inputs: [user("inflow", "Test results showing how strongly the well flows", "Reservoir engineer"), have("power", "Nearest power line", "power"), eng("lift-study", "Lift comparison over the life of the well", "Production technologist"), user("lift-support", "Local repair support for each lift type", "Operations team")],
    output: "A ranked lift choice with a fallback.", dependsOn: ["cmp-basis", "cmp-flow", "prd-recovery"], revisits: ["prd-profile", "prd-gas"],
    changes: { gas: "Most gas wells flow naturally at first. Compression or liquid removal comes later.", waxy: "Pumps must cope with thick fluid and cold restarts.", deep: "Lift has to work with very few repairs. Seabed pumping may be compared.", remote: "Power supply and spare parts can decide the choice." },
    sources: [src("lokichar", "7.2.6"), src("nstaContent", "2.8"), src("tubing", "Lift and tubing size")],
    lokichar: L("Electric submersible pumps were chosen. Jet pumps scored well on reliability but would have tripled the liquid and injection water to handle in Phase 1, so they were rejected on cost.", "Section 7.2.6") },

  { id: "cmp-tubing", title: "Tubing size", stages: DEV, fill: "engineer",
    decision: "What tubing carries the planned rate and leaves room for the lift equipment?",
    why: "This number goes straight back to the drilling team, who size the casing around it.",
    inputs: [eng("flow-model", "Flow model from reservoir to surface", "Production technologist"), user("tools", "Tools that must pass through the tubing", "Completion engineer")],
    output: "Tubing size and the smallest acceptable production casing.", dependsOn: ["cmp-basis", "cmp-lift", "cmp-sandface"], revisits: ["drl-casing"],
    changes: { gas: "High rates push towards larger tubing. Too large and liquids build up later.", waxy: "Thick fluid loses more pressure in small tubing.", deep: "Large tubing for fewer, higher-rate wells is common." },
    sources: [src("casing", "Sizing from the inside out"), src("tubing", "Tubing size"), src("lokichar", "7.1.3 and 7.2.1")],
    lokichar: L("Tubing is 3 1/2 inch for the tubing-conveyed submersible pump wells and 4 1/2 inch for the others, inside 7 inch casing.", "Section 7.2.1") },

  { id: "cmp-materials", title: "Metals, seals and chemicals", stages: DEV, fill: "engineer",
    decision: "Which metals and seals will survive the fluid, and is chemical injection needed?",
    why: "It needs the fluid study and tubing choice, and it can change the well cost sharply.",
    inputs: [user("corrosive", "CO2, H2S, salt and temperature measurements", "Laboratory"), eng("metals-study", "Corrosion and metals study", "Materials engineer")],
    output: "A materials list and chemical injection need.", dependsOn: ["cmp-flow", "cmp-tubing"], revisits: ["drl-casing", "drl-time-cost"],
    changes: { hpht: "Corrosion-resistant alloys are more likely, with long delivery times.", gas: "Wet gas with CO2 or H2S needs careful selection.", deep: "Replacement is so costly that better metals are often chosen from the start." },
    sources: [src("lokichar", "7.2.2"), src("tubing", "Metals and corrosion"), src("api", "Spec 5CT")],
    lokichar: L("Most wells use low-alloy steel. Some fluids contain up to 80 mol% CO2, and those wells are likely to need a 13% chrome steel. The plan gives two different steels for injectors, see the conflicts list.", "Section 7.2.2 and Appendix E") },

  { id: "cmp-zonal", title: "Zone control and downhole monitoring", stages: DEV, fill: "outline",
    decision: "Are the layers produced together, or can each be measured and shut off?",
    why: "It is a trade between cost now and control later, once the basic design is known.",
    inputs: [user("layers", "Layers, pressures and contacts", "Geologist and reservoir engineer"), eng("zonal-case", "Value of control against its cost", "Reservoir and completion engineers")],
    output: "A choice of commingled or separate zones and the gauges to run.", dependsOn: ["cmp-sandface", "cmp-tubing", "prd-recovery"], revisits: [],
    changes: { deep: "Remote control of zones is more attractive because re-entry is costly.", development: "Early wells may carry more gauges to teach the later ones.", tight: "The question becomes how evenly the fractured stages contribute." },
    sources: [src("lokichar", "6.3, 7.2.5 and Appendix D"), src("nstaContent", "2.8, water shut-off")],
    lokichar: L("Layers are produced together at first. Remotely controlled valves were used in the test wells but judged too costly for the whole field. Separate zone control may be added later.", "Sections 6.3 and 7.2.5") },

  { id: "cmp-injection", title: "Injection wells", stages: DEV, fill: "engineer",
    decision: "If water or gas is injected, how are those wells built, and at what pressure?",
    why: "It follows the recovery method and shares the metals and reservoir connection choices.",
    inputs: [user("injection-test", "Injection test results", "Reservoir engineer"), user("water-quality", "Injection water quality and source", "Facilities engineer"), eng("injection-limit", "Pressure limit that keeps fluid in the intended zone", "Reservoir and well engineers")],
    output: "An injector design and pressure limits.", dependsOn: ["prd-recovery", "cmp-sandface", "cmp-materials"], revisits: ["prd-water"],
    changes: { gas: "Dry gas fields usually have no injectors, except where gas is recycled to keep condensate flowing.", waxy: "Cold water can form wax in the reservoir, so heating may be needed.", tight: "Water injection may be too slow to help.", shallow: "Treated seawater is the usual source.", deep: "Treated seawater is the usual source." },
    sources: [src("lokichar", "7.2.7 and 7.2.8"), src("nstaContent", "2.7")],
    lokichar: L("Injectors are 7 inch wells with no tubing at first, taking heated water. One trial well took water well only at fracturing pressure, while others took it without. The base case avoids fracturing.", "Sections 7.2.7 and 7.2.8") },

  { id: "cmp-stimulation", title: "Stimulation", stages: APP, fill: "engineer",
    decision: "Does the well need acid or fracturing to flow well enough?",
    why: "It depends on the reservoir connection, and it sets loads the casing must carry.",
    inputs: [have("plays", "Play types", "plays"), user("permeability", "Permeability and test results", "Reservoir engineer"), eng("stim-design", "Stimulation design and containment review", "Stimulation engineer"), user("frac-rules", "National rules on fracturing", "Regulatory lead")],
    output: "A yes or no, with a design if yes.", dependsOn: ["cmp-sandface", "cmp-basis"], revisits: ["drl-casing", "drl-cement"],
    changes: { tight: "This becomes the centre of the plan, with large water, sand and pump needs.", conventional: "Often limited to cleaning up drilling damage.", remote: "Equipment may not be available in the country." },
    sources: [src("lokichar", "7.2.8 and 5.2"), src("nstaContent", "2.8")],
    lokichar: L("Acid and surfactant treatments improved injection in trials. Most Lokone intervals would need fracturing, which is one reason they get their own wells.", "Sections 7.2.8 and 5.2, Appendix E (Section 18)") },

  { id: "cmp-barriers", title: "Completion barriers and safety valves", stages: APP, fill: "never",
    decision: "What keeps the well safe while it is completed, while it flows and when it is shut in?",
    why: "Responsibility passes from the drilling barriers to the completion barriers here, so both designs must be finished.",
    inputs: [eng("completion-barriers", "Barrier drawings for installation, production and repair", "Completion and well engineers"), eng("valves", "Safety valve and packer decisions", "Completion engineer"), user("rules", "National rules on safety valves and testing", "Regulatory lead")],
    output: "Signed barrier drawings and a test schedule.", dependsOn: ["drl-barriers", "drl-wellhead", "cmp-sandface", "cmp-tubing"], revisits: ["cmp-tubing"],
    changes: { shallow: "Subsurface safety valves are normally expected offshore.", deep: "Subsurface safety valves are normally expected, with subsea control systems.", gas: "Natural flow at high pressure raises the stakes.", hpht: "Every seal has to be proven at real conditions." },
    sources: [src("iso16530", "Design, operational and intervention phases"), src("norsokD010", "Activity clauses, as listed in the slides"), src("lokichar", "7.2.6 and 7.2.7")],
    lokichar: L("The plan lists safety devices such as tubing hanger plugs, a packer in submersible pump wells and fail-safe closed wing valves on injectors. It gives no barrier drawings.", "Sections 7.2.6 and 7.2.7") },

  { id: "cmp-install", title: "Installation, clean-up and start-up", stages: APP, fill: "engineer",
    decision: "In what order is the well cleaned, opened, completed and brought on, and with which rig?",
    why: "It needs a handed-over well and approved barriers.",
    inputs: [eng("procedure", "Step-by-step completion programme", "Completion engineer"), user("rig-slot", "Completion rig availability", "Contracts team"), user("tie-in", "Date the pad or platform can accept flow", "Facilities team")],
    output: "A completion programme with time and cost.", dependsOn: ["drl-handover", "cmp-barriers", "cmp-stimulation"], revisits: ["drl-time-cost"],
    changes: { development: "Batch work and a lighter rig can save money.", deep: "Completion can take a large share of rig time.", waxy: "Fluids must be kept warm or displaced before a shutdown." },
    sources: [src("lokichar", "7.1.8 and 7.2.4"), src("iso16530", "Construction phase")],
    lokichar: L("A separate completion rig cleans the well, logs the cement, perforates in one trip and then runs the completion. All wells on a pad are finished before the pad starts producing.", "Sections 6.3, 7.1.8 and 7.2.4") },

  { id: "cmp-workover", title: "Repairs and well integrity", stages: DEV, fill: "engineer",
    decision: "How often will the well be entered, and how is its condition watched?",
    why: "Pump life and access decide running cost, so it closes the completion plan and feeds production.",
    inputs: [user("run-life", "Expected pump life from the supplier", "Supplier and production engineer"), eng("integrity", "Well integrity and monitoring programme", "Well integrity engineer")],
    output: "A repair forecast and integrity programme.", dependsOn: ["cmp-lift", "cmp-barriers", "cmp-install"], revisits: ["cmp-lift"],
    changes: { deep: "Each repair may need a rig or vessel, so designs aim to avoid them.", remote: "A local repair rig may be needed all year.", waxy: "Wax removal becomes routine work." },
    sources: [src("iso16530", "Operational and intervention phases"), src("lokichar", "7.2.10"), src("nstaContent", "3.8")],
    lokichar: L("Pumps are expected to last about three years on average, based on supplier data. Repairs will mostly be pump changes on producers.", "Section 7.2.10") }
];

const production = [
  { id: "prd-basis", title: "Reservoir and fluid description", stages: APP, fill: "outline",
    decision: "What is in the ground, how much could be recovered, and what is the fluid like?",
    why: "All three plans rest on it.",
    inputs: [have("oil", "Oil volume range for the basin", "oil"), have("gas", "Gas volume range for the basin", "gas"), have("formations", "Reservoir formations", "formations"), have("logs", "Traced well logs", "logs"), have("pay", "Reported pay thickness", "pay"), user("model", "Field maps, reservoir model and tests", "Reservoir team"), user("pvt", "Fluid laboratory reports", "Laboratory"), eng("resources", "Resource or reserves statement", "Qualified reserves evaluator")],
    output: "Field volumes as a low, mid and high case, with fluid properties.", dependsOn: [], revisits: [],
    changes: { appraisal: "The range is wide. The output is a list of what to appraise next.", tight: "Volume in the ground matters less than how much one well can drain.", gas: "Condensate and contaminants decide much of the processing." },
    sources: [src("nstaContent", "2.1 to 2.6"), src("lokichar", "4 and 6.1.3")],
    lokichar: L("Six fields are described. Oil in the ground is put at 1,068 / 1,682 / 2,784 million barrels, with 223.8 / 395.9 / 737.0 million recoverable over field life, low to high.", "Section 6.1.3, Table 6-2") },

  { id: "prd-recovery", title: "Recovery method", stages: APP, fill: "engineer",
    decision: "Can the field produce on its own energy, or does it need water, gas or something else injected?",
    why: "It decides how many wells are needed and what they do.",
    inputs: [user("energy", "Pressure, aquifer and fluid data", "Reservoir engineer"), eng("recovery-study", "Comparison of recovery methods", "Reservoir engineer")],
    output: "A chosen recovery method and later options.", dependsOn: ["prd-basis"], revisits: [],
    changes: { gas: "Usually produced by pressure decline, with compression later.", waxy: "Heat or thickened water may be compared with plain water.", tight: "Recovery depends on fractures, not on sweep.", oil: "Early pressure support is often compared with natural decline." },
    sources: [src("nstaContent", "2.7"), src("nigeria", "reg. 56"), src("lokichar", "6.2.2 and 6.3")],
    lokichar: L("Water is injected from the first day because the oil holds little natural energy and aquifer support is uncertain. Polymer flooding was screened and kept as a later option.", "Sections 6.2.2 and 6.3") },

  { id: "prd-wells", title: "Number, type and pattern of wells", stages: DEV, fill: "engineer",
    decision: "How many producers and injectors, how far apart, and in what order?",
    why: "This is the request the drilling plan answers.",
    inputs: [eng("pattern", "Well pattern and spacing study", "Reservoir engineer"), user("reuse", "Old wells that could be reused, with their condition", "Company and well integrity engineer")],
    output: "A well count, pattern and target list.", dependsOn: ["prd-basis", "prd-recovery"], revisits: ["prd-profile"],
    changes: { deep: "Fewer, higher-rate wells.", tight: "Many wells, drilled continuously.", gas: "Usually fewer wells, spaced wider than for oil." },
    sources: [src("nstaProcess", "para. 122"), src("lokichar", "6, 7 and 7.1.2")],
    lokichar: L("910 development wells: 48 in Phase 1, five of them reused, and 862 in Phase 2. One injector is planned per producer, spaced 200 m apart at the reservoir.", "Sections 6, 7 and 7.1.2, Tables 7-1 and 7-2") },

  { id: "prd-profile", title: "Production forecast", stages: DEV, fill: "engineer",
    decision: "How much oil, gas and water will come out each year, in low, mid and high cases?",
    why: "It sizes the wells, the plant and the export route.",
    inputs: [eng("simulation", "Reservoir simulation or decline curves", "Reservoir engineer"), user("uptime", "Expected uptime and plant limits", "Operations team")],
    output: "Yearly oil, gas, water and injection forecasts.", dependsOn: ["prd-recovery", "prd-wells"], revisits: ["prd-wells"],
    changes: { gas: "The forecast must match a sales contract.", tight: "Fast early decline means wells are needed every year.", waxy: "Downtime for restart should be allowed for.", oil: "Water output often sets the plant size later in life." },
    sources: [src("nstaContent", "3.1"), src("lokichar", "6 and 6.1.1")],
    lokichar: L("Phase 1 targets 20,000 barrels a day and Phase 2 targets 50,000. Models were used for three fields and type curves for the other three, then cut back to fit plant limits.", "Sections 6 and 6.1.1") },

  { id: "prd-export", title: "Export route and sales point", stages: DEV, fill: "outline",
    decision: "How does the product reach a buyer, and to what quality?",
    why: "The route sets the product specification, and it can cap the rate of the whole field.",
    inputs: [have("pipeline", "Nearest pipeline", "pipeline"), have("port", "Nearest port", "port"), have("road", "Nearest main road", "road"), user("sales", "Buyer, contract and product specification", "Commercial team"), user("tariff", "Access terms and tariffs", "Commercial team and regulator"), eng("route-study", "Route and capacity study", "Pipeline or logistics engineer")],
    output: "A chosen route, its capacity and the product specification.", dependsOn: ["prd-basis", "prd-profile"], revisits: ["prd-profile"],
    changes: { gas: "No route and no buyer means no project. Options are pipeline, LNG, power or local use.", waxy: "Heating or insulation is needed all the way.", remote: "Trucks, rail or a new pipeline must be compared, and early rates may be limited by them.", deep: "Options are a floating plant with tankers, or a pipeline to shore.", shallow: "Usually a pipeline to shore or to a nearby platform." },
    sources: [src("nstaContent", "3.2"), src("lokichar", "9.1 to 9.5")],
    lokichar: L("With no railway or pipeline at Lokichar, Phase 1 trucks oil about 1,100 km to Mombasa in insulated tankers, using about 600 trucks. Phase 2 depends on a railway the operator asked the government to provide.", "Sections 9.1 and 9.2") },

  { id: "prd-gathering", title: "Gathering lines and keeping fluids flowing", stages: DEV, fill: "engineer",
    decision: "How do fluids get from each well to the plant without cooling, blocking or losing too much pressure?",
    why: "It links the drilling pads to the plant, so both locations are needed.",
    inputs: [user("route-survey", "Route survey and land access", "Survey and land teams"), eng("line-study", "Line size, heat and pressure study", "Flow assurance engineer")],
    output: "A line network with a method to prevent blockage.", dependsOn: ["prd-profile", "drl-site", "cmp-flow", "cmp-lift"], revisits: ["cmp-lift"],
    changes: { deep: "Seabed lines, risers and hydrate control dominate.", shallow: "Short lines between platforms are common.", waxy: "Insulation, heating, pigging and restart plans are needed.", gas: "Water removal or hydrate inhibitor is needed." },
    sources: [src("lokichar", "8.3.2, 8.3.8 and 8.4"), src("nstaContent", "2.8")],
    lokichar: L("Phase 1 lines are heat-traced and can be flushed during long shutdowns. Phase 2 has buried lines designed for pigging, with four southern trunklines and one from the north.", "Sections 8.3.2, 8.3.8 and 8.4") },

  { id: "prd-facilities", title: "Processing plant", stages: DEV, fill: "engineer",
    decision: "What plant separates and treats the fluids, how big is it, and is it leased or built?",
    why: "It is sized between the forecast coming in and the specification going out.",
    inputs: [eng("plant-design", "Process design and capacity", "Facilities engineer"), user("lease-buy", "Lease or build decision", "Company management"), user("site", "Plant site, power and water access", "Facilities and land teams")],
    output: "A plant concept, capacity and flow diagram.", dependsOn: ["prd-profile", "prd-export", "prd-gathering"], revisits: ["prd-profile"],
    changes: { shallow: "A platform or a tie-back to an existing one.", deep: "A floating plant or a long tie-back.", gas: "Drying, compression and contaminant removal.", waxy: "Heating throughout the plant and heated tanks.", remote: "Modular or rented units can bring first oil forward." },
    sources: [src("nstaContent", "3.2 and 3.3"), src("lokichar", "8.2 to 8.4")],
    lokichar: L("Phase 1 rents two plants of 10,000 barrels a day each. Phase 2 replaces them with one central plant for 50,000 barrels a day of oil and 200,000 of water.", "Sections 8.1 to 8.4, Tables 8-1 to 8-4") },

  { id: "prd-water", title: "Water supply, injection and disposal", stages: DEV, fill: "engineer",
    decision: "Where does injection water come from, how clean and hot must it be, and where does produced water go?",
    why: "It depends on the recovery method and the water handled in the plant.",
    inputs: [user("water-rights", "Water source, rights and permits", "Company and water authority"), user("water-tests", "Water compatibility tests", "Laboratory"), eng("water-balance", "Water balance and treatment design", "Facilities and reservoir engineers")],
    output: "A water balance, treatment scheme and disposal route.", dependsOn: ["prd-recovery", "prd-profile", "prd-facilities"], revisits: ["cmp-injection"],
    changes: { onshore: "Local communities may share the same source.", shallow: "Treated seawater is the usual source.", deep: "Treated seawater is the usual source.", gas: "Smaller volumes, mostly disposal.", waxy: "Injection water may need heating.", tight: "Fracturing needs a lot of water over a short time." },
    sources: [src("lokichar", "8.3.6, 8.4.6, 8.4.7 and 10.5.2"), src("nstaContent", "3.1")],
    lokichar: L("Produced water is cleaned and reinjected, topped up by a pipeline from the Turkwel reservoir. Injection water is heated so it does not form wax underground.", "Sections 8.4, 8.4.6 and 8.4.7") },

  { id: "prd-gas", title: "Gas use, power and flaring", stages: DEV, fill: "outline",
    decision: "Is the gas sold, used for power, reinjected or stored, and where does the power come from?",
    why: "It balances the gas in the forecast against the power needed by pumps and plant.",
    inputs: [have("power", "Nearest power line", "power"), have("gas", "Gas volume range for the basin", "gas"), eng("gas-balance", "Gas and power balance over field life", "Facilities engineer"), user("flare-rules", "Flaring permission and emissions rules", "Regulatory lead")],
    output: "A gas balance, power plan and flaring position.", dependsOn: ["prd-profile", "prd-facilities", "cmp-lift", "prd-water"], revisits: ["cmp-lift"],
    changes: { gas: "Gas is the product, so this section covers fuel and backup only.", remote: "No grid means the field makes its own power.", waxy: "Heating adds a large energy load." },
    sources: [src("nstaContent", "3.1 and 3.4"), src("lokichar", "6.2.1 and 8.4.5"), src("kenyaAct", "s. 62"), src("nigeria", "reg. 57")],
    lokichar: L("Gas from the oil fuels power and heating, with no routine flaring planned. The Phase 2 plant needs about 34 MW. Any gap would be met by the national grid or diesel.", "Section 6.2.1") },

  { id: "prd-safety", title: "Operations and process safety", stages: DEV, fill: "never",
    decision: "Who runs the field, how is it shut down safely, and how are major accidents prevented?",
    why: "It needs the full system design and must be settled before start-up.",
    inputs: [eng("safety-studies", "Hazard studies and safety system design", "Process safety engineer"), user("staffing", "Staffing, training and maintenance plan", "Operations team"), user("community", "Community and security plan", "Company and local authorities")],
    output: "Safety studies, operating philosophy and staffing plan.", dependsOn: ["prd-gathering", "prd-facilities", "prd-water", "prd-gas", "cmp-workover"], revisits: ["prd-facilities"],
    changes: { shallow: "Evacuation and sea transport are added.", deep: "Evacuation, station keeping and remote seabed systems are added.", gas: "Explosion risk and pressure are higher.", remote: "Medical cover and local emergency support may be thin." },
    sources: [src("lokichar", "8.4.10, 8.4.11 and 8.4.20"), src("apiOffshore", "RP 14C, title"), src("nstaContent", "3.3")],
    lokichar: L("The early design stage included hazard, risk and safety system studies for the central plant. Well pads are normally unmanned and run from a central control room.", "Sections 8.4 and 8.4.10") },

  { id: "prd-surveillance", title: "Reservoir monitoring and management", stages: DEV, fill: "engineer",
    decision: "What is measured, how often, and what would make us change the plan?",
    why: "It needs to know what the completions can measure and what the forecast assumes.",
    inputs: [user("uncertainties", "Main uncertainties ranked by effect", "Reservoir engineer"), eng("monitoring", "Monitoring programme and response rules", "Reservoir and production engineers")],
    output: "A reservoir management plan with review dates.", dependsOn: ["prd-recovery", "prd-profile", "cmp-zonal"], revisits: ["prd-wells"],
    changes: { deep: "Permanent gauges replace visits.", tight: "Early decline is watched closely to adjust spacing.", gas: "Pressure and water breakthrough are the main signals." },
    sources: [src("nstaContent", "3.8"), src("lokichar", "6.3 and Appendix E")],
    lokichar: L("Wells are to be tested at least monthly, with tracers to show which wells are connected. Response to water injection is named as a key uncertainty.", "Sections 6 and 6.3, Appendix E (Section 18)") },

  { id: "prd-phasing", title: "Phasing and schedule", stages: DEV, fill: "outline",
    decision: "Is the field built in one step or in stages, and what must be true before the next stage?",
    why: "It joins the drilling pace, the plant and the export route into one timetable.",
    inputs: [have("status", "Basin status", "status"), user("approvals", "Approval dates and land access", "Regulatory lead"), user("finance", "Funding available by year", "Finance team"), eng("schedule", "Joined-up project schedule", "Project engineer")],
    output: "A phased schedule with decision points.", dependsOn: ["prd-wells", "prd-facilities", "prd-export", "drl-time-cost"], revisits: ["prd-profile"],
    changes: { remote: "A small first phase using trucks can fund and test the larger one.", deep: "High fixed cost makes small phases harder.", gas: "Phases usually follow sales contracts.", tight: "Drilling never really stops, so phasing is a drilling rate." },
    sources: [src("nstaContent", "3.5"), src("lokichar", "6.1.2, 11.1 and 11.2")],
    lokichar: L("Phase 1 was planned to start in December 2026 with rented plants. Phase 2 drilling starts in 2031 and the central plant in 2032. Early water injection results shape the second phase.", "Sections 6, 6.1.2, 11.1 and 11.2") },

  { id: "prd-decom", title: "Decommissioning", stages: DEV, fill: "engineer",
    decision: "How is everything removed or made safe at the end, and who pays?",
    why: "Its cost belongs in the economics, and several countries ask for it before production.",
    inputs: [user("fund-rules", "Decommissioning fund and legal rules", "Regulatory and finance leads"), eng("closure", "Closure scope and cost, including well plugging", "Well and facilities engineers")],
    output: "A closure outline, cost and funding method.", dependsOn: ["prd-gathering", "prd-facilities", "drl-handover"], revisits: [],
    changes: { shallow: "Platform removal is a major cost.", deep: "Seabed equipment and well plugging need vessels or rigs.", onshore: "Land restoration and groundwater are the focus." },
    sources: [src("nstaContent", "3.6"), src("kenyaAct", "ss. 39 and 40"), src("ugandaAct", "s. 71(3)(o)"), src("lokichar", "7.2.11 and 8.4.21")],
    lokichar: L("Closure is allowed for at 6% of project capital cost. Wells are to be plugged, casing cut below ground and the land recontoured.", "Sections 7.2.11 and 8.4.21") },

  { id: "prd-economics", title: "Cost, risk and economics", stages: DEV, fill: "engineer",
    decision: "Does the whole plan make money under low, mid and high cases?",
    why: "It needs every cost and every barrel, so it is last. A poor result sends the team back to earlier sections.",
    inputs: [have("terms", "Licensing round terms, where listed", "roundTerms"), user("contract", "Contract and tax terms", "Commercial and legal teams"), user("price", "Price assumptions", "Company management"), eng("cost-estimate", "Capital and running cost estimates", "Cost engineer")],
    output: "An economic case with ranges and main risks.", dependsOn: ["prd-profile", "prd-export", "prd-phasing", "prd-decom", "prd-gas", "drl-time-cost", "cmp-workover"], revisits: ["prd-phasing", "prd-wells"],
    changes: { deep: "High early spending makes timing critical.", gas: "The sales price is a contract term, not a market quote.", remote: "Transport can take a large share of the price.", tight: "Cost per well decides the result." },
    sources: [src("nstaContent", "3.7"), src("lokichar", "11.3 to 11.7 and 12"), src("nigeria", "reg. 18(2)")],
    lokichar: L("Project cost is given as US$5.7 billion, of which US$5.2 billion is drilling and completions. A weak well result would mean more wells and an increase the plan does not put a figure on.", "Sections 6 and 11.3, Table 11-1") }
];

export const SECTIONS = [["drilling", drilling], ["completion", completion], ["production", production]]
  .flatMap(([plan, rows]) => rows.map((s, i) => ({ ...s, plan, order: i + 1 })));

const byId = new Map(SECTIONS.map((s) => [s.id, s]));
export function sectionById(id) { return byId.get(id); }

export function sectionsFor(plan, stage) {
  return SECTIONS.filter((s) => s.plan === plan && (!stage || s.stages.indexOf(stage) >= 0));
}

// One order across all three plans. A section comes after everything it depends on. Dependencies that do not apply
// at the chosen stage are ignored, so an exploration well does not wait for a production forecast.
export function buildOrder(stage) {
  const todo = SECTIONS.filter((s) => !stage || s.stages.indexOf(stage) >= 0);
  const ids = new Set(todo.map((s) => s.id));
  const done = new Set();
  const out = [];
  while (todo.length) {
    const i = todo.findIndex((s) => s.dependsOn.every((d) => !ids.has(d) || done.has(d)));
    if (i < 0) throw new Error("Plan guide has a dependency cycle: " + todo.map((s) => s.id).join(", "));
    const s = todo.splice(i, 1)[0];
    done.add(s.id);
    out.push(s);
  }
  return out;
}

export function crossPlanLinks() {
  return SECTIONS.flatMap((s) => s.dependsOn.filter((d) => byId.get(d).plan !== s.plan).map((d) => ({ from: d, to: s.id })));
}

// Input counts by tag. With a basin, `held` is how many "have" inputs actually return something for it.
export function inputCounts(sections, basin) {
  const c = { have: 0, user: 0, engineer: 0, total: 0, held: 0 };
  for (const s of sections) for (const i of s.inputs) {
    c[i.tag]++;
    c.total++;
    if (known(i, basin)) c.held++;
  }
  return c;
}

// The approvals that usually apply, with African examples. Not legal advice, and not a full list for any country.
export const APPROVALS = [
  { id: "environment", title: "Environmental approval", when: "Before site work and before drilling", what: "An impact study or baseline study, public consultation and a licence or permit with conditions.",
    examples: [
      { country: "Kenya", text: "The field development plan says its impact assessment goes to the environment agency, NEMA, for approval. A production permit application must include the assessment and licences.", sources: [src("lokichar", "10.1 and 10.2"), src("kenyaAct", "s. 32(c) and (g)")] },
      { country: "Nigeria", text: "A baseline study is needed for onshore exploration or appraisal drilling and a seabed survey offshore. Three or more such wells in 12 months need a fuller risk study. A waste discharge permit is needed before drilling.", sources: [src("nigeriaEnv", "paras 10, 11 and 109")] },
      { country: "Uganda", text: "The production licence must require an environmental impact assessment.", sources: [src("ugandaAct", "s. 76(1)(f)")] }
    ] },
  { id: "well-permit", title: "Permit to drill each well", when: "Before each well starts", what: "Location, well programme, casing, cement, testing, safety measures and timing.",
    examples: [
      { country: "Kenya", text: "A permit is needed for each well, with a detailed report on method, timing, materials and safety. Draft 2026 rules would ask for the application at least two months ahead.", sources: [src("kenyaAct", "ss. 24 and 59(2)(j)"), src("kenyaDraft", "reg. 17 (draft)")] },
      { country: "Nigeria", text: "Written permission is needed to start a well. The notice covers drilling, logging, casing, testing, cementing and completion. For an exploration well, drilling cannot start until 60 days after notice.", sources: [src("nigeria", "reg. 47")] },
      { country: "Uganda", text: "The Petroleum Authority must approve drilling in writing, and a drilling rig needs its own permit.", sources: [src("ugandaAct", "ss. 93 and 94")] },
      { country: "Angola", text: "The 2004 law controls work through approved yearly plans. A separate set of petroleum regulations (1/09) exists but could not be opened, so well-by-well rules are not covered here.", sources: [src("angolaLaw", "art. 58")] }
    ] },
  { id: "abandon", title: "Permission to plug or abandon a well", when: "Before the rig leaves", what: "An abandonment programme and proof that zones are sealed.",
    examples: [
      { country: "Kenya", text: "The operator gives 30 days' notice and needs written permission to plug a well.", sources: [src("kenyaAct", "s. 28")] },
      { country: "Nigeria", text: "Written permission and an approved programme are needed.", sources: [src("nigeria", "reg. 50")] }
    ] },
  { id: "fdp", title: "Field development plan approval", when: "After a commercial discovery and before building", what: "The full field plan, including wells, plant, cost, environment and closure.",
    examples: [
      { country: "Kenya", text: "The regulator, EPRA, reviews the plan and advises the Cabinet Secretary, who approves it. The plan and contract then go to Parliament for ratification.", sources: [src("kenyaAct", "ss. 10, 30 and 31")] },
      { country: "Nigeria", text: "The plan must include a capital cost estimate and be backed by a guarantee of 10% of it. Changes need approval.", sources: [src("nigeria", "reg. 18")] },
      { country: "Uganda", text: "The Petroleum Authority assesses the plan and the Minister approves it. Major contracts and building must wait for approval.", sources: [src("ugandaAct", "ss. 8, 10, 71 and 72")] },
      { country: "Angola", text: "A general development and production plan is due within 3 months of a commercial oil discovery, or 12 months for gas, unless extended. Review takes up to 90 days.", sources: [src("angolaLaw", "art. 63")] }
    ] },
  { id: "production", title: "Permit to produce", when: "Before first oil or gas, often renewed", what: "Production schedule, metering, flaring and safety readiness.",
    examples: [
      { country: "Kenya", text: "A production permit is needed, and a field decommissioning plan must be filed first. Flaring needs prior permission except in an emergency.", sources: [src("kenyaAct", "ss. 32, 39 and 62")] },
      { country: "Uganda", text: "A production permit is issued every year.", sources: [src("ugandaAct", "s. 96")] }
    ] }
];

// Places where the published Lokichar plan disagrees with itself. Kept so nobody copies one version as settled.
export const LOKICHAR_CONFLICTS = [
  { text: "Injection well steel: the main text says 1% chrome low-alloy steel, but the reservoir management appendix says 13% chrome.", ref: "Sections 7.2.2 and 7.2.7, against Appendix E (Section 18)" },
  { text: "Wax control in wells: one section makes hot water circulation the main method, another makes chemicals the main method and hot water the backup.", ref: "Section 7.2.3, against Section 8.4" }
];
