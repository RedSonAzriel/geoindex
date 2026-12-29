// Marcellus and Utica gas wells: a map of every producing horizontal, a first-year gas forecast from the wells around a point,
// and what the public records can and cannot say in each state.
import { useState, useEffect, useMemo, useRef } from "react";
import { ST, Num, Grid, Row } from "./WellPlanner";
import { Slide, COLS, n0 } from "./PlanCharts";
import * as M from "../forecast/marcellus";
import { monthLabel } from "../forecast/section";

// test: wells tested, typical miss, forecast total against actual, how much the middle well beat the forecast. From tools/us/lookback.mjs.
var PLAYS = {
  marcellus: { name: "Marcellus", places: [["Washington County, PA", 40.1, -80.3], ["Susquehanna County, PA", 41.75, -75.85], ["Lycoming County, PA", 41.35, -77.1], ["Doddridge County, WV", 39.3, -80.75], ["Monroe County, OH", 39.72, -80.93]],
    test: { foot: [1326, 18, 7, 8], well: [3031, 33, 15, 16] }, years: "January of 2019, 2021 and 2023, using only wells with a full year on record by then, and forecasting the wells that started in the next two years" },
  utica: { name: "Utica", places: [["Belmont County, OH", 40.02, -80.95], ["Carroll County, OH", 40.58, -81.08], ["Monroe County, OH", 39.75, -81.0], ["Marshall County, WV", 39.85, -80.65], ["Tioga County, PA", 41.8, -77.4]],
    test: { foot: [526, 21, -2, -6], well: [126, 25, 13, 14] }, years: "January of 2022, 2023 and 2024, using only wells with a full year on record by then, and forecasting the wells that started next, to the end of 2025" }
};
var TOWNS = [["Pittsburgh", 40.44, -80.0], ["Williamsport", 41.24, -77.0], ["Scranton", 41.41, -75.66], ["Morgantown", 39.63, -79.96], ["Clarksburg", 39.28, -80.34], ["Wheeling", 40.06, -80.72]];
var BINS = [[1500, "#3b6fb6", "Under 1.5 billion cubic feet"], [3000, "#34b89a", "1.5 to 3"], [5000, "#d7c94a", "3 to 5"], [Infinity, "#fb923c", "Over 5"]];
var GREY = "#7b8aa3", bcf = function (v) { return (v / 1000).toFixed(v < 10000 ? 1 : 0); };
var BOX = { la0: 38.4, la1: 42.2, lo0: -82.0, lo1: -75.2 };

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
  return <canvas ref={ref} width={w} height={h} role="img" aria-label="Map of gas wells coloured by first-year gas. Select a point to move the planned well." style={{ width: "100%", height: "auto", borderRadius: 8, cursor: "crosshair", display: "block" }}
    onClick={function (e) { var r = e.currentTarget.getBoundingClientRect(), z = w / r.width, q = M.toLL(d, (e.clientX - r.left) * z / k + p0[0], (h - (e.clientY - r.top) * z) / k + p0[1]); props.pick(+q[0].toFixed(3), +q[1].toFixed(3)); }} />;
}

