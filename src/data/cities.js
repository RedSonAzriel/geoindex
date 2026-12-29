// Cities on the map, in the groups the menu shows. Centres are OpenStreetMap place points, a few moved to the central streets.
// Populations are census counts, for the city itself or the smallest official area that holds it (named in "of"):
//   Kenya 2019 (KNBS urban centres); Nigeria 2006 (NPC, disputed by Lagos State; Port Harcourt adds Obio/Akpor and is rounded);
//   Angola 2024 (INE, final results); Mozambique 2017 (INE); Tanzania 2022 (NBS); Egypt 2017 (CAPMAS);
//   Libya 2006 (BSC); Algeria 2008 (ONS); Ghana 2021 (GSS); Côte d'Ivoire 2021 (INS); Gabon 2013 (DGS); Congo 2023 (INS); Namibia 2023 (NSA);
//   South Africa 2022 (Stats SA); Uganda 2024 (UBOS). Equatorial Guinea publishes no city count: Malabo is City Population's sum from the 2015 census.
// pop null: not listed separately in the census tables. left: traffic keeps to the left.
// To add a country, append its rows here: the map, the links and the live weather all read this list.
import { nearby, haversineKm } from "./infrastructure.js";

// In the order of the tour: Cairo, west along the coast, round the Cape and up to Kampala. view: a camera other than the usual one.
export const HUBS = [
  { id: "cairo", name: "Cairo", country: "Egypt", zone: "Africa/Cairo", lat: 30.0480, lng: 31.2358, area: "Cairo Governorate", pop: 9539673, of: "the governorate", census: 2017 },
  { id: "tripoli", name: "Tripoli", country: "Libya", zone: "Africa/Tripoli", lat: 32.895, lng: 13.18, area: "Tripoli District", pop: 1065405, of: "the district", census: 2006 },
  { id: "algiers", name: "Algiers", country: "Algeria", zone: "Africa/Algiers", lat: 36.7729, lng: 3.0588, area: "Algiers Province", pop: 2988145, of: "the province", census: 2008 },
  { id: "hassi_messaoud", name: "Hassi Messaoud", country: "Algeria", zone: "Africa/Algiers", lat: 31.6957, lng: 6.0604, area: "Ouargla Province", pop: 45147, census: 2008 },
  { id: "abidjan", name: "Abidjan", country: "Côte d'Ivoire", zone: "Africa/Abidjan", lat: 5.3204, lng: -4.0161, area: "Abidjan District", pop: 5616633, census: 2021 },
  { id: "takoradi", name: "Takoradi", country: "Ghana", zone: "Africa/Accra", lat: 4.8965, lng: -1.755, area: "Western Region", pop: 245382, of: "Sekondi-Takoradi", census: 2021 },
  { id: "accra", name: "Accra", country: "Ghana", zone: "Africa/Accra", lat: 5.55, lng: -0.201, area: "Greater Accra Region", pop: 5455692, of: "the region", census: 2021 },
  { id: "lagos", name: "Lagos", country: "Nigeria", zone: "Africa/Lagos", lat: 6.4530, lng: 3.3941, area: "Lagos State", pop: 8048430, of: "metropolitan Lagos", census: 2006, note: "disputed by the state" },
  { id: "port_harcourt", name: "Port Harcourt", country: "Nigeria", zone: "Africa/Lagos", lat: 4.7677, lng: 7.0189, area: "Rivers State", pop: 1000000, about: true, of: "Port Harcourt and Obio/Akpor", census: 2006 },
  { id: "malabo", name: "Malabo", country: "Equatorial Guinea", zone: "Africa/Malabo", lat: 3.7523, lng: 8.7812, area: "Bioko Norte Province", pop: 257000, about: true, census: 2015, note: "worked out by City Population" },
  { id: "libreville", name: "Libreville", country: "Gabon", zone: "Africa/Libreville", lat: 0.391, lng: 9.452, area: "Estuaire Province", pop: 703940, census: 2013 },
  { id: "port_gentil", name: "Port-Gentil", country: "Gabon", zone: "Africa/Libreville", lat: -0.7152, lng: 8.7788, area: "Ogooué-Maritime Province", pop: 136462, census: 2013 },
  { id: "pointe_noire", name: "Pointe-Noire", country: "Republic of the Congo", zone: "Africa/Brazzaville", lat: -4.7975, lng: 11.8505, area: "Pointe-Noire Department", pop: 1398812, census: 2023 },
  { id: "luanda", name: "Luanda", country: "Angola", zone: "Africa/Luanda", lat: -8.8142, lng: 13.2320, area: "Luanda Province", pop: 8816297, of: "the province", census: 2024 },
  { id: "walvis_bay", name: "Walvis Bay", country: "Namibia", zone: "Africa/Windhoek", lat: -22.9558, lng: 14.5071, area: "Erongo Region", pop: 102704, census: 2023, left: true },
  { id: "cape_town", name: "Cape Town", country: "South Africa", zone: "Africa/Johannesburg", lat: -33.92, lng: 18.4235, area: "Western Cape", pop: 4772846, of: "the metro", census: 2022, view: { zoom: 14.2, pitch: 70, bearing: 205 }, left: true },
  { id: "maputo", name: "Maputo", country: "Mozambique", zone: "Africa/Maputo", lat: -25.9661, lng: 32.5676, area: "Maputo City", pop: 1080277, census: 2017, left: true },
  { id: "dar_es_salaam", name: "Dar es Salaam", country: "Tanzania", zone: "Africa/Dar_es_Salaam", lat: -6.8160, lng: 39.2850, area: "Dar es Salaam Region", pop: 5383728, of: "the region", census: 2022, left: true },
  { id: "kampala", name: "Kampala", country: "Uganda", zone: "Africa/Kampala", lat: 0.3152, lng: 32.5816, area: "Central Region", pop: 1797722, census: 2024, left: true }
].map((c) => ({ ...c, group: "Oil and gas hubs" }));

