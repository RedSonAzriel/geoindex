# Correlation: method, results, limits

**Status: experimental. Neither part has been shown to predict anything yet.** The code works and can find a match when one is planted. The data available today is too small and too coarse to support a prediction.

Files: `src/lib/correlate.js`, `src/data/wellLocations.js`, `src/components/Correlation.jsx`. `node tools/correlation/validate.mjs 999 --write` reproduces every number below and refreshes `src/data/correlationResults.js`. It takes about five minutes.

## 1. Matching logs between wells

Four wells: Ekales-2, Etom-1, Emekuya-1, Agete-1. The curves were traced from low-resolution figures in the field plan.

1. Average each curve into 1 m steps and put it on a common scale within its own well. Gaps stay gaps.
2. Try many depth shifts. At each one, allow up to 12 m of stretch or squeeze (dynamic time warping), with a cost for stretching.
3. Keep the best fit. At least 60% of the shorter log must overlap. The score is the average correlation of the shale curves, sonic and porosity.
4. Cut one log into blocks, shuffle them, and repeat the same search 999 times. This shows how good a fit chance alone gives.

Step 4 matters because a search this flexible always finds a decent fit.

| Pair | Apart | Score | Typical scrambled score | Scrambled logs that do as well |
|---|---|---|---|---|
| Etom-1, Emekuya-1 | 3 km | 0.61 | 0.57 | 3.0% |
| Ekales-2, Emekuya-1 | 26 km | 0.64 | 0.62 | 26% |
| Etom-1, Agete-1 | 7 km | 0.62 | 0.61 | 30% |
| Ekales-2, Etom-1 | 23 km | 0.61 | 0.61 | 49% |
| Emekuya-1, Agete-1 | 9 km | 0.55 | 0.56 | 69% |
| Ekales-2, Agete-1 | 16 km | 0.56 | 0.60 | 97% |

Blocks of 10, 20 and 40 m were tried. The table shows the least flattering of the three.

**Result: no pair passes.** Etom-1 and Emekuya-1, in the same field and closest together, is where a real match is most likely, and it gives a weak hint. After allowing for six tries its figure is 18%, against the usual 5% bar. It also depends on the settings: across seven versions it ranged from 0.3% to 11%, although the depth shift stayed at 23 to 27 m.

Sands that line up in the best fit are no safer. Ekales-2 and Emekuya-1 line up 10, which scrambling rarely gives (1.5%, or about 9% after six tries), but the fit under them does not pass.

**The method can find a match.** Given stretched, noisy copies of a well, it recognised 20 of 20 with noise equal to the curve's own spread, and 18 of 20 with double. That is easier than matching two real wells.

## 2. What nearby wells found

Input is a position, with an optional depth and basin. Each exploration well counts less with distance (61% at 10 km, 14% at 20 km). Each field gets one vote. The result starts from the basin average, which counts as two wells, and is given with an 80% range. The tool refuses if there is less than one well's worth of evidence, fewer than three fields within 20 km, no exploration well within 15 km (at the target depth, if one is given), or another basin selected.

Test: hide a whole field, predict its wells from the rest, and compare with the plain average of the rest. The score is the Brier score (0 is perfect, 0.25 is a coin toss).

| | Brier score | 90% range |
|---|---|---|
| Distance-weighted rating | 0.270 | 0.164 to 0.389 |
| Plain basin average | 0.237 | 0.157 to 0.319 |
| Difference (above zero is worse) | +0.033 | -0.006 to +0.078 |

**Result: it does not beat the average, and looks slightly worse.** Dealing the outcomes out at random does as well or better 71% of the time. A reach of 5 or 20 km does not change this (0.261 and 0.245). Two dry holes, Etiir-1 and Emong-1, sit about 2 and 4 km from successful wells, so closeness made the tool more confident and wrong.

## Traps, and what was done

- **Appraisal wells.** They are drilled where oil is already known: 26 of 27 found oil, against 10 of 14 exploration wells. Pooling them gives a Brier score of 0.119, which looks far better and means nothing, because the plain average then scores 0.113. They are shown on the page and never counted.
- **Wells in one field.** Etom-1 and Emekuya-1 share a field, so they share a vote and are hidden together.
- **Disputed result.** The plan calls Ekunyuk-1 a discovery in Appendix A and a dry hole in section 4.1.3. It is counted here as no find. Counting it as a find gives 0.224 against 0.196, the same conclusion.
- **Averages used twice.** The basin average includes the nearby wells, so the range shown is somewhat too narrow.

## Limits

- One basin. Nothing carries over to any other.
- "Find" means oil was reported. It says nothing about volume, flow rate or profit.
- Positions are at the surface. Deviated wells reach the reservoir elsewhere.
- A target depth only cuts back the evidence, in line with how many nearby wells got that deep, which widens the range. Simply dropping the shallower wells would remove every dry hole (none went below 2,025 m) and push the rate towards 100%. This step is untested, and does not know which layer held the oil.
- Log depths are along the hole. Ekales-2 is deviated, so its layers look thicker than they are. The plan text gives no formation tops for these four logged sections, so they may not cover the same rocks.
- The table was read by eye from a small image. X/Y in the same table confirm every position to within 60 m, and 33 of 41 to within about 5 m. Amosing-3 (59 m) and Emong-1 (46 m) disagree most.

## What would improve it, in order

1. **Original log files (LAS) and formation tops** for the Lokichar wells. Tops give a right answer to test the matching against.
2. **Positions and results for exploration wells in other basins.** `wellsKenya.js` has 90 wells but only these 41 have positions. Dry holes matter most: there are only four here.
3. **Geology at each well**: distance to the main fault, trap type, reservoir and source rock. These are likelier to separate finds from dry holes than distance alone.
4. **Why each dry hole failed.** No trap, no reservoir and no oil supply are different lessons.
5. **Well paths**, to place results where the reservoir was reached.

Until one of the first three arrives, tuning the formula would only fit noise.
