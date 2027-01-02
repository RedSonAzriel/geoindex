// A nation's history told inside an hourglass: each date is poured out of sand, acted by shadow puppets, then falls apart as the glass turns.
import { useState, useEffect, useRef, useMemo } from "react";
import { hourglass } from "./hourglass";

var serif = "Georgia, 'Times New Roman', serif", sand = "#e6c48b", btn = { background: "#1d1209", border: "1px solid #5b3c1c", color: "#f0dcb8", borderRadius: 8, padding: "10px 15px", fontSize: 13, fontFamily: "inherit", cursor: "pointer" }, lay = { position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" };
var fit = function (shape) { var P = shape.flat(), xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), m = Math.cos((y0 + y1) / 2 * Math.PI / 180), k = Math.min(246 / (y1 - y0), 460 / ((x1 - x0) * m)); return shape.map(function (r) { return r.map(function (p) { return [320 + (p[0] - (x0 + x1) / 2) * m * k, 156 - (p[1] - (y0 + y1) / 2) * k]; }); }); };

export default function SandStory(props) {
  var S = props.story, still = useMemo(function () { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []), at = useState(0), play = useState(!still), seen = useState(false), i = at[0], e = S[i];
  var turn = useRef(null), back = useRef(null), sandc = useRef(null), front = useRef(null), box = useRef(null), list = useRef(null), g = useRef(null), live = useRef({}), rings = useMemo(function () { return fit(props.shape); }, [props.shape]); live.current = { i: i, play: play[0] };
  useEffect(function () {
    g.current = hourglass({ turn: turn.current, back: back.current, sand: sandc.current, front: front.current }, { still: still, end: function () { var v = live.current; if (v.play && v.i < S.length - 1) at[1](v.i + 1); else play[1](false); } });
    var o = new IntersectionObserver(function (q) { seen[1](q[0].isIntersecting); }, { threshold: 0.25 }); o.observe(box.current); return function () { o.disconnect(); g.current.stop(); };
  }, []);
  useEffect(function () {
    g.current.show({ tone: e.tone, life: 5 + e.t.length * 0.05, draw: function (c, t) { e.draw(c, t, rings); } });
    var l = list.current, b = l && l.children[i]; if (b) l.scrollTo({ top: b.offsetTop - l.clientHeight / 2 + b.clientHeight / 2, behavior: still ? "auto" : "smooth" });
  }, [i]);
  useEffect(function () { g.current.pause(!(play[0] && seen[0]) && !still); }, [play[0], seen[0]]);
  var go = function (j) { at[1](Math.max(0, Math.min(S.length - 1, j))); if (!still) play[1](true); };
  return <section aria-label={"History of " + props.name} style={{ background: "radial-gradient(ellipse at 28% 40%,#21140a 0%,#120b06 45%,#0b0805 100%)", border: "1px solid #3a2714", borderRadius: 14, padding: "20px 20px 16px", marginBottom: 14, color: "#f0dcb8", overflow: "hidden" }}>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "18px 30px", alignItems: "center" }}>
      <div ref={box} style={{ flex: "1 1 min(100%,380px)", maxWidth: 600, margin: "0 auto", minWidth: 0 }}><div ref={turn} role="img" aria-label={"Shadow puppets made of sand, inside an hourglass. " + e.y + ": " + e.t} style={{ position: "relative", width: "100%", aspectRatio: "640 / 664" }}><canvas ref={back} style={lay} /><canvas ref={sandc} style={lay} /><canvas ref={front} style={lay} /></div></div>
      <div style={{ flex: "1 1 min(100%,330px)", minWidth: 0 }}>
        <div aria-live={play[0] ? "off" : "polite"} style={{ minHeight: 246 }}><div style={{ fontFamily: serif, fontSize: "clamp(38px,6vw,58px)", lineHeight: 1, color: e.tone > 0.5 ? "#e8856a" : sand }}>{e.y}</div><p style={{ fontFamily: serif, fontSize: 19, lineHeight: 1.55, color: "#f7e8cd", margin: "12px 0 0" }}>{e.t}</p>
          {e.by && <p style={{ fontSize: 14, lineHeight: 1.5, color: "#f0dcb8", margin: "12px 0 0", borderLeft: "3px solid #b3321d", paddingLeft: 11 }}>Responsible: <b>{e.by}</b></p>}
          <p style={{ fontSize: 12, color: "#b99c70", margin: "10px 0 0" }}>Read more: {e.src.map(function (s, j) { return <span key={s[1]}>{j ? " · " : ""}<a href={s[1]} target="_blank" rel="noopener noreferrer" style={{ color: sand }}>{s[0]}</a></span>; })}</p></div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", margin: "16px 0 12px" }}>{!still && <button type="button" onClick={function () { if (!play[0] && i === S.length - 1 && g.current.resting()) return go(0); play[1](!play[0]); }} style={Object.assign({}, btn, { background: "#3a2410", borderColor: sand, color: "#ffe9c4", minWidth: 92 })}>{play[0] ? "Pause" : i === S.length - 1 ? "Play again" : "Play"}</button>}<button type="button" style={btn} disabled={i === 0} onClick={function () { go(i - 1); }}>Back</button><button type="button" style={btn} disabled={i === S.length - 1} onClick={function () { go(i + 1); }}>Next</button><span style={{ fontSize: 12, color: "#b99c70" }}>{i + 1} of {S.length}</span></div>
        <ol ref={list} tabIndex="0" aria-label="Timeline" style={{ position: "relative", listStyle: "none", margin: 0, padding: 0, maxHeight: 232, overflowY: "auto", borderTop: "1px solid #3a2714" }}>{S.map(function (q, j) { var on = j === i; return <li key={j}><button type="button" aria-current={on ? "step" : undefined} onClick={function () { go(j); }} style={{ display: "flex", gap: 12, width: "100%", textAlign: "left", background: on ? "#2b1a0b" : "none", border: 0, borderBottom: "1px solid #2a1b0d", padding: "9px 8px", fontFamily: "inherit", cursor: "pointer", color: on ? "#ffe9c4" : "#cfb48a", fontSize: 13, lineHeight: 1.5 }}><b style={{ flex: "0 0 48px", color: q.tone > 0.5 ? "#e8856a" : sand }}>{q.y}</b><span>{q.t}</span></button></li>; })}</ol>
      </div>
    </div>
    <p style={{ fontSize: 12, lineHeight: 1.6, color: "#b99c70", margin: "14px 0 0" }}>Shows slavery, colonial violence and war. The puppets stand for people and events. They are not portraits, and the scenes are not drawn from photographs.</p>
  </section>;
}
