"""Writes public/dams.json: large African dams and hydropower plants. Needs numpy, pandas and scipy.
Usage: python3 tools/dams/build.py GDW_barriers_v1_0.txt global_power_plant_database.csv
Dams: Global Dam Watch v1.0, CC BY 4.0, https://doi.org/10.6084/m9.figshare.25988293.v1 (Lehner et al. 2024, https://doi.org/10.1038/s41597-024-03752-9).
Plants: Global Power Plant Database v1.3.0, World Resources Institute, CC BY 4.0, https://datasets.wri.org/dataset/globalpowerplantdatabase"""
import json, re, sys, unicodedata, numpy as np, pandas as pd
from scipy.spatial import cKDTree
ISO = dict(DZA="Algeria", AGO="Angola", BEN="Benin", BWA="Botswana", BFA="Burkina Faso", BDI="Burundi", CMR="Cameroon", CAF="Central African Republic", TCD="Chad", COM="Comoros", COG="Republic of the Congo", COD="DR Congo", CIV="Côte d'Ivoire", DJI="Djibouti", EGY="Egypt", GNQ="Equatorial Guinea", ERI="Eritrea", SWZ="Eswatini", ETH="Ethiopia", GAB="Gabon", GMB="Gambia", GHA="Ghana", GIN="Guinea", GNB="Guinea-Bissau", KEN="Kenya", LSO="Lesotho", LBR="Liberia", LBY="Libya", MDG="Madagascar", MWI="Malawi", MLI="Mali", MRT="Mauritania", MUS="Mauritius", MAR="Morocco", MOZ="Mozambique", NAM="Namibia", NER="Niger", NGA="Nigeria", RWA="Rwanda", STP="Sao Tome and Principe", SEN="Senegal", SLE="Sierra Leone", SOM="Somalia", ZAF="South Africa", SSD="South Sudan", SDN="Sudan", TZA="Tanzania", TGO="Togo", TUN="Tunisia", UGA="Uganda", ZMB="Zambia", ZWE="Zimbabwe", ESH="Western Sahara")
plain = lambda s: re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", str(s)).encode("ascii", "ignore").decode().lower())
ALIAS = {"cotedivoire": "Côte d'Ivoire", "ivorycoast": "Côte d'Ivoire", "swaziland": "Eswatini", "democraticrepublicofthecongo": "DR Congo", "congodemocraticrepublic": "DR Congo", "congo": "Republic of the Congo", "congokinshasa": "DR Congo", "congobrazzaville": "Republic of the Congo", "congorep": "Republic of the Congo", "congodemrep": "DR Congo", "thegambia": "Gambia"}
NAMES = {**{plain(v): v for v in ISO.values()}, **ALIAS}
d = pd.read_csv(sys.argv[1], low_memory=False)
d["lat"] = np.where(d.LAT_DAM > -90, d.LAT_DAM, d.LAT_RIV); d["lng"] = np.where(d.LONG_DAM > -180, d.LONG_DAM, d.LONG_RIV)
d["c"] = d.COUNTRY.map(lambda c: NAMES.get(plain(c)))
box = d[d.lat.between(-35.5, 37.6) & d.lng.between(-18, 58)]
print("not matched in the box:", sorted(set(box[box.c.isna()].COUNTRY.astype(str)))[:60])
d = d[d.c.notna()].copy()
for k in ("CAP_MCM", "POWER_MW", "YEAR_DAM", "DAM_HGT_M", "REM_YEAR"): d[k] = d[k].where(d[k] > 0)
print(len(d), "African barriers;", d.TIMELINE.value_counts().to_dict(), "removed", d.REM_YEAR.notna().sum())
w = pd.read_csv(sys.argv[2], low_memory=False); w = w[w.country.isin(ISO) & (w.primary_fuel == "Hydro")].copy(); w["c"] = w.country.map(ISO)
# Listed under two countries, or not running when the list was made.
w = w[~((w.c == "DR Congo") & w.name.isin(["Imboulou", "Moukoukoulou"])) & (w.name != "Sambangalou")]
# M'Sha is Mwadingusha again; Amerti Nesha is given Fincha's position; Corumana's 166 MW looks like 16.6 with the point lost.
w = w[~w.name.isin(["M'Sha", "Fincha Amerti Nesha", "Corumana"])]
d.loc[d.DAM_NAME == "Lukuni", "POWER_MW"] = np.nan  # 311.6 MW on a small stream cannot be right

RENAME = {"Owen Falls": "Nalubaale (Owen Falls)", "Hendrik Verwoerd": "Gariep", "P.K. le Roux": "Vanderkloof", "Jebra": "Jebba", "Akosombo Main Dam": "Akosombo", "Quedas do Ruacana": "Ruacana", "Lauca": "Laúca", "Rumela": "Upper Atbara (Rumela)", "High Aswan Dam": "Aswan High Dam"}
PLANT = {"Aksombo": "Akosombo", "Inga II": "Inga", "STEP UR1 *": "Afourer (pumped storage)", "Drakensberg": "Drakensberg (pumped storage)", "Palmiet": "Palmiet (pumped storage)"}
# Newer or corrected output in MW, with the source and the year it became true. These win over both data sets.
MW = {"Grand Ethiopian Renaissance Dam": (5150, 2025, "https://www.powermag.com/?p=262591"), "Laúca": (2070, 2020, "https://www.powermag.com/major-2-gw-hydropower-station-in-angola-now-fully-online/"), "Kariba": (2130, 1959, "https://www.fairplanet.org/story/africa-electricity-solar-hydro-power-shortages"),
      "Souapiti": (450, 2021, "https://www.nsenergybusiness.com/projects/souapiti-hydropower-station/"), "Cambambe": (960, 1963, "https://test.bizcommunity.com/Article/196/704/176412.html")}
