#!/usr/bin/env python3
"""Checks what the site watch changes by itself and what it leaves for a person."""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from watch_sites import OFFLINE_AFTER, REMOVE_AFTER, step

S = {"id": "aventi", "name": "Aventi", "url": "https://aventi.app/"}
base = {"title": "Aventi: Events in Victoria", "description": "Old words"}
ok = lambda **k: ("ok", k.get("moved"), k.get("title", base["title"]), k.get("desc", base["description"]))

assert step(S, base, ok()) == (base, None, [])
n, u, a = step(S, base, ok(title="Aventi: What’s on tonight")); assert n["title"].endswith("tonight") and not a
for bad in ("Domain for sale", "Aventi 404 not found", "Buy pills", "Aventi http://x.example", "Aventi " + "x" * 90, "Aventi: claim your free crypto airdrop now"):
    n, u, a = step(S, base, ok(title=bad)); assert n["title"] == base["title"] and len(a) == 1, bad
    assert step(S, n, ok(title=bad))[2] == [], "asks only once"
n, u, a = step(S, base, ok(desc="New words")); assert len(a) == 1 and step(S, n, ok(desc="New words"))[2] == []
assert step(S, {}, ok())[2] == [], "the first look sets the starting point"

n = base
for i in range(1, REMOVE_AFTER + 1):
    n, u, a = step(S, n, ("down", None, "", "")); assert bool(n.get("offline")) == (i >= OFFLINE_AFTER) and len(a) == (i == REMOVE_AFTER)
r = step(S, n, ("unknown", None, "", ""))[0]; assert r == {**n, "unsure": 1} and step(S, r, ok())[0] == base, "a refusal changes nothing people see, recovery clears it"
n, asked = base, 0
for i in range(OFFLINE_AFTER + 3): n, u, a = step(S, n, ("unknown", None, "", "")); asked += len(a)
assert asked == 1 and n["unsure"] == OFFLINE_AFTER, "a site that keeps refusing is raised once"

for to, moves, asks in (("https://www.aventi.app/", "https://www.aventi.app/", 0), ("https://other.example/", None, 1)):
    n, u, a = step(S, base, ok(moved=to)); assert u is None and not a, "waits for a second look"
    n, u, a = step(S, n, ok(moved=to)); assert u == moves and len(a) == asks
for evil in ('https://aventi.app/"><script>alert(1)</script>', "https://aventi.app/' onclick='x", "https://aventi.app/<b>", "https://x@aventi.app/", "https://aventi.app/?a=b"):
    n, u, a = step(S, base, ok(moved=evil)); n, u, a = step(S, n, ok(moved=evil)); assert u is None and len(a) == 1, evil

# The build must refuse a harmful address even if one reaches the data some other way.
root = Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as d:
    for part in ("src", "scripts", "assets"): shutil.copytree(root / part, Path(d) / part)
    f = Path(d) / "src/projects.json"; p = json.loads(f.read_text()); p[3]["url"] = 'https://aventi.app/"><script>alert(1)</script>'; f.write_text(json.dumps(p))
    r = subprocess.run([sys.executable, Path(d) / "scripts/build.py", "--preview", Path(d) / "out"], capture_output=True, text=True)
    assert r.returncode and "unsafe address" in r.stderr
print("ok: site watch rules")
