"""Builds public/energy.pmtiles: real oil and gas pipelines, tanks, plants and well sites in Africa.
Source: Overture Maps base theme (from OpenStreetMap, ODbL). Needs: pip install duckdb shapely tippecanoe
Run from the repo root: python3 tools/energy/build.py [release]     release looks like 2026-12-16.0"""
import duckdb, json, math, os, re, subprocess, sys
from collections import Counter
from shapely import from_wkb, STRtree, make_valid
from shapely.geometry import shape, mapping, Point
from shapely.ops import unary_union

REL = sys.argv[1] if len(sys.argv) > 1 else "2026-12-16.0"
TMP = os.environ.get("ENERGY_TMP", "/tmp/energy"); os.makedirs(TMP, exist_ok=True)
DB = f"{TMP}/{REL}.db"
FUEL = r"\boil\b|crude|\bgas\b|fuel|petrol|diesel|condensate|\blng\b|\blpg\b|hydrocarb|kerosene|gasoil|methane|naphtha|propane|butane|\bcng\b|products"
NOT = r"olive|palm|edible|vegetable|sunflower|cooking|sugar|sucre|gold|zinc|alumin|salt|bidco|platinum|cement|biogas|oleo|power (plant|station)|cerebos|impala|honey|atlas-cepsa|تحلية|\bwater\b"
KINDS = {"refinery": "refinery", "oil": "oil", "gas": "gas", "natural_gas": "gas", "gas_plant": "gas", "gas_storage": "gas", "petroleum_terminal": "terminal", "oil_terminal": "terminal", "oil_storage": "terminal", "oil_tank_farm": "terminal", "fuel_depot": "terminal", "fuel": "terminal", "petroleum": "oil", "oil;natural_gas": "oil", "wellsite": "well", "well_cluster": "well", "oil_well": "well", "hydrocarbon_field": "oil"}

def load():
    c = duckdb.connect(DB)
    c.execute("install spatial; load spatial; install httpfs; load httpfs; set s3_region='us-west-2'; set enable_progress_bar=false")
    if not c.execute("select count(*) from information_schema.tables where table_name='land'").fetchone()[0]:  # downloads once, then reuses it
        root, box = f"s3://overturemaps-us-west-2/release/{REL}/theme=base/type=", "bbox.xmin between -20 and 56 and bbox.ymin between -36 and 38"
        c.execute(f"create or replace table infra as select class, names.primary as name, names.common['en'] as en, source_tags as tags, st_aswkb(geometry) g from read_parquet('{root}infrastructure/*') where {box} and class in ('pipeline','storage_tank','gasometer')")
        c.execute(f"create or replace table land as select class, names.primary as name, names.common['en'] as en, source_tags as tags, st_aswkb(geometry) g from read_parquet('{root}land_use/*') where {box} and (regexp_matches(lower(cast(source_tags as varchar)),'refinery|industrial=(oil|gas|petrol|lng|fuel|natural)|petroleum|well_cluster|wellsite|gas_plant') or (class='industrial' and regexp_matches(lower(coalesce(names.primary,'')),'oil|gas|fuel|petrol|lng|refin|raffin|pipeline|depot')))")
    return c

def rows(c, t):
    for cl, name, en, tags, g in c.execute(f"select * from {t}").fetchall():
        yield cl, latin((tags or {}).get("name:en"), en, name, (tags or {}).get("name:fr"), (tags or {}).get("int_name")), {k: v for k, v in (tags or {}).items()}, from_wkb(bytes(g))

def latin(*names):  # the first name the map font can draw
    for n in names:
        n = re.sub(r"[^\u0000-\u024F’–-]+", " ", n or "").strip(" -()")
        if len(re.findall("[A-Za-z]", n)) > 2: return re.sub(" +", " ", n)
    return ""

def metres(g):  # rough size of a small polygon: area in square metres
    return g.area * 111320 ** 2 * math.cos(math.radians(g.centroid.y))

