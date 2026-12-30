"""Fits the yearly price model in src/forecast/prices.js. Needs numpy and openpyxl.
Data: World Bank Commodity Price Data (The Pink Sheet), CMO-Historical-Data-Annual.xlsx, sheet "Annual Prices (Real)", CC BY 4.0,
from https://www.worldbank.org/en/research/commodity-markets. Usage: python3 tools/prices/fit.py CMO-Historical-Data-Annual.xlsx"""
import math, sys, numpy as np, openpyxl
R = list(openpyxl.load_workbook(sys.argv[1], data_only=True)["Annual Prices (Real)"].iter_rows(values_only=True))
head = next(r for r in R if any("Crude oil, Brent" == str(x) for x in r))
for name, key, a in (("Brent", "Crude oil, Brent", 1986), ("Japan LNG", "Liquefied", 1986), ("Brent, since 2000", "Crude oil, Brent", 2000)):
    j = next(i for i, x in enumerate(head) if x and key in str(x)); s = {int(r[0]): float(r[j]) for r in R if isinstance(r[j], (int, float)) and str(r[0]).isdigit()}
    y = np.log([s[t] for t in range(a, max(s) + 1)]); f, c = np.polyfit(y[:-1], y[1:], 1); e = y[1:] - f * y[:-1] - c; sd = e.std(ddof=2); se = sd / math.sqrt(((y[:-1] - y[:-1].mean()) ** 2).sum())
    half = lambda q: math.log(0.5) / math.log(q) if q < 1 else math.inf
    print(f"{name} {a}-{max(s)}: yearly shock {sd:.3f}, carry-over {f:.3f} +/- {se:.3f}, half-life {half(f):.1f} years ({half(f - 1.64 * se):.1f} to {half(f + 1.64 * se):.1f})")
