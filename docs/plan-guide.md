# Plan guide

How drilling, completion and production plans are put together, and what GeoIndex can and cannot fill in. The data is in `src/data/planGuide.js`, the page is `src/components/PlanGuide.jsx`, and the checks are in `tests/planGuide.test.mjs`.

**This is an outline of decisions, inputs and dependencies. It is not a plan and gives no recommended engineering values. A real plan needs qualified well, reservoir and facilities engineers and the regulator's approval.**

## The three plans

| Plan | Question | Sections, in order |
|---|---|---|
| Drilling (14) | How is the hole made safely, to the right place and size? | Purpose, rock and pressure forecast, location, well path, fluids, casing, cement, wellhead, well control and barriers, logging and testing, rig, risk and emergency, time and cost, handover or abandonment |
| Completion (12) | How does the hole become a well that flows or injects? | Duty, fluid behaviour, reservoir connection, lift, tubing, metals, zone control, injectors, stimulation, barriers, installation, repairs |
| Production (14) | How is the field produced, exported and closed? | Reservoir and fluid, recovery method, wells, forecast, export, gathering, plant, water, gas and power, operations and safety, monitoring, phasing, decommissioning, economics |

Each section records the decision, the inputs and who supplies them, the output, what it depends on, what it can reopen, how conditions change it, its sources and what the South Lokichar plan did.

An exploration well shows the drilling outline only. An appraisal well shows drilling plus a shorter set of completion and production sections.

## Build order across the plans

The three plans are not written one after another. On a development, the first pass runs like this:

1. **Production** describes the reservoir, picks the recovery method and sets the number of wells and the forecast.
2. **Completion** turns the forecast into a well duty, then picks the reservoir connection and the lift method.
3. **Drilling** uses the lift method to shape the well path.
4. **Completion** sizes the tubing. **Drilling** sizes the casing around it, then settles cement, wellhead, barriers, rig, time and cost.
5. **Completion** finishes its barriers, installation and repair plan.
6. **Production** settles export, plant, water, power, phasing, closure and economics.

Then it loops. `dependsOn` holds the first pass and has no cycles. `revisits` holds the loops. `buildOrder()` returns the full order.

The links that matter most:

- Tubing size and sand control set the casing size. Lokichar works this way (section 7.1.3).
- The lift method limits the well path. Lokichar dropped S-shaped wells because they limited the pump choice (section 7.1.2).
- The recovery method sets the number of injectors.
- Lift sets the power demand, which decides how much gas is left to sell or reinject.
- The export route can cap the rate of the whole field.
- Drilling barriers must be complete before completion barriers can be designed.

## Conditions that change a plan

Onshore, shallow water or deepwater. Exploration, appraisal or development. Oil, gas, or heavy or waxy oil. Conventional or tight. Normal or high pressure and temperature. Pipeline available or remote. Anything not chosen shows as "Not known yet". The page never assumes normal pressure.

## What GeoIndex already has

There are 142 inputs. GeoIndex has a field for 35 of them (25%), drawn from 18 fields. Some inputs appear in more than one section. Another 65 (46%) come from the user and 42 (30%) from a qualified engineer.

For any one basin, between 21 and 30 of the 35 have a value. South Lokichar has 28. Everything held is at basin level: approximate depth range, formations, play types, volume ranges and straight-line distance to roads, ports, pipelines and power. It helps to frame a plan. It cannot design a well.

## Gaps

- No pore pressure, fracture pressure or temperature data.
- No drilling reports, so no record of losses, kicks or stuck pipe.
- No fluid analysis or flow test data.
- No flag for onshore, shallow or deepwater. Water depth is held only for some Rovuma and Tanzania wells.
- Well results only for Kenya, the Rovuma Basin and Tanzania Block 2.
- Traced logs for four Lokichar wells only, and these are approximate.
- Approvals cover Kenya, Nigeria, Uganda and Angola only.

## What was not verified

- The condition notes are general practice written for this guide. No source was cited for them and no engineer has reviewed them.
- ISO 16530-1, NORSOK D-010 and the API documents were not read. Only public summaries, slides or titles were seen.
- Laws were read through a summarising tool, some only in part. Check section numbers against the originals.
- Kenya's 2026 upstream regulations are a draft. Angola's law was read in its 2004 form, before later changes. Angola regulation 1/09 could not be opened.
- The published Lokichar plan contradicts itself on injection well steel and on wax control. Both are listed on the page.
- No well control plan or barrier drawing was found in the published Lokichar text, so there is no worked example for those sections.

## What a safe automatic draft would need

1. A review of this taxonomy by a practising well engineer, a completion engineer and a reservoir engineer.
2. An intake form for the user inputs, with a source and date on every value.
3. A draft that prints "missing" for every gap and never estimates one.
4. Casing, cement, fluid and rate sections that show questions only until an engineer enters and signs the values.
5. The five "never" sections locked: well control and barriers, risk and emergency, handover or abandonment, completion barriers, and operations and process safety.
6. A named engineer's sign-off before export, and the outline notice on every page.
7. A legal check of approvals for each country, with a review date.
