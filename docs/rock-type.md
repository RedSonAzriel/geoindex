# Rock type from well logs

A Random Forest names the rock at each depth of a visitor's own log, in the browser (`src/lib/litho.js`, `src/components/RockType.jsx`). No geologist has reviewed it.

**Data:** FORCE 2020 competition, 118 wells offshore Norway, rock types picked by geologists. Bormann P., Aursand P., Dilib F., Dischington P., Manral S. (2020), https://doi.org/10.5281/zenodo.4351156, CC BY 4.0. The logs come from the Norwegian government under NLOD 2.0. Keep both credits on the page.

**Steps** (`tools/litho/train.py`)
1. Readings outside a possible range count as missing.
2. Twelve features: gamma ray, density, neutron, sonic, log of deep resistivity and photoelectric; 2 m averages of the first four; gamma ray against its own well's 5% to 95% range; and how much gamma ray moves within 2 m. Location, depth and formation names are left out, because they would only help in Norway.
3. Limestone, chalk and dolomite are one class, and so are salt and anhydrite. Basement is dropped: 103 readings are too few.
4. The forest has 40 trees of up to 1,200 leaves. Each reading is used twice, once with curves blanked at random, so it copes when a customer lacks some. The settings were picked by testing on held-out wells among the 98 training wells.
5. `public/litho.bin` (1.2 MB) is fetched only when a visitor asks for rock types.

**Score, on 20 wells never used for training or settings:** 75% of 259,183 readings right, against 60% for calling everything shale. The average F1 over the eight classes is 0.55. Single wells run from 55% to 92%. Where half the votes agree it is right 85% of the time. The page draws the rest as "not sure".

**Weak spots:** it finds 33% of shaly sandstone and 13% of marl. It has never seen basement or lava. It has not been tested outside Norway. To make it useful in Africa, add African wells with rock types picked from core or cuttings and train again.
