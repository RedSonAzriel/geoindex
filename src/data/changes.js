// Dated log for the "What changed" page. Licensing dates come from rounds.js, so they are never typed twice.
// all: true sends a data item to every alert subscriber; other data items go out only when they name a basin.
// Add new items to EVENTS (things that happened) or DATA (changes to this site's own data), newest first.
import { ROUNDS, daysTo } from "./rounds.js";

export const CHANGES_CHECKED = "2026-12-28";
export const KINDS = { project: { label: "Projects", color: "#34d399" }, well: { label: "Wells", color: "#fbbf24" }, licensing: { label: "Licensing", color: "#60a5fa" }, data: { label: "Our data", color: "#c4b5fd" } };

export const EVENTS = [
  { date: "2026-12-22", kind: "project", country: "Nigeria", basin: "niger_delta", title: "Nigeria approves its first floating LNG plant", text: "UTM, the state company NNPC and Delta State approved a $2.5 billion plant fed by the Yoho field. It will make 1.5 million tonnes of LNG a year, with first gas due in 2031.", source: "ThisDay", url: "https://www.thisdaylive.com/2026/12/23/utm-flng-nnpc-take-fid-on-2-5-billion-first-floating-lng-project/" },
  { date: "2026-12-20", kind: "project", country: "Uganda", basin: "albertine_ug", title: "Oil enters the East African Crude Oil Pipeline", text: "Pumping began at Hoima. No cargo has been confirmed at the port of Tanga yet, and commercial production is still expected by June 2027.", source: "Construction Review", url: "https://constructionreviewonline.com/eacop-pipeline-pumping-start-marks-5bn-milestone/" },
  { date: "2026-12-16", kind: "well", country: "Zimbabwe", basin: "cabora_bassa", title: "Musuma-1 well in Zimbabwe is dry", text: "Invictus Energy found only traces of gas. The company says its Mukuyu discovery, elsewhere in the basin, is not affected.", source: "Oil & Gas Journal", url: "https://www.ogj.com/exploration-development/area-drilling/news/55425628/invictus-energy-drills-dry-hole-in-cabora-bassa-basin" },
  { date: "2026-12-02", kind: "project", country: "Kenya", basin: "lokichar", title: "Kenya starts commercial oil production", text: "Gulf Energy began output at South Lokichar. The first trucks reached Mombasa on 5 December. The first target is 20,000 barrels a day.", source: "Kenya Engineer", url: "https://www.kenyaengineer.co.ke/from-ngamia-to-first-oil-how-turkanas-oil-project-finally-reached-commercial-production/" },
  { date: "2026-12", kind: "licensing", country: "Gabon", basin: "gabon", title: "BP signs a first agreement for deep water off Gabon", text: "The agreement sets out how BP would explore. It is not yet a licence.", source: "Africa Oil+Gas Report", url: "https://africaoilgasreport.com/2026/12/farm-in-farm-out/bp-enters-gabon-signs-hoa-for-deepwater-exploration/" },
  { date: "2026-11-21", kind: "well", country: "Egypt", basin: "komombo", title: "Upper Egypt's only oil field restarts", text: "A new well at Al Baraka, near Aswan, took output above 600 barrels a day. The field had been shut since 2022.", source: "Egyptian Gazette", url: "https://egyptian-gazette.com/egypt/baraka-oilfield-output-rises-180-after-new-well-starts-production/" },
  { date: "2026-11-17", kind: "project", country: "Mozambique", basin: "rovuma_off", title: "Mozambique approves the new Rovuma LNG plan", text: "The cabinet cleared ExxonMobil's redesigned plan for 18.6 million tonnes a year. The companies had not announced their own final decision when we checked.", source: "The Daily Energy", url: "https://thedailyenergy.com/mozambique-approves-exxonmobil-rovuma-lng-plan/" },
  { date: "2026-11-12", kind: "project", country: "Benin", basin: "dahomey", title: "Benin ships its first crude in 28 years", text: "The Sèmè field restarted earlier in 2026 and makes about 3,000 barrels a day. The cargo went to the Netherlands.", source: "TokenPost", url: "https://www.tokenpost.com/news/business/55623" },
  { date: "2026-09-14", kind: "project", country: "Uganda", basin: "albertine_ug", title: "Uganda's first commercial oil slips to June 2027", text: "The regulator told Parliament the new target. In March it had expected first oil by the end of July 2026.", source: "allAfrica", url: "https://allafrica.com/stories/202609140165.html" },
  { date: "2026-08", kind: "project", country: "Namibia", basin: "orange_na", title: "Venus is ready to build but waits on tax terms", text: "TotalEnergies said engineering is finished and the decision depends on agreeing terms with Namibia.", source: "Offshore Magazine", url: "https://www.offshore-mag.com/field-development/news/55398042/totalenergies-awaits-fiscal-accord-before-venus-fid-offshore-namibia" },
  { date: "2026-07", kind: "project", country: "Cameroon", basin: "douala", title: "Cameroon's LNG exports end", text: "The Hilli Episeyo plant left. Gas still supplies the Kribi power station.", source: "Discovery Alert", url: "https://discoveryalert.com/cameroon-lng-flng-exit-revenue-risk-2026-argentina/" },
  { date: "2026-05", kind: "project", country: "Côte d'Ivoire", basin: "gulf_guinea", title: "Eni approves phase 3 of Baleine", text: "It adds 90,000 barrels a day to today's 60,000.", source: "Eni", url: "https://www.eni.com/content/dam/enicom/documents/press-release/migrated/2026-en/05/PR-Eni-Baleine.pdf" },
  { date: "2026-01", kind: "project", country: "Mozambique", basin: "rovuma_off", title: "Coral North's hull is launched", text: "The floating plant is due to start in 2028.", source: "Eni", url: "https://www.eni.com/en-IT/media/press-release/2026/01/eni-announces-hull-launch-coral-north-flng.html" }
];

