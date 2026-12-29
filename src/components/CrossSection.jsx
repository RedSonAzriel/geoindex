// Midland cross-section: rock layers from state formation tops, every horizontal well crossing the line, and a planned well.
import { useState, useEffect, useMemo, useRef } from "react";
import { ST, Num, Grid, Row } from "./WellPlanner";
import { Slide, COLS, n0 } from "./PlanCharts";
import * as S from "../forecast/section";

var FILL = { "Upper Spraberry": "#1c2f4a", "Lower Spraberry": "#24505a", Dean: "#5a4a24", Wolfcamp: "#3a2c55", Strawn: "#4a2430" };
var AGES = [[60, "#fbbf24", "Under 5 years old"], [120, "#60a5fa", "5 to 10 years"], [Infinity, "#cbd5e1", "Over 10 years"]];
var NOW = 203; // December 2026, the last month in the well file
export var ageOf = function (m) { return AGES.find(function (a) { return NOW - m < a[0]; }); };
var PLACES = [["Midland County, north", 32.05, -101.95], ["Midland County, south", 31.9, -102.1], ["Upton and Reagan", 31.5, -101.6]];

function Section(props) {
  var box = useRef(null), ws = useState(700);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var r = props.slice, W = ws[0], H = W < 500 ? 340 : 440, l = 48, b = 36, t = 8, half = props.half * 5280, line = r.line;
  var tops = []; line.forEach(function (p) { S.LAYERS.slice(0, 4).forEach(function (n) { if (p.tops[n]) tops.push(p.tops[n]); }); });
  var deep = r.wells.map(function (w) { return w.tvd; }).concat([props.depth]);
  var d0 = Math.floor((Math.min.apply(null, tops.concat(deep)) - 200) / 500) * 500, d1 = Math.ceil((Math.max.apply(null, deep.concat(tops)) + 400) / 500) * 500;
  var X = function (s) { return l + (W - l - 6) * (s + half) / (2 * half); }, Y = function (d) { return t + (H - t - b) * (d - d0) / (d1 - d0); }, clamp = function (d) { return Math.max(d0, Math.min(d1, d)); }, ticks = [], every = d1 - d0 > 4000 ? 1000 : 500;
  for (var d = Math.ceil(d0 / every) * every; d <= d1; d += every) ticks.push(d);
  var bands = S.LAYERS.map(function (n, i) {
    var pts = line.filter(function (p) { return p.tops[n]; }); if (pts.length < 2) return null;
    var under = function (p) { for (var j = i + 1; j < S.LAYERS.length; j++) if (p.tops[S.LAYERS[j]]) return p.tops[S.LAYERS[j]]; return d1; };
    var mid = pts[1], y1 = Y(clamp(mid.tops[n])), y2 = Y(clamp(under(mid)));
    return { n: n, d: "M" + pts.map(function (p) { return X(p.at) + " " + Y(clamp(p.tops[n])); }).join("L") + "L" + pts.slice().reverse().map(function (p) { return X(p.at) + " " + Y(clamp(under(p))); }).join("L") + "Z", y: Math.min(y1 + 15, y2 - 3), show: y2 - y1 > 14 };
  }).filter(Boolean);
  var exag = ((H - t - b) / (d1 - d0)) / ((W - l - 6) / (2 * half));
  return (
    <div ref={box}>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={"Cross-section with " + r.wells.length + " horizontal wells. Select a point to place the planned well."} style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        onClick={function (e) { var q = e.currentTarget.getBoundingClientRect(), z = W / q.width, x = (e.clientX - q.left) * z, y = (e.clientY - q.top) * z; if (x < l || y > H - b) return; props.place(Math.round(((x - l) / (W - l - 6) * 2 - 1) * half / 10) * 10, Math.round((d0 + (y - t) / (H - t - b) * (d1 - d0)) / 10) * 10); }}>
        {bands.map(function (q) { return <path key={q.n} d={q.d} fill={FILL[q.n]} stroke="#94a3b8" strokeOpacity=".35" />; })}
        {ticks.map(function (d) { return <g key={d}><line x1={l - 4} x2={l} y1={Y(d)} y2={Y(d)} stroke="#94a3b8" /><text x={l - 7} y={Y(d) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">{n0(d)}</text></g>; })}
        {bands.map(function (q) { return q.show ? <text key={q.n} x={l + 6} y={q.y} fontSize="12" fontWeight="600" fill="#e2e8f0">{q.n}</text> : null; })}
        {r.wells.map(function (w, i) { return <circle key={i} cx={X(w.at)} cy={Y(w.tvd)} r={W < 500 ? 4 : 5} fill={ageOf(w.month)[1]} stroke="#080e1a" strokeWidth="1.5"><title>{S.monthLabel(w.month) + ", " + n0(w.tvd) + " ft deep" + (w.oil ? ", " + w.oil + " barrels per foot in year one" : "")}</title></circle>; })}
        <circle cx={X(props.at)} cy={Y(clamp(props.depth))} r="8" fill="none" stroke="#34d399" strokeWidth="3" /><circle cx={X(props.at)} cy={Y(clamp(props.depth))} r="2.5" fill="#34d399" />
        {[-half, 0, half].map(function (s, i) { return <text key={i} x={X(s)} y={H - 18} textAnchor={["start", "middle", "end"][i]} fontSize="12" fill="#94a3b8">{i === 1 ? "middle" : n0(Math.abs(s)) + " ft " + (i ? "east" : "west")}</text>; })}
        <text x={X(0)} y={H - 3} textAnchor="middle" fontSize="12" fill="#94a3b8">{"Depth in feet. Height stretched " + (exag < 10 ? exag.toFixed(1) : Math.round(exag)) + " times."}</text>
      </svg>
    </div>
  );
}

export default function CrossSection() {
  var ds = useState(null), d = ds[0], es = useState(false), ps = useState({ lat: 32.05, lon: -101.95 }), p = ps[0], hs = useState(1), half = hs[0], ws = useState({ at: 0, depth: 9000 }), w = ws[0];
  useEffect(function () { fetch("/midland-section.json").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(ds[1]).catch(function () { es[1](true); }); }, []);
  var r = useMemo(function () { return d && !isNaN(p.lat) && !isNaN(p.lon) ? S.slice(d, { lat: p.lat, lon: p.lon, half: half }) : null; }, [d, p, half]);
  if (es[0]) return <p style={ST.p}>The Midland cross-section data could not be loaded. Reload the page to try again.</p>;
  if (!r) return <p style={ST.p}>Loading 26,233 Midland wells.</p>;
  var mid = r.line.reduce(function (a, q) { return Math.abs(q.at - w.at) < Math.abs(a.at - w.at) ? q : a; }), layers = r.line.some(function (q) { return S.LAYERS.some(function (n) { return q.tops[n]; }); });
  var near = S.neighbours(r.wells, w.at, w.depth), close = near.filter(function (q) { return q.gap < 330; }).length, zone = S.zoneAt(mid.tops, w.depth);
  function go(lat, lon) {
    ps[1]({ lat: lat, lon: lon }); if (isNaN(lat) || isNaN(lon)) return;
    var t = S.slice(d, { lat: lat, lon: lon, half: half }).line[12].tops; ws[1]({ at: 0, depth: t.Wolfcamp ? Math.round((t.Wolfcamp + 100) / 10) * 10 : w.depth });
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>Midland Basin, cut across the wells</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{PLACES.map(function (q) { var on = p.lat === q[1] && p.lon === q[2]; return <button key={q[0]} onClick={function () { go(q[1], q[2]); }} aria-pressed={on} style={{ background: on ? "#12322b" : "#080e1a", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), color: "#e2e8f0", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }}>{q[0]}</button>; })}</div>
        {layers || r.wells.length ? <Section slice={r} half={half} at={w.at} depth={w.depth} place={function (at, depth) { ws[1]({ at: at, depth: depth }); }} /> : <p style={Object.assign({}, ST.p, { color: "#fbbf24" })}>No wells or formation tops near this point. The data covers the Midland Basin only.</p>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}>{AGES.map(function (a) { return <span key={a[2]} style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: a[1], marginRight: 6 }} />{a[2]}</span>; })}<span style={ST.dim}><i style={{ display: "inline-block", width: 7, height: 7, borderRadius: 6, border: "2px solid #34d399", marginRight: 6 }} />Planned well</span></div>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Each dot is a horizontal well seen end-on. Select a point to place the planned well there.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Where to cut</h2>
        <Grid><Num label="Latitude" value={p.lat} set={function (x) { go(x, p.lon); }} /><Num label="Longitude" value={p.lon} set={function (x) { go(p.lat, x); }} /></Grid>
        <Slide label="Miles each side" show={half + (half === 1 ? " mile" : " miles")} min={0.5} max={3} step={0.5} value={half} set={function (x) { hs[1](x); ws[1]({ at: Math.max(-x * 5280, Math.min(x * 5280, w.at)), depth: w.depth }); }} />
        <Slide label="Planned well, feet east or west of the middle" show={w.at === 0 ? "middle" : n0(Math.abs(w.at)) + (w.at > 0 ? " east" : " west")} min={-half * 5280} max={half * 5280} step={10} value={w.at} set={function (x) { ws[1]({ at: x, depth: w.depth }); }} />
        <Slide label="Planned well depth" show={n0(w.depth) + " ft"} min={5000} max={12000} step={10} value={w.depth} set={function (x) { ws[1]({ at: w.at, depth: x }); }} />
        <p style={ST.dim}>The cut runs at right angles to most wells nearby, which point {Math.round(r.direction)}° from north.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Neighbours of the planned well</h2>
        <Row k="Layer at this depth" c="#34d399">{zone || "Above the mapped layers"}</Row>
        <Row k="Wells within 1,500 ft">{near.length}</Row>
        <Row k="Wells closer than 330 ft" c={close ? "#fbbf24" : null}>{close}</Row>
        {near.slice(0, 6).map(function (q, i) { var side = Math.round(q.at - w.at), up = Math.round(w.depth - q.tvd); return <Row key={i} k={"42-" + String(q.api).padStart(8, "0").replace(/^(...)/, "$1-") + ", completed " + S.monthLabel(q.month) + (q.oil ? ", " + q.oil + " bbl per ft in year one" : "")}>{n0(q.gap)} ft away{" (" + n0(Math.abs(side)) + " ft " + (side >= 0 ? "east" : "west") + ", " + n0(Math.abs(up)) + " ft " + (up >= 0 ? "above" : "below") + ")"}</Row>; })}
        {near.length > 6 && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Closest six shown.</p>}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>The number starting 42 is the state's well number. Use it to look up the well's scanned log on the <a href="https://rrcsearch3.neubus.com/search-profile?profileId=15" target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>Railroad Commission log site</a>.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>What drilling here may do to them</h2>
        <Row k="First 3 months">about 32% less oil</Row><Row k="Months 3 to 8">back to normal</Row><Row k="After that">about 9% more oil</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Average change in existing Midland wells after a new well was fractured close by, from 410 cases. Single wells vary widely. The short dip probably includes wells being shut in for safety while the new one was fractured. For the new well itself: closer than 330 ft to a neighbour, first-year oil averaged about 3% lower (0% to 6%). Further apart, no loss showed.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>What logs these wells have</h2>
        <Row k="Ran a log">94%</Row><Row k="Gamma-ray log only, taken while drilling">70%</Row><Row k="Asked the state to hold the log back">69%</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>From 1,524 horizontal wells in this area whose filing included a log form, on 74 filing days in January and February of 2021 to 2026. A gamma-ray log shows which layer the well is in. It cannot give porosity or water saturation; those need the fuller logs usually run in a vertical well nearby.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>How far to trust the layers</h2>
        <Row k="Upper Spraberry, Dean, Strawn">within 34 to 39 ft</Row><Row k="Wolfcamp, Lower Spraberry">within 46 to 50 ft</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Typical miss on 3-mile blocks held back from the map. Layer tops are operators' own entries for 107,008 wells in the Texas Railroad Commission well database, 24 December 2026 file. Operators do not all pick a top in the same place. The page shows 26,233 horizontal wells; about 640 more are left out because the state lists no depth or date for them, and permits not yet drilled are not shown. Well positions join the surface and bottom points with a straight line, so the true path can be off by a few hundred feet. Do not use this for anti-collision or spacing decisions.</p>
      </section>
    </div>
  );
}
