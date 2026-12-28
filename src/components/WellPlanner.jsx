import { useState, useEffect, useMemo, useRef } from "react";
import * as W from "../forecast/wellplan";
import { makeRng } from "../forecast/montecarlo";

export var ST = {
  card: { background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 16 },
  h: { fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 8 },
  p: { fontSize: 13, color: "#cbd5e1", lineHeight: 1.55 },
  dim: { fontSize: 12, color: "#94a3b8", lineHeight: 1.5 },
  lab: { fontSize: 12, color: "#94a3b8", display: "block", marginBottom: 3 },
  inp: { width: "100%", background: "#080e1a", border: "1px solid #1e2d45", color: "#e2e8f0", borderRadius: 6, padding: "7px 8px", fontSize: 13, fontFamily: "inherit" },
  row: { display: "flex", justifyContent: "space-between", gap: 12, padding: "5px 0", borderBottom: "1px solid #111a2c", fontSize: 13, color: "#cbd5e1" }
};
var n0 = function (v) { return Math.round(v).toLocaleString(); };
export var sig = function (v) { var p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return (Math.round(v / p) * p).toLocaleString(); };

export function Num(props) {
  return (
    <label style={{ display: "block" }}>
      <span style={ST.lab}>{props.label}</span>
      <input style={ST.inp} type="number" step={props.step || "any"} value={props.value} onChange={function (e) { props.set(parseFloat(e.target.value)); }} />
    </label>
  );
}
export function Grid(props) { return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: 12 }}>{props.children}</div>; }
export function Row(props) { return <div style={ST.row}><span>{props.k}</span><b style={{ textAlign: "right", color: props.c || "#e2e8f0" }}>{props.children}</b></div>; }

// Colour by predicted 12-month oil per foot. Cells with too few wells nearby stay blank: the mesh does not guess.
var STEP = 2.5;
export function buildMesh(m, depth) {
  var xs = m.wells.map(function (w) { return w[0]; }), ys = m.wells.map(function (w) { return w[1]; });
  var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), cells = [];
  for (var x = x0; x < x1; x += STEP) for (var y = y0; y < y1; y += STEP) {
    var ll = W.toLatLon(x + STEP / 2, y + STEP / 2);
    var f = W.forecast(m, { lat: ll[0], lon: ll[1], tvd_ft: depth, length_ft: 10000, sand: m.needs.sand[2], water: m.needs.water[2] });
    if (f) cells.push({ x: x, y: y, v: f.expected / 10000 });
  }
  return { cells: cells, x0: x0, x1: x1, y0: y0, y1: y1 };
}
var RAMP = [[30, 58, 110], [29, 120, 140], [52, 185, 130], [190, 215, 90], [251, 191, 36]];
function ramp(t) {
  var s = Math.max(0, Math.min(0.999, t)) * (RAMP.length - 1), i = Math.floor(s), f = s - i;
  return "rgb(" + RAMP[i].map(function (c, k) { return Math.round(c + (RAMP[i + 1][k] - c) * f); }).join(",") + ")";
}
var CITIES = [["Midland", 31.997, -102.078], ["Odessa", 31.846, -102.368], ["Big Spring", 32.25, -101.479], ["Big Lake", 31.191, -101.46]];

