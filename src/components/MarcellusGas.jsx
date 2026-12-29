// Marcellus gas wells: a map of every producing horizontal, a first-year gas forecast from the wells around a point,
// and what the public records can and cannot say in each state.
import { useState, useEffect, useMemo, useRef } from "react";
import { ST, Num, Grid, Row } from "./WellPlanner";
import { Slide, COLS, n0 } from "./PlanCharts";
import * as M from "../forecast/marcellus";
import { monthLabel } from "../forecast/section";

var PLACES = [["Washington County, PA", 40.1, -80.3], ["Susquehanna County, PA", 41.75, -75.85], ["Lycoming County, PA", 41.35, -77.1], ["Doddridge County, WV", 39.3, -80.75], ["Monroe County, OH", 39.72, -80.93]];
var TOWNS = [["Pittsburgh", 40.44, -80.0], ["Williamsport", 41.24, -77.0], ["Scranton", 41.41, -75.66], ["Morgantown", 39.63, -79.96], ["Clarksburg", 39.28, -80.34], ["Wheeling", 40.06, -80.72]];
var BINS = [[1500, "#3b6fb6", "Under 1.5 billion cubic feet"], [3000, "#34b89a", "1.5 to 3"], [5000, "#d7c94a", "3 to 5"], [Infinity, "#fb923c", "Over 5"]];
var GREY = "#7b8aa3", bcf = function (v) { return (v / 1000).toFixed(v < 10000 ? 1 : 0); };
var BOX = { la0: 38.4, la1: 42.2, lo0: -81.6, lo1: -75.2 };

function Map(props) {
  var ref = useRef(null), d = props.d, p0 = M.toXY(d, BOX.la0, BOX.lo0), p1 = M.toXY(d, BOX.la1, BOX.lo1), w = 760, k = w / (p1[0] - p0[0]), h = Math.round((p1[1] - p0[1]) * k);
  useEffect(function () {
    var c = ref.current.getContext("2d"), X = function (x) { return (x - p0[0]) * k; }, Y = function (y) { return h - (y - p0[1]) * k; };
    c.fillStyle = "#080e1a"; c.fillRect(0, 0, w, h);
    props.wells.forEach(function (q) { c.fillStyle = q.gas ? BINS.find(function (b) { return q.gas < b[0]; })[1] : GREY; c.globalAlpha = q.gas ? 0.85 : 0.4; c.fillRect(X(q.x) - 1.3, Y(q.y) - 1.3, 2.6, 2.6); });
    c.globalAlpha = 1; c.font = "600 15px Inter, sans-serif";
    TOWNS.forEach(function (t) { var q = M.toXY(d, t[1], t[2]); c.fillStyle = "#fff"; c.fillRect(X(q[0]) - 2, Y(q[1]) - 2, 5, 5); var end = X(q[0]) > w - 110, tx = X(q[0]) + (end ? -6 : 8); c.textAlign = end ? "right" : "left"; c.strokeStyle = "#080e1a"; c.lineWidth = 4; c.strokeText(t[0], tx, Y(q[1]) + 5); c.fillText(t[0], tx, Y(q[1]) + 5); });
    if (!isNaN(props.at.lat) && !isNaN(props.at.lon)) { var s = M.toXY(d, props.at.lat, props.at.lon); c.beginPath(); c.arc(X(s[0]), Y(s[1]), 9, 0, 7); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke(); }
  });
  return <canvas ref={ref} width={w} height={h} role="img" aria-label="Map of Marcellus gas wells coloured by first-year gas. Select a point to move the planned well." style={{ width: "100%", height: "auto", borderRadius: 8, cursor: "crosshair", display: "block" }}
    onClick={function (e) { var r = e.currentTarget.getBoundingClientRect(), z = w / r.width, q = M.toLL(d, (e.clientX - r.left) * z / k + p0[0], (h - (e.clientY - r.top) * z) / k + p0[1]); props.pick(+q[0].toFixed(3), +q[1].toFixed(3)); }} />;
}

