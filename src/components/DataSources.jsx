import { CHECKED } from "../data/fresh";
import { ROUNDS } from "../data/rounds";
import Fresh from "./Fresh";
import { useState, useEffect } from "react";
import { BASINS } from "../data/basins";
import { INFRA } from "../data/infrastructure";
import { PROJECTS } from "../data/projects";

// Counts are computed, so this page cannot drift from the data.
function nEst(k) { return BASINS.filter(function (b) { return b.est === k; }).length; }

var STATUS_CLR = { Live: "#34d399", Reference: "#60a5fa", Approximate: "#fbbf24", Placeholder: "#f87171" };

var DATASETS = [
  {
    name: "Basin library",
    status: "Reference",
    records: BASINS.length + " basins: " + nEst("undiscovered") + " with USGS assessments, " + nEst("in_place") + " gas in place, " + nEst("contingent") + " discovered and recoverable, " + nEst("none") + " with no estimate",
    where: "Basin Map, Data Library, Dashboard",
    origin: "USGS assessments (2010 to 2026) linked on each record, plus national surveys, ministries and operator disclosures.",
    caveat: "Every range carries a label saying what it is. USGS figures are undiscovered resources and exclude fields already found. Basins without a published basin-wide range show no estimate; any single sourced figure is in the notes. Assessments differ in age and are not strictly comparable. Positions, areas and depth ranges are approximate."
  },
  {
    name: "Licensing rounds",
    status: "Reference",
    records: ROUNDS.length + " rounds, " + ROUNDS.filter(function (r) { return r.proof === "official"; }).length + " with dates read from the regulator",
    where: "Licensing Rounds, Dashboard, basin detail",
    origin: "Regulator notices and trade press, linked on each round.",
    caveat: "Checked by hand, not live. Deadlines move often, so each round shows its last check date. The list is not complete, and basin links are regional rather than block outlines."
  },
  {
    name: "Geologic provinces",
    status: "Reference",
    records: "77 provinces",
    where: "Basin Map outlines",
    origin: "U.S. Geological Survey Open-File Report 97-470A, simplified for web display.",
    caveat: "Provinces are broader than basins and several basins can share one. Many stop near the shelf edge, so deepwater basins can sit outside their outline."
  },
  {
    name: "Earthquakes",
    status: "Live",
    records: "Magnitude 4 and above, past year",
    where: "Basin Map, Earthquakes switch",
    origin: "U.S. Geological Survey earthquake catalogue (public domain), asked every 5 minutes at most.",
    caveat: "Smaller earthquakes in Africa are mostly missing. Depth is often unknown and positions can be out by 10 km or more. Not a hazard assessment."
  },
  {
    name: "Coastlines and borders",
    status: "Reference",
    records: "World, 1:50 million near Africa",
    where: "Basin Map outlines",
    origin: "Natural Earth (public domain).",
    caveat: "Drawn for orientation. Natural Earth shows who controls an area in practice, which is not a view on any disputed border."
  },
  {
    name: "Digitized well logs",
    status: "Approximate",
    records: "4 Lokichar wells",
    where: "Basin detail, Well Log tab",
    origin: "Traced from figures in the published South Lokichar field development plan.",
    caveat: "About 0.5 m per sample from low-resolution images. Not the operator's LAS data."
  },
  {
    name: "Contour map, 3D block and synthetic logs",
    status: "Placeholder",
    records: "Every basin",
    where: "Basin detail tabs",
    origin: "Generated from each basin's type and depth range.",
    caveat: "Illustrations, not mapped geology or measured data."
  },
  {
    name: "Field Notes (live feed)",
    status: "Live",
    live: true,
    where: "Field Notes, basin News badges",
    origin: "Google News RSS queries for oil and gas across Africa, filtered and tagged by country, basin and category, then de-duplicated by headline similarity.",
    caveat: "Headlines and links only. Tags are keyword-based and can be wrong. Outlet counts reflect only what the feed returned."
  },
  {
    name: "Field Notes (reference)",
    status: "Reference",
    records: "10 entries",
    where: "Field Notes, Reference toggle",
    origin: "Hand-written summaries of major regional milestones, 2010 to 2024.",
    caveat: "Seeded entries. Verify dates and figures against primary sources before relying on them."
  },
  {
    name: "OFS wells",
    status: "Approximate",
    records: "19 discoveries",
    where: "OFS Metrics",
    origin: "Real regional discoveries compiled from public announcements.",
    caveat: "Operators and years are approximate and not yet checked well by well."
  },
  {
    name: "Kenya well record",
    status: "Reference",
    records: "90 wells, 1960 to 2017",
    where: "OFS Metrics (Kenya well record)",
    origin: "Transcribed from the National Oil Corporation of Kenya \"Wells Drilled\" table, with South Lokichar wells checked against the inventory in the 2025 field development plan.",
    caveat: "Outcomes are normalised by hand from the source wording, and one duplicate row in the source is omitted. No coordinates, and wells after 2017 are not included. The government quotes 94 or 95 wells in total and splits them differently between Anza (12) and Mandera (8). Verify rows against the original PDF."
  },
  {
    name: "Tanzania Block 2 discoveries",
    status: "Reference",
    records: "8 wells",
    where: "OFS Metrics (Tanzania Block 2)",
    origin: "Equinor news archive and Offshore magazine announcements, linked on each row.",
    caveat: "Gas in place as announced, not reserves. Some dates come from the page address, not the article text. Block 1/4 and other Tanzanian wells are not yet included."
  },
  {
    name: "Rovuma Basin gas discoveries",
    status: "Reference",
    records: "11 wells",
    where: "OFS Metrics (Rovuma Basin)",
    origin: "Operator press releases (Eni) and trade-press articles (OGJ, Offshore magazine, AAPG Explorer), linked on each row.",
    caveat: "Gas in place and gross recoverable volumes use different bases and must not be added. Some dates have no year in the source. Windjammer, Lagosta, Golfinho, Coral and others are not yet included."
  },
  {
    name: "Forecast model assumptions",
    status: "Placeholder",
    records: "3 play types, 4 status levels",
    where: "Forecasts",
    origin: "Illustrative screening inputs set by basin type (area fraction, net pay, porosity, water saturation, recovery) and chance of success by exploration status.",
    caveat: "Not measured data. Outputs are screening ranges, not reserves. Inputs should be replaced with analog and well data as it is collected."
  },
  {
    name: "Large project costs",
    status: "Reference",
    records: PROJECTS.length + " projects, " + PROJECTS.filter(function (p) { return p.capex; }).length + " with a published cost",
    where: "OFS Metrics, Lab (Development plans)",
    origin: "Operator and government announcements and trade press, linked on each project.",
    caveat: "Announced building costs, not money spent. African projects often end up costing more. Costs nobody has published are left blank."
  },
  {
    name: "Rock-type model",
    status: "Reference",
    records: "Trained on 98 wells, scored on 20 others, all offshore Norway",
    where: "Private Data",
    origin: "FORCE 2020 competition data (Bormann, Aursand, Dilib, Dischington and Manral), CC BY 4.0. Logs from the Norwegian government, NLOD 2.0.",
    caveat: "Right 75% of the time on wells it had not seen, against 60% for calling everything shale. Not tested in Africa."
  },
  {
    name: "Nations",
    status: "Reference",
    records: "54 nations: history, economy, farming, mining, trade, tourism and people",
    where: "Countries",
    origin: "World Bank World Development Indicators (CC BY 4.0), FAO FAOSTAT (CC BY 4.0), CEPII BACI trade data (Etalab 2.0), UN national accounts, USGS Mineral Commodity Summaries and Mineral Industries of Africa (public domain). Shortened and regrouped by us. None of these bodies endorses GeoIndex.",
    caveat: "Every figure shows its year. Tourism figures stop at 2020 or earlier, and mines and plants are as of 2018. Timelines are short, and most dates were checked against Wikipedia. Official statistics miss much informal work and trade."
  },
  {
    name: "Districts",
    status: "Approximate",
    records: "5,355 districts: rain, soil, crops, sun, wind, people and nearness to power lines",
    where: "Countries",
    origin: "Lenga Maps (2026), CC BY 4.0, shortened by us. Built on CHIRPS, iSDAsoil, IFPRI MapSPAM 2020, FAO and IIASA GAEZ v5, Global Solar Atlas 2.0, Global Wind Atlas 4.0, WorldPop and USGS. Outlines from geoBoundaries keep each nation's own licence: outlines for Ethiopia, Guinea-Bissau, Morocco, Mauritius, São Tomé and Príncipe, Eswatini and Tunisia are ODbL 1.0, and Togo is CC BY-SA 2.0.",
    caveat: "Mostly modelled, for comparing districts and not for choosing a site. No rain or soil figures for Cabo Verde, Mauritius and Seychelles."
  },
  {
    name: "Dams and hydropower",
    status: "Reference",
    records: "Named African dams storing 100 million m³ or more, and hydropower plants of 10 MW or more",
    where: "Map overlay",
    origin: "Global Dam Watch v1.0 (Lehner and others, 2024) and the Global Power Plant Database v1.3.0 (World Resources Institute), both CC BY 4.0, changed by us. Output of ten newer or enlarged plants comes from news and trade reports.",
    caveat: "MW is what a plant can make at most, not what it makes. Drought cuts it. Most plant figures date from 2021 or earlier, and newer small plants are missing. Storage is as designed, before silt."
  },
  {
    name: "Infrastructure layers",
    status: "Approximate",
    records: INFRA.ports.length + " ports, " + INFRA.airports.length + " airports, " + INFRA.pipelines.length + " pipelines, " + INFRA.power.length + " power lines, " + INFRA.roads.length + " road corridors",
    where: "Map overlay, Development Readiness score",
    origin: "Hand-placed points and schematic lines from public knowledge.",
    caveat: "Positions are approximate and lines are schematic. Planned assets currently count the same as operating ones. Readiness is measured from the basin centroid, so it is coarse."
  }
];

