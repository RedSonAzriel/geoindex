// The close-up view of the map: as the user zooms in, the satellite picture gives way to a 3D model of the ground,
// roads, water and buildings. Works wherever the open data reaches, which is all of Africa.
//   OpenFreeMap (OpenStreetMap): land, water, roads, names, and buildings with their recorded height
//   Google Open Buildings: outlines OpenStreetMap lacks. No heights, so height is estimated from the size of the outline
//   Terrarium tiles: ground height
import { addProtocol } from "maplibre-gl";
import { Protocol } from "pmtiles";
import { sun } from "./sun.js";
import { CITIES } from "./data/cities.js";

addProtocol("pmtiles", new Protocol().tile);

export const FADE = [9, 10.5]; // satellite to model
export const TILT_IN = 13, TILT_OUT = 12.3; // the camera leans over above the first and stands up again below the second
const GOOGLE = "pmtiles://https://data.source.coop/cholmes/google-open-buildings/google-open-buildings.pmtiles";
const OFM = "ofm", v = (id, layer, more) => Object.assign({ id, source: OFM, "source-layer": layer }, more);
const grow = (a) => ["interpolate", ["exponential", 1.6], ["zoom"]].concat(a);
const cls = (...c) => ["match", ["get", "class"], c, true, false];
const PATHS = ["path", "track", "rail", "transit", "ferry", "pier"];
const NAME = ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];

export const COLORS = {
  day: { land: "#e8dfcd", green: "#b5cc95", farm: "#dcd8ae", sand: "#eddcae", town: "#e3d8c6", water: "#74b7cf", road: "#fffdf6", main: "#ffd98a", edge: "#c3b59c", rail: "#9b8f80",
    walls: ["#f6efe2", "#efe0cb", "#e8d2bb", "#dfc4ab", "#f3e7d8", "#d9c7b8", "#e6b89c"], text: "#3b3426", halo: "#fbf6ea", sky: "#8cc6ea", fog: "#dfeaf0", horizon: "#f2ead9" },
  dusk: { land: "#a18d84", green: "#7d8b68", farm: "#a1916f", sand: "#b69a7d", town: "#9c867e", water: "#5b7796", road: "#ffe3b3", main: "#ffc05c", edge: "#7d6a68", rail: "#6f6263",
    walls: ["#e0b596", "#cf9f88", "#c18f80", "#b4827a", "#dba98a", "#a87b79", "#e9a075"], text: "#fff1dd", halo: "#4b3a40", sky: "#4d5f8f", fog: "#d99c7d", horizon: "#f0a86f" },
  night: { land: "#141f33", green: "#14302a", farm: "#1b273a", sand: "#222e40", town: "#182439", water: "#0d3a5c", road: "#6d5a45", main: "#e0a04a", edge: "#1a2338", rail: "#3a4560",
    walls: ["#5b6b8c", "#66769a", "#4f5f80", "#e8b968", "#7182a6", "#566689", "#ffd68a"], text: "#f1f5f9", halo: "#0b1120", sky: "#050a16", fog: "#16233c", horizon: "#2a3d63" }
};

// Which colours suit the real position of the sun.
export const phase = (up) => (up > 8 ? "day" : up > -6 ? "dusk" : "night");

// Metres. Used only for outlines with no recorded height: shacks and houses are low, large halls and blocks a little higher.
export const guessHeight = ["step", ["get", "area_in_meters"], 3, 60, 4.5, 200, 6, 1000, 8];

const tone = (walls, key) => ["match", ["%", ["round", key], 7]].concat(walls.slice(0, 6).flatMap((c, i) => [i, c]), walls[6]);

// [layer, property, colour name or function]: everything that changes between day, dusk and night.
const PAINT = [
  ["c-bg", "background-color", "land"], ["c-farm", "fill-color", "farm"], ["c-sand", "fill-color", "sand"], ["c-town", "fill-color", "town"], ["c-green", "fill-color", "green"], ["c-park", "fill-color", "green"],
  ["c-water", "fill-color", "water"], ["c-river", "line-color", "water"], ["c-runway", "line-color", "edge"], ["c-rail", "line-color", "rail"], ["c-path", "line-color", "road"], ["c-edge", "line-color", "edge"], ["c-street", "line-color", "road"], ["c-main", "line-color", "main"],
  ["c-google", "fill-extrusion-color", (c) => tone(c.walls, ["get", "area_in_meters"])],
  ["c-osm", "fill-extrusion-color", (c) => tone(c.walls, ["+", ["coalesce", ["id"], 0], ["coalesce", ["get", "render_height"], 0]])],
  ["c-roadname", "text-color", "text"], ["c-roadname", "text-halo-color", "halo"], ["c-place", "text-color", "text"], ["c-place", "text-halo-color", "halo"], ["c-waterway", "text-color", "text"], ["c-waterway", "text-halo-color", "halo"]
];
export const CITY_LAYERS = [...new Set(PAINT.map((p) => p[0]))].concat("c-cars", "c-shade", "c-far");
const EMPTY = { type: "FeatureCollection", features: [] };

