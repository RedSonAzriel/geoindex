Rebuilds the Texas, Marcellus and porosity data. Python with numpy, pandas, scipy, requests, lxml, pyshp, openpyxl and tifffile. Paths inside the scripts point at the machine they were written on.

1. Texas: `tx.py` (state map layers 8, 9 and 10), `txw.py` (state well database), `txh.py` (joins lines to well numbers), production from PDQ_DSV.zip filtered to wells alone on a lease (`prod.csv`, `alone.pkl`), then `txsec.py`. Areas are set in `reg.py`.
2. Pennsylvania: `pa.py` (monthly production), `inv.py` (well inventory), `marc1.py`.
3. West Virginia: Geological Survey workbooks and the Department of Environmental Protection 2026 file, read by `xl.py`; Ohio by `arc.py`. `marc2.py` works out first-year gas, `marc3.py` adds depth and thickness, `marcout.py` writes the West Virginia cross-section. `form.py` gets Pennsylvania's rock layers, `utica.py` sorts wells by layer and reads Ohio's quarterly production, `playout.py` writes `marcellus.json` and `utica.json`.
4. Porosity: `las.py` (digital logs), `por.py`, `por2.py`, `porjson.py`; scans by `tools/logs/`.
5. Test: `node tools/us/lookback.mjs`.
