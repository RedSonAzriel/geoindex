import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { INFRA, INFRA_LAYERS, haversineKm } from "../data/infrastructure";
import { damFeatures } from "../data/dams";
import { InfraSelect, InfraLegend } from "./InfraOverlay";
import QuakeKey, { QUAKE_CLR, useQuakes } from "./Quakes";
import { depthText, pageOf, quakeFeatures, when } from "../data/quakes";
import { estOf, num } from "../data/estimates";
import { STATUS_CLR, STATUS_TEXT } from "../data/status";
import { CITIES, cityById, cityNear } from "../data/cities";
import { addCityLayers, daylight, showCity, startCars, FADE, TILT_IN, TILT_OUT } from "../cityLayers";
import { addEnergyLayers, describe, showEnergy, showFarPipes, PIPE } from "../energyLayers";
import CityCard, { CitySelect, LIGHTS, useLive } from "./CityCard";

// MapLibre 6 loads its worker from a separate file; point it at the bundled copy so GeoJSON layers work in dev and production.
maplibregl.setWorkerUrl(workerUrl);


// Free imagery: NASA GIBS Blue Marble (public domain) and OpenTopoMap (OSM-based).
var SAT_TILES = ["https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"];
var TOPO_TILES = [
  "https://a.tile.opentopomap.org/{z}/{x}/{y}.png",
  "https://b.tile.opentopomap.org/{z}/{x}/{y}.png",
  "https://c.tile.opentopomap.org/{z}/{x}/{y}.png"
];

var HOME = { center: [19, 1], zoom: 2.3 };

// Fits the globe to a phone, and more tightly to a phone held sideways.
function homeZoom(mobile) { return !mobile ? HOME.zoom : window.innerHeight < 500 ? 1.1 : 1.5; }

// The same NASA picture drawn in grey, so the basins carry the only colour. It eases back to natural colour close up.
var RELIEF = { "raster-saturation": ["interpolate", ["linear"], ["zoom"], 6, -0.97, 10, 0], "raster-brightness-min": ["interpolate", ["linear"], ["zoom"], 6, 0.13, 10, 0], "raster-brightness-max": ["interpolate", ["linear"], ["zoom"], 6, 0.72, 10, 1] };
var NATURAL = { "raster-saturation": 0, "raster-brightness-min": 0, "raster-brightness-max": 1 };
// A soft rim of light around the globe. It is gone before the camera tilts, where cityLayers.js draws a sky of its own.
var RIM = { "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.22, 5, 0.15, 7, 0] };

function buildStyle() {
  return {
    version: 8,
    projection: { type: "globe" },
    sky: RIM,
    light: { anchor: "viewport", position: [1.5, 330, 40] },
    glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
    sources: {
      sat: { type: "raster", tiles: SAT_TILES, tileSize: 256, maxzoom: 8, attribution: "Imagery: NASA GIBS / Blue Marble" },
      topo: { type: "raster", tiles: TOPO_TILES, tileSize: 256, maxzoom: 15, attribution: "© OpenTopoMap · © OpenStreetMap contributors" }
    },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#0b0c0e" } },
      { id: "sat", type: "raster", source: "sat", paint: RELIEF },
      { id: "topo", type: "raster", source: "topo", layout: { visibility: "none" } }
    ]
  };
}

function basinFeatures(data, sel) {
  return {
    type: "FeatureCollection",
    features: data.map(function (b) {
      var r = Math.max(6, Math.min(18, Math.sqrt(b.area_km2 / 800)));
      return {
        type: "Feature",
        geometry: { type: "Point", coordinates: [b.lng, b.lat] },
        properties: { id: b.id, name: b.name, color: STATUS_CLR[b.status] || "#9aa3aa", r: r, sel: sel && sel.id === b.id ? 1 : 0 }
      };
    })
  };
}

// The moment the light is drawn for: now, or mid-morning or evening by the sun at this longitude.
function lightDate(mode, lng) {
  var d = new Date();
  if (mode !== "now") d.setTime(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + ((mode === "day" ? 9.5 : 21) - lng / 15) * 3600e3);
  return d;
}
function calm() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

function planeIcon() {
  var c = document.createElement("canvas"), n = 48, g;
  c.width = c.height = n;
  g = c.getContext("2d");
  g.translate(24, 24);
  g.beginPath();
  [[0, -21], [3, -14], [3, -5], [20, 6], [20, 10], [3, 5], [2.5, 14], [8, 18], [8, 21], [0, 19], [-8, 21], [-8, 18], [-2.5, 14], [-3, 5], [-20, 10], [-20, 6], [-3, -5], [-3, -14]].forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
  g.closePath();
  g.fillStyle = "#ffffff"; g.strokeStyle = "#0b0c0e"; g.lineWidth = 2.5; g.stroke(); g.fill();
  return g.getImageData(0, 0, n, n);
}

// Smaller dots when zoomed out, so the whole continent does not become one blob.
function sized(r) { return ["interpolate", ["linear"], ["zoom"], 1.5, ["*", 0.5, r], 5, r]; }