const kenya = (r) => ({ id: r[0], name: r[1], country: "Kenya", group: "Kenya", zone: "Africa/Nairobi", census: 2019, lat: r[2], lng: r[3], pop: r[4], area: r[5] + " County", left: true });

export const CITIES = HUBS.concat([
  ["nairobi", "Nairobi", -1.2864, 36.8232, 4397073, "Nairobi City"],
  ["mombasa", "Mombasa", -4.0605, 39.6700, 1208333, "Mombasa"],
  ["nakuru", "Nakuru", -0.2850, 36.0712, 570674, "Nakuru"],
  ["eldoret", "Eldoret", 0.5170, 35.2715, 475716, "Uasin Gishu"],
  ["kisumu", "Kisumu", -0.1029, 34.7541, 397957, "Kisumu"],
  ["thika", "Thika", -1.0366, 37.0775, 251407, "Kiambu"],
  ["naivasha", "Naivasha", -0.7224, 36.4388, 198444, "Nakuru"],
  ["garissa", "Garissa", -0.4567, 39.6405, 163399, "Garissa"],
  ["kitale", "Kitale", 1.0181, 35.0002, 162174, "Trans Nzoia"],
  ["malindi", "Malindi", -3.2166, 40.1166, 119859, "Kilifi"],
  ["mandera", "Mandera", 3.9384, 41.8573, 114718, "Mandera"],
  ["kakamega", "Kakamega", 0.2833, 34.7500, 107227, "Kakamega"],
  ["wajir", "Wajir", 1.7505, 40.0595, 90116, "Wajir"],
  ["lodwar", "Lodwar", 3.1166, 35.6023, 82970, "Turkana"],
  ["meru", "Meru", 0.0500, 37.6500, 80191, "Meru"],
  ["nyeri", "Nyeri", -0.4193, 36.9517, 80081, "Nyeri"],
  ["isiolo", "Isiolo", 0.3500, 37.5833, 78650, "Isiolo"],
  ["machakos", "Machakos", -1.5175, 37.2631, 63767, "Machakos"],
  ["kericho", "Kericho", -0.3666, 35.2833, 53804, "Kericho"],
  ["marsabit", "Marsabit", 2.3381, 37.9917, 36289, "Marsabit"],
  ["lamu", "Lamu", -2.2675, 40.9011, 25385, "Lamu"],
  ["lokichar", "Lokichar", 2.3767, 35.6460, null, "Turkana"]
].map(kenya));

export const cityById = (id) => CITIES.find((c) => c.id === id) || null;

// The listed city closest to a point, if one is within maxKm.
export function cityNear(lat, lng, maxKm = 25) {
  let best = null, d = maxKm;
  for (const c of CITIES) { const k = haversineKm([lat, lng], [c.lat, c.lng]); if (k <= d) { d = k; best = c; } }
  return best;
}

// The city before or after this one in the same group, going round at the ends.
export function step(id, by) {
  const c = cityById(id), list = CITIES.filter((x) => x.group === c.group);
  return list[(list.indexOf(c) + by + list.length) % list.length];
}

// What the city means for oil and gas: nearest basin centre, port and pipeline. Distances are rough (see infrastructure.js).
export function energyLinks(c, basins) {
  const b = basins.map((x) => ({ basin: x, dist: haversineKm([c.lat, c.lng], [x.lat, x.lng]) })).sort((p, q) => p.dist - q.dist)[0];
  return { basin: b, port: nearby(c.lat, c.lng, "ports")[0], pipeline: nearby(c.lat, c.lng, "pipelines")[0] };
}
