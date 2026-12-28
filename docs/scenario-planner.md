# Development scenario planner

Where: `/lab`, tab "Development plans". Code: `src/forecast/devplan.js` (maths), `src/forecast/scenarios.js` (the two examples), `src/components/DevPlanner.jsx`. Experimental, not reviewed by an engineer.

## Method

1. **One well.** Total oil after t months is `N(t) = k (1 - (1 + b D t)^(1 - 1/b))`, with `k` set so that `N(life)` equals the well's volume. `b = 0` is exponential.
2. **Many wells.** Wells are spread evenly through each year. Each month's group starts, ages and declines on its own, and the groups are added up.
3. **Plant limit.** When the total would pass the limit, every well is slowed by the same factor. Oil held back is produced later, not lost.
4. **Wells already producing.** Each starts from its own average rate over the last three months and follows the same decline.
5. **Room.** `area / (spacing x length)`, less the length already drilled within 400 ft of that depth.
6. **Rigs.** `wells per year x days per well / 365`.

## Midland

New wells use the fitted forecast in `wellplan.js`, averaged over seven points in the circle. Decline is `b = 0.845`, `D = 0.206` a month, from 944 wells. Output history covers wells alone on their lease, about a quarter of the horizontals. Data after June 2026 was still being reported, so it is left out.

**Look-back test** (`tools/midland/run5.py`): stand at January of 2019 to 2024, use only what was reported by then, forecast the circle. The test is given the later well count per year and those wells' average design. It covers new wells within 400 ft of one depth. Circles overlap, so they are not independent.

| 5-mile circles | Areas | Middle miss, signed | Typical size of miss | 8 of 10 areas | Within 20% |
|---|---|---|---|---|---|
| 12 months | 291 | +4.7% | 10.6% | -15.6% to +34.2% | 74% |
| 24 months | 291 | +4.6% | 9.2% | -10.4% to +26.7% | 79% |
| 36 months | 251 | +6.3% | 8.9% | -8.3% to +27.2% | 77% |

A positive miss means the forecast was too high. In 3-mile circles the 36-month typical miss is 12.4%. Existing wells alone, summed over the basin, came out 2% to 7% high for up to five years.

An earlier version of the test put every new well at the centre of the circle and mixed depths; it did worse (typical 36-month miss 11.9%). Both changes match how the page works, but they were made after seeing that first result.

Left out: spacing effects (no clear loss found down to about 330 ft) and the short dip in older wells while a neighbour is fractured.

## South Lokichar

From the field development plan, revision 6.2: wells by field and year (Table 11-4), recoverable oil (Table 6-2), output for 2026 to 2040 (Table 12-4 revenue divided by $56.50), plant limits (Tables 8-1 and 8-2), 14 days per well.

Not in the plan, tuned to follow its yearly output: `b = 0.5`, `D = 0.03` a month, four months from drilling to oil, and first locations 60% better than average falling to 60% worse for the last. Many other combinations fit nearly as well.

Unchanged, the planner is within 13% of the plan in every year from 2027, 1% low to 2040, and 4% high to the end of 2051 (340 against 325.9 million barrels). Because the settings were tuned to these numbers, this shows the planner can repeat the plan. It is not a test of the plan. Most plateau years match simply because the plant limit sets them.

Notes on the source: the plan expects first oil in December 2026. Some of its tables disagree slightly (oil in place is 1,952 million barrels in the summary and 1,682 in Table 6-2); this work uses Table 6-2.