var ST = {
  wrap: { display: "flex", flexDirection: "column", gap: 14 },
  banner: { background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #34d399", borderRadius: 8, padding: "9px 12px", fontSize: 11, color: "#9aa3aa" },
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: "14px 16px" },
  head: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 },
  name: { fontSize: 14, fontWeight: 600, color: "#e4e8ea" },
  label: { fontSize: 10, color: "#9aa3aa", fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", marginTop: 8 },
  text: { fontSize: 12, color: "#9aa3aa", marginTop: 2, lineHeight: 1.5 }
};

function Pill(props) {
  var c = STATUS_CLR[props.status];
  return <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 10, color: c, background: c + "15", border: "1px solid " + c + "30" }}>{props.status}</span>;
}

function ago(iso) {
  if (!iso) return "never";
  var m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return m + " min ago";
  if (m < 2880) return Math.round(m / 60) + " hours ago";
  return Math.round(m / 1440) + " days ago";
}

export default function DataSources() {
  var st = useState(null);
  var health = st[0];
  var setHealth = st[1];
  useEffect(function () {
    fetch("/api/health").then(function (r) { return r.json(); }).then(setHealth).catch(function () {});
  }, []);

  return (
    <div style={ST.wrap}>
      <div style={ST.banner}>
        Every dataset in GeoIndex, where it comes from, and how far to trust it. Labels: Live (refreshed automatically), Reference (compiled from public sources), Approximate (positions or details not verified), Placeholder (illustrative only).
      </div>
      <div style={ST.card}>
        <div style={ST.name}>When we last checked the information kept by hand</div>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, marginTop: 8 }}><tbody>
          {Object.keys(CHECKED).map(function (k) { var c = CHECKED[k], date = c.date || ROUNDS.map(function (r) { return r.checked; }).sort()[0]; return <tr key={k} style={{ borderTop: "1px solid #24282c" }}><td style={{ padding: "7px 10px 7px 0", color: "#e4e8ea" }}>{c.what}<div style={{ color: "#9aa3aa" }}>{c.where}</div></td><td style={{ padding: "7px 0" }}><Fresh of={k} date={date} /></td></tr>; })}
        </tbody></table></div>
        <div style={ST.text}>Each set turns red here and on its own page once it is older than it should be. For licensing rounds, the oldest check is shown.</div>
      </div>
      {DATASETS.map(function (d) {
        var records = d.records;
        var updated = "Static, updated with each release";
        if (d.live) {
          var f = health && health.fieldIntel;
          records = f ? f.recordCount + " stories" : "loading";
          updated = f ? "Refreshed " + ago(f.fetchedAt) + " · feed status " + health.status : "Status unavailable";
        }
        return (
          <div key={d.name} style={ST.card}>
            <div style={ST.head}>
              <span style={ST.name}>{d.name}</span>
              <Pill status={d.status} />
            </div>
            <div style={{ fontSize: 11, color: "#9aa3aa" }}>{records} {"·"} {updated}</div>
            <div style={ST.label}>Origin</div>
            <div style={ST.text}>{d.origin}</div>
            <div style={ST.label}>Limits</div>
            <div style={ST.text}>{d.caveat}</div>
            <div style={ST.label}>Used in</div>
            <div style={ST.text}>{d.where}</div>
          </div>
        );
      })}
    </div>
  );
}