export default function MarcellusGas() {
  var ys = useState("marcellus"), play = ys[0], Q = PLAYS[play], ds = useState({}), d = ds[0][play] || null, es = useState(null), ps = useState({ lat: 40.1, lon: -80.3 }), p = ps[0], ls = useState(12000), len = ls[0];
  useEffect(function () { if (ds[0][play]) return; var live = true; fetch("/" + play + ".json").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (q) { if (live) ds[1](function (o) { return Object.assign({}, o, { [play]: q }); }); }).catch(function () { if (live) es[1](play); }); return function () { live = false; }; }, [play]);
  var wells = useMemo(function () { return d ? M.read(d) : null; }, [d]);
  var ok = !isNaN(p.lat) && !isNaN(p.lon);
  var r = useMemo(function () {
    if (!wells || !ok) return null; var q = M.toXY(d, p.lat, p.lon);
    return { near: M.nearest(wells, q[0], q[1], 8).filter(function (w) { return w.miles <= 25; }), f: M.forecast(wells, q[0], q[1], { length: len, play: play }), depth: M.local(wells, q[0], q[1], "depth"), thick: M.local(wells, q[0], q[1], "thick") };
  }, [wells, p, len]);
  var tabs = <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>{Object.keys(PLAYS).map(function (k) { return <button key={k} aria-pressed={k === play} onClick={function () { ys[1](k); ps[1]({ lat: PLAYS[k].places[0][1], lon: PLAYS[k].places[0][2] }); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 8, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (k === play ? "#34d399" : "#1e2d45"), background: k === play ? "#12322b" : "#080e1a", color: "#e2e8f0" }}>{PLAYS[k].name}</button>; })}</div>;
  if (!wells) return <section style={ST.card}>{tabs}<p style={ST.p}>{es[0] === play ? "The gas well data could not be loaded. Reload the page to try again." : "Loading the gas wells."}</p></section>;
  var count = function (st) { return wells.filter(function (w) { return w.st === st; }).length; }, dated = function (st) { return wells.filter(function (w) { return w.st === st && w.gas; }).length; };
  var f = r && r.f, ages = f ? f.near.map(function (w) { return (M.NOW - w.first) / 12; }).sort(function (a, b) { return a - b; }) : [], old = f ? ages[10] : 0, foot = f && f.way === "foot", guess = r && r.depth && r.depth.states.some(function (x) { return x !== "WV"; });
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>{Q.name} gas wells in Pennsylvania, West Virginia and Ohio</h2>
        {tabs}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{Q.places.map(function (q) { var on = p.lat === q[1] && p.lon === q[2]; return <button key={q[0]} onClick={function () { ps[1]({ lat: q[1], lon: q[2] }); }} aria-pressed={on} style={{ background: on ? "#12322b" : "#080e1a", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), color: "#e2e8f0", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }}>{q[0]}</button>; })}</div>
        <Map d={d} wells={wells} at={p} pick={function (lat, lon) { ps[1]({ lat: lat, lon: lon }); }} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}><span style={ST.dim}>Gas in the first year:</span>{BINS.map(function (b) { return <span key={b[2]} style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: b[1], marginRight: 6 }} />{b[2]}</span>; })}<span style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: GREY, marginRight: 6 }} />No first-year figure</span></div>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Planned well</h2>
        <Grid><Num label="Latitude" value={p.lat} set={function (x) { ps[1]({ lat: x, lon: p.lon }); }} /><Num label="Longitude" value={p.lon} set={function (x) { ps[1]({ lat: p.lat, lon: x }); }} /></Grid>
        {foot && <Slide label="Horizontal length" show={n0(len) + " ft"} min={4000} max={20000} step={500} value={len} set={ls[1]} />}
        {!ok ? <p style={ST.p}>Enter a latitude and a longitude.</p> : !f ? <p style={Object.assign({}, ST.p, { color: "#fbbf24" })}>Too few {Q.name} wells with a full year of gas near this point for a forecast.</p> : <>
          <Row k="Forecast gas in the first year" c="#34d399">{bcf(f.gas)} billion cubic feet</Row>
          <Row k="Likely range (8 wells in 10)">{bcf(f.low)} to {bcf(f.high)}</Row>
          {play === "marcellus" && <Row k="First five years, at the usual decline">about {bcf(f.gas * 2.6)}</Row>}
          <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>{foot ? "Based on gas per foot in the 20 nearest wells with a public horizontal length." : "Based on gas per well in the 20 nearest wells, because most of them are in Pennsylvania. Pennsylvania does not publish horizontal length in this file, so the length cannot be set here and the range is wider."} {M.TREND[play][f.way] ? "Newer wells have been getting better, so older neighbours are scaled up by " + M.TREND[play][f.way] * 100 + "% for each year of age, up to seven years." : "Gas per foot has not improved here since 2020, so older neighbours are not scaled up."} In tests the middle well made about {Math.abs(Q.test[f.way][3])}% {Q.test[f.way][3] > 0 ? "more" : "less"} than forecast.{old > 7 ? " The wells here are old: half started more than " + Math.floor(old) + " years ago, so treat this one as weak." : ""}</p>
        </>}
        {r && r.depth && <Row k={"Depth of the " + Q.name}>{guess ? "roughly " : "about "}{n0(Math.round(r.depth.value / 50) * 50)} ft</Row>}
        {r && r.thick && <Row k="Gross thickness on the federal map">about {n0(Math.round(r.thick.value / 25) * 25)} ft</Row>}
        {guess && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Depth here is ground level minus a federal contour map drawn every {play === "utica" ? "500" : "1,000"} ft, because the bulk files for Pennsylvania and Ohio have no well depths. In West Virginia, where it can be checked, the middle half of horizontal wells sit {play === "utica" ? "300 to 550" : "30 to 210"} ft deeper than that map says.</p>}
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Nearest wells</h2>
        {r && !r.near.length && <p style={ST.p}>No {Q.name} wells within 25 miles.</p>}
        {r && r.near.map(function (w) { var u = M.wellUrl(w), t = M.apiLabel(w); return <Row key={t} k={<>{u ? <a href={u} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{t}</a> : t}{", " + (w.op || "operator not listed")}<br /><span style={ST.dim}>{w.first === null ? "No dates in the public file" : "On since " + monthLabel(w.first) + (w.st === "PA" && w.first < 60 ? " or a little later" : "")}{w.len ? ", " + n0(w.len) + " ft horizontal" : ""}</span></>}>{w.miles.toFixed(1)} mi<br /><span style={ST.dim}>{w.gas ? bcf(w.gas) + " bcf year one" : "no first-year figure"}</span></Row>; })}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Distances are between surface locations; a horizontal can run three miles or more from there. West Virginia well numbers open the state survey's record, with any scanned logs.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>How far to trust the forecast</h2>
        <Row k="Where horizontal length is public">typically off by {Q.test.foot[1]}%</Row>
        <Row k="Where it is not (mostly Pennsylvania)">typically off by {Q.test.well[1]}%</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Tested by standing at {Q.years}: {n0(Q.test.foot[0])} wells with a length and {n0(Q.test.well[0])} without. {play === "utica" ? "Forecasts for wells with a length added up to 2% more gas than the wells made; for the rest, 13% less. The second test is small, and the settings suit its wells in Ohio less well." : "Forecasts added up to 7% to 15% less gas than the wells made, because newer wells beat the trend."} The yearly scaling was chosen on the same years, so expect a little worse on new ones. Gas only: no oil, price, cost or pipeline limits.{play === "utica" ? " In the western part of the Ohio Utica, wells are drilled for oil and make little gas." : ""}</p>
        {play === "marcellus" && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>The five-year figure uses about 7,600 older wells: their first five years made 2.6 times the first year in the middle case, and 2.1 to 3.5 times for eight in ten.</p>}
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>What each state publishes</h2>
        {[["PA", "Pennsylvania", "monthly gas to October 2026"], ["WV", "West Virginia", "monthly gas to June 2026"], ["OH", "Ohio", "quarterly gas to September 2026"]].map(function (q) { return <Row key={q[0]} k={q[1]}>{n0(count(q[0]))} wells, {n0(dated(q[0]))} with a first year<br /><span style={ST.dim}>{q[2]}</span></Row>; })}
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Each well is placed by the layer its state lists as producing. In Pennsylvania, 209 horizontals that produce only from shallower shales and 26 that list both layers are left out. Its monthly figures start in 2015. Ohio's quarterly figures here start in 2020, so older wells there have no first year; the first 365 days are worked out from quarterly totals and the date of first production. Ohio wells with no such date, or one that does not fit their first gas, have no first year. Sources: Pennsylvania Department of Environmental Protection production, inventory and well formation reports; West Virginia Geological and Economic Survey and Department of Environmental Protection; Ohio Department of Natural Resources well map and quarterly production, all downloaded 29 December 2026. Depth and thickness contours: U.S. Energy Information Administration and Bureau of Economic Geology, served by the National Energy Technology Laboratory.</p>
      </section>
    </div>
  );
}
