// Cross-section for any Texas area or the West Virginia Marcellus: rock layers from formation tops, every horizontal well
// crossing the line, a planned well, and the nearby wells with scanned logs.
import { useState, useEffect, useMemo, useRef } from "react";
import { ST, Num, Grid, Row } from "./WellPlanner";
import { Slide, COLS, n0 } from "./PlanCharts";
import * as S from "../forecast/section";

var FILL = ["#1c2f4a", "#24505a", "#5a4a24", "#3a2c55", "#4a2430", "#1f4a36", "#4a3a24"];
var AGES = [[60, "#fbbf24", "Under 5 years old"], [120, "#60a5fa", "5 to 10 years"], [Infinity, "#c8ced2", "Over 10 years"]];
var NOW = 203; // December 2026, the last month in the well file
export var ageOf = function (m) { return AGES.find(function (a) { return NOW - m < a[0]; }); };
var first = function (w) { var a = []; if (w.oil) a.push(w.oil + " barrels"); if (w.gas) a.push(n0(w.gas) + " thousand cubic feet"); return a.length ? a.join(" and ") + " per foot in year one" : ""; };
var SRC = {
  TX: "Layer tops are operators' own entries in the Texas Railroad Commission well database, 24 December 2026 file. Well paths are from the Commission's public map.",
  WV: "Layer tops are the West Virginia Geological Survey's own picks from 478 logs (2018). Wells are from its horizontal well list, 29 December 2026, using the depth on each completion report. Pennsylvania and Ohio do not publish well depths in their bulk files, so their wells are not here."
};

