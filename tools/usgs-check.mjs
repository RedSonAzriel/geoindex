// Lists USGS oil and gas assessments of Africa that nobody here has looked at yet. Run now and then: npm run check:usgs
// After dealing with a new one (updating src/data/basins.js or deciding it does not apply), add its id to SEEN.
const SEEN = new Set(`fs20103119 fs20103096 fs20103027 fs20103014 fs20103006 fs20113029 fs20113105 fs20113034 fs20123039 fs20123030 fs20123147
 fs20163003 ds69GG fs20163038 fs20173006 fs20173003 fs20163103 fs20193028 fs20193030 fs20193031 fs20193016 fs20193006 fs20203003 fs20213032 fs20223080
 fs20233027 fs20243010 fs20243011 fs20233028 fs20263035 fs20263028 fs20263021 fs20263009 fs20263020 fs20263005`.split(/\s+/));
const PLACES = /Africa|Alger|Angol|Botsw|Camero|Chad|Congo|Egypt|Eritre|Ethiop|Gabon|Ghana|(?<!New )Guinea\b|Ivoire|Kenya|Liberia|Libya|Madagas|Malawi|\bMali\b|Maurit|Morocc|Mozamb|Namib|Niger|Senegal|Seychel|Somal|Sudan|Tanzan|Tunis|Uganda|Zambia|Zimbab|Eastern Mediterr|Nile|Sirte|Pelagian|Red Sea|Kalahari|Karoo|Taoudeni|Suez/i;
let page = 1, total = 1; const found = [];
while ((page - 1) * 100 < total) {
  const r = await fetch(`https://pubs.usgs.gov/pubs-services/publication?q=assessment+undiscovered+oil+gas&page_size=100&page_number=${page++}`);
  if (!r.ok) { console.error("USGS catalogue answered " + r.status); process.exit(2); }
  const j = await r.json(); total = j.recordCount;
  for (const x of j.records) if (Number(x.publicationYear) >= 2010 && PLACES.test(x.title) && /oil|gas|petroleum|hydrocarbon/i.test(x.title) && !SEEN.has(x.indexId)) found.push(x);
}
console.log(`${total} USGS assessments checked, ${found.length} new for Africa.`);
for (const x of found) console.log(`  ${x.publicationYear}  ${x.title}\n        https://pubs.usgs.gov/publication/${x.indexId}`);
process.exit(found.length ? 1 : 0);
