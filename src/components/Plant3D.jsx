// A typical oil plant in 3D, sized from the flows the user sets. The layout and sizes come from forecast/plant.js.
import { useState, useEffect, useRef, useMemo } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ST } from "./WellPlanner";
import { Slide } from "./PlanCharts";
import * as P from "../forecast/plant";

var BTN = { minHeight: 38, padding: "0 14px", borderRadius: 8, border: "1px solid #2d3237", background: "#171a1d", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };
var FLOW = { mixed: ["#a78bfa", "From the wells"], oil: ["#34d399", "Oil"], water: ["#60a5fa", "Water"], gas: ["#fbbf24", "Gas"] };
var BODY = { drum: 0xaeb8bf, tank: 0xa4adb3, pump: 0x3f8f72, block: 0x56616a, manifold: 0x8b7bd0, flare: 0x8a949b };

// three.js lights in linear colour, so colours picked for the screen are converted first.
var hue = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };

function build(host, p, o) {
  var junk = [], keep = function (x) { junk.push(x); return x; }, B = p.bounds, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, size = Math.max(B.x1 - B.x0, B.z1 - B.z0);
  var renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.domElement.style.cssText = "display:block;width:100%;height:100%;cursor:grab;touch-action:pan-y"; host.appendChild(renderer.domElement);
  var scene = new THREE.Scene(); scene.background = hue(0x12171a); scene.fog = new THREE.Fog(0x12171a, size * 1.3, size * 3.2);
  var cam = new THREE.PerspectiveCamera(36, 1, 1, size * 8), ctl = new OrbitControls(cam, renderer.domElement); ctl.enableDamping = true; ctl.maxPolarAngle = 1.48; ctl.minDistance = 20; ctl.maxDistance = size * 3; ctl.enableZoom = false; ctl.autoRotate = !o.still; ctl.autoRotateSpeed = 0.4;
  var home = function () { var k = Math.max(0.92, 1.5 / cam.aspect) * size; ctl.target.set(cx, 0, cz * 0.4); cam.position.set(cx - k * 0.55, k * 0.5, cz * 0.4 + k * 0.92); };
  scene.fog.color.copy(hue(0x12171a)); scene.add(new THREE.HemisphereLight(0xdbe7f0, 0x3a444a, 0.9)); var sun = new THREE.DirectionalLight(0xfff3e0, 1.5); sun.position.set(cx - size * 0.5, size * 0.9, cz + size * 0.35); sun.target.position.set(cx, 0, cz); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); var c = sun.shadow.camera; c.left = c.bottom = -size * 0.75; c.right = c.top = size * 0.75; c.far = size * 2.5; sun.shadow.bias = -0.0006; scene.add(sun, sun.target);
  var mat = function (hex, more) { return keep(new THREE.MeshStandardMaterial(Object.assign({ color: hue(hex), roughness: 0.55, metalness: 0.25 }, more))); }, mesh = function (geo, m, x, y, z) { var q = new THREE.Mesh(keep(geo), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
  var floor = mesh(new THREE.PlaneGeometry(size * 6, size * 6), mat(0x1a2024, { roughness: 1, metalness: 0 }), cx, 0, cz); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; scene.add(floor);
  var grid = new THREE.GridHelper(size * 2, Math.round(size / 5), hue(0x2b3338), hue(0x232b30)); grid.position.set(cx, 0.03, cz); scene.add(grid); keep(grid.geometry); keep(grid.material);

  var groups = {}, steel = mat(0x4b555c), pad = mat(0x2c3439, { roughness: 1, metalness: 0 });
  p.items.forEach(function (it) {
    var g = new THREE.Group(), m = mat(BODY[it.shape]), put = function (q) { g.add(q); return q; }; g.userData = { id: it.id, mat: m };
    if (it.shape === "drum") {
      var r = it.d / 2, y = 1.5 + r, body = put(mesh(new THREE.CylinderGeometry(r, r, it.l, 32), m, 0, y, 0)); body.rotation.z = Math.PI / 2;
      [-1, 1].forEach(function (e) { var h = put(mesh(new THREE.SphereGeometry(r, 24, 16), m, e * it.l / 2, y, 0)); h.scale.x = 0.5; put(mesh(new THREE.BoxGeometry(0.6, 1.5 + r * 0.4, it.d * 0.8), steel, e * it.l * 0.3, (1.5 + r * 0.4) / 2, 0)); });
      put(mesh(new THREE.BoxGeometry(it.l + 3, 0.3, it.d + 2.4), pad, 0, 0.15, 0));
    } else if (it.shape === "tank") {
      put(mesh(new THREE.CylinderGeometry(it.d / 2, it.d / 2, it.h, 48), m, 0, it.h / 2, 0)); put(mesh(new THREE.ConeGeometry(it.d / 2 * 1.01, it.d * 0.07, 48), m, 0, it.h + it.d * 0.035, 0));
      // the wall that would catch a spill
      var w = it.d * 0.72; [[0, w, 2 * w, 0.5], [0, -w, 2 * w, 0.5], [w, 0, 0.5, 2 * w], [-w, 0, 0.5, 2 * w]].forEach(function (b) { put(mesh(new THREE.BoxGeometry(b[2], 1.4, b[3]), pad, b[0], 0.7, b[1])); });
    } else if (it.shape === "pump") for (var i = 0; i < it.n; i++) { var z = (i - (it.n - 1) / 2) * 3.6, b = put(mesh(new THREE.CylinderGeometry(it.d * 0.34, it.d * 0.34, it.l * 0.55, 20), m, -it.l * 0.18, 1.2, z)); b.rotation.z = Math.PI / 2; put(mesh(new THREE.SphereGeometry(it.d * 0.42, 20, 14), m, it.l * 0.3, 1.2, z)); put(mesh(new THREE.BoxGeometry(it.l, 0.5, 2.4), pad, 0, 0.25, z)); }
    else if (it.shape === "manifold") { var h = put(mesh(new THREE.CylinderGeometry(it.d / 2, it.d / 2, it.l, 20), m, 0, 1.2, 0)); h.rotation.x = Math.PI / 2; for (var k = -3; k <= 3; k++) { var s = put(mesh(new THREE.CylinderGeometry(0.22, 0.22, 7, 10), m, -3.5, 1.2, k * 1.15)); s.rotation.z = Math.PI / 2; } }
    else if (it.shape === "flare") { put(mesh(new THREE.CylinderGeometry(it.d / 2, it.d, it.h, 14), m, 0, it.h / 2, 0)); var f = put(mesh(new THREE.ConeGeometry(0.7, 2.6, 12), keep(new THREE.MeshBasicMaterial({ color: hue(0xffb347) })), 0, it.h + 1.3, 0)); f.castShadow = false; g.userData.flame = f; }
    else { put(mesh(new THREE.BoxGeometry(it.l, it.h, it.d), m, 0, it.h / 2, 0)); put(mesh(new THREE.BoxGeometry(it.l + 1, 0.3, it.d + 1), pad, 0, 0.15, 0)); if (it.id === "power" || it.id === "comp") for (var j = -1; j <= 1; j++) put(mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.4, 12), steel, j * it.l * 0.3, it.h + 1.2, 0)); }
    // An unseen box around small things, so they are easy to select on a phone.
    var box = new THREE.Box3().setFromObject(g), sz = box.getSize(new THREE.Vector3()), hit = new THREE.Mesh(keep(new THREE.BoxGeometry(Math.max(sz.x, 7), Math.max(sz.y, 5), Math.max(sz.z, 7))), keep(new THREE.MeshBasicMaterial({ visible: false }))); hit.position.copy(box.getCenter(new THREE.Vector3())); g.add(hit);
    g.position.set(it.x, 0, it.z); scene.add(g); groups[it.id] = g;
  });

  var by = {}, dots = []; p.items.forEach(function (i) { by[i.id] = i; });
  var pm = {}, dm = {}; Object.keys(FLOW).forEach(function (k) { pm[k] = mat(FLOW[k][0], { metalness: 0.1, roughness: 0.5 }); dm[k] = keep(new THREE.MeshBasicMaterial({ color: hue(FLOW[k][0]) })); });
  var pipes = p.pipes.map(function (q, i) {
    var pts = P.route(by[q.from], by[q.to], i).map(function (a) { return new THREE.Vector3(a[0], a[1], a[2]); }).filter(function (a, k, all) { return !k || a.distanceTo(all[k - 1]) > 0.05; }), r = q.what === "gas" ? 0.3 : 0.24, g = new THREE.Group(), len = 0, seg = [];
    for (var k = 1; k < pts.length; k++) { var a = pts[k - 1], b = pts[k], d = a.distanceTo(b), m = mesh(new THREE.CylinderGeometry(r, r, d, 10), pm[q.what], (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m, mesh(new THREE.SphereGeometry(r, 10, 8), pm[q.what], b.x, b.y, b.z)); seg.push([a, b, len, d]); len += d; }
    scene.add(g); if (q.flow > 0) for (var n = 0; n < Math.max(2, Math.round(len / 14)); n++) { var s = new THREE.Mesh(dotGeo(), dm[q.what]); g.add(s); dots.push({ m: s, seg: seg, len: len, at: n / Math.max(2, Math.round(len / 14)) * len }); }
    return { g: g, q: q };
  });
  function dotGeo() { if (!build.dot) build.dot = new THREE.SphereGeometry(0.52, 12, 10); return build.dot; }

  var size2 = function () { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size2(); home(); ctl.update();
  var ro = new ResizeObserver(size2); ro.observe(host);
  var ray = new THREE.Raycaster(), down = null, list = Object.keys(groups).map(function (k) { return groups[k]; });
  var hitAt = function (e) { var b = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); var h = ray.intersectObjects(list, true)[0]; if (!h) return null; var q = h.object; while (q && !(q.userData && q.userData.id)) q = q.parent; return q ? q.userData.id : null; };
  var el = renderer.domElement, pd = function (e) { down = [e.clientX, e.clientY]; ctl.autoRotate = false; }, pu = function (e) { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { var id = hitAt(e); if (id) o.pick(id); } down = null; }, mv = function (e) { if (!down && e.pointerType === "mouse") el.style.cursor = hitAt(e) ? "pointer" : "grab"; };
  el.addEventListener("pointerdown", pd); el.addEventListener("pointerup", pu); el.addEventListener("pointermove", mv);
  var raf, last = 0, tick = function (t) { raf = requestAnimationFrame(tick); var dt = Math.min(0.05, (t - last) / 1000); last = t; if (document.hidden) return; if (!o.still) { dots.forEach(function (d) { d.at = (d.at + dt * 9) % d.len; var s = d.seg.find(function (x) { return d.at <= x[2] + x[3]; }) || d.seg[0]; d.m.position.lerpVectors(s[0], s[1], (d.at - s[2]) / s[3]); }); if (groups.flare) groups.flare.userData.flame.scale.setScalar(0.9 + 0.15 * Math.sin(t / 90)); } ctl.update(); renderer.render(scene, cam); };
  if (o.still) dots.forEach(function (d) { var s = d.seg.find(function (x) { return d.at <= x[2] + x[3]; }); d.m.position.lerpVectors(s[0], s[1], (d.at - s[2]) / s[3]); });
  raf = requestAnimationFrame(tick);
  return {
    select: function (id) { Object.keys(groups).forEach(function (k) { groups[k].userData.mat.emissive.copy(hue(k === id ? 0x1f9d74 : 0x000000)); }); pipes.forEach(function (x) { x.g.visible = !id || x.q.from === id || x.q.to === id; }); },
    zoom: function (k) { cam.position.sub(ctl.target).multiplyScalar(k).add(ctl.target); ctl.autoRotate = false; }, home: home,
    dispose: function () { cancelAnimationFrame(raf); ro.disconnect(); el.removeEventListener("pointerdown", pd); el.removeEventListener("pointerup", pu); el.removeEventListener("pointermove", mv); ctl.dispose(); junk.forEach(function (x) { x.dispose(); }); renderer.dispose(); if (el.parentNode) el.parentNode.removeChild(el); }
  };
}