// Builds one layer's features, or every layer's when layerId is "all". Each feature carries its own colour.
function infraFeatures(layerId) {
  var feats = [];
  INFRA_LAYERS.forEach(function (def) {
    if (layerId !== "all" && layerId !== def.id) return;
    (INFRA[def.id] || []).forEach(function (it) {
      if (it.pos) {
        feats.push({ type: "Feature", geometry: { type: "Point", coordinates: [it.pos[1], it.pos[0]] }, properties: { name: it.name, country: it.country || "", kind: def.label, color: def.color } });
      } else if (it.pts) {
        feats.push({
          type: "Feature",
          geometry: { type: "LineString", coordinates: it.pts.map(function (p) { return [p[1], p[0]]; }) },
          properties: { name: it.name || "", kind: def.label, color: def.color, planned: it.status && it.status !== "Operating" ? 1 : 0 }
        });
      }
    });
  });
  return { type: "FeatureCollection", features: feats };
}

// Built with DOM nodes and textContent, so names from any source can never inject markup.
function popupNode(title, lines) {
  var box = document.createElement("div");
  box.style.fontFamily = "Inter,sans-serif";
  box.style.fontSize = "12px";
  box.style.lineHeight = "1.5";
  var strong = document.createElement("strong");
  strong.style.color = "#f4f6f7";
  strong.textContent = title;
  box.appendChild(strong);
  lines.forEach(function (l) {
    box.appendChild(document.createElement("br"));
    var span = document.createElement("span");
    span.style.color = l[1];
    span.textContent = l[0];
    box.appendChild(span);
  });
  return box;
}

var BTN = { width: 34, height: 34, borderRadius: 8, background: "rgba(17,19,21,0.88)", border: "1px solid #24282c", color: "#9aa3aa", cursor: "pointer", fontSize: 15, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 };

