#!/usr/bin/env python3
"""The candidate genes stay inside their limits, and the search helper never spends past its cap."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import seek
T = json.loads((ROOT / "src/physics.json").read_text())["traits"]
js = "".join(p.read_text() for p in (ROOT / "assets").glob("*.js"))
for k, t in T.items():
    assert 0 <= t["low"] <= t["now"] <= t["high"] <= 2 and t["low"] <= t["next"] <= t["high"], k
    assert abs(t["next"] - t["now"]) <= .26, f"{k} moves too far at once"
    assert f"'{k}')" in js, f"{k} is not used by any script"
P = {k: v for k, v in json.loads((ROOT / "src/targets.json").read_text()).items() if k != "note"}
titles = [p["title"] for p in P.values()]
for k, p in P.items():
    for c in p.get("candidates", []):
        assert c["gene"] in ("title", "description", "h1", "questions") and c["why"], k
        assert len(c["value"]) <= {"title": 60, "description": 160}.get(c["gene"], 400), f"{k}: too long"
        assert c["value"] not in titles, f"{k}: already in use"
calls = []
def fake(path, task):
    calls.append(path); return ([{"keyword": "a", "keyword_info": {"search_volume": 900}, "keyword_properties": {"keyword_difficulty": 10}}, {"keyword": "b", "keyword_info": {"search_volume": None}}] if "labs" in path else [{"type": "organic", "title": "x", "domain": "y"}, {"type": "video"}]), .012 if "labs" in path else .004
d = seek.seek(.05, fake)
assert d["spent_usd"] <= .05 and d["not_asked"] and len(calls) == 2 * len(d["pages"])
one = next(iter(d["pages"].values())); assert [s["search"] for s in one["searches"]] == ["a"] and len(one["first_page"]) == 1
print("ok: genes are inside their limits and the search helper keeps to its cap")
