// The valve on the bench: turn it, pull it apart, find the bad part and put it right.
import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { makeValve, hue, PARTS, ORDER } from "./valve.js";
import { TAGS, FAULTS, IDS, isolate, repair, restore } from "../../sim/vessel";
import { C, BTN, GO, CLR } from "./ui";

function bench(host, o) {
  var junk = [], keep = function (x) { junk.push(x); return x; }, R = new THREE.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.outputEncoding = THREE.sRGBEncoding; R.domElement.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y"; host.appendChild(R.domElement);
  var scene = new THREE.Scene(); scene.background = hue(0x1d252a); var cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60), ctl = new OrbitControls(cam, R.domElement); ctl.enablePan = false; ctl.enableZoom = false; ctl.enableDamping = true; ctl.minPolarAngle = 0.6; ctl.maxPolarAngle = 1.7;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x47525a, 0.95)); [[3, 5, 4, 1.25], [-4, 2, -3, 0.5]].forEach(function (l) { var d = new THREE.DirectionalLight(0xffffff, l[3]); d.position.set(l[0], l[1], l[2]); scene.add(d); });
  var v = makeValve(keep, { big: true }); scene.add(v.group); var apart = 0, sel = null, list = ORDER.map(function (k) { return v.parts[k]; }), crust = null, base = {}; ORDER.forEach(function (k) { base[k] = v.mats[k].color.clone(); });
  // Scale on the plug, a torn diaphragm, a cut seat or crushed packing, shown where it is.
  var show = function (f) { if (crust) { crust.parent.remove(crust); crust = null; } ORDER.forEach(function (k) { v.mats[k].color.copy(base[k]); }); if (!f) return; crust = new THREE.Group(); var m = keep(new THREE.MeshStandardMaterial({ color: hue(f === "air" ? 0x0b0c0e : f === "worn" ? 0x3a2a1a : 0x9a6a3a), roughness: 1 })); if (f === "stuck") for (var i = 0; i < 46; i++) { var a = i * 2.4, q = new THREE.Mesh(keep(new THREE.DodecahedronGeometry(0.014 + (i % 5) * 0.006)), m); q.position.set(0.152 * Math.cos(a), -0.1 + (i % 9) * 0.02, 0.152 * Math.sin(a)); crust.add(q); } if (f === "air") { var t = new THREE.Mesh(keep(new THREE.BoxGeometry(0.2, 0.034, 0.03)), m); t.position.set(0.31, 1.661, 0.08); t.rotation.y = 0.5; crust.add(t); } if (f === "worn") [0.2, 1.1, 2.9].forEach(function (a) { var g = new THREE.Mesh(keep(new THREE.BoxGeometry(0.09, 0.07, 0.035)), m); g.position.set(0.165 * Math.cos(a), -0.155, 0.165 * Math.sin(a)); g.rotation.y = -a; crust.add(g); }); if (f === "sticky") v.mats.packing.color.copy(hue(0xa04a2a)); v.parts[FAULTS[f].part].add(crust); };
  var size = function () { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); cam.position.set(3.4, 1.9, 4.6); ctl.target.set(0, 0.85, 0); var ro = new ResizeObserver(size); ro.observe(host);
  var el = R.domElement, down = null, ray = new THREE.Raycaster(), hit = function (e) { var b = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); var h = ray.intersectObjects(list, true)[0], q = h && h.object; while (q && !(q.userData && q.userData.part)) q = q.parent; return q ? q.userData.part : null; };
  var pd = function (e) { down = [e.clientX, e.clientY]; }, pu = function (e) { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { var k = hit(e); if (k) o.pick(k); } down = null; }; el.addEventListener("pointerdown", pd); el.addEventListener("pointerup", pu);
  var near = 6, aim = 0.85, raf, last = 0, tick = function (t) { raf = requestAnimationFrame(tick); var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (document.hidden) return; var want = o.apart(); apart += o.still ? want - apart : (want - apart) * Math.min(1, dt * 7); v.set(o.pos(), apart); var mid = 0.85 + apart * 1.5, far = Math.max(5.4, 4.2 / Math.max(0.35, cam.aspect)) + apart * 4.2; if (sel && apart > 0.6) { var bx = new THREE.Box3().setFromObject(v.parts[sel]); mid = sel === "plug" ? bx.min.y + 0.3 : (bx.min.y + bx.max.y) / 2; far = 2.9 / Math.min(1, Math.max(0.5, cam.aspect)); } var g = o.still ? 1 : Math.min(1, dt * 5); near += (far - near) * g; aim += (mid - aim) * g; var d = cam.position.clone().sub(ctl.target).normalize(); ctl.target.y = aim; cam.position.copy(ctl.target).addScaledVector(d, near); ctl.update(); ORDER.forEach(function (k) { v.mats[k].emissive.copy(hue(k === sel ? 0x1f7a5a : 0)); }); R.render(scene, cam); }; raf = requestAnimationFrame(tick);
  return { select: function (k) { sel = k; }, fault: show, dispose: function () { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener("pointerdown", pd); el.removeEventListener("pointerup", pu); ctl.dispose(); junk.forEach(function (x) { x.dispose(); }); R.dispose(); if (el.parentNode) el.parentNode.removeChild(el); } };
}