export default function MarcellusGas() {
  var ds = useState(null), d = ds[0], es = useState(false), ps = useState({ lat: 40.1, lon: -80.3 }), p = ps[0], ls = useState(12000), len = ls[0];
  useEffect(function () { fetch("/marcellus.json").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(ds[1]).catch(function () { es[1](true); }); }, []);
  var wells = useMemo(function () { return d ? M.read(d) : null; }, [d]);
  var ok = !isNaN(p.lat) && !isNaN(p.lon);
  var r = useMemo(function () {
    if (!wells || !ok) return null; var q = M.toXY(d, p.lat, p.lon);
    return { near: M.nearest(wells, q[0], q[1], 8).filter(function (w) { return w.miles <= 25; }), f: M.forecast(wells, q[0], q[1], { length: len }), depth: M.local(wells, q[0], q[1], "depth"), thick: M.local(wells, q[0], q[1], "thick") };
  }, [wells, p, len]);
  if (es[0]) return <p style={ST.p}>The Marcellus well data could not be loaded. Reload the page to try again.</p>;
  if (!wells) return <p style={ST.p}>Loading 16,961 Marcellus wells.</p>;
  var f = r && r.f, ages = f ? f.near.map(function (w) { return (M.NOW - w.first) / 12; }).sort(function (a, b) { return a - b; }) : [], old = f ? ages[10] : 0, foot = f && f.way === "foot", guess = r && r.depth && r.depth.states.indexOf("PA") >= 0;
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>Marcellus gas wells in Pennsylvania, West Virginia and Ohio</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{PLACES.map(function (q) { var on = p.lat === q[1] && p.lon === q[2]; return <button key={q[0]} onClick={function () { ps[1]({ lat: q[1], lon: q[2] }); }} aria-pressed={on} style={{ background: on ? "#12322b" : "#080e1a", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), color: "#e2e8f0", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }}>{q[0]}</button>; })}</div>
        <Map d={d} wells={wells} at={p} pick={function (lat, lon) { ps[1]({ lat: lat, lon: lon }); }} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}><span style={ST.dim}>Gas in the first year:</span>{BINS.map(function (b) { return <span key={b[2]} style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: b[1], marginRight: 6 }} />{b[2]}</span>; })}<span style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: GREY, marginRight: 6 }} />No first-year figure</span></div>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Planned well</h2>
        <Grid><Num label="Latitude" value={p.lat} set={function (x) { ps[1]({ lat: x, lon: p.lon }); }} /><Num label="Longitude" value={p.lon} set={function (x) { ps[1]({ lat: p.lat, lon: x }); }} /></Grid>
        {foot && <Slide label="Horizontal length" show={n0(len) + " ft"} min={4000} max={20000} step={500} value={len} set={ls[1]} />}
        {!ok ? <p style={ST.p}>Enter a latitude and a longitude.</p> : !f ? <p style={Object.assign({}, ST.p, { color: "#fbbf24" })}>Too few Marcellus wells with a full year of gas near this point for a forecast.</p> : <>
          <Row k="Forecast gas in the first year" c="#34d399">{bcf(f.gas)} billion cubic feet</Row>
          <Row k="Likely range (8 wells in 10)">{bcf(f.low)} to {bcf(f.high)}</Row>
          <Row k="First five years, at the usual decline">about {bcf(f.gas * 2.6)}</Row>
          <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>{foot ? "Based on gas per foot in the 20 nearest wells with a public horizontal length." : "Based on gas per well in the 20 nearest wells. Pennsylvania does not publish horizontal length in this file, so the length cannot be set here and the range is wider."} Newer wells have been getting better, so older neighbours are scaled up by {foot ? 3 : 8}% for each year of age, up to seven years. The forecast is a little cautious: in tests the middle well made about 18% more.{old > 7 ? " The wells here are old: half started more than " + Math.floor(old) + " years ago, so treat this one as weak." : ""}</p>
        </>}
        {r && r.depth && <Row k="Depth of the Marcellus">{guess ? "roughly " : "about "}{n0(Math.round(r.depth.value / 50) * 50)} ft</Row>}
        {r && r.thick && <Row k="Gross thickness on the federal map">about {n0(Math.round(r.thick.value / 25) * 25)} ft</Row>}
        {guess && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Depth here is ground level minus a federal contour map drawn every 1,000 ft, because Pennsylvania's bulk file has no well depths. In West Virginia, where it can be checked, the middle half of horizontal wells sit 30 to 210 ft deeper than that map says.</p>}
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Nearest wells</h2>
        {r && !r.near.length && <p style={ST.p}>No Marcellus wells within 25 miles.</p>}
        {r && r.near.map(function (w) { var u = M.wellUrl(w), t = M.apiLabel(w); return <Row key={t} k={<>{u ? <a href={u} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{t}</a> : t}{", " + (w.op || "operator not listed")}<br /><span style={ST.dim}>{w.first === null ? "No dates in the public file" : "On since " + monthLabel(w.first) + (w.st === "PA" && w.first < 60 ? " or a little later" : "")}{w.len ? ", " + n0(w.len) + " ft horizontal" : ""}</span></>}>{w.miles.toFixed(1)} mi<br /><span style={ST.dim}>{w.gas ? bcf(w.gas) + " bcf year one" : "no first-year figure"}</span></Row>; })}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Distances are between surface locations; a horizontal can run three miles or more from there. West Virginia well numbers open the state survey's record, with any scanned logs.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>How far to trust the forecast</h2>
        <Row k="Where horizontal length is public">typically off by 21%</Row>
        <Row k="Where it is not">typically off by 33%</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Tested by standing at January of 2019, 2021 and 2023, using only wells with a full year on record by then, and forecasting the wells that started in the next two years: 1,314 wells with a length and 3,241 without. Forecasts added up to 14% to 16% less gas than the wells made, because newer wells beat the trend. The yearly scaling was chosen on the same years, so expect a little worse on new ones. Gas only: no price, cost or pipeline limits.</p>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>The five-year figure uses about 8,000 older wells: their first five years made 2.6 times the first year in the middle case, and 2.1 to 3.5 times for eight in ten.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>What each state publishes</h2>
        <Row k="Pennsylvania">12,887 wells, monthly gas to October 2026</Row>
        <Row k="West Virginia">4,013 wells, monthly gas to June 2026</Row>
        <Row k="Ohio">61 wells, locations only</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Ohio's gas comes almost entirely from the deeper Utica shale, so few of its wells are Marcellus. We could not find a working download for its production by well. Pennsylvania's file does not name the rock layer, so some deeper Utica wells are mixed in. Its monthly figures start in 2015, so older wells there have no first-year figure. Sources: Pennsylvania Department of Environmental Protection production and well inventory reports, West Virginia Geological and Economic Survey Marcellus workbook, West Virginia Department of Environmental Protection 2026 file, Ohio Department of Natural Resources well map, all downloaded 29 December 2026. Depth and thickness contours: U.S. Energy Information Administration and Bureau of Economic Geology, served by the National Energy Technology Laboratory.</p>
      </section>
    </div>
  );
}
