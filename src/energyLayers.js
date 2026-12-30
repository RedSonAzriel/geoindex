// Real oil and gas infrastructure on the close-up map: pipelines, storage tanks, plants and well sites.
// Data: public/energy.pmtiles, built by tools/energy/build.py from OpenStreetMap through Overture Maps (ODbL).
// Volunteers map it, so it is good around ports and plants and patchy elsewhere. Missing does not mean absent.
export const PIPE = { oil: "#dc2626", gas: "#c026d3", fuel: "#ea580c", other: "#57534e" };
export const KIND = { refinery: "Refinery", lng: "LNG plant", gas: "Gas site", oil: "Oil site", terminal: "Fuel or oil terminal" };
const SITE = ["match", ["get", "k"], "refinery", "#b45309", "lng", "#0e7490", "gas", "#a21caf", "terminal", "#b91c1c", "#92400e"];
const COLOR = ["match", ["get", "s"], "oil", PIPE.oil, "gas", PIPE.gas, "fuel", PIPE.fuel, PIPE.other];
const wide = (...z) => ["interpolate", ["exponential", 1.5], ["zoom"]].concat(z);
export const ENERGY_LAYERS = ["e-site", "e-site-line", "e-pipe-under", "e-pipe-over", "e-well", "e-tank", "e-name"];

export function addEnergyLayers(map) {
  map.addSource("energy", { type: "vector", url: "pmtiles://" + window.location.origin + "/energy.pmtiles", attribution: 'Oil and gas sites: OpenStreetMap via <a href="https://overturemaps.org" target="_blank" rel="noopener">Overture Maps</a>' });
  const add = (id, layer, type, before, more) => map.addLayer(Object.assign({ id, type, source: "energy", "source-layer": layer }, more), before);
  add("e-site", "sites", "fill", "c-rail", { minzoom: 10, paint: { "fill-color": SITE, "fill-opacity": 0.2 } });
  add("e-site-line", "sites", "line", "c-rail", { minzoom: 10, paint: { "line-color": SITE, "line-width": 1.2, "line-opacity": 0.7 } });
  // Thin version under the "Pipelines" overlay, seen from far away.
  add("e-pipe-far", "pipes", "line", "basins-halo", { minzoom: 4, maxzoom: 9, layout: { visibility: "none" }, paint: { "line-color": COLOR, "line-width": wide(4, 0.6, 9, 1.6), "line-opacity": 0.9 } });
  add("e-pipe-under", "pipes", "line", "c-cars", { minzoom: 9, filter: ["==", ["get", "u"], 1], paint: { "line-color": COLOR, "line-width": wide(9, 1.4, 14, 2.6, 17, 7), "line-dasharray": [3, 2], "line-opacity": 0.85 } });
  add("e-pipe-over", "pipes", "line", "c-cars", { minzoom: 10, filter: ["==", ["get", "u"], 0], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": COLOR, "line-width": wide(10, 1, 14, 2, 17, 6) } });
  add("e-well", "wells", "circle", "c-roadname", { minzoom: 9, paint: { "circle-radius": wide(9, 2.5, 14, 6), "circle-color": "#111827", "circle-stroke-color": "#fbbf24", "circle-stroke-width": 2, "circle-pitch-alignment": "map" } });
  add("e-tank", "tanks", "fill-extrusion", "c-roadname", { minzoom: 12.5, paint: { "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 12.5, 0, 13.2, ["get", "h"]], "fill-extrusion-color": ["match", ["get", "s"], "gas", "#f5d0fe", "#f8fafc"], "fill-extrusion-opacity": 1 } });
  add("e-name", "names", "symbol", "c-place", { minzoom: 10.5,
    layout: { "text-field": ["get", "n"], "text-font": ["Open Sans Semibold"], "text-size": 12, "text-max-width": 9, "symbol-sort-key": ["match", ["get", "k"], "refinery", 0, "lng", 0, "terminal", 1, 2] },
    paint: { "text-color": "#fff7ed", "text-halo-color": "#7c2d12", "text-halo-width": 1.6 } });
}

export function showEnergy(map, on) { ENERGY_LAYERS.forEach((id) => { if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", on ? "visible" : "none"); }); }
export function showFarPipes(map, on) { if (map.getLayer("e-pipe-far")) map.setLayoutProperty("e-pipe-far", "visibility", on ? "visible" : "none"); }

// What a click on one of these says: a title and a few short lines.
export function describe(layer, p) {
  if (layer === "pipes") {
    const what = { oil: "Oil pipeline", gas: "Gas pipeline", fuel: "Fuel pipeline" }[p.s] || "Pipeline, contents not recorded";
    return [p.n || what, [p.n ? what : "", p.u ? "Underground, or not recorded" : "Above ground", p.o ? "Operator: " + p.o : "", p.d ? "Diameter as mapped: " + p.d : ""].filter(Boolean)];
  }
  if (layer === "tanks") return [p.s === "gas" ? "Gas storage tank" : "Oil or fuel storage tank", ["About " + Math.round(p.h) + " m tall" + (p.e ? ", estimated from its width" : ", as mapped")]];
  if (layer === "wells") return [p.n || "Well site", [p.n ? "Well site" : "", p.o ? "Operator: " + p.o : ""].filter(Boolean)];
  return [p.n || KIND[p.k], [p.n ? KIND[p.k] : "", p.o ? "Operator: " + p.o : ""].filter(Boolean)];
}
