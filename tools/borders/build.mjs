// Coastlines and borders for the globe, from Natural Earth (public domain) as packed by world-atlas (ISC).
// Run once, outside the project: npm i world-atlas topojson-client, then node build.mjs <node_modules folder> <out file>
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [mods, out] = process.argv.slice(2), { mesh } = await import(pathToFileURL(mods + "/topojson-client/src/index.js")), read = (n) => JSON.parse(readFileSync(mods + "/world-atlas/countries-" + n + ".json"));
const near = (l) => l.some(([x, y]) => x > -30 && x < 62 && y > -42 && y < 42), lines = (t) => mesh(t, t.objects.countries).coordinates;
const all = lines(read("50m")).filter(near).concat(lines(read("110m")).filter((l) => !near(l)));
// A line that crosses the 180 degree meridian would be drawn right round the globe, so it is cut there.
const cut = (l) => { const out = [[]]; l.forEach((p, i) => { if (i && Math.abs(p[0] - l[i - 1][0]) > 180) out.push([]); out[out.length - 1].push(p); }); return out; };
const tidy = all.flatMap(cut).filter((l) => !l.every(([x, y]) => Math.abs(x) > 179.9 || y < -84)).map((l) => l.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1])).filter((l) => l.length > 1);
writeFileSync(out, JSON.stringify({ type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: tidy } }));
console.log(tidy.length + " lines, " + tidy.reduce((n, l) => n + l.length, 0) + " points");
