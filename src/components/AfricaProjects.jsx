import Fresh from "./Fresh";
import { useState, useMemo } from "react";
import { ST, Row } from "./WellPlanner";
import { Bars, Slide, n0, bn, COLS, RED, GREEN } from "./PlanCharts";
import { PROJECTS } from "../data/projects";
import { assess, onCalendar, LNG_LIFE } from "../forecast/projects";
import { lokichar } from "../forecast/scenarios";
import { yearly } from "../forecast/devplan";
import { LOKICHAR as L } from "../data/lokicharPlan";
import { basinPath } from "../route";
import GovernmentShare from "./GovernmentShare";

var FIRST = 2026, LAST = 2045, YEARS = Array.from({ length: LAST - FIRST + 1 }, function (_, i) { return FIRST + i; });
var OIL_CLR = { lokichar: "#34d399", albert: "#60a5fa", kaminho: "#fbbf24", bonga_north: "#f472b6", venus: "#a78bfa" };
var LNG_CLR = { coral_north: "#22d3ee", moz_lng: "#fb923c", rovuma_lng: "#a78bfa", utm_flng: "#f472b6" };
var START = { oilPrice: 60, oilCost: 12, lngPrice: 9, lngCost: 2.5, rate: 0.1, decline: 0.12, build: 4, delay: 0 };

