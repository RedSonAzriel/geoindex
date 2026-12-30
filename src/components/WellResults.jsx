import { useState, useMemo } from "react";
import { WELLS_KENYA, WELLS_KENYA_SOURCE, LOKICHAR_PLAN } from "../data/wellsKenya";

var OUT_CLR = { Discovery: "#34d399", "Appraisal oil": "#fbbf24", "Appraisal dry": "#9aa3aa", Shows: "#60a5fa", Dry: "#f87171", Unknown: "#9aa3aa" };
var OUTCOMES = ["All", "Discovery", "Appraisal oil", "Appraisal dry", "Shows", "Dry", "Unknown"];

var ST = {
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: "14px 16px" },
  title: { fontSize: 13, fontWeight: 600, color: "#e4e8ea", marginBottom: 4 },
  sub: { fontSize: 11, color: "#9aa3aa", marginBottom: 12, lineHeight: 1.5 },
  sel: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 8, padding: "7px 12px", color: "#e4e8ea", fontSize: 12, outline: "none", fontFamily: "inherit" },
  th: { textAlign: "left", fontSize: 10, color: "#9aa3aa", fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", padding: "8px 10px", borderBottom: "1px solid #24282c", whiteSpace: "nowrap" },
  td: { padding: "8px 10px", borderBottom: "1px solid #15181a", fontSize: 12, color: "#c8ced2", whiteSpace: "nowrap" },
  kpi: { background: "#0b0c0e", border: "1px solid #24282c", borderRadius: 10, padding: "10px 14px", flex: "1 1 130px" }
};

function pct(n, d) {
  return d ? Math.round((n / d) * 100) + "%" : "n/a";
}

export default function WellResults() {
  var bState = useState("All");
  var basin = bState[0];
  var setBasin = bState[1];
  var oState = useState("All");
  var outcome = oState[0];
  var setOutcome = oState[1];

  var basins = useMemo(function () {
    var seen = {};
    WELLS_KENYA.forEach(function (w) { seen[w.basin] = true; });
    return Object.keys(seen).sort();
  }, []);

  var stats = useMemo(function () {
    var by = {};
    WELLS_KENYA.forEach(function (w) {
      var s = by[w.basin] || (by[w.basin] = { basin: w.basin, wells: 0, expl: 0, disc: 0 });
      s.wells++;
      if (w.kind === "Exploration") {
        s.expl++;
        if (w.outcome === "Discovery") s.disc++;
      }
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.expl - a.expl; });
  }, []);

  var totals = stats.reduce(function (t, s) { return { wells: t.wells + s.wells, expl: t.expl + s.expl, disc: t.disc + s.disc }; }, { wells: 0, expl: 0, disc: 0 });

  var rows = WELLS_KENYA.filter(function (w) {
    return (basin === "All" || w.basin === basin) && (outcome === "All" || w.outcome === outcome);
  }).sort(function (a, b) { return b.year - a.year; });

  return (
    <div style={ST.card}>
      <div style={ST.title}>Kenya well record</div>
      <div style={ST.sub}>
        {WELLS_KENYA.length} wells, {WELLS_KENYA_SOURCE.coverage}, from the <a href={WELLS_KENYA_SOURCE.url} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>National Oil Corporation of Kenya well table</a> and, for Lokichar, the <a href={LOKICHAR_PLAN.url} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>2025 field development plan</a>.
        Outcomes are normalised by hand from the source wording, so verify rows before relying on them. Success rate here means exploration wells that found oil or gas, as defined in this table, not commercial success.
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <div style={ST.kpi}><div style={{ fontSize: 10, color: "#9aa3aa", textTransform: "uppercase" }}>Wells</div><div style={{ fontSize: 22, fontWeight: 700, color: "#e4e8ea" }}>{totals.wells}</div></div>
        <div style={ST.kpi}><div style={{ fontSize: 10, color: "#9aa3aa", textTransform: "uppercase" }}>Exploration wells</div><div style={{ fontSize: 22, fontWeight: 700, color: "#e4e8ea" }}>{totals.expl}</div></div>
        <div style={ST.kpi}><div style={{ fontSize: 10, color: "#9aa3aa", textTransform: "uppercase" }}>Discoveries</div><div style={{ fontSize: 22, fontWeight: 700, color: "#34d399" }}>{totals.disc}</div></div>
        <div style={ST.kpi}><div style={{ fontSize: 10, color: "#9aa3aa", textTransform: "uppercase" }}>Exploration success</div><div style={{ fontSize: 22, fontWeight: 700, color: "#fbbf24" }}>{pct(totals.disc, totals.expl)}</div></div>
      </div>

      <div className="g-tw" style={{ overflowX: "auto", marginBottom: 16 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={ST.th}>Basin</th><th style={ST.th}>Wells</th><th style={ST.th}>Exploration</th><th style={ST.th}>Discoveries</th><th style={ST.th}>Success</th></tr></thead>
          <tbody>
            {stats.map(function (s) {
              return (
                <tr key={s.basin}>
                  <td style={Object.assign({}, ST.td, { color: "#e4e8ea", fontWeight: 600 })}>{s.basin}</td>
                  <td style={ST.td}>{s.wells}</td>
                  <td style={ST.td}>{s.expl}</td>
                  <td style={ST.td}>{s.disc}</td>
                  <td style={ST.td}>{pct(s.disc, s.expl)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        <select value={basin} onChange={function (e) { setBasin(e.target.value); }} style={ST.sel}>
          <option value="All" style={{ background: "#121416" }}>All basins</option>
          {basins.map(function (b) { return <option key={b} value={b} style={{ background: "#121416" }}>{b}</option>; })}
        </select>
        <select value={outcome} onChange={function (e) { setOutcome(e.target.value); }} style={ST.sel}>
          {OUTCOMES.map(function (o) { return <option key={o} value={o} style={{ background: "#121416" }}>{o === "All" ? "All outcomes" : o}</option>; })}
        </select>
        <span style={{ fontSize: 11, color: "#9aa3aa", alignSelf: "center" }}>{rows.length} wells</span>
      </div>
      <div className="g-tw" style={{ overflow: "auto", maxHeight: 420 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>{["Well", "Year", "Operator", "Block", "Basin", "Kind", "TD m", "Result (source)", "Outcome"].map(function (h) { return <th key={h} style={ST.th}>{h}</th>; })}</tr>
          </thead>
          <tbody>
            {rows.map(function (w) {
              var c = OUT_CLR[w.outcome] || "#9aa3aa";
              return (
                <tr key={w.id}>
                  <td style={Object.assign({}, ST.td, { color: "#e4e8ea", fontWeight: 600 })}>{w.name}</td>
                  <td style={ST.td}>{w.year}</td>
                  <td style={ST.td}>{w.operator}</td>
                  <td style={ST.td}>{w.block}</td>
                  <td style={ST.td}>{w.basin}</td>
                  <td style={ST.td}>{w.kind}</td>
                  <td style={ST.td}>{w.td_m === null ? "—" : w.td_m.toLocaleString()}</td>
                  <td style={Object.assign({}, ST.td, { whiteSpace: "normal", minWidth: 200 })}>{w.result}</td>
                  <td style={ST.td}><span style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 6, color: c, background: c + "15", border: "1px solid " + c + "30" }}>{w.outcome}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