function Section(props) {
  var box = useRef(null), ws = useState(700);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var r = props.slice, W = ws[0], H = W < 500 ? 340 : 440, l = 48, b = 36, t = 8, half = props.half * 5280, line = r.line, names = props.layers;
  var tops = []; line.forEach(function (p) { names.slice(0, Math.max(1, names.length - 1)).forEach(function (n) { if (p.tops[n]) tops.push(p.tops[n]); }); });
  var deep = r.wells.map(function (w) { return w.tvd; }).concat([props.depth]);
  // Keep the wells readable: layers far above or below them do not stretch the picture.
  var lo = Math.min.apply(null, deep), hi = Math.max.apply(null, deep); tops = tops.filter(function (t) { return t > lo - 2500 && t < hi + 2500; });
  var d0 = Math.max(0, Math.floor((Math.min.apply(null, tops.concat(deep)) - 200) / 500) * 500), d1 = Math.ceil((Math.max.apply(null, deep.concat(tops)) + 400) / 500) * 500;
  var X = function (s) { return l + (W - l - 6) * (s + half) / (2 * half); }, Y = function (d) { return t + (H - t - b) * (d - d0) / (d1 - d0); }, clamp = function (d) { return Math.max(d0, Math.min(d1, d)); }, ticks = [], every = d1 - d0 > 4000 ? 1000 : 500;
  for (var d = Math.ceil(d0 / every) * every; d <= d1; d += every) ticks.push(d);
  var bands = names.map(function (n, i) {
    var pts = line.filter(function (p) { return p.tops[n]; }); if (pts.length < 2) return null;
    var under = function (p) { for (var j = i + 1; j < names.length; j++) if (p.tops[names[j]]) return p.tops[names[j]]; return d1; };
    var mid = pts[1], y1 = Y(clamp(mid.tops[n])), y2 = Y(clamp(under(mid)));
    return { n: n, c: FILL[i % FILL.length], d: "M" + pts.map(function (p) { return X(p.at) + " " + Y(clamp(p.tops[n])); }).join("L") + "L" + pts.slice().reverse().map(function (p) { return X(p.at) + " " + Y(clamp(under(p))); }).join("L") + "Z", y: Math.min(y1 + 15, y2 - 3), show: y2 - y1 > 14, gap: i + 1 < names.length && pts.some(function (p) { return !p.tops[names[i + 1]]; }) };
  }).filter(Boolean);
  var exag = ((H - t - b) / (d1 - d0)) / ((W - l - 6) / (2 * half));
  return (
    <div ref={box}>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={"Cross-section with " + r.wells.length + " horizontal wells. Select a point to place the planned well."} style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
        onClick={function (e) { var q = e.currentTarget.getBoundingClientRect(), z = W / q.width, x = (e.clientX - q.left) * z, y = (e.clientY - q.top) * z; if (x < l || y > H - b) return; props.place(Math.round(((x - l) / (W - l - 6) * 2 - 1) * half / 10) * 10, Math.round((d0 + (y - t) / (H - t - b) * (d1 - d0)) / 10) * 10); }}>
        {bands.map(function (q) { return <path key={q.n} d={q.d} fill={q.c} fillOpacity={q.gap ? 0.4 : 1} stroke="#9aa3aa" strokeOpacity=".35" />; })}
        {ticks.map(function (d) { return <g key={d}><line x1={l - 4} x2={l} y1={Y(d)} y2={Y(d)} stroke="#9aa3aa" /><text x={l - 7} y={Y(d) + 4} textAnchor="end" fontSize="12" fill="#9aa3aa">{n0(d)}</text></g>; })}
        {bands.map(function (q) { return q.show ? <text key={q.n} x={l + 6} y={q.y} fontSize="12" fontWeight="600" fill="#e4e8ea">{q.n + (q.gap ? " or deeper" : "")}</text> : null; })}
        {r.wells.map(function (w, i) { return <circle key={i} cx={X(w.at)} cy={Y(w.tvd)} r={W < 500 ? 4 : 5} fill={ageOf(w.month)[1]} stroke="#08090a" strokeWidth="1.5"><title>{S.monthLabel(w.month) + ", " + n0(w.tvd) + (props.sea ? " ft below sea level" : " ft deep") + (first(w) ? ", " + first(w) : "")}</title></circle>; })}
        <circle cx={X(props.at)} cy={Y(clamp(props.depth))} r="8" fill="none" stroke="#34d399" strokeWidth="3" /><circle cx={X(props.at)} cy={Y(clamp(props.depth))} r="2.5" fill="#34d399" />
        {[-half, 0, half].map(function (s, i) { return <text key={i} x={X(s)} y={H - 18} textAnchor={["start", "middle", "end"][i]} fontSize="12" fill="#9aa3aa">{i === 1 ? "middle" : n0(Math.abs(s)) + " ft " + (i ? "east" : "west")}</text>; })}
        <text x={X(0)} y={H - 3} textAnchor="middle" fontSize="12" fill="#9aa3aa">{(props.sea ? "Feet below sea level" : "Depth in feet") + ". Height stretched " + (exag < 10 ? exag.toFixed(1) : Math.round(exag)) + " times."}</text>
      </svg>
    </div>
  );
}

var cache = {};
var load = function (f) { return cache[f] || (cache[f] = fetch("/" + f + ".json").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).catch(function (e) { delete cache[f]; throw e; })); };
var start = function (a) { return { lat: a.places[0][1], lon: a.places[0][2] }; };

