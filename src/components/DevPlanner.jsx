import { useState, useEffect, useMemo, useRef } from "react";
import { ST, Num, Grid, Row, MeshMap, buildMesh, sig } from "./WellPlanner";
import { midland, lokichar, lokicharMoney, midlandMoney } from "../forecast/scenarios";
import { yearly, rigsNeeded } from "../forecast/devplan";
import { LOKICHAR as L } from "../data/lokicharPlan";

var n0 = function (v) { return Math.round(v).toLocaleString(); };
var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
var pct = function (v) { return (v >= 0 ? "+" : "") + Math.round(v * 100) + "%"; };
var COLS = "repeat(auto-fit,minmax(min(100%,400px),1fr))";

// Stacked yearly bars, barrels a day. parts: [{name, color, values}], line: optional {name, values}.
function Bars(props) {
  // Drawn at the real width so labels stay 12 px on a phone and on a desktop.
  var box = useRef(null), ws = useState(700);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var years = props.years, W = ws[0], H = W < 500 ? 220 : 320, l = 44, b = 22, t = 10, w = (W - l) / years.length;
  var tops = years.map(function (y, i) { return Math.max(sum(props.parts.map(function (p) { return p.values[i] || 0; })), props.line && props.line.values[i] || 0); });
  var max = Math.max.apply(null, tops.concat([1])), p10 = Math.pow(10, Math.floor(Math.log10(max))), step = [1, 2, 5, 10].map(function (k) { return k * p10 / 4; }).find(function (s) { return max / s <= 5; }) || p10 * 2.5;
  var top = Math.ceil(max / step) * step, Y = function (v) { return t + (H - t - b) * (1 - v / top); }, every = Math.ceil(years.length / Math.max(4, Math.min(13, Math.floor((W - l) / 50)))), ticks = [];
  for (var v = 0; v <= top + 1; v += step) ticks.push(v);
  return (
    <div ref={box}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginBottom: 8 }}>
        {props.parts.map(function (p) { return <span key={p.name} style={{ fontSize: 12, color: "#cbd5e1" }}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: p.color, marginRight: 6 }} />{p.name}</span>; })}
        {props.line && <span style={{ fontSize: 12, color: "#cbd5e1" }}><i style={{ display: "inline-block", width: 14, height: 3, background: "#fff", marginRight: 6, verticalAlign: "middle" }} />{props.line.name}</span>}
      </div>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={props.label} style={{ width: "100%", height: "auto", display: "block" }}>
        {ticks.map(function (v) { return <g key={v}><line x1={l} x2={W} y1={Y(v)} y2={Y(v)} stroke="#1a2338" /><text x={l - 6} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">{v >= 1000 ? (v / 1000).toLocaleString() + "k" : v}</text></g>; })}
        {years.map(function (y, i) {
          var at = 0;
          return <g key={y}><title>{y + ": " + n0(sum(props.parts.map(function (p) { return p.values[i] || 0; }))) + " barrels a day"}</title>
            {props.parts.map(function (p) { var q = p.values[i] || 0, y1 = Y(at + q), h = Y(at) - y1; at += q; return h > 0 ? <rect key={p.name} x={l + i * w + 1.5} y={y1} width={Math.max(1, w - 3)} height={h} fill={p.color} /> : null; })}
            {props.line && props.line.values[i] ? <line x1={l + i * w} x2={l + (i + 1) * w} y1={Y(props.line.values[i])} y2={Y(props.line.values[i])} stroke="#fff" strokeWidth="3" /> : null}
            {i % every === 0 && <text x={l + (i + 0.5) * w} y={H - 6} textAnchor="middle" fontSize="12" fill="#94a3b8">{y}</text>}
          </g>;
        })}
      </svg>
    </div>
  );
}

function Table(props) {
  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ cursor: "pointer", fontSize: 13, color: "#cbd5e1" }}>Year by year</summary>
      <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8, fontSize: 12, color: "#cbd5e1" }}>
        <thead><tr style={{ color: "#94a3b8" }}>{props.head.map(function (h, i) { return <th key={h} style={{ textAlign: i ? "right" : "left", padding: "4px 6px 4px 0" }}>{h}</th>; })}</tr></thead>
        <tbody>{props.rows.map(function (r) { return <tr key={r[0]} style={{ borderTop: "1px solid #111a2c" }}>{r.map(function (c, i) { return <td key={i} style={{ textAlign: i ? "right" : "left", padding: "4px 6px 4px 0" }}>{c}</td>; })}</tr>; })}</tbody>
      </table></div>
    </details>
  );
}