export default function Plant3D() {
  var vs = useState(P.START), v = vs[0], p = useMemo(function () { return P.plant(v); }, [v]), host = useRef(null), run = useRef(null), ss = useState(null), sel = ss[0], es = useState(false);
  var set = function (k) { return function (x) { var n = Object.assign({}, v); n[k] = x; vs[1](n); }; }, it = !p.bad && p.items.find(function (i) { return i.id === sel; }), name = function (id) { return p.items.find(function (i) { return i.id === id; }).name; }, near = it ? P.feeds(p, it.id) : null;
  useEffect(function () {
    if (p.bad || !host.current) return;
    try { run.current = build(host.current, p, { pick: ss[1], still: window.matchMedia("(prefers-reduced-motion: reduce)").matches }); es[1](false); } catch (e) { es[1](true); return; }
    return function () { if (run.current) run.current.dispose(); run.current = null; };
  }, [p]);
  useEffect(function () { if (run.current) run.current.select(it ? sel : null); }, [sel, p]);
  var btn = Object.assign({}, BTN, { minHeight: 38 }), link = { background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, padding: "4px 10px 4px 0", cursor: "pointer" };
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <section style={Object.assign({}, ST.card, { padding: 0, overflow: "hidden" })}>
        {p.bad ? <p role="alert" style={{ padding: 20, color: "#fca5a5", fontSize: 14 }}>{p.bad}</p> : es[0] ? <p role="alert" style={{ padding: 20, color: "#c8ced2", fontSize: 14, lineHeight: 1.6 }}>The 3D view needs graphics support (WebGL), which is off in this browser. The sizes below still work.</p> : <div style={{ position: "relative" }}><div ref={host} role="img" aria-label={"Typical oil plant in 3D: " + p.items.length + " pieces of equipment. Each can be chosen from the list below."} style={{ height: "clamp(340px, min(62vh, 92vw), 600px)" }} />
          <div style={{ position: "absolute", right: 12, top: 12, display: "flex", gap: 6 }}>{[["+", "Zoom in", 0.8], ["−", "Zoom out", 1.25]].map(function (z) { return <button key={z[1]} type="button" aria-label={z[1]} onClick={function () { run.current && run.current.zoom(z[2]); }} style={Object.assign({}, btn, { width: 40, padding: 0, fontSize: 17 })}>{z[0]}</button>; })}<button type="button" onClick={function () { ss[1](null); run.current && run.current.home(); }} style={btn}>Whole plant</button></div>
          <div style={{ position: "absolute", left: 14, bottom: 12, display: "flex", flexWrap: "wrap", gap: "4px 14px", pointerEvents: "none" }}>{Object.keys(FLOW).filter(function (k) { return p.pipes.some(function (q) { return q.what === k; }); }).map(function (k) { return <span key={k} style={{ fontSize: 12, color: "#e4e8ea" }}><i style={{ display: "inline-block", width: 14, height: 4, borderRadius: 2, background: FLOW[k][0], marginRight: 6, verticalAlign: "middle" }} />{FLOW[k][1]}</span>; })}</div></div>}
      </section>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))", gap: 16, alignItems: "start" }}>
        <section style={ST.card}>
          <h2 style={ST.h}>Flow into the plant</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>{P.SETS.map(function (s) { return <button key={s[0]} type="button" onClick={function () { ss[1](null); vs[1](s[1]); }} style={btn}>{s[0]}</button>; })}</div>
          <Slide label="Oil" show={v.oil.toLocaleString("en-US") + " barrels a day"} min={1000} max={100000} step={1000} value={v.oil} set={set("oil")} />
          <Slide label="Water" show={v.water.toLocaleString("en-US") + " barrels a day"} min={0} max={100000} step={1000} value={v.water} set={set("water")} />
          <Slide label="Gas" show={v.gas + " million cubic feet a day"} min={0} max={100} step={1} value={v.gas} set={set("gas")} />
          <Slide label="Oil storage" show={v.days + (v.days === 1 ? " day" : " days")} min={1} max={10} step={1} value={v.days} set={set("days")} />
        </section>
        {!p.bad && <section style={ST.card}>
          <h2 style={ST.h}>{it ? it.name : "Equipment"}</h2>
          <div aria-live="polite">{it ? <div><p style={Object.assign({}, ST.p, { marginBottom: 8 })}>{it.does}</p>{it.facts.map(function (f) { return <p key={f[0]} style={{ fontSize: 13, color: "#c8ced2", lineHeight: 1.6 }}><span style={{ color: "#9aa3aa" }}>{f[0]}: </span>{f[1]}</p>; })}
            {near.from.length > 0 && <p style={{ fontSize: 13, color: "#9aa3aa", marginTop: 8 }}>Fed by: {near.from.map(function (i) { return <button key={i} type="button" style={link} onClick={function () { ss[1](i); }}>{name(i)}</button>; })}</p>}{near.to.length > 0 && <p style={{ fontSize: 13, color: "#9aa3aa" }}>Feeds: {near.to.map(function (i) { return <button key={i} type="button" style={link} onClick={function () { ss[1](i); }}>{name(i)}</button>; })}</p>}
            {!it.sized && <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Size drawn, not worked out.</p>}<button type="button" style={Object.assign({}, btn, { marginTop: 12 })} onClick={function () { ss[1](null); }}>Show everything</button></div>
            : <p style={Object.assign({}, ST.p, { marginBottom: 10 })}>Select anything in the picture, or here.</p>}</div>
          {!it && p.items.map(function (i) { return <button key={i.id} type="button" onClick={function () { ss[1](i.id); }} style={{ display: "flex", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 36, alignItems: "center", background: "none", border: 0, borderBottom: "1px solid #1c2023", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, textAlign: "left", cursor: "pointer" }}><span>{i.name}</span><span style={{ color: "#9aa3aa", textAlign: "right" }}>{i.sized && i.facts[0] ? i.facts[0][1] : ""}</span></button>; })}
        </section>}
        <section style={ST.card}>
          <h2 style={ST.h}>What this is</h2>
          <p style={ST.p}>A typical layout for these flows, not a design and not any real plant. Spacing, safety distances, pipe sizes and spare equipment all need an engineer.</p>
          <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Separators use the same sizing as the Separator tool, at {P.FIXED.inlet_psia} psi and {P.FIXED.temp_F}°F, one for every {P.FIXED.train_bpd.toLocaleString("en-US")} barrels of liquid a day. Tanks are {P.FIXED.tank_m} m high and {P.FIXED.tank_fill * 100}% usable. Pumps add {P.FIXED.export_bar} bar to the oil and {P.FIXED.inject_bar} to the water, at {P.FIXED.pump * 100}% efficiency. Gas is taken from {P.FIXED.gas_in_psia} to {P.FIXED.gas_out_psia} psi.</p>
        </section>
      </div>
    </div>
  );
}