export default function CrossSection() {
  var as = useState(S.AREAS[0]), a = as[0], ds = useState(null), d = ds[0] && ds[0].id === a.id ? ds[0].d : null, gs = useState(null), g = gs[0] && gs[0].id === a.id ? gs[0].d : null, es = useState(null);
  var ps = useState(start(a)), p = ps[0], hs = useState(1), half = hs[0], ws = useState({ at: 0, depth: 9000 }), w = ws[0];
  function middle(data, area, lat, lon) {
    var t = S.slice(data, { lat: lat, lon: lon, half: half }), top = t.line[12].tops[area.top], deep = t.wells.map(function (q) { return q.tvd; }).sort(function (x, y) { return x - y; });
    // Midland starts just inside the Wolfcamp. Elsewhere it starts at the depth most wells here were drilled to.
    return area.id !== "midland" && deep.length ? deep[Math.floor(deep.length / 2)] : top ? Math.round((top + 100) / 10) * 10 : null;
  }
  useEffect(function () {
    var live = true;
    load(a.file).then(function (q) { if (!live) return; var q0 = a.places[0], m = middle(q, a, q0[1], q0[2]); ds[1]({ id: a.id, d: q }); ws[1]({ at: 0, depth: m || a.range[0] }); }).catch(function () { if (live) es[1](a.id); });
    load("logs-" + a.id).then(function (q) { if (live) gs[1]({ id: a.id, d: q }); }).catch(function () { if (live) gs[1]({ id: a.id, d: { failed: true } }); });
    return function () { live = false; };
  }, [a]);
  var r = useMemo(function () { return d && !isNaN(p.lat) && !isNaN(p.lon) ? S.slice(d, { lat: p.lat, lon: p.lon, half: half }) : null; }, [d, p, half]);
  var logs = useMemo(function () { return g && !g.failed && !isNaN(p.lat) && !isNaN(p.lon) ? S.logsNear(g, p.lat, p.lon) : null; }, [g, p]);
  var pick = <label style={{ display: "block", marginBottom: 12, maxWidth: 360 }}><span style={ST.lab}>Area</span><select style={Object.assign({}, ST.inp, { minHeight: 38 })} value={a.id} onChange={function (e) { var q = S.AREAS.find(function (x) { return x.id === e.target.value; }); es[1](null); ps[1](start(q)); as[1](q); }}>{S.AREAS.map(function (q) { return <option key={q.id} value={q.id}>{q.name}</option>; })}</select></label>;
  if (es[0] === a.id) return <section style={ST.card}>{pick}<p style={ST.p}>The data for this area could not be loaded. Reload the page to try again.</p></section>;
  if (!d) return <section style={ST.card}>{pick}<p style={ST.p}>Loading the wells.</p></section>;
  var names = S.layersOf(d), sea = !!d.sea, below = sea ? "below sea level" : "deep", mids = r || { line: [], wells: [], direction: 0 };
  var mid = mids.line.reduce(function (x, q) { return Math.abs(q.at - w.at) < Math.abs(x.at - w.at) ? q : x; }, mids.line[0] || { at: 0, tops: {} }), layers = mids.line.some(function (q) { return names.some(function (n) { return q.tops[n]; }); });
  var near = S.neighbours(mids.wells, w.at, w.depth), close = near.filter(function (q) { return q.gap < 330; }).length, zone = S.zoneText(mid.tops, w.depth, d), has = {};
  if (g && !g.failed) { var want = {}; near.slice(0, 6).forEach(function (q) { want[q.api] = 1; }); for (var i = 2; i < g.wells.length; i += 3) if (want[g.wells[i]]) has[g.wells[i]] = 1; }
  function go(lat, lon) {
    ps[1]({ lat: lat, lon: lon }); if (isNaN(lat) || isNaN(lon)) return;
    ws[1]({ at: 0, depth: middle(d, a, lat, lon) || w.depth });
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>{a.name}, cut across the wells</h2>
        {pick}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{a.places.map(function (q) { var on = p.lat === q[1] && p.lon === q[2]; return <button key={q[0]} onClick={function () { go(q[1], q[2]); }} aria-pressed={on} style={{ background: on ? "#12322b" : "#08090a", border: "1px solid " + (on ? "#34d399" : "#2d3237"), color: "#e4e8ea", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }}>{q[0]}</button>; })}</div>
        {!r ? <p style={ST.p}>Enter a latitude and a longitude.</p> : layers || r.wells.length ? <Section slice={r} layers={names} sea={sea} half={half} at={w.at} depth={w.depth} place={function (at, depth) { ws[1]({ at: at, depth: depth }); }} /> : <p style={Object.assign({}, ST.p, { color: "#fbbf24" })}>No horizontal wells or formation tops near this point. Try a place above or another area.</p>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}>{AGES.map(function (a) { return <span key={a[2]} style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: a[1], marginRight: 6 }} />{a[2]}</span>; })}<span style={ST.dim}><i style={{ display: "inline-block", width: 7, height: 7, borderRadius: 6, border: "2px solid #34d399", marginRight: 6 }} />Planned well</span></div>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Each dot is a horizontal well seen end-on. Select a point to place the planned well there.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Where to cut</h2>
        <Grid><Num label="Latitude" value={p.lat} set={function (x) { go(x, p.lon); }} /><Num label="Longitude" value={p.lon} set={function (x) { go(p.lat, x); }} /></Grid>
        <Slide label="Miles each side" show={half + (half === 1 ? " mile" : " miles")} min={0.5} max={3} step={0.5} value={half} set={function (x) { hs[1](x); ws[1]({ at: Math.max(-x * 5280, Math.min(x * 5280, w.at)), depth: w.depth }); }} />
        <Slide label="Planned well, feet east or west of the middle" show={w.at === 0 ? "middle" : n0(Math.abs(w.at)) + (w.at > 0 ? " east" : " west")} min={-half * 5280} max={half * 5280} step={10} value={w.at} set={function (x) { ws[1]({ at: x, depth: w.depth }); }} />
        <Slide label={"Planned well, feet " + below} show={n0(w.depth) + " ft"} min={Math.min(a.range[0], w.depth)} max={Math.max(a.range[1], w.depth)} step={10} value={w.depth} set={function (x) { ws[1]({ at: w.at, depth: x }); }} />
        <p style={ST.dim}>{mids.wells.length ? "The cut runs at right angles to most wells nearby, which point " + Math.round(mids.direction) + "° from north." : "The cut runs roughly east to west."}</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Neighbours of the planned well</h2>
        <Row k="Layer at this depth" c="#34d399">{zone}</Row>
        <p style={Object.assign({}, ST.p, { color: "#fbbf24", margin: "8px 0" })}>{n0(d.left)} more {a.st === "WV" ? "" : "completed "}horizontal wells in this area could not be placed and are missing here, against {n0(d.wells.length / (d.per || 8))} that could.{d.blank ? " Another " + n0(d.blank) + " lines on the state map have no completion on record. Most are probably permits that were never drilled." : ""}</p>
        <Row k="Wells crossing this line within 1,500 ft">{near.length}</Row>
        <Row k="Crossing closer than 330 ft" c={close ? "#fbbf24" : null}>{close}</Row>
        {near.slice(0, 6).map(function (q, i) { var side = Math.round((q.at - w.at) / 10) * 10, up = Math.round((w.depth - q.tvd) / 10) * 10; return <Row key={i} k={<><a href={S.logUrl(q.api, a.st)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{S.apiLabel(q.api, a.st)}</a>{", completed " + S.monthLabel(q.month) + (first(q) ? ", " + first(q) : "") + (has[q.api] ? ", scanned log on file" : "")}</>}>about {n0(Math.round(q.gap / 10) * 10)} ft away{" (" + n0(Math.abs(side)) + " ft " + (side >= 0 ? "east" : "west") + ", " + n0(Math.abs(up)) + " ft " + (up >= 0 ? "above" : "below") + ")"}</Row>; })}
        {near.length > 6 && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Closest six shown.</p>}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>The number starting {a.st === "WV" ? 47 : 42} is the state's well number. Select it to open that well's {a.st === "WV" ? "record at the state geological survey" : "scanned logs on the Railroad Commission site"}. A well that ends just short of the line is not counted. Move the line to check. First-year figures show only where the state reports the well on its own. {a.id === "midland" ? "" : a.st === "WV" ? "They are divided by the horizontal length." : "They are divided by the straight distance from the surface spot to the bottom of the hole, usually a little longer than the horizontal part."}</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Scanned logs near the middle of the line</h2>
        {!g ? <p style={ST.p}>Loading the log index.</p> : g.failed ? <p style={ST.p}>The log index could not be loaded.</p> : !logs ? null : <>
          <Row k="Wells with a scanned log within 1 mile">{logs.filter(function (q) { return q.miles <= 1; }).length}</Row>
          <Row k="Within 3 miles">{logs.length}</Row>
          {logs.slice(0, 8).map(function (q) { return <Row key={q.api} k={<a href={S.logUrl(q.api, a.st)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{S.apiLabel(q.api, a.st)}</a>}>{q.miles.toFixed(1)} miles away</Row>; })}
          {logs.length > 8 && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Closest eight shown.</p>}
        </>}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>{a.st === "WV" ? "From the state geological survey's list of wells with scanned logs that reach the Onondaga limestone or deeper, July 2025. Older vertical wells are included." : "From the Railroad Commission's map of wells with logs: 162,990 across Texas, vertical wells included. It has almost nothing filed after 2021 and misses some wells, so a well that is not listed may still have a log. The list does not say which kind of log it is. For porosity, look for one with both density and neutron."}</p>
      </section>

      {a.id === "midland" && <section style={ST.card}>
        <h2 style={ST.h}>What drilling here may do to them</h2>
        <Row k="First 3 months">about 32% less oil</Row><Row k="Months 3 to 8">back to normal</Row><Row k="After that">about 9% more oil</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Average change in existing Midland wells after a new well was fractured close by, from 410 cases. Single wells vary widely. The short dip probably includes wells being shut in for safety while the new one was fractured. For the new well itself: closer than 330 ft to a neighbour, first-year oil averaged about 3% lower (0% to 6%). Further apart, no loss showed.</p>
      </section>}

      {a.id === "midland" && <section style={ST.card}>
        <h2 style={ST.h}>What logs these wells have</h2>
        <Row k="Ran a log">94%</Row><Row k="Gamma-ray log only, taken while drilling">70%</Row><Row k="Asked the state to hold the log back">69%</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>From 1,524 horizontal wells in this area whose filing included a log form, on 74 filing days in January and February of 2021 to 2026. A gamma-ray log shows which layer the well is in. It cannot give porosity or water saturation; those need the fuller logs usually run in a vertical well nearby.</p>
      </section>}

      <section style={ST.card}>
        <h2 style={ST.h}>How far to trust the layers</h2>
        {a.id === "midland" ? <>
          <Row k="Upper Spraberry, Dean, Strawn">within 34 to 39 ft</Row><Row k="Wolfcamp, Lower Spraberry">within 46 to 50 ft</Row>
          <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Typical miss on 3-mile blocks held back from the map. Layer tops come from 107,008 wells. The page shows {n0(d.wells.length / 8)} horizontal wells.</p>
        </> : <>
          {names.map(function (n) { return <Row key={n} k={n}>half within {d.miss[n][0]} ft, 9 in 10 within {d.miss[n][1]} ft</Row>; })}
          <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>{a.st === "WV" ? "Miss at each known point when it and everything within 3 miles is hidden." : "Miss on 3-mile blocks held back from the map."} The page shows {n0(d.wells.length / d.per)} horizontal wells here. {a.st === "WV" ? "The middle half of the Marcellus wells plot between 10 ft above and 170 ft below the mapped top; the known points are sparse." : "Wells are left out when the state lists no depth or date, or a depth far from that of the wells around them. Some operators give the length of the hole instead of its depth, so a well that plots oddly deep may be wrong."}</p>
        </>}
        <p style={ST.dim}>{SRC[a.st]} Operators do not all pick a top in the same place. Well positions join the surface and bottom points with a straight line, so the true path can be off by a few hundred feet. Do not use this for anti-collision or spacing decisions.</p>
      </section>
    </div>
  );
}