# Not in either data set. Positions are to the nearest few kilometres.
ADD = [("Julius Nyerere", "Tanzania", -7.80, 37.85, 2115, 34000, 2025, "https://www.financialafrik.com/en/?p=494270"), ("Kafue Gorge Lower", "Zambia", -15.896, 28.560, 750, None, 2021, "https://www.renewableenergyworld.com/?p=728967321"),
       ("Zungeru", "Nigeria", 9.91, 6.30, 700, None, 2023, "https://www.enerdata.net/publications/daily-energy-news/nigeria-starts-operating-two-power-plants-totalling-17-gw.html"), ("Karuma", "Uganda", 2.25, 32.27, 600, None, 2024, "https://www.intellinews.com/hydropower-poised-to-drive-africa-s-clean-energy-future-iha-report-397981/"),
       ("Nachtigal", "Cameroon", 4.35, 11.63, 420, None, 2025, "https://www.engineeringnews.co.za/print-version/africa-adds-42-gw-new-hydropower-in-2025-only-10-of-hydropower-resources-being-tapped-2026-06-24")]
u = lambda a, b: np.c_[np.cos(np.radians(a)) * np.cos(np.radians(b)), np.cos(np.radians(a)) * np.sin(np.radians(b)), np.sin(np.radians(a))]
d = d.reset_index(drop=True); d["n"] = d.DAM_NAME.where(d.DAM_NAME.notna(), d.RES_NAME).map(lambda n: RENAME.get(n, n)); tree = cKDTree(u(d.lat, d.lng)); mw = {}; own = []
for r in w.itertuples():
    near = [(np.linalg.norm(u([r.latitude], [r.longitude])[0] - tree.data[k]) * 6371, k) for k in tree.query_ball_point(u([r.latitude], [r.longitude])[0], 20 / 6371)]
    near = sorted(x for x in near if isinstance(d.n[x[1]], str)); name = PLANT.get(r.name, re.sub(r" (Hydroelectric Power Plant|Hydroelectric|Dam)\b.*", "", r.name)).strip()
    if name.isupper() or name.islower(): name = name.title()
    if r.name == "Aswan Dam II": hit = [k for _, k in near if d.n[k] == "Old Aswan Dam"]
    else: hit = [k for km, k in near if plain(d.n[k]) == plain(name)] or [k for km, k in near if km <= 3 and "pumped" not in name]
    if hit: mw[hit[0]] = mw.get(hit[0], 0) + r.capacity_mw
    elif r.capacity_mw >= 10: own.append(dict(n=name, c=r.c, lat=round(r.latitude, 3), lng=round(r.longitude, 3), mw=round(r.capacity_mw), y=int(r.commissioning_year) if r.commissioning_year > 1800 else None))
out = []
for k, r in d.iterrows():
    e = dict(n=r.n if isinstance(r.n, str) else None, c=r.c, lat=round(r.lat, 3), lng=round(r.lng, 3), y=int(r.YEAR_DAM) if r.YEAR_DAM == r.YEAR_DAM else None)
    p = mw.get(k) or (r.POWER_MW if r.POWER_MW == r.POWER_MW else 0)
    if r.LAKE_CTRL == "Yes": e["lake"] = 1  # the figure is a natural lake's volume, not water the dam added
    elif r.CAP_MCM == r.CAP_MCM: e["mcm"] = round(r.CAP_MCM)
    if e["n"] in MW: p, e["y2"], e["src"] = MW[e["n"]]; e["y2"] = None
    if p >= 1: e["mw"] = round(p)
    if (e.get("mcm", 0) >= 100 or p >= 10) and e["n"]: out.append(e)
out += own + [dict(n=a[0], c=a[1], lat=a[2], lng=a[3], mw=a[4], mcm=a[5], y=a[6], src=a[7]) for a in ADD]
out = [{k: v for k, v in e.items() if v is not None} for e in out]; out.sort(key=lambda e: (-e.get("mw", 0), -e.get("mcm", 0)))
assert len({(e["n"], e["c"]) for e in out}) > 0.97 * len(out)
json.dump({"made": "2026-12-30", "sites": out}, open("public/dams.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "sites,", sum("mw" in e for e in out), "with power,", round(sum(e.get("mw", 0) for e in out)), "MW")
if "-v" in sys.argv:
    for e in out[:75]: print(e)
    from collections import Counter; print([k for k, v in Counter((e["n"], e["c"]) for e in out).items() if v > 1])
