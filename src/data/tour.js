// The guided tour of one country: which page to show at each step, and what to say about it. No DOM.
// Every figure is worked out from the site's own data, so the words cannot fall behind it. A step with nothing to show is left out.
import { BASINS } from "./basins.js";
import { countriesOf, producers } from "./report.js";
import { countryPage } from "./countries.js";
import { wellsLeft } from "./leads.js";

const n = (x, one, more) => x.toLocaleString("en-US") + " " + (x === 1 ? one : more || one + "s");
const day = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

// Only countries with enough to make a tour worth five minutes.
export function tourCountries(basins, now = new Date()) {
  return countriesOf(basins).filter((c) => { const p = countryPage(c, basins, {}, now); return p.projects.length + p.leads.length + p.rounds.length >= 2; });
}
// The basin where most of the country's work is, then a producing one, then the first.
function mainBasin(p) {
  const work = (b) => p.leads.concat(p.projects).filter((x) => x.basin === b.id).length;
  return p.basins.slice().sort((a, b) => work(b) - work(a) || producers(b).includes(p.name) - producers(a).includes(p.name))[0];
}

// flares: the site list once loaded, or null.
export function buildTour(name, basins = BASINS, flares = null, now = new Date()) {
  const p = countryPage(name, basins, { flares: flares || [] }, now); if (!p) return null;
  const steps = [], add = (title, text, view, ask) => steps.push({ title, text, view, ask });
  const b = mainBasin(p), live = p.rounds.find((r) => ["open", "prequalified", "direct"].includes(r.status)), next = p.rounds.find((r) => r.status === "planned" || r.status === "upcoming");
  add("All of Africa on one map", "GeoIndex covers " + n(basins.length, "basin") + " in " + n(countriesOf(basins).length, "country", "countries") + ", with pipelines, ports, dams and power lines. This tour looks at " + name + ".", { page: "map" }, "Turn the globe, or switch on a layer at the top right.");
  add(name + " on one page", name + " has " + n(p.basins.length, "basin") + (p.projects.length ? ", " + n(p.projects.length, "major project") : "") + (p.leads.length ? " and " + n(p.leads.length, "piece") + " of upcoming work for suppliers" : "") + ". Everything here links to its source.", { page: "countries", land: true }, "Open any source link to check a figure.");
  add(b.name, "This is where " + (p.leads.length + p.projects.length ? "most of the activity we follow in " + name + " is" : "to start in " + name) + ". The dial shows the basin's place and its stage: " + b.status.toLowerCase() + ". Below it are the volumes, what roads and pipelines are near, and a one-page brief to print.", { page: "map", basin: b.id }, "Open the contour, well log and 3D tabs. Those are drawings of typical geology, not measurements.");
  if (live) add("What is open to bid on", live.name + (live.next ? ": " + live.next.label.toLowerCase() + " on " + day(live.next.date) : " is open") + ". Each round shows what is on offer, the dates and when we last checked them.", { page: "rounds" }, "Add a deadline to your calendar, or compare rounds in other countries.");
  else if (next) add("What is coming up for bids", next.name + " is planned. Each round shows what is on offer, what is known about dates, and when we last checked.", { page: "rounds" }, "Look at the rounds open now in other countries.");
  if (p.leads.length) {
    const left = p.leads.reduce((t, l) => t + (wellsLeft(l) || 0), 0), won = p.leads.reduce((t, l) => t + l.won.length, 0);
    add("Work before it is awarded", "We follow " + n(p.leads.length, "project") + " in " + name + (left ? ", with at least " + n(left, "well") + " still to drill" : "") + ". " + (won ? "We found " + n(won, "contract") + " already awarded, and list what we did not find an award for." : "We list what we did not find an award for."), { page: "leads" }, "Filter by what you supply, or export the list.");
  }
  if (p.projects.length) { const cost = p.projects.filter((x) => x.capex); add("What the big projects cost", list(p.projects.map((x) => x.name)) + (p.projects.length === 1 ? " is" : " are") + " listed here. " + (cost.length ? (cost.length < p.projects.length ? "Published costs come to $" : p.projects.length === 1 ? "The published cost is $" : "Together they cost $") + Math.round(cost.reduce((t, x) => t + x.capex, 0) * 10) / 10 + " billion" + (cost.length > 1 ? ", each with its source." : ", with its source.") : "No cost has been published yet, and the page says so."), { page: "ofs" }, "Open a cost source to check the figure, or choose another country to compare."); }
  if (flares && p.flares.length) { const near = p.flares.filter((f) => f.line <= 10).length; add("Gas being burned off", "Satellites saw " + n(p.flares.length, "gas flare") + " on land in " + name + " in 2025" + (near ? ", " + near + " of them within 10 km of a power line" : "") + ". That gas could make electricity.", { page: "flares" }, "Slide the gas volume to see how much power it could make."); }
  add("Take it with you", "Save everything on " + name + " as one PDF, with your own logo and your client's name on it.", { page: "reports" }, "Open the " + name + " report.");
  add("How far to trust it", "Every set of figures has a source and a date. Where nothing was published, the site says so and leaves the space empty. The models are for screening, and no petroleum engineer has reviewed them yet.", { page: "sources" }, "Pick any figure from the tour and trace it here.");
  return steps;
}
