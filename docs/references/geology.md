# GeoIndex literature pack

Values were read through a page-extraction tool, not checked by eye against tables. Check any number against its page before it becomes a default. `opened: false` means a search link only; no value comes from those.

## Ten most useful sources

1. `eia-midland-2020`: depth, gross thickness, log ranges for Wolfcamp A to D.
2. `beg-tyler-1987`: the only net pay, core porosity, water saturation, Rw and Archie inputs found. Spraberry only.
3. `usgs-fs20173029`: Spraberry recovery per well and drainage area.
4. `usgs-ofr20171013`: Wolfcamp recoverable range.
5. `usgs-pwgd-v3`: public domain brine data with depth, formation and location.
6. `maity-ciezobka-2021`: field-test spacing, height and permeability (CC BY 4.0).
7. `pankaj-2018`: pressure gradient, proppant and spacing limits. Vendor model.
8. `tgs-snow-2025`: oil in place inside a drained box, close to the mesh idea.
9. `kgs-las`: bulk LAS files for testing the log code.
10. `rrc-gardendale-2023`: disposal rules near Midland.

## Conflicts

- **Porosity.** EIA gives 2 to 12%, average 6%, for the Wolfcamp, but 2.5 to 22% neutron porosity by bench. Neutron logs count water in clay, so the second set is probably too high for the equation.
- **Water saturation.** Spraberry core gives 28 to 81%; logs in the same report give 50 to 70%.
- **Oil in place.** BEG raised the southern basin from 1,450 to 2,800 billion barrels. The 1987 figure of 10.6 billion covers Spraberry Trend sandstone only. USGS 20 billion (Wolfcamp) and 4.2 billion (Spraberry) are undiscovered recoverable oil, not oil in place.
- **Spacing.** A model shows no interference at 660 ft. Field slides report communication between wells at 660 ft.
- **Drained height.** TGS assumes 200 ft; the field test used 50 to 70 ft.
- **Thickness.** Wolfcamp totals run 200 to 2,600 ft by source.
- **Sand compaction.** At 3 km the two curves give about 22% and 35% porosity (our arithmetic).
- **Dip direction.** EIA bench text, as extracted, has Wolfcamp A deepest in the west and B to D deepest in the east or northeast. Check the maps.

## Gaps

- Wolfcamp and Dean: no net thickness, water saturation or formation volume factor. No gas-oil ratio, temperature gradient or oil in place per section for any unit.
- Limestone and chalk compaction constants, and fitted depth ranges. None of the classic compaction papers was reached.
- Measured Archie values for tight siltstone, organic shale or carbonate. Both sets found are the assumed 1, 2, 2. Indonesia and dual water were not covered.
- The Arps and Bateman and Konen equations.
- Salinity by formation or county. Compute this from the USGS file.
- Disposal effects on neighbouring wells' pressure or water cut.
- Decline b-factors, recovery per lateral foot, fluid volume and landing-zone effects.
- Core data downloads, NLOG and Force 2020 were not checked. Texas LAS links (`lead-edx-las`, `lead-bracs`, `lead-beg-logs`) were not opened, so cost and terms are unknown.

## The 5% target

These sources do not support oil in place within 5%. Porosity of 6% plus or minus one point is a 17% error alone. Water saturation of 50 to 70% changes the oil term from 0.5 to 0.3. Report a range until local logs, core and fluid samples narrow it, and test against held-out wells.

## Africa

Carry over the equations, not Midland values. The Muglad abstract (Sudan) finds porosity generally falls with depth but also depends on facies, ductile minerals, fluids and unconformities, and gives a 15% economic floor. The Niger Delta paper gives curve shapes without constants. No rift, margin or intracratonic constants were found. Fit each basin from its own wells.

## Do not use

- EIA's Wolfcamp permeability of 10 millidarcies. The field test gives about 0.7 microdarcy for stimulated rock.
- Gross thickness as net pay, or neutron porosity as effective porosity.
- USGS recoverable volumes as oil in place.
- Subsea depths as drilling depths.
- 1987 recovery factors (6 to 7%) as horizontal-well results.
- 2023 disposal limits as current law.

## Licence

USGS brine data is public domain. Two papers are CC BY. Kansas lists no licence terms on the page read. Otherwise reuse facts with credit, not figures or text.
