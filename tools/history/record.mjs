// Rebuilds src/data/history.json from the git log: the last version of each day is compared with the day before.
// Run it after changing a data file (a test fails until you do). Today's uncommitted data is counted as today.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { SETS, diff, mark } from "../../src/model/history.js";

const git = (...a) => execFileSync("git", a, { maxBuffer: 1 << 28 }), days = new Map();
for (const l of git("log", "--reverse", "--format=%H %cs", "--", "src/data").toString().trim().split("\n")) { const [h, d] = l.split(" "); days.set(d, h); }
const load = async (dir) => { const o = {}; for (const [set, [file, name]] of Object.entries(SETS)) { try { o[set] = (await import(pathToFileURL(join(dir, "src/data", file)).href))[name] || null; } catch { o[set] = null; } } return o; };
const changes = [], first = {}; let was = {};
const take = (d, is) => { for (const set of Object.keys(SETS)) { if (!is[set]) continue; const clean = JSON.parse(JSON.stringify(is[set])); if (!was[set]) first[set] = d; else changes.push(...diff(set, was[set], clean).map((c) => ({ d, ...c }))); was[set] = clean; } };
const root = mkdtempSync(join(tmpdir(), "geo-"));
try {
  for (const [d, h] of days) { const dir = join(root, h); mkdirSync(dir); writeFileSync(join(dir, "a.tar"), git("archive", h, "src")); execFileSync("tar", ["-xf", "a.tar"], { cwd: dir }); writeFileSync(join(dir, "package.json"), '{"type":"module"}'); take(d, await load(dir)); }
} finally { rmSync(root, { recursive: true, force: true }); }
take(process.argv[2] || new Date().toISOString().slice(0, 10), await load(process.cwd()));
writeFileSync("src/data/history.json", JSON.stringify({ first, marks: Object.fromEntries(Object.entries(was).map(([k, v]) => [k, mark(v)])), changes }) + "\n");
console.log(changes.length + " changes since " + Object.values(first).sort()[0], first);