export default function Bench(props) {
  var k = props.sel || "water", s = props.s, l = s.loops[k], f = l.fault ? l.fault.type : null, host = useRef(null), run = useRef(null), ap = useState(0), part = useState(null), msg = useState(null), bad = useState(false), live = useRef({});
  live.current = { apart: ap[0], pos: l.pos }; var locked = l.isolated && !s.replay;
  useEffect(function () { if (!host.current) return; try { run.current = bench(host.current, { apart: function () { return live.current.apart; }, pos: function () { return live.current.pos; }, pick: part[1], still: window.matchMedia("(prefers-reduced-motion: reduce)").matches }); } catch (e) { console.warn("3D view: " + e.message); bad[1](true); return; } return function () { run.current.dispose(); run.current = null; }; }, []);
  useEffect(function () { msg[1](null); part[1](null); ap[1](0); }, [k]);
  useEffect(function () { if (run.current) run.current.fault(f); }, [f, k]); useEffect(function () { if (run.current) run.current.select(part[0]); }, [part[0]]);
  var p = part[0] && PARTS[part[0]], guilty = f && part[0] === FAULTS[f].part, act = function (fn) { return function () { msg[1](fn() || null); props.touch(); }; };
  return (
    <div className="g-two" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,330px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, C.card, { padding: 0, overflow: "hidden" })}>
        {bad[0] ? <p role="alert" style={Object.assign({}, C.p, { padding: 20 })}>The 3D view needs graphics support (WebGL), which is off in this browser. The parts are listed beside it.</p> : <div ref={host} role="img" aria-label="Control valve in 3D. Its parts are listed beside it." style={{ height: "clamp(360px, 62vh, 620px)" }} />}
        <label style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderTop: "1px solid #24282c", fontSize: 13, color: "#e4e8ea" }}>Together<input type="range" min="0" max="100" value={ap[0] * 100} onChange={function (e) { if (!locked && !s.replay && +e.target.value > 4) { if (e.target.dataset.held !== "1") { e.target.dataset.held = "1"; props.note("unsafe"); setTimeout(function (b) { b.dataset.held = ""; }, 1500, e.target); } msg[1]("Isolate the valve first. Opening a valve under pressure can kill."); ap[1](0); return; } ap[1](e.target.value / 100); }} aria-label="Take the valve apart" style={{ flex: 1 }} />Apart</label>
      </section>
      <div style={{ display: "grid", gap: 16 }}>
        <section style={C.card}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>{IDS.map(function (i) { return <button key={i} type="button" aria-pressed={i === k} onClick={function () { props.pick(i); }} style={Object.assign({}, BTN, i === k ? { borderColor: CLR[i], color: CLR[i] } : {})}>{TAGS[i].valve}</button>; })}</div>
          <h2 style={C.h}>{TAGS[k].name}, {TAGS[k].valve}</h2><p style={C.p}>{TAGS[k].service}. Signal {Math.round(l.op)}%, position {Math.round(l.pos)}%.{Math.abs(l.op - l.pos) > 4 && !l.isolated ? " They should match." : ""}</p>
          {!s.replay && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            {!l.isolated ? <button type="button" style={GO} onClick={act(function () { isolate(s, k); })}>1. Isolate and use the bypass</button> : <><button type="button" style={ap[0] > 0.5 ? BTN : GO} onClick={function () { ap[1](ap[0] > 0.5 ? 0 : 1); }}>{ap[0] > 0.5 ? "Put it together" : "2. Take it apart"}</button><button type="button" style={f || ap[0] > 0.05 ? Object.assign({}, BTN, { opacity: 0.5 }) : GO} disabled={!!f || ap[0] > 0.05} onClick={act(function () { restore(s, k); })}>4. Back in service</button></>}
          </div>}
          {l.isolated && !s.replay && <label style={{ display: "block", fontSize: 13, color: "#c8ced2", marginTop: 12 }}>Bypass, by hand: {Math.round(l.bypass)}% open<input type="range" min="0" max="100" value={l.bypass} onChange={function (e) { l.bypass = +e.target.value; props.touch(); }} style={{ width: "100%" }} /></label>}
          {msg[0] && <p role="status" style={{ fontSize: 13, color: "#fbbf24", marginTop: 10 }}>{msg[0]}</p>}
          {l.isolated && f && !s.replay && <p style={Object.assign({}, C.dim, { marginTop: 10 })}>While the valve is out, nobody holds this {k === "gas" ? "pressure" : "level"} but you. Watch it.</p>}
        </section>
        <section style={C.card}>
          <h2 style={C.h}>{p ? p[0] : "Parts"}</h2>
          {p ? <div aria-live="polite"><p style={C.p}>{p[1]}</p><p style={Object.assign({}, C.p, { marginTop: 6 })}>{p[2]}</p>
            {ap[0] > 0.5 && !s.replay && <div style={{ marginTop: 12 }}>{guilty ? <p style={{ fontSize: 13, color: "#fca5a5", marginBottom: 10 }}>Found it. {FAULTS[f].cause}</p> : <p style={Object.assign({}, C.dim, { marginBottom: 10 })}>This part looks sound.</p>}<button type="button" style={guilty ? GO : BTN} onClick={act(function () { var r = repair(s, k, part[0]); if (r) props.note("wrong"); return r || "Fixed. Put the valve together and back in service."; })}>3. Clean or replace</button></div>}
            <button type="button" style={Object.assign({}, BTN, { marginTop: 12 })} onClick={function () { part[1](null); }}>All parts</button></div>
            : ORDER.map(function (x) { return <button key={x} type="button" onClick={function () { part[1](x); }} style={{ display: "block", width: "100%", minHeight: 34, textAlign: "left", background: "none", border: 0, borderBottom: "1px solid #1c2023", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>{PARTS[x][0]}</button>; })}
        </section>
      </div>
    </div>
  );
}
