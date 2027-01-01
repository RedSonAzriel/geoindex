// The control room: trends, controllers and the alarm list for one separator.
import { TAGS, IDS, LIMITS } from "../../sim/vessel";
import { C, BTN, CLR, mins } from "./ui";

export function Trend(props) {
  var s = props.s, k = props.k, H = props.rows || s.history.slice(-(props.n || 360)), W = 400, Y = 110, gas = k === "gas", a = gas ? s.P0 * 0.8 : 0, b = gas ? s.P0 * 1.3 : 100, t0 = H.length ? H[0].t : 0, span = Math.max(props.span || 1800, H.length ? H[H.length - 1].t - t0 : 1), x = function (t) { return (t - t0) / span * W; }, y = function (v, lo, hi) { return Y - Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * Y; };
  var path = function (key, lo, hi) { var d = ""; H.forEach(function (h) { if (h[key] !== undefined && isFinite(h[key])) d += (d ? "L" : "M") + x(h.t).toFixed(1) + " " + y(h[key], lo, hi).toFixed(1); }); return d; }, band = gas ? [s.P0 * LIMITS.pLow, s.P0 * LIMITS.pHigh] : [LIMITS.low, LIMITS.high];
  return (
    <svg viewBox={"0 0 " + W + " " + Y} preserveAspectRatio="none" style={{ width: "100%", height: props.h || 110, display: "block", background: "#0b0c0e", borderRadius: 6 }} role="img" aria-label={TAGS[k].reads + " over time, with the signal to the valve and the valve position"}>
      <rect x="0" width={W} y={y(band[1], a, b)} height={y(band[0], a, b) - y(band[1], a, b)} fill="#171d1f" />
      <path d={path(k + "Op", 0, 100)} fill="none" stroke="#9aa3aa" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" /><path d={path(k + "Pos", 0, 100)} fill="none" stroke="#f472b6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /><path d={path(k, a, b)} fill="none" stroke={CLR[k]} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      {props.now !== undefined && <path d={"M" + x(props.now) + " 0V" + Y} stroke="#f4f6f7" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}
export default function Room(props) {
  var s = props.s;
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,290px),1fr))", gap: 16 }}>{IDS.map(function (k) {
        var l = s.loops[k], gas = k === "gas", hot = s.alarms.some(function (a) { return a[0] === k; }), off = Math.abs(l.op - l.pos) > 4 && !l.isolated;
        return (
          <section key={k} style={Object.assign({}, C.card, hot ? { borderColor: "#f87171" } : {})}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}><h2 style={Object.assign({}, C.h, { marginBottom: 0 })}>{TAGS[k].reads} <span style={{ color: "#9aa3aa", fontWeight: 400, fontSize: 12 }}>{TAGS[k].loop}</span></h2><b className="g-num" style={{ fontSize: 22, color: hot ? "#f87171" : "#f4f6f7" }}>{s.pv[k].toFixed(gas ? 1 : 0)}{gas ? " bar" : "%"}</b></div>
            <Trend s={s} k={k} />
            <p style={Object.assign({}, C.p, { marginTop: 8 })}>Target {l.sp.toFixed(gas ? 1 : 0)}{gas ? " bar" : "%"}. Signal {Math.round(l.op)}%, <span style={{ color: off ? "#f87171" : undefined }}>position {Math.round(l.pos)}%</span>{l.isolated ? ", isolated" : ""}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}><button type="button" aria-pressed={l.auto} style={BTN} onClick={function () { l.auto = !l.auto; l.sum = l.op; props.touch(); }}>{l.auto ? "On automatic" : "On manual"}</button><button type="button" style={BTN} onClick={function () { props.pick(k); }}>Open the valve</button></div>
            {!l.auto && <label style={{ display: "block", fontSize: 13, color: "#c8ced2", marginTop: 10 }}>Signal by hand: {Math.round(l.op)}%<input type="range" min="0" max="100" value={l.op} onChange={function (e) { l.op = l.sum = +e.target.value; props.touch(); }} style={{ width: "100%" }} /></label>}
          </section>
        );
      })}</div>
      <section style={C.card}><h2 style={C.h}>Alarms and events</h2>{s.log.length ? s.log.slice(0, 14).map(function (e, i) { return <div key={i} style={{ display: "flex", gap: 12, fontSize: 13, color: e.bad ? "#fca5a5" : "#c8ced2", padding: "5px 0", borderTop: i ? "1px solid #1c2023" : 0 }}><span className="g-num" style={{ color: "#9aa3aa", minWidth: 76 }}>{mins(e.t)}</span>{e.text}</div>; }) : <p style={C.p}>Nothing yet. All three readings are inside their limits.</p>}</section>
      <p style={C.dim}>Solid line: the reading. Dashed grey: the signal sent to the valve. Pink: where the valve really is. The shaded band is the normal range.</p>
    </div>
  );
}
