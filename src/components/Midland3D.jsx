// The Midland Basin as a 3D block: aerial photo and terrain on top, mapped rock layers on the walls, real wells inside.
// Most of the basin as thin lines, or a 10-mile block with pumpjacks, live weather and the real position of the sun.
import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ST, Row } from "./WellPlanner";
import { Slide, COLS, n0 } from "./PlanCharts";
import { LAYERS, layerDepth, layersOf, slice, zoneText, apiLabel, logUrl, monthLabel } from "../forecast/section";
import * as S from "../forecast/scene3d";

var ROCK = { "Upper Spraberry": "#5b8bc4", "Lower Spraberry": "#3fa39b", Dean: "#d3a544", Wolfcamp: "#8f6ad0", Strawn: "#c25a72" }, ABOVE = "#7a6651", UNKNOWN = "#3b4456";
var VIEWS = [["Most of the basin", 32.01, -101.86, 34], ["Midland County, north", 32.05, -101.95, 5], ["Midland County, south", 31.9, -102.1, 5], ["Upton and Reagan", 31.5, -101.6, 5]];
var FLOOR = 12500, NOW = 203;
var OIL = [[8, "#3b6fb6", "Under 8 barrels a foot"], [14, "#34b89a", "8 to 14"], [20, "#d7c94a", "14 to 20"], [Infinity, "#fb923c", "Over 20"]], NONE = "#8a97ad";
var AGE = [[60, "#fbbf24", "Under 5 years old"], [120, "#60a5fa", "5 to 10 years"], [Infinity, "#e4e8ea", "Over 10 years"]];

function paint(by, d, w) {
  if (by === "age") return AGE.find(function (a) { return NOW - w.month < a[0]; })[1];
  if (by === "oil") return w.oil ? OIL.find(function (a) { return w.oil < a[0]; })[1] : NONE;
  var x = (w.x1 + w.x2) / 2, y = (w.y1 + w.y2) / 2, z = null, gap = false;
  LAYERS.forEach(function (n) { var t = layerDepth(d, n, x, y); if (t === null) { if (z) gap = true; } else if (w.tvd >= t) { z = n; gap = false; } });
  return z && !gap ? ROCK[z] : NONE;
}