export function MeshMap(props) {
  var ref = useRef(null), mesh = props.mesh, w = 460, k = w / (mesh.x1 - mesh.x0), h = Math.round((mesh.y1 - mesh.y0) * k);
  var X = function (x) { return (x - mesh.x0) * k; }, Y = function (y) { return h - (y - mesh.y0) * k; };
  useEffect(function () {
    var c = ref.current.getContext("2d"); c.clearRect(0, 0, w, h); c.fillStyle = "#080e1a"; c.fillRect(0, 0, w, h);
    mesh.cells.forEach(function (q) { c.fillStyle = ramp((q.v - 10) / 12); c.fillRect(X(q.x), Y(q.y + STEP), STEP * k + 0.5, STEP * k + 0.5); });
    if (props.brine) props.brine.forEach(function (b) { if (b[2] >= 200000) { var p = W.toMiles(b[0], b[1]); c.strokeStyle = "#f87171"; c.lineWidth = 1.5; c.strokeRect(X(p[0]) - 2.5, Y(p[1]) - 2.5, 5, 5); } });
    c.font = "600 12px Inter, sans-serif"; CITIES.forEach(function (t) { var p = W.toMiles(t[1], t[2]); c.fillStyle = "#fff"; c.fillRect(X(p[0]) - 2, Y(p[1]) - 2, 4, 4); c.strokeStyle = "#080e1a"; c.lineWidth = 3; c.strokeText(t[0], X(p[0]) + 6, Y(p[1]) + 4); c.fillText(t[0], X(p[0]) + 6, Y(p[1]) + 4); });
    var s = W.toMiles(props.at.lat, props.at.lon); c.beginPath(); c.arc(X(s[0]), Y(s[1]), props.radius ? props.radius * k : 7, 0, 7); c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.stroke();
  });
  return <canvas ref={ref} width={w} height={h} role="img" aria-label="Predicted first-year oil per foot. Select a point to move the planned well." style={{ width: "100%", maxWidth: w, height: "auto", borderRadius: 8, cursor: "crosshair", display: "block" }}
    onClick={function (e) { var r = e.currentTarget.getBoundingClientRect(), z = w / r.width; var ll = W.toLatLon((e.clientX - r.left) * z / k + mesh.x0, (h - (e.clientY - r.top) * z) / k + mesh.y0); props.onPick(+ll[0].toFixed(4), +ll[1].toFixed(4)); }} />;
}

