import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
// The email part needs a throwaway Postgres prepared with db/setup.mjs: TEST_DATABASE_URL=postgres://... npm test
const live = process.env.TEST_DATABASE_URL;
if (live) Object.assign(process.env, { DATABASE_URL: live, PGSSL: "off", APP_SECRET: "x".repeat(40), RESEND_API_KEY: "test", MAIL_FROM: "GeoIndex <a@b.test>", SITE_URL: "https://site.test" });
const { alertItems, cleanFollow, toRss, toEmail, followQuery } = await import("../src/data/alerts.js");
const { BASINS } = await import("../src/data/basins.js");
const require = createRequire(import.meta.url);
const tokens = require("../server/tokens.js"), mailer = require("../server/mailer.js"), alerts = require("../server/alerts.js"), db = require("../server/db.js");
const server = require("../server.js").listen(0), base = "http://127.0.0.1:" + server.address().port;
after(async () => { server.close(); await db.end(); });
const NG = { countries: ["Nigeria"], basins: [] }, day = (d) => new Date(d + "T12:00:00");

test("reminders come at 14, 7 and 1 days, once each", () => {
  const keys = (d) => alertItems(NG, day(d)).filter((x) => x.due).map((x) => x.key);
  assert.equal(keys("2026-12-31").length, 0);
  const a = keys("2027-01-02"), b = keys("2027-01-05"), c = keys("2027-01-09"), e = keys("2027-01-14");
  assert.equal(a.length, 1); assert.deepEqual(a, b); assert.notDeepEqual(b, c); assert.notDeepEqual(c, e);
});
test("a follower of a basin hears about rounds in it, and nobody hears about the rest", () => {
  assert.ok(alertItems({ countries: [], basins: ["illizi"] }, day("2027-01-20")).some((x) => x.title.startsWith("Algeria")));
  assert.ok(!alertItems({ countries: ["Kenya"], basins: [] }, day("2027-01-20")).some((x) => x.title.startsWith("Algeria")));
});
test("only real places are kept, and feeds escape what they print", () => {
  assert.deepEqual(cleanFollow({ countries: ["Kenya", "<script>"], basins: "lamu,nope,lamu" }, BASINS), { countries: ["Kenya"], basins: ["lamu"], companies: [] });
  const rss = toRss(NG, "https://x.test", day("2026-12-30"));
  assert.ok(rss.includes("<item>") && !/&(?!amp;|lt;|gt;|quot;)/.test(rss));
  assert.ok(!toEmail([{ due: false, title: "<b>x</b>", text: "", source: "s", url: "javascript:alert(1)" }], "https://x.test", "https://x.test/s").html.includes("javascript:"));
});
test("calendar and feed work with no account", async () => {
  const ics = await (await fetch(base + "/calendar.ics?" + followQuery(NG))).text();
  assert.ok(ics.startsWith("BEGIN:VCALENDAR"));
  const r = await fetch(base + "/alerts.xml?" + followQuery(NG));
  assert.match(r.headers.get("content-type"), /rss/);
});
test("with nothing set up, email stays off", { skip: !!live }, async () => {
  assert.equal((await (await fetch(base + "/api/alerts")).json()).email, false);
  assert.equal((await fetch(base + "/api/alerts", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status, 503);
  assert.equal((await fetch(base + "/alerts/confirm?t=x.y")).status, 400);
});
test("addresses that could smuggle headers or lists are refused", () => {
  for (const bad of ["a@b", "a b@c.de", "a@b.cd\nBcc: x@y.zz", "a@b.cd,c@d.ef", "<a@b.cd>", ""]) assert.equal(mailer.address(bad), null, bad);
  assert.equal(mailer.address(" Me@Site.COM "), "me@site.com");
});
test("email: ask, confirm, send once, stop", { skip: !live && "needs TEST_DATABASE_URL" }, async () => {
  const box = []; mailer.send = async (m) => { box.push(m); };
  await db.query("DELETE FROM alert_subs");
  const post = (b) => fetch(base + "/api/alerts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
  const form = (p, t) => fetch(base + p, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "t=" + encodeURIComponent(t) });
  const count = async () => +(await db.query("SELECT count(*) FROM alert_subs")).rows[0].count;
  assert.equal((await post({ email: "bad", countries: ["Nigeria"] })).status, 400);
  assert.equal((await post({ email: "a@b.test", countries: ["Atlantis"] })).status, 400);
  assert.equal((await post({ email: "a@b.test", countries: ["Nigeria"] })).status, 200);
  const t = decodeURIComponent(/confirm\?t=(\S+)/.exec(box[0].text)[1]);
  assert.ok(box[0].text.includes("https://site.test/"));
  assert.equal(await count(), 0, "nothing is stored before the owner confirms");
  assert.equal((await fetch(base + "/alerts/confirm?t=" + t)).status, 200); assert.equal(await count(), 0, "opening the link alone does nothing");
  assert.equal((await form("/alerts/confirm", t.slice(0, -2) + "zz")).status, 400);
  assert.equal((await form("/alerts/stop", t)).status, 400, "a confirm link cannot stop alerts");
  assert.equal((await form("/alerts/confirm", t)).status, 200); assert.equal(await count(), 1);

  box.length = 0;
  assert.deepEqual(await alerts.run(day("2026-12-30")), { sent: 0, failed: 0 });
  assert.equal((await alerts.run(day("2027-01-02"))).sent, 1); assert.equal((await alerts.run(day("2027-01-02"))).sent, 0); assert.equal((await alerts.run(day("2027-01-03"))).sent, 0);
  assert.equal((await alerts.run(day("2027-01-09"))).sent, 1);
  mailer.send = async () => { throw new Error("down"); };
  assert.equal((await alerts.run(day("2027-01-14"))).failed, 1);
  mailer.send = async (m) => { box.push(m); };
  assert.equal((await alerts.run(day("2027-01-14"))).sent, 1, "a failed email is tried again");
  assert.ok(box.every((m) => m.to === "a@b.test" && m.headers["List-Unsubscribe-Post"]));

  const stop = /<(https:[^>]+)>/.exec(box[0].headers["List-Unsubscribe"])[1].replace("https://site.test", base);
  assert.equal((await fetch(stop)).status, 200); assert.equal(await count(), 1);
  assert.equal((await fetch(stop, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" })).status, 200);
  assert.equal(await count(), 0); assert.equal(+(await db.query("SELECT count(*) FROM alert_sent")).rows[0].count, 0);
  let left = 0; for (let i = 0; i < 6; i++) { const n = box.length; await post({ email: "flood@b.test", countries: ["Kenya"] }); left += box.length - n; }
  assert.equal(left, 3, "one address cannot be flooded");
});
test("signed links expire", { skip: !live && "needs APP_SECRET" }, () => {
  assert.equal(tokens.verify("k", tokens.sign("k", { a: 1 }, 1)).a, 1);
  assert.equal(tokens.verify("k", tokens.sign("k", { a: 1 }, -1)), null);
  assert.equal(tokens.verify("other", tokens.sign("k", { a: 1 }, 1)), null);
});
