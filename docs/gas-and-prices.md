# Gas volume with depth, and value when prices move

No engineer or economist has reviewed either model. Both are screening tools.

## Gas volume with depth (`src/forecast/gas.js`)

The forecast divides gas in the rock by Bg, the space one surface unit of gas takes up in the reservoir. Bg used to be one number per basin type. It now follows depth, drawn at random in each trial from the basin's own depth range.

1. Pressure = 14.7 psi + gradient x depth. The default gradient is 0.465 psi per foot, normal salt-water pressure.
2. Temperature = 25 °C + warming x depth. The default is 30 °C per km.
3. The gas's critical point comes from its gravity (default 0.65) by Sutton (1985), with Wichert and Aziz (1972) for hydrogen sulphide and carbon dioxide.
4. The z-factor comes from Dranchuk and Abou-Kassem (1975), solved by bisection. Outside reduced pressure 0 to 30 or reduced temperature 1 to 3 the code returns nothing instead of a guess.
5. Bg = z x (14.7 / pressure) x (temperature / 60 °F), both temperatures absolute.

| Depth | Bg | Surface volume per reservoir volume |
|---|---|---|
| 500 m | 0.01845 | 54 |
| 1.5 km | 0.00652 | 153 |
| 3 km | 0.00430 | 233 |
| 5 km | 0.00362 | 276 |

The Forecasts page shows no volumes where a basin has no published recoverable figure for that fluid (45 of 86 basins, and one fluid in three more).

Limits: the default depth range is the whole basin, not a mapped gas reservoir. Overpressure is common in deltas and has to be set by hand. When a forecast is matched to a published middle figure, depth changes the spread and not the middle.

## Value when prices move (`src/forecast/prices.js`)

Each run follows one price path. The logarithm of price takes a random step each year and is pulled back towards the price the user set. Value is worked out along the path with the same contract terms as the flat-price sum, so royalties and profit shares respond to the price of each year. The page shows the value beaten by 90%, 50% and 10% of the runs, and the share that miss the chosen yearly return.

| | Typical yearly surprise | Years to close half the gap |
|---|---|---|
| Oil (Brent) | 23% | 7 |
| LNG (Japan import price) | 19% | 9 |

`tools/prices/fit.py` fits these from yearly inflation-adjusted prices, 1986 to 2025. Source: World Bank Commodity Price Data (the Pink Sheet), CC BY 4.0.

**The pull-back is poorly known.** For oil the fit allows anything from 3 years to no pull-back at all, and data since 2000 alone gives about 2. Slower pull-back means a wider range.

Limits: only price moves. Cost overruns, delays, output, currency and contract changes are left out, so the real range is wider. LNG sold on fixed-formula contracts would move less.
