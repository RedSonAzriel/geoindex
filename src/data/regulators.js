// Who grants oil and gas rights in each country. Taken from the licensing rounds where one names its agency, so those carry a source.
// The rest are names entered by hand with no source held, and the model marks them that way. Check them before writing to anyone.
import { ROUNDS } from "./rounds.js";
const named = [
  ["Angola", "ANPG", "National oil, gas and biofuels agency", ["bne IntelliNews", "https://www.intellinews.com/anpg-extends-totalenergies-production-licence-for-block-32-offshore-angola-until-2043-442564/"]],
  ["Nigeria", "NUPRC", "Nigerian Upstream Petroleum Regulatory Commission", ["NUPRC", "https://www.nuprc.gov.ng/?p=19886"]],
  ["Ghana", "Petroleum Commission"], ["Mozambique", "INP", "National Petroleum Institute"], ["Tanzania", "PURA", "Petroleum Upstream Regulatory Authority"], ["Uganda", "Petroleum Authority of Uganda"],
  ["South Africa", "Petroleum Agency SA"], ["Morocco", "ONHYM", "National office of hydrocarbons and mines"], ["Libya", "National Oil Corporation (NOC)"], ["Algeria", "ALNAFT", "National agency for hydrocarbon resources"], ["Liberia", "LPRA", "Liberia Petroleum Regulatory Authority"],
  ["Madagascar", "OMNIS", "National office for mining and strategic industries"], ["Seychelles", "PetroSeychelles"], ["Cameroon", "SNH", "National hydrocarbons company"], ["Namibia", "Petroleum Commissioner, Ministry of Mines and Energy"]
];
const roundOf = (c) => ROUNDS.find((r) => r.countries.length === 1 && r.countries[0] === c);
const have = new Set(named.map((x) => x[0]));
export const REGULATORS = named.map(([country, name, does, source]) => { const r = !source && roundOf(country); return { country, name, does: does || null, source: source || (r && r.agency.includes(name.split(" ")[0]) ? [r.sources[0].label, r.sources[0].url] : null), asOf: r ? r.checked : null }; })
  .concat(ROUNDS.filter((r) => r.countries.length === 1 && !have.has(r.countries[0])).map((r) => ({ country: r.countries[0], name: r.agency, does: "Runs the " + r.name, source: [r.sources[0].label, r.sources[0].url], asOf: r.checked })));
