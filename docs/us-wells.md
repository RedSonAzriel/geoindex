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

## Marcellus gas wells (`public/marcellus.json`)

| State | Wells | Gas by month | Length | Depth |
|---|---|---|---|---|
| Pennsylvania | 12,887 | January 2015 to October 2026 | not in the bulk file | estimated from a contour map |
| West Virginia | 4,013 | 2008 to June 2026 | yes | yes |
| Ohio | 61 | no working download found | no | no |

**Forecast** (`src/forecast/marcellus.js`): distance-weighted average of the 20 nearest wells with a full first year, in logs, scaled up for each year of age: 3% on gas per foot, 8% on gas per well, for at most seven years. No forecast when fewer than five wells are within 15 miles.

**Look-back test** (`node tools/us/lookback.mjs`): stand at January 2019, 2021 and 2023 and forecast the next two years' wells.

| | Wells | Typical miss | Forecast total / actual total | Actual / forecast, 10% to 90% |
|---|---|---|---|---|
| Length known | 1,314 | 21% | 0.86 | 0.84 to 1.73 |
| Length not known | 3,241 | 33% | 0.84 | 0.56 to 2.12 |

The yearly scaling was chosen on these same years. Pennsylvania's file does not name the layer, so some Utica wells are mixed in.

## Porosity (`public/porosity.json`, `src/forecast/porosity.js`)

Bulk density = pores x fluid + kerogen x its density + minerals x theirs. Kerogen volume = organic carbon x 1.2 x bulk density / kerogen density.

- **Midland:** 42-173-33475 (density, neutron), 42-173-35138 (density, neutron, averages only) and 42-317-37349 (neutron only), traced from scans by `tools/logs/`.
- **Core:** 38 Cline samples from 42-173-37530 (Al Saif, Texas A&M, 2024, Table 3 and appendix): 8.2% porosity, 4.1% organic carbon. The two samples below the Cline are left out.
- **Marcellus:** 28 West Virginia wells with digital logs and the survey's own layer picks. Ten carry an interpreted porosity and organic carbon curve; a mineral density of 2.76 g/cc fits those best with kerogen at 1.3.
- **Main limit:** each 0.05 g/cc of mineral density moves porosity by 2 to 3 points, and no public measurement was found for these wells.
