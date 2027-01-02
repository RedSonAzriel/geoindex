// The nation's timeline as a list and as a moving picture that changes from one event to the next.
import { useState, useEffect, useRef, useMemo } from "react";
import { SCENES, MOVING } from "../../data/scenes";
import { draw } from "./scenes";
import { ghost, onStage, calm } from "./ghost";

var txt = { fontSize: 14, color: "#c8ced2", lineHeight: 1.6 }, dim = { fontSize: 12, color: "#9aa3aa", lineHeight: 1.6 }, btn = { background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", borderRadius: 8, padding: "10px 14px", fontSize: 13, fontFamily: "inherit", cursor: "pointer" };

export default function History(props) {
  return MOVING.includes(props.code) ? <Moving {...props} /> : <section style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, marginBottom: 14 }}><h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 10 }}>Timeline</h2><ol style={{ listStyle: "none", margin: 0, padding: 0, borderLeft: "2px solid #2d3237" }}>{props.n.then.map(function (e) { return <li key={e[0] + e[1]} style={{ position: "relative", padding: "0 0 14px 18px" }}><i aria-hidden="true" style={{ position: "absolute", left: -6, top: 6, width: 10, height: 10, borderRadius: 5, background: "#34d399" }} /><b className="g-num" style={{ color: "#f4f6f7", fontSize: 13 }}>{e[0]}</b><div style={txt}>{e[1]}</div></li>; })}</ol><p style={dim}>A short list, not a full history. Most dates were checked against Wikipedia. Early dates are approximate.</p></section>;
}
function Moving(props) {
  var n = props.n, last = n.then.length - 1, still = useMemo(calm, []), at = useState(-1), play = useState(false), box = useRef(null), cv = useRef(null), g = useRef(null), begun = useRef(false), seen = useState(false), i = at[0], e = i < 0 ? null : n.then[i];
  var shape = useMemo(function () { return onStage(props.shape, 290); }, [props.shape]);
  useEffect(function () {
    var x = g.current = ghost(cv.current, { still: still }), size = function () { x.redraw(); }; window.addEventListener("resize", size);
    var o = new IntersectionObserver(function (q) { var v = q[0].isIntersecting; seen[1](v); if (v && !begun.current && !still) { begun.current = true; play[1](true); } }, { threshold: 0.4 }); o.observe(box.current);
    return function () { o.disconnect(); window.removeEventListener("resize", size); x.stop(); };
  }, []);
  useEffect(function () {
    var land = function (c) { c.fillStyle = "#34d399"; c.beginPath(); shape.forEach(function (r) { r.forEach(function (p, j) { j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); }); c.fill(); }, f = i >= 0 && draw[SCENES[props.code][i]];
    g.current.show(f ? function (c, t) { f(c, t, i, shape); } : land);
  }, [i, shape]);
  useEffect(function () { g.current.pause(!(play[0] && seen[0])); }, [play[0], seen[0]]);
  useEffect(function () {
    if (!play[0] || !seen[0]) return; var wait = i < 0 ? 3200 : 5200 + n.then[i][1].length * 30, t = setTimeout(function () { if (i >= last) play[1](false); else at[1](i + 1); }, wait); return function () { clearTimeout(t); };
  }, [play[0], seen[0], i]);
  var go = function (j) { play[1](false); at[1](Math.max(-1, Math.min(last, j))); };
  return <section style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, marginBottom: 14 }}><h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 10 }}>History</h2>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
      <div ref={box} style={{ flex: "3 1 min(100%,420px)", minWidth: 0 }}>
        <canvas ref={cv} role="img" aria-label={e ? "Animated drawing for " + e[0] + ": " + e[1] : "The outline of " + n.name} style={{ display: "block", width: "100%", aspectRatio: "16 / 9", borderRadius: 10, background: "radial-gradient(ellipse at 50% 60%,#10211c 0%,#0a0f0e 55%,#08090a 100%)" }} />
        <div aria-live={play[0] ? "off" : "polite"} style={{ minHeight: 92, paddingTop: 12 }}><b className="g-num" style={{ display: "block", fontSize: 24, color: "#34d399", lineHeight: 1.2 }}>{e ? e[0] : n.name}</b><p style={Object.assign({}, txt, { fontSize: 16, color: "#e4e8ea", marginTop: 4 })}>{e ? e[1] : "Its history in " + (last + 1) + " moments."}</p></div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}><button type="button" style={Object.assign({}, btn, { background: "#13261f", borderColor: "#34d399", color: "#34d399", minWidth: 84 })} onClick={function () { if (play[0]) return play[1](false); if (i >= last) at[1](-1); play[1](true); }}>{play[0] ? "Pause" : i >= last ? "Play again" : "Play"}</button><button type="button" style={btn} disabled={i < 0} onClick={function () { go(i - 1); }}>Back</button><button type="button" style={btn} disabled={i >= last} onClick={function () { go(i + 1); }}>Next</button><span className="g-num" style={dim}>{i + 1} of {last + 1}</span></div>
      </div>
      <div style={{ flex: "2 1 min(100%,280px)", minWidth: 0 }}><ol style={{ listStyle: "none", margin: 0, padding: 0, borderLeft: "2px solid #2d3237" }}>{n.then.map(function (q, j) { var on = j === i; return <li key={j} style={{ position: "relative", paddingLeft: 10 }}><i aria-hidden="true" style={{ position: "absolute", left: on ? -8 : -6, top: on ? 9 : 11, width: on ? 14 : 10, height: on ? 14 : 10, borderRadius: 7, background: on ? "#fbbf24" : "#34d399" }} /><button type="button" aria-current={on ? "step" : undefined} onClick={function () { go(j); }} style={{ display: "block", width: "100%", textAlign: "left", background: on ? "#171a1d" : "none", border: 0, borderRadius: 8, padding: "6px 10px", fontFamily: "inherit", cursor: "pointer" }}><b className="g-num" style={{ color: on ? "#fbbf24" : "#f4f6f7", fontSize: 13 }}>{q[0]}</b><span style={Object.assign({ display: "block" }, txt)}>{q[1]}</span></button></li>; })}</ol></div>
    </div>
    <p style={Object.assign({}, dim, { marginTop: 12 })}>A short list, not a full history. Most dates were checked against Wikipedia. Early dates are approximate. The drawings are symbols: they do not show real people, flags, uniforms or places.</p></section>;
}
