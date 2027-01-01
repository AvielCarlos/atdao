#!/usr/bin/env python3
"""Ranks the websites in src/top-catalog.json for the world, for each country and for the topic of each chakra
(src/top-topics.json), and writes src/top-websites.json for /top-websites/.

Two sources. With a DataForSEO login, and "live": true in src/top-words.json, it uses Google search counts (scripts/google_counts.py), which Google renews once a month.
Without one it uses how often people open each site's Wikipedia article: Wikimedia's daily page views by country (public domain).
Once the list is from Google it stays from Google: a missing login stops the update instead of changing what is measured.
  python3 scripts/top_websites.py                makes a new list when there are new numbers
  python3 scripts/top_websites.py --force        makes a new one now
  python3 scripts/top_websites.py --try CA,FR    shows the Google ranking for the world and a few countries, and saves nothing
If anything looks wrong it stops before writing, so the last good list stays."""
import json, os, re, sys, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path
from statistics import median

import google_counts as google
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
    return lists | by_topic(topics, total), {c: names[c] for c in lists if c in names}

def by_topic(topics, score):
    """The ten of each topic, and the first three of each form inside it."""
    lists = {"topic:" + t["id"]: best({q: n for q, n in score.items() if q in t["sites"]}) for t in topics}
    for t in topics:
        for f in t.get("forms", []): lists[f"topic:{t['id']}:{f['name']}"] = best({q: n for q, n in score.items() if q in f["sites"]})[:3]
    return {k: v for k, v in lists.items() if v}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "website-leaderboard/1.0 (generic client)"}), timeout=90)

def best(score): return sorted(([q, n] for q, n in score.items() if n), key=lambda x: (-x[1], x[0]))[:TOP]

def from_google(cat, topics, last, only=None):
    found, names = google.counts(cat["sites"], last, only); world = found.pop("world")
    lists = {c: best(x) for c, x in found.items() if len(x) >= TOP}
    lists["world"] = best(world)
    return lists | by_topic(topics, world), {c: names[c] for c in lists if c in names}

def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else None; force, use = "--force" in sys.argv, google.ready() and google.live()
    cat, topics = json.loads((ROOT / "src/top-catalog.json").read_text()), load_topics()
    if "--try" in sys.argv:
        lists, names = from_google(cat, topics, google.month()[1], sys.argv[sys.argv.index("--try") + 1].split(","))
        for c, rows in lists.items(): print(f"{names.get(c, c)}: " + ", ".join(f"{cat['sites'][q][0]} {n:,}" for q, n in rows))
        return
    if use:
        first, last = google.month()
        if old and old.get("source") == "google" and old["to"] == last and not force: return print("Google has no newer month yet.")
        lists, names = from_google(cat, topics, last)
    elif old and old.get("source") == "google": sys.exit("The list is from Google, but the DataForSEO login is missing or \"live\" is off")
    else:
        if old and not force and (date.today() - date.fromisoformat(old["updated"])).days < 13: return print("The list is still fresh.")
        ids = set(cat["sites"]) | set(cat["same"])
        days = sorted(set(re.findall(r'href="(\d{4}-\d\d-\d\d)\.tsv"', get(BASE).read().decode())))[-DAYS:]
        if len(days) < DAYS or (date.today() - date.fromisoformat(days[-1])).days > 10: sys.exit(f"The source is behind: last day {days[-1] if days else 'none'}")
        def one(day):
            rows = (l.decode().rstrip("\n").split("\t") for l in get(f"{BASE}{day}.tsv"))
            return day, [r for r in rows if len(r) == 7 and r[5] in ids]
        with ThreadPoolExecutor(4) as pool: rows = dict(pool.map(one, days))
        lists, names = rank(rows, cat["same"], cat["sites"], topics); first, last = days[0], days[-1]
    source = "google" if use else "wikipedia"
    if old and old.get("source", "wikipedia") != source: old = None                # a different measure, so nothing to compare with
    if len(lists["world"]) < TOP or len(names) < 25: sys.exit(f"Too little data: {len(names)} countries")
    if old and len(names) < .6 * len(old["names"]): sys.exit(f"Countries fell from {len(old['names'])} to {len(names)}")
    for t in topics:
        if len(lists.get("topic:" + t["id"], [])) < LEAST: sys.exit(f"Too few sites for {t['name']}")
    for code, rows in lists.items():
        was = {x[0]: i for i, x in enumerate(old["lists"].get(code, []), 1)} if old else {}
        for x in rows: x.append(was.get(x[0]))
    used = {x[0] for rows in lists.values() for x in rows}
    OUT.write_text(json.dumps({"note": "Built by scripts/top_websites.py. Don't edit by hand.", "source": source, "updated": date.today().isoformat(), "from": first, "to": last, "before": old["to"] if old else None,
        "names": dict(sorted(names.items())), "sites": {k: v for k, v in cat["sites"].items() if k in used}, "lists": dict(sorted(lists.items()))}, ensure_ascii=False, separators=(",", ":")).replace('"lists":', '\n"lists":').replace('],"', '],\n"') + "\n")
    print(f"{len(names)} countries, {first} to {last}; first in the world: " + ", ".join(cat["sites"][x[0]][0] for x in lists["world"]))

if __name__ == "__main__": main()
