'use strict';
// Live conditions for the cities in src/data/cities.js, and earthquakes, fetched by our server so visitors never call the providers.
//   GET /api/city/:id/weather    MET Norway forecast for the current hour, kept 20 minutes
//   GET /api/city/:id/aircraft   aircraft within 30 nautical miles from adsb.lol volunteers, kept 20 seconds
//   GET /api/quakes              USGS earthquakes around Africa in the past year, kept 5 minutes
var express = require('express');
var router = express.Router();
var AGENT = 'GeoIndex/1.0 (+https://ulwazidata.com)';
var cache = {};
var get = function (url) { return fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(8000) }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); };

function weather(j) {
  var t = j.properties.timeseries, now = Date.now(), at = t[0];
  t.forEach(function (x) { if (Date.parse(x.time) <= now) at = x; });
  var d = at.data.instant.details, next = at.data.next_1_hours || at.data.next_6_hours || {};
  return { time: at.time, temp: d.air_temperature, wind: d.wind_speed, windFrom: d.wind_from_direction, cloud: d.cloud_area_fraction, humidity: d.relative_humidity, rain: next.details ? next.details.precipitation_amount : null, sky: next.summary ? next.summary.symbol_code.replace(/_(day|night|polartwilight)$/, '') : null };
}

function aircraft(j) {
  return (j.ac || []).filter(function (a) { return isFinite(a.lat) && isFinite(a.lon) && a.lat != null && a.lon != null; }).slice(0, 100).map(function (a) {
    return { id: String(a.hex || ''), flight: String(a.flight || a.r || '').trim(), type: String(a.t || ''), lat: a.lat, lng: a.lon, ft: a.alt_baro === 'ground' ? 0 : typeof a.alt_baro === 'number' ? a.alt_baro : null, track: typeof a.track === 'number' ? a.track : null };
  });
}

var KINDS = {
  weather: { ms: 20 * 60e3, url: function (c) { return 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + c.lat.toFixed(3) + '&lon=' + c.lng.toFixed(3); }, read: weather },
  aircraft: { ms: 20e3, url: function (c) { return 'https://api.adsb.lol/v2/point/' + c.lat.toFixed(3) + '/' + c.lng.toFixed(3) + '/30'; }, read: aircraft }
};

// One request at a time per city and kind; a failure is remembered for a minute so a dead provider is not hammered.
function load(kind, c) {
  var key = kind + ':' + c.id, hit = cache[key], k = KINDS[kind];
  if (hit && Date.now() < hit.until) return hit.value;
  var entry = cache[key] = { until: Date.now() + k.ms };
  entry.value = get(k.url(c)).then(function (j) { return { at: new Date().toISOString(), data: k.read(j) }; });
  entry.value.catch(function (e) { entry.until = Date.now() + 60e3; console.warn('[live] ' + key + ': ' + e.message); });
  return entry.value;
}

router.get('/city/:id/:kind', function (req, res, next) {
  if (!Object.prototype.hasOwnProperty.call(KINDS, req.params.kind)) return next();
  import('../src/data/cities.js').then(function (m) {
    var c = m.cityById(req.params.id);
    if (!c) return res.status(404).json({ error: 'No such city' });
    return load(req.params.kind, c).then(function (v) { res.set('Cache-Control', 'public, max-age=' + (req.params.kind === 'weather' ? 600 : 10)).json(v); });
  }).catch(function () { res.status(502).json({ error: 'The live source did not answer' }); });
});

// If USGS stops answering, the last good list is served with its own time on it, so the map can say how old it is.
var quakes = null, quakesUntil = 0, asking = null;
function loadQuakes() {
  if (asking) return asking;
  if (Date.now() < quakesUntil) return quakes ? Promise.resolve(quakes) : Promise.reject(new Error('waiting'));
  asking = import('../src/data/quakes.js').then(function (m) {
    return get(m.queryUrl(Date.now())).then(function (j) { quakes = { at: new Date().toISOString(), data: m.read(j) }; quakesUntil = Date.now() + 5 * 60e3; return quakes; });
  }).catch(function (e) {
    quakesUntil = Date.now() + 60e3; console.warn('[live] quakes: ' + e.message);
    if (quakes) return quakes;
    throw e;
  }).finally(function () { asking = null; });
  return asking;
}
router.get('/quakes', function (req, res) {
  loadQuakes().then(function (v) { res.set('Cache-Control', 'public, max-age=60').json(v); }).catch(function () { res.status(502).json({ error: 'The live source did not answer' }); });
});

module.exports = { router: router, weather: weather, aircraft: aircraft };
