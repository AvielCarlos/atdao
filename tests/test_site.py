#!/usr/bin/env python3
"""Checks the built pages: search data is present, unique and matches what people see, and local links work."""
import html, json, re, sys
from pathlib import Path

R = Path(__file__).resolve().parent.parent
T = {k: v for k, v in json.loads((R / "src/targets.json").read_text()).items() if k != "note"}
P = json.loads((R / "src/projects.json").read_text())
sys.path.insert(0, str(R / "scripts"))
import reach
reach.apply(P, T)
import topics
GOOGLE = json.loads((R / "src/top-websites.json").read_text()).get("source") == "google"; TP = topics.pages(GOOGLE); T |= TP
bad = []
def ok(cond, msg):
    if not cond: bad.append(msg)

for field in ("search", "title", "description", "path"):
    ok(len({t[field] for t in T.values()}) == len(T), f"two pages share the same {field}")
sitemap = (R / "sitemap.xml").read_text()
for key, t in T.items():
    f = R / t["path"] / "index.html"; s = f.read_text(); url = "https://atdao.org/" + t["path"]
    ok(len(t["title"]) <= 60, f"{key}: title is {len(t['title'])} characters")
    ok(len(t["description"]) <= 160, f"{key}: description is {len(t['description'])} characters")
    if key == "top-websites" and GOOGLE: t = t | {"title": html.unescape(re.search("<title>(.*?)</title>", s)[1])}
    ok(f"<title>{html.escape(t['title'])}</title>" in s, f"{key}: page is out of date, run scripts/build.py")
    ok(f'<link rel="canonical" href="{url}">' in s, f"{key}: canonical")
    ok(f"<loc>{url}</loc>" in sitemap, f"{key}: missing from sitemap")
    ok(len(re.findall(r"<h1[ >]", s)) == 1, f"{key}: needs exactly one h1")
    g = json.loads(re.search(r'ld\+json">(.*?)</script>', s, re.S).group(1))["@graph"]
    seen = html.unescape(re.sub(r"<script.*?</script>", "", s, flags=re.S))
    for q in next(x for x in g if x["@type"] == "FAQPage")["mainEntity"]:
        ok(q["name"] in seen and q["acceptedAnswer"]["text"] in seen, f"{key}: question data not visible: {q['name']}")
    ids = set(re.findall(r'\bid="([^"]+)"', s))
    for h in re.findall(r'(?:href|src)="([^"]+)"', s):
        if re.match(r"https?:|mailto:|tel:", h): continue
        path, _, anchor = h.partition("#"); path, _, ver = path.partition("?")
        ok(bool(ver) == bool(re.search(r"assets/[a-z-]+\.(css|js)$", path)), f"{key}: {h} needs a version, so old and new files never mix")
        target = (f.parent / path) if path else f
        if target.is_dir(): target = target / "index.html"
        ok(target.exists(), f"{key}: broken link {h}")
        if anchor and target.exists(): ok(f'id="{anchor}"' in target.read_text(), f"{key}: no anchor for {h}")
STAR = "stars" in json.loads((R / "src/genes.json").read_text())["home"]
home, llms = (R / "index.html").read_text(), (R / "llms.txt").read_text()
for p in P:
    ok(home.count(f'href="{p["url"]}"') >= 2 and p["url"] in llms, f"{p['name']}: link missing")
ok(home.count("https://vitality.atdao.org/") >= 2 and "https://vitality.atdao.org/" in llms, "Vitality: link missing")
LV = json.loads((R / "src/levels.json").read_text())["levels"]
on = [v for v in LV if v["ready"]]
ok([v["at"] for v in LV] == sorted({v["at"] for v in LV}), "src/levels.json: levels out of order")
for a, b in zip(on, on[1:]): ok(b["id"] in a["next"], f"level {a['id']}: no line leading to {b['id']}")
for v in LV: ok((f'data-cam="{v["at"]}"' in home and f'aria-labelledby="h-{v["id"]}"' in home) == v["ready"], f"level {v['id']}: page does not match ready")
for t in TP.values(): ok(home.count(f'href="{t["path"]}"') == (1 if STAR else 4) and home.count(f'class="{"merk" if STAR else "orbs"}" data-at="{t["at"]}"') == 1, f"{t['name']}: its websites are not on the home page")
ok(all(re.search(f'id="?{p["id"]}"?[ >]', home) for p in P), "an old link to a project on the home page would break")
ok((R / "CNAME").read_text().strip() == "atdao.org", "CNAME changed")
fam = json.loads((R / "connectome/sites.json").read_text())["sites"]
ok([s["id"] for s in fam] == ["atdao"] + [p["id"] for p in P] + ["vitality"], "connectome/sites.json: wrong sites")
ok(all(s["url"].startswith("https://") and s["name"] for s in fam), "connectome/sites.json: bad entry")
ok((R / "connectome/link.js").read_text() == (R / "src/link.js").read_text(), "connectome/link.js: run scripts/build.py")
site = json.loads((R / "src/measure.json").read_text())["to"]
for key, t in T.items():
    s = (R / t["path"] / "index.html").read_text()
    ok(("assets/count.js" in s) == bool(site), f"{key}: counting script does not match src/measure.json")
    ok('privacy/"' in s or key == "privacy", f"{key}: no link to the privacy page")
ok(("does not count visits" in (R / "privacy/index.html").read_text()) != bool(site), "privacy page does not match src/measure.json")
key = (R / "src/indexnow.txt").read_text().strip()
ok((R / f"{key}.txt").read_text().strip() == key, "IndexNow key file")
# on a Mac's graphics chip a power of a number just below 0 is not a number, and the glow spreads it into a black block
for f in (Path(__file__).parent.parent / "assets").glob("*.js"):
    hit = re.search(r"pow\((\.5\+\.5\*|1\.-)[^`]{0,40}", f.read_text())
    ok(not hit, f"{f.name}: guard the base with max(0.,…): {hit and hit[0]}")
print("\n".join(bad) or f"ok: {len(T)} pages, {len(P)} projects"); sys.exit(bool(bad))
