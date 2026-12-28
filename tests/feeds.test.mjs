import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Own cache folder, so a test run never writes made-up stories into the real cache.
const dir = mkdtempSync(join(tmpdir(), "geoindex-"));
process.env.FIELD_INTEL_CACHE = dir;
delete process.env.DATABASE_URL;
const cfg = (await import("../server/feeds.config.js")).default;
const intel = (await import("../server/fieldIntel.js")).default;
test.after(() => rmSync(dir, { recursive: true, force: true }));

const rss = (title) => `<rss><item><title>${title}</title><link>https://example.com/${encodeURIComponent(title)}</link><pubDate>${new Date().toUTCString()}</pubDate></item></rss>`;
const url = (n) => "https://news.google.com/" + n;
const health = () => { let out; intel.handleHealth({}, { set() {}, json(x) { out = x.fieldIntel; } }); return out; };
const titles = () => { let out; intel.handleFieldIntel({}, { set() {}, json(x) { out = x.items.map((i) => i.title); } }); return out; };

test("a rate-limited feed is retried and its stories are added; a missing one is not", async () => {
  Object.assign(cfg, { batchGapMs: 1, retryAfterMs: [5, 5], feeds: ["kenya", "uganda", "gone"].map((n) => ({ name: n, url: url(n) })) });
  const calls = {};
  global.fetch = async (u) => {
    const n = u.split("/").pop();
    calls[n] = (calls[n] || 0) + 1;
    if (n === "gone") return new Response("", { status: 404 });
    if (n === "uganda" && calls[n] === 1) return new Response("", { status: 429 });
    return new Response(rss(n === "kenya" ? "Kenya oil plan approved at Lokichar" : "Uganda crude pipeline nears finish"));
  };
  await intel.refresh();
  assert.deepEqual(calls, { kenya: 1, uganda: 2, gone: 1 });
  assert.equal(titles().length, 2);
  assert.equal(health().lastError, "1 of 3 feeds failed");
});

test("when every feed keeps failing, stories already held stay and retries stop", async () => {
  let n = 0;
  global.fetch = async () => { n++; return new Response("", { status: 429 }); };
  await intel.refresh();
  assert.equal(n, 9);
  assert.equal(titles().length, 2);
  assert.equal(health().lastError, "all feeds failed");
});
