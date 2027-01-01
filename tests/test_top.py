#!/usr/bin/env python3
"""Checks how websites are ranked, and that the lists, topics and logos fit together."""
import json, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(R / "scripts"))
from top_websites import rank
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

D, C, T = (json.loads((R / f"src/{f}.json").read_text()) for f in ("top-websites", "top-catalog", "top-topics"))
for code, rows in D["lists"].items():
    ok(3 <= len(rows) <= 10 and [x[1] for x in rows] == sorted((x[1] for x in rows), reverse=True), f"{code}: length or order")
    ok(all(x[0] in D["sites"] for x in rows), f"{code}: a site has no name")
for q, s in D["sites"].items(): ok(not s[3] or (R / f"assets/logos/{q}.webp").exists(), f"{s[0]}: logo missing")
for t in T["topics"]:
    ok(all(q in C["sites"] for q in t["sites"]), f"{t['name']}: a site is not in the catalogue"); ok("topic:" + t["id"] in D["lists"], f"{t['name']}: no list")
print("\n".join(bad) or f"ok: {len(D['lists'])} lists"); sys.exit(bool(bad))