// Adds everything below the basin dots, so the oil and gas layers stay on top.
export function addCityLayers(map, before) {
  const fade = ["interpolate", ["linear"], ["zoom"], FADE[0], 0, FADE[1], 1], min = FADE[0], c = COLORS.day;
  map.addSource(OFM, { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © OpenMapTiles, data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
  map.addSource("google-buildings", { type: "vector", url: GOOGLE, attribution: 'Buildings: Google Open Buildings (CC BY 4.0)' });
  map.addSource("ground", { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding: "terrarium", tileSize: 256, maxzoom: 13, attribution: '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Ground height: Mapzen/AWS Terrain Tiles</a>' });
  map.addSource("shade", { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding: "terrarium", tileSize: 256, maxzoom: 13 });
  map.addSource("cars", { type: "geojson", data: EMPTY });
  const fill = (id, layer, filter) => v(id, layer, { type: "fill", minzoom: min, filter, paint: { "fill-opacity": fade } });
  const line = (id, layer, minzoom, filter, width, more) => v(id, layer, { type: "line", minzoom, filter, layout: { "line-cap": "round", "line-join": "round" }, paint: Object.assign({ "line-width": grow(width), "line-opacity": fade }, more) });
  const text = (id, layer, minzoom, filter, layout) => v(id, layer, { type: "symbol", minzoom, filter, layout: Object.assign({ "text-field": NAME, "text-font": ["Open Sans Semibold"], "text-size": 12 }, layout), paint: { "text-halo-width": 1.4 } });
  const land = ["!=", ["geometry-type"], "Point"];
  [
    { id: "c-bg", type: "background", minzoom: min, paint: { "background-color": c.land, "background-opacity": fade } },
    fill("c-farm", "landcover", cls("farmland")),
    fill("c-sand", "landcover", cls("sand", "rock")),
    fill("c-town", "landuse", cls("residential", "commercial", "industrial", "retail")),
    fill("c-green", "landcover", cls("wood", "grass", "wetland")),
    fill("c-park", "park", land),
    { id: "c-shade", type: "hillshade", source: "shade", minzoom: min, paint: { "hillshade-exaggeration": ["interpolate", ["linear"], ["zoom"], FADE[0], 0, FADE[1], 0.45], "hillshade-shadow-color": "#3d3a55", "hillshade-highlight-color": "#fff6e0" } },
    fill("c-water", "water", land),
    line("c-river", "waterway", min, land, [9, 0.6, 14, 2, 18, 14]),
    line("c-runway", "aeroway", 11, cls("runway", "taxiway"), [11, 1.5, 14, 8, 17, 60]),
    line("c-rail", "transportation", 11, cls("rail", "transit"), [11, 0.7, 14, 1.6, 17, 5]),
    line("c-path", "transportation", 14, cls("path", "track"), [14, 0.5, 17, 3], { "line-dasharray": [3, 2] }),
    line("c-edge", "transportation", 12, ["!", cls(...PATHS)], [12, 1, 14, 3, 17, 16], { "line-opacity": 0.7 }),
    line("c-street", "transportation", 12, ["!", cls(...PATHS, "motorway", "trunk", "primary", "secondary")], [12, 0.5, 14, 1.8, 17, 11]),
    line("c-main", "transportation", min, cls("motorway", "trunk", "primary", "secondary"), [9, 0.7, 12, 1.8, 14, 4, 17, 17]),
    { id: "c-cars", type: "circle", source: "cars", minzoom: 13.5, paint: { "circle-radius": grow([13.5, 1.2, 15, 2.6, 17, 6]), "circle-color": ["get", "c"], "circle-pitch-alignment": "map", "circle-stroke-width": grow([13.5, 0, 15, 0.6, 17, 1.2]), "circle-stroke-color": "#1f2937" } },
    { id: "c-google", type: "fill-extrusion", source: "google-buildings", "source-layer": "buildings", minzoom: 14, paint: { "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 14, 0, 14.5, guessHeight], "fill-extrusion-opacity": 1, "fill-extrusion-vertical-gradient": true } },
    v("c-osm", "building", { type: "fill-extrusion", minzoom: 13, filter: ["!=", ["get", "hide_3d"], true], paint: { "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 13, 0, 13.8, ["+", 0.3, ["coalesce", ["get", "render_height"], 5]]], "fill-extrusion-base": ["interpolate", ["linear"], ["zoom"], 13, 0, 13.8, ["coalesce", ["get", "render_min_height"], 0]], "fill-extrusion-opacity": 1 } }),
    text("c-roadname", "transportation_name", 14.5, land, { "symbol-placement": "line", "text-size": 11 }),
    text("c-waterway", "water_name", 10, true, { "text-size": 12, "text-max-width": 7 }),
    // Names of cities not in our own list, shown on the satellite picture so there is something to steer by.
    v("c-far", "place", { type: "symbol", minzoom: 5.2, maxzoom: FADE[0], filter: ["all", cls("city"), ["!", ["in", ["get", "name"], ["literal", CITIES.map((x) => x.name)]]]], layout: { "text-field": NAME, "text-font": ["Open Sans Semibold"], "text-size": 11 }, paint: { "text-color": "#e2e8f0", "text-halo-color": "#0b1120", "text-halo-width": 1.5 } }),
    text("c-place", "place", min, cls("city", "town", "suburb", "neighbourhood", "village"), { "text-size": ["match", ["get", "class"], "city", 17, "town", 14, 11.5], "text-padding": 14 })
  ].forEach((l) => map.addLayer(l, before));
  paint(map, "day");
}

function paint(map, name) {
  const c = COLORS[name];
  for (const [id, prop, key] of PAINT) if (map.getLayer(id)) map.setPaintProperty(id, prop, typeof key === "string" ? c[key] : key(c));
}

// Colours, light and sky for a moment in time at a place. tilt is false from high up, where the globe has its own backdrop.
export function daylight(map, date, lat, lng, tilt) {
  const s = sun(date, lat, lng), name = phase(s.up), c = COLORS[name];
  paint(map, name);
  map.setLight({ anchor: "map", position: [1.3, s.up > 0 ? s.az : 210, Math.max(20, Math.min(75, 90 - Math.abs(s.up)))], color: name === "dusk" ? "#ffd2a6" : name === "night" ? "#dbe5ff" : "#ffffff", intensity: name === "day" ? 0.45 : 0.3 });
  map.setSky(tilt ? { "sky-color": c.sky, "horizon-color": c.horizon, "fog-color": c.fog, "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.75, "atmosphere-blend": 0 } : { "atmosphere-blend": 0 });
  return name;
}

export function showCity(map, on) {
  for (const id of CITY_LAYERS) if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
}

// ---- Moving cars. Drawn for life, not measured: they follow the real roads at made-up times.
const M = 111320;
// Road pieces as [[x, y, metres so far]...] in degrees, long enough to drive along.
export function roadPaths(features, lat) {
  const k = Math.cos(lat * Math.PI / 180), out = [];
  for (const f of features) {
    const g = f.geometry, lines = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
    for (const l of lines) {
      let d = 0; const p = l.map((q, i) => { if (i) d += Math.hypot((q[0] - l[i - 1][0]) * k, q[1] - l[i - 1][1]) * M; return [q[0], q[1], d]; });
      if (d > 60) out.push({ p, len: d, k, main: ["motorway", "trunk", "primary", "secondary"].includes(f.properties.class) });
    }
  }
  return out;
}

// Where a car is after s metres, kept to the left of the road as in Kenya.
export function along(path, s, back) {
  const at = back ? path.len - s : s, p = path.p;
  let i = 1; while (i < p.length - 1 && p[i][2] < at) i++;
  const a = p[i - 1], b = p[i], t = (at - a[2]) / (b[2] - a[2] || 1), dx = (b[0] - a[0]) * path.k, dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, off = (path.main ? 3.2 : 1.6) / M * (back ? -1 : 1);
  return [a[0] + (b[0] - a[0]) * t - dy / n * off / path.k, a[1] + (b[1] - a[1]) * t + dx / n * off];
}

// Starts the traffic and returns a function that stops it.
export function startCars(map, count, isNight) {
  let paths = [], cars = [], last = 0, frame = 0, dirty = true, stopped = false;
  const mark = () => { dirty = true; };
  const load = () => {
    if (!map.getLayer("c-main")) return;
    paths = roadPaths(map.queryRenderedFeatures({ layers: ["c-main", "c-street"] }), map.getCenter().lat);
    const total = paths.reduce((a, p) => a + p.len * (p.main ? 4 : 1), 0), n = Math.min(count, Math.round(total / 250));
    cars = [];
    for (const p of paths) for (let i = 0, m = p.len * (p.main ? 4 : 1) / total * n; i < m; i++) if (m - i >= 1 || Math.random() < m - i) cars.push({ p, s: Math.random() * p.len, back: Math.random() < 0.5, v: p.main ? 12 + Math.random() * 7 : 6 + Math.random() * 4, c: Math.random() });
  };
  const tick = (t) => {
    if (stopped) return;
    frame = requestAnimationFrame(tick);
    if (t - last < 66 || document.hidden || map.getZoom() < 13.5) return;
    const dt = Math.min(0.2, (t - last) / 1000); last = t;
    if (dirty && !map.isMoving() && map.isSourceLoaded(OFM)) { dirty = false; load(); }
    const src = map.getSource("cars"); if (!src) return;
    const dark = isNight();
    src.setData({ type: "FeatureCollection", features: cars.map((o) => { o.s = (o.s + o.v * dt) % o.p.len; return { type: "Feature", geometry: { type: "Point", coordinates: along(o.p, o.s, o.back) }, properties: { c: dark ? (o.back ? "#ff6b5e" : "#fff3cf") : ["#c2410c", "#334155", "#f8fafc", "#0f766e", "#eab308"][Math.floor(o.c * 5)] } }; }) });
  };
  map.on("moveend", mark);
  frame = requestAnimationFrame(tick);
  return () => { stopped = true; cancelAnimationFrame(frame); map.off("moveend", mark); if (map.getSource("cars")) map.getSource("cars").setData(EMPTY); };
}
