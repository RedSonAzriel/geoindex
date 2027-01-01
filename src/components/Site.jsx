// Walk a site: one running separator shown five ways (3D, drawing, valve bench, control room, replay), for any basin or project.
import { useState, useEffect, useRef, useMemo } from "react";
import { site, siteList, BASES } from "../sim/site";
import { breakValve, restart, timeLeft, TAGS, IDS, FAULTS } from "../sim/vessel";
import { create, step, breakUnit, calm as settled, UNITS, PLANT_FAULTS } from "../sim/plant";
import { lesson, blank } from "../sim/lessons";
import { asked } from "../route";
import { buildSite } from "./site/scene";
import Drawing from "./site/Drawing";
import Bench from "./site/Bench";
import Plant from "./site/Plant";
import Teach, { Running } from "./site/Teach";
import Room from "./site/Room";
import Replay, { frame } from "./site/Replay";
import { C, BTN, GO, INP, CLR, mins } from "./site/ui";
import { useIsMobile } from "./useIsMobile";

var VIEWS = [["walk", "Walk the site"], ["drawing", "Drawing"], ["bench", "Take a valve apart"], ["plant", "Rest of the plant"], ["room", "Control room"], ["replay", "Replay your data"]];
var GOTO = [["outside", "Outside"], ["separator", "Separator"], ["water", "Water valve"], ["pumps", "Pumps"], ["compressor", "Compressor"], ["control", "Control room"], ["deck", "Deck edge"]], SPEEDS = [[1, "Real time"], [10, "10 times"], [60, "60 times"]];
var n0 = function (x) { return Math.round(x).toLocaleString("en-US"); }, calm = function () { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; };

