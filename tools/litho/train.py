"""Trains the rock-type forest and scores it on 20 wells it never saw. Writes public/litho.bin and src/data/litho-score.json.
Usage: python3 tools/litho/train.py FOLDER [cv|final]    FOLDER: train.csv, leaderboard_test_features.csv, leaderboard_test_target.csv, hidden_test.csv
Data: FORCE 2020 (Bormann, Aursand, Dilib, Dischington, Manral), https://doi.org/10.5281/zenodo.4351156, CC BY 4.0; logs from the Norwegian government, NLOD 2.0.
No location, depth or formation name is used, so the model cannot lean on knowing it is in Norway."""
import sys, json, struct, numpy as np, pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupKFold
from sklearn.metrics import f1_score, confusion_matrix
F, MODE = sys.argv[1], (sys.argv + ["cv"])[2]
CLASSES = ["Shale", "Sandstone", "Shaly sandstone", "Limestone, chalk or dolomite", "Marl", "Salt or anhydrite", "Coal", "Volcanic ash (tuff)"]
MAP = {65000: 0, 30000: 1, 65030: 2, 70000: 3, 70032: 3, 74000: 3, 80000: 4, 86000: 5, 88000: 5, 90000: 6, 99000: 7}  # 93000, basement: too few to learn
CURVES = ["GR", "RHOB", "NPHI", "DTC", "RDEP", "PEF"]
OK = dict(GR=(0, 400), RHOB=(1.0, 3.3), NPHI=(-0.15, 0.9), DTC=(30, 220), RDEP=(0.02, 5000), PEF=(0.5, 15))  # outside this a reading is treated as missing
MISS = -99.0
NAMES = CURVES + ["GR 2 m", "RHOB 2 m", "NPHI 2 m", "DTC 2 m", "GR in its own well", "GR up and down 2 m"]
def features(w):  # one well, sorted by depth. src/lib/litho.js does exactly the same sums.
    z = w.DEPTH_MD.values.astype(float); x = {}
    for c in CURVES:
        v = w[c].values.astype(float) if c in w else np.full(len(w), np.nan); lo, hi = OK[c]; x[c] = np.where((v >= lo) & (v <= hi), v, np.nan)
    x["RDEP"] = np.log10(x["RDEP"])
    a, b = np.searchsorted(z, z - 1.0, "left"), np.searchsorted(z, z + 1.0, "right")
    def mean(v):
        g = np.isfinite(v); s, n = np.r_[0, np.cumsum(np.where(g, v, 0))], np.r_[0, np.cumsum(g)]; k = n[b] - n[a]
        with np.errstate(all="ignore"): return np.where(k > 0, (s[b] - s[a]) / np.maximum(k, 1), np.nan)
    gr = np.sort(x["GR"][np.isfinite(x["GR"])]); p = (lambda q: gr[int(q * (len(gr) - 1))]) if len(gr) else (lambda q: np.nan)
    lo, hi = p(.05), p(.95); m = mean(x["GR"]); sq = mean(x["GR"] ** 2)
    cols = [x[c] for c in CURVES] + [m] + [mean(x[c]) for c in ("RHOB", "NPHI", "DTC")] + [(x["GR"] - lo) / max(hi - lo, 1), np.sqrt(np.maximum(sq - m * m, 0))]
    return np.nan_to_num(np.column_stack(cols), nan=MISS).astype(np.float32)
def load(d):
    d = d[d.FORCE_2020_LITHOFACIES_LITHOLOGY.isin(MAP)]; X, y, g = [], [], []
    for n, w in d.groupby("WELL"):
        w = w.sort_values("DEPTH_MD"); X.append(features(w)); y.append(w.FORCE_2020_LITHOFACIES_LITHOLOGY.map(MAP).values); g += [n] * len(w)
    return np.vstack(X), np.concatenate(y), np.array(g)
rd = lambda f: pd.read_csv(F + "/" + f, sep=";")
X, y, g = load(rd("train.csv")); print("train", X.shape, len(set(g)), "wells")
def forest(trees, leaves, power, seed=1):
    n = np.bincount(y, minlength=8); return RandomForestClassifier(trees, max_leaf_nodes=leaves, max_features=4, min_samples_leaf=5, class_weight={i: (n.max() / max(n[i], 1)) ** power for i in range(8)}, n_jobs=2, random_state=seed)
def hide(X, rng):  # a second copy with some curves blanked, so the forest learns to cope when a customer lacks them
    X = X.copy(); pair = {1: 7, 2: 8, 3: 9, 4: None, 5: None}; pick = rng.random((len(X), 6)) < 0.35
    for c, m in pair.items():
        X[pick[:, c], c] = MISS
        if m: X[pick[:, c], m] = MISS
    return X
