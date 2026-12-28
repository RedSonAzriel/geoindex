'use strict';
// Field Intelligence: scheduled RSS pull -> filter and tag -> cached JSON -> /api/field-intel.
// Pattern: a refresh job writes a cache with a freshness stamp, and requests only ever read the cache.
var fs = require('fs');
var path = require('path');
var cfg = require('./feeds.config');
var db = require('./db');

var CACHE_DIR = process.env.FIELD_INTEL_CACHE || path.join(__dirname, '..', 'data-cache');
var CACHE_FILE = path.join(CACHE_DIR, 'field-intel.json');

var state = { items: [], signals: {}, meta: { fetchedAt: null, recordCount: 0, feeds: [], lastError: null } };
var refreshing = null;

// ---------- parsing ----------
function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(parseInt(n, 10)); })
    .replace(/&amp;/g, '&');
}

function clean(s) {
  return decode(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function pick(block, tag) {
  var m = new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'i').exec(block);
  return m ? m[1] : '';
}

function pickLink(block) {
  var m = /<link>([\s\S]*?)<\/link>/i.exec(block);
  if (m && clean(m[1])) return clean(m[1]);
  var alt = /<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i.exec(block);
  if (alt) return decode(alt[1]);
  var any = /<link[^>]*href=["']([^"']+)["']/i.exec(block);
  return any ? decode(any[1]) : '';
}

// Only http(s) links are kept; anything else (javascript:, data:, file:) is dropped.
function safeLink(u) {
  try {
    var p = new URL(String(u || ''));
    return p.protocol === 'http:' || p.protocol === 'https:' ? p.href : '';
  } catch (e) { return ''; }
}

function parseFeed(xml, fallbackSource) {
  var out = [];
  var re = /<(item|entry)[\s>][\s\S]*?<\/\1>/gi;
  var m;
  while ((m = re.exec(xml)) !== null) {
    var block = m[0];
    var title = clean(pick(block, 'title'));
    var link = safeLink(pickLink(block));
    var dateRaw = clean(pick(block, 'pubDate') || pick(block, 'published') || pick(block, 'updated') || pick(block, 'dc:date'));
    var d = new Date(dateRaw);
    var source = clean(pick(block, 'source')) || fallbackSource || '';
    if (source && title.slice(-(source.length + 3)) === ' - ' + source) {
      title = title.slice(0, title.length - source.length - 3);
    }
    var excerpt = clean(pick(block, 'description') || pick(block, 'summary'));
    var ex = excerpt.toLowerCase();
    var tl = title.toLowerCase();
    if (ex && (tl.indexOf(ex.slice(0, 40)) === 0 || ex.indexOf(tl.slice(0, 40)) === 0)) excerpt = '';
    if (excerpt.length > 240) excerpt = excerpt.slice(0, 237).replace(/\s+\S*$/, '') + '...';
    if (!title || !link || isNaN(d.getTime())) continue;
    out.push({ title: title, link: link, date: d, source: source, excerpt: excerpt });
  }
  return out;
}

// ---------- tagging ----------
// Keywords match from the start of a word, so "gas" does not match "Madagascar" and "port " does not match
// "export ". A trailing $ means whole word only.
var reCache = {};
function has(text, word) {
  if (!reCache[word]) {
    var whole = word.slice(-1) === '$';
    var body = (whole ? word.slice(0, -1) : word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    reCache[word] = new RegExp('(^|[^a-z0-9\u00c0-\u024f])' + body + (whole ? '(?![a-z0-9\u00c0-\u024f])' : ''));
  }
  return reCache[word].test(text);
}

function hasAny(text, words) {
  for (var i = 0; i < words.length; i++) {
    if (has(text, words[i])) return true;
  }
  return false;
}

function tagCountry(text) {
  for (var i = 0; i < cfg.countryKeywords.length; i++) {
    if (hasAny(text, cfg.countryKeywords[i][1])) return cfg.countryKeywords[i][0];
  }
  return null;
}

function tagBasin(text) {
  for (var i = 0; i < cfg.basinKeywords.length; i++) {
    if (has(text, cfg.basinKeywords[i][0])) return cfg.basinKeywords[i][1];
  }
  return '';
}

function tagCategory(text) {
  for (var i = 0; i < cfg.categoryKeywords.length; i++) {
    if (hasAny(text, cfg.categoryKeywords[i][1])) return cfg.categoryKeywords[i][0];
  }
  return 'Development';
}

function hashId(s) {
  var h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'live-' + h.toString(36);
}

function toNote(raw) {
  var text = (raw.title + ' ' + raw.excerpt).toLowerCase();
  var country = tagCountry(text);
  var energyText = cfg.notEnergy.reduce(function (t, p) { return t.split(p).join(' '); }, text);
  if (!country || !hasAny(energyText, cfg.energyTerms)) return null;
  return {
    id: hashId(raw.link),
    date: raw.date.toISOString().slice(0, 10),
    category: tagCategory(text),
    country: country,
    basin: tagBasin(text),
    title: raw.title,
    summary: raw.excerpt,
    detail: '',
    source: raw.source,
    url: raw.link,
    live: true,
    sourceCount: 1,
    others: []
  };
}

// ---------- fetching ----------
function hostAllowed(url) {
  var host;
  try { host = new URL(url).hostname; } catch (e) { return false; }
  return cfg.allowedHosts.indexOf(host) >= 0;
}

async function fetchOne(feed) {
  var res = { name: feed.name, ok: false, count: 0, error: null, raw: [], retry: false, waitMs: 0 };
  if (!hostAllowed(feed.url)) { res.error = 'host not allowed'; return res; }
  var ctl = new AbortController();
  var timer = setTimeout(function () { ctl.abort(); }, cfg.timeoutMs);
  try {
    var r = await fetch(feed.url, { signal: ctl.signal, headers: { 'User-Agent': 'GeoIndex-FieldIntel/1.0' } });
    if (!r.ok) {
      res.retry = r.status === 429 || r.status >= 500;
      res.waitMs = Math.min((parseInt(r.headers.get('retry-after'), 10) || 0) * 1000, cfg.maxRetryAfterMs);
      throw new Error('HTTP ' + r.status);
    }
    if (r.url && !hostAllowed(r.url)) throw new Error('redirected to a host that is not allowed');
    var xml = await r.text();
    if (xml.length > cfg.maxBytes) throw new Error('response too large');
    if (!/<(rss|feed|rdf:RDF)[\s>]/i.test(xml)) throw new Error('response is not a feed');
    res.raw = parseFeed(xml, feed.name);
    res.count = res.raw.length;
    res.ok = true;
  } catch (e) {
    // A timeout or a dropped connection is worth another try; a page that is not a feed is not.
    if (e && (e.name === 'AbortError' || e.name === 'TypeError')) res.retry = true;
    res.error = e && e.name === 'AbortError' ? 'timeout' : String(e && e.message ? e.message : e);
  } finally {
    clearTimeout(timer);
  }
  return res;
}

var STOP = { the: 1, and: 1, for: 1, with: 1, from: 1, after: 1, over: 1, new: 1, its: 1, are: 1, has: 1, will: 1, into: 1, amid: 1 };

function titleTokens(title) {
  var words = title.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/);
  var set = {};
  var size = 0;
  for (var i = 0; i < words.length; i++) {
    var w = words[i];
    if (w.length > 2 && !STOP[w] && !set[w]) { set[w] = 1; size++; }
  }
  return { set: set, size: size };
}

// Two headlines count as the same story when they share most of their significant words.
function similarTitles(a, b) {
  if (!a.size || !b.size) return false;
  var inter = 0;
  for (var k in a.set) { if (b.set[k]) inter++; }
  var jaccard = inter / (a.size + b.size - inter);
  var overlap = inter / Math.min(a.size, b.size);
  return jaccard >= 0.55 || (overlap >= 0.8 && inter >= 5);
}

// Record another outlet covering the same story (one entry per distinct outlet, capped to keep the payload small).
function noteOutlet(base, extra) {
  if (!extra.source || extra.source === base.source) return;
  for (var k = 0; k < base.others.length; k++) {
    if (base.others[k].source === extra.source) return;
  }
  if (base.others.length < 8) base.others.push({ source: extra.source, url: extra.url });
  base.sourceCount = 1 + base.others.length;
}

function build(results, earlier) {
  var cutoff = Date.now() - cfg.maxAgeDays * 86400000;
  var cands = [];
  results.forEach(function (r) {
    r.raw.forEach(function (raw) {
      if (raw.date.getTime() < cutoff) return;
      var note = toNote(raw);
      if (note) cands.push(note);
    });
  });
  // Stories already held stay until they age out, so one failed feed cannot erase a country and the signals
  // have more than one refresh worth of history to compare against.
  var have = {};
  cands.forEach(function (c) { have[c.id] = 1; });
  (earlier || []).forEach(function (n) {
    if (!have[n.id] && new Date(n.date).getTime() >= cutoff) cands.push(Object.assign({}, n, { others: (n.others || []).slice() }));
  });
  cands.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var kept = [];
  var keptTok = [];
  for (var i = 0; i < cands.length; i++) {
    var t = titleTokens(cands[i].title);
    var dup = false;
    for (var j = 0; j < keptTok.length; j++) {
      if (similarTitles(t, keptTok[j])) { dup = true; noteOutlet(kept[j], cands[i]); break; }
    }
    if (!dup) { kept.push(cands[i]); keptTok.push(t); }
  }
  return { items: kept.slice(0, cfg.maxItems), all: kept, signals: computeSignals(kept) };
}

// Per-basin news signals: counts over 7 / 30 / prior 30 days and a status label.
// Computed on the full deduped set (before the display cap) so "quiet" is judged on real history.
function computeSignals(items) {
  var now = Date.now();
  var DAY = 86400000;
  var out = {};
  var seen = {};
  cfg.basinKeywords.forEach(function (k) { seen[k[1]] = 1; });
  Object.keys(seen).forEach(function (tag) {
    out[tag] = { n7: 0, n30: 0, prev30: 0, total: 0, last: null, daysSince: null, status: 'none' };
  });
  items.forEach(function (it) {
    var s = out[it.basin];
    if (!s) return;
    var age = (now - new Date(it.date).getTime()) / DAY;
    s.total++;
    if (age <= 7) s.n7++;
    if (age <= 30) s.n30++;
    else if (age <= 60) s.prev30++;
    if (!s.last || it.date > s.last) s.last = it.date;
  });
  Object.keys(out).forEach(function (tag) {
    var s = out[tag];
    if (s.last) s.daysSince = Math.max(0, Math.round((now - new Date(s.last).getTime()) / DAY));
    if (s.total === 0) s.status = 'none';
    else if (s.n7 >= 3 || (s.n7 >= 1 && s.prev30 > 0 && s.n30 >= 5 && s.n30 >= 2 * s.prev30)) s.status = 'surge';
    else if (s.daysSince > 60) s.status = 'quiet';
    else s.status = 'steady';
  });
  return out;
}

function sleep(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }

// Merge newly fetched feeds into what is held, then save. `all` is the latest result for every feed.
async function publish(fresh, all) {
  var feedsMeta = all.map(function (r) { return { name: r.name, ok: r.ok, count: r.count, error: r.error }; });
  var failed = all.filter(function (r) { return !r.ok; });
  if (failed.length === all.length) {
    state.meta.feeds = feedsMeta;
    state.meta.lastError = 'all feeds failed';
    console.warn('[field-intel] all feeds failed; keeping previous cache');
    return;
  }
  var built = build(fresh, state.all || state.items);
  var items = built.items;
  state = { items: items, all: built.all, signals: built.signals, meta: { fetchedAt: new Date().toISOString(), recordCount: items.length, feeds: feedsMeta, lastError: failed.length ? failed.length + ' of ' + all.length + ' feeds failed' : null } };
  try {
    if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(CACHE_FILE + '.tmp', JSON.stringify(state));
    fs.renameSync(CACHE_FILE + '.tmp', CACHE_FILE);
  } catch (e) {
    console.warn('[field-intel] cache write failed: ' + e.message);
  }
  await db.saveNotes(built.all, state.meta).catch(function (e) { console.warn('[field-intel] database save failed: ' + e.message); });
  console.log('[field-intel] refreshed: ' + items.length + ' items' + (failed.length ? ', ' + failed.length + ' feeds failed' : ''));
}

function refresh() {
  if (refreshing) return refreshing;
  refreshing = (async function () {
    var results = [];
    for (var i = 0; i < cfg.feeds.length; i += cfg.batchSize) {
      if (i) await sleep(cfg.batchGapMs);
      results = results.concat(await Promise.all(cfg.feeds.slice(i, i + cfg.batchSize).map(fetchOne)));
    }
    // Publish before retrying, so visitors are not kept waiting for the feeds that failed.
    await publish(results, results);
    for (var n = 0; n < cfg.retryAfterMs.length; n++) {
      var again = results.map(function (r, k) { return r.retry ? k : -1; }).filter(function (k) { return k >= 0; });
      if (!again.length) break;
      await sleep(Math.max.apply(null, again.map(function (k) { return results[k].waitMs; }).concat(cfg.retryAfterMs[n])));
      var fresh = [];
      for (var j = 0; j < again.length; j++) {
        if (j) await sleep(cfg.batchGapMs);
        results[again[j]] = await fetchOne(cfg.feeds[again[j]]);
        if (results[again[j]].ok) fresh.push(results[again[j]]);
      }
      if (fresh.length) await publish(fresh, results);
    }
  })().finally(function () { refreshing = null; });
  return refreshing;
}

function loadCache() {
  try {
    var parsed = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    if (parsed && Array.isArray(parsed.items) && parsed.meta) state = parsed;
  } catch (e) { /* no cache yet */ }
}

// Heroku wipes the disk on every restart, so the database (when there is one) is what survives a cold start.
async function loadStored() {
  loadCache();
  try {
    var stored = await db.loadNotes(cfg.maxAgeDays);
    if (stored && stored.items.length) {
      state = { items: stored.items.slice(0, cfg.maxItems), all: stored.items, signals: computeSignals(stored.items), meta: { fetchedAt: stored.fetchedAt, recordCount: Math.min(stored.items.length, cfg.maxItems), feeds: [], lastError: null } };
    }
  } catch (e) { console.warn('[field-intel] database load failed: ' + e.message); }
}

async function start() {
  await loadStored();
  refresh().catch(function (e) { console.warn('[field-intel] refresh error: ' + e.message); });
  setInterval(function () {
    refresh().catch(function (e) { console.warn('[field-intel] refresh error: ' + e.message); });
  }, cfg.refreshMinutes * 60000);
}

// ---------- handlers ----------
function handleFieldIntel(req, res) {
  // An empty answer right after a restart must not be cached, or browsers keep showing "no news".
  res.set('Cache-Control', state.items.length ? 'public, max-age=300' : 'no-store');
  res.json({ items: state.items, signals: state.signals || {}, meta: state.meta, windowDays: cfg.maxAgeDays });
}

function handleHealth(req, res) {
  var fetchedAt = state.meta.fetchedAt;
  var ageMin = fetchedAt ? Math.round((Date.now() - new Date(fetchedAt).getTime()) / 60000) : null;
  var status = 'OK';
  if (!fetchedAt || state.items.length === 0) status = 'EMPTY';
  else if (ageMin > cfg.maxStaleMinutes) status = 'STALE';
  res.set('Cache-Control', 'no-store');
  res.json({
    status: status,
    fieldIntel: { fetchedAt: fetchedAt, ageMin: ageMin, maxStaleMin: cfg.maxStaleMinutes, recordCount: state.items.length, lastError: state.meta.lastError, feeds: state.meta.feeds }
  });
}

module.exports = { start: start, refresh: refresh, handleFieldIntel: handleFieldIntel, handleHealth: handleHealth, parseFeed: parseFeed, toNote: toNote, build: build, computeSignals: computeSignals };
