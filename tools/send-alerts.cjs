// Sends any alerts that are due. The web server does this hourly by itself; use this with Heroku Scheduler if the server sleeps.
var alerts = require('../server/alerts'), db = require('../server/db');
if (!alerts.emailOn()) { console.log('Email alerts are off: DATABASE_URL, APP_SECRET, RESEND_API_KEY and MAIL_FROM are all needed.'); process.exit(0); }
alerts.run().then(function (r) { console.log(r); }).catch(function (e) { console.error(e.message); process.exitCode = 1; }).finally(function () { return db.end(); });