export default function WellPlanner() {
  var ms = useState(null), m = ms[0], es = useState(false);
  var s = useState({ lat: 32.05, lon: -101.95, tvd_ft: 8800, length_ft: 10000, sand: 2000, water: 46, parents: 0, codev: 4, grad: 0.6, pump: 9500 }), v = s[0];
  var o = useState({ acres: 640, net_ft: 290, phi: 4.7, sw: 43, bo: 1.42, ephi: 1, esw: 10, enet: 20, ppm: 174000, temp: 159, rt: 30 }), g = o[0];
  var sg = useState({ target: 5, conf: 90, rho: 0 }), z = sg[0];
  function set(k) { return function (x) { if (!isNaN(x)) s[1](Object.assign({}, v, { [k]: x })); }; }
  function setG(k) { return function (x) { if (!isNaN(x)) o[1](Object.assign({}, g, { [k]: x })); }; }
  useEffect(function () { fetch("/midland.json").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(ms[1]).catch(function () { es[1](true); }); }, []);
  var depth = Math.round(v.tvd_ft / 250) * 250;
  var mesh = useMemo(function () { return m ? buildMesh(m, depth) : null; }, [m, depth]);
  if (es[0]) return <p style={ST.p}>The Midland test data could not be loaded. Reload the page to try again.</p>;
  if (!m) return <p style={ST.p}>Loading 4,113 Midland wells.</p>;

  var ok = v.length_ft > 0 && v.sand > 0 && v.water > 0 && v.tvd_ft > 0;
  var f = ok ? W.forecast(m, v) : null, need = W.siteNeeds(m.needs, v.length_ft), tree = W.treeClass(v.tvd_ft, v.grad, v.pump);
  var here = W.toMiles(v.lat, v.lon);
  var brine = m.brine.map(function (b) { var p = W.toMiles(b[0], b[1]); return { d: Math.hypot(p[0] - here[0], p[1] - here[1]), ppm: b[2], dep: b[3], fm: b[4] }; }).filter(function (b) { return b.d <= 5; }).sort(function (a, b) { return b.ppm - a.ppm; });
  var vol = { acres: g.acres, net_ft: g.net_ft, phi: g.phi / 100, sw: g.sw / 100, bo: g.bo };
  var ooip = W.oilInPlace(vol), rng = W.oilInPlaceRange(vol, { acres: 0, net_ft: g.enet / 100, phi: g.ephi / 100, sw: g.esw / 100, bo: 0.05 }, makeRng(7));
  var rw = W.waterResistivity(g.ppm, g.temp), sw = W.archieSw(g.rt, g.phi / 100, rw), comp = W.compactionPorosity(0.4, v.tvd_ft * 0.3048);
  var wells = W.wellsNeeded(0.347, z.target / 100, { 80: 1.2816, 90: 1.6449, 95: 1.96 }[z.conf], z.rho);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,400px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={ST.card}>
        <h2 style={ST.h}>Where the rock is better: Midland Basin mesh</h2>
        <MeshMap mesh={mesh} at={v} brine={m.brine} onPick={function (lat, lon) { s[1](Object.assign({}, v, { lat: lat, lon: lon })); }} />
        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "10px 0" }}><span style={ST.dim}>10</span><span style={{ flex: 1, height: 8, borderRadius: 4, background: "linear-gradient(90deg," + RAMP.map(function (c) { return "rgb(" + c.join(",") + ")"; }).join(",") + ")" }} /><span style={ST.dim}>22 barrels per foot in year one</span></div>
        <p style={ST.dim}>For a 10,000 ft well at {depth.toLocaleString()} ft with typical sand and water. Blank areas have too few wells to rate. Red squares are water samples saltier than 200,000 ppm. Select a point on the map to move the planned well.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Planned well</h2>
        <Grid>
          <Num label="Latitude" value={v.lat} set={set("lat")} /><Num label="Longitude" value={v.lon} set={set("lon")} />
          <Num label="Depth, ft" value={v.tvd_ft} set={set("tvd_ft")} /><Num label="Well length, ft" value={v.length_ft} set={set("length_ft")} />
          <Num label="Sand, lb per ft" value={v.sand} set={set("sand")} /><Num label="Water, bbl per ft" value={v.water} set={set("water")} />
          <Num label="Older wells within 1 mile" value={v.parents} set={set("parents")} /><Num label="Wells fracked together" value={v.codev} set={set("codev")} />
        </Grid>
        {f ? <div>
          <Row k="Oil in first 12 months" c="#34d399">{sig(f.expected)} bbl</Row>
          <Row k="Range that held 8 of 10 test wells">{sig(f.low)} to {sig(f.high)} bbl</Row>
          {W.LATER.map(function (l) { return <Row key={l.months} k={"By month " + l.months}>{sig(f.expected * l.mid)} bbl</Row>; })}
          <Row k="Rock compared with average">{(f.rock >= 0 ? "+" : "") + Math.round((Math.exp(f.rock) - 1) * 100)}%</Row>
          <Row k="Known wells within 3 miles">{f.wells}</Row>
        </div> : <p style={Object.assign({}, ST.p, { color: "#fbbf24" })}>Not enough wells near this point and depth to forecast.</p>}
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Fitted to Midland horizontals only. A single well typically misses by about 20%. This is not a reserves estimate or a drilling recommendation.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>What the site needs</h2>
        <Grid><Num label="Pressure gradient, psi per ft" value={v.grad} set={set("grad")} /><Num label="Planned pumping pressure, psi" value={v.pump} set={set("pump")} /></Grid>
        <Row k="Your design">{sig(v.sand * v.length_ft / 2000)} tons sand, {sig(v.water * v.length_ft)} bbl water</Row>
        <Row k="Sand (proppant), recent wells">{sig(need.sand_tons.mid)} tons ({sig(need.sand_tons.low)} to {sig(need.sand_tons.high)})</Row>
        <Row k="Water, recent wells">{sig(need.water_bbl.mid)} bbl ({sig(need.water_bbl.low)} to {sig(need.water_bbl.high)})</Row>
        <Row k="Production tree rating, at least">{tree.production ? tree.production.toLocaleString() + " psi" : "above 20,000 psi"}</Row>
        <Row k="Fracturing tree rating, at least">{tree.fracturing ? tree.fracturing.toLocaleString() + " psi" : "above 20,000 psi"}</Row>
        <Row k="Fracturing crew">about 16 per shift, 30 for day and night</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Sand and water are what {m.needsWells.toLocaleString()} nearby wells used since 2023 (middle value, then the 10% to 90% range). Tree ratings are the next API 6A class above a well full of gas; they ignore hydrogen sulphide, which needs different steel. Crew size is a national typical figure and leaves out trucking, wireline and the rig. A qualified well engineer must set the final equipment.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Oil in place</h2>
        <Grid>
          <Num label="Area, acres" value={g.acres} set={setG("acres")} /><Num label="Net thickness, ft" value={g.net_ft} set={setG("net_ft")} />
          <Num label="Porosity, %" value={g.phi} set={setG("phi")} /><Num label="Water saturation, %" value={g.sw} set={setG("sw")} />
          <Num label="Oil volume factor" value={g.bo} set={setG("bo")} /><Num label="Porosity error, points" value={g.ephi} set={setG("ephi")} />
          <Num label="Saturation error, points" value={g.esw} set={setG("esw")} /><Num label="Thickness error, %" value={g.enet} set={setG("enet")} />
        </Grid>
        <Row k="Oil in place" c="#34d399">{(ooip / 1e6).toFixed(1)} million bbl</Row>
        <Row k="Likely range (10% to 90%)">{(rng.low / 1e6).toFixed(1)} to {(rng.high / 1e6).toFixed(1)} million bbl</Row>
        <Row k="Range as a share of the middle">{Math.round((rng.low / rng.mid - 1) * 100)}% to +{Math.round((rng.high / rng.mid - 1) * 100)}%</Row>
        <h3 style={Object.assign({}, ST.h, { fontSize: 13, marginTop: 14 })}>Water saturation from a log</h3>
        <Grid><Num label="Salt in water, ppm" value={g.ppm} set={setG("ppm")} /><Num label="Temperature, °F" value={g.temp} set={setG("temp")} /><Num label="Deep resistivity, ohm-m" value={g.rt} set={setG("rt")} /></Grid>
        <Row k="Water resistivity">{rw.toFixed(3)} ohm-m</Row><Row k="Water saturation (Archie)">{Math.round(sw * 100)}%</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Starting values are for Wolfcamp B in Reagan County, from a DOE study marked preliminary. Burial alone would predict about {Math.round(comp * 100)}% porosity at this depth, far above the 4.7% measured, so logs or core are needed. Archie reads too wet in shaly rock.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Salty water within 5 miles</h2>
        {brine.length === 0 && <p style={ST.p}>No water samples on record within 5 miles.</p>}
        {brine.slice(0, 6).map(function (b, i) { return <Row key={i} k={(b.fm || "Formation not given") + (b.dep ? ", " + n0(b.dep) + " ft" : "") + ", " + b.d.toFixed(1) + " mi"} c={b.ppm >= 200000 ? "#f87171" : null}>{n0(b.ppm)} ppm</Row>; })}
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>{brine.length} samples, saltiest first. Seawater is about 35,000 ppm. Source: USGS National Produced Waters Geochemical Database v2.3. Salt changes how logs are read and raises scale and disposal costs. It did not improve the oil forecast when tested.</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>How many wells to reach a target</h2>
        <Grid>
          <Num label="Target error, %" value={z.target} set={function (x) { if (x > 0) sg[1](Object.assign({}, z, { target: x })); }} />
          <label><span style={ST.lab}>Confidence</span><select style={ST.inp} value={z.conf} onChange={function (e) { sg[1](Object.assign({}, z, { conf: +e.target.value })); }}><option value={80}>80%</option><option value={90}>90%</option><option value={95}>95%</option></select></label>
          <Num label="Shared error (0 to 0.05)" value={z.rho} step="0.001" set={function (x) { if (x >= 0 && x < 1) sg[1](Object.assign({}, z, { rho: x })); }} />
        </Grid>
        <Row k="Wells needed in the group" c="#34d399">{wells === Infinity ? "Not reachable" : n0(wells)}</Row>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12, fontSize: 12, color: "#cbd5e1" }}>
          <thead><tr style={{ textAlign: "left", color: "#94a3b8" }}><th>Group size</th><th>New land, same years</th><th>Future wells</th></tr></thead>
          <tbody>{[[1, 14, 14], [10, 40, 31], [25, 59, 38], [50, 77, 44], [100, 91, 47], [200, 98, 52]].map(function (r) { return <tr key={r[0]} style={{ borderTop: "1px solid #111a2c" }}><td style={{ padding: "5px 0" }}>{r[0]}</td><td>{r[1]}%</td><td>{r[2]}%</td></tr>; })}</tbody>
        </table>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Chance that a group's first-year oil lands within 5%, measured on wells the model had not seen. Future wells do worse because newer Midland wells yield less per foot, an error every well in the group shares.</p>
      </section>
    </div>
  );
}
