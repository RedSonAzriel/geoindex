// Creates the tables and loads the data files into Postgres. Safe to run again: everything is one transaction,
// and rows are updated in place. Heroku runs it on every deploy (Procfile "release"); with no DATABASE_URL it does nothing.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { BASINS } from "../src/data/basins.js";
import { FIELD_NOTES } from "../src/data/fieldNotes.js";
import { OFS_WELLS, OFS_SPENDING } from "../src/data/ofsMetrics.js";
import { wellRecords } from "./wells.mjs";

const db = createRequire(import.meta.url)("../server/db.js");

if (!db.enabled()) {
  console.log("[db] DATABASE_URL is not set, skipping database setup");
  process.exit(0);
}

const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8").replace(/^(BEGIN|COMMIT);$/gm, "");

// Basin labels in the well and spending files that do not equal a library name.
const ALIAS = { "Offshore Tanzania": "tz_deep" };
const byName = Object.fromEntries(BASINS.map((b) => [b.name, b.id]));
const basinId = (label) => ALIAS[label] || byName[label] || null;
// "2018" and "2024-03" are valid publication dates; Postgres needs a full one, so the original is kept in date_label.
const fullDate = (d) => (d + "-01-01").slice(0, 10);

async function upsert(client, table, key, row) {
  const cols = Object.keys(row);
  const sets = cols.filter((c) => !key.includes(c)).map((c) => `${c} = EXCLUDED.${c}`).join(", ");
  await client.query(
    `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map((_, i) => "$" + (i + 1)).join(", ")}) ON CONFLICT (${key.join(", ")}) DO UPDATE SET ${sets}`,
    cols.map((c) => row[c]));
}

// A row removed from the files should disappear from the table too.
const prune = (client, table, ids, where = "true") => client.query(`DELETE FROM ${table} WHERE ${where} AND NOT (id = ANY($1))`, [ids]);

try {
  await db.transaction(async (c) => {
    await c.query(schema);
    for (const b of BASINS) {
      const o = b.estimated_oil_mmbo, g = b.estimated_gas_tcf;
      await upsert(c, "basins", ["id"], {
        id: b.id, name: b.name, country: b.country, also: b.also || [], type: b.type, status: b.status, area_km2: b.area_km2,
        depth_min_m: b.depth_m[0], depth_max_m: b.depth_m[1], formations: b.formations, plays: b.plays,
        oil_mmbo_p90: o.p90, oil_mmbo_p50: o.p50, oil_mmbo_p10: o.p10, gas_tcf_p90: g.p90, gas_tcf_p50: g.p50, gas_tcf_p10: g.p10,
        wells_drilled: b.wells_drilled, discovery_year: b.discovery_year, lat: b.lat, lng: b.lng, est: b.est, prov: b.prov,
        source: b.source, source_url: b.source_url || null, notes: b.notes, updated_at: new Date()
      });
    }
    for (const n of FIELD_NOTES) {
      await upsert(c, "field_notes", ["id"], {
        id: n.id, note_date: fullDate(n.date), date_label: n.date, category: n.category, country: n.country, basin_id: basinId(n.basin),
        basin_label: n.basin || null, title: n.title, summary: n.summary, detail: n.detail, source: n.source, is_live: false
      });
    }
    for (const w of OFS_WELLS) {
      await upsert(c, "ofs_wells", ["id"], { id: w.id, name: w.name, country: w.country, basin_id: basinId(w.basin), basin_label: w.basin, operator: w.operator, year: w.year, well_type: w.type, result: w.result });
    }
    for (const s of OFS_SPENDING) {
      await upsert(c, "ofs_spending", ["id"], { id: s.id, country: s.country, year: s.year, category: s.category, parent_company: s.parent, usd_m: s.usd_m, is_placeholder: true });
    }
    await c.query("DELETE FROM well_records");
    for (const w of wellRecords()) await upsert(c, "well_records", ["dataset", "name"], { ...w, data: JSON.stringify(w.data) });
    await prune(c, "basins", BASINS.map((b) => b.id));
    await prune(c, "field_notes", FIELD_NOTES.map((n) => n.id), "NOT is_live");
    await prune(c, "ofs_wells", OFS_WELLS.map((w) => w.id));
    await prune(c, "ofs_spending", OFS_SPENDING.map((s) => s.id));
  });
  console.log(`[db] ready: ${BASINS.length} basins, ${wellRecords().length} well records, ${FIELD_NOTES.length} notes`);
} catch (e) {
  console.error("[db] setup failed, nothing was changed: " + e.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
