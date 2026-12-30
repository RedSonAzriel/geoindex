# Tools on the Private Data page

Everything here runs in the visitor's browser. No file is uploaded. No engineer has reviewed these tools.

## Decline forecast (`src/lib/decline.js`)

1. The file needs one row a month for one well. The visitor says whether each figure is a month's total or a daily average. Two rows for one month stop the tool, because they may be two wells.
2. Rows go onto a full calendar. A missing or shut-in month is left out of the fit, but time still passes.
3. The tool finds the last steady stretch. Three empty months in a row always end a stretch. Single-month spikes are dropped. What is left is cut where that lowers the squared error by more than a set price per cut.
4. It fits the Arps (1945) curve to the logarithm of rate with a Huber loss, with b between 0 and 1.
5. It hides the last 12 months (or a third of the points), fits the rest, and shows how far out it would have been.
6. The range covers every b that fits about as well, widened by the error in step 5 or by 10%, whichever is larger. It is not a P10 to P90 range, and nobody has counted how often the truth falls inside.

It gives no forecast when the well is shut in, the last stretch has fewer than 12 producing months, the rate falls by less than 10%, or the test in step 5 is out by more than half.

The price per cut (12 x ln of the number of points) was set on one real well. **Test it on many wells before relying on it.**

## Hole volume (`src/lib/holevolume.js`)

The area at each caliper reading is pi/4 x diameter squared. Volume is the average area of two neighbouring readings times the distance between them, using the real depths and not the step in the file header. Cement volume takes away the casing's area. A gap in the caliper is left out and its length is shown. Where the hole reads narrower than the casing, nothing is subtracted and the length is shown.

## Well diagram (`src/lib/welldiagram.js`, in the Lab)

Checks that each casing fits through the one before it, then works out the cement behind each. The idea of drawing a well from a short parts list came from wellArchitectureDesign (MIT). The code is our own.

## Looked at and not used

| Source | Why not |
|---|---|
| pyresim | Its licence bars commercial use and sharing changed versions. Radial flow does not settle as the grid gets finer. |
| AutomatedWellLogCorrelation | No licence. It cannot run as published, and our four logs are far too few to train it. |
| risktools | GPL-3, which would apply to this site's code if copied in. Used only as a guide for checks. |
| Core permeability from NMR logs | A standard Coates-type fit beat both of its methods in our test on its 56 core points. Worth adding if a customer has NMR and core data. |
| HEC-ResSim | Models dams and rivers, not oil and gas reservoirs. |
