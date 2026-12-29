// Porosity from a bulk density log in organic-rich shale. Data: public/porosity.json. No DOM, no dependencies.
//
// The rock is minerals, organic matter (kerogen) and pores. Each has its own density, so
//   bulk = pore * fluid + kerogen volume * kerogen + (1 - pore - kerogen volume) * minerals
// Kerogen volume = TOC (weight share) * 1.2 * bulk / kerogen density. 1.2 is kerogen mass per mass of carbon.
export const PER_CARBON = 1.2;
export const kerogenVolume = (bulk, toc, kerogen = 1.3) => toc / 100 * PER_CARBON * bulk / kerogen;

// bulk, grain, kerogen, fluid in g/cc; toc in weight percent; answer as a fraction. grain is the minerals alone.
export function porosity(bulk, { grain = 2.71, toc = 0, kerogen = 1.3, fluid = 1 } = {}) {
  return (grain - bulk - kerogenVolume(bulk, toc, kerogen) * (grain - kerogen)) / (grain - fluid);
}

// The mineral density that makes a density log agree with a porosity measured on core.
export function grainFromCore(bulk, phi, { toc = 0, kerogen = 1.3, fluid = 1 } = {}) {
  const v = kerogenVolume(bulk, toc, kerogen);
  return (bulk - phi * fluid - v * kerogen) / (1 - phi - v);
}

// The estimate with the mineral density 0.05 g/cc lower and higher, which is how well it is usually known.
export function range(bulk, s, by = 0.05) {
  return [porosity(bulk, { ...s, grain: s.grain - by }), porosity(bulk, { ...s, grain: s.grain + by })];
}
export const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