function Stick(props) {
  var at = useState([0, 0]), box = useRef(null), on = useRef(false), move = function (e) { if (!on.current) return; var b = box.current.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2, m = Math.max(1, Math.hypot(x, y)); at[1]([x / m, y / m]); props.move(x / m, y / m); }, end = function () { on.current = false; at[1]([0, 0]); props.move(0, 0); };
  return <div ref={box} aria-hidden="true" onPointerDown={function (e) { on.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} style={{ position: "absolute", left: 14, bottom: 14, width: 104, height: 104, borderRadius: 60, background: "rgba(11,14,16,.55)", border: "1px solid rgba(228,232,234,.35)", touchAction: "none" }}><div style={{ position: "absolute", left: 32 + at[0][0] * 32, top: 32 - at[0][1] * 32, width: 40, height: 40, borderRadius: 20, background: "rgba(228,232,234,.75)" }} /><span style={{ position: "absolute", left: 0, right: 0, bottom: -1, textAlign: "center", fontSize: 11, color: "#e4e8ea", pointerEvents: "none" }}>Walk</span></div>;
}
function Walk(props) {
  var host = useRef(null), run = useRef(null), bad = useState(false), glass = useState(true), full = useState(false), wrap = useRef(null), spec = props.spec;
  useEffect(function () {
    if (!host.current) return; var r;
    try { r = run.current = buildSite(host.current, spec, { state: props.state, pick: props.pick, small: props.small, still: calm() }); } catch (e) { console.warn("3D view: " + e.message); bad[1](true); return; }
    r.glass(glass[0]); r.storm(props.storm); r.select(props.sel); if (props.start) r.goTo(props.start); if (import.meta.env.VITE_TEST_MAP) window.__site = r; return function () { r.dispose(); run.current = null; };
  }, [spec]);
  useEffect(function () { if (run.current) run.current.glass(glass[0]); }, [glass[0]]); useEffect(function () { if (run.current) run.current.storm(props.storm); }, [props.storm]); useEffect(function () { if (run.current) run.current.select(props.sel); }, [props.sel]);
  useEffect(function () { var f = function () { full[1](!!document.fullscreenElement); }; document.addEventListener("fullscreenchange", f); return function () { document.removeEventListener("fullscreenchange", f); }; }, []);
  if (bad[0]) return <section style={C.card}><p role="alert" style={C.p}>The 3D site needs graphics support (WebGL), which is off in this browser. The drawing, control room and replay still work.</p></section>;
  var chip = Object.assign({}, BTN, { background: "rgba(15,17,19,.86)", padding: "0 11px", fontSize: 12 }), lit = { borderColor: "#34d399", color: "#34d399" }, s = props.s, hot = s.tripped || (s.alarms[0] && s.alarms[0][2]) || (s.plant && s.plant.alarms[0] && s.plant.alarms[0][1]);
  return (
    <section ref={wrap} style={{ position: "relative", borderRadius: 12, overflow: "hidden", border: "1px solid #24282c", background: "#0f1113" }}>
      <div ref={host} style={{ height: full[0] ? "100vh" : props.small ? "clamp(360px, 60vh, 560px)" : "clamp(400px, 68vh, 760px)" }} />
      <div style={{ position: "absolute", left: 12, right: 12, top: 12, display: "flex", flexWrap: "wrap", gap: 6, pointerEvents: "none" }}>{GOTO.map(function (g) { return <button key={g[0]} type="button" style={Object.assign({}, chip, { pointerEvents: "auto" })} onClick={function () { if (run.current) { run.current.goTo(g[0]); run.current.focus(); } }}>{g[1]}</button>; })}</div>
      <div style={{ position: "absolute", right: 12, bottom: 12, display: "flex", flexDirection: props.small ? "column" : "row", gap: 6 }}><button type="button" aria-pressed={props.storm} style={Object.assign({}, chip, props.storm ? lit : {})} onClick={function () { props.setStorm(!props.storm); }}>{props.storm ? "Calm the storm" : "Roll in a storm"}</button><button type="button" aria-pressed={glass[0]} style={Object.assign({}, chip, glass[0] ? lit : {})} onClick={function () { glass[1](!glass[0]); }}>See inside</button>{document.fullscreenEnabled && <button type="button" style={chip} onClick={function () { if (document.fullscreenElement) document.exitFullscreen(); else wrap.current.requestFullscreen(); }}>{full[0] ? "Leave full screen" : "Full screen"}</button>}</div>
      {hot && <div role="status" style={{ position: "absolute", left: props.small ? 12 : "50%", transform: props.small ? undefined : "translateX(-50%)", bottom: props.small ? 126 : 12, background: "rgba(60,16,16,.9)", border: "1px solid #f87171", borderRadius: 8, color: "#fee2e2", padding: "8px 14px", fontSize: 13, fontWeight: 600 }}>{s.tripped ? "Shut down: " + s.tripped.toLowerCase() : hot}</div>}
      {props.small && <Stick move={function (x, y) { if (run.current) run.current.stick(x, y); }} />}
    </section>
  );
}

// The lesson ticks itself off from what the reader has really done.
function Lesson(props) {
  var d = props.done, steps = [["broke", "Break a valve, or let us pick one"], ["saw", "Notice it: a trend, an alarm, or a signal and position that differ"], ["found", "Follow the drawing to that valve"], ["safe", "Isolate it before you touch it"], ["fixed", "Take it apart and fix the right part"], ["back", "Put it back in service, with the levels normal"]], next = steps.findIndex(function (s) { return !d[s[0]]; });
  return <section style={C.card}><h2 style={C.h}>Your first upset</h2><ol style={{ listStyle: "none", margin: 0, padding: 0 }}>{steps.map(function (s, i) { return <li key={s[0]} style={{ display: "flex", gap: 10, fontSize: 13, lineHeight: 1.5, padding: "4px 0", color: d[s[0]] ? "#9aa3aa" : i === next ? "#f4f6f7" : "#9aa3aa", fontWeight: i === next ? 600 : 400 }}><span aria-label={d[s[0]] ? "Done" : "To do"} style={{ color: d[s[0]] ? "#34d399" : "#9aa3aa", width: 14 }}>{d[s[0]] ? "✓" : i + 1}</span>{s[1]}</li>; })}</ol>{next < 0 && <p style={{ fontSize: 13, color: "#34d399", marginTop: 8 }}>Done. Try a different valve or fault.</p>}</section>;
}

export default function Site(props) {
  var small = useIsMobile(), list = useMemo(siteList, []), id = site(props.id) ? props.id : "project-venus", base = useState(null), spec = useMemo(function () { return site(id, base[0]); }, [id, base[0]]);
  var sim = useRef(null), made = useRef(null), tick = useState(0), view = useState("walk"), sel = useState(null), speed = useState(10), pause = useState(false), storm = useState(false), rec = useState(null), done = useState({}), hidden = useRef(null), start = useRef(null), fk = useState("water"), ft = useState("stuck"), q = useState(""), run = useState(null), on = useRef(null), unit = useState(null), seen = useRef(false); on.current = run[0];
  if (made.current !== spec) { made.current = spec; sim.current = create(spec); step(sim.current, 1800); sim.current.log = []; }
  var touch = function () { tick[1](function (n) { return n + 1; }); }, mark = function (k) { done[1](function (d) { if (d[k]) return d; var o = Object.assign({}, d); o[k] = true; return o; }); };
  useEffect(function () { done[1]({}); hidden.current = null; rec[1](null); run[1](null); var a = lesson(asked("lesson", "/site/" + id)); if (a && !seen.current) begin(a.id); seen.current = true; }, [spec]);
  // A lesson runs on a fresh plant. What the trainee does is kept in r; score() turns it into marks.
  function begin(lid) { var l = lesson(lid), s = sim.current = create(spec); step(s, 1800); l.start(s); s.log = []; s.plant.flared = s.plant.dirty = 0; rec[1](null); hidden.current = null; done[1]({}); pause[1](false); run[1]({ l: l, r: blank(), t0: s.t, down: false, over: null }); view[1]("walk"); window.history.replaceState(window.history.state, "", window.location.pathname + "?lesson=" + lid); }
  function finish() { var g = on.current; if (g && !g.over) { run[1](Object.assign({}, g, { over: { flared: sim.current.plant.flared, dirty: sim.current.plant.dirty } })); pause[1](true); } }
  function leave() { run[1](null); pause[1](false); window.history.replaceState(window.history.state, "", window.location.pathname); }
  function watch() { var g = on.current, s = sim.current; if (!g || g.over) return; var t = s.t - g.t0, l = g.l, v = l.valve && s.loops[l.valve]; if (s.tripped && !g.down) g.r.trips++; g.down = !!s.tripped; if (g.r.found === null && (!v || v.isolated || !v.fault) && (!l.unit || !s.plant.faults[l.unit])) g.r.found = t; if (settled(s)) { g.r.done = t; finish(); } else if (t > l.minutes * 60) finish(); }
  var note = function (k) { var g = on.current; if (g && !g.over) g.r[k]++; };
  useEffect(function () { var last = performance.now(), t = setInterval(function () { var n = performance.now(), dt = Math.min(0.5, (n - last) / 1000); last = n; if (!pause[0] && !document.hidden && !rec[0]) { sim.current.sloshing = storm[0] && (spec.base === "semi" || spec.base === "ship") ? 5 : 0; step(sim.current, dt * speed[0]); watch(); } touch(); }, 200); return function () { clearInterval(t); }; }, [speed[0], pause[0], storm[0], spec, !!rec[0]]);
  var live = sim.current, s = rec[0] ? frame(spec, rec[0].f, rec[0].map, rec[0].t, rec[0].unit) : live, cur = useRef(s); cur.current = s;
  var fk0 = hidden.current, fl = fk0 && live.loops[fk0];
  useEffect(function () { if (!fk0 || rec[0]) return; if (Math.abs(fl.op - fl.pos) > 5 && (view[0] === "room" || view[0] === "drawing") || live.alarms.length || live.tripped) mark("saw"); if (fl.isolated) mark("safe"); if (!fl.fault) mark("fixed"); if (!fl.fault && !fl.isolated && !live.tripped && !live.alarms.length) mark("back"); });
  var pick = function (k) { if (k === "treat") k = "water-unit"; var un = k.replace("-unit", ""); if (k === "water-unit" || (UNITS[k] && k !== "water")) { unit[1](un); view[1]("plant"); return; } if (k === "control") { view[1]("room"); return; } if (k === "separator") { view[1]("drawing"); return; } sel[1](k); if (k === hidden.current) mark("found"); view[1]("bench"); };
  var smash = function (k, type, say) { live.plant.faults = {}; if (k[0] === "u") { IDS.forEach(function (i) { live.loops[i].fault = null; }); breakUnit(live, k.slice(2), type); hidden.current = null; done[1]({}); if (say) unit[1](k.slice(2)); touch(); return; } IDS.forEach(function (i) { live.loops[i].fault = null; }); breakValve(live, k, type); if (k === "water") live.waterUp = 1.45; else live.inflow = 1.25; hidden.current = k; done[1]({ broke: true }); if (say) sel[1](k); touch(); };
  var kit = fk[0][0] === "u" ? PLANT_FAULTS[fk[0].slice(2)] : FAULTS;
  var left = ["water", "oil"].map(function (k) { return [k, rec[0] ? null : timeLeft(live, k)]; }).filter(function (x) { return x[1] !== null && x[1] < 5400; }).sort(function (a, b) { return a[1] - b[1]; })[0];
  var hits = q[0].trim() ? list.filter(function (x) { return (x.name + " " + x.country).toLowerCase().indexOf(q[0].trim().toLowerCase()) >= 0; }).slice(0, 8) : [];
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <section style={Object.assign({}, C.card, { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 16, alignItems: "start" })}>
        <div><div style={{ fontSize: 12, color: "#9aa3aa" }}>{spec.place} · {BASES[spec.base]}{spec.depth ? " in about " + n0(spec.depth) + " m of water" : ""}</div><h2 style={{ fontSize: 20, fontWeight: 700, color: "#f4f6f7", margin: "3px 0 6px", lineHeight: 1.3 }}>{spec.name}</h2><p style={C.p}>A practice site made from GeoIndex's records, not the real plant. {spec.trains > 1 ? spec.trains + " separators would share the flow. You run one: " : "One separator: "}{n0(spec.each.oil)} barrels of oil, {n0(spec.each.water)} of water and {spec.each.gas < 10 ? spec.each.gas.toFixed(1) : n0(spec.each.gas)} million cubic feet of gas a day.</p></div>
        <div><input aria-label="Find another site" placeholder="Find any basin or project" value={q[0]} onChange={function (e) { q[1](e.target.value); }} style={INP} />{hits.length > 0 && <div style={{ border: "1px solid #24282c", borderRadius: 8, marginTop: 6, overflow: "hidden" }}>{hits.map(function (x) { return <button key={x.id} type="button" onClick={function () { q[1](""); base[1](null); start.current = null; props.onSite(x.id); }} style={{ display: "flex", justifyContent: "space-between", gap: 10, width: "100%", minHeight: 40, alignItems: "center", textAlign: "left", background: "#0f1113", border: 0, borderBottom: "1px solid #1c2023", color: "#e4e8ea", padding: "6px 12px", fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}><span>{x.name}</span><span style={{ color: "#9aa3aa", fontSize: 12, whiteSpace: "nowrap" }}>{x.kind}, {x.country}</span></button>; })}</div>}{q[0].trim() && !hits.length && <p style={Object.assign({}, C.dim, { marginTop: 6 })}>Nothing by that name.</p>}
          <select aria-label="Kind of site" value={spec.base} onChange={function (e) { base[1](e.target.value); start.current = null; }} style={Object.assign({}, INP, { marginTop: 8 })}>{Object.keys(BASES).map(function (b) { return <option key={b} value={b}>{BASES[b]}{b === spec.usual ? " (most likely here)" : ""}</option>; })}</select></div>
      </section>
      <div role="tablist" aria-label="Views" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{VIEWS.map(function (v) { var on = view[0] === v[0]; return <button key={v[0]} type="button" role="tab" aria-selected={on} onClick={function () { view[1](v[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#2d3237"), background: on ? "#34d399" : "#171a1d", color: on ? "#06281d" : "#c8ced2" }}>{v[1]}</button>; })}</div>
      {rec[0] && view[0] !== "replay" && <p role="status" style={{ fontSize: 13, color: "#fbbf24" }}>Showing {rec[0].demo ? "the made-up recording" : "your recording"}, not the live model. <button type="button" onClick={function () { rec[1](null); }} style={{ background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, cursor: "pointer", padding: "4px 0" }}>Back to the live model</button></p>}
      {view[0] === "walk" && <Walk key={id + spec.base} spec={spec} s={s} state={function () { return cur.current; }} pick={pick} sel={sel[0]} small={small} storm={storm[0]} setStorm={storm[1]} start={start.current} />}
      {view[0] === "drawing" && <section style={C.card}><Drawing s={s} sel={sel[0]} pick={pick} /></section>}
      {view[0] === "bench" && <Bench s={s} sel={sel[0]} pick={function (k) { sel[1](k); if (k === hidden.current) mark("found"); }} touch={touch} note={note} />}
      {view[0] === "plant" && <Plant spec={spec} s={s} sel={unit[0]} touch={touch} note={note} />}
      {view[0] === "room" && <Room s={s} pick={pick} touch={touch} />}
      {view[0] === "replay" && <Replay spec={spec} s={s} rec={rec[0]} setRec={rec[1]} />}
      {view[0] !== "replay" && !rec[0] && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,290px),1fr))", gap: 16, alignItems: "start" }}>
        <section style={C.card}>
          <h2 style={C.h}>Right now</h2>
          <div aria-live="off">{IDS.map(function (k) { var hot = s.alarms.some(function (a) { return a[0] === k; }); return <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "5px 0", color: "#e4e8ea" }}><span><i style={{ display: "inline-block", width: 9, height: 9, borderRadius: 5, background: CLR[k], marginRight: 8 }} />{TAGS[k].reads}</span><b className="g-num" style={{ color: hot ? "#f87171" : "#f4f6f7" }}>{s.pv[k].toFixed(k === "gas" ? 1 : 0)}{k === "gas" ? " bar" : "%"}</b></div>; })}</div>
          <p role="status" style={{ fontSize: 13, color: live.tripped || live.alarms.length || live.plant.alarms.length ? "#fca5a5" : "#34d399", margin: "8px 0 0" }}>{live.tripped ? "Shut down: " + live.tripped.toLowerCase() : live.alarms.length || live.plant.alarms.length ? live.alarms.map(function (a) { return a[2]; }).concat(live.plant.alarms.map(function (a) { return a[1]; })).join(". ") : "Running normally"}</p>
          {left && !live.tripped && live.alarms.length > 0 && <p style={Object.assign({}, C.dim, { marginTop: 4 })}>At this rate the {TAGS[left[0]].reads.toLowerCase()} shuts the plant down in {mins(left[1])} of plant time.</p>}
          {live.tripped && <button type="button" style={Object.assign({}, GO, { marginTop: 10 })} onClick={function () { restart(live); touch(); }}>Restart at normal levels</button>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12, alignItems: "center" }}><button type="button" style={BTN} onClick={function () { pause[1](!pause[0]); }}>{pause[0] ? "Carry on" : "Pause"}</button><select aria-label="Speed" value={speed[0]} onChange={function (e) { speed[1](+e.target.value); }} style={Object.assign({}, INP, { width: "auto", height: 38, fontSize: 13 })}>{SPEEDS.map(function (x) { return <option key={x[0]} value={x[0]}>{x[1]}</option>; })}</select></div>
        </section>
        {run[0] ? <Running run={run[0]} s={live} now={live.t - run[0].t0} where={spec.name} start={begin} stop={finish} leave={leave} /> : <>
        <section style={C.card}>
          <h2 style={C.h}>Break something</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}><select aria-label="What to break" value={fk[0]} onChange={function (e) { var v = e.target.value; fk[1](v); ft[1](Object.keys(v[0] === "u" ? PLANT_FAULTS[v.slice(2)] : FAULTS)[0]); }} style={Object.assign({}, INP, { fontSize: 13 })}>{IDS.map(function (k) { return <option key={k} value={k}>{TAGS[k].name}</option>; })}{Object.keys(PLANT_FAULTS).map(function (k) { return <option key={k} value={"u:" + k}>{UNITS[k].name}</option>; })}</select><select aria-label="What goes wrong" value={ft[0]} onChange={function (e) { ft[1](e.target.value); }} style={Object.assign({}, INP, { fontSize: 13 })}>{Object.keys(kit).map(function (k) { return <option key={k} value={k}>{kit[k].name || kit[k][0]}</option>; })}</select></div>
          <p style={Object.assign({}, C.dim, { margin: "8px 0 10px" })}>{kit[ft[0]].sign || kit[ft[0]][1]}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" style={GO} onClick={function () { smash(fk[0], ft[0], true); }}>Break it</button><button type="button" style={BTN} onClick={function () { var t = Object.keys(FAULTS); smash(IDS[Math.floor(Math.random() * 3)], t[Math.floor(Math.random() * t.length)], false); }}>Surprise me</button></div>
          <label style={{ display: "block", fontSize: 13, color: "#c8ced2", marginTop: 14 }}>Flow from the wells: {Math.round(live.inflow * 100)}%<input type="range" min="40" max="150" value={live.inflow * 100} onChange={function (e) { live.inflow = e.target.value / 100; touch(); }} style={{ width: "100%" }} /></label>
          <label style={{ display: "block", fontSize: 13, color: "#c8ced2", marginTop: 6 }}>Water in it: {Math.round(live.waterUp * 100)}% of usual<input type="range" min="40" max="200" value={live.waterUp * 100} onChange={function (e) { live.waterUp = e.target.value / 100; touch(); }} style={{ width: "100%" }} /></label>
          <button type="button" style={Object.assign({}, BTN, { marginTop: 8 })} onClick={function () { live.slug = 90; touch(); }}>Send a slug of liquid</button>
        </section>
        <Lesson done={done[0]} />
        <Teach id={id} start={begin} /></>}
      </div>}
      <section style={C.card}><h2 style={C.h}>What this is made from</h2>{spec.from.length > 0 && <p style={C.p}><b>From GeoIndex's records:</b> {spec.from.join(". ")}.</p>}<p style={Object.assign({}, C.p, { marginTop: 6 })}><b>Stand-ins, not known for this place:</b> {spec.guess.join(". ")}.</p><p style={Object.assign({}, C.dim, { marginTop: 8 })}>The layout is typical and the same for every site of its kind. The process is simplified, for learning. No engineer has reviewed it. Do not use it to design, operate or repair real equipment, and always follow the site's own procedures.</p></section>
      {!small && view[0] === "walk" && <p style={C.dim}>Drag to look around. Click the view, then walk with W A S D or the arrow keys. Click the separator, a valve or the control room screens to open them.</p>}
    </div>
  );
}
