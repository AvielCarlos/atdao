"""The suggested route on the home page: right order, working links, and no claim that an offline app is open."""
import json, re, pathlib
R = pathlib.Path(__file__).resolve().parents[1]; h = (R / "index.html").read_text(); D = json.loads((R / "src/route.json").read_text()); seen = json.loads((R / "src/sites.json").read_text())["sites"]
levels = {v["id"] for v in json.loads((R / "src/levels.json").read_text())["levels"]}
assert set(D["levels"]) == set(D["needs"]) == levels, "every level needs its facts and its answer in src/route.json"
box = re.search(r'<div class="route">.*?</details></div>', h, re.S)[0]; way = re.findall(r'<li data-id="([\w-]+)"', box); ease = [int(x) for x in re.findall(r"<td>(\d+)%</td>", box)]
assert set(way) == levels and len(way) == len(levels) and ease == sorted(ease, reverse=True), (way, ease)
for k in way: assert f'id="{k}"' in h
for k, r in D["levels"].items():
    if "watch" in r: assert (r["paused"] in box) == bool(seen.get(r["watch"], {}).get("offline")), f"{k} says the wrong thing about being open"
assert "atdao.org/#" not in box and "made up" not in box
for li in re.findall(r"<li data-id.*?</li>", box): assert "--n:" in li, "every level on the route keeps its own color: " + li
for k, r in D["levels"].items():
    if not any(r["access"].values()): assert "<small>" in re.search(f'<li data-id="{k}".*?</li>', box)[0], f"{k} has nothing open, and the route does not say so"
picks = re.search(r'<div class="picks".*?</div>', box, re.S)[0]
for x in D["straight"]["links"]: assert x["after"] in levels and f'<a class="out" href="{x["url"]}"' in picks and x["say"] in picks, f"{x['say']} does not lead straight to {x['url']}"
print("ok: route", " > ".join(way))
