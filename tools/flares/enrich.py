"""Adds what is around each hot spot and writes src/data/flares.json. Run build.py first.
Power lines, industry and oil sites: Overture Maps 2026-12-16.0 (OpenStreetMap, ODbL). Towns: GeoNames cities15000 (CC BY 4.0)."""
import csv, io, json, math, re, zipfile
import duckdb, numpy as np
from collections import Counter
from scipy.spatial import cKDTree
from shapely import from_wkb
from shapely.geometry import shape

S = json.load(open("/tmp/firms/sites.json"))
R = 6371.0
def ball(la, lo): la, lo = np.radians(la), np.radians(lo); return np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]
def near(pts, k=1):  # great-circle km from every site to the nearest points
    d, j = cKDTree(ball(pts[:, 1], pts[:, 0])).query(ball(np.array([s["lat"] for s in S]), np.array([s["lng"] for s in S])), k=k); return 2 * R * np.arcsin(d / 2), j
def dense(g, step=0.004):  # points along an outline or line, about every 400 m
    out = []
    for p in getattr(g, "geoms", [g]):
        l = p.exterior if p.geom_type == "Polygon" else p
        if l.geom_type == "Point": out.append((l.x, l.y)); continue
        for d in np.arange(0, l.length + step, step): q = l.interpolate(d); out.append((q.x, q.y))
    return out
c = duckdb.connect("/tmp/firms/power.db", read_only=True)
P, V = [], []
for v, g in c.execute("select v, g from lines").fetchall():
    volts = [int(x) for x in re.findall(r"\d{4,6}", v or "")]; kv = max(volts) / 1000 if volts else 0
    if volts and kv < 30: continue  # leaves out village lines; lines with no voltage are kept
    q = dense(from_wkb(bytes(g))); P += q; V += [kv] * len(q)
dl, jl = near(np.array(P)); print(len(P), "power line points")
E, K = [], []
for f, w in (("sites", None), ("tanks", "tank"), ("wells", "well"), ("pipes", "pipe")):
    for line in open(f"/tmp/energy/{f}.geojsonl"):
        o = json.loads(line); q = dense(shape(o["geometry"])); E += q; K += [(w or o["properties"].get("k") or "site", o["properties"].get("n") or "")] * len(q)
de, je = near(np.array(E))
I, N = [], []
for cl, name, tags, g in c.execute("select class,name,tags,g from ind").fetchall():
    t = " ".join([name or ""] + [str(v) for v in (tags or {}).values()]).lower()
    m = re.search(r"ciment|cement|steel|acier|sider|smelt|foundry|fonderie|إسمنت|اسمنت|حديد|صلب|glass|brick|aluminium|fertili|smelter|metallurg|ceramic|iron|landfill|coal|charbon|sugar|copper", t)
    if m: q = dense(from_wkb(bytes(g))); I += q; N += [(name or "", m.group(0))] * len(q)
di, ji = near(np.array(I))
T = [r for r in csv.reader(io.TextIOWrapper(zipfile.ZipFile("/tmp/firms/c15.zip").open("cities15000.txt"), "utf8"), delimiter="\t", quoting=3) if int(r[14]) >= 50000 and -36 < float(r[4]) < 38 and -20 < float(r[5]) < 56]
dt, jt = near(np.array([(float(r[5]), float(r[4])) for r in T]))
BAS = json.load(open("/tmp/firms/basins.json")); db, jb = near(np.array([(b[2], b[1]) for b in BAS]))
out = []
for i, s in enumerate(S):
    k, nm = K[je[i]]
    kind = "oil" if de[i] <= 2.5 else "other" if di[i] <= 2.5 else "unknown"
    if di[i] <= 1.2 and di[i] < de[i] - .3: kind = "other"
    what = (("Near mapped " + {"refinery": "refinery", "lng": "LNG plant", "gas": "gas site", "oil": "oil site", "terminal": "oil terminal", "tank": "storage tanks", "well": "well site", "pipe": "oil or gas pipeline"}.get(k, "oil or gas site")) if kind == "oil" else "")
    out.append(dict(id=f"{s['lat']:.3f},{s['lng']:.3f}", lat=s["lat"], lng=s["lng"], c=s["country"], kind=kind, near=what, name=nm if kind == "oil" else N[ji[i]][0] if kind == "other" else "",
        n24=s["n24"], n25=s["n25"], mw25=round(s["heat25"] / s["n25"], 1), mw24=round(s["heat24"] / s["n24"], 1) if s["n24"] >= 20 else None,
        line=round(float(dl[i]), 1), kv=round(V[jl[i]]) or None, town=T[jt[i]][1], pop=int(T[jt[i]][14]), townKm=round(float(dt[i]))))
print(Counter((o["c"], o["kind"]) for o in out)); 
for o in out:
    if o["kind"] != "oil" and o["c"] not in ("Libya", "Algeria"): print(o["c"], o["kind"], o["lat"], o["lng"], o["mw25"], o["n25"], o["name"], o["town"], o["townKm"])
json.dump(out, open("/tmp/firms/enriched.json", "w"), ensure_ascii=False)
q = sorted(out, key=lambda o: -o["mw25"])
for o in q[:12]: print(o)
# Volcanoes that NASA's type field misses: anything within 25 km of these is dropped.
VOLC = [(-1.41, 29.20), (-1.52, 29.25), (13.60, 40.67), (-2.76, 35.91), (4.20, 9.17)]
keep = [o for o in out if o["kind"] != "other" and all(math.hypot((o["lat"] - a) * 110.6, (o["lng"] - b) * 111 * math.cos(math.radians(a))) > 25 for a, b in VOLC)]
keep.sort(key=lambda o: -o["mw25"])
json.dump(dict(years=[2024, 2025], built="2026-12-30", dropped=len(out) - len(keep), sites=keep), open("public/flares.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(keep), "kept", len(out) - len(keep), "dropped as other industry or volcano")
