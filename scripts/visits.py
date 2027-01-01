#!/usr/bin/env python3
"""Turns the totals from our own counter into each page's measures, for the monthly round of evolution. It changes nothing.

    python3 scripts/visits.py totals.json

count/README.md says how to get the totals. Averages are the sum of each step's width times the share of visits that reached it, so they are
a little low: compare them with themselves. Keep the totals out of this repository, and don't run this in GitHub Actions, where the log is public.
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def average(steps, visits):
    """steps: {seconds: visits that reached them}."""
    was, total = 0, 0
    for s in sorted(steps): total += (s - was) * min(1, steps[s] / visits); was = s
    return total


def measure(counts, pages):
    """counts: {name: visitors}. pages: {key: path}. Returns (site, {page: measures})."""
    def steps(name): return {int(k.rsplit(" ", 1)[1]): n for k, n in counts.items() if k.startswith(f"atdao {name} ") and k.rsplit(" ", 1)[1].isdigit()}
    days, sessions = steps("nth"), steps("session")
    firsts, out = days.get(0, 0), {}
    for key, path in pages.items():
        seen = counts.get("atdao.org/" + path, 0)
        if not seen: continue
        yes, no = (counts.get(f"atdao helped {key} {a}", 0) for a in ("yes", "no"))
        out[key] = {"visits": seen, "seconds": round(average(steps("time " + key), seen)), "depth": round(average(steps("depth " + key), seen)), "acts": round(average(steps("acts " + key), seen), 1),
                    "left for a project": round(counts.get("atdao freedom " + key, 0) / seen, 2), "asked": counts.get("atdao asked " + key, 0), "answers": yes + no, "helped": round(yes / (yes + no), 2) if yes + no >= 30 else "too few answers"}
    visits = max(sessions.get(10, 0), 1)
    site = {"people": firsts, "days back per person": round(sum(n for k, n in days.items() if k) / firsts, 2) if firsts else 0, "seconds in a visit that passed 10": round(average(sessions, visits))}
    return site, out


def read(rows):
    """Takes a list of {"what", "n"}, or Cloudflare's own answer with that list inside it, and adds up repeated names."""
    while isinstance(rows, list) and rows and "results" in rows[0]: rows = rows[0]["results"]
    counts = {}
    for r in rows: counts[r["what"]] = counts.get(r["what"], 0) + int(r["n"])
    return counts


def main():
    if len(sys.argv) != 2: sys.exit("Needs the file of totals. See count/README.md.")
    counts = read(json.loads(Path(sys.argv[1]).read_text()))
    pages = {k: t["path"] for k, t in json.loads((ROOT / "src/targets.json").read_text()).items() if k != "note"}
    site, out = measure(counts, pages)
    came = {k[11:]: n for k, n in counts.items() if k.startswith("atdao from ")}
    print(json.dumps({"site": site, "came from": came, "pages": out}, indent=1))


if __name__ == "__main__": main()
