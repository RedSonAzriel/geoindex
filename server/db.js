'use strict';
// Postgres access. Everything here is optional: with no DATABASE_URL the app runs on its bundled data.
var pool = null;

if (process.env.DATABASE_URL) {
  var Pool = require('pg').Pool;
  var local = /@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL) || process.env.PGSSL === 'off';
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 5000,
    // Heroku Postgres requires TLS but presents a self-signed certificate.
    ssl: local ? false : { rejectUnauthorized: false }
  });
  pool.on('error', function (e) { console.warn('[db] idle client error: ' + e.message); });
}

function query(sql, args) { return pool.query(sql, args); }

function n(v) { return v === null || v === undefined ? null : Number(v); }

// Table row -> the same shape as src/data/basins.js, so the frontend cannot tell the two apart.
function toBasin(r) {
  var b = {
    id: r.id, name: r.name, country: r.country, type: r.type, status: r.status, area_km2: r.area_km2,
    depth_m: [r.depth_min_m, r.depth_max_m], formations: r.formations, plays: r.plays,
    estimated_oil_mmbo: { p90: n(r.oil_mmbo_p90), p50: n(r.oil_mmbo_p50), p10: n(r.oil_mmbo_p10) },
    estimated_gas_tcf: { p90: n(r.gas_tcf_p90), p50: n(r.gas_tcf_p50), p10: n(r.gas_tcf_p10) },
    wells_drilled: r.wells_drilled, discovery_year: r.discovery_year, lat: n(r.lat), lng: n(r.lng),
    source: r.source, notes: r.notes, prov: r.prov, est: r.est
  };
  if (r.also.length) b.also = r.also;
  if (r.source_url) b.source_url = r.source_url;
  return b;
}

async function basins() {
  return (await query('SELECT * FROM basins ORDER BY country, name')).rows.map(toBasin);
}

// Runs fn(client) in a transaction: all of it is saved, or none of it.
async function transaction(fn) {
  var c = await pool.connect();
  try {
    await c.query('BEGIN');
    await fn(c);
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(function () {});
    throw e;
  } finally { c.release(); }
}

async function saveNotes(items, meta) {
  if (!pool) return;
  await transaction(async function (c) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      await c.query(
        'INSERT INTO field_notes (id, note_date, date_label, category, country, basin_label, title, summary, source, url, is_live, others) ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, $11) ' +
        'ON CONFLICT (id) DO UPDATE SET category = EXCLUDED.category, country = EXCLUDED.country, basin_label = EXCLUDED.basin_label, ' +
        'others = EXCLUDED.others, updated_at = now()',
        [it.id, it.date, it.date, it.category, it.country, it.basin || null, it.title, it.summary, it.source, it.url, JSON.stringify(it.others || [])]);
    }
    await c.query("DELETE FROM field_notes WHERE is_live AND note_date < now() - interval '180 days'");
    await c.query('INSERT INTO feed_runs (ok, record_count, error, feeds) VALUES (true, $1, $2, $3)', [items.length, meta.lastError, JSON.stringify(meta.feeds)]);
    await c.query("DELETE FROM feed_runs WHERE fetched_at < now() - interval '30 days'");
  });
}

async function loadNotes(days) {
  if (!pool) return null;
  var r = await query('SELECT * FROM field_notes WHERE is_live AND note_date >= now() - make_interval(days => $1) ORDER BY note_date DESC', [days]);
  var run = await query('SELECT max(fetched_at) AS at FROM feed_runs WHERE ok');
  return {
    fetchedAt: run.rows[0].at ? run.rows[0].at.toISOString() : null,
    items: r.rows.map(function (x) {
      return { id: x.id, date: x.date_label, category: x.category, country: x.country, basin: x.basin_label || '', title: x.title, summary: x.summary || '', detail: '', source: x.source, url: x.url, live: true, sourceCount: 1 + x.others.length, others: x.others };
    })
  };
}

module.exports = { enabled: function () { return !!pool; }, query: query, transaction: transaction, basins: basins, saveNotes: saveNotes, loadNotes: loadNotes, toBasin: toBasin, end: function () { return pool ? pool.end() : null; } };
