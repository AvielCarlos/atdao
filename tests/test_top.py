#!/usr/bin/env python3
"""Checks how websites are ranked, and that the lists, topics and logos fit together."""
import json, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
from top_websites import rank
import topics
bad = []
def ok(c, m):
    if not c: bad.append(m)

row = lambda c, q, n: [c.title(), c, "en.wikipedia", "1", q, q, str(n)]
days = {d: [row("AA", "Q1", 100), row("AA", "Q2", 90), row("AA", "Q3", 10), row("BB", "Q1", 50), row("AA", "Q9", 999)] for d in range(10)}
days[3] = days[3] + [row("AA", "Q3", 50000)]                     # one wild day
days[4] = days[4] + [row("AA", "Q4", 50000)]                     # seen once only
days[5] = [row("AA", "Q1b", 100) if r[5] == "Q1" and r[1] == "AA" else r for r in days[5]]
lists, names = rank(days, {"Q1b": "Q1"}, {"Q1", "Q2", "Q3", "Q4"}, [{"id": "t", "sites": ["Q3", "Q2"]}])
ok([q for q, _ in lists["AA"]] == ["Q1", "Q2", "Q3"], "order, a wild day, a site seen once, or a site outside the catalogue")
ok(lists["AA"][0][1] == 1000, "a second article was not added to the first")
ok("BB" not in lists and names == {"AA": "Aa"}, "a country with one site should not get a list")
ok(lists["world"][0] == ["Q1", 1500], "the world is not the sum of the countries")
ok([q for q, _ in lists["topic:t"]] == ["Q2", "Q3"], "a topic list holds other sites or the wrong order")

# Google counts, with a stand-in for the paid service
import os, tempfile
import google_counts as g
ok(g.add_up([{"keyword": "A", "monthly_searches": [{"year": 2026, "month": 12, "search_volume": 50}, {"year": 2026, "month": 11, "search_volume": 9}]},
             {"keyword": "a.com", "monthly_searches": [{"year": 2026, "month": 12, "search_volume": 50}, {"year": 2026, "month": 11, "search_volume": 9}]},
             {"keyword": "aa", "monthly_searches": [{"year": 2026, "month": 12, "search_volume": 7}]}, {"keyword": "b", "monthly_searches": None},
             {"keyword": "old", "monthly_searches": [{"year": 2026, "month": 11, "search_volume": 99}]}], {"a": "Q1", "a.com": "Q1", "aa": "Q1", "b": "Q2", "old": "Q3"}, (2026, 12)) == {"Q1": 57}, "Google counts: the same history counted twice, or an old month counted")
posted, asked = [], []
def fake(path, body=None):
    if path == "locations": return [{"result": [{"country_iso_code": c, "location_code": n, "location_name": c * 2, "location_type": "Country"} for n, c in enumerate(("JP", "CA"), 1)] + [{"country_iso_code": "CA", "location_code": 9, "location_name": "Town", "location_type": "City"}]}]
    if body: posted.extend(body); return [{"status_code": 20100, "id": t["tag"], "cost": .06} for t in body]
    c = path.split("/")[-1]; asked.append(c)
    if c == "CA" and asked.count("CA") == 1: return [{"status_code": 40602, "status_message": "Task In Queue."}]
    return [{"status_code": 20000, "result": [{"keyword": k, "monthly_searches": [{"year": 2026, "month": 12, "search_volume": n}]} for k, n in (("yahoo", 5), ("youtube", 100))]}]
g.call, g.time.sleep, g.PENDING = fake, lambda s: None, Path(tempfile.mkdtemp()) / "p.json"
sites = json.loads((R / "src/top-catalog.json").read_text())["sites"]
found, names = g.counts(sites, "2026-12-31")
ok(found["CA"] == {"Q37093": 5, "Q866": 100} and found["JP"] == {"Q1146428": 5, "Q866": 100} and set(names) == {"CA", "JP"}, f"Google counts: wrong site or country {found}")
ok(len(posted) == 3 and "location_code" not in posted[0], "Google counts: wrong tasks")
g.counts(sites, "2026-12-31"); ok(len(posted) == 3, "Google counts: paid twice for the same month")
ok(len(g.words(sites)) <= 1000, "too many search words")

D, C = (json.loads((R / f"src/{f}.json").read_text()) for f in ("top-websites", "top-catalog"))
for code, rows in D["lists"].items():
    ok((1 if code.count(":") > 1 else 3) <= len(rows) <= 10 and [x[1] for x in rows] == sorted((x[1] for x in rows), reverse=True), f"{code}: length or order")
    ok(all(x[0] in D["sites"] for x in rows), f"{code}: a site has no name")
for q, s in D["sites"].items(): ok(not s[3] or (R / f"assets/logos/{q}.webp").exists(), f"{s[0]}: logo missing")
for t in topics.topics():
    ok(all(q in C["sites"] for q in t["sites"]), f"{t['name']}: a site is not in the catalogue"); ok("topic:" + t["id"] in D["lists"], f"{t['name']}: no list")
L = json.loads((R / "src/top-links.json").read_text()); hosts = {x[1].split("/")[0] for x in C["sites"].values()}
ok(set(L["www"]) | set(L["unlinked"]) <= hosts, "links: an address that is not in the catalogue")
ok(not set(L["left_out"]) & (hosts | {x[1].split("/")[0] for x in D["sites"].values()}), "an adult or betting site is in the catalogue or on a list")
import re
for page in (R / "top-websites").rglob("index.html"):
    text = page.read_text(); part = "".join(re.findall(r'<ol class="(?:steps3|ranks)".*?</ol>', text, re.S)); names_ = re.findall(r"<b>(?:<a href=\"(.*?)\">)?([^<]+)", part)
    ok(len(names_) == 10 and all(h.startswith("https://") or any(x[1].split("/")[0] in L["unlinked"] for x in D["sites"].values() if x[0] == n) for h, n in names_), f"{page.parent.name}: a name has no link")
    ok(not any(f'//{w}{h}' in text for h in L["unlinked"] for w in ("", "www.")), f"{page.parent.name}: links to a site it should not")
print("\n".join(bad) or f"ok: {len(D['lists'])} lists"); sys.exit(bool(bad))
