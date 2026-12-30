# Separator sizing and gauge checks

No engineer has reviewed either tool.

**Separator** (`src/lib/separator.js`): vessel wide enough for oil drops to fall through the gas (speed and drag solved together), and long enough to hold the liquids for the time given. With water, drops must also cross the oil and water layers. The z-factor comes from `src/forecast/gas.js`. It matches the common textbook example: 10 million ft³ and 2,000 barrels a day at 1,000 psia needs at least 22 inches for gas and comes out at 36 inches by about 10 feet. Methods: Arnold and Stewart, *Surface Production Operations*, and SPE PetroWiki. GasOilSeparatorSizingCalculator (MIT) gave the idea. No code was taken: its vertical gas formula was wrong, and we prepared a fix for its author.

**Gauges** (`src/lib/gauges.js`): flags readings that are zero, missing or frozen while the well runs, below zero, or one-off jumps. Tried on Equinor's Volve data (seven wells, 2007 to 2016). It found the downhole gauge in well F-12 reading zero from October 2010 to the end. It finds faults, and does not predict them.

Volve data: Equinor and the former Volve partners, ExxonMobil Exploration & Production Norway AS and Bayerngas Norge AS. Terms: https://www.equinor.com/energy/volve-data-sharing. The data is not part of this repository.
