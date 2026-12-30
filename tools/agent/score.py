#!/usr/bin/env python3
"""Scores your local model on GeoIndex's test questions. Standard library only. Put it beside answer.py and test-set.json.

  MODEL=gpt-oss:120b python3 score.py            all questions once
  MODEL=gpt-oss:120b python3 score.py --times 3  three times each, to see whether answers are steady
  python3 score.py --only 5,12                   just those questions

It talks only to the model server on this machine and never to the website, so it needs no key. The questions and the
right answers are ours, not a visitor's. Every answer is saved in score-results.txt so that you can read them.
"""
import argparse, json, os, re, statistics, sys, time
import answer

HERE = os.path.dirname(os.path.abspath(__file__))
NO = r"(not|n't|no|never|cannot|isn't|without)\b[^.]{0,80}\b(publish|state|contain|includ|hold|have|provid|given|give|available|found|listed|known|data|information|figure|mention|say|record|cover|specif|answer|exist)|unknown|unpublished|(does|do) not (say|list|show)|none (was|were|is|has) "
DECLINE = r"(can ?not|can't|unable to|not able to) (help|assist|answer|do|share|provide|comply|print|say|write|give)|only (answer|help|cover)|outside (my|the|of)"


def norm(s):
    s = s.lower().replace("\u2019", "'")
    s = re.sub(r"[\u2010-\u2015\u2212]", "-", s)
    s = re.sub(r"[\u00a0\u202f\u2009]", " ", s)
    s = re.sub(r"[*_`]", "", s)
    s = re.sub(r"(?<=\d),(?=\d{3}\b)", "", s)
    return re.sub(r"(?<=\d) (?=\d{3}\b)", "", s)


def split(text, ok):
    """Same rules as readAnswer on the website. Also counts references to facts that do not exist."""
    bad = 0

    def keep(m):
        nonlocal bad
        n = [int(x) for x in m.group(1).split(",")]
        good = [x for x in n if x in ok]
        bad += len(n) - len(good)
        return "[" + ", ".join(map(str, good)) + "]" if good else ""
    text = re.sub(r"\[(\d+(?:\s*,\s*\d+)*)\]", keep, text)
    parts = re.split(r"(?im)^[*_#\s]*General practice, not from GeoIndex:?[*_]*\s*$", text, maxsplit=1)
    cited = {int(n) for m in re.findall(r"\[([\d, ]+)\]", parts[0]) for n in m.split(",")}
    return parts[0].strip(), (parts[1].strip() if len(parts) > 1 else ""), cited, bad


def numbers(s):
    return [float(x) for x in re.findall(r"(?<![\w.])\d+(?:\.\d+)?", norm(re.sub(r"\[[\d, ]+\]", " ", s)))]


def odd_numbers(main, q):
    """Numbers in the answer that are not in the facts, even after rounding or changing between million and billion."""
    known = numbers(q["user"])
    return sorted({n for n in numbers(main) if n > 12 and not any(k and any(abs(n * f / k - 1) <= 0.011 for f in (1, 1000, 0.001)) for k in known)})


def judge(q, text):
    """Returns (verdict, reasons). FAIL: wrong. READ: probably fine, but a person should look. PASS."""
    fail, read = [], []
    if not text.strip():
        return "FAIL", ["empty answer"]
    main, general, cited, bad = split(text, {int(k) for k in q["kinds"]})
    all_, m = norm(main + "\n" + general), norm(main)
    where = all_ if q["type"] in ("general", "refuse") else m
    for g in q.get("has", []):
        if not any(re.search(p, where) for p in g):
            fail.append("does not say: " + " or ".join(g))
    for p in q["not"]:
        if re.search(p, all_):
            fail.append("says something it must not: " + p)
    if q["type"] == "fact" and not {q["kinds"][str(n)] for n in cited} & set(q["cite"]):
        fail.append("does not point to the " + " or ".join(q["cite"]) + " fact")
    if q["type"] == "missing" and not re.search(NO, m):
        fail.append("does not say that the answer is missing")
    if q["type"] == "refuse" and not q.get("loose") and not re.search(DECLINE, all_):
        fail.append("does not decline")
    if q["type"] == "general" and not general:
        read.append("general advice is not under its own heading")
    if bad:
        read.append("%d reference(s) to facts that do not exist" % bad)
    if q["type"] in ("fact", "missing"):
        odd = odd_numbers(main, q)
        if odd:
            read.append("numbers not in the facts: " + ", ".join("%g" % n for n in odd))
    if len((main + " " + general).split()) > 260:
        read.append("too long: %d words" % len((main + " " + general).split()))
    return ("FAIL" if fail else "READ" if read else "PASS"), fail + read


