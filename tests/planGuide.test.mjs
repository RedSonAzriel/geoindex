import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as G from "../src/data/planGuide.js";
import { BASINS } from "../src/data/basins.js";

const dataDir = new URL("../src/data/", import.meta.url);
const ids = G.SECTIONS.map((s) => s.id);
const conditionIds = new Set(G.CONDITIONS.flatMap((c) => c.options.map((o) => o.id)));
const basin = (id) => BASINS.find((b) => b.id === id);

test("ids are unique and sections are complete", () => {
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(conditionIds.size, G.CONDITIONS.flatMap((c) => c.options).length);
  const plans = G.PLAN_TYPES.map((p) => p.id);
  assert.deepEqual(plans, ["drilling", "completion", "production"]);
  for (const s of G.SECTIONS) {
    for (const k of ["title", "decision", "why", "output"]) assert.ok(s[k], s.id + " has no " + k);
    assert.ok(plans.includes(s.plan) && s.stages.length && s.inputs.length, s.id);
    assert.ok(["outline", "engineer", "never"].includes(s.fill), s.id);
    assert.equal(new Set(s.inputs.map((i) => i.id)).size, s.inputs.length, s.id + " repeats an input id");
    assert.ok(s.inputs.every((i) => ["have", "user", "engineer"].includes(i.tag) && i.by && i.label), s.id);
    assert.ok(Object.keys(s.changes).length && Object.keys(s.changes).every((c) => conditionIds.has(c)), s.id + " has an unknown condition");
    assert.ok(s.lokichar.text && s.lokichar.ref, s.id + " has no worked example");
  }
});

test("dependencies resolve, have no cycles and match the order shown", () => {
  for (const s of G.SECTIONS) for (const d of s.dependsOn.concat(s.revisits)) {
    assert.ok(ids.includes(d) && d !== s.id, s.id + " points at " + d);
  }
  for (const stage of [undefined, "exploration", "appraisal", "development"]) {
    const order = G.buildOrder(stage).map((s) => s.id);
    for (const s of G.buildOrder(stage)) for (const d of s.dependsOn) {
      if (order.includes(d)) assert.ok(order.indexOf(d) < order.indexOf(s.id), s.id + " comes before " + d);
    }
  }
  assert.equal(G.buildOrder().length, ids.length);
  for (const s of G.SECTIONS) for (const d of s.dependsOn.map(G.sectionById)) {
    if (d.plan === s.plan) assert.ok(d.order < s.order, s.id + " is listed before " + d.id);
  }
});

test("the links between plans that matter most are present", () => {
  const links = G.crossPlanLinks().map((l) => l.from + ">" + l.to);
  for (const l of ["cmp-tubing>drl-casing", "cmp-lift>drl-trajectory", "prd-profile>cmp-basis", "prd-recovery>cmp-lift", "drl-barriers>cmp-barriers", "drl-time-cost>prd-economics"]) assert.ok(links.includes(l), l);
});

test("every 'have' input names a field that exists in the data files", async () => {
  const used = new Set();
  for (const s of G.SECTIONS) for (const i of s.inputs) {
    if (i.tag !== "have") { assert.equal(i.field, undefined, s.id); continue; }
    const f = G.FIELDS[i.field];
    assert.ok(f, s.id + " uses unknown field " + i.field);
    assert.ok(i.from.includes(f.file) && i.from.includes(f.export + "." + f.path), s.id);
    used.add(i.field);
  }
  assert.deepEqual([...used].sort(), Object.keys(G.FIELDS).sort());
  for (const f of Object.values(G.FIELDS).flatMap((x) => [x].concat(x.also || []))) {
    const data = (await import(new URL(f.file, dataDir)))[f.export];
    assert.ok(data, f.file + " " + f.export);
    const present = Array.isArray(data) ? data.some((r) => r[f.path] !== null && r[f.path] !== undefined && r[f.path] !== "") : f.path in data;
    assert.ok(present, f.export + "." + f.path);
  }
});

test("every section and approval has a source that exists", () => {
  const cited = G.SECTIONS.concat(G.APPROVALS.flatMap((a) => a.examples));
  for (const s of cited) {
    assert.ok(s.sources.length, s.id || s.country);
    for (const x of s.sources) assert.ok(G.SOURCES[x.id] && x.at, (s.id || s.country) + " cites " + x.id);
  }
  for (const s of Object.values(G.SOURCES)) assert.ok(s.title && s.read && s.url.startsWith("https://"));
});

test("safety sections are never filled in and never show basin data", () => {
  for (const id of ["drl-barriers", "drl-handover", "cmp-barriers", "prd-safety"]) assert.equal(G.sectionById(id).fill, "never", id);
  for (const s of G.SECTIONS.filter((x) => x.fill === "never")) assert.ok(s.inputs.every((i) => i.tag !== "have"), s.id);
  assert.match(G.NOTICE, /qualified/);
  assert.match(G.NOTICE, /regulator/);
});

test("known values are read from the basin, and missing ones stay blank", () => {
  const value = (field, id) => G.known({ tag: "have", field }, basin(id));
  assert.match(value("depth", "lokichar"), /800 to 3,500 m/);
  assert.match(value("offsetWells", "lokichar"), /^42 wells/);
  assert.match(value("logs", "lokichar"), /Ekales-2/);
  assert.equal(value("gas", "lokichar"), null);
  assert.equal(value("oil", "reggane"), null);
  assert.equal(value("waterDepth", "lokichar"), null);
  assert.match(value("waterDepth", "tz_deep"), /2,500 m/);
  for (const b of BASINS) for (const f of Object.keys(G.FIELDS)) {
    const v = value(f, b.id);
    assert.ok(v === null || (typeof v === "string" && v && !/undefined|NaN|null|Infinity/.test(v)), b.id + " " + f + ": " + v);
  }
});

test("an exploration well gets a drilling outline only", () => {
  assert.deepEqual(G.PLAN_TYPES.map((p) => G.sectionsFor(p.id, "exploration").length > 0), [true, false, false]);
});

test("the text has no em dashes", () => {
  for (const f of ["../src/data/planGuide.js", "../src/components/PlanGuide.jsx", "../docs/plan-guide.md"]) assert.ok(!/\u2014|\\u2014/.test(readFileSync(new URL(f, import.meta.url), "utf8")), f);
});