export const DATA = [
  { date: "2027-01-01", kind: "data", title: "Walk a site", text: "Every basin and announced project now has a practice site you can walk around in 3D. Run its separator, break a control valve, take it apart, roll in a storm, or replay an upset from your own plant data without uploading it." },
  { date: "2027-01-01", kind: "data", title: "Who owns what", text: "Connections now holds 14 licences with each owner's share, and the fields inside them. Every link says whether it was reported, worked out or sorted by us. Alerts can follow a company." },
  { date: "2027-01-01", kind: "data", title: "Earthquakes on the map", text: "Switch on Earthquakes on the Basin Map to see those of magnitude 4 or more in the past year, from USGS, updated every few minutes." },
  { date: "2027-01-01", kind: "data", title: "Connections: see how everything is joined", text: "Pick a company, basin, project or well and see every record tied to it. The same model now tests which forecasting methods can be trusted." },
  { date: "2027-01-01", kind: "data", title: "Plant in 3D", text: "Engineering Tools can draw a typical oil plant in 3D, sized from the oil, water and gas you enter." },
  { date: "2027-01-01", kind: "data", title: "Contract terms and one project cost corrected", text: "Mozambique LNG is now $20.5 billion, not $24.5 billion, which counted one cost twice. Uganda's windfall tax at $75 oil is included. Kaminho shows what easier Angolan terms would mean." },
  { date: "2027-01-01", kind: "data", title: "Licensing rounds and large projects rechecked", text: "All open deadlines were confirmed. Equatorial Guinea now shows 12 blocks open for direct talks, in place of an unconfirmed 24-block round. Bonga South West is lowered from 220,000 to 175,000 barrels a day. Coral North wells are added to the service leads." },
  { date: "2026-12-31", kind: "data", title: "Older service leads rechecked", text: "Tilenga is now at 306 of 420 wells and Kingfisher at 22 of 31. Drilling has begun in South Lokichar. Contracts missing from Bonga North, Kaminho and the Angola well intervention work are added, and Rovuma LNG now names ExxonMobil as the only operator." },
  { date: "2026-12-31", kind: "data", title: "17 more service leads, in 10 countries", text: "Algeria, Angola, Cameroon, C\u00f4te d'Ivoire, Egypt, Gabon, Libya, Nigeria, the Republic of the Congo and Tanzania gain upcoming work, with the contracts already awarded. The campaign off Equatorial Guinea now names Chevron as the operator." },
  { date: "2026-12-31", kind: "data", title: "A five-minute tour", text: "Pick a country on the Start Here page and step through what GeoIndex holds on it." },
  { date: "2026-12-30", kind: "data", title: "A new look, with the globe filling the map page", text: "A slim menu that opens when you point at it, a grey relief globe so the basins stand out, and a dial on each basin showing its place and stage." },
  { date: "2026-12-30", kind: "data", title: "Field and licence figures for 23 basins that had none", text: "Each shows who made it, when, and whether the oil or gas has been found yet. They are kept out of totals and forecasts." },
  { date: "2026-12-30", kind: "data", title: "A page for every country", text: "48 countries, each with its basins, open licensing, projects, contract terms, service work, ports, power, flares and news in one place." },
  { date: "2026-12-30", kind: "data", title: "Your questions stay with us", text: "Written answers on the Specialists page will come only from a model we run ourselves, never from an AI company. The site no longer loads its font from Google." },
  { date: "2026-12-30", kind: "data", title: "Specialists, and a new venture screen", text: "Rank all basins by what matters to you, or ask by subject and get the facts we hold, with sources." },
  { date: "2026-12-30", kind: "data", title: "Rock type from your own well log", text: "The Private Data page can now name the rock at each depth. It was right 75% of the time on 20 wells it had never seen, all offshore Norway." },
  { date: "2026-12-30", kind: "data", title: "Well forecasts tested on 2,005 past cases", text: "The forecast range now reflects how far out real wells turned out to be. It also finds failed gauges in daily readings." },
  { date: "2026-12-30", kind: "data", title: "Separator sizing, and a grouped menu", text: "A new Engineering Tools page sizes a separator and draws a well. A Start Here page points each kind of visitor to the right place." },
  { date: "2026-12-30", kind: "data", title: "No volume where nothing supports one", text: "The Forecasts page no longer shows oil or gas volumes for basins without a published figure to check them against. It says why instead." },
  { date: "2026-12-30", kind: "data", title: "Dams and hydropower on the map", text: "A new map layer shows Africa's large dams and hydropower plants, with their power and water storage." },
  { date: "2026-12-30", kind: "data", title: "Forecast a well, and measure a hole", text: "The Private Data page now fits a decline curve to a well's monthly production and tests itself on the latest months. Logs with a caliper curve also show hole and cement volume." },
  { date: "2026-12-30", kind: "data", title: "Gas forecasts follow depth", text: "Gas volumes now depend on the depth of the reservoir, not on one fixed number for each basin type. Unmatched gas forecasts have changed." },
  { date: "2026-12-30", kind: "data", title: "Project values when prices move", text: "Each project now shows a low, middle and high value to its companies over 600 price paths, based on yearly prices since 1986." },
  { date: "2026-12-30", kind: "data", title: "Look at your own well logs", text: "The new Private Data page draws LAS files inside your browser. They are never uploaded." },
  { date: "2026-12-30", kind: "data", title: "Compare basins", text: "Two to four basins side by side: resources, infrastructure, licensing, projects and contract terms." },
  { date: "2026-12-30", kind: "data", title: "Alerts", text: "Follow countries and basins, then add their licensing deadlines to your calendar or take updates in a news reader." },
  { date: "2026-12-30", kind: "data", title: "Flaring to power", text: "A new page maps gas flares on land from NASA satellite data, with the distance to the nearest power line and town, and a calculator for the electricity a known gas rate could make." },
  { date: "2026-12-30", kind: "data", title: "Service leads", text: "A new page lists 18 pieces of upcoming work in nine countries: wells planned, who already holds the contracts, and what we found no award for." },
  { date: "2026-12-30", kind: "data", title: "Printable reports", text: "The new Reports page builds a country or basin report to save as a PDF, with your own logo and client name. It uses published figures only." },
  { date: "2026-12-30", kind: "data", title: "Resource forecast corrected", text: "The forecast now starts from the published recoverable figure where there is one. Before, its built-in inputs gave more than five times the USGS mid case for oil in 15 of 38 basins. It no longer applies a chance of success on top of figures that already include it, and it warns when its inputs disagree badly with the published figure." },
  { date: "2026-12-29", kind: "data", all: true, title: "Every USGS figure checked against its newest study", text: "All 35 African assessments since 2010 were reviewed. Eleven basins moved to newer ones and five got their first estimate. Undiscovered oil, mid case: Sirte rises from 2,925 to 13,640 million barrels and Pelagian from 399 to 1,914. Ghadames-Berkine, Illizi, Hamra, Oued Mya, Morocco's Atlantic margin and the Niger Delta fall." },
  { date: "2026-12-29", kind: "data", title: "Eight basins added", text: "Dahomey (Benin), Accra-Keta, Oued Mya, Chott Melrhir, Northern Algeria, Kom Ombo, Cyrenaica and Tarfaya. The library now has 86." },
  { date: "2026-12-28", kind: "data", title: "New stage: Production", text: "31 basins that sell oil or gas today now say so, each with a dated source. Most were marked Development before." },
  { date: "2026-12-28", kind: "data", country: "South Africa", basin: "outeniqua", title: "Outeniqua moved back to Appraisal", text: "Its gas plant at Mossel Bay has been idle since 2020, and the newer finds are not being built." },
  { date: "2026-12-28", kind: "data", country: "Angola", basin: "kwanza", title: "Kwanza-Benguela moved up to Development", text: "The Kaminho project is more than half built." },
  { date: "2026-12-28", kind: "data", country: "Botswana", basin: "kalahari_cbm", title: "Kalahari coal-bed gas moved up to Development", text: "The Lesedi project made its first, very small, sales of gas power in 2026." },
  { date: "2026-12-28", kind: "data", country: "Zimbabwe", basin: "cabora_bassa", title: "Cabora Bassa moved up to Appraisal", text: "Based on the Mukuyu gas discovery and the June 2026 production sharing agreement." },
  { date: "2026-12-28", kind: "data", title: "Six areas added", text: "Bongor (Chad), Bioko-Rio del Rey (Equatorial Guinea), Tanzania's coastal gas fields, Pande-Temane (Mozambique), Gharb and Tendrara (Morocco)." },
  { date: "2026-12-28", kind: "data", title: "Two gas ranges cut to one figure", text: "Rovuma offshore (180 Tcf) and Tanzania deepwater (57 Tcf) now show only the middle figure. We found no source for the low and high ones." },
  { date: "2026-12-28", kind: "data", title: "Placeholder spending removed", text: "OFS Metrics showed invented spending figures, labelled as such. They are replaced by sourced project costs." }
];

