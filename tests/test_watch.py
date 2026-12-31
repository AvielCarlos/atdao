#!/usr/bin/env python3
"""Checks what the site watch changes by itself and what it leaves for a person."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from watch_sites import OFFLINE_AFTER, REMOVE_AFTER, step

S = {"id": "aventi", "name": "Aventi", "url": "https://aventi.app/"}
base = {"title": "Aventi: Events in Victoria", "description": "Old words"}
ok = lambda **k: ("ok", k.get("moved"), k.get("title", base["title"]), k.get("desc", base["description"]))

assert step(S, base, ok()) == (base, None, [])
n, u, a = step(S, base, ok(title="Aventi: What’s on tonight")); assert n["title"].endswith("tonight") and not a
for bad in ("Domain for sale", "Aventi 404 not found", "Buy pills", "Aventi http://x.example", "Aventi " + "x" * 90):
    n, u, a = step(S, base, ok(title=bad)); assert n["title"] == base["title"] and len(a) == 1, bad
    assert step(S, n, ok(title=bad))[2] == [], "asks only once"
n, u, a = step(S, base, ok(desc="New words")); assert len(a) == 1 and step(S, n, ok(desc="New words"))[2] == []
assert step(S, {}, ok())[2] == [], "the first look sets the starting point"

n = base
for i in range(1, REMOVE_AFTER + 1):
    n, u, a = step(S, n, ("down", None, "", "")); assert bool(n.get("offline")) == (i >= OFFLINE_AFTER) and len(a) == (i == REMOVE_AFTER)
assert step(S, n, ("unknown", None, "", ""))[0] == n and step(S, n, ok())[0] == base, "a refusal changes nothing, recovery clears it"

for to, moves, asks in (("https://www.aventi.app/", "https://www.aventi.app/", 0), ("https://other.example/", None, 1)):
    n, u, a = step(S, base, ok(moved=to)); assert u is None and not a, "waits for a second look"
    n, u, a = step(S, n, ok(moved=to)); assert u == moves and len(a) == asks
print("ok: site watch rules")
