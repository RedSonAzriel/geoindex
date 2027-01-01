import test from "node:test";
import assert from "node:assert/strict";
import { inArea, queryUrl, read, depthText, quakeFeatures, summary, pageOf } from "../src/data/quakes.js";
import { BASINS } from "../src/data/basins.js";

const ev = (id, lng, lat, mag, time, km = 10) => ({ id, geometry: { coordinates: [lng, lat, km] }, properties: { mag, time, place: "near " + id, url: "https://evil.example" } });

test("the area takes in every basin and leaves out Greece, Iran and the mid-ocean ridges", () => {
  assert.deepEqual(BASINS.filter((b) => !inArea(b.lng, b.lat)).map((b) => b.id), []);
  for (const [lng, lat] of [[25, 35.2], [22, 38], [56, 27], [-13, -20], [66, 0]]) assert.equal(inArea(lng, lat), false, lng + "," + lat);
  for (const [lng, lat] of [[39, 9], [47, -19], [3, 36.7], [18, -34]]) assert.equal(inArea(lng, lat), true, lng + "," + lat);
});

test("the question to USGS covers one year and the whole area", () => {
  const u = new URL(queryUrl(Date.UTC(2027, 0, 1)));
  assert.equal(u.hostname, "earthquake.usgs.gov");
  assert.equal(u.searchParams.get("starttime"), "2026-01-01");
  assert.equal(u.searchParams.get("minmagnitude"), "4");
});

test("reading drops bad rows and never passes on a link from the feed", () => {
  const rows = read({ features: [ev("ok1", 39, 9, 4.26, 1000), ev("greece", 25, 35.2, 5, 1000), ev("bad id/..", 39, 9, 5, 1000), ev("nomag", 39, 9, null, 1000), ev("nopos", null, 9, 5, 1000), null] });
  assert.deepEqual(rows, [{ id: "ok1", mag: 4.3, time: 1000, place: "near ok1", lng: 39, lat: 9, km: 10 }]);
  assert.equal(pageOf("ok1"), "https://earthquake.usgs.gov/earthquakes/eventpage/ok1");
  assert.throws(() => read({ error: 1 }));
});

test("a stand-in depth is not shown as a real one", () => {
  assert.equal(depthText(10), "Depth not well known");
  assert.equal(depthText(null), "Depth not well known");
  assert.equal(depthText(33), "About 33 km deep");
});

test("age bands, drawing order and the summary", () => {
  const now = 400 * 864e5, l = [{ id: "a", mag: 5, time: now - 864e5 }, { id: "b", mag: 6, time: now - 20 * 864e5 }, { id: "c", mag: 4, time: now - 90 * 864e5 }];
  assert.deepEqual(quakeFeatures(l, now).features.map((f) => [f.properties.id, f.properties.age]), [["c", 2], ["b", 1], ["a", 0]]);
  const s = summary(l, now);
  assert.deepEqual([s.year, s.month, s.top.id], [3, 2, "b"]);
  assert.equal(summary([], now).top, null);
});
