Rebuilds `public/midland.json` and every number in `docs/well-algorithm.md`. Python with numpy, pandas, scipy and scikit-learn.

Inputs, all free and not stored here:
- `months.csv`: key (district-lease), ym, oil, csgd. From PDQ_DSV.zip, table OG_COUNTY_LEASE_CYCLE, eight counties.
- `wells.csv`, `allff.csv`: FracFocus disclosures (one row per well: api10, start, end, lat, lon, tvd_ft, td, water_gal, sand_pct, water_pct). `wells.csv` keeps wells alone on their lease, with the lease key.
- `lat.csv`: api10, slat, slon, blat, blon, len_ft from the RRC county well maps (surface to bottom-hole lines).
- `brine.csv`: USGS Produced Waters v2.3, eight counties.

RRC internal district numbers: 08 is 10, 7C is 09, 8A is 11.

Run `build.py`, then `run1.py` to `run4.py`. `run4.py` writes `midland.json`. `scenario.py` writes `midland-wells.json`, and `run5.py` runs the scenario planner look-back test.
