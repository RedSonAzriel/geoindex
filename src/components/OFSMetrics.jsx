import { useState, useMemo } from "react";
import { OFS_WELLS } from "../data/ofsMetrics";
import { PROJECTS } from "../data/projects";
import WellResults from "./WellResults";
import TanzaniaBlock2 from "./TanzaniaBlock2";
import RovumaDiscoveries from "./RovumaDiscoveries";

var STAGE_CLR = { "Being built": "#34d399", Approved: "#60a5fa", "Not approved": "#fbbf24" };

function uniqSorted(list) {
  var seen = {};
  var out = [];
  for (var i = 0; i < list.length; i++) {
    if (!seen[list[i]]) { seen[list[i]] = true; out.push(list[i]); }
  }
  return out.sort();
}

var ST = {
  wrap: { display: "flex", flexDirection: "column", gap: 16 },
  banner: { background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "9px 12px", fontSize: 11, color: "#9aa3aa" },
  filters: { display: "flex", gap: 10, flexWrap: "wrap" },
  sel: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 8, padding: "7px 12px", color: "#e4e8ea", fontSize: 12, outline: "none", fontFamily: "inherit" },
  kpis: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 },
  kpi: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: "14px 16px" },
  kpiLabel: { fontSize: 11, color: "#9aa3aa", fontWeight: 600, letterSpacing: ".04em", textTransform: "uppercase" },
  kpiVal: { fontSize: 24, fontWeight: 700, color: "#e4e8ea", marginTop: 4 },
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: "14px 16px" },
  cardTitle: { fontSize: 13, fontWeight: 600, color: "#e4e8ea", marginBottom: 12 },
  empty: { padding: 20, textAlign: "center", color: "#9aa3aa", fontSize: 12 },
  th: { textAlign: "left", fontSize: 10, color: "#9aa3aa", fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", padding: "8px 10px", borderBottom: "1px solid #24282c", whiteSpace: "nowrap" },
  td: { padding: "9px 10px", borderBottom: "1px solid #15181a", fontSize: 12, color: "#c8ced2", whiteSpace: "nowrap" },
  dot: { width: 9, height: 9, borderRadius: 3, display: "inline-block" }
};