def fit(tr, trees, leaves, power, seed=1):
    s = tr[::5]; rng = np.random.default_rng(seed); return forest(trees, leaves, power, seed).fit(np.vstack([X[s], hide(X[s], rng)]), np.r_[y[s], y[s]])
def score(p, t): return round((p == t).mean(), 4), round(f1_score(t, p, average="macro", labels=range(8), zero_division=0), 4)
if MODE == "cv":
    for leaves, power in ((300, 0.0), (300, 0.35), (1200, 0.35), (1200, 0.6)):
        r = []
        for tr, te in GroupKFold(3).split(X, y, g): m = fit(tr, 24, leaves, power); r.append(score(m.predict(X[te][::3]), y[te][::3]))
        print(leaves, power, np.mean(r, 0).round(4), flush=True)
else:
    t = rd("leaderboard_test_features.csv").merge(rd("leaderboard_test_target.csv"), on=["WELL", "DEPTH_MD"]); U, v, w = load(pd.concat([t, rd("hidden_test.csv")]))
    trees, leaves, power = 40, int(sys.argv[3]), float(sys.argv[4]); m = fit(np.arange(len(X)), trees, leaves, power)
    P = m.predict_proba(U); p = P.argmax(1); acc, f1 = score(p, v); c = confusion_matrix(v, p, labels=range(8)); top = P.max(1)
    per = {k: round(float((p[w == k] == v[w == k]).mean()), 3) for k in sorted(set(w))}
    out = dict(wells_trained=len(set(g)), wells_tested=len(per), points_tested=len(v), accuracy=acc, macro_f1=f1, all_shale=round(float((v == 0).mean()), 4), worst_well=min(per.values()), best_well=max(per.values()), classes=CLASSES,
        found=[round(float(c[i, i] / max(c[i].sum(), 1)), 3) for i in range(8)], right=[round(float(c[i, i] / max(c[:, i].sum(), 1)), 3) for i in range(8)], share=[round(float(c[i].sum() / c.sum()), 4) for i in range(8)],
        sure=[dict(at=s, share=round(float((top >= s).mean()), 3), accuracy=round(float((p == v)[top >= s].mean()), 3)) for s in (0.4, 0.5, 0.6, 0.7, 0.8)], importance=dict(zip(NAMES, m.feature_importances_.round(3).tolist())),
        without={n: score(m.predict(np.where(np.isin(np.arange(12), k)[None, :], MISS, U).astype(np.float32)), v)[0] for n, k in dict(density=[1, 7], neutron=[2, 8], sonic=[3, 9], resistivity=[4], photoelectric=[5]).items()})
    print(json.dumps(out, indent=1)); print(c)
    json.dump(out, open("src/data/litho-score.json", "w"), indent=1)
    # litho.bin: "RF1", then counts, then per tree: feature (255 = leaf), threshold, left child; right child = left + 1 is not true in scikit-learn, so both are kept. Leaves hold 8 shares out of 255.
    b = bytearray(b"RF1\0") + struct.pack("<HHH", trees, len(NAMES), 8)
    for e in m.estimators_:
        T = e.tree_; n = T.node_count; leaf = T.children_left < 0; li = np.cumsum(leaf) - 1; val = T.value[:, 0, :]; val = val / val.sum(1, keepdims=True)
        b += struct.pack("<HH", n, int(leaf.sum())); b += np.where(leaf, 255, T.feature).astype(np.uint8).tobytes(); b += T.threshold.astype("<f4").tobytes(); b += np.where(leaf, li, T.children_left).astype("<u2").tobytes(); b += np.where(leaf, 0, T.children_right).astype("<u2").tobytes(); b += np.rint(val[leaf] * 255).astype(np.uint8).tobytes()
    open("public/litho.bin", "wb").write(b); print("litho.bin", len(b))
    # check values for the JavaScript copy: a stretch of a test well, with a gap
    q = rd("hidden_test.csv"); q = q[q.WELL == sorted(q.WELL.unique())[0]].iloc[3000:3400].copy(); q.loc[q.index[100:140], "NPHI"] = np.nan
    f = features(q); pr = m.predict_proba(f); json.dump(dict(depth=q.DEPTH_MD.round(4).tolist(), curves={c: [None if not np.isfinite(x) else round(float(x), 5) for x in q[c]] for c in CURVES}, features=f[::25].round(4).tolist(), probs=pr[::25].round(3).tolist(), classes=pr.argmax(1).tolist()), open("tests/litho-check.json", "w"))
