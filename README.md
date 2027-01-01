# GeoIndex

**Oil and gas basin explorer for the whole of Africa.**

![GeoIndex Dashboard](geoindex-screenshot.png)

Live at **[ulwazidata.com](https://ulwazidata.com)**

## What it does

- **Basin library:** 86 sedimentary basins across 48 countries, with status, geology, linked sources and CSV export.
- **Labelled resource ranges:** every range says whether it is a USGS undiscovered estimate, gas in place or a GeoIndex screening range. Basins with no published assessment show no number.
- **Map:** rotating globe with USGS geologic provinces, ports, airports, pipelines, power lines and road corridors.
- **Licensing rounds:** open and planned bid rounds with countdowns, deadline changes, sources and calendar export. Edit `src/data/rounds.js` to update one.
- **Basin briefs:** a one-page summary of each basin at `/brief/<basin id>`, made to be saved as a PDF from the browser.
- **Reports:** country and basin reports to save as a PDF, with your own logo.
- **Look:** colours, menu and the full-page map are in `src/look.css`; phone rules in `src/mobile.css`. Figures use JetBrains Mono, text uses Inter, both served from this site. Borders on the globe are Natural Earth, built by `tools/borders/build.mjs`.
- **Country pages:** `/countries` and `/country/<name>`, built from the data files, with a sitemap at `/sitemap.xml` for search engines.
- **Field and licence figures:** cited figures for part of a basin where no basin-wide range exists. See `docs/published-figures.md`.
- **Compare:** two to four basins side by side.
- **Guided tour:** `/tour/nigeria/1` steps through one country in about five minutes. The words are worked out from the data in `src/data/tour.js`, so they follow it. The link can be sent to a customer.
- **Connections:** `/connections` walks the ontology in `src/model/ontology.js`, which joins every record on the site. `docs/ontology.md` explains it. After changing data, run `node tools/ontology/score.mjs`.
- **Plant in 3D:** in Engineering Tools, sized by `src/forecast/plant.js`. Rules in `docs/plant.md`.
- **Service leads:** upcoming drilling and project work, and who already holds the contracts. Edit `src/data/leads.js`.
- **Gas volume with depth, and value when prices move:** see `docs/gas-and-prices.md`.
- **Specialists and venture screen:** see `docs/specialists.md`. Written answers come only from your own model on your own machine.
- **Rock type from well logs:** see `docs/rock-type.md`.
- **Separator sizing and gauge checks:** see `docs/separators.md`.
- **Walk a site:** `/site` is a walkable practice facility for every basin and project, with a running separator, a valve to take apart, and replay of your own plant data in the browser. See `docs/walk-a-site.md`.
- **Earthquakes:** a live map layer from USGS. See `docs/earthquakes.md`.
- **Dams and hydropower:** a map layer. See `docs/dams.md`.
- **Flaring to power:** gas flares on land from NASA satellite data, with nearby power lines and towns. See `docs/flaring.md`.
- **Alerts:** a calendar and news feed for the places you follow. Email switches on with `DATABASE_URL`, `APP_SECRET` (32 or more random characters), `RESEND_API_KEY` and `MAIL_FROM`.
- **Private data:** well logs, hole volume and decline forecasts worked out in the browser and never uploaded. See `docs/private-tools.md`. Shared rooms are off; read `docs/data-rooms.md` first.
- **Shareable links:** the page, open basin and filters are kept in the address, for example `/map?basin=niger_delta`.
- **Forecasts:** Monte Carlo volumetrics with adjustable inputs.
- **Field Notes:** live news tagged by country, basin and category, with per-basin signals.
- **Phone layout** for every page.

## Stack

React and Vite, Express, MapLibre GL, three.js, optional Postgres, Heroku.

## Getting Started

```bash
git clone https://github.com/RedSonAzriel/geoindex.git
cd geoindex
npm install
npm run dev
```

Open `http://localhost:5173` to view the app locally.

Run `npm run dev:api` in a second terminal for the news feed and API, and `npm test` for the tests.

### Database (optional)

Without `DATABASE_URL` the app runs on the data files in `src/data`. With it, `npm run db:setup` creates the tables and loads those files. Heroku runs this on every deploy. The files are the source of truth, so edit them rather than the tables. Postgres also keeps news history across restarts.

### API

| Route | Filters |
|---|---|
| `GET /api/basins` | `country`, `status`, `est` |
| `GET /api/basins/:id` | |
| `GET /api/wells` | `country`, `dataset` (`kenya`, `rovuma`, `tanzania-block-2`) |
| `GET /api/rounds` | `country`, `status` |
| `GET /api/field-intel` | |
| `GET /api/health` | |

### Production Build

```bash
npm run build
npm start
```

Serves the production build at `http://localhost:3000`.

### Deploy to Heroku

```bash
heroku login
heroku create your-app-name
git push heroku main
heroku open
```

## Data Sources

- **Oil and gas sites on the 3D map:** OpenStreetMap through Overture Maps (ODbL). Rebuild with `python3 tools/energy/build.py`, which writes `public/energy.pmtiles`. Volunteers map it, so gaps are normal.

| Source | Coverage |
|--------|----------|
| USGS World Energy Assessments | Basin-level resource estimates (P90/P50/P10) |
| Kenya National Oil Corporation (NOCK) | Kenya well table |
| Parliament of Kenya | South Lokichar field development plan (2025): resources and wells |
| Tanzania Petroleum Development Corp (TPDC) | Tanzania basin and discovery data |
| Instituto Nacional de Petr&oacute;leo (INP) Mozambique | Mozambique basin licensing data |
| Ethiopian Ministry of Mines | Ogaden Basin, Calub/Hilala field data |
| Operator disclosures (Tullow, ENI, TotalEnergies, Equinor, etc.) | Field-level recoverable estimates |
| USGS Open-File Report 97-470A | Geologic province outlines |

## Roadmap

- [ ] Move the well planner out of `/lab` once an engineer has reviewed it (see `docs/well-algorithm.md`)
- [ ] Fiscal terms and simple economics by country
- [ ] User accounts and saved projects

## License

MIT

## Author

Built by EJ Eziga