export default function OFSMetrics(props) {
  var cS = useState(props.country || "All");
  var country = cS[0];
  var setCountry = cS[1];
  var yS = useState("All");
  var year = yS[0];
  var setYear = yS[1];

  var countries = useMemo(function () {
    return uniqSorted(OFS_WELLS.map(function (w) { return w.country; }).concat(PROJECTS.map(function (p) { return p.country; })));
  }, []);
  var years = useMemo(function () {
    return uniqSorted(OFS_WELLS.map(function (w) { return w.year; }));
  }, []);

  var wells = useMemo(function () {
    return OFS_WELLS.filter(function (w) {
      return (country === "All" || w.country === country) && (year === "All" || String(w.year) === year);
    }).sort(function (a, b) { return b.year - a.year; });
  }, [country, year]);

  var operators = uniqSorted(wells.map(function (w) { return w.operator; })).length;
  var projects = PROJECTS.filter(function (p) { return country === "All" || p.country === country; });
  var priced = projects.filter(function (p) { return p.capex; }).sort(function (a, b) { return b.capex - a.capex; });
  var unpriced = projects.filter(function (p) { return !p.capex; });
  var most = priced.length ? priced[0].capex : 1;
  var total = function (stage) { return priced.reduce(function (t, p) { return t + (p.stage === stage ? p.capex : 0); }, 0); };
  var money = function (v) { return v ? "$" + v.toFixed(1) + "bn" : "–"; };

  return (
    <div style={ST.wrap}>
      <div style={ST.banner}>
        Well names, operators and years come from widely reported discoveries (verify before relying on them).
        Project costs are announced or reported figures, each with its source.
      </div>

      <div style={ST.filters}>
        <select value={country} onChange={function (e) { setCountry(e.target.value); }} style={ST.sel}>
          <option value="All">All Countries</option>
          {countries.map(function (c) { return <option key={c} value={c}>{c}</option>; })}
        </select>
        <select value={year} onChange={function (e) { setYear(e.target.value); }} style={ST.sel}>
          <option value="All">All Years</option>
          {years.map(function (y) { return <option key={y} value={String(y)}>{y}</option>; })}
        </select>
      </div>

      <div className="g-kpis" style={ST.kpis}>
        <div style={ST.kpi}><div style={ST.kpiLabel}>Wells</div><div style={ST.kpiVal}>{wells.length}</div></div>
        <div style={ST.kpi}><div style={ST.kpiLabel}>Operators</div><div style={ST.kpiVal}>{operators}</div></div>
        <div style={ST.kpi}><div style={ST.kpiLabel}>Cost, approved</div><div style={ST.kpiVal}>{money(total("Being built") + total("Approved"))}</div></div>
        <div style={ST.kpi}><div style={ST.kpiLabel}>Cost, not approved</div><div style={ST.kpiVal}>{money(total("Not approved"))}</div></div>
      </div>

      <div style={ST.card}>
        <div style={ST.cardTitle}>What the large projects cost to build</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginBottom: 12 }}>{Object.keys(STAGE_CLR).map(function (k) { return <span key={k} style={{ fontSize: 12, color: "#9aa3aa" }}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: STAGE_CLR[k], marginRight: 6 }} />{k}</span>; })}</div>
        {projects.length === 0 && <div style={ST.empty}>No large projects tracked in {country}. The Lab's Development plans tab covers Kenya's Lokichar project.</div>}
        {priced.map(function (p) {
          return (
            <div key={p.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, marginBottom: 4 }}><span style={{ color: "#c8ced2" }}>{p.name}, {p.country}</span><b style={{ color: "#e4e8ea", whiteSpace: "nowrap" }}>${p.capex}bn</b></div>
              <div style={{ height: 10, borderRadius: 5, width: (p.capex / most) * 100 + "%", background: STAGE_CLR[p.stage] }}></div>
              <div style={{ fontSize: 12, color: "#9aa3aa", marginTop: 5, lineHeight: 1.5 }}>{p.note} <a href={"/site/project-" + p.id} style={{ color: "#34d399" }}>Walk a practice site</a>. <a href={(p.sources.find(function (q) { return /cost/i.test(q[0]); }) || p.sources[0])[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>Cost source</a></div>
            </div>
          );
        })}
        {unpriced.length > 0 && <div style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.5 }}>No published cost: {unpriced.map(function (p) { return p.name; }).join("; ")}.</div>}
        <div style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.5, marginTop: 8 }}>These are totals to build, not money already spent. The year filter applies to wells only. Yearly spending by company is not published for these countries in a form we can check, so none is shown.</div>
      </div>

      <div style={ST.card}>
        <div style={ST.cardTitle}>Wells</div>
        {wells.length === 0 ? (
          <div style={ST.empty}>No wells for this filter.</div>
        ) : (
          <div className="g-tw" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={ST.th}>Well</th>
                  <th style={ST.th}>Country</th>
                  <th style={ST.th}>Basin</th>
                  <th style={ST.th}>Operator</th>
                  <th style={ST.th}>Year</th>
                  <th style={ST.th}>Type</th>
                  <th style={ST.th}>Result</th>
                </tr>
              </thead>
              <tbody>
                {wells.map(function (w) {
                  return (
                    <tr key={w.id}>
                      <td style={Object.assign({}, ST.td, { color: "#e4e8ea", fontWeight: 600 })}>{w.name}</td>
                      <td style={ST.td}>{w.country}</td>
                      <td style={ST.td}>{w.basin}</td>
                      <td style={ST.td}>{w.operator}</td>
                      <td style={ST.td}>{w.year}</td>
                      <td style={ST.td}>{w.type}</td>
                      <td style={Object.assign({}, ST.td, { color: w.result.indexOf("Oil") >= 0 ? "#fbbf24" : "#34d399" })}>{w.result}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <WellResults />
      <TanzaniaBlock2 />
      <RovumaDiscoveries />
    </div>
  );
}
