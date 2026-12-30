import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
// Needs a throwaway Postgres prepared with db/setup.mjs: TEST_DATABASE_URL=postgres://... node --test tests/rooms.test.mjs
const live = process.env.TEST_DATABASE_URL;
if (live) Object.assign(process.env, { DATABASE_URL: live, PGSSL: "off", APP_SECRET: "y".repeat(40), RESEND_API_KEY: "t", MAIL_FROM: "a@b.test", SITE_URL: "https://site.test", ROOMS_ENABLED: "1", ROOM_KEY: "ab".repeat(32), ROOM_OWNERS: "owner@a.test, second@a.test" });
const require = createRequire(import.meta.url);
const mailer = require("../server/mailer.js"), db = require("../server/db.js");
const server = require("../server.js").listen(0), base = "http://127.0.0.1:" + server.address().port;
after(async () => { server.close(); await db.end(); });
const box = []; mailer.send = async (m) => { box.push(m); };
const api = (path, { method = "GET", as, json, body, type, bare } = {}) => fetch(base + "/api" + path, { method, headers: { ...(bare ? {} : { "X-GeoIndex": "1" }), ...(as ? { Cookie: as } : {}), ...(json ? { "Content-Type": "application/json" } : type ? { "Content-Type": type } : {}) }, body: json ? JSON.stringify(json) : body });
const token = async (email) => { box.length = 0; await api("/account/link", { method: "POST", json: { email } }); await new Promise((r) => setTimeout(r, 30)); return box[0] && /signin\?t=(\S+)/.exec(box[0].text)[1]; };
const enter = (t) => fetch(base + "/signin", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "t=" + encodeURIComponent(t) });
const signIn = async (email) => { const r = await enter(await token(email)); assert.equal(r.status, 303); return r.headers.get("set-cookie").split(";")[0]; };
const put = (id, as, data, name = "w.las") => api("/rooms/" + id + "/files?name=" + encodeURIComponent(name), { method: "POST", as, type: "application/octet-stream", body: data });

test("rooms are off unless they are switched on", { skip: !!live }, async () => {
  assert.equal((await (await api("/rooms/status")).json()).on, false);
  for (const p of ["/rooms", "/account/link"]) assert.equal((await api(p, { method: "POST", json: {} })).status, 404);
  assert.equal((await fetch(base + "/signin?t=a.b")).status, 400);
});
test("the whole life of a room, and who is kept out of it", { skip: !live && "needs TEST_DATABASE_URL" }, async () => {
  await db.query("DELETE FROM room_users"); await db.query("DELETE FROM room_members");
  assert.equal(await token("stranger@x.test"), undefined, "strangers are not emailed");
  const t = await token("owner@a.test");
  assert.equal((await fetch(base + "/signin?t=" + t)).status, 200); assert.equal((await enter(t)).status, 303); assert.equal((await enter(t)).status, 400, "a link works once");
  assert.equal((await enter(t.slice(0, -3) + "abc")).status, 400);
  const own = await signIn("owner@a.test"), other = await signIn("second@a.test");
  const cookie = (await enter(await token("owner@a.test"))).headers.get("set-cookie"); assert.match(cookie, /HttpOnly; SameSite=Lax/);
  assert.ok(!(await db.query("SELECT id FROM room_sessions")).rows.some((r) => cookie.includes(r.id)), "the cookie itself is not stored");

  assert.equal((await api("/rooms", { method: "POST", as: own, json: { name: "x" }, bare: true })).status, 403, "requests from other sites are refused");
  const id = (await (await api("/rooms", { method: "POST", as: own, json: { name: "Block 9\u202e <b>" } })).json()).id;
  const secret = Buffer.from("~Version secret porosity 0.21 " + "z".repeat(200));
  const f = (await (await put(id, own, secret, "../../evil\"\r\nX: y.las")).json()).id;
  const row = (await db.query("SELECT * FROM room_files")).rows[0];
  assert.ok(!row.data.includes("porosity") && !/[\r\n/\\"]/.test(row.name), "stored scrambled, with a safe name");
  const got = await api(`/rooms/${id}/files/${f}`, { as: own }); assert.deepEqual(Buffer.from(await got.arrayBuffer()), secret);
  assert.match(got.headers.get("content-disposition"), /^attachment/); assert.equal(got.headers.get("content-type"), "application/octet-stream");

  for (const as of [other, undefined, "gi=" + "A".repeat(43)]) for (const [p, o] of [["", {}], ["/files/" + f, {}], ["/files/" + f, { method: "DELETE" }], ["", { method: "DELETE" }], ["/members", { method: "POST", json: { email: "second@a.test" } }]]) {
    const s = (await api("/rooms/" + id + p, { ...o, as })).status; assert.equal(s, as === other ? 404 : 401, p + " " + s);
  }
  assert.equal((await put(id, other, "x")).status, 404);
  const mineToo = (await (await api("/rooms", { method: "POST", as: other, json: { name: "Mine" } })).json()).id;
  assert.equal((await api(`/rooms/${mineToo}/files/${f}`, { as: other })).status, 404, "a file cannot be reached through another room");
  await db.query("UPDATE room_files SET room_id = $1", [mineToo]); assert.equal((await api(`/rooms/${mineToo}/files/${f}`, { as: other })).status, 500, "a file moved in the database will not open"); await db.query("UPDATE room_files SET room_id = $1", [id]);
  assert.equal((await api("/rooms/not-an-id", { as: own })).status, 404);

  assert.equal((await api(`/rooms/${id}/members`, { method: "POST", as: own, json: { email: "guest@b.test" } })).status, 200);
  const guest = await signIn("guest@b.test"), seen = await (await api("/rooms/" + id, { as: guest })).json();
  assert.equal(seen.files.length, 1); assert.equal(seen.log.length, 0, "only the owner sees the record");
  assert.equal((await api("/rooms", { method: "POST", as: guest, json: { name: "no" } })).status, 403);
  assert.equal((await api("/rooms/" + id, { method: "DELETE", as: guest })).status, 403); assert.equal((await api(`/rooms/${id}/files/${f}`, { method: "DELETE", as: guest })).status, 403);
  assert.equal((await api(`/rooms/${id}/members/owner%40a.test`, { method: "DELETE", as: guest })).status, 403);
  assert.equal((await api(`/rooms/${id}/members/guest%40b.test`, { method: "DELETE", as: own })).status, 200); assert.equal((await api(`/rooms/${id}/files/${f}`, { as: guest })).status, 404, "removed people lose access at once");

  assert.equal((await put(id, own, Buffer.alloc(10 * 1024 * 1024 + 1))).status, 413); assert.equal((await put(id, own, "")).status, 400);
  for (let i = 0; i < 4; i++) assert.equal((await put(id, own, Buffer.alloc(10 * 1024 * 1024), "big" + i)).status, 201);
  assert.equal((await put(id, own, Buffer.alloc(10 * 1024 * 1024), "over")).status, 409, "50 MB a room");
  const many = await Promise.all(Array.from({ length: 7 }, (_, i) => api("/rooms", { method: "POST", as: other, json: { name: "r" + i } }))); assert.equal(many.filter((r) => r.status === 201).length, 4, "five rooms each, even when asked at once");

  await api("/account/out", { method: "POST", as: own }); assert.equal((await api("/rooms", { as: own })).status, 401);
  assert.equal((await api("/account", { method: "DELETE", as: await signIn("owner@a.test") })).status, 200);
  assert.equal(+(await db.query("SELECT count(*) FROM room_files")).rows[0].count, 0, "deleting an account deletes its files");
});