function Slide(props) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}><span>{props.label}</span><b style={{ color: "#e2e8f0" }}>{props.show}</b></span>
      <input type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={function (e) { props.set(+e.target.value); }} style={{ width: "100%", accentColor: "#34d399", minHeight: 28 }} />
    </label>
  );
}

var bn = function (v) { var a = Math.abs(v); return (v < 0 ? "-$" : "$") + (a >= 1e9 ? (a / 1e9).toFixed(2) + " billion" : Math.round(a / 1e6) + " million"); };
var RED = "#f87171", GREEN = "#34d399";

// Yearly money, side by side, above and below a zero line. parts: [{name, color, values in dollars}].
function Cash(props) {
  var box = useRef(null), ws = useState(700);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var W = ws[0], H = W < 500 ? 220 : 280, l = 52, b = 22, t = 10, n = props.years.length, w = (W - l) / n, all = props.parts.reduce(function (a, p) { return a.concat(p.values); }, [0]).map(function (v) { return v / 1e6; });
  var hi = Math.max.apply(null, all), lo = Math.min.apply(null, all), span = Math.max(1, hi - lo), p10 = Math.pow(10, Math.floor(Math.log10(span))), step = [0.2, 0.5, 1, 2, 5].map(function (k) { return k * p10; }).find(function (s) { return span / s <= 6; }) || p10;
  var top = Math.ceil(hi / step) * step, bot = Math.floor(lo / step) * step; if (top === bot) top += step;
  var Y = function (v) { return t + (H - t - b) * (top - v) / (top - bot); }, every = Math.ceil(n / Math.max(4, Math.min(13, Math.floor((W - l) / 50)))), ticks = [], bw = Math.max(1, (w - 3) / props.parts.length);
  for (var v = bot; v <= top + step / 2; v += step) ticks.push(v);
  return (
    <div ref={box}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginBottom: 8 }}>{props.parts.map(function (p) { return <span key={p.name} style={{ fontSize: 12, color: "#cbd5e1" }}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: p.color, marginRight: 6 }} />{p.name}</span>; })}</div>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={props.label} style={{ width: "100%", height: "auto", display: "block" }}>
        {ticks.map(function (v) { var zero = Math.abs(v) < step / 1000; return <g key={v}><line x1={l} x2={W} y1={Y(v)} y2={Y(v)} stroke={zero ? "#94a3b8" : "#1a2338"} /><text x={l - 6} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">{zero ? "0" : Number(v.toFixed(6)).toLocaleString()}</text></g>; })}
        {props.years.map(function (y, i) {
          return <g key={y}><title>{y + ": " + props.parts.map(function (p) { return p.name + " " + bn(p.values[i]); }).join(", ")}</title>
            {props.parts.map(function (p, j) { var q = p.values[i] / 1e6; return <rect key={p.name} x={l + i * w + 1.5 + j * bw} y={Y(Math.max(q, 0))} width={bw} height={Math.abs(Y(0) - Y(q))} fill={p.color} />; })}
            {i % every === 0 && <text x={l + (i + 0.5) * w} y={H - 6} textAnchor="middle" fontSize="12" fill="#94a3b8">{y}</text>}
          </g>;
        })}
      </svg>
    </div>
  );
}

// ---------- Lokichar ----------
var FIELD_COLORS = ["#34d399", "#60a5fa", "#fbbf24", "#f472b6", "#a78bfa", "#fb923c", "#22d3ee"];
var MONEY = { price: L.money.price, transport: L.money.transport, pastCosts: L.money.pastCosts, terms: "approved", wellCost: 1, rate: 0.1 };
var PLAN = { size: 1, pace: 1, slip: 0, cap2: L.capPhase2 };
function LokicharMoney(props) {
  var s = useState(MONEY), v = s[0], run = props.run, plan = props.plan;
  var set = function (k) { return function (x) { s[1](Object.assign({}, v, { [k]: x })); }; };
  var r = useMemo(function () { return lokicharMoney(run, Object.assign({}, v, { slip: plan.slip, cap2: plan.cap2 })); }, [run, v, plan]);
  var years = r.contractor.map(function (_, i) { return L.firstYear + i; }), gov = sum(r.government), co = sum(r.contractor), wind = sum(r.windfall);
  return (
    <>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>Who gets what, $ million a year</h2>
        <Cash years={years} label={"Yearly cash: companies " + bn(co) + " and government " + bn(gov) + " by 2051"} parts={[{ name: "Companies, after costs", color: "#60a5fa", values: r.contractor }, { name: "Government of Kenya", color: "#fbbf24", values: r.government }]} />
        <Table head={["Year", "Oil sales, $m", "Spending, $m", "Government, $m", "Companies, $m"]} rows={years.map(function (y, i) { return [y, n0(r.revenue[i] / 1e6), n0((r.costs[i] + r.transport[i]) / 1e6), n0(r.government[i] / 1e6), n0(r.contractor[i] / 1e6)]; })} />
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>Prices, costs and contract</h2>
        <Slide label="Oil price (Brent), today's money" show={"$" + v.price + " a barrel"} min={40} max={120} step={1} value={v.price} set={set("price")} />
        <Slide label="Transport to Mombasa" show={"$" + v.transport + " a barrel"} min={5} max={30} step={1} value={v.transport} set={set("transport")} />
        <Slide label="Drilling cost" show={Math.round(v.wellCost * 100) + "% of plan"} min={0.6} max={1.6} step={0.05} value={v.wellCost} set={set("wellCost")} />
        <Slide label="Past spending still to be recovered" show={bn(v.pastCosts)} min={0} max={5e9} step={1e8} value={v.pastCosts} set={set("pastCosts")} />
        <Slide label="Discount rate" show={Math.round(v.rate * 100) + "%"} min={0} max={0.2} step={0.01} value={v.rate} set={set("rate")} />
        <div role="group" aria-label="Contract terms"><span style={ST.lab}>Contract terms</span>
          <div style={{ display: "flex", gap: 6 }}>{[["approved", "Approved in 2026"], ["old", "Before that"]].map(function (t) { var on = v.terms === t[0]; return <button key={t[0]} aria-pressed={on} onClick={function () { set("terms")(t[0]); }} style={{ flex: 1, minHeight: 36, borderRadius: 6, cursor: "pointer", fontFamily: "inherit", fontSize: 13, border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: on ? "#34d399" : "#080e1a", color: on ? "#06281d" : "#cbd5e1" }}>{t[1]}</button>; })}</div>
        </div>
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>The money, 2026 to 2051</h2>
        <Row k="Government of Kenya" c="#fbbf24">{bn(gov)}</Row>
        {wind > 0 && <Row k="of which windfall payments">{bn(wind)}</Row>}
        <Row k="Companies, after all costs" c={co < 0 ? RED : null}>{bn(co)}</Row>
        <Row k={"Companies, value today at " + Math.round(v.rate * 100) + "%"} c={r.npv < 0 ? RED : GREEN}>{bn(r.npv)}</Row>
        <Row k="Companies' yearly return">{r.irr === null ? (co < 0 ? "none, loses money" : "too high to be meaningful") : Math.round(r.irr * 100) + "%"}</Row>
        <Row k="Companies stay ahead from">{r.payback || "not by 2051"}</Row>
        <Row k={"Oil price needed to earn " + Math.round(v.rate * 100) + "%"}>{r.breakEven === null ? "above $300" : "$" + Math.round(r.breakEven) + " a barrel"}</Row>
        {r.unrecovered > 1e6 && <Row k="Costs never recovered by 2051">{bn(r.unrecovered)}</Row>}
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>These follow the drilling controls above. "Companies" includes any share the state company takes; it may take up to 20%. Money already spent before 2026 is not counted as a cost here, only as a claim on future oil.</p>
      </section>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>How far to trust the money</h2>
        <p style={ST.p}>Approved terms let the companies take up to 85% of oil income, after transport, to repay costs; the rest is shared. Before that the limit was 55% or 65%, depending on the block. Kenya's Parliament ratified the change in February 2026. At $60 oil the planner gives the government about the same total as the plan's own table ($0.92 billion).</p>
        <p style={Object.assign({}, ST.p, { marginTop: 8 })}><b>Past spending is the biggest unknown.</b> No audited figure exists. $2.5 billion is our setting: the plan's own totals need at least about $2.2 billion. At $60 oil, setting it to zero more than doubles Kenya's income. Taxes on goods and services, which the new terms remove, are not modelled, so "Before that" is only a comparison of the sharing rules.</p>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Not investment advice. No inflation, loans or price swings. Windfall payments start above about $80 a barrel, our estimate of the $50 trigger from 2007 raised by US prices.</p>
      </section>
    </>
  );
}

function Lokichar() {
  var s = useState(PLAN), v = s[0];
  var set = function (k) { return function (x) { s[1](Object.assign({}, v, { [k]: x })); }; };
  var base = useMemo(function () { return yearly(lokichar(PLAN).total); }, []);
  var r = useMemo(function () { return lokichar(v); }, [v]);
  var tot = yearly(r.total), years = tot.map(function (_, i) { return L.firstYear + i; }), day = function (a) { return a.map(function (q) { return q / 365.25; }); };
  var isPlan = Object.keys(PLAN).every(function (k) { return PLAN[k] === v[k]; });
  var peakWells = Math.max.apply(null, Object.values(r.wellsByYear)), inTime = sum(years.map(function (y) { return r.wellsByYear[y] || 0; }));
  var parts = L.fields.map(function (f, i) { return { name: f.id, color: FIELD_COLORS[i], values: day(yearly(r.byGroup[f.id])) }; });
  var plateau = day(tot).filter(function (q) { return q >= 0.97 * v.cap2; }).length;
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>South Lokichar, Kenya: oil output, barrels a day</h2>
        <Bars years={years} parts={parts} label={"Yearly oil output by field, peaking at " + n0(Math.max.apply(null, day(tot))) + " barrels a day"} line={{ name: "The field plan's own forecast (to 2040)", values: years.map(function (y) { return (L.planOutput[y] || 0) * 1e6 / 365.25; }) }} />
        <Table head={["Year", "New wells", "Barrels a day", "Field plan"]} rows={years.map(function (y, i) { return [y, n0(r.wellsByYear[y] || 0), n0(tot[i] / 365.25), L.planOutput[y] ? n0(L.planOutput[y] * 1e6 / 365.25) : ""]; })} />
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>Change the plan</h2>
        <div role="group" aria-label="Recoverable oil" style={{ marginBottom: 14 }}>
          <span style={ST.lab}>Recoverable oil (the plan's own low, middle and high)</span>
          <div style={{ display: "flex", gap: 6 }}>{["Low", "Middle", "High"].map(function (t, i) { var on = v.size === i; return <button key={t} aria-pressed={on} onClick={function () { set("size")(i); }} style={{ flex: 1, minHeight: 36, borderRadius: 6, cursor: "pointer", fontFamily: "inherit", fontSize: 13, border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: on ? "#34d399" : "#080e1a", color: on ? "#06281d" : "#cbd5e1" }}>{t}</button>; })}</div>
        </div>
        <Slide label="Phase 2 drilling pace" show={Math.round(v.pace * 100) + "% of plan"} min={0.4} max={1.6} step={0.1} value={v.pace} set={set("pace")} />
        <Slide label="Phase 2 starts late by" show={v.slip + (v.slip === 1 ? " year" : " years")} min={0} max={5} step={1} value={v.slip} set={set("slip")} />
        <Slide label="Phase 2 plant limit" show={n0(v.cap2) + " barrels a day"} min={20000} max={100000} step={5000} value={v.cap2} set={set("cap2")} />
        <button disabled={isPlan} onClick={function () { s[1](PLAN); }} style={{ minHeight: 36, padding: "0 14px", borderRadius: 6, border: "1px solid #1e2d45", background: "#111b2e", color: "#cbd5e1", fontFamily: "inherit", fontSize: 13, cursor: isPlan ? "default" : "pointer", opacity: isPlan ? 0.5 : 1 }}>Back to the field plan</button>
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>What it means</h2>
        <Row k="Oil by the end of the licence (2051)" c="#34d399">{n0(sum(tot) / 1e6)} million bbl</Row>
        {!isPlan && <Row k="Compared with the unchanged plan" c={sum(tot) < sum(base) ? "#f87171" : "#34d399"}>{pct(sum(tot) / sum(base) - 1)}</Row>}
        <Row k="Oil by 2040">{n0(sum(tot.slice(0, 15)) / 1e6)} million bbl</Row>
        <Row k="Years at the plant limit">{plateau}</Row>
        <Row k="New wells by 2051">{n0(inTime)}</Row>
        <Row k="Busiest year">{n0(peakWells)} wells, {Math.ceil(rigsNeeded(peakWells, L.daysPerWell))} rigs at {L.daysPerWell} days a well</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Half the wells inject water to push the oil out. The plan expects to need up to {n0(L.waterMakeUp)} barrels of extra water a day in phase 2. It gives no sand volume or crew size, so none is shown.</p>
      </section>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>How far to trust the output</h2>
        <p style={ST.p}>Well counts, drilling years, recoverable oil and plant limits come from the published <a href={L.source} target="_blank" rel="noopener noreferrer" style={{ color: "#34d399" }}>field development plan</a>. How fast wells decline, how long they take to start and how much better the first locations are were not published, so they were set to follow the plan's own yearly output. Unchanged, the planner is within about 13% of the plan in every year from 2027, 1% low by 2040 and 4% high by 2051. That shows it can repeat the plan, not that the plan is right: commercial output only began in December 2026, so there is almost no history to check against. Water handling limits are not modelled.</p>
      </section>
      <LokicharMoney run={r} plan={v} />
    </div>
  );
}

// ---------- Midland ----------
// Share by which real three-year output differed from the forecast in 8 of 10 look-back areas (tools/midland/run5.py).
var BAND = { low: 0.79, high: 1.09 };
function Midland() {
  var ms = useState(null), data = ms[0], es = useState(false);
  var s = useState({ lat: 32.05, lon: -101.95, radius: 5, tvd_ft: 8800, length_ft: 10000, sand: 2000, water: 46, codev: 4, spacing_ft: 880, perYear: 12, maxWells: 60, days: 15, price: 80, extra: 13, royalty: 25, tax: 6, opex: 14.4, perFoot: 550, rate: 10 }), v = s[0];
  function set(k) { return function (x) { if (!isNaN(x)) s[1](Object.assign({}, v, { [k]: x })); }; }
  useEffect(function () {
    var get = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(); return r.json(); }); };
    Promise.all([get("/midland.json"), get("/midland-wells.json")]).then(ms[1]).catch(function () { es[1](true); });
  }, []);
  var depth = Math.round(v.tvd_ft / 250) * 250;
  var mesh = useMemo(function () { return data ? buildMesh(data[0], depth) : null; }, [data, depth]);
  var ok = v.radius >= 2 && v.radius <= 10 && v.length_ft >= 3000 && v.length_ft <= 20000 && v.spacing_ft >= 200 && v.perYear > 0 && v.maxWells >= 1 && v.sand > 0 && v.water > 0 && v.tvd_ft > 0 && v.codev >= 0;
  var r = useMemo(function () { return data && ok ? midland(data[0], data[1], Object.assign({}, v, { firstYear: 2027 }), 2036) : null; }, [data, ok, v]);
  if (es[0]) return <p style={ST.p}>The Midland data could not be loaded. Reload the page to try again.</p>;
  if (!data) return <p style={ST.p}>Loading Midland wells.</p>;

  var chart = null, three = 0;
  if (r && r.first12) {
    var old = yearly(r.existing), add = yearly(r.planned), years = [], hist = [], ex = [], nw = [];
    for (var y = 2017; y <= 2036; y++) { years.push(y); hist.push((r.area.history[y] || 0) / 365.25); ex.push(y >= 2026 ? old[y - 2026] / 365.25 : 0); nw.push(y >= 2026 ? add[y - 2026] / 365.25 : 0); }
    three = sum(old.slice(1, 4)) + sum(add.slice(1, 4));
    var wellsIn = {}; r.perYear.forEach(function (q) { wellsIn[q[0]] = q[1]; });
    chart = <div>
      <Bars years={years} label="Yearly oil output in the area, past and forecast" parts={[{ name: "Reported", color: "#64748b", values: hist }, { name: "Existing wells, forecast", color: "#60a5fa", values: ex }, { name: "New wells", color: "#34d399", values: nw }]} />
      <Table head={["Year", "New wells", "Existing, bbl a day", "New, bbl a day"]} rows={years.filter(function (y) { return y >= 2027; }).map(function (y) { var i = y - 2017; return [y, n0(wellsIn[y] || 0), n0(ex[i]), n0(nw[i])]; })} />
    </div>;
  }
  var money = r && r.wells > 0 && v.price >= 0 && v.royalty >= 0 && v.royalty < 100 && v.tax >= 0 && v.tax < 100 && v.rate >= 0 && v.perFoot >= 0 ? midlandMoney(r, { price: v.price, extra: v.extra, royalty: v.royalty / 100, tax: v.tax / 100, opex: v.opex, perFoot: v.perFoot, rate: v.rate / 100 }, v.length_ft) : null;
  var peak = r && r.perYear ? Math.max.apply(null, r.perYear.map(function (q) { return q[1]; }).concat([0])) : 0;
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>Midland Basin, Texas: oil output in the circle, barrels a day</h2>
        {chart || <p style={Object.assign({}, ST.p, { color: "#fbbf24" })}>{ok ? "Not enough wells near this area and depth to forecast. Pick a coloured part of the map." : "Check the inputs: radius 2 to 10 miles, well length 3,000 to 20,000 ft, spacing at least 200 ft."}</p>}
        {r && r.first12 && <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Texas reports oil by lease, so "reported" and "existing" cover only the {n0(r.area.wells.length)} wells that have a lease to themselves, out of {n0(r.area.count)} horizontals drilled here. Real output today is higher. Reports are complete to June 2026.</p>}
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>Pick the area</h2>
        <MeshMap mesh={mesh} at={v} radius={v.radius} onPick={function (lat, lon) { s[1](Object.assign({}, v, { lat: lat, lon: lon })); }} />
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Brighter means more oil per foot in year one. Select a point to move the circle.</p>
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>Drilling plan from 2027</h2>
        <Grid>
          <Num label="Wells per year" value={v.perYear} set={set("perYear")} /><Num label="Wells in total" value={v.maxWells} set={set("maxWells")} />
          <Num label="Spacing between wells, ft" value={v.spacing_ft} set={set("spacing_ft")} /><Num label="Circle radius, miles" value={v.radius} set={set("radius")} />
          <Num label="Depth, ft" value={v.tvd_ft} set={set("tvd_ft")} /><Num label="Well length, ft" value={v.length_ft} set={set("length_ft")} />
          <Num label="Sand, lb per ft" value={v.sand} set={set("sand")} /><Num label="Water, bbl per ft" value={v.water} set={set("water")} />
          <Num label="Wells fracked together" value={v.codev} set={set("codev")} /><Num label="Rig days per well" value={v.days} set={set("days")} />
        </Grid>
        {r && r.first12 && <div>
          <Row k="Room left at this depth and spacing">{n0(r.room.left)} wells</Row>
          <Row k="Wells in this plan" c={r.wells < v.maxWells ? "#fbbf24" : null}>{n0(r.wells)}{r.wells < v.maxWells ? " (no more room)" : ""}</Row>
          <Row k="Average new well, first 12 months">{sig(r.first12)} bbl</Row>
          {r.wells > 0 && <Row k="New wells, oil by the end of 2036" c="#34d399">{(sum(r.planned) / 1e6).toFixed(1)} million bbl</Row>}
          <Row k="All tracked and new wells, 2027 to 2029">{(three / 1e6).toFixed(1)} million bbl</Row>
          <Row k="Range that held 8 of 10 tests">{(three * BAND.low / 1e6).toFixed(1)} to {(three * BAND.high / 1e6).toFixed(1)} million bbl</Row>
        </div>}
      </section>
      {r && r.wells > 0 && <section style={ST.card}>
        <h2 style={ST.h}>What it takes, busiest year</h2>
        <Row k="Sand">{sig(peak * v.length_ft * v.sand / 2000)} tons</Row>
        <Row k="Water">{sig(peak * v.length_ft * v.water)} bbl</Row>
        <Row k="Drilling rigs">{Math.max(0.1, rigsNeeded(peak, v.days)).toFixed(1)}</Row>
        <Row k="Fracturing crew">about 30 people, day and night</Row>
        <Row k="Sand, whole plan">{sig(r.wells * v.length_ft * v.sand / 2000)} tons</Row>
        <Row k="Water, whole plan">{sig(r.wells * v.length_ft * v.water)} bbl</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Rig days per well is your own assumption. Crew size is a national typical figure for one crew and leaves out trucking, wireline and the rig.</p>
      </section>}
      <section style={ST.card}>
        <h2 style={ST.h}>How far to trust it</h2>
        <p style={ST.p}>Tested by going back to January of 2019 through 2024 and forecasting 5-mile circles with only what was known then, plus the wells later drilled. Over three years the total typically missed by 9% and ran about 6% high. 77% of areas landed within 20%. The test was told how many wells came and their average design, so it checks the forecast, not the drilling plan.</p>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Only the first three years were tested this way, so treat later years as a guide. Closer spacing adds wells without cutting output per well: past wells showed no clear loss down to about 330 ft, and closer than that is untested. The dip in older wells while a neighbour is fractured is left out.</p>
      </section>
      {money && <section style={ST.card}>
        <h2 style={ST.h}>Money, new wells only, $ million a year</h2>
        <Cash years={money.flow.map(function (_, i) { return money.first + i; })} label={"Yearly cash from new wells, " + bn(sum(money.flow)) + " by 2036"} parts={[{ name: "Cash after royalty, taxes, running costs and drilling", color: "#60a5fa", values: money.flow }]} />
        <div style={{ height: 12 }} />
        <Grid>
          <Num label="Oil price, $ a barrel" value={v.price} set={set("price")} /><Num label="Gas and liquids, $ per barrel of oil" value={v.extra} set={set("extra")} />
          <Num label="Well cost, $ per ft" value={v.perFoot} set={set("perFoot")} /><Num label="Running cost, $ per barrel of oil" value={v.opex} set={set("opex")} />
          <Num label="Royalty, %" value={v.royalty} set={set("royalty")} /><Num label="Production taxes, %" value={v.tax} set={set("tax")} /><Num label="Discount rate, %" value={v.rate} set={set("rate")} />
        </Grid>
        <Row k="Cash by the end of 2036">{bn(sum(money.flow))}</Row>
        <Row k={"Value today at " + v.rate + "%"} c={money.npv < 0 ? RED : GREEN}>{bn(money.npv)}</Row>
        <Row k={"Oil price needed to earn " + v.rate + "%"}>{money.breakEven === null ? "outside $10 to $300" : "$" + Math.round(money.breakEven) + " a barrel"}</Row>
        <Row k="Drilling spend">{bn(r.wells * v.perFoot * v.length_ft)}</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Well cost, running cost, taxes and gas income are what Diamondback Energy, a large and low-cost Midland operator, reported for 2026. Smaller operators pay more. Gas and liquids income was measured with oil near $87 and would be lower with cheap oil. The royalty is an example. Land, offices and income tax are left out, and the oil forecast has run about 6% high, so read these as optimistic. Not investment advice.</p>
      </section>}
    </div>
  );
}

export default function DevPlanner() {
  var s = useState("lok"), at = s[0];
  return (
    <div>
      <p style={Object.assign({}, ST.p, { marginBottom: 10 })}>See how many wells, when, and what they add up to.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {[["lok", "South Lokichar, Kenya"], ["mid", "Midland, Texas"]].map(function (t) { var on = at === t[0]; return <button key={t[0]} aria-pressed={on} onClick={function () { s[1](t[0]); }} style={{ minHeight: 36, padding: "0 12px", borderRadius: 6, fontSize: 13, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: "#0c1322", color: on ? "#34d399" : "#cbd5e1" }}>{t[1]}</button>; })}
      </div>
      {at === "lok" ? <Lokichar /> : <Midland />}
    </div>
  );
}
