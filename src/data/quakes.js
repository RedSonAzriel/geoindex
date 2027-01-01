// Earthquakes for the Basin Map, from the USGS catalogue (public domain). Used by the server to ask and trim, and by the map to draw.
// Magnitude 4 and above, because below that the USGS catalogue for Africa is nearly empty.
export const MIN_MAG = 4;
export const DAYS = 365;

// Africa, Madagascar and the seas around them, as [lng, lat]. A plain box would fill the map with Greek, Iranian and mid-ocean earthquakes.
export const AREA = [[-26, 20], [-20, 33], [-12, 37], [-1, 37.5], [11.5, 38], [13, 35.5], [20, 34], [33, 33.4], [35.6, 33.4], [36, 29], [43, 17.5], [45, 14], [52, 15.5], [57, 13], [58, 0], [58, -22], [48, -30], [33, -38], [10, -38], [3, -20], [-3, -3], [-12, 2], [-26, 12]];
export function inArea(lng, lat) {
  let on = false;
  for (let i = 0, j = AREA.length - 1; i < AREA.length; j = i++) {
    const a = AREA[i], b = AREA[j];
    if ((a[1] > lat) !== (b[1] > lat) && lng < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]) on = !on;
  }
  return on;
}

export function queryUrl(now) {
  const xs = AREA.map((p) => p[0]), ys = AREA.map((p) => p[1]);
  return "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&eventtype=earthquake&orderby=time&limit=5000&minmagnitude=" + MIN_MAG +
    "&minlongitude=" + Math.min(...xs) + "&maxlongitude=" + Math.max(...xs) + "&minlatitude=" + Math.min(...ys) + "&maxlatitude=" + Math.max(...ys) +
    "&starttime=" + new Date(now - DAYS * 864e5).toISOString().slice(0, 10);
}

// Keeps only what the map shows. The link is rebuilt from the id, so nothing in the feed can send a reader elsewhere.
export function read(j) {
  if (!j || !Array.isArray(j.features)) throw new Error("not an earthquake list");
  return j.features.filter((f) => f && f.geometry && f.properties && /^[a-z0-9]+$/i.test(f.id) && f.geometry.coordinates.slice(0, 2).every(Number.isFinite) && Number.isFinite(f.properties.mag) && Number.isFinite(f.properties.time) && inArea(f.geometry.coordinates[0], f.geometry.coordinates[1]))
    .map((f) => ({ id: f.id, mag: Math.round(f.properties.mag * 10) / 10, time: f.properties.time, place: String(f.properties.place || "").slice(0, 120), lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], km: Number.isFinite(f.geometry.coordinates[2]) ? Math.round(f.geometry.coordinates[2]) : null }));
}

// Words for one earthquake's box. USGS writes 10 km when it cannot work the depth out, and in Africa that is most of them.
export function depthText(km) {
  return km === null || km === 10 ? "Depth not well known" : "About " + Math.max(0, km) + " km deep";
}
export const when = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const pageOf = (id) => "https://earthquake.usgs.gov/earthquakes/eventpage/" + id;

// Newest drawn last so it sits on top. age: 0 past week, 1 past 30 days, 2 older.
export function quakeFeatures(list, now) {
  return { type: "FeatureCollection", features: [...list].sort((a, b) => a.time - b.time).map((q) => ({ type: "Feature", geometry: { type: "Point", coordinates: [q.lng, q.lat] }, properties: { id: q.id, mag: q.mag, age: now - q.time < 7 * 864e5 ? 0 : now - q.time < 30 * 864e5 ? 1 : 2 } })) };
}
export function summary(list, now) {
  return { year: list.length, month: list.filter((q) => now - q.time < 30 * 864e5).length, top: list.reduce((a, q) => (!a || q.mag > a.mag ? q : a), null) };
}