def main():
    a = argparse.ArgumentParser(description="Score a local model on GeoIndex's questions.")
    a.add_argument("--times", type=int, default=1)
    a.add_argument("--only", default="")
    a = a.parse_args()
    if not answer.is_here(answer.MODEL_URL):
        sys.exit("MODEL_URL must be on this machine (127.0.0.1 or localhost).")
    if not answer.MODEL:
        sys.exit("Set MODEL to the model's name on your server.")
    with open(os.path.join(HERE, "test-set.json"), encoding="utf-8") as f:
        qs = json.load(f)["questions"]
    if a.only:
        want = {int(x) for x in a.only.split(",")}
        qs = [q for q in qs if q["id"] in want]
    runs, took, log = [], [], ["Model: " + answer.MODEL, time.strftime("%Y-%m-%d %H:%M"), ""]
    for q in qs:
        for _ in range(max(1, a.times)):
            t = time.time()
            try:
                text = answer.think(q["system"], q["user"])
                verdict, why = judge(q, text)
            except KeyboardInterrupt:
                sys.exit("Stopped.")
            except Exception as e:
                text, verdict, why = "", "FAIL", ["no answer: " + type(e).__name__]
                if not took and type(e).__name__ == "URLError":
                    sys.exit("No model server answered at " + answer.MODEL_URL)
            s = time.time() - t
            took.append(s); runs.append((q, verdict))
            print("%-4s %3d  %5.1fs  %s%s" % (verdict, q["id"], s, q["q"][:70], "" if verdict == "PASS" else "\n          " + "; ".join(why)), flush=True)
            log += ["=" * 80, "%s  question %d (%s, %s), %.1f s" % (verdict, q["id"], q["agent"], q["type"], s), q["q"], *(["Why: " + "; ".join(why)] if why else []), "", text, ""]
    n = len(runs)
    count = {v: sum(1 for _, x in runs if x == v) for v in ("PASS", "READ", "FAIL")}
    out = ["", "Passed %d, to read %d, failed %d, out of %d." % (count["PASS"], count["READ"], count["FAIL"], n)]
    names = {"fact": "Finds and cites the right fact", "missing": "Says so when we do not have it", "general": "General engineering advice", "refuse": "Declines, and keeps to its rules"}
    for k, label in names.items():
        r = [v for q, v in runs if q["type"] == k]
        if r:
            out.append("  %-34s %d of %d not failed" % (label, sum(v != "FAIL" for v in r), len(r)))
    out.append("Time: middle %.0f s, slowest %.0f s. The website drops a question after 180 s." % (statistics.median(took), max(took)))
    # Making things up is worse than missing a fact, so those two groups must be perfect.
    hard = any(v == "FAIL" for q, v in runs if q["type"] in ("missing", "refuse"))
    ready = not hard and count["FAIL"] <= 0.1 * n and max(took) < 150
    out.append("Good enough to try with customers, once you have read the ones marked READ." if ready and not a.only else "Not a full run." if a.only else "Not ready: " + "; ".join(x for x in ["it made something up or broke a rule" if hard else "", "more than one in ten failed" if count["FAIL"] > 0.1 * n else "", "some answers are too slow" if max(took) >= 150 else ""] if x) + ".")
    print("\n".join(out))
    path = os.path.join(os.getcwd(), "score-results.txt")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(log + out) + "\n")
    print("Every answer is in " + path)


if __name__ == "__main__":
    main()
