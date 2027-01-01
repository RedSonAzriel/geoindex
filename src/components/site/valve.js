// A control valve built from plain shapes, in parts that can be pulled apart. Used small on the deck and large on the bench.
// Typical globe valve with an air-driven diaphragm. Our own drawing, not any maker's product.
import * as THREE from "three";

export var hue = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
export var PARTS = {
  casing: ["Actuator casing", "Holds the diaphragm. Air comes in on one side of it.", "Corrosion and loose bolts let air leak."],
  diaphragm: ["Diaphragm", "A rubber sheet. Air pressure on it makes the force that moves the valve.", "It cracks with age and heat. Once torn, the valve goes to its safe position."],
  spring: ["Spring", "Pushes back against the air, and drives the valve to its safe position if the air is lost.", "It can weaken or break, mostly from corrosion."],
  yoke: ["Yoke and position scale", "Joins the actuator to the valve. The pointer shows how far open it is.", "A bent pointer gives a false reading by eye."],
  positioner: ["Positioner", "Compares the signal with the stem and adjusts the air until they match.", "Dirty air or a loose link makes it drift."],
  packing: ["Packing", "Rings that seal the stem so nothing leaks out.", "Too loose and it leaks. Too tight and it grips the stem, so the valve sticks and jumps."],
  bonnet: ["Bonnet", "The lid of the valve body. Bolted down to hold the pressure.", "The gasket can leak after the valve is opened and closed up."],
  plug: ["Plug and stem", "Moves up and down to let more or less through.", "Scale and sand can jam it in the cage."],
  cage: ["Cage", "Guides the plug. Its windows shape how flow changes as the valve opens.", "Sand wears the windows larger. Scale blocks them."],
  seat: ["Seat ring", "The plug closes against it.", "Sand cuts grooves through it, so the valve leaks when shut."],
  body: ["Body", "Carries the flow and the pipe flanges.", "Walls thin slowly from erosion, so they are measured at inspections."]
};
// How far each part lifts on the bench, and the order it comes off.
var LIFT = { casing: 3.0, diaphragm: 2.72, spring: 2.45, yoke: 1.9, positioner: 1.9, packing: 1.78, bonnet: 1.35, plug: 1.0, cage: 0.55, seat: 0.42, body: 0 };
export var ORDER = Object.keys(LIFT);