export default function AfricaProjects() {
  var s = useState(START), v = s[0], os = useState(null), open = os[0];
  var set = function (k) { return function (x) { s[1](Object.assign({}, v, { [k]: x })); }; };
  var rows = useMemo(function () { return PROJECTS.map(function (p) { return { p: p, r: assess(p, v) }; }); }, [v]);
  var kenya = useMemo(function () { return yearly(lokichar({}).total).slice(0, YEARS.length).map(function (q) { return q / 365.25; }); }, []);
  var line = function (x, k) { return onCalendar(x.p, x.r.profile, FIRST, LAST, v.delay).map(function (q) { return q / k; }); };
  var dated = function (kind) { return rows.filter(function (x) { return x.p.kind === kind && x.p.start && x.r.profile; }); };
  var oil = [{ name: "Lokichar (its field plan)", color: OIL_CLR.lokichar, values: kenya }].concat(dated("oil").map(function (x) { return { name: x.p.name.replace(/ \(.*/, ""), color: OIL_CLR[x.p.id], values: line(x, 365.25) }; }));
  var lng = dated("lng").map(function (x) { return { name: x.p.name, color: LNG_CLR[x.p.id], values: line(x, 1e6) }; });
  var cell = { padding: "8px 10px 8px 0", textAlign: "right", whiteSpace: "nowrap" };
  var none = <span style={{ color: "#94a3b8" }}>not published</span>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>New oil on the way, barrels a day</h2>
        <Bars years={YEARS} parts={oil} label="Yearly oil output from new African projects" />
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>{v.delay > 0 ? "All but Lokichar start " + v.delay + (v.delay === 1 ? " year" : " years") + " late. " : ""}Venus is not approved yet. Bonga South West and Baleine phase 3 are missing because no start date is published.</p>
      </section>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>New LNG on the way, million tonnes a year</h2>
        <Bars years={YEARS} parts={lng} label="Yearly LNG output from new African projects" />
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Rovuma LNG is not approved yet. Tanzania LNG has no published start date.</p>
      </section>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>Compare the projects</h2>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, color: "#cbd5e1" }}>
          <thead><tr style={{ color: "#94a3b8", fontSize: 12 }}><th style={{ textAlign: "left", padding: "4px 10px 4px 0" }}>Project</th><th style={cell}>Price needed</th><th style={cell}>Start</th><th style={cell}>Full output</th><th style={cell}>Cost</th><th style={cell}>Most it could cost</th></tr></thead>
          <tbody>{rows.map(function (x) {
            var p = x.p, r = x.r, isOil = p.kind === "oil", on = open === p.id;
            return <tr key={p.id} style={{ borderTop: "1px solid #1a2338", background: on ? "#111b2e" : "transparent" }}>
              <td style={{ padding: "8px 10px 8px 0", minWidth: 140 }}><button aria-expanded={on} onClick={function () { os[1](on ? null : p.id); }} style={{ background: "none", border: "none", padding: 0, color: "#34d399", fontFamily: "inherit", fontSize: 13, textAlign: "left", cursor: "pointer", textDecoration: "underline" }}>{p.name}</button><div style={{ fontSize: 12, color: "#94a3b8" }}>{p.country}, {p.stage.toLowerCase()}</div></td>
              <td style={Object.assign({}, cell, { color: r.breakEven == null ? "#94a3b8" : r.value < 0 ? RED : GREEN, fontWeight: 700 })}>{r.breakEven == null ? "–" : isOil ? "$" + Math.round(r.breakEven) + " a barrel" : "$" + r.breakEven.toFixed(1) + " per MMBtu"}</td>
              <td style={cell}>{p.start ? p.start + v.delay : none}</td>
              <td style={cell}>{isOil ? n0(p.output) + " bbl a day" : p.output + " Mt a year"}</td>
              <td style={cell}>{p.capex ? "$" + p.capex + "bn" : none}</td>
              <td style={cell}>{r.affordable === undefined ? "–" : "$" + (r.affordable / 1e9).toFixed(1) + "bn"}</td>
            </tr>;
          })}</tbody>
        </table></div>
        {open && (function () {
          var x = rows.find(function (q) { return q.p.id === open; }), p = x.p;
          return <div style={{ marginTop: 12, padding: 12, background: "#080e1a", border: "1px solid #1a2338", borderRadius: 8 }}>
            <h3 style={Object.assign({}, ST.h, { fontSize: 14, marginBottom: 6 })}>{p.name}</h3>
            <p style={ST.p}>{p.note}</p>
            {p.recoverable && <Row k="Recoverable">{n0(p.recoverable)} million bbl</Row>}
            {p.transport > 0 && <Row k="Pipeline tariff">${p.transport} a barrel</Row>}
            {x.r.value !== undefined && <Row k={"Left after costs at " + Math.round(v.rate * 100) + "%, counted from the start of building, before any tax or government share"} c={x.r.value < 0 ? RED : GREEN}>{bn(x.r.value)}</Row>}
            <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>{p.sources.map(function (q, i) { return <span key={q[1] + i}>{i > 0 ? " · " : "Sources: "}<a href={q[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{q[0]}</a></span>; })} · <a href={basinPath(p.basin)} style={{ color: "#60a5fa" }}>Open the basin</a></p>
          </div>;
        })()}
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}><Fresh of="projects" /> Select a project for its details and sources. "Price needed" is the price that just earns the discount rate, before royalties, profit shares and taxes, so a company needs more (see the next section). "Most it could cost" is the largest building bill that still earns it at your price. Green means your price is enough.</p>
      </section>
      <GovernmentShare rows={rows} v={v} />
      <section style={ST.card}>
        <h2 style={ST.h}>Your assumptions</h2>
        <Slide label="Oil price" show={"$" + v.oilPrice + " a barrel"} min={30} max={120} step={1} value={v.oilPrice} set={set("oilPrice")} />
        <Slide label="Oil running cost" show={"$" + v.oilCost + " a barrel"} min={4} max={30} step={1} value={v.oilCost} set={set("oilCost")} />
        <Slide label="LNG price" show={"$" + v.lngPrice + " per MMBtu"} min={4} max={20} step={0.5} value={v.lngPrice} set={set("lngPrice")} />
        <Slide label="LNG running cost, wells to ship" show={"$" + v.lngCost + " per MMBtu"} min={1} max={6} step={0.5} value={v.lngCost} set={set("lngCost")} />
        <Slide label="Discount rate" show={Math.round(v.rate * 100) + "%"} min={0} max={0.2} step={0.01} value={v.rate} set={set("rate")} />
        <Slide label="Yearly fall after the peak (oil)" show={Math.round(v.decline * 100) + "%"} min={0.05} max={0.25} step={0.01} value={v.decline} set={set("decline")} />
        <Slide label="All start late by" show={v.delay + (v.delay === 1 ? " year" : " years")} min={0} max={5} step={1} value={v.delay} set={set("delay")} />
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>How far to trust it</h2>
        <p style={ST.p}>Output, barrels, cost and dates are what operators or governments announced, checked in December 2026. African projects often start later and cost more than announced.</p>
        <p style={Object.assign({}, ST.p, { marginTop: 8 })}>Everything under "Your assumptions" is a starting guess, not a published figure. So are four years of building with equal spending each year, two years to reach full output, and {LNG_LIFE} years of LNG at full output. The delay slider moves dates only; it does not add cost.</p>
        <p style={Object.assign({}, ST.p, { marginTop: 8 })}>Use this to compare projects on equal terms, not to value one. Lokichar has its own page with full costs and Kenya's profit split, because its plan is public.</p>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Lokichar's line follows its field plan to {L.endOfLicence}. Not investment advice.</p>
      </section>
    </div>
  );
}