def main():
    africa = unary_union([make_valid(shape(f["geometry"])).buffer(0.05) for f in json.load(open("public/provinces.geojson"))["features"]])
    parts = list(getattr(africa, "geoms", [africa])); tree = STRtree(parts)
    inside = lambda g: len(tree.query(g, predicate="intersects")) > 0
    # The Canary Islands, Sicily, Spain and Arabia reach into some offshore provinces.
    def outside(p): return (p.x > 34.9 and p.y > 28.05) or (p.y > 35.95 and p.x < 0) or (p.y > 37.4 and p.x < 12) or (p.y > 35.2 and p.x > 11.6) or (p.x < -13.3 and 27.5 < p.y < 29.5) or (p.y > 34) and p.x > 14 or p.x > 34.6 + (28 - p.y) * 0.56 and 12.7 < p.y < 28.1 or p.x > 43.4 and 12.2 < p.y < 20
    c = load(); out = {k: [] for k in ("pipes", "tanks", "sites", "wells", "names")}
    keep = lambda g: inside(g) and not outside(g.centroid)
    sites = []
    for cl, name, t, g in rows(c, "land"):
        k = KINDS.get(t.get("industrial", "")); txt = " ".join([name, t.get("operator", ""), t.get("product", "")]).lower()
        if not k and re.search(FUEL + r"|refin|raffin", txt): k = "refinery" if re.search("refin|raffin", txt) else "terminal" if re.search("depot|terminal|storage|farm", txt) else "gas" if re.search(r"\bgas\b|lng", txt) else "oil"
        if not k or re.search(NOT, txt) or not keep(g): continue
        if k != "refinery" and re.search(r"\blng\b|liquefied natural", txt): k = "lng"
        p = dict(k=k, n=name, o=t.get("operator", ""))
        if k == "well": q = g.centroid; out["wells"].append((q, p))
        elif g.geom_type.endswith("Polygon"): sites.append(g); out["sites"].append((g, p))
    near = STRtree([s.buffer(0.0015) for s in sites]); at_site = lambda g: len(near.query(g, predicate="intersects")) > 0
    # Big tanks with no contents recorded count as oil when at least four stand together: that is what a tank farm looks like.
    big = [g for cl, n, t, g in rows(c, "infra") if cl == "storage_tank" and g.geom_type == "Polygon" and not (t.get("content") or t.get("substance")) and metres(g) > 700 and keep(g)]
    bt = STRtree(big); farm = lambda g: g.geom_type == "Polygon" and metres(g) > 700 and len(bt.query(g.centroid.buffer(0.007), predicate="intersects")) >= 4
    for cl, name, t, g in rows(c, "infra"):
        txt = " ".join([t.get(x, "") for x in ("substance", "content", "product", "operator", "usage", "type")] + [name]).lower()
        sub = (t.get("substance") or t.get("content") or "").lower()
        if sub and not re.search(FUEL, sub) or re.search(r"\bwater\b|sewage|eau\b", name.lower()): continue
        if not re.search(FUEL, txt) and not re.search(r"\b(kpc|eacop|sumed|tazama|rompco|elps|transmed|medgaz)\b", txt) and not at_site(g) and not (cl == "storage_tank" and farm(g)): continue
        if not keep(g): continue
        if cl == "pipeline":
            if g.geom_type not in ("LineString", "MultiLineString"): continue
            s = "gas" if re.search(r"gas\b|lng|lpg|methane|propane|butane", sub or txt) and not re.search("gasoil", sub) else "oil" if re.search("oil|crude|condensate|hydrocarb", sub or txt) else "fuel" if re.search(FUEL, sub or txt) else "other"
            loc = t.get("location", "").lower(); life = " ".join(k for k in t if re.match("(disused|abandoned|proposed|construction)", k))
            if "abandoned" in life or "proposed" in life: continue
            out["pipes"].append((g, dict(s=s, u=0 if loc in ("overground", "surface", "overhead") else 1, n=name, o=t.get("operator", ""), d=t.get("diameter", ""))))
        else:
            if g.geom_type == "Point": g = g.buffer(6 / 111320)
            if not g.geom_type.endswith("Polygon"): continue
            a = metres(g); d = 2 * math.sqrt(a / math.pi)
            if d < 3 or d > 150: continue
            try: h = float(re.sub("[^0-9.]", "", t.get("height", "")) or 0)
            except ValueError: h = 0
            out["tanks"].append((g, dict(h=round(h if 2 < h < 60 else max(3, min(16, d * 0.75)), 1), s="gas" if re.search(r"gas\b|lng|lpg", sub) else "oil", e=0 if 2 < h < 60 else 1)))
    # One name per place, so a site cut across map tiles is not labelled several times.
    for g, p in sorted(out["sites"], key=lambda x: -x[0].area):
        q = g.representative_point(); n = p["n"] or ("" if p["k"] in ("oil", "gas") else {"refinery": "Refinery", "lng": "LNG plant", "terminal": "Oil or fuel terminal"}[p["k"]])
        if n and not any(m["n"] == n and q.distance(o) < 0.05 for o, m in out["names"]): out["names"].append((q, dict(p, n=n)))
    for k, v in out.items():
        with open(f"{TMP}/{k}.geojsonl", "w") as f:
            for g, p in v: f.write(json.dumps({"type": "Feature", "geometry": mapping(g), "properties": {a: b for a, b in p.items() if b != ""}}) + "\n")
    km = Counter()
    for g, p in out["pipes"]: km[p["s"]] += g.length * 111.2 * math.cos(math.radians(g.centroid.y) / 1.4)
    print({k: len(v) for k, v in out.items()}, "pipe km", {k: round(v) for k, v in km.items()}, "sites", Counter(p["k"] for _, p in out["sites"]))
    exe = os.path.join(os.path.dirname(sys.executable), "tippecanoe"); exe = exe if os.path.exists(exe) else "tippecanoe"
    subprocess.run([exe, "-q", "-f", "-o", "public/energy.pmtiles", "-Z4", "-z13", "--drop-smallest-as-needed", "--no-tile-size-limit", "--simplification=6", "--no-tiny-polygon-reduction",
        "-L", json.dumps(dict(file=f"{TMP}/pipes.geojsonl", layer="pipes", description="oil and gas pipelines")), "-L", json.dumps(dict(file=f"{TMP}/sites.geojsonl", layer="sites")),
        "-L", json.dumps(dict(file=f"{TMP}/tanks.geojsonl", layer="tanks")), "-L", json.dumps(dict(file=f"{TMP}/wells.geojsonl", layer="wells")), "-L", json.dumps(dict(file=f"{TMP}/names.geojsonl", layer="names")),
        "-j", json.dumps({"tanks": [">=", "$zoom", 12], "wells": [">=", "$zoom", 8], "sites": [">=", "$zoom", 7], "names": [">=", "$zoom", 7], "pipes": ["any", [">=", "$zoom", 10], ["==", "u", 1]]}), "-r1"], check=True)
    print("public/energy.pmtiles", os.path.getsize("public/energy.pmtiles") // 1024, "KB")

main()
