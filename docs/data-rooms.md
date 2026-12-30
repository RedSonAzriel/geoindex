# Private data

Page: `/private`.

## Part 1: read a log on your own computer (on)

`src/lib/las.js` reads LAS 1.2 and 2.0 files in the browser. The file is never uploaded, stored or logged.

## Part 2: shared rooms (off)

Code: `server/rooms.js`. Tests: `tests/rooms.test.mjs`. **No outside security review has been done. Get one before any customer data goes in.**

| Protection | How |
|---|---|
| Signing in | Emailed link: signed, 15 minutes, works once. No passwords are kept |
| Session | Random 256-bit cookie, stored only as a hash, HttpOnly, Secure and SameSite, 14 days |
| Who sees what | Every request checks membership in the database. Others get "not found" |
| Files at rest | AES-256-GCM with `ROOM_KEY`, bound to the room and file. File names, room names and emails are **not** encrypted |
| Requests from other sites | Refused without a custom header |
| Limits | 5 rooms each, 20 people, 30 files, 10 MB a file, 50 MB a room |
| Record | The owner sees who opened, added, removed and invited |

### Switching it on

Set on Heroku: `DATABASE_URL`, `APP_SECRET` (32 or more random characters), `RESEND_API_KEY`, `MAIL_FROM`, `ROOM_KEY` (64 hex characters: `openssl rand -hex 32`), `ROOM_OWNERS` (emails allowed to open rooms) and `ROOMS_ENABLED=1`.

**Losing `ROOM_KEY` loses every file.** Keep a copy somewhere safe, away from the database. There is no key rotation yet.

### Before the first customer

1. An outside security review.
2. Terms of use and a privacy notice, including who owns uploaded data.
3. A decision on where data may be stored. Some countries restrict sending well data abroad.
4. Database backups and a tried restore.
5. Payment. There is none in the code: `ROOM_OWNERS` lets you sell by invoice and add people by hand.
