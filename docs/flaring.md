# Flaring to power

Page: `/flares`. Data: `public/flares.json`. Code: `src/data/flares.js`, `tools/flares/`.

## Method

1. **Heat sources.** NASA FIRMS yearly country files for 2024 and 2025, VIIRS on Suomi NPP, 375 m. Night detections NASA marks as a fixed land source or offshore, leaving out low confidence.
2. **Sites.** Half-kilometre cells hot on at least 12 nights, joined when within 1 km. A site needs 30 nights in 2025. Its place is the heat-weighted centre.
3. **What it is.** "Confirmed" means within 2.5 km of an oil or gas site, tank, well or pipeline in OpenStreetMap. Sites beside cement works, steelworks and similar are dropped, and so are known volcanoes. The rest are "not confirmed" and hidden at first.
4. **Around it.** Nearest power line of 30 kV or more (or with no voltage given), and nearest GeoNames town of 50,000 or more.

## Limits

- **Land only.** The country files hold no offshore flares for these countries.
- **No volumes.** NASA's heat figure is tuned for vegetation fires, so it is not turned into gas. The calculator needs a gas rate from someone else.
- **Cloud.** Nights seen are fewer in the wet tropics. Compare within a region, not between Libya and Nigeria.
- **Power line distance** is a straight line. It says nothing about spare capacity.

## Data we did not use, and why

The Colorado School of Mines site list (doi 10.5281/zenodo.23091822) has gas volumes per site, but its licence is CC BY-NC 4.0: non-commercial only. It says to write to eog@mines.edu for commercial use. The World Bank's 2026 tracker report is also limited to non-commercial use, and no separate licence was found on its spreadsheets. With permission, volumes could be added to these same sites.
