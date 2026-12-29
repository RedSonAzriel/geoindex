Rebuilds `public/midland.json` and every number in `docs/well-algorithm.md`. Python with numpy, pandas, scipy and scikit-learn.

Inputs, all free and not stored here:
- `months.csv`: key (district-lease), ym, oil, csgd. From PDQ_DSV.zip, table OG_COUNTY_LEASE_CYCLE, eight counties.
- `wells.csv`, `allff.csv`: FracFocus disclosures (one row per well: api10, start, end, lat, lon, tvd_ft, td, water_gal, sand_pct, water_pct). `wells.csv` keeps wells alone on their lease, with the lease key.
- `lat.csv`: api10, slat, slon, blat, blon, len_ft from the RRC county well maps (surface to bottom-hole lines).
- `brine.csv`: USGS Produced Waters v2.3, eight counties.

RRC internal district numbers: 08 is 10, 7C is 09, 8A is 11.

Run `build.py`, then `run1.py` to `run4.py`. `run4.py` writes `midland.json`. `scenario.py` writes `midland-wells.json`, and `run5.py` runs the scenario planner look-back test.

## Cross-section (`public/midland-section.json`)

1. `dl.py` downloads the state well database (`well.ebc.gz`; the ASCII copy is cut short, do not use it).
2. `tops2.py` reads formation tops and locations, `depths.py` reads depth and date for every well.
3. `layers.py` cleans the tops and maps each layer; it also holds back 3-mile blocks to measure the miss.
4. `all.py` joins the 18,969 wells with fracturing disclosures to 7,264 drilled wells that have only a state record. State depth is within 200 ft of the disclosed depth for 91% of wells that have both.
5. `section.py` writes the page's data file. `tools/us/txsec.py` then moves the wells to the current map reference and adds 1,203 more.

`zones.py` names the zone of a well from its depth against the layers: right for 84% of 972 wells on unseen 6-mile blocks, against 65% from depth alone. `run6.py` tests whether that helps the oil forecast: a typical miss of 18.5% instead of 19.6% on new land, no clear gain on future years, so the live forecast is unchanged.

`logshare.py` counts which logs were run, from the state's daily completion files (form L-1). Of 1,524 Midland Basin horizontals with that form, 94% ran a log, 70% ran only a gamma ray while drilling, and 69% asked for the log to be held back. No scanned images are in those files.

## Scanned logs, checked by hand

26 wells looked up on the Railroad Commission log site, 28 December 2026. Labels are the site's own.

| Group | Wells | Something on file | Porosity or neutron |
|---|---|---|---|
| Horizontals, 2008 to 2024, picked at random (5 per period) | 20 | 14 | 3 |
| Vertical wells, 2007 to 2014, with 8 or more layer tops | 6 | 5 | 4 |

The 14 horizontals: 4 gamma ray or while-drilling, 3 resistivity, 3 cased hole or cement, 2 neutron/density porosity, 1 neutron, 1 unlabelled. One (42-227-39476) also has a digital LAS file. No scan does not prove no log was run: it may be held back or filed elsewhere.
