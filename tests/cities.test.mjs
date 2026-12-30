import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { CITIES, HUBS, SITES, cityById, cityNear, step, energyLinks } from "../src/data/cities.js";
import { BASINS } from "../src/data/basins.js";
import { readUrl, toUrl } from "../src/route.js";
import { describe } from "../src/energyLayers.js";
import { along } from "../src/traffic.js";
import { sun } from "../src/sun.js";
const live = createRequire(import.meta.url)("../server/live.js");
const read = (u) => readUrl(new URL(u, "https://x.test"));

test("Kenya's cities are unique, inside Kenya, and found from a nearby point", () => {
  for (const c of HUBS.concat(SITES)) assert.equal(cityNear(c.lat, c.lng).id, c.id);
  assert.equal(new Set(CITIES.map((c) => c.id)).size, CITIES.length);
  for (const c of CITIES.filter((x) => x.country === "Kenya")) {
    assert.ok(c.lat > -4.8 && c.lat < 5.1 && c.lng > 33.9 && c.lng < 42, c.name);
    assert.equal(cityNear(c.lat + 0.02, c.lng).id, c.id);
  }
  assert.equal(cityNear(0, 0), null);
  assert.equal(cityById("nope"), null);
});

test("next and previous go round the group and back", () => {
  let c = cityById("lagos"); for (let i = 0; i < HUBS.length; i++) c = step(c.id, 1);
  assert.equal(c.id, "lagos");
  assert.equal(step("kampala", 1).id, "cairo");
  assert.equal(step(step("nairobi", -1).id, 1).id, "nairobi");
});

test("city links name the right port and basin", () => {
  assert.equal(energyLinks(cityById("mombasa"), BASINS).port.name, "Mombasa");
  assert.equal(energyLinks(cityById("lokichar"), BASINS).basin.basin.id, "lokichar");
  assert.deepEqual(["lagos", "accra", "algiers", "hassi_messaoud"].map((c) => energyLinks(cityById(c), BASINS).basin.basin.id), ["dahomey", "keta", "tellian", "oued_mya"]);
});

test("a city link survives the address bar, only on the map, and an open basin wins", () => {
  assert.equal(toUrl({ page: "map", city: "nairobi" }), "/map?city=nairobi");
  assert.equal(read("/map?city=nairobi").city, "nairobi");
  assert.equal(read("/library?city=nairobi").city, undefined);
  assert.equal(toUrl({ page: "map", city: "nairobi", basin: "lamu" }), "/map?basin=lamu");
});

test("live feeds are cut down to what the map shows, and bad rows are dropped", () => {
  const a = live.aircraft({ ac: [{ hex: "1", flight: "KQA100 ", t: "B738", lat: -1.3, lon: 36.9, alt_baro: "ground" }, { hex: "2" }, { hex: "3", lat: null, lon: null }] });
  assert.deepEqual(a, [{ id: "1", flight: "KQA100", type: "B738", lat: -1.3, lng: 36.9, ft: 0, track: null }]);
  assert.deepEqual(live.aircraft({}), []);
  const at = (h) => new Date(Date.now() + h * 36e5).toISOString(), row = (h, t) => ({ time: at(h), data: { instant: { details: { air_temperature: t, wind_speed: 1 } }, next_1_hours: { summary: { symbol_code: "fair_night" }, details: { precipitation_amount: 0 } } } });
  const w = live.weather({ properties: { timeseries: [row(-2, 10), row(-0.5, 20), row(0.5, 30)] } });
  assert.equal(w.temp, 20); assert.equal(w.sky, "fair");
});

test("the sun is up in Nairobi at noon local time and down at midnight", () => {
  assert.ok(sun(new Date("2026-12-29T09:30:00Z"), -1.29, 36.82).up > 60);
  assert.ok(sun(new Date("2026-12-29T21:30:00Z"), -1.29, 36.82).up < -50);
});

test("every city has what its card needs, and hubs sit beside their own port", () => {
  for (const c of CITIES) { assert.ok(c.country && c.group && (c.what ? c.text && c.source && /^https:/.test(c.url) && /^20\d\d-\d\d$/.test(c.asOf) : c.area && c.census), c.id); new Date().toLocaleTimeString("en-GB", { timeZone: c.zone }); }
  for (const [id, port] of [["lagos", "Lagos (Apapa and Lekki)"], ["port_harcourt", "Onne"], ["luanda", "Luanda"], ["maputo", "Maputo"], ["dar_es_salaam", "Dar es Salaam"], ["tripoli", "Tripoli"], ["algiers", "Algiers"], ["abidjan", "Abidjan"], ["takoradi", "Takoradi"], ["malabo", "Malabo (Punta Europa LNG)"], ["libreville", "Libreville (Owendo)"], ["port_gentil", "Port-Gentil"], ["pointe_noire", "Pointe-Noire"], ["walvis_bay", "Walvis Bay"], ["cape_town", "Cape Town"]]) {
    const p = energyLinks(cityById(id), BASINS).port; assert.equal(p.name, port); assert.ok(p.dist < 25, id);
  }
});

test("cars keep to the side the country drives on", () => {
  const road = { p: [[0, 0, 0], [0, 0.01, 1113]], len: 1113, k: 1, main: true }; // heading north
  assert.ok(along(road, 100, false, true)[0] < 0);
  assert.ok(along(road, 100, false, false)[0] > 0);
  assert.ok(along(road, 100, true, true)[0] > 0);
});

test("a click on the energy layers is described in words, with estimates marked", () => {
  assert.deepEqual(describe("tanks", { h: 14.6, s: "oil", e: 1 }), ["Oil or fuel storage tank", ["About 15 m tall, estimated from its width"]]);
  assert.deepEqual(describe("pipes", { s: "gas", u: 1, n: "WAGP" }), ["WAGP", ["Gas pipeline", "Underground, or not recorded"]]);
  assert.equal(describe("pipes", { s: "other", u: 0 })[0], "Pipeline, contents not recorded");
  assert.deepEqual(describe("sites", { k: "lng" }), ["LNG plant", []]);
});
