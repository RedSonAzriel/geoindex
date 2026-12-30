import { useState } from "react";
import { holeVolume, calipers, lengthUnit, sizeUnit, BBL } from "../lib/holevolume";

var lab = { display: "grid", gap: 4, fontSize: 12, color: "#94a3b8" };
var inp = { background: "#111b2e", border: "1px solid #1e2d45", color: "#e2e8f0", padding: "9px 10px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", width: "100%", minWidth: 0 };
var f = function (v, d) { return v.toLocaleString("en-US", { maximumFractionDigits: d === undefined ? 0 : d }); };

// Shown under a log that has a caliper curve.
export default function HoleVolume(props) {
  var l = props.log, list = calipers(l.curves.slice(1));
  var head = l.well.concat(l.params).filter(function (m) { return /^(bit|bs|bitsize)$/i.test(m.name) && +m.value > 0 && sizeUnit(m.unit); })[0];
  var cs = useState(0), us = useState(""), ds = useState(""), bs = useState(head ? String(+(+head.value * sizeUnit(head.unit) / 0.0254).toFixed(3)) : ""), ks = useState(""), a = useState(""), z = useState("");
  if (!list.length) return null;
  var c = list[cs[0]], calM = sizeUnit(c.unit) || sizeUnit(us[0]), depthM = lengthUnit(l.depth.unit) || lengthUnit(ds[0]), bit = +bs[0], casing = ks[0] === "" ? null : +ks[0];
  var num = function (s, d) { return s === "" || !isFinite(+s) ? d : +s; };
  var ask = !calM ? "Choose the caliper's unit. The file does not say." : !depthM ? "Choose the depth unit. The file does not say." : !(bit > 0) ? "Enter the bit size." : casing !== null && !(casing > 0) ? "Check the casing size." : casing !== null && casing >= bit ? "The casing must be smaller than the bit." : "";
  var r = ask ? null : holeVolume({ depth: l.depth.data, cal: c.data, depthM: depthM, calM: calM, bit: bit, casing: casing, from: num(a[0], -Infinity), to: num(z[0], Infinity) });
  var len = function (m) { return f(m / depthM) + " " + (l.depth.unit || ds[0]); }, bbl = function (m3) { return f(m3 * BBL, 1) + " bbl (" + f(m3, 2) + " m³)"; };
  var row = function (k, v) { return <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13, color: "#94a3b8", padding: "6px 0", borderTop: "1px solid #1a2338" }}><span>{k}</span><b style={{ color: "#e2e8f0", textAlign: "right" }}>{v}</b></div>; };
  return (
    <div style={{ marginTop: 20, borderTop: "1px solid #26365a", paddingTop: 16 }}>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9", marginBottom: 10 }}>Hole volume and washout</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: 12 }}>
        <label style={lab}>Caliper curve<select style={inp} value={cs[0]} onChange={function (e) { cs[1](+e.target.value); }}>{list.map(function (x, i) { return <option key={i} value={i}>{x.name}</option>; })}</select></label>
        {!sizeUnit(c.unit) && <label style={lab}>Caliper unit<select style={inp} value={us[0]} onChange={function (e) { us[1](e.target.value); }}><option value="">Choose</option><option value="in">inches</option><option value="mm">mm</option><option value="cm">cm</option></select></label>}
        {!lengthUnit(l.depth.unit) && <label style={lab}>Depth unit<select style={inp} value={ds[0]} onChange={function (e) { ds[1](e.target.value); }}><option value="">Choose</option><option value="ft">feet</option><option value="m">metres</option></select></label>}
        <label style={lab}>Bit size, inches<input type="number" step="any" min="0" style={inp} value={bs[0]} onChange={function (e) { bs[1](e.target.value); }} /></label>
        <label style={lab}>Casing outside, inches<input type="number" step="any" min="0" placeholder="none" style={inp} value={ks[0]} onChange={function (e) { ks[1](e.target.value); }} /></label>
        <label style={lab}>From depth<input type="number" step="any" placeholder={f(l.depth.data[0], 1)} style={inp} value={a[0]} onChange={function (e) { a[1](e.target.value); }} /></label>
        <label style={lab}>To depth<input type="number" step="any" placeholder={f(l.depth.data[l.depth.data.length - 1], 1)} style={inp} value={z[0]} onChange={function (e) { z[1](e.target.value); }} /></label>
      </div>
      {!r ? <p role="status" style={{ fontSize: 13, color: "#fbbf24" }}>{ask || "There are no caliper readings in this range."}</p> : <div style={{ maxWidth: 560 }}>
        {row("Hole volume over " + len(r.length), bbl(r.hole))}
        {row("If the hole were exactly bit size", bbl(r.bit))}
        {row(r.extra < 0 ? "Smaller than the bit by" : "Larger than the bit by", f(Math.abs(r.volumePct) * 100, 1) + "%")}
        {row("Average and widest diameter", f(r.meanDiameter, 2) + " and " + f(r.maxDiameter, 2) + " in")}
        {row("Length more than 10% wider than the bit", f(r.washedShare * 100) + "%")}
        {r.annulus !== null && row("Cement to fill behind the casing", bbl(r.annulus))}
        <p style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.55, marginTop: 8 }}>{r.missing > 0 && len(r.missing) + " had no reading and is left out, so the real volume is larger. "}{r.tight > 0 && r.annulus !== null && len(r.tight) + " reads narrower than the casing. Check the caliper. "}{r.meanDiameter > bit * 2 && "The hole reads more than twice the bit size. Check the units. "}One caliper arm assumes a round hole. A hole wider than the tool can open reads too small. Cement inside the pipe and any extra are not included. Depth is measured along the hole.</p>
      </div>}
    </div>
  );
}