// Builds and runs the scene. Returns handles the page uses to change it without rebuilding.
function build(host, o) {
  var d = o.data, half = o.half, big = half > 20, c = S.toXY(d, o.lat, o.lon), cx = c[0], cy = c[1], ex = big ? 7 : 2.2, FT = ex / 5280, junk = [], keep = function (x) { junk.push(x); return x; };
  var renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, host.clientWidth < 500 ? 1.5 : 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.domElement.style.cssText = "display:block;width:100%;height:100%;cursor:grab"; host.appendChild(renderer.domElement);
  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, half / 200, half * 40), ctl = new OrbitControls(cam, renderer.domElement);
  var back = 1.1 * Math.max(1, 1.5 * host.clientHeight / Math.max(1, host.clientWidth));  // step back on a tall, narrow screen
   cam.position.set(half * 1.5 * back, half * (big ? 1.2 : 1.05) * back, half * 2.55 * back); ctl.target.set(0, -FLOOR * FT * (big ? 0.42 : 0.52), 0);
  ctl.enableDamping = true; ctl.maxPolarAngle = 1.75; ctl.maxDistance = half * 14; ctl.minDistance = half * 0.25; ctl.enableZoom = false; ctl.autoRotate = !o.still;    ctl.autoRotateSpeed = 0.35;
  var X = function (x) { return x - cx; }, Z = function (y) { return cy - y; }, sunLight = new THREE.DirectionalLight(0xffffff, 1), sky = new THREE.HemisphereLight(0xbfd4ef, 0x3a2f25, 0.7); scene.add(sunLight, sky);

  // ground
  var N = big ? 220 : 120, base = null, pos = [], uv = [], idx = [], lift = new THREE.Group(), relief = big ? 28 : 9;
  for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++) {
    var gx = cx - half + 2 * half * i / N, gy = cy - half + 2 * half * j / N, ll = S.toLatLon(d, gx, gy), h = S.groundAt(o.ground, ll[0], ll[1]); if (h !== null && (base === null || h < base)) base = h;
    pos.push(X(gx), h === null ? NaN : h, Z(gy)); uv.push(i / N, j / N);
    if (i < N && j < N) { var q = j * (N + 1) + i; idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
  }
  for (i = 1; i < pos.length; i += 3) pos[i] = isNaN(pos[i]) ? 0 : (pos[i] - base) / 5280 * relief;
  var gGeo = keep(new THREE.BufferGeometry()); gGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gGeo.setIndex(idx); gGeo.computeVertexNormals();
  var gMat = keep(new THREE.MeshLambertMaterial({ color: 0xa08a66, side: THREE.DoubleSide, transparent: true })), ground = new THREE.Mesh(gGeo, gMat); lift.add(ground); scene.add(lift);
  var gone = false, pic = new THREE.TextureLoader(); pic.setCrossOrigin("anonymous");
  pic.load(S.photoUrl(d, cx, cy, half, big ? 1600 : 2048), function (t) { if (gone) return t.dispose(); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; wake = 90; keep(t); gMat.map = t; gMat.color.set(0xffffff); gMat.needsUpdate = true; }, undefined, function () { if (!gone) o.note("The aerial photo did not load, so the ground is plain."); });
  var hAt = function (x, y) { var l = S.toLatLon(d, x, y), v = S.groundAt(o.ground, l[0], l[1]); return v === null || base === null ? 0 : (v - base) / 5280 * relief; };

  // walls: only the far ones show, so the near side is open
  var wp = [], wc = [], wi = [], M = 48, col = new THREE.Color(), quad = function (a, b, t1, b1, t2, b2, hex, dim) {
    var k = wp.length / 3; wp.push(a[0], t1, a[1], b[0], t2, b[1], a[0], b1, a[1], b[0], b2, b[1]); col.set(hex).convertSRGBToLinear(); if (dim) col.multiplyScalar(0.55); for (var s = 0; s < 4; s++) wc.push(col.r, col.g, col.b); wi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  };
  [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(function (e) {
    for (var s = 0; s < M; s++) {
      var at = function (f) { return [cx + half * (e[0] + (e[2] - e[0]) * f), cy + half * (e[1] + (e[3] - e[1]) * f)]; }, p = at(s / M), r = at((s + 1) / M), m = at((s + 0.5) / M), A = [X(p[0]), Z(p[1])], B = [X(r[0]), Z(r[1])];
      var here = S.column(d, m[0], m[1], FLOOR), depth = function (n, v, q) { var t = n === null ? 0 : layerDepth(d, n, q[0], q[1]); return t === null ? v : t; };
      here.forEach(function (b, k) { var nx = here[k + 1]; quad(A, B, -depth(b[0], b[1], p) * FT, nx ? -depth(nx[0], nx[1], p) * FT : -FLOOR * FT, -depth(b[0], b[1], r) * FT, nx ? -depth(nx[0], nx[1], r) * FT : -FLOOR * FT, b[0] ? ROCK[b[0]] : here.length > 1 ? ABOVE : UNKNOWN, b[3]); });
    }
  });
  var wGeo = keep(new THREE.BufferGeometry()); wGeo.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3)); wGeo.setAttribute("color", new THREE.Float32BufferAttribute(wc, 3)); wGeo.setIndex(wi);
  // Lit the same day and night, so the rock can always be read. The faces point outwards; drawing their backs opens the near side.
  var wMat = keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })), walls = new THREE.Mesh(wGeo, wMat); scene.add(walls);
  var fl = keep(new THREE.PlaneGeometry(2 * half, 2 * half)), fm = keep(new THREE.MeshBasicMaterial({ color: 0x171d2b })), floor = new THREE.Mesh(fl, fm); floor.rotation.x = -Math.PI / 2; floor.position.y = -FLOOR * FT; scene.add(floor);

  // layer tops as see-through sheets, off until asked for
  var sheets = {}; LAYERS.forEach(function (n) {
    var K = big ? 60 : 30, sp = [], si = [], ok = []; for (var j = 0; j <= K; j++) for (var i = 0; i <= K; i++) { var x = cx - half + 2 * half * i / K, y = cy - half + 2 * half * j / K, t = layerDepth(d, n, x, y); ok.push(t !== null); sp.push(X(x), -(t || 0) * FT, Z(y)); }
    for (j = 0; j < K; j++) for (i = 0; i < K; i++) { var q = j * (K + 1) + i; if (ok[q] && ok[q + 1] && ok[q + K + 1] && ok[q + K + 2]) si.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); }
    var ge = keep(new THREE.BufferGeometry()); ge.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); ge.setIndex(si); var ma = keep(new THREE.MeshBasicMaterial({ color: ROCK[n], transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })); sheets[n] = new THREE.Mesh(ge, ma); sheets[n].visible = false; scene.add(sheets[n]);
  });

  // wells
  var wells = [], paths = []; o.wells.forEach(function (w) { if (big && (Math.abs(w.x1 - cx) > half || Math.abs(w.y1 - cy) > half)) return; if (!big && Math.min(Math.abs(w.x1 - cx), Math.abs(w.x2 - cx)) > half + 3) return; var p = S.inside(S.wellPath(w, big ? 3 : 8, big ? 1 : 10), cx, cy, half); if (p) { wells.push(w); paths.push(p.map(function (q) { return new THREE.Vector3(X(q[0]), -q[2] * FT, Z(q[1])); })); } });
  var geo = keep(new THREE.BufferGeometry()), ends = [], mesh, colors, tube = half * 0.0048, SIDES = 6;
  if (big) { var lp = []; paths.forEach(function (p) { for (var i = 1; i < p.length; i++) lp.push(p[i - 1].x, p[i - 1].y, p[i - 1].z, p[i].x, p[i].y, p[i].z); ends.push(lp.length / 3); }); geo.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3)); colors = new Float32Array(lp.length); }
  else {
    var tp = [], tn = [], ti = [], vEnd = [], up = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3(), nn = new THREE.Vector3();
    paths.forEach(function (p) {
      var first = tp.length / 3; dir.copy(p[p.length - 1]).sub(p[0]); side.set(-dir.z, 0, dir.x); if (side.lengthSq() < 1e-9) side.set(1, 0, 0); side.normalize();
      p.forEach(function (v, i) { dir.copy(p[Math.min(p.length - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize(); up.crossVectors(side, dir).normalize(); for (var s = 0; s < SIDES; s++) { var a = s / SIDES * Math.PI * 2; nn.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); tn.push(nn.x, nn.y, nn.z); tp.push(v.x + nn.x * tube, v.y + nn.y * tube, v.z + nn.z * tube); } });
      for (var i = 0; i < p.length - 1; i++) for (var s = 0; s < SIDES; s++) { var a = first + i * SIDES + s, b = first + i * SIDES + (s + 1) % SIDES; ti.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); }
      ends.push(ti.length); vEnd.push(tp.length / 3);
    });
    geo.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(tn, 3)); geo.setIndex(ti); colors = new Float32Array(tp.length); geo.userData.v = vEnd;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  var mat = keep(big ? new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55 }) : new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh = big ? new THREE.LineSegments(geo, mat) : new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);
  // Shading is painted on, so wells stay readable at night.
  function recolor(by) { wake = 90; var stop = big ? ends : geo.userData.v, k = 0; wells.forEach(function (w, i) { col.set(paint(by, d, w)).convertSRGBToLinear(); for (; k < stop[i]; k++) { var f = big ? 1 : 0.72 + 0.28 * geo.attributes.normal.getY(k) + 0.12 * geo.attributes.normal.getX(k); colors[k * 3] = col.r * f; colors[k * 3 + 1] = col.g * f; colors[k * 3 + 2] = col.b * f; } }); geo.attributes.color.needsUpdate = true; }

  // one pumpjack per pad, drawn far larger than life; it nods, and a light comes on after dark
  var pads = [], seen = {}; if (!big) wells.forEach(function (w) { if (Math.abs(w.x1 - cx) > half * 0.985 || Math.abs(w.y1 - cy) > half * 0.985) return; var k = Math.round(w.x1 * 12) + "," + Math.round(w.y1 * 12); if (!seen[k]) { seen[k] = 1; pads.push(w); } });
  var U = half * 0.02, box = keep(new THREE.BoxGeometry(1, 1, 1)), iron = keep(new THREE.MeshLambertMaterial({ color: 0xd9dee6 })), red = keep(new THREE.MeshLambertMaterial({ color: 0xc8553d })), slab = keep(new THREE.MeshLambertMaterial({ color: 0xc9b48f })), make = function (m) { var q = new THREE.InstancedMesh(box, m, Math.max(1, pads.length)); q.frustumCulled = false; q.count = 0; lift.add(q); return keep(q); };
  var pad = make(slab), post = make(iron), beam = make(red), head = make(red), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K3 = new THREE.Vector3(), eu = new THREE.Euler(), set = function (m, i, x, y, z, sx, sy, sz, ry, rz) { Q.setFromEuler(eu.set(0, ry, rz, "YXZ")); T.compose(P.set(x, y, z), Q, K3.set(sx, sy, sz)); m.setMatrixAt(i, T); };
  var spots = pads.map(function (w, i) { return { x: X(w.x1), y: hAt(w.x1, w.y1), z: Z(w.y1), a: (i * 2.4) % 6.28, s: 0.7 + (i * 37 % 10) / 20 }; });
  spots.forEach(function (s, i) { set(pad, i, s.x, s.y + U * 0.03, s.z, U * 1.7, U * 0.06, U * 1.1, s.a, 0); set(post, i, s.x, s.y + U * 0.42, s.z, U * 0.14, U * 0.8, U * 0.14, s.a, 0); });
  var lamp = keep(new THREE.BufferGeometry()); lamp.setAttribute("position", new THREE.Float32BufferAttribute(spots.reduce(function (a, s) { a.push(s.x, s.y + U * 1.1, s.z); return a; }, []), 3)); var lampM = keep(new THREE.PointsMaterial({ color: 0xffd58a, size: U * 1.5, transparent: true, opacity: 0, depthWrite: false })), lamps = new THREE.Points(lamp, lampM); lamps.frustumCulled = false; lift.add(lamps);
  // dots rising through the wells: decoration, not measured flow
  var dotG = keep(new THREE.BufferGeometry()), dots = new Float32Array(big ? 0 : paths.length * 3), long = paths.map(function (p) { var a = [0]; for (var i = 1; i < p.length; i++) a.push(a[i - 1] + p[i].distanceTo(p[i - 1])); return a; }); dotG.setAttribute("position", new THREE.BufferAttribute(dots, 3)); var dotM = keep(new THREE.PointsMaterial({ color: 0xfff3c4, size: tube * 4.2 })), dotP = new THREE.Points(dotG, dotM); dotP.frustumCulled = false; if (!big) scene.add(dotP);
  // clouds, only when the airport reports them
  var clouds = new THREE.Group(), puff = keep(new THREE.IcosahedronGeometry(1, 1)), white = keep(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); clouds.visible = false; scene.add(clouds);
  if (!big) for (i = 0; i < 9; i++) { var g = new THREE.Group(); for (j = 0; j < 5; j++) { var b = new THREE.Mesh(puff, white); b.scale.setScalar(half * (0.035 + 0.02 * ((i * 7 + j * 3) % 4))); b.scale.y *= 0.5; b.position.set((j - 2) * half * 0.055, ((j * 5) % 3) * half * 0.01, ((j * 3) % 4 - 1.5) * half * 0.03); g.add(b); } g.position.set(((i * 0.37) % 1 * 2 - 1) * half, half * (0.5 + 0.05 * (i % 3)), ((i * 0.61) % 1 * 2 - 1) * half); clouds.add(g); }

  // picked well
  var pickM = keep(new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false })), pickG = keep(new THREE.BufferGeometry()), pickL = new THREE.Line(pickG, pickM); pickL.visible = false; pickL.renderOrder = 9; pickL.frustumCulled = false; scene.add(pickL);
  var shown = wells.length, state = { live: true, at: null, wind: 0.02, cloudy: 0 };
  function month(m) { wake = 90; choose(null); shown = 0; while (shown < wells.length && wells[shown].month <= m) shown++; geo.setDrawRange(0, shown ? ends[shown - 1] : 0); dotG.setDrawRange(0, shown); var k = 0; while (k < pads.length && pads[k].month <= m) k++; [pad, post, beam, head].forEach(function (q) { q.count = k; }); lamp.setDrawRange(0, k); return shown; }
  var skyC = new THREE.Color(), day = new THREE.Color("#7fa6cf"), dusk = new THREE.Color("#c9825b"), night = new THREE.Color("#0b0c0e"); scene.background = skyC;
  function light() {
    var s = S.sun(state.at || new Date(), o.lat, o.lon), f = Math.max(0, Math.min(1, (s.up + 4) / 14)), low = Math.max(0, 1 - Math.abs(s.up) / 9), a = s.az * Math.PI / 180, e = Math.max(4, s.up) * Math.PI / 180;
    sunLight.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); sunLight.intensity = 0.15 + 1.0 * f * (1 - 0.45 * state.cloudy); sunLight.color.set(low > 0.4 && s.up > -4 ? 0xffc48a : 0xffffff); sky.intensity = 0.28 + 0.5 * f; skyC.copy(night).lerp(day, f).lerp(dusk, low * 0.55 * (s.up > -6 ? 1 : 0)); if (state.cloudy) skyC.lerp(new THREE.Color(f > 0.5 ? "#8d99a8" : "#121416"), 0.5 * state.cloudy); lampM.opacity = 1 - f; o.sun(s);
  }
  function size() { var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  var ro = new ResizeObserver(size); ro.observe(host); size();
  var down = null, ray = new THREE.Raycaster(); ray.params.Line.threshold = half * 0.004;
  function onDown(e) { down = [e.clientX, e.clientY]; ctl.autoRotate = false; ctl.enableZoom = true; o.touched(); }
  function onUp(e) {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; var b = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
    var hit = ray.intersectObject(mesh)[0], top = ground.visible && gMat.opacity > 0.5 ? ray.intersectObject(ground)[0] : null;
    if (top && (!hit || top.distance < hit.distance)) { if (big) { var ll = S.toLatLon(d, top.point.x + cx, cy - top.point.z); o.dive(ll[0], ll[1]); } return; }
    if (!hit) { choose(null); return; } var at = big ? hit.index : hit.faceIndex * 3, k = ends.findIndex(function (v) { return at < v; }); if (k >= 0 && k < shown) choose(k);
  }
  var picked = null;
  function choose(k) { picked = k; pickL.visible = k !== null; if (k !== null) { pickG.setFromPoints(paths[k]); } o.pick(k === null ? null : wells[k]); }
  renderer.domElement.addEventListener("pointerdown", onDown); renderer.domElement.addEventListener("pointerup", onUp); renderer.domElement.addEventListener("pointerleave", function () { ctl.enableZoom = false; });
  var wake = 90, stir = function () { wake = 90; }; ctl.addEventListener("change", stir);
  function turn(side, up) { ctl.autoRotate = false; o.touched(); var v = cam.position.clone().sub(ctl.target), q = new THREE.Spherical().setFromVector3(v); q.theta += side; q.phi = Math.max(0.15, Math.min(1.75, q.phi + up)); cam.position.copy(ctl.target).add(v.setFromSpherical(q)); stir(); }
  var frame, clock = new THREE.Clock(), slow = 0, seenNow = true, io = new IntersectionObserver(function (e) { seenNow = e[0].isIntersecting; }); io.observe(host);
  function tick() {
    frame = requestAnimationFrame(tick); if (!seenNow || document.hidden || (o.still && wake-- < 0)) return; var t = clock.getElapsedTime();
    if (t - slow > 20 || slow === 0) { slow = t || 0.001; if (!state.at) light(); }
    var mv = o.still ? 0 : t; for (var i = 0; i < beam.count; i++) { var s = spots[i], r = Math.sin(mv * s.s * 2 + i) * 0.28; set(beam, i, s.x, s.y + U * 0.84, s.z, U * 1.25, U * 0.12, U * 0.12, s.a, r); set(head, i, s.x + Math.cos(s.a) * Math.cos(r) * U * 0.66, s.y + U * 0.84 + Math.sin(r) * U * 0.66, s.z - Math.sin(s.a) * Math.cos(r) * U * 0.66, U * 0.12, U * 0.36, U * 0.16, s.a, r); } if (beam.count) { beam.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true; }
    if (!big) { for (i = 0; i < shown; i++) { var a = long[i], L = a[a.length - 1], v = (1 - ((mv * 0.06 + i * 0.137) % 1)) * L, k = 1; while (k < a.length - 1 && a[k] < v) k++; var f = (v - a[k - 1]) / (a[k] - a[k - 1] || 1), A = paths[i][k - 1], B = paths[i][k]; dots[i * 3] = A.x + (B.x - A.x) * f; dots[i * 3 + 1] = A.y + (B.y - A.y) * f; dots[i * 3 + 2] = A.z + (B.z - A.z) * f; } dotG.attributes.position.needsUpdate = true; }
    if (clouds.visible && !o.still) clouds.children.forEach(function (g) { g.position.x += state.wind * Math.sin(state.to || 1.6); g.position.z -= state.wind * Math.cos(state.to || 1.6); if (g.position.x > half) g.position.x -= 2 * half; if (g.position.x < -half) g.position.x += 2 * half; if (g.position.z > half) g.position.z -= 2 * half; if (g.position.z < -half) g.position.z += 2 * half; });
    ctl.update(); renderer.render(scene, cam);
  }
  recolor(o.by); month(o.month); light(); tick();
  return {
    // On a touch screen a swipe scrolls the page until the reader asks to turn the model.
    touch: function (on) { ctl.enabled = on; renderer.domElement.style.touchAction = on ? "none" : "auto"; }, turn: turn, stir: stir, step: function (n) { if (!shown) return; choose(((picked === null ? (n > 0 ? -1 : 0) : picked) + n + shown) % shown); },
    pads: pads.length, stretch: ex, recolor: recolor, month: month, clear: function () { choose(null); },
    lift: function (v) { stir(); lift.position.y = v * half * 0.9; }, clear2: function (v) { stir(); gMat.opacity = v; ground.visible = v > 0.02; gMat.depthWrite = v > 0.95; },
    sheet: function (n, on) { stir(); sheets[n].visible = on; }, time: function (t) { stir(); state.at = t; light(); }, weather: function (q) { stir(); state.cloudy = q.cloudy; state.wind = half * 0.00002 * (q.mph || 0); state.to = q.to; clouds.visible = q.cloudy > 0.2; light(); },
    zoom: function (f) { stir(); var v = cam.position.clone().sub(ctl.target).multiplyScalar(f); if (v.length() > ctl.minDistance && v.length() < ctl.maxDistance) cam.position.copy(ctl.target).add(v); },
    stop: function () { gone = true; cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); ctl.dispose(); junk.forEach(function (x) { if (x.dispose) x.dispose(); }); renderer.dispose(); renderer.forceContextLoss(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); }
  };
}

