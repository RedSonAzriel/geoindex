# Texas, Marcellus and porosity tools

Status: experimental, at `/lab`. Not reviewed by an engineer. Built from public records downloaded 29 December 2026. Scripts: `tools/us/` and `tools/logs/`.

## Cross-section, eight areas (`public/midland-section.json`, `public/section-*.json`, `public/logs-*.json`)

- **Texas wells:** the Railroad Commission's public map holds 182,675 horizontal and directional lines. 143,092 are 1,500 to 25,000 ft long and match one well number. 108,607 of those plot on a page; most of the rest have no completion on record.
- **Depth** is the depth field in the state's well record. In the Midland Basin it is within 200 ft of the disclosed vertical depth for 91% of wells. That has not been checked elsewhere. A well is dropped when its depth is more than 2,500 ft from the median of its 15 nearest neighbours. Some operators enter hole length instead of depth, and those wells plot too deep.
- **First-year oil and gas** comes from the state production dump (PDQ, 27 December 2026), only for a well alone on its lease or gas ID, only with 12 months on record, and only when production starts between 4 months before and 36 months after completion. Idle months count as zero. Per foot means the straight distance from surface to bottom hole, which in West Virginia, where both are known, is typically 6% longer than the lateral.
- **Left out:** each file counts completed horizontals it could not place (`left`, 3% to 13% of each area) and lines with no completion record (`blank`, probably permits never drilled). The page shows both beside the neighbour counts. Midland counts those starting within a mile of a well it shows.
- **Layer tops** are operators' own entries. A layer is hidden where it would come out above the one over it. Accuracy is measured by hiding whole 3-mile blocks; each file carries its own figures (`miss`).
- **Log index:** 162,990 Texas wells the Commission's map marks as having logs. Almost none after 2021. One well known to have a scan (42-173-35138) is missing from it.
- **West Virginia** uses the Geological Survey's horizontal well list and its picks from 478 logs. Depths are below sea level because the hills there vary by hundreds of feet. The miss is measured by hiding each point and everything within 3 miles.
- **Midland positions moved.** The first version used the older map reference (NAD27) for well positions, about 130 ft east and 45 ft south of true. 25,802 of the 26,233 wells in the first version now use the current one, and 1,203 more wells were added from the state map, without first-year figures.

## Marcellus and Utica gas wells (`public/marcellus.json`, `public/utica.json`)

| State | Marcellus | with first year | Utica | with first year | Gas | Length | Depth |
|---|---|---|---|---|---|---|---|
| Pennsylvania | 12,174 | 6,254 | 478 | 366 | monthly, January 2015 to October 2026 | not in the bulk files | contour map |
| West Virginia | 4,013 | 3,862 | 126 | 108 | monthly to June 2026 (Utica from 2018) | yes | yes |
| Ohio | 61 | 17 | 3,641 | 876 | quarterly, 2020 to September 2026 | from map positions | contour map |

**Rock layer:** Pennsylvania's comes from the state's well formations report (producing layer). Of its 12,887 producing horizontals, 209 produce only from shallower shales and 26 list both the Marcellus and the Utica; both groups are left out. The first version of this page counted all 12,887 as Marcellus.

**Ohio's first year** is the first 365 days: whole quarters, plus a share by days of the last one. About 60 wells with enough history have no first year, because the date is missing or does not fit the first gas.

**Forecast** (`src/forecast/marcellus.js`): distance-weighted average of the 20 nearest wells with a full first year, in logs. Older wells are scaled up for each year of age, for at most seven years: Marcellus 5% on gas per foot and 8% on gas per well; Utica 0% per foot and 8% per well. No forecast when fewer than five wells are within 15 miles.

**Look-back test** (`node tools/us/lookback.mjs`):

| | Wells | Typical miss | Forecast total / actual total | Actual / forecast, 10% to 90% |
|---|---|---|---|---|
| Marcellus, length known | 1,326 | 18% | 0.93 | 0.77 to 1.55 |
| Marcellus, not known | 3,031 | 33% | 0.85 | 0.56 to 2.07 |
| Utica, length known | 526 | 21% | 1.02 | 0.60 to 1.45 |
| Utica, not known | 126 | 25% | 0.87 | 0.65 to 1.62 |

The yearly scaling was chosen on these same years.

## Porosity (`public/porosity.json`, `src/forecast/porosity.js`)

Bulk density = pores x fluid + kerogen x its density + minerals x theirs. Kerogen volume = organic carbon x 1.2 x bulk density / kerogen density.

- **Midland:** 42-173-33475 (density, neutron), 42-173-35138 (density, neutron, averages only) and 42-317-37349 (neutron only), traced from scans by `tools/logs/`.
- **Core:** 38 Cline samples from 42-173-37530 (Al Saif, Texas A&M, 2024, Table 3 and appendix): 8.2% porosity, 4.1% organic carbon. The two samples below the Cline are left out.
- **Marcellus:** 28 West Virginia wells with digital logs and the survey's own layer picks. Ten carry an interpreted porosity and organic carbon curve; a mineral density of 2.76 g/cc fits those best with kerogen at 1.3.
- **Main limit:** each 0.05 g/cc of mineral density moves porosity by 2 to 3 points, and no public measurement was found for these wells.

## Midland in 3D (`src/components/Midland3D.jsx`, `src/forecast/scene3d.js`)

- **Wells and layers:** the same file as the Midland cross-section. The state gives the surface spot, the bottom spot and one depth, so the path between them is drawn, not measured. Wells are cut near the edge of the block.
- **Walls:** each layer runs from its mapped top to the next mapped top. A layer is darker where its base is not mapped, always so for the Strawn. Grey means nothing is mapped. Everything hangs from flat ground, so walls show depth below the surface, not structure.
- **Ground:** `public/midland-ground.bin`, 600 by 533 heights in tenths of a metre from the U.S. Geological Survey 3DEP service. The aerial photo is fetched live from The National Map; if it fails, the ground is plain.
- **Live:** latest observation at Midland airport from the National Weather Service, and the sun's position from the clock (good to about a degree).
- **Decoration:** pumpjacks, one per pad, and dots rising in the wells. Neither shows measured activity.
- **Stretch:** depth 2.2 times in a 10-mile block and 7 times in the wide view; hills 9 and 28 times.
- The idea of a living 3D miniature came from Living Boston (MIT). No code from it is used.
