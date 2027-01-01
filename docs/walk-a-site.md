# Walk a site

`/site` gives every basin and announced project a practice facility: 98 in all. One three-phase separator runs live and is shown five ways: a 3D site to walk, its drawing, a control valve to take apart, a control room, and a replay of recorded plant data. All the drawings and code are our own.

**It is for learning. No engineer has reviewed it. It is not any real plant, and not a basis for design, operation or repair.**

| File | What it does |
|---|---|
| `src/sim/site.js` | Chooses the kind of site, the flows and the separator size for a basin or project |
| `src/sim/vessel.js` | The process model: levels, pressure, valves, faults, alarms, shutdown |
| `src/sim/records.js` | Reads a CSV of plant data and looks for a valve that ignored its signal |
| `src/components/site/` | The 3D site, drawing, valve bench, control room and replay |

## What comes from records and what is a stand-in

Each site lists both on its page. Announced output, LNG size, gas with the oil, and water depth come from GeoIndex's records where they exist. Otherwise:

- Oil: 20,000 barrels a day on land, 40,000 on a fixed platform, 90,000 on a floating one. Gas basins: 300 million cubic feet a day.
- Gas with oil: 700 cubic feet a barrel. Water: half a barrel for each barrel of oil.
- Water depth: 60 m on the shelf, 1,500 m in deep water. Which basins are on land, on the shelf or deep is our own sorting, in `site.js`.
- The separator is sized by `src/lib/separator.js`. Flow is split between equal separators, with at most 30,000 barrels of liquid or 250 million cubic feet of gas each.

The layout around the separator is typical and the same for every site of its kind.

## The process model

- **Levels:** volume in, minus volume out, in a lying cylinder. Normal total level is half full, with water to a quarter of the height.
- **Pressure:** Boyle's law for the gas space, at constant temperature.
- **Valves:** liquid flow follows opening times the square root of the pressure drop. Gas flow follows opening times pressure. Each valve passes the normal flow when half open.
- **Controllers:** proportional and integral. Alarms at 30% and 70% level and 10% either side of normal pressure.
- **Shutdown:** at 12% or 88% level, or 20% over normal pressure. All inlets and outlets close. The relief valve opens at 30% over.
- **Faults:** stuck, sticks then jumps, lost its air, worn through. Each belongs to one part of the valve.

Left out: temperature, foam, emulsions, sand build-up, detailed valve curves, and the separate shutdown steps a real plant has.

## Plant data

A CSV with one time column and one column per tag. It is read in the browser with no upload and no copy kept. A drawing added as a picture is also kept in the browser only. Positions of its pins are remembered in that browser.

A valve is reported as ignoring its signal when its position stays within 1% while the signal moves by 10% or more. That needs both a signal and a position column.

## Comfort

The sea, the rocking and the lightning stop for anyone whose device asks for less motion. Lightning is one soft flash at least nine seconds apart.

## The rest of the plant

`src/sim/plant.js` joins a gas compressor, an oil tank with its export pump, water treatment and a flare to the separator. Each tells the separator the most it can take.

- Gas beyond what the compressor can move goes to the flare. Liquid carried over with the gas fills a drum, and a full drum stops the compressor.
- Oil goes to a tank that holds 90 minutes of normal flow. Above 92% the oil valve is held shut, so the separator floods next.
- Oil in the water rises when the water level is low, the filters are blocked, or oil leaves with the water. The alarm is at 30 parts per million.
- All sizes and rates are typical guesses, for learning. No engineer has reviewed them.

## Lessons

`src/sim/lessons.js` has six lessons with hidden faults. `/site/<id>?lesson=<lesson>` opens one. The score counts putting the plant right (30), finding the cause quickly (20), working safely (20), avoiding a shutdown (15), cleanliness (10) and fixing the right part first time (5). It is worked out in the trainee's browser and can be edited, so it is for coaching and not certification. Nothing is stored.