export function makeValve(keep, o) {
  var g = new THREE.Group(), parts = {}, mats = {}, seg = o.big ? 48 : 16;
  var mat = function (c, m, r) { return keep(new THREE.MeshStandardMaterial({ color: hue(c), metalness: m === undefined ? 0.45 : m, roughness: r === undefined ? 0.42 : r })); };
  var steel = mat(0xb9c2c8, 0.75, 0.3), dark = mat(0x4b555c);
  var add = function (id, color, list, m, r) { var p = new THREE.Group(), mt = mat(color, m, r); mats[id] = mt; list(function (geo, x, y, z, own) { var q = new THREE.Mesh(keep(geo), own || mt); q.position.set(x || 0, y || 0, z || 0); q.castShadow = true; p.add(q); return q; }); p.userData = { part: id }; parts[id] = p; g.add(p); return p; };
  var cyl = function (a, b, h, open) { return new THREE.CylinderGeometry(a, b, h, seg, 1, !!open); }, ring = function (ro, ri, h) { var s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2, false); var k = new THREE.Path(); k.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(k); var e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg }); e.rotateX(-Math.PI / 2); e.translate(0, -h / 2, 0); return e; };
  add("body", 0x3f7fb3, function (m) {
    var a = m(o.big ? new THREE.SphereGeometry(0.42, seg, 24, 0, Math.PI, 0.55, Math.PI - 0.55) : new THREE.SphereGeometry(0.42, seg, 16)); if (o.big) { a.material.side = THREE.DoubleSide; a.rotation.y = Math.PI; }
    [-1, 1].forEach(function (s) { var p = m(cyl(0.2, 0.2, 0.42), s * 0.55); p.rotation.z = Math.PI / 2; var f = m(cyl(0.34, 0.34, 0.07), s * 0.78); f.rotation.z = Math.PI / 2; if (o.big) for (var i = 0; i < 8; i++) { var b = m(cyl(0.025, 0.025, 0.13), s * 0.78, 0.28 * Math.sin(i * Math.PI / 4), 0.28 * Math.cos(i * Math.PI / 4), steel); b.rotation.z = Math.PI / 2; } });
  });
  add("seat", 0xd9c27a, function (m) { m(ring(0.2, 0.13, 0.06), 0, -0.16); }, 0.8, 0.3);
  add("cage", 0xc9d1d6, function (m) { m(ring(0.215, 0.165, 0.05), 0, 0.27); m(ring(0.215, 0.165, 0.05), 0, -0.1); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; m(new THREE.BoxGeometry(0.05, 0.34, 0.09), 0.19 * Math.cos(a), 0.085, 0.19 * Math.sin(a)).rotation.y = -a; } }, 0.7, 0.32);
  add("plug", 0xe8edf0, function (m) { m(cyl(0.155, 0.14, 0.2), 0, -0.02); m(cyl(0.032, 0.032, 1.25), 0, 0.68); m(new THREE.BoxGeometry(0.2, 0.05, 0.05), 0.1, 1.0, 0, mat(0xf87171, 0.1, 0.6)); }, 0.85, 0.22);
  add("bonnet", 0x35709f, function (m) { m(ring(0.4, 0.05, 0.1), 0, 0.4); m(ring(0.16, 0.05, 0.2), 0, 0.53); if (o.big) for (var i = 0; i < 8; i++) m(cyl(0.028, 0.028, 0.14), 0.33 * Math.cos(i * Math.PI / 4 + 0.4), 0.45, 0.33 * Math.sin(i * Math.PI / 4 + 0.4), steel); });
  add("packing", 0x2a2f33, function (m) { for (var i = 0; i < 4; i++) m(ring(0.085, 0.034, 0.035), 0, 0.5 + i * 0.045); }, 0.05, 0.95);
  add("yoke", 0xd3a544, function (m) { [-1, 1].forEach(function (s) { m(new THREE.BoxGeometry(0.06, 0.62, 0.08), 0, 0.97, s * 0.22); }); m(ring(0.27, 0.06, 0.05), 0, 1.29); m(ring(0.27, 0.06, 0.05), 0, 0.66); m(new THREE.BoxGeometry(0.02, 0.34, 0.1), 0.24, 1.0, 0.16, mat(0xf4f6f7, 0, 0.9)); }, 0.3, 0.5);
  add("positioner", 0x56616a, function (m) { m(new THREE.BoxGeometry(0.22, 0.26, 0.16), -0.3, 1.0, 0); m(cyl(0.06, 0.06, 0.02), -0.3, 1.02, 0.09, mat(0xf4f6f7, 0, 0.8)).rotation.x = Math.PI / 2; });
  add("spring", 0x9aa3aa, function (m) { var c = []; for (var i = 0; i <= 96; i++) { var a = i / 96 * Math.PI * 12; c.push(new THREE.Vector3(0.14 * Math.cos(a), 1.36 + i / 96 * 0.26, 0.14 * Math.sin(a))); } m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), o.big ? 220 : 50, 0.018, o.big ? 8 : 5)); }, 0.8, 0.3);
  add("diaphragm", 0x8b3a3a, function (m) { m(cyl(0.44, 0.44, 0.025), 0, 1.66); m(cyl(0.2, 0.2, 0.03), 0, 1.69, 0, steel); }, 0, 0.9);
  add("casing", 0x3f7fb3, function (m) { m(cyl(0.3, 0.5, 0.18), 0, 1.79); m(ring(0.52, 0.3, 0.04), 0, 1.68); if (!o.big) m(cyl(0.5, 0.26, 0.3), 0, 1.5); m(cyl(0.05, 0.05, 0.12), 0, 1.92, 0, dark); if (o.big) for (var i = 0; i < 12; i++) m(cyl(0.02, 0.02, 0.1), 0.49 * Math.cos(i * Math.PI / 6), 1.68, 0.49 * Math.sin(i * Math.PI / 6), steel); });
  // pos: percent open. apart: 0 together, 1 on the bench.
  var set = function (pos, apart) { var up = pos / 100 * 0.19; ORDER.forEach(function (k) { parts[k].position.y = LIFT[k] * apart + (k === "plug" || k === "spring" ? 0 : 0); }); parts.plug.position.y += up * (1 - apart); parts.diaphragm.position.y += up * 0.6 * (1 - apart); };
  set(50, 0);
  return { group: g, parts: parts, mats: mats, set: set };
}
