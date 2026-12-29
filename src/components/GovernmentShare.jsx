// How each project's money divides between the government and the companies, under published contract terms.
import { useState, useMemo } from "react";
import { ST, Row } from "./WellPlanner";
import { Cash, Table, bn, RED, GREEN } from "./PlanCharts";
import { TERMS, MATCH_TEXT } from "../data/terms";
import { assessTerms } from "../forecast/terms";
import { MMBTU_PER_TONNE } from "../forecast/projects";

var GOV = "#fbbf24", CO = "#60a5fa", MATCH_CLR = { signed: GREEN, older: "#fbbf24", "stand-in": "#fb923c" };

export default function GovernmentShare(props) {
  var v = props.v, os = useState("albert");
  var rows = useMemo(function () { return props.rows.map(function (x) { return { p: x.p, t: TERMS[x.p.id], r: assessTerms(x.p, x.r.profile, v, TERMS[x.p.id], MMBTU_PER_TONNE) }; }).filter(function (x) { return x.r; }); }, [props.rows, v]);
  var o = rows.find(function (x) { return x.p.id === os[0]; }), r = o.r, first = o.p.start + v.delay - v.build, years = r.company.map(function (_, i) { return first + i; }), n = Math.min(years.length, 30);
  var gov = new Array(v.build).fill(0).concat(r.government), pad = function (a) { return new Array(v.build).fill(0).concat(a); };
  var price = function (x, q) { return q === null ? "–" : x.p.kind === "oil" ? "$" + Math.round(q) : "$" + q.toFixed(1); };
  return (
    <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
      <h2 style={ST.h}>Who gets the money</h2>
      <p style={Object.assign({}, ST.p, { marginBottom: 12 })}>What is left after building and running costs, over each project's life, at the prices you set below. Select a project for its yearly split and contract terms.</p>
      {rows.map(function (x) {
        var on = x.p.id === os[0], g = x.r.take, lost = g === null || x.r.companyTotal <= 0;
        return <button key={x.p.id} aria-pressed={on} onClick={function () { os[1](x.p.id); }} style={{ display: "block", width: "100%", textAlign: "left", background: on ? "#111b2e" : "transparent", border: "1px solid " + (on ? "#34d399" : "#1a2338"), borderRadius: 8, padding: "10px 12px", marginBottom: 8, cursor: "pointer", fontFamily: "inherit", color: "#e2e8f0" }}>
          <span style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "2px 12px", fontSize: 13 }}><b>{x.p.name}, {x.p.country}</b><span style={{ color: MATCH_CLR[x.t.match], fontSize: 12 }}>{MATCH_TEXT[x.t.match]}</span></span>
          {lost ? <span style={{ display: "block", fontSize: 13, color: RED, margin: "8px 0 4px" }}>The companies do not earn back their spending at this price.</span> :
            <span style={{ display: "flex", height: 26, borderRadius: 4, overflow: "hidden", margin: "8px 0 6px", fontSize: 12, fontWeight: 700, color: "#080e1a" }}><span style={{ width: g * 100 + "%", background: GOV, padding: "5px 8px", whiteSpace: "nowrap", overflow: "hidden" }}>{Math.round(g * 100)}% government</span><span style={{ flex: 1, background: CO, padding: "5px 8px", whiteSpace: "nowrap", overflow: "hidden" }}>{100 - Math.round(g * 100)}%</span></span>}
          <span style={{ fontSize: 12, color: "#94a3b8" }}>Companies need {price(x, x.r.breakEven)} {x.p.kind === "oil" ? "a barrel" : "per MMBtu"} to earn {Math.round(v.rate * 100)}% a year</span>
        </button>;
      })}
      <h3 style={Object.assign({}, ST.h, { fontSize: 14, marginTop: 18 })}>{o.p.name}: money each year, $ million</h3>
      <Cash years={years.slice(0, n)} parts={[{ name: "Government", color: GOV, values: gov.slice(0, n) }, { name: "Companies", color: CO, values: r.company.slice(0, n) }]} label={"Yearly money to government and companies from " + o.p.name} />
      <Table head={["Year", "Royalty", "Share of profit", "Tax", "Government", "Companies"]} rows={years.slice(0, n).map(function (y, i) { return [y, pad(r.royalty)[i], pad(r.profit)[i], pad(r.tax)[i], gov[i], r.company[i]].map(function (q, k) { return k ? Math.round(q / 1e6).toLocaleString() : q; }); })} />
      <div style={{ marginTop: 14, padding: 12, background: "#080e1a", border: "1px solid #1a2338", borderRadius: 8 }}>
        <Row k="Terms used">{o.t.label}</Row>
        <Row k="Government, whole life" c={GOV}>{bn(r.governmentTotal)}</Row>
        <Row k="Companies, whole life" c={r.companyTotal < 0 ? RED : CO}>{bn(r.companyTotal)}</Row>
        <Row k={"Value to companies at " + Math.round(v.rate * 100) + "%, from the start of building"} c={r.companyValue < 0 ? RED : GREEN}>{bn(r.companyValue)}</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>{o.t.note} {o.t.stake}</p>
        <p style={Object.assign({}, ST.dim, { marginTop: 6 })}>{o.t.sources.map(function (q, i) { return <span key={q[1]}>{i ? " · " : "Sources: "}<a href={q[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{q[0]}</a></span>; })}</p>
      </div>
      <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Checked against a Mozambican study of Coral South, the plant Coral North copies. With that study's inputs and running costs rising 3% a year, this method gives the government $4.10 billion; the study says $4.03 billion. The other contracts have no public worked example to check against. Bonuses, loans, training fees and state company stakes are left out. Venus, Bonga South West and Baleine are missing because no cost is published, and Tanzania LNG because its contract is not signed.</p>
    </section>
  );
}
