# Tools on the Private Data page

Everything here runs in the visitor's browser. No file is uploaded. No engineer has reviewed these tools.

## Decline forecast (`src/lib/decline.js`)

1. The file needs one row a month for one well. The visitor says whether each figure is a month's total or a daily average. Two rows for one month stop the tool, because they may be two wells.
2. Rows go onto a full calendar. A missing or shut-in month is left out of the fit, but time still passes.
3. The tool finds the last steady stretch. Three empty months in a row always end a stretch. Single-month spikes are dropped. What is left is cut where that lowers the squared error by more than a set price per cut.
4. It fits the Arps (1945) curve to the logarithm of rate with a Huber loss, with b between 0 and 1.
5. It hides the last 12 months (or a third of the points), fits the rest, and shows how far out it would have been.
6. The range covers every b that fits about as well, then widens it. The widening is 1.5 times the larger of the well's own scatter and its error in step 5, never under 8%, and a quarter more beyond the first year.

**Tested on real wells** (`tools/decline/test.mjs`). Each forecast used only the past, then was compared with what the well went on to make. Wells were split in two: settings came from one half, and this score from the other.

| Set | Forecasts | Next 12 months inside the range | Typical miss | Assuming no decline |
|---|---|---|---|---|
| Kansas oil, one-well leases | 698 | 88% | 15% | 19% |
| Kansas gas, one-well leases | 1,159 | 87% | 5% | 8% |
| Norway, oil by field | 104 | 76% | 13% | 20% |
| Norway, gas by field | 44 | 70% | 15% | 21% |

Wells that stopped later count as misses. Over 24 months the range held 66% to 87% of the time. The tool refused to forecast 23% of Kansas gas wells and 53% of Kansas oil wells, mostly because the last steady stretch was short or showed no decline. Norway is tested by field, several start dates each, so those results are not fully separate. Nothing beyond two years has been tested. Sources: Kansas Geological Survey and the Norwegian Offshore Directorate (NLOD).

It gives no forecast when the well is shut in, the last stretch has fewer than 12 producing months, the rate falls by less than 10%, or the test in step 5 is out by more than half.

The price per cut (30 x ln of the number of points) was set on the first half of the test wells.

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
