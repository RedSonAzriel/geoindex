"""Builds src/data/flares.json: places in Africa's oil countries that burn hot night after night, from NASA FIRMS.

Input: VIIRS (Suomi NPP) yearly country files, 375 m, from
https://firms.modaps.eosdis.nasa.gov/data/country/viirs-snpp/<year>/viirs-snpp_<year>_<Country>.csv in /tmp/firms.
NASA marks each detection's likely source: 0 vegetation fire, 1 volcano, 2 other fixed land source, 3 offshore.
Only 2 and 3 at night are used. Heat is fire radiative power (MW). It is NOT a gas volume: see docs/flaring.md.
"""
import csv, glob, json, math, os, re, sys
from collections import defaultdict
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components

YEARS = (2024, 2025)
NAMES = {"Cote_d_Ivoire": "Côte d'Ivoire", "Democratic_Republic_of_the_Congo": "DR Congo", "Republic_of_Congo": "Republic of the Congo"}
LINK_KM, MIN_NIGHTS = 1.0, 30
rows = []
for f in sorted(glob.glob("/tmp/firms/*_20*.csv")):
    c, y = re.match(r"(.+)_(\d{4})\.csv", os.path.basename(f)).groups()
    for r in csv.DictReader(open(f)):
        if r["type"] in "23" and r["daynight"] == "N" and r["confidence"] != "l":
            rows.append((float(r["latitude"]), float(r["longitude"]), int(y), r["acq_date"], float(r["frp"]), int(r["type"]), NAMES.get(c, c.replace("_", " "))))
print(len(rows), "night detections of fixed sources")
xy = np.array([(r[1] * math.cos(math.radians(r[0])) * 111.32, r[0] * 110.57) for r in rows])
# Busy 500 m cells first, so chance neighbours do not chain separate flares together.
cell = defaultdict(set)
for i, (x, y) in enumerate(xy): cell[(round(x / .5), round(y / .5))].add(rows[i][3])
keep = np.array([len(cell[(round(x / .5), round(y / .5))]) >= 12 for x, y in xy]); idx = np.where(keep)[0]
t = cKDTree(xy[idx]); lab = connected_components(t.sparse_distance_matrix(t, LINK_KM), directed=False)[1] if len(idx) < 60000 else None
if lab is None:
    # Join cells rather than points, which gives the same groups with far less memory.
    k = sorted({(round(xy[i][0] / .5), round(xy[i][1] / .5)) for i in idx}); pos = {q: n for n, q in enumerate(k)}
    ct = cKDTree(np.array(k) * .5); cl = connected_components(ct.sparse_distance_matrix(ct, LINK_KM), directed=False)[1]
    lab = np.array([cl[pos[(round(xy[i][0] / .5), round(xy[i][1] / .5))]] for i in idx])
sites = defaultdict(list)
for n, i in zip(lab, idx): sites[n].append(rows[i])
out = []
for s in sites.values():
    a = np.array([r[4] for r in s]); la = np.average([r[0] for r in s], weights=a); lo = np.average([r[1] for r in s], weights=a)
    n, h = {}, {}
    for y in YEARS:
        d = defaultdict(float); per = defaultdict(float)
        for r in s:
            if r[2] == y: d[r[3]] += r[4]
        n[y] = len(d); h[y] = sum(d.values())
    if n[2025] < MIN_NIGHTS: continue
    km = max(math.hypot((r[1] - lo) * 111.32 * math.cos(math.radians(la)), (r[0] - la) * 110.57) for r in s)
    cs = [r[6] for r in s]
    out.append(dict(lat=round(la, 4), lng=round(lo, 4), country=max(set(cs), key=cs.count), n24=n[2024], n25=n[2025], heat24=round(h[2024]), heat25=round(h[2025]), off=int(np.mean([r[5] == 3 for r in s]) > .5), km=round(km, 1)))
out.sort(key=lambda s: -s["heat25"])
json.dump(out, open("/tmp/firms/sites.json", "w"), ensure_ascii=False)
print(len(out), "sites"); 
by = defaultdict(lambda: [0, 0])
for s in out: by[s["country"]][0] += 1; by[s["country"]][1] += s["heat25"]
print(sorted(((c, v[0], v[1]) for c, v in by.items()), key=lambda q: -q[2]))
for s in out[:40]: print(s)
