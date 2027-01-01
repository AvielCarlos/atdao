#!/usr/bin/env python3
"""Reads the visit totals from GoatCounter and prints each page's measures, for the monthly round of evolution. It changes nothing.

    GOATCOUNTER_TOKEN=... python3 scripts/visits.py [days, 28 if left out]

Averages are the sum of each step's width times the share of visits that reached it, so they are a little low: compare them with themselves.
The token is made in GoatCounter under the user menu, API, with permission to read statistics only. Never put it in this repository, and don't
run this in GitHub Actions, where the log is public.
"""
import json, os, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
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


def main():
    token, name = os.environ.get("GOATCOUNTER_TOKEN"), os.environ.get("GOATCOUNTER_SITE") or json.loads((ROOT / "src/measure.json").read_text())["site"]
    if not (token and name): sys.exit("Needs GOATCOUNTER_TOKEN, and a site in src/measure.json.")
    end = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0); start = end - timedelta(days=int(sys.argv[1]) if len(sys.argv) > 1 else 28)
    counts, done, stamp = {}, [], lambda t: t.strftime("%Y-%m-%dT%H:%M:%SZ")
    while True:
        q = urllib.parse.urlencode([("start", stamp(start)), ("end", stamp(end)), ("limit", 100)] + [("exclude_paths", i) for i in done])
        req = urllib.request.Request(f"https://{name}.goatcounter.com/api/v0/stats/hits?{q}", headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as r: got = json.load(r)
        for h in got["hits"]: counts[h["path"]] = counts.get(h["path"], 0) + h["count"]; done.append(h["path_id"])
        if not got.get("more") or not got["hits"]: break
    pages = {k: t["path"] for k, t in json.loads((ROOT / "src/targets.json").read_text()).items() if k != "note"}
    site, out = measure(counts, pages)
    print(json.dumps({"from": stamp(start), "to": stamp(end), "site": site, "pages": out}, indent=1))


if __name__ == "__main__": main()
