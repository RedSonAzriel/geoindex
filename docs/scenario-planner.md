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

Left out: spacing effects (on the full list of 26,233 wells, about 3% less first-year oil closer than 330 ft, none further apart) and the short dip in older wells while a neighbour is fractured.

## South Lokichar

From the field development plan, revision 6.2: wells by field and year (Table 11-4), recoverable oil (Table 6-2), output for 2026 to 2040 (Table 12-4 revenue divided by $56.50), plant limits (Tables 8-1 and 8-2), 14 days per well.

Not in the plan, tuned to follow its yearly output: `b = 0.5`, `D = 0.03` a month, four months from drilling to oil, and first locations 60% better than average falling to 60% worse for the last. Many other combinations fit nearly as well.

Unchanged, the planner is within 13% of the plan in every year from 2027, 1% low to 2040, and 4% high to the end of 2051 (340 against 325.9 million barrels). Because the settings were tuned to these numbers, this shows the planner can repeat the plan. It is not a test of the plan. Most plateau years match simply because the plant limit sets them.

Notes on the source: the plan expects first oil in December 2026. Some of its tables disagree slightly (oil in place is 1,952 million barrels in the summary and 1,682 in Table 6-2); this work uses Table 6-2.

## Money

Code: `src/forecast/economics.js`; inputs in `src/data/lokicharPlan.js` under `money` and `terms`. Real US dollars, no inflation, tax on goods, loans or price swings. Value today counts each year's cash at mid-year.

**Lokichar spending** is fitted to Table 12-2: $4.72 million a well plus $71,000 a year for every older well, which follows the drilling column within about 6% each year from 2031. Pads and pipes add $0.44 million a phase 2 well. The main plant is $197 million at 50,000 barrels a day and scales with size to the power 0.6 (a rule of thumb, not from the plan). Decommissioning is 6% of capex, saved over the last 14 years; Table 12-4 leaves it out.

**Sharing.** Income after transport first repays costs, up to a ceiling. The rest is profit oil, shared by daily tier. Tiers apply to profit barrels, not all barrels: that is what reproduces the plan's figures. Costs that do not fit wait for later years.

**A finding about the plan.** It says its analysis uses the requested terms, but the government column of Table 12-4 matches the old terms (55% ceiling) within 0.5% in every year from 2027 to 2034. Table 12-5 is close to the new terms ($923 million at $60; the planner gives $976 million on 4% more oil). Do not mix the two tables.

**Past spending.** Not published, and no audited figure exists (Auditor-General, 11 February 2026). Government income in Table 12-5 stays near 7.5% of net income to 2050, which only happens if costs always fill the ceiling. That takes at least about $2.2 billion of past costs. We use $2.5 billion and let the user change it. Kenya's Treasury told Parliament to expect $1.05 billion at $60 and $2.9 billion at $70; the planner gives $2.7 billion at $70. The Treasury's method was not published, so this is only a rough match.

**Windfall.** `contractor's profit barrels x 26% x (price - trigger)`, the formula in other published Kenyan contracts; the signed Lokichar text was not checked. Trigger: $50 x 336.0 / 210.2 = $80, using US consumer prices for November 2026 and November 2007.

**Midland starting values.** Diamondback Energy, third quarter 2026: about $550 a foot to drill, complete and equip; running costs of $5.97 and $1.32 per barrel of oil equivalent, or $14.4 per barrel of oil; production taxes 6% of income; gas and liquids worth $13 per barrel of oil. The 25% royalty is an example. Only new wells count, and nothing after 2036.

## Africa's projects

Code: `src/data/projects.js` (announced figures with a source each), `src/forecast/projects.js` (maths), `src/components/AfricaProjects.jsx`. Eleven projects outside Kenya, checked 28 December 2026.

- **Published:** output, barrels, cost, start date and the Uganda pipeline tariff. Where nothing was found the value is null, the page says "not published", and nothing is worked out from it.
- **Our assumptions, adjustable:** oil $60 and LNG $9 per MMBtu, running costs of $12 a barrel and $2.5 per MMBtu, 10% discount rate, 12% yearly fall after the peak.
- **Our assumptions, fixed:** four years of building with equal spending, 40% then 80% of full output in the first two years, 25 years of LNG at full output, 52 MMBtu a tonne.
- **Before tax:** the comparison table is before royalties, profit shares and taxes. "Who gets the money" adds them for the six projects with a published cost and usable terms.
- **UTM floating LNG** buys its gas at an unpublished price, so only its output is shown.
- **Not used:** Bonga South West cost (reports run from $8 billion to $20 billion).

## Who gets the money

Code: `src/data/terms.js` (terms and sources), `src/forecast/terms.js` (maths), `src/components/GovernmentShare.jsx`.

Each year: royalty comes off first; costs are repaid up to the contract's limit and the rest wait; what is left is profit oil or gas, shared by the contract's rule; companies then pay income tax.

| Project | Terms | Profit shared by | How close |
|---|---|---|---|
| Lake Albert | Area 1 contract, 2012 | daily output | signed, but all output is run through one contract |
| Kaminho | Block 20/11 contract, 2012 | companies' return so far | eased in 2020 and 2023; a second line shows Golfinho's 2020 terms on the whole project |
| Bonga North | terms for the 2025 licensing round | output so far | stand-in; the real contract is secret |
| Mozambique LNG | Area 1 contract, 2006 | income so far over spending so far | signed |
| Coral North, Rovuma LNG | Area 4 contract, 2006 | income so far over spending so far | signed |

**Check.** The Centre for Democracy and Development (August 2026) publishes totals for Coral South at $12: revenue $39.97 billion, royalty $0.80 billion, profit gas $1.88 billion, tax $1.35 billion. Our method on its inputs, with 2022 to 2025 output estimated and running costs rising 3% a year, gives $0.77, $1.84 and $1.48 billion, and the first step up in the state's share in the same year, 2034. The 3% is our reading of why the study's tax falls away; it does not state it. With flat running costs our total is 48% higher than the study's, so late tax depends heavily on costs.

Uganda and Angola tax the companies' share of profit oil. Uganda adds 15% of what is left after that tax in years when the world price, before the pipeline tariff, is $75 or more. Mozambique and Nigeria tax income less costs, with building costs deducted over four years and one year. Losses carry forward without a time limit (Mozambique allows six or seven years), which favours the companies. Nigeria's 4% development levy and other small levies are left out.

# Basin stages

`src/data/status.js` holds the five stages. "Production" means oil or gas is being produced and used or sold now. Each producing basin needs a dated source in `src/data/production.js`, and a test enforces it. Many figures are for a country, field or company, not the whole basin, and say so. Bongor's figure is from 2023, the newest found. The database rule in `db/schema.sql` must list the same stages.
