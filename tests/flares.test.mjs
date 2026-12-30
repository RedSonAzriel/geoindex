import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gasToPower, pickFlares, trend, flareSummary } from "../src/data/flares.js";
const d = JSON.parse(readFileSync("public/flares.json", "utf8"));

test("a million cubic feet a day makes about 4.3 MW at 35% efficiency", () => {
  const r = gasToPower({ mmcfd: 1, usable: 1, btu: 1000, efficiency: 0.35 });
  assert.ok(Math.abs(r.mw - 4.274) < 0.01, String(r.mw));
  assert.ok(Math.abs(r.mwhPerYear - r.mw * 24 * 365.25 * 0.9) < 1e-6);
});
test("every flare is in Africa, was seen on 30 to 366 nights, and appears once", () => {
  assert.ok(d.sites.length > 200 && new Set(d.sites.map((s) => s.id)).size === d.sites.length);
  for (const s of d.sites) assert.ok(s.lat > -36 && s.lat < 38 && s.lng > -20 && s.lng < 52 && s.n25 >= 30 && s.n25 <= 366 && s.mw25 > 0 && s.line >= 0 && ["oil", "unknown"].includes(s.kind) && s.town, s.id);
  assert.ok(!d.sites.some((s) => Math.abs(s.lat + 1.39) < 0.1 && Math.abs(s.lng - 29.17) < 0.1), "Nyamulagira volcano");
});
test("filters: unconfirmed are hidden by default, and the summary matches the list", () => {
  assert.ok(pickFlares(d.sites).every((s) => s.kind === "oil"));
  assert.ok(pickFlares(d.sites, { maxLine: 10 }).every((s) => s.line <= 10));
  assert.equal(flareSummary(d.sites, "Libya").count, pickFlares(d.sites, { country: "Libya" }).length);
  assert.equal(trend({ mw24: null, mw25: 3 }), null);
});
