const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const fieldIntel = require('./server/fieldIntel');
const security = require('./server/security');
const compression = require('compression');
const api = require('./server/api');
const page = require('./server/page');
const alerts = require('./server/alerts');
const rooms = require('./server/rooms');
const ask = require('./server/ask');

app.disable('x-powered-by');
app.set('trust proxy', 1); // Heroku sits behind one proxy
app.use(security.httpsRedirect);
app.use(security.headers);
app.use(compression());

app.use('/api', security.rateLimit({ windowMs: 60000, max: 120 }));
app.get('/api/field-intel', fieldIntel.handleFieldIntel);
app.get('/api/health', fieldIntel.handleHealth);

app.use('/api', alerts.api);
app.use('/api', rooms.api);
app.use('/api', ask.api);
app.use('/api', api);
app.use('/api', require('./server/live').router);
app.use('/api', require('./server/ontology').router);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Files in /assets have a content hash in their name, so they can be cached for good. A missing one must be a
// real 404: answering with index.html would break any tab left open across a deploy.
app.use('/assets', express.static(path.join(__dirname, 'dist', 'assets'), { immutable: true, maxAge: '1y' }));
app.use('/assets', (req, res) => res.status(404).type('text').send('Not found'));
app.use(express.static(path.join(__dirname, 'dist')));
app.use(security.rateLimit({ windowMs: 60000, max: 300 }), alerts.pages, rooms.pages);
app.get('/sitemap.xml', page.sitemap);
app.get('/robots.txt', page.robots);
app.get('*', page);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`GeoIndex running on port ${PORT}`);
    if (process.env.FIELD_INTEL !== 'off') fieldIntel.start();
    alerts.start();
  });
}

module.exports = app;
