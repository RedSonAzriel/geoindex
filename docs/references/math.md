# Math basis for the GeoIndex well algorithm

32 sources in `papers.json`: some opened, some abstract or title only. Check `access` and each equation's `seen` flag first. An unseen equation from general knowledge sits in its own field. Pages were read through a text extractor, so check equations and tables against the original before coding.

## Reading and build order

1. **Lee and Mallick 2022**: joins decline, completion and map in one Bayesian model. Equations seen, free copy.
2. **Patzek, Male, Marder 2013**: ties decline to volume in place, which caps EUR.
3. **Alfajri 2015**: MCMC recipe, decline equations and a coverage test.
4. **Montgomery 2020 (MIT)**: regression-kriging and early-life forecasts. Only the abstract was read.
5. **Montgomery and O'Sullivan 2017**: why completion effects need a spatial term.
6. **Zhou and others, SPE-206174**: Permian model with proppant and fluid interaction plus geology from logs.
7. **Gouveia 2015 with the SPEE Monograph 3 slides**: sample size and aggregation.
8. **Ploton and others 2020**: why random splits flatter results.
9. **Male 2018 (URTeC 2902818)**: look-back design on 34,000 gas wells. Abstract only.
10. **Freeborn 2017**: forecast each well first, keep dead wells in the average.

## Recommended model by step

1. **Volume in place.** Monte Carlo on the standard volumetric equation, with porosity from logs plus a compaction trend, Archie-type saturation using local brine resistivity, and correlated errors between cells. This is standard practice from general knowledge; no opened source gives a Midland oil-in-place equation. EIA 2020 gives porosity and thickness ranges by bench.
2. **Mesh.** Completion terms plus a Gaussian process on the residual, as in Lee and Mallick, with a separate layer per landing zone. For many thousands of wells, use a sparse version. Do not map raw EUR: it mixes rock with completion.
3. **Forecast.** Hierarchical decline with smooth proppant, fluid, length and spacing terms, a child-well factor, a late exponential decline, and a cap from step 1. Fit several curves and weight them by look-back. Sources disagree: Duong was best calibrated in Alfajri and worst in Lee and Mallick.
4. **Site needs.** Sand and water are intensity times lateral length, with ranges from recent nearby wells. No math source was found for crew or wellhead class. Use rules based on pressure rating and operating plans.
5. **Validation.** Hold out whole blocks of land and later years together. Report blocked, buffered and random scores beside a null model. Keep pads and parent-child pairs in one fold.

## What is achievable against 5 percent

- **Single well: not supported.** One Eagle Ford well had a 95 percent EUR interval of about 58,000 to 226,000 bbl. One Midland well in Moridis had P90 to P10 of 32 to 158 thousand bbl.
- **Group of wells: possible, unproven here.** Freeborn's Hugoton case was about 2 percent low with history plus forecast, but 13 to 28 percent off with history alone. Lee's 2020 infill case ranged from 3 to 14 percent low, on one well. No opened source shows a blocked, out-of-sample 5 percent result for Midland groups.
- **Volume in place: not supported as an accuracy claim.** True volume is never measured, so there is nothing to score against. For scale, the USGS Wolfcamp recoverable estimate is 20 billion bbl with an F95 to F5 range of 11.4 to 31.5. That is recoverable oil, not oil in place.

Known later production can be scored. EUR cannot until wells are old. State the 5 percent goal as error in group cumulative oil at 12, 24 and 36 months.

## How many wells

**Published**
- SPEE Monograph 3 slides, analog wells by P10/P90 ratio: below 4, about 50; 4 to 10, about 50 to 200; 10 to 30, about 200 to 700. The table extracted badly and no confidence level was given.
- Gouveia: at a ratio of 4, the aggregate P90 reaches 90 percent of the mean at about 50 locations.

**Our calculation, not published.** Lognormal, independent wells, unbiased mean, chance that the group average lands within 5 percent:

| P10/P90 | 80% chance | 90% chance | 95% chance |
|---|---|---|---|
| 3 | 133 | 219 | 310 |
| 4 | 224 | 368 | 523 |
| 5 | 318 | 524 | 743 |
| 10 | 816 | 1,344 | 1,908 |

The same formula gives 56 wells for 10 percent at a ratio of 4, close to Gouveia's 50. Use the ratio of actual to predicted oil, not raw EUR, once the model explains part of the spread.

**More wells do not fix shared error.** If errors have an average correlation of 0.01 at a ratio of 4, the 80 percent band never gets below about 7.5 percent. At 0.005 it stops near 5.3. Measure this from blocked residuals before promising 5 percent. Bias also does not average out.

## Gaps

- Named in the request but not found or confirmed: Gong SPE 147588, Cheng bootstrap, Clark SPE 144790, SPEE Monograph 4 text, PRMS aggregation text.
- No opened source for co-kriging, sequential Gaussian simulation, INLA/SPDE, proppant diminishing returns or shale material balance limits.
- The laboratory comparison paper on shale porosity and saturation failed to load. It is the first follow-up for step 1.
- Arps, Fetkovich, Duong, Valko and Ilk were confirmed as references only. OnePetro is paywalled.
- The 40-call limit was used in full.
