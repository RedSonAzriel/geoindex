# Plant in 3D: rules and limits

`src/forecast/plant.js` sizes a typical oil plant from four inputs and places it. `src/components/Plant3D.jsx` draws it with three.js. All our own code. The idea of drawing a unit from sized equipment and routed pipe came from `felipearocha/synthetic-integrity-digital-twin-piml` (MIT), whose data is invented; none of its code or data is used.

| Item | Rule |
|---|---|
| Separators | `src/lib/separator.js`, horizontal, three-phase, 10 minutes for oil and for water. One for every 30,000 barrels of liquid a day |
| Oil tanks | flow x days / 85% usable, at 14.6 m (48 ft) high, at least two |
| Water tank | half a day |
| Pumps | flow x pressure rise / 70% efficiency |
| Compressor | horsepower = 22 x ratio per stage x stages x million cubic feet a day x F (1.0, 1.08, 1.1 for one, two, three stages), ratio per stage at most 4. A quick first estimate used across the industry |
| Heater treaters, manifold, generators, flare, control room | drawn at a typical size, and marked so on the page |

Not covered: safety distances, pipe sizes, spare equipment, heat and smoke from the flare, ground, cost. An engineer has not reviewed it.
