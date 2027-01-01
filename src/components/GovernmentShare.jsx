// How each project's money divides between the government and the companies, under published contract terms.
import { useState, useMemo } from "react";
import { ST, Row } from "./WellPlanner";
import { Cash, Table, bn, RED, GREEN } from "./PlanCharts";
import { TERMS, MATCH_TEXT } from "../data/terms";
import { assessTerms } from "../forecast/terms";
import Fresh from "./Fresh";
import { priceRisk, PRICE } from "../forecast/prices";
import { MMBTU_PER_TONNE } from "../forecast/projects";

var GOV = "#fbbf24", CO = "#60a5fa", MATCH_CLR = { signed: GREEN, older: "#fbbf24", "stand-in": "#fb923c" };

export default function GovernmentShare(props) {
  var v = props.v, os = useState("albert");
  var rows = useMemo(function () { return props.rows.map(function (x) { return { p: x.p, t: TERMS[x.p.id], r: assessTerms(x.p, x.r.profile, v, TERMS[x.p.id], MMBTU_PER_TONNE) }; }).filter(function (x) { return x.r; }); }, [props.rows, v]);
  var o = rows.find(function (x) { return x.p.id === os[0]; }), r = o.r, first = o.p.start + v.delay - v.build, years = r.company.map(function (_, i) { return first + i; }), n = Math.min(years.length, 30);
  var ms = useState(1), ahead = o.p.start ? Math.max(1, o.p.start + v.delay - 2026) : 1, base = PRICE[o.p.kind === "lng" ? "lng" : "oil"];
  var risk = useMemo(function () { return priceRisk(o.p, props.rows.find(function (x) { return x.p.id === o.p.id; }).r.profile, v, o.t, MMBTU_PER_TONNE, { ahead: ahead, move: { shock: base.shock * ms[0], half: base.half } }); }, [o.p.id, props.rows, v, ms[0]]);
  var gov = new Array(v.build).fill(0).concat(r.government), pad = function (a) { return new Array(v.build).fill(0).concat(a); };
  var easy = useMemo(function () { var e = o.t.easier; return e ? assessTerms(o.p, props.rows.find(function (x) { return x.p.id === o.p.id; }).r.profile, v, Object.assign({}, o.t, e), MMBTU_PER_TONNE) : null; }, [o.p.id, props.rows, v]);
  var price = function (x, q) { return q === null ? "–" : x.p.kind === "oil" ? "$" + Math.round(q) : "$" + q.toFixed(1); };
  return (
    <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
      <h2 style={ST.h}>Who gets the money</h2>
      <p style={Object.assign({}, ST.p, { marginBottom: 12 })}>What is left after building and running costs, over each project's life, at the prices you set below. Select a project for its yearly split and contract terms.</p>
      {rows.map(function (x) {
        var on = x.p.id === os[0], g = x.r.take, lost = g === null || x.r.companyTotal <= 0;
        return <button key={x.p.id} aria-pressed={on} onClick={function () { os[1](x.p.id); }} style={{ display: "block", width: "100%", textAlign: "left", background: on ? "#171a1d" : "transparent", border: "1px solid " + (on ? "#34d399" : "#24282c"), borderRadius: 8, padding: "10px 12px", marginBottom: 8, cursor: "pointer", fontFamily: "inherit", color: "#e4e8ea" }}>
          <span style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "2px 12px", fontSize: 13 }}><b>{x.p.name}, {x.p.country}</b><span style={{ color: MATCH_CLR[x.t.match], fontSize: 12 }}>{MATCH_TEXT[x.t.match]}</span></span>
          {lost ? <span style={{ display: "block", fontSize: 13, color: RED, margin: "8px 0 4px" }}>The companies do not earn back their spending at this price.</span> :
            <span style={{ display: "flex", height: 26, borderRadius: 4, overflow: "hidden", margin: "8px 0 6px", fontSize: 12, fontWeight: 700, color: "#08090a" }}><span style={{ width: g * 100 + "%", background: GOV, padding: "5px 8px", whiteSpace: "nowrap", overflow: "hidden" }}>{Math.round(g * 100)}% government</span><span style={{ flex: 1, background: CO, padding: "5px 8px", whiteSpace: "nowrap", overflow: "hidden" }}>{100 - Math.round(g * 100)}%</span></span>}
          <span style={{ fontSize: 12, color: "#9aa3aa" }}>Companies need {price(x, x.r.breakEven)} {x.p.kind === "oil" ? "a barrel" : "per MMBtu"} to earn {Math.round(v.rate * 100)}% a year</span>
        </button>;
      })}
      <h3 style={Object.assign({}, ST.h, { fontSize: 14, marginTop: 18 })}>{o.p.name}: money each year, $ million</h3>
      <Cash years={years.slice(0, n)} parts={[{ name: "Government", color: GOV, values: gov.slice(0, n) }, { name: "Companies", color: CO, values: r.company.slice(0, n) }]} label={"Yearly money to government and companies from " + o.p.name} />
      <Table head={["Year", "Royalty", "Share of profit", "Tax", "Government", "Companies"]} rows={years.slice(0, n).map(function (y, i) { return [y, pad(r.royalty)[i], pad(r.profit)[i], pad(r.tax)[i], gov[i], r.company[i]].map(function (q, k) { return k ? Math.round(q / 1e6).toLocaleString() : q; }); })} />
      <div style={{ marginTop: 14, padding: 12, background: "#08090a", border: "1px solid #24282c", borderRadius: 8 }}>
        <Row k="Terms used">{o.t.label}</Row>
        <Row k="Government, whole life" c={GOV}>{bn(r.governmentTotal)}</Row>
        <Row k="Companies, whole life" c={r.companyTotal < 0 ? RED : CO}>{bn(r.companyTotal)}</Row>
        <Row k={"Value to companies at " + Math.round(v.rate * 100) + "%, from the start of building"} c={r.companyValue < 0 ? RED : GREEN}>{bn(r.companyValue)}</Row>
        {easy && easy.take !== null && <Row k={o.t.easier.label}>{Math.round(easy.take * 100)}% to government, companies need {price(o, easy.breakEven)}</Row>}
        {risk && <div style={{ borderTop: "1px solid #24282c", marginTop: 10, paddingTop: 10 }}>
          <h4 style={{ fontSize: 13, fontWeight: 700, color: "#f4f6f7", marginBottom: 6 }}>If prices move, value to companies</h4>
          <Row k="Low case (1 in 10 is worse)" c={risk.company.low < 0 ? RED : GREEN}>{bn(risk.company.low)}</Row>
          <Row k="Middle case" c={risk.company.mid < 0 ? RED : GREEN}>{bn(risk.company.mid)}</Row>
          <Row k="High case (1 in 10 is better)" c={risk.company.high < 0 ? RED : GREEN}>{bn(risk.company.high)}</Row>
          <Row k={"Paths that miss " + Math.round(v.rate * 100) + "% a year"}>{Math.round(risk.loss * 100)}%</Row>
          <label style={{ display: "block", fontSize: 12, color: "#9aa3aa", marginTop: 8 }}>Typical yearly price surprise: <b style={{ color: "#e4e8ea" }}>{Math.round(base.shock * ms[0] * 100)}%</b><input type="range" min="0" max="2" step="0.25" value={ms[0]} onChange={function (e) { ms[1](+e.target.value); }} style={{ width: "100%", display: "block" }} /></label>
          <p style={Object.assign({}, ST.dim, { marginTop: 6 })}>{risk.runs} price paths around the price you set. The starting size of the swings comes from real yearly prices since 1986 (World Bank, CC BY 4.0). Only the price moves here: cost, delay and output risk would widen the range.</p>
        </div>}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>{o.t.note} {o.t.stake}</p>
        <p style={Object.assign({}, ST.dim, { marginTop: 6 })}>{o.t.sources.map(function (q, i) { return <span key={q[1]}>{i ? " · " : "Sources: "}<a href={q[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{q[0]}</a></span>; })}</p>
      </div>
      <p style={Object.assign({}, ST.dim, { marginTop: 10 })}><Fresh of="terms" /> The method was checked against a Mozambican study of Coral South, the plant Coral North copies. With that study's inputs and running costs rising 3% a year, this method gives the government $4.10 billion; the study says $4.03 billion. The other contracts have no public worked example to check against. Bonuses, loans, training fees and state company stakes are left out. Venus and Bonga South West are missing because no usable cost is published, Baleine because no barrel count or start date is, and Tanzania LNG because its contract is not signed.</p>
    </section>
  );
}