const pad = (d) => (d.length === 7 ? d + "-00" : d); // an item with only a month sorts below that month's dated items
const ymd = (now) => { const d = now || new Date(), z = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); };

// Everything that has happened in the last `days`, newest first.
export function log(now, days = 370) {
  const rounds = ROUNDS.flatMap((r) => {
    const base = { kind: "licensing", country: r.countries[0], countries: r.countries, basin: r.basins[0], basins: r.basins, source: r.sources[0].label, url: r.sources[0].url };
    return r.steps.map((s) => ({ ...base, date: s.date, title: r.name + ": " + s.label.charAt(0).toLowerCase() + s.label.slice(1), text: "" }))
      .concat(r.changes.map((c) => ({ ...base, date: c.date, title: r.name + ": timetable changed", text: c.text })));
  });
  const t = ymd(now);
  return EVENTS.concat(DATA, rounds).filter((x) => x.date <= t.slice(0, x.date.length) && daysTo(x.date, now) > -days)
    .sort((a, b) => (pad(a.date) < pad(b.date) ? 1 : pad(a.date) > pad(b.date) ? -1 : 0));
}

// Dates still ahead, soonest first. Project dates are the companies' or governments' own targets.
export const TARGETS = [{ date: "2027-06", kind: "project", country: "Uganda", basin: "albertine_ug", title: "First commercial oil from Lake Albert (target)", source: "allAfrica", url: "https://allafrica.com/stories/202609140165.html" }];
export function ahead(now, days = 370) {
  return ROUNDS.flatMap((r) => r.steps.map((s) => ({ date: s.date, time: s.time, bid: !!s.bid, kind: "licensing", round: r.id, country: r.countries[0], countries: r.countries, basin: r.basins[0], basins: r.basins, title: r.name + ": " + s.label.charAt(0).toLowerCase() + s.label.slice(1), source: r.sources[0].label, url: r.sources[0].url })))
    .concat(TARGETS).filter((x) => { const d = daysTo(x.date, now); return d >= 0 && d <= days; }).sort((a, b) => daysTo(a.date, now) - daysTo(b.date, now));
}
