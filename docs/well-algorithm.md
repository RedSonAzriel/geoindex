# Well algorithm: maths, test results, limits

Status: experimental, at `/lab`. Code: `src/forecast/wellplan.js`. Fitted model: `public/midland.json`. Pipeline: `tools/midland/`. Not reviewed by an engineer.

## The maths

**1. Porosity from burial.** `phi = phi0 x exp(-c x z)`, z in km. Sand 0.49 and 0.27, mud 0.63 and 0.57 (`references/geology-sources.json`). Rocks are mixed by sand share. Fallback only: at 8,800 ft it gives about 18%, while measured Wolfcamp B is 4.7%.

**2. Water resistivity from salt.** `Rw75 = 0.0123 + 3647.5 / ppm^0.955`, then `Rw = Rw75 x 81.77 / (T + 6.77)` with T in deg F. Standard equations from general knowledge; the original papers were not opened. At 143,780 ppm (median Spraberry sample) and 140 F it gives 0.031 against 0.0323 used in a 1987 state survey study.

**3. Water saturation from a log.** Archie: `Sw = (a x Rw / (phi^m x Rt))^(1/n)`, with a = 1, m = 2, n = 2 assumed. Too wet in shaly rock.

**4. Volume in place.** `Oil = 7758 x acres x net ft x phi x (1 - Sw) / Bo` barrels. `Gas = 43560 x acres x net ft x phi x (1 - Sw) / Bg` cubic feet. Check: a DOE/NETL Wolfcamp B case gives 7.64 million barrels against 7.63 in the report. That report is marked preliminary.

**5. First-year oil per foot, on a mesh.** `ln(oil / ft) = b0 + b . x + rock(x, y, depth) + error`

- x: log length, log sand per ft, log water per ft, depth, depth squared, log(1 + older wells within 1 mile), log(1 + wells fracked within six months).
- rock: kriging of what those terms leave unexplained at the 60 nearest wells. Covariance `sill x exp(-d / 6 miles)`, with 100 ft of depth counted as 1 mile. The settings were chosen on training wells only.
- Range: `exp(+-1.28 x sd)`. The 80% range held 83% of unseen wells.
- No forecast with fewer than 8 known wells within 3 miles and 1,000 ft of depth.

**6. Self-correction.** Multiply by actual / predicted oil for the latest wells to report.

**7. Later years.** Oil by month 24, 36 and 60 is 1.386, 1.626 and 1.922 times the first 12 months. Arps `q = qi / (1 + b Di t)^(1/b)` with b = 0.845 fits the average of 944 wells to within 0.3% over seven years.

**8. Wells needed.** `n = V (1 - r) / ((target / z)^2 - r V)`, where `V = exp(s^2) - 1`, s = 0.347 is the measured single-well error and r is the share of error that all wells have in common. If r is too large, no number of wells is enough.

**9. Site needs.** Sand and water per foot from 6,459 wells since 2023, times length. Production tree: `(gradient - 0.1) x depth`, then the next API 6A class. Crew: a typical 16 per shift from US safety agencies, 30 for both shifts from trade press.

## The data

| Source | Used for |
|---|---|
| Railroad Commission of Texas, Production Data Query dump | Monthly oil and gas, 2016 to 2026 in full |
| Railroad Commission wellbore file and county well maps | Lease to well link, well length and position |
| FracFocus | Sand, water, depth, dates |
| USGS Produced Waters Database v2.3 | 1,751 brine samples in eight counties |

Counties: Andrews, Ector, Glasscock, Howard, Martin, Midland, Reagan, Upton. Texas reports oil by lease, so only leases with one well were used: 4,856 horizontals, 4,113 with a full year and complete inputs. Length is surface to bottom hole on the map, so it includes the step-out before the well turns flat.

## Test results

Every figure is for wells the model had not seen.

| Test | Result |
|---|---|
| New land, same years (whole 6-mile blocks hidden) | R2 0.41 against 0.15 for average oil per foot. Typical single-well miss 19% against 23% |
| Trained to 2021, predicting 2022 on, no correction | 15 to 18% too high |
| Same idea every six months, corrected by the latest 100 to 200 wells | 3 to 4% too high over 3,345 wells. About half of the half-years within 5%, worst 18 to 19% |
| Month 24 from the first 12 | All six yearly groups within 2% |
| Month 36 from the first 12 | All four yearly groups within 4% |
| Month 60 | Not tested forward: too few old wells |

Chance that a group's first-year oil lands within 5%:

| Wells | New land, same years | Future wells |
|---|---|---|
| 1 | 14% | 14% |
| 25 | 59% | 38% |
| 50 | 77% | 44% |
| 100 | 91% | 47% |
| 200 | 98% | 52% |

Several correction sizes were tried on the same look-back. The best one was partly luck, so read 100 to 200 as a range.

What mattered (rise in error when removed): the rock map by far, then water per foot, sand per foot, length and older neighbours. Adding brine salinity did not help.

## The 5% goal

- **Volume in place: not claimed.** It is never measured, so nothing can be scored. One porosity point on 4.7% is a 21% error by itself.
- **Later years from one year of history: met** for yearly groups of 300 or more wells, in every look-back.
- **First-year oil on new land in the same years: met** 9 times in 10 with 100 wells.
- **Future wells before any history: not met reliably.** Newer wells yield less per foot and all share that error.

## Limits

- Midland Basin horizontals only. The equations carry to Africa. The fitted numbers do not.
- One-well leases may differ from the rest.
- No free digital logs were found for these counties: the state archive sells images. Porosity and saturation are therefore not yet inputs to the mesh.
- Landing zone is stood in for by depth.
- Texas does not report water production by lease, so water breakthrough from salty neighbours cannot be tested here.

## What would improve it, in order

1. Digital logs with formation tops for 50 to 100 wells spread across the mesh.
2. Landing zone for each well.
3. True lateral length and stage spacing from completion reports.
4. Oil price and operator, to model why newer wells yield less.
