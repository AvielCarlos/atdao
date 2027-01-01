#!/usr/bin/env python3
"""Ranks the websites in src/top-catalog.json by how often people look them up on Wikipedia, for the world and
for each country, and for the topic of each chakra (src/top-topics.json), and writes src/top-websites.json for /top-websites/.

Source: Wikimedia's daily page views by country (public domain, CC0). Wikimedia adds a little noise, hides small
counts and leaves some countries out to protect readers.
  python3 scripts/top_websites.py            does nothing if the list is under 13 days old
  python3 scripts/top_websites.py --force    makes a new one now
If anything looks wrong it stops before writing, so the last good list stays."""
import json, os, re, sys, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path
from statistics import median

from topics import topics as load_topics

ROOT = Path(__file__).resolve().parent.parent
OUT, BASE = Path(os.environ.get("TOP_DATA", ROOT / "src/top-websites.json")), "https://analytics.wikimedia.org/published/datasets/country_project_page/"
DAYS, SEEN, SPIKE, TOP, LEAST = 28, 7, 3, 10, 3      # days counted; days a site must appear in a country; most one day counts, in medians; list length; shortest list

def rank(days, same, sites, topics=()):
    """days: {day: rows}. Returns {code: [[id, count]…]} and {code: name}. One busy day can't lift a site by itself."""
    seen, names, world = defaultdict(lambda: defaultdict(Counter)), {}, defaultdict(Counter)
    level = lambda d: round(sum(min(v, SPIKE * median(d.values())) for v in d.values()))
    best = lambda score: sorted(([q, n] for q, n in score.items()), key=lambda x: (-x[1], x[0]))[:TOP]
    for day, rows in days.items():
        for r in rows:
            q = same.get(r[5], r[5])
            if q in sites: seen[r[1]][q][day] += int(r[6]); world[q][day] += int(r[6]); names[r[1]] = r[0]
    lists = {}
    for code, found in seen.items():
        score = {q: level(d) for q, d in found.items() if len(d) >= SEEN}
        if len(score) >= LEAST: lists[code] = best(score)
    total = {q: level(d) for q, d in world.items() if len(d) >= SEEN}
    lists["world"] = best(total)
    for t in topics: lists["topic:" + t["id"]] = best({q: n for q, n in total.items() if q in t["sites"]})
    return lists, {c: names[c] for c in lists if c in names}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "website-leaderboard/1.0 (generic client)"}), timeout=90)

def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else None
    if old and "--force" not in sys.argv and (date.today() - date.fromisoformat(old["updated"])).days < 13: return print("The list is still fresh.")
    cat = json.loads((ROOT / "src/top-catalog.json").read_text()); ids = set(cat["sites"]) | set(cat["same"])
    days = sorted(set(re.findall(r'href="(\d{4}-\d\d-\d\d)\.tsv"', get(BASE).read().decode())))[-DAYS:]
    if len(days) < DAYS or (date.today() - date.fromisoformat(days[-1])).days > 10: sys.exit(f"The source is behind: last day {days[-1] if days else 'none'}")
    def one(day):
        rows = (l.decode().rstrip("\n").split("\t") for l in get(f"{BASE}{day}.tsv"))
        return day, [r for r in rows if len(r) == 7 and r[5] in ids]
    with ThreadPoolExecutor(4) as pool: rows = dict(pool.map(one, days))
    topics = load_topics()
    lists, names = rank(rows, cat["same"], cat["sites"], topics)
    if len(lists["world"]) < TOP or len(names) < 25: sys.exit(f"Too little data: {len(names)} countries")
    if old and len(names) < .6 * len(old["names"]): sys.exit(f"Countries fell from {len(old['names'])} to {len(names)}")
    for t in topics:
        if len(lists["topic:" + t["id"]]) < LEAST: sys.exit(f"Too few sites for {t['name']}")
    for code, rows in lists.items():
        was = {x[0]: i for i, x in enumerate(old["lists"].get(code, []), 1)} if old else {}
        for x in rows: x.append(was.get(x[0]))
    used = {x[0] for rows in lists.values() for x in rows}
    OUT.write_text(json.dumps({"note": "Built by scripts/top_websites.py. Don't edit by hand.", "updated": date.today().isoformat(), "from": days[0], "to": days[-1], "before": old["to"] if old else None,
        "names": dict(sorted(names.items())), "sites": {k: v for k, v in cat["sites"].items() if k in used}, "lists": dict(sorted(lists.items()))}, ensure_ascii=False, separators=(",", ":")).replace('"lists":', '\n"lists":').replace('],"', '],\n"') + "\n")
    print(f"{len(names)} countries, {days[0]} to {days[-1]}; first in the world: " + ", ".join(cat["sites"][x[0]][0] for x in lists["world"]))

if __name__ == "__main__": main()