var btn = function (on) { return { background: on ? "#12322b" : "#08090a", border: "1px solid " + (on ? "#34d399" : "#2d3237"), color: "#e4e8ea", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }; };
// Hour of day at Midland, US Central time.
var hourNow = function () { var p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date()), g = function (t) { return +p.find(function (q) { return q.type === t; }).value; }; return g("hour") + g("minute") / 60; };
var clockText = function (h) { return String(Math.floor(h)).padStart(2, "0") + ":" + String(Math.floor(h % 1 * 60)).padStart(2, "0"); };

export default function Midland3D() {
  var host = useRef(null), run = useRef(null), ds = useState(null), d = ds[0], es = useState(""), vs = useState({ lat: VIEWS[1][1], lon: VIEWS[1][2], half: 5 }), v = vs[0], by = useState("layer"), ms = useState(NOW), pl = useState(false), li = useState(0), op = useState(1), sh = useState({}), hr = useState(null), pk = useState(null), wx = useState(null), su = useState(null), nt = useState(""), inf = useState(null), us = useState(false), ct = useState(0), finger = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches, tu = useState(!finger);
  var still = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(function () {
    var live = true, get = function (u, f) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(); return r[f](); }); };
    Promise.all([get("/midland-section.json", "json"), get("/midland-ground.bin", "arrayBuffer")]).then(function (r) { if (live) ds[1]({ data: r[0], wells: S.wellList(r[0]), ground: new Int16Array(r[1]) }); }).catch(function () { if (live) es[1]("The Midland data could not be loaded. Reload the page to try again."); });
    var ask = function () { if (document.hidden) return; get("https://api.weather.gov/stations/KMAF/observations/latest", "json").then(function (r) {
      if (!live) return; var p = r.properties; if (!p.timestamp || Date.now() - new Date(p.timestamp) > 3 * 3600000 || (p.temperature.value === null && !p.textDescription)) return wx[1](null); var c = (p.cloudLayers || []).map(function (l) { return { FEW: 0.2, SCT: 0.4, BKN: 0.75, OVC: 1 }[l.amount] || 0; });
      wx[1]({ text: p.textDescription, f: p.temperature.value === null ? null : Math.round(p.temperature.value * 9 / 5 + 32), mph: p.windSpeed.value === null ? null : Math.round(p.windSpeed.value * 0.621371), cloudy: Math.max.apply(null, c.concat([0])), to: ((p.windDirection.value || 180) + 180) * Math.PI / 180, at: p.timestamp });
    }).catch(function () {}); };
    ask(); var again = setInterval(ask, 600000);
    return function () { live = false; clearInterval(again); };
  }, []);
  useEffect(function () {
    if (!d || !host.current) return; pk[1](null); nt[1](""); var r;
    try { r = build(host.current, { data: d.data, wells: d.wells, ground: d.ground, lat: v.lat, lon: v.lon, half: v.half, by: by[0], month: ms[0], still: still, pick: pk[1], sun: su[1], note: nt[1], touched: function () { us[1](true); }, dive: function (lat, lon) { vs[1]({ lat: lat, lon: lon, half: 5 }); li[1](0); } }); }
    catch (e) { es[1]("This browser could not start 3D graphics."); return; }
    run.current = r; r.touch(tu[0]); inf[1]({ stretch: r.stretch }); r.lift(li[0]); r.clear2(op[0]); LAYERS.forEach(function (n) { r.sheet(n, !!sh[0][n]); }); if (wx[0]) r.weather(wx[0]); if (hr[0] !== null) r.time(at(hr[0]));
    return function () { run.current = null; r.stop(); };
  }, [d, v]);
  // Midnight today in Midland plus the chosen hour.
  function at(h) { return new Date(Date.now() + (h - hourNow()) * 3600000); }
  useEffect(function () { if (run.current) run.current.recolor(by[0]); }, [by[0]]);
  useEffect(function () { if (run.current) ct[1](run.current.month(ms[0])); }, [ms[0], d, v]);
  useEffect(function () { if (run.current) run.current.touch(tu[0]); }, [tu[0]]);
  useEffect(function () { if (run.current) run.current.lift(li[0]); }, [li[0]]);
  useEffect(function () { if (run.current) run.current.clear2(op[0]); }, [op[0]]);
  useEffect(function () { if (run.current) LAYERS.forEach(function (n) { run.current.sheet(n, !!sh[0][n]); }); }, [sh[0]]);
  useEffect(function () { if (run.current) run.current.time(hr[0] === null ? null : at(hr[0])); }, [hr[0]]);
  useEffect(function () { if (run.current) run.current.weather(wx[0] || { cloudy: 0 }); }, [wx[0]]);
  useEffect(function () { if (!pl[0]) return; var t = setInterval(function () { ms[1](function (m) { if (m >= NOW) { pl[1](false); return NOW; } return Math.min(NOW, m + 2); }); }, 90); return function () { clearInterval(t); }; }, [pl[0]]);
  if (es[0]) return <p style={ST.p}>{es[0]}</p>;
  var big = v.half > 20, shown = d ? d.wells : [], w = pk[0], q = wx[0];
  var zone = null; if (w && d) { var ll = S.toLatLon(d.data, (w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2), tops = {}; layersOf(d.data).forEach(function (n) { tops[n] = layerDepth(d.data, n, (w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2); }); zone = zoneText(tops, w.tvd, d.data); }
  var keys = by[0] === "age" ? AGE : by[0] === "oil" ? OIL.concat([[0, NONE, "No figure"]]) : null;
  return (
    <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>
      <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
        <h2 style={ST.h}>Midland Basin in 3D</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{VIEWS.map(function (x) { var on = v.lat === x[1] && v.lon === x[2] && v.half === x[3]; return <button key={x[0]} aria-pressed={on} style={btn(on)} onClick={function () { vs[1]({ lat: x[1], lon: x[2], half: x[3] }); li[1](x[3] > 20 ? 0.3 : 0); }}>{x[0]}</button>; })}</div>
        <div style={{ position: "relative", height: "min(68vh, 640px)", minHeight: 380, borderRadius: 10, overflow: "hidden", background: "#0b0c0e" }}>
          <div ref={host} tabIndex={0} role="application" aria-label="3D block of the Midland Basin with terrain, rock layers and horizontal wells. Arrow keys turn it, plus and minus zoom. Use the Next well button below to read about wells."
            onKeyDown={function (e) { var k = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key], r = run.current; if (!r) return; if (k) { e.preventDefault(); r.turn(k[0], k[1]); } else if (e.key === "+" || e.key === "=") r.zoom(0.85); else if (e.key === "-") r.zoom(1.18); }} style={{ position: "absolute", inset: 0 }} />
          {!d && <p style={Object.assign({}, ST.p, { position: "absolute", left: 16, top: 14 })}>Loading the wells and the ground.</p>}
          {d && <div style={{ position: "absolute", left: 12, top: 10, pointerEvents: "none", fontSize: 12, lineHeight: 1.5, color: "#f4f6f7", textShadow: "0 1px 3px #000" }}>{q ? "Midland airport" + (q.at ? " at " + new Date(q.at).toLocaleTimeString("en-US", { timeZone: "America/Chicago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : "") + ": " + [q.f === null ? null : q.f + "°F", q.text, q.mph === null ? null : "wind " + q.mph + " mph"].filter(Boolean).join(", ") : "Live weather not available"}<br />{(hr[0] === null ? "Now, " + clockText(hourNow()) : clockText(hr[0])) + " in Midland" + (su[0] && su[0].up < -6 ? ", night" : "")}</div>}
          {d && <div style={{ position: "absolute", right: 10, bottom: 10, display: "flex", gap: 6 }}>{finger && <button aria-pressed={tu[0]} onClick={function () { tu[1](!tu[0]); }} style={Object.assign(btn(tu[0]), { background: tu[0] ? "#12322b" : "rgba(11,12,14,.8)" })}>{tu[0] ? "Done turning" : "Turn it"}</button>}{[["+", 0.8, "Zoom in"], ["−", 1.25, "Zoom out"]].map(function (z) { return <button key={z[0]} aria-label={z[2]} onClick={function () { if (run.current) run.current.zoom(z[1]); }} style={Object.assign(btn(false), { width: 40, padding: 0, fontSize: 18, background: "rgba(11,12,14,.8)" })}>{z[0]}</button>; })}</div>}
          {d && !us[0] && <div style={{ position: "absolute", left: 12, bottom: 12, right: finger ? 210 : 110, pointerEvents: "none", fontSize: 12, color: "#f4f6f7", textShadow: "0 1px 3px #000" }}>{finger ? (big ? "Tap the ground to go down into it." : "Tap a well to read about it.") : big ? "Drag to turn. Select a spot on the ground to go down into it." : "Drag to turn. Select a well to read about it."}</div>}
        </div>
        {nt[0] && <p style={Object.assign({}, ST.dim, { marginTop: 8, color: "#fbbf24" })}>{nt[0]}</p>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
          {LAYERS.map(function (n) { return <button key={n} aria-pressed={!!sh[0][n]} title={"Show the top of the " + n} onClick={function () { sh[1](Object.assign({}, sh[0], { [n]: !sh[0][n] })); }} style={Object.assign(btn(!!sh[0][n]), { padding: "6px 10px", fontSize: 12 })}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: ROCK[n], marginRight: 6 }} />{n}</button>; })}
          <span style={Object.assign({}, ST.dim, { alignSelf: "center" })}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: UNKNOWN, marginRight: 6 }} />No layers mapped</span>
        </div>
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Select a layer to show its top as a sheet. {inf[0] ? n0(ct[0]) + " horizontal wells drawn. Depth is stretched " + inf[0].stretch + " times." : ""}{!big && " Pumpjacks and moving dots are decoration, drawn far larger than life, one pumpjack per well pad."}</p>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>View</h2>
        <label style={{ display: "block", marginBottom: 12 }}><span style={ST.lab}>Colour the wells by</span><select value={by[0]} onChange={function (e) { by[1](e.target.value); }} style={Object.assign({}, ST.inp, { minHeight: 38 })}><option value="layer">Rock layer</option><option value="oil">First-year oil per foot</option><option value="age">Age</option></select></label>
        {keys ? <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginBottom: 12 }}>{keys.map(function (k) { return <span key={k[2]} style={ST.dim}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: k[1], marginRight: 6 }} />{k[2]}</span>; })}</div> : <p style={Object.assign({}, ST.dim, { marginBottom: 12 })}>Grey wells are above the mapped layers or where the next layer down is not mapped.</p>}
        <Slide label="Wells completed by" show={monthLabel(ms[0])} min={-60} max={NOW} step={1} value={ms[0]} set={function (x) { pl[1](false); ms[1](x); }} />
        <button style={Object.assign(btn(pl[0]), { marginBottom: 14 })} onClick={function () { if (pl[0]) return pl[1](false); if (ms[0] >= NOW) ms[1](-60); pl[1](true); }}>{pl[0] ? "Pause" : "Play the drilling from 2005"}</button>
        <Slide label="Lift the ground" show={li[0] ? Math.round(li[0] * 100) + "%" : "on the rock"} min={0} max={1} step={0.02} value={li[0]} set={li[1]} />
        <Slide label="Ground" show={op[0] >= 1 ? "solid" : op[0] <= 0 ? "hidden" : Math.round(op[0] * 100) + "%"} min={0} max={1} step={0.05} value={op[0]} set={op[1]} />
        <Slide label="Time of day in Midland" show={hr[0] === null ? "live" : clockText(hr[0])} min={0} max={23.75} step={0.25} value={hr[0] === null ? Math.floor(hourNow() * 4) / 4 : hr[0]} set={hr[1]} />
        {hr[0] !== null && <button style={btn(false)} onClick={function () { hr[1](null); }}>Back to live</button>}
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>Selected well</h2>
        {d && <div style={{ display: "flex", gap: 8, marginBottom: 10 }}><button style={btn(false)} onClick={function () { if (run.current) run.current.step(-1); }}>Previous well</button><button style={btn(false)} onClick={function () { if (run.current) run.current.step(1); }}>Next well</button></div>}
        <div aria-live="polite">
        {!w ? <p style={ST.p}>None yet. {big ? "Lines are thin here; go into a 10-mile block to select wells easily." : "Select a well under the ground. Lifting or fading the ground makes them easier to reach."}</p> : <>
          <Row k="State well number"><a href={logUrl(w.api)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{apiLabel(w.api)}</a></Row>
          <Row k="Completed">{monthLabel(w.month)}</Row>
          <Row k="Depth">{n0(w.tvd)} ft</Row>
          <Row k="Surface to end of hole">{n0(Math.round(Math.hypot(w.x2 - w.x1, w.y2 - w.y1) * 528) * 10)} ft</Row>
          <Row k="Layer">{zone}</Row>
          <Row k="First-year oil">{w.oil ? w.oil + " barrels per foot" : "no figure"}</Row>
          <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>The number opens the well's scanned logs on the Railroad Commission site, where there are any. The layer is read at the middle of the well.</p>
        </>}</div>
      </section>

      <section style={ST.card}>
        <h2 style={ST.h}>What is real here</h2>
        <Row k="Well positions, depths and dates">state records</Row>
        <Row k="Rock layers">operators' reported tops, averaged</Row>
        <Row k="Ground and aerial photo">U.S. Geological Survey</Row>
        <Row k="Weather and sun">live</Row>
        <Row k="Path between the two ends">drawn, not measured</Row>
        <Row k="Pumpjacks, dots">decoration</Row>
        <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Brown rock is everything above the mapped layers. Darker colours mean the base of that layer is not mapped, which is always so for the Strawn. Everything hangs from flat ground, so the walls show depth below the surface, not the true tilt of the rock. Each well is assumed to go straight down, turn, and run level and straight to its end. Hills are stretched more than depth so they can be seen. Wells that leave the block are cut near its edge. {d ? n0(d.data.left) + " completed horizontal wells in this area could not be placed and are missing." : ""} Do not use this for spacing or anti-collision decisions. Weather: National Weather Service, Midland International Airport. Opening this page asks the Geological Survey for the photo and the Weather Service for the weather, so both see your internet address and which block you view.</p>
      </section>
    </div>
  );
}
