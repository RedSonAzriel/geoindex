"""Turns public records into one line of JSON per well: {id, set, from:[y,m], q:[rate per day or null]}. For tools/decline/test.mjs.
Usage: python3 tools/decline/series.py FOLDER > series.jsonl
Kansas Geological Survey lease files (oil_leases_2010_2019.zip and the like, https://www.kgs.ku.edu/Magellan/Field/lease.html): only leases that report one well in every month.
Norwegian Offshore Directorate monthly field production (no.csv, NLOD licence)."""
import sys, json, calendar, zipfile, pandas as pd
F = sys.argv[1]
days = lambda k: calendar.monthrange(k // 12, k % 12 + 1)[1]
def put(i, s, m):  # m: {month index: volume}
    lo, hi = min(m), max(m); print(json.dumps(dict(id=str(i), set=s, first=lo, q=[round(m[k] / days(k), 3) if k in m else 0 for k in range(lo, hi + 1)])))
for name in ("oil", "gas"):
    parts = []
    for era in ("2010_2019", "2020_present"):
        z = zipfile.ZipFile(f"{F}/{name}_leases_{era}.zip"); d = pd.read_csv(z.open(z.namelist()[0]), usecols=["LEASE_KID", "MONTH-YEAR", "WELLS", "PRODUCTION"], low_memory=False); parts.append(d)
    d = pd.concat(parts); my = d["MONTH-YEAR"].astype(str).str.split("-", expand=True).astype(int); d = d[my[0] > 0]; my = my[my[0] > 0]; d["k"] = my[1] * 12 + my[0] - 1
    one = d.groupby("LEASE_KID").WELLS.max(); d = d[d.LEASE_KID.isin(one[one == 1].index)]; print(name, "single-well leases", d.LEASE_KID.nunique(), file=sys.stderr)
    d = d.groupby(["LEASE_KID", "k"]).PRODUCTION.sum().reset_index()
    for i, g in d.groupby("LEASE_KID"):
        if len(g) >= 36: put(i, "kansas " + name, dict(zip(g.k.astype(int), g.PRODUCTION.clip(lower=0))))
n = pd.read_csv(F + "/no.csv"); c = list(n.columns); print(c, file=sys.stderr)
for f, g in n.groupby("prfInformationCarrier"):
    for col, s in (("prfPrdOilNetMillSm3", "norway oil"), ("prfPrdGasNetBillSm3", "norway gas")):
        v = g[g.prfMonth > 0]; m = {int(y) * 12 + int(q) - 1: x * (6289.8108e3 if "oil" in s else 35.3147e6) for y, q, x in zip(v.prfYear, v.prfMonth, v[col])}  # barrels, or Mcf
        if len(m) >= 48 and sum(m.values()) > 0: put(f, s, m)