function GlobeMap(props) {
  var data = props.data;
  var sel = props.sel;
  var height = props.height;
  var box = useRef(null);
  var mapRef = useRef(null);
  var onSelRef = useRef(props.onSel);
  var dataRef = useRef(data);
  var spinRef = useRef(true);
  var mobileRef = useRef(props.mobile);
  mobileRef.current = props.mobile;
  var readyState = useState(false);
  var ready = readyState[0];
  var setReady = readyState[1];
  var spinState = useState(true);
  var spinning = spinState[0];
  var setSpinning = spinState[1];
  var baseState = useState("relief");
  var base = baseState[0];
  var setBase = baseState[1];
  var globeState = useState(true);
  var globe = globeState[0];
  var setGlobe = globeState[1];
  var infraState = useState("none");
  var infraLayer = infraState[0];
  var setInfraLayer = infraState[1];
  var provState = useState(true);
  var showProv = provState[0];
  var setShowProv = provState[1];
  var shakeState = useState(false), showQuakes = shakeState[0], setShowQuakes = shakeState[1];
  var quakes = useQuakes(showQuakes);
  var quakesRef = useRef([]);
  quakesRef.current = showQuakes && quakes.list || [];
  var noteState = useState("");
  var note = noteState[0];
  var setNote = noteState[1];

  // Close-up view. zoomBand: 0 globe, 1 model fading in, 2 standing in 3D.
  var bandState = useState(0), band = bandState[0], setBand = bandState[1];
  var lightState = useState("day"), light = lightState[0], setLight = lightState[1];
  var satDownState = useState(false), satDown = satDownState[0], setSatDown = satDownState[1];
  var city = cityById(props.city);
  var hereRef = useRef(null);
  var phaseRef = useRef("day");
  var globeRef = useRef(globe);
  globeRef.current = globe;
  var onCityRef = useRef(null);
  onCityRef.current = props.onCity || function () {};
  var modelOn = base !== "topo" || satDown;
  var modelRef = useRef(modelOn);
  modelRef.current = modelOn;
  var planes = useLive(city && band ? city.id : null, "aircraft", 20000);

  onSelRef.current = props.onSel;
  dataRef.current = data;
  var allRef = useRef(null);
  allRef.current = props.all || data;

  // Create the map once.
  useEffect(function () {
    if (!box.current || mapRef.current) return undefined;
    var map = new maplibregl.Map({
      container: box.current,
      style: buildStyle(),
      center: HOME.center,
      zoom: homeZoom(props.mobile),
      minZoom: 1,
      maxZoom: 17.5,
      maxPitch: 72,
      canvasContextAttributes: { antialias: !props.mobile },
      attributionControl: { compact: true }
    });
    mapRef.current = map;
    if (import.meta.env.VITE_TEST_MAP) window.__map = map; // only in test builds
    // On a phone the credits would cover the buttons, so they fold behind their (i) button after a few seconds.
    if (props.mobile) setTimeout(function () { var a = box.current && box.current.querySelector(".maplibregl-ctrl-attrib"); if (a) { a.classList.remove("maplibregl-compact-show"); a.removeAttribute("open"); } }, 6000);

    var satErrors = 0;
    map.on("error", function (e) {
      if (e && e.sourceId === "sat") {
        satErrors++;
        if (satErrors === 4) {
          map.setLayoutProperty("sat", "visibility", "none");
          map.setLayoutProperty("topo", "visibility", "visible");
          setSatDown(true);
          setNote("Satellite imagery did not load, showing terrain instead.");
        }
      }
    });

    function spin() {
      if (!spinRef.current || !mapRef.current) return;
      if (map.getZoom() > 4) return;
      var c = map.getCenter();
      c.lng -= 2;
      map.easeTo({ center: c, duration: 1000, easing: function (n) { return n; } });
    }
    function stopSpin() {
      if (spinRef.current) { spinRef.current = false; setSpinning(false); }
    }
    // Zooming in is what turns the globe into the 3D model: the camera leans over once it is close, and stands up again on the way out.
    var leant = false;
    function measure() { var z = map.getZoom(); setBand(!modelRef.current || z < FADE[0] ? 0 : z < TILT_OUT ? 1 : 2); }
    map.on("zoom", measure);
    // The rim of light sits just outside the globe's edge, so it needs the globe's size on screen: radius R seen from a distance.
    function rim() {
      if (!box.current) return;
      var c = map.getCenter(), R = 512 * Math.pow(2, map.getZoom()) / (2 * Math.PI) / Math.cos(c.lat * Math.PI / 180), f = 1.5 * box.current.clientHeight, D = f + R, p = map.getPadding();
      box.current.style.setProperty("--rim", (globeRef.current && map.getZoom() < 6 ? f * R / Math.sqrt(D * D - R * R) : 9999).toFixed(1) + "px");
      box.current.style.setProperty("--rx", "calc(50% - " + ((p.right || 0) - (p.left || 0)) / 2 + "px)");
    }
    map.on("move", rim); map.on("resize", rim); map.on("projectiontransition", rim); rim();
    function settle() {
      var z = map.getZoom(), c = map.getCenter(), on = modelRef.current;
      measure();
      if (map.isMoving()) return;
      if (on && z >= TILT_IN && !leant) {
        if (map.getPitch() >= 50) leant = true;
        else { map.easeTo({ pitch: 58, duration: 900 }); return; }
      }
      if (z < TILT_OUT && leant) { leant = false; map.easeTo({ pitch: 0, bearing: 0, duration: 700 }); return; }
      var near = z >= 11 ? cityNear(c.lat, c.lng) : null, id = near ? near.id : null;
      if (id !== hereRef.current) { hereRef.current = id; onCityRef.current(id); }
    }
    map.on("moveend", settle);
    // A tilt by hand counts as the reader's choice, so it is left alone.
    map.on("pitchend", function (e) { if (e.originalEvent && map.getZoom() >= TILT_IN) leant = true; });
    map.on("moveend", spin);
    map.on("mousedown", stopSpin);
    map.on("touchstart", stopSpin);
    map.on("wheel", stopSpin);

    map.on("load", function () {
      map.addSource("borders", { type: "geojson", data: "/borders.json", attribution: "Borders: Natural Earth" });
      map.addLayer({ id: "borders", type: "line", source: "borders", maxzoom: 7, paint: { "line-color": "#d7dde1", "line-width": ["interpolate", ["linear"], ["zoom"], 1.5, 0.6, 5, 1.1], "line-opacity": ["interpolate", ["linear"], ["zoom"], 1.5, 0.55, 5, 0.35, 7, 0] } });
      // USGS geologic provinces: real outlines, but coarser than basins. Several basins can share one.
      map.addSource("provinces", { type: "geojson", data: "/provinces.geojson", promoteId: "code", attribution: "Provinces: USGS OFR 97-470A" });
      map.addLayer({ id: "prov-fill", type: "fill", source: "provinces", maxzoom: FADE[1], paint: {
        "fill-color": ["case", ["boolean", ["feature-state", "sel"], false], "#fbbf24", "#2dd4bf"],
        "fill-opacity": ["case", ["boolean", ["feature-state", "sel"], false], 0.28, [">", ["get", "basins"], 0], 0.12, 0]
      } });
      map.addLayer({ id: "prov-line", type: "line", source: "provinces", maxzoom: 12, paint: {
        "line-color": ["case", ["boolean", ["feature-state", "sel"], false], "#fbbf24", [">", ["get", "basins"], 0], "#5eead4", "#9aa3aa"],
        "line-width": ["case", ["boolean", ["feature-state", "sel"], false], 2.5, 1],
        "line-opacity": ["case", ["boolean", ["feature-state", "sel"], false], 1, [">", ["get", "basins"], 0], 0.55, 0.2]
      } });
      map.on("click", "prov-fill", function (e) {
        if (map.queryRenderedFeatures(e.point, { layers: ["basins-dot", "city-dot"] }).length || quakeAt(e.point)) return;
        var f = e.features && e.features[0];
        if (!f) return;
        var inside = dataRef.current.filter(function (b) { return b.prov === f.properties.code; });
        var lines = inside.slice(0, 8).map(function (b) { return [b.name, STATUS_CLR[b.status] || "#9aa3aa"]; });
        if (!inside.length) lines.push(["No basin in the current view", "#9aa3aa"]);
        lines.push(["USGS geologic province " + f.properties.code, "#9aa3aa"]);
        new maplibregl.Popup({ closeButton: false, closeOnClick: true, className: "geo-popup", offset: 6, maxWidth: "260px" }).setLngLat(e.lngLat).setDOMContent(popupNode(f.properties.name, lines)).addTo(map);
      });
      map.addSource("cities", { type: "geojson", data: { type: "FeatureCollection", features: CITIES.map(function (c) { return { type: "Feature", geometry: { type: "Point", coordinates: [c.lng, c.lat] }, properties: { id: c.id, name: c.name, pop: c.pop || 0 } }; }) } });
      map.addLayer({ id: "city-dot", type: "circle", source: "cities", minzoom: 4.8, maxzoom: 10, paint: { "circle-radius": 4, "circle-color": "#f8fafc", "circle-stroke-color": "#0b0c0e", "circle-stroke-width": 1.5 } });
      map.addLayer({ id: "city-label", type: "symbol", source: "cities", minzoom: 5.2, maxzoom: FADE[0], layout: { "text-field": ["get", "name"], "text-font": ["Open Sans Semibold"], "text-size": 11, "text-offset": [0.7, 0], "text-anchor": "left", "symbol-sort-key": ["-", 0, ["get", "pop"]] }, paint: { "text-color": "#f8fafc", "text-halo-color": "#0b0c0e", "text-halo-width": 1.5 } });
      map.addImage("plane", planeIcon(), { pixelRatio: 2 });
      map.addSource("planes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "planes", type: "symbol", source: "planes", minzoom: FADE[0], layout: { "icon-image": "plane", "icon-rotate": ["get", "track"], "icon-rotation-alignment": "map", "icon-allow-overlap": true, "text-field": ["get", "label"], "text-font": ["Open Sans Semibold"], "text-size": 10.5, "text-offset": [0, 1.5], "text-anchor": "top", "text-optional": true }, paint: { "text-color": "#f8fafc", "text-halo-color": "#0b0c0e", "text-halo-width": 1.5 } });
      addCityLayers(map, "prov-fill");
      map.on("click", "city-dot", function (e) {
        var f = e.features && e.features[0];
        if (f && !map.queryRenderedFeatures(e.point, { layers: ["basins-dot"] }).length) onCityRef.current(f.properties.id);
      });
      map.addSource("quakes", { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "Earthquakes: USGS" });
      map.addLayer({ id: "quakes", type: "circle", source: "quakes", maxzoom: 12, paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, ["interpolate", ["linear"], ["get", "mag"], 4, 2, 5, 4, 6, 8, 7, 14], 5, ["interpolate", ["linear"], ["get", "mag"], 4, 5, 5, 9, 6, 17, 7, 28]],
        "circle-color": QUAKE_CLR, "circle-opacity": ["match", ["get", "age"], 0, 0.9, 1, 0.35, 0.06],
        "circle-stroke-color": QUAKE_CLR, "circle-stroke-width": 1.5, "circle-stroke-opacity": ["match", ["get", "age"], 0, 1, 1, 0.9, 0.6]
      } });
      // A few pixels of slack for fingertips. A basin dot under the pointer wins.
      function quakeAt(p) { return map.queryRenderedFeatures([[p.x - 4, p.y - 4], [p.x + 4, p.y + 4]], { layers: ["quakes"] })[0]; }
      map.on("click", function (e) {
        var f = quakeAt(e.point);
        if (!f || map.queryRenderedFeatures(e.point, { layers: ["basins-dot", "city-dot"] }).length) return;
        var q = quakesRef.current.find(function (x) { return x.id === f.properties.id; });
        if (!q) return;
        var near = null, km = Infinity;
        allRef.current.forEach(function (b) { var d = haversineKm([q.lat, q.lng], [b.lat, b.lng]); if (d < km) { km = d; near = b; } });
        var node = popupNode("Magnitude " + q.mag.toFixed(1), [[q.place, "#e4e8ea"], [when(q.time) + " \u00B7 " + depthText(q.km), "#9aa3aa"]].concat(near ? [["Nearest basin centre: " + near.name + ", " + num(Math.round(km)) + " km", "#9aa3aa"]] : []));
        var a = document.createElement("a");
        a.href = pageOf(q.id); a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "USGS report"; a.style.color = "#60a5fa";
        node.appendChild(document.createElement("br")); node.appendChild(a);
        new maplibregl.Popup({ closeButton: false, closeOnClick: true, className: "geo-popup", offset: 8, maxWidth: "260px" }).setLngLat([q.lng, q.lat]).setDOMContent(node).addTo(map);
      });
      map.on("mouseenter", "quakes", function () { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "quakes", function () { map.getCanvas().style.cursor = ""; });
      map.addSource("basins", { type: "geojson", data: basinFeatures(dataRef.current, null) });
      map.addLayer({
        id: "basins-halo", type: "circle", source: "basins", maxzoom: 12, filter: ["==", ["get", "sel"], 1],
        paint: { "circle-radius": sized(["+", ["get", "r"], 10]), "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": ["get", "color"], "circle-stroke-width": 1.5, "circle-stroke-opacity": 0.5 }
      });
      map.addLayer({
        id: "basins-dot", type: "circle", source: "basins", maxzoom: 12,
        paint: {
          "circle-radius": sized(["case", ["==", ["get", "sel"], 1], ["+", ["get", "r"], 4], ["get", "r"]]),
          "circle-color": ["get", "color"],
          "circle-opacity": ["case", ["==", ["get", "sel"], 1], 0.9, 0.65],
          "circle-stroke-color": ["case", ["==", ["get", "sel"], 1], "#ffffff", ["get", "color"]],
          "circle-stroke-width": ["case", ["==", ["get", "sel"], 1], 3, 1.5]
        }
      });
      map.addLayer({
        id: "basins-label", type: "symbol", source: "basins", minzoom: 4.5, maxzoom: 12,
        layout: { "text-field": ["get", "name"], "text-font": ["Open Sans Semibold"], "text-size": 11, "text-offset": [0, 1.6], "text-anchor": "top" },
        paint: { "text-color": "#e4e8ea", "text-halo-color": "#0b0c0e", "text-halo-width": 1.5 }
      });

      var popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: "geo-popup", offset: 12 });
      // Touch screens fire a fake mousemove on tap, which would leave this hover card stuck open.
      var canHover = window.matchMedia("(hover: hover)").matches;
      if (canHover) map.on("mousemove", "basins-dot", function (e) {
        map.getCanvas().style.cursor = "pointer";
        var f = e.features && e.features[0];
        if (!f) return;
        var b = null;
        var list = dataRef.current;
        for (var i = 0; i < list.length; i++) { if (list[i].id === f.properties.id) { b = list[i]; break; } }
        if (!b) return;
        popup.setLngLat([b.lng, b.lat]).setDOMContent(popupNode(b.name, [
          [b.country + " · " + b.status, "#9aa3aa"],
          ["Oil: " + num(b.estimated_oil_mmbo.p50) + " MMBO", "#fbbf24"],
          ["Gas: " + num(b.estimated_gas_tcf.p50) + " Tcf", "#60a5fa"],
          [estOf(b).label, estOf(b).color]
        ])).addTo(map);
      });
      map.on("mouseleave", "basins-dot", function () {
        map.getCanvas().style.cursor = "";
        popup.remove();
      });
      map.on("click", "basins-dot", function (e) {
        var f = e.features && e.features[0];
        if (!f) return;
        var list = dataRef.current;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === f.properties.id) { onSelRef.current(list[i]); return; }
        }
      });
      addEnergyLayers(map);
      var E_CLICK = ["e-tank", "e-well", "e-pipe-over", "e-pipe-under", "e-name", "e-site"];
      map.on("click", function (e) {
        if (map.getZoom() < 9) return;
        // A few pixels of slack, because a pipeline is thinner than a fingertip.
        var p = e.point, hits = map.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers: E_CLICK });
        if (!hits.length) return;
        hits.sort(function (a, b) { return E_CLICK.indexOf(a.layer.id) - E_CLICK.indexOf(b.layer.id); });
        var d = describe(hits[0].sourceLayer, hits[0].properties);
        // A new box each time: the old one closes itself on this same click.
        new maplibregl.Popup({ closeButton: false, closeOnClick: true, className: "geo-popup", offset: 8, maxWidth: "260px" }).setLngLat(e.lngLat).setDOMContent(popupNode(d[0], d[1].concat("Mapped by OpenStreetMap volunteers").map(function (t) { return [t, "#9aa3aa"]; }))).addTo(map);
      });
      setReady(true);
      spin();
    });

    return function () { map.remove(); mapRef.current = null; };
  }, []);

  // Keep basin markers in sync with filters and selection.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map) return;
    var src = map.getSource("basins");
    if (src) src.setData(basinFeatures(data, sel));
  }, [ready, data, sel]);

  // Highlight the province the selected basin sits in.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map || !sel || !sel.prov) return undefined;
    var ref = { source: "provinces", id: sel.prov };
    map.setFeatureState(ref, { sel: true });
    return function () { if (mapRef.current) map.setFeatureState(ref, { sel: false }); };
  }, [ready, sel]);

  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map) return;
    ["prov-fill", "prov-line"].forEach(function (id) { map.setLayoutProperty(id, "visibility", showProv ? "visible" : "none"); });
  }, [ready, showProv]);

  // Fly to the selected basin, leaving room for the drawer.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map) return;
    if (!sel) {
      // MapLibre keeps the drawer's padding until told otherwise, which leaves the globe off-centre.
      if (map.getPadding().right) map.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 500 });
      return;
    }
    spinRef.current = false;
    setSpinning(false);
    map.flyTo({ center: [sel.lng, sel.lat], zoom: 5.5, pitch: 0, bearing: 0, duration: 1400, padding: { top: 0, bottom: 0, left: 0, right: mobileRef.current ? 0 : 420 } });
  }, [ready, sel]);

  // Fly to a city picked from the list, a dot or the address bar. A city reached by panning is already in view.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map || !city || hereRef.current === city.id) return;
    hereRef.current = city.id;
    spinRef.current = false;
    setSpinning(false);
    if (dataRef.current && sel) onSelRef.current(null);
    map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    var far = map.getZoom() < 9;
    map.flyTo(Object.assign({ center: [city.lng, city.lat], zoom: 15.3, pitch: 60, bearing: -20, duration: far ? 5500 : 4000 }, city.view));
    map.once("moveend", function () { if (hereRef.current === city.id && map.getZoom() > 14 && !calm()) orbit(map); });
  }, [ready, city]);

  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map) return;
    showCity(map, modelOn);
    showEnergy(map, modelOn);
    map.fire("moveend");
  }, [ready, modelOn]);

  // Light from the real position of the sun, checked again each minute.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map || !band) return undefined;
    function set() { var c = map.getCenter(); phaseRef.current = daylight(map, lightDate(light, c.lng), c.lat, c.lng, band === 2); }
    set();
    var t = setInterval(set, 60000);
    return function () { clearInterval(t); if (mapRef.current) { map.setSky(RIM); map.setLight({ anchor: "viewport", position: [1.5, 330, 40], color: "#ffffff", intensity: 0.5 }); } };
  }, [ready, band, light]);

  // Hills and traffic only once standing in the scene.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map || band !== 2) return undefined;
    // The globe has no sky at the horizon. This close the two projections look the same, so the flat one is used.
    map.setProjection({ type: "mercator" });
    map.setTerrain({ source: "ground", exaggeration: 1 });
    var stop = calm() ? null : startCars(map, mobileRef.current ? 120 : 320, function () { return phaseRef.current !== "day"; }, function () { var c = map.getCenter(), n = cityNear(c.lat, c.lng, 20000); return Boolean(n && n.left); });
    return function () { if (!mapRef.current) return; if (stop) stop(); map.setTerrain(null); map.setProjection({ type: globeRef.current ? "globe" : "mercator" }); };
  }, [ready, band]);

  useEffect(function () {
    var map = mapRef.current, src = ready && map && map.getSource("planes");
    if (!src) return;
    src.setData({ type: "FeatureCollection", features: (planes && planes.data || []).map(function (a) {
      return { type: "Feature", geometry: { type: "Point", coordinates: [a.lng, a.lat] }, properties: { track: a.track || 0, label: [a.flight || a.type, a.ft === 0 ? "on the ground" : a.ft ? num(a.ft) + " ft" : ""].filter(Boolean).join(" · ") } };
    }) });
  }, [ready, planes]);

  useEffect(function () {
    var map = mapRef.current, src = ready && map && map.getSource("quakes");
    if (src) src.setData(quakeFeatures(showQuakes && quakes.list || [], Date.now()));
  }, [ready, showQuakes, quakes]);

  useEffect(function () {
    var map = mapRef.current;
    if (ready && map) showFarPipes(map, infraLayer === "pipelines" || infraLayer === "all");
  }, [ready, infraLayer]);

  // Infrastructure overlay.
  useEffect(function () {
    var map = mapRef.current;
    if (!ready || !map) return undefined;
    function clear() {
      ["infra-pts", "infra-solid", "infra-dash"].forEach(function (id) { if (map.getLayer(id)) map.removeLayer(id); });
      if (map.getSource("infra")) map.removeSource("infra");
    }
    clear();
    if (infraLayer !== "all") {
      var known = false;
      INFRA_LAYERS.forEach(function (l) { if (l.id === infraLayer) known = true; });
      if (!known) return undefined;
    }
    var base = infraFeatures(infraLayer), gone = false;
    map.addSource("infra", { type: "geojson", data: base });
    if (infraLayer === "dams" || infraLayer === "all") fetch("/dams.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var src = !gone && map.getSource("infra"); if (src) src.setData({ type: "FeatureCollection", features: base.features.concat(damFeatures(j.sites)) });
    }).catch(function () {});
    map.addLayer({ id: "infra-solid", type: "line", source: "infra", maxzoom: 12, filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "planned"], 0]], paint: { "line-color": ["get", "color"], "line-width": ["interpolate", ["linear"], ["zoom"], 1.5, 0.8, 3, 1.5, 5, 2.5], "line-opacity": 0.9 } }, "basins-halo");
    map.addLayer({ id: "infra-dash", type: "line", source: "infra", maxzoom: 12, filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "planned"], 1]], paint: { "line-color": ["get", "color"], "line-width": ["interpolate", ["linear"], ["zoom"], 1.5, 0.8, 3, 1.5, 5, 2.5], "line-opacity": 0.9, "line-dasharray": [2, 2] } }, "basins-halo");
    map.addLayer({ id: "infra-pts", type: "circle", source: "infra", maxzoom: 12, filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1.5, ["*", 1.5, ["coalesce", ["get", "size"], 1]], 3, ["*", 3, ["coalesce", ["get", "size"], 1]], 5, ["*", 5, ["coalesce", ["get", "size"], 1]]], "circle-color": ["get", "color"], "circle-stroke-color": "#0b0c0e", "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 1.5, 0.5, 5, 1.5] } }, "basins-halo");
    var tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: "geo-popup", offset: 8 });
    function over(e) {
      var f = e.features && e.features[0];
      if (!f) return;
      tip.setLngLat(f.geometry.coordinates).setDOMContent(popupNode(f.properties.name, [[f.properties.kind + (f.properties.country ? " \u00B7 " + f.properties.country : ""), "#9aa3aa"]].concat(f.properties.facts ? [[f.properties.facts, "#e4e8ea"]] : []))).addTo(map);
    }
    function out() { tip.remove(); }
    map.on("mouseenter", "infra-pts", over);
    map.on("mouseleave", "infra-pts", out);
    return function () {
      gone = true; tip.remove();
      if (!mapRef.current) return;
      map.off("mouseenter", "infra-pts", over);
      map.off("mouseleave", "infra-pts", out);
      clear();
    };
  }, [ready, infraLayer]);

  // Half a slow turn. Any touch or drag stops it, because it is one ordinary camera move.
  function orbit(map) { map.rotateTo(map.getBearing() + 170, { duration: 140000, easing: function (n) { return n; } }); }
  function toggleSpin() {
    if (band) { var m = mapRef.current; if (m.isMoving()) m.stop(); else orbit(m); return; }
    var next = !spinRef.current;
    spinRef.current = next;
    setSpinning(next);
    var map = mapRef.current;
    if (next && map) { if (map.getZoom() > 4) map.zoomTo(3, { duration: 800 }); map.fire("moveend"); }
  }
  function goHome() {
    var map = mapRef.current;
    if (map) map.flyTo({ center: HOME.center, zoom: homeZoom(mobileRef.current), pitch: 0, bearing: 0, duration: 1400, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
  }
  // relief: the grey globe. sat: the same picture in natural colour. topo: contour map.
  function pickBase(next) {
    var map = mapRef.current;
    if (!map) return;
    map.setLayoutProperty("sat", "visibility", next === "topo" ? "none" : "visible");
    map.setLayoutProperty("topo", "visibility", next === "topo" ? "visible" : "none");
    var look = next === "sat" ? NATURAL : RELIEF;
    Object.keys(look).forEach(function (k) { map.setPaintProperty("sat", k, look[k]); });
    setBase(next);
    setSatDown(false);
    setNote("");
  }
  function switchProjection() {
    var map = mapRef.current;
    if (!map) return;
    var next = !globe;
    map.setProjection({ type: next ? "globe" : "mercator" });
    setGlobe(next);
  }

  var full = props.full, layState = useState(true), layers = layState[0];
  var card = full ? { position: "relative", height: "100%" } : { background: "#0f1113", border: "1px solid #24282c", borderRadius: 14, overflow: "hidden" };
  return (
    <div style={card}>
      <style>{`
        .geo-popup .maplibregl-popup-content{background:rgba(17,19,21,.94);border:1px solid rgba(70,78,84,.6);border-radius:8px;padding:8px 12px;box-shadow:0 8px 24px rgba(0,0,0,.4);color:#e4e8ea}
        .geo-lens{position:absolute;left:0;right:0;pointer-events:none;z-index:1;backdrop-filter:blur(3px)}
        .geo-lens{top:0;height:22%;-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent)}
        .geo-popup .maplibregl-popup-tip{display:none}
        .maplibregl-ctrl-attrib{background:rgba(17,19,21,.7)!important;color:#9aa3aa!important;font-size:9px}
        .maplibregl-ctrl-attrib a{color:#9aa3aa!important}
      `}</style>
      {full ? <section className="g-float" aria-label="Map layers" style={{ position: "absolute", right: 16, top: 92, width: 236, zIndex: 2, padding: "10px 14px" }}>
        <button type="button" aria-expanded={layers} onClick={function () { layState[1](!layers); }} style={{ display: "flex", justifyContent: "space-between", width: "100%", background: "none", border: 0, padding: 0, color: "#f4f6f7", font: "600 13px Inter, sans-serif", cursor: "pointer" }}><span>Layers</span><span className="g-num" style={{ color: "#9aa3aa", fontSize: 11, fontWeight: 500 }}>{data.length} basins {layers ? "\u2212" : "+"}</span></button>
        {layers && <div style={{ marginTop: 10 }}>
          <div className="g-seg" role="group" aria-label="Background">{[["relief", "Relief"], ["sat", "Satellite"], ["topo", "Terrain"]].map(function (x) { return <button key={x[0]} type="button" aria-pressed={base === x[0]} onClick={function () { pickBase(x[0]); }}>{x[1]}</button>; })}</div>
          <div style={{ margin: "6px 0" }}>
            <button type="button" role="switch" aria-checked={showProv} className="g-switch" onClick={function () { setShowProv(!showProv); }}><span>Geologic provinces</span><i /></button>
            <button type="button" role="switch" aria-checked={showQuakes} className="g-switch" onClick={function () { setShowQuakes(!showQuakes); }}><span>Earthquakes</span><i /></button>
            {!band && <button type="button" role="switch" aria-checked={globe} className="g-switch" onClick={switchProjection}><span>Globe</span><i /></button>}
            {!band && <button type="button" role="switch" aria-checked={spinning} className="g-switch" onClick={toggleSpin}><span>Turn slowly</span><i /></button>}
          </div>
          <div className="g-stack" style={{ display: "grid", gap: 7 }}><InfraSelect value={infraLayer} onChange={setInfraLayer} /><CitySelect value={city ? city.id : ""} onChange={onCityRef.current} /></div>
        </div>}
      </section> :
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 18px", borderBottom: "1px solid #24282c" }}>
        <span className="g-hide" style={{ fontSize: 14, fontWeight: 600, color: "#e4e8ea" }}>Basin Map</span>
        <div className="g-mapbar" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button aria-pressed={showProv} onClick={function () { setShowProv(!showProv); }} style={Object.assign({}, BTN, { width: "auto", padding: "0 10px", height: 30, fontSize: 11 }, showProv ? { color: "#5eead4", borderColor: "#5eead450" } : {})}>Provinces</button>
          <button aria-pressed={showQuakes} onClick={function () { setShowQuakes(!showQuakes); }} style={Object.assign({}, BTN, { width: "auto", padding: "0 10px", height: 30, fontSize: 11 }, showQuakes ? { color: QUAKE_CLR, borderColor: QUAKE_CLR + "50" } : {})}>Earthquakes</button>
          <CitySelect value={city ? city.id : ""} onChange={onCityRef.current} />
          <InfraSelect value={infraLayer} onChange={setInfraLayer} />
          <span className="g-hide" style={{ fontSize: 10, whiteSpace: "nowrap", fontWeight: 600, color: "#34d399", background: "#34d39912", padding: "3px 9px", borderRadius: 6, border: "1px solid #34d39920" }}>{data.length} results</span>
        </div>
      </div>}
      <div style={{ position: "relative" }}>
        <div ref={box} className="g-globe" style={{ width: "100%", height: height || 520, isolation: "isolate", position: "relative", zIndex: 0 }} />
        <div className="g-mapbtns" style={{ position: "absolute", right: 12, bottom: 44, display: "flex", flexDirection: "column", gap: 6, zIndex: 1 }}>
          <button style={BTN} title="Zoom in" onClick={function () { if (mapRef.current) mapRef.current.zoomIn(); }}>+</button>
          <button style={BTN} title="Zoom out" onClick={function () { if (mapRef.current) mapRef.current.zoomOut(); }}>{"−"}</button>
          {(!full || band > 0) && <button style={Object.assign({}, BTN, spinning ? { color: "#34d399", borderColor: "#34d39950" } : {})} title={band ? "Turn slowly, or stop" : spinning ? "Stop rotation" : "Rotate globe"} onClick={toggleSpin}>{"↻"}</button>}
          <button style={BTN} title="Reset view" onClick={goHome}>{"⌂"}</button>
          {band > 0 && <button style={Object.assign({}, BTN, { fontSize: 9, fontWeight: 600 })} title={"Light: " + LIGHTS[light] + ". Tap to change"} onClick={function () { setLight(light === "day" ? "now" : light === "now" ? "night" : "day"); }}>{light === "now" ? "LIVE" : light.toUpperCase()}</button>}
          {!full && !band && <button style={BTN} title={globe ? "Switch to flat map" : "Switch to globe"} onClick={switchProjection}>{globe ? "□" : "○"}</button>}
          {!full && <button style={Object.assign({}, BTN, { fontSize: 10, fontWeight: 600 })} title={"Background: " + base + ". Tap to change"} onClick={function () { pickBase(base === "relief" ? "sat" : base === "sat" ? "topo" : "relief"); }}>{base === "relief" ? "GREY" : base === "sat" ? "SAT" : "TOPO"}</button>}
        </div>
        {band === 2 && !props.mobile && <div aria-hidden="true" className="geo-lens" />}
        {city && band > 0 && <div style={full ? { position: "absolute", left: 4, top: 80, bottom: 150, width: 300, zIndex: 1, pointerEvents: "none" } : undefined} className={full ? "g-over" : undefined}><CityCard key={city.id} city={city} mobile={props.mobile} basins={props.all || data} planes={planes} onCity={onCityRef.current} onBasin={props.onSel} /></div>}
        {note && <div style={{ position: "absolute", left: 12, bottom: 12, background: "rgba(17,19,21,.9)", border: "1px solid #24282c", color: "#fbbf24", fontSize: 11, padding: "6px 10px", borderRadius: 8, zIndex: 1 }}>{note}</div>}
      </div>
      <div className={full ? "g-float g-key" : undefined} style={full ? { position: "absolute", left: 16, bottom: 40, zIndex: 1, maxWidth: "min(560px, calc(100% - 420px))" } : undefined}>
      {(!full || band < 2) && <div style={{ display: "flex", gap: 16, padding: "10px 18px", borderTop: full ? 0 : "1px solid #24282c", flexWrap: "wrap" }}>
        {Object.keys(STATUS_CLR).map(function (s) {
          var c = STATUS_CLR[s];
          return (
            <div key={s} title={s + ": " + STATUS_TEXT[s]} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: c, boxShadow: "0 0 6px " + c + "50" }} />
              <span style={{ fontSize: 11, color: "#c8ced2" }}>{s}</span>
            </div>
          );
        })}
      </div>}
      {band > 0 && <div style={{ display: "flex", gap: 14, padding: full ? "10px 18px" : "0 18px 10px", flexWrap: "wrap", fontSize: 11, color: "#9aa3aa" }}>
        {[["Oil pipeline", PIPE.oil], ["Gas pipeline", PIPE.gas], ["Fuel pipeline", PIPE.fuel], ["Pipeline, contents unknown", PIPE.other]].map(function (x) {
          return <span key={x[0]} style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 16, height: 3, borderRadius: 2, background: x[1] }} />{x[0]}</span>;
        })}
        <span>Dashed: underground. White drums: storage tanks. Tap one for details. Mapped by volunteers, so gaps are likely.</span>
      </div>}
      {showProv && !band && <div style={{ padding: "0 18px 10px", fontSize: 10, color: "#9aa3aa", lineHeight: 1.5 }}>Outlines are USGS geologic provinces, not exact basin limits. Dots mark approximate basin centres.</div>}
      {showQuakes && <QuakeKey quakes={quakes} />}
      <InfraLegend activeLayer={infraLayer} />
      </div>
    </div>
  );
}

// The map needs WebGL 2. Some work computers and older phones have it switched off, and without this check the whole view would fail.
var can3d = null;
function has3d() { if (can3d === null) { try { can3d = !!document.createElement("canvas").getContext("webgl2"); } catch (e) { can3d = false; } } return can3d; }
export default function MapGL(props) {
  if (has3d()) return <GlobeMap {...props} />;
  return <div role="alert" className="g-nomap" style={{ padding: 28, maxWidth: 660 }}><h2 style={{ fontSize: 16, fontWeight: 700, color: "#f4f6f7", marginBottom: 8 }}>The map cannot run in this browser</h2><p style={{ fontSize: 14, color: "#c8ced2", lineHeight: 1.6 }}>It needs 3D graphics (WebGL 2), which are switched off or missing here. Turn on hardware or graphics acceleration in the browser's settings, or open this page in another browser. Every basin is also in the <a href="/library" style={{ color: "#60a5fa" }}>Data Library</a>, which does not need it.</p></div>;
}
