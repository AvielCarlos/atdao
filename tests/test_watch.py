#!/usr/bin/env python3
"""Checks what the site watch changes by itself and what it leaves for a person."""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from datetime import date, timedelta
import watch_sites as W
from watch_sites import NEWS_DAYS, NEWS_FLOOD, NEWS_KEPT, OFFLINE_AFTER, REMOVE_AFTER, joined, links_back, news, step

S = {"id": "aventi", "name": "Aventi", "url": "https://aventi.app/"}
base = {"title": "Aventi: Events in Victoria", "description": "Old words"}
ok = lambda **k: ("ok", k.get("moved"), k.get("title", base["title"]), k.get("desc", base["description"]))

assert step(S, base, ok()) == (base, None, [])
n, u, a = step(S, base, ok(title="Aventi: What’s on tonight")); assert n["title"].endswith("tonight") and not a
for bad in ("Domain for sale", "Aventi 404 not found", "Buy pills", "Aventi http://x.example", "Aventi " + "x" * 90, "Aventi: claim your free crypto airdrop now"):
    n, u, a = step(S, base, ok(title=bad)); assert n["title"] == base["title"] and len(a) == 1, bad
    assert step(S, n, ok(title=bad))[2] == [], "asks only once"
words = "Events in Victoria, told another way"
n, u, a = step(S, base, ok(desc=words)); assert n["about"] == words and not a, "an ordinary description is followed"
n, u, a = step(S, n, ok(desc="Claim your free crypto airdrop now")); assert n["about"] == words and len(a) == 1, "an odd one waits for a person"
assert step(S, n, ok(desc="Claim your free crypto airdrop now"))[2] == [], "asks only once"
assert step(S, {}, ok())[2] == [], "the first look sets the starting point"

n = base
for i in range(1, REMOVE_AFTER + 1):
    n, u, a = step(S, n, ("down", None, "", "")); assert bool(n.get("offline")) == (i >= OFFLINE_AFTER) and len(a) == (i == REMOVE_AFTER)
assert step(S, n, ("down", None, "", "")) == (n, None, []), "a long outage goes quiet"
r = step(S, n, ("unknown", None, "", ""))[0]; assert r == {**n, "unsure": 1} and step(S, r, ok())[0] == base, "a refusal changes nothing people see, recovery clears it"
n, asked = base, 0
for i in range(OFFLINE_AFTER + 3): n, u, a = step(S, n, ("unknown", None, "", "")); asked += len(a)
assert asked == 1 and n["unsure"] == OFFLINE_AFTER, "a site that keeps refusing is raised once"

for to, moves, asks in (("https://www.aventi.app/", "https://www.aventi.app/", 0), ("https://other.example/", None, 1)):
    n, u, a = step(S, base, ok(moved=to)); assert u is None and not a, "waits for a second look"
    n, u, a = step(S, n, ok(moved=to)); assert u == moves and len(a) == asks
for evil in ('https://aventi.app/"><script>alert(1)</script>', "https://aventi.app/' onclick='x", "https://aventi.app/<b>", "https://x@aventi.app/", "https://aventi.app/?a=b"):
    n, u, a = step(S, base, ok(moved=evil)); n, u, a = step(S, n, ok(moved=evil)); assert u is None and len(a) == 1, evil

# New pages
M, day = {"id": "m", "name": "Songs", "url": "https://m.example/", "news": "/songs/"}, date(2027, 1, 1)
at = lambda *n: [f"https://m.example/songs/{k}/" for k in n]
page = lambda title="A new song", text="", status="ok": lambda u: (status, title, text)
first, a = news(M, base, at(1, 2), day, page()); assert "latest" not in first and len(first["pages"]) == 2 and not a, "the first look announces nothing"
assert news(M, first, None, day, page()) == (first, []), "no sitemap changes nothing"
n, a = news(M, first, at(1, 2, 3), day, page()); assert n["latest"] == [{"url": at(3)[0], "title": "A new song", "on": "2027-01-01"}] and not a
assert news(M, n, at(1, 2, 3), day, page()) == (n, []), "announced once"
assert "latest" not in news(M, n, at(1, 2), day, page())[0], "a page that is gone is no longer shown"
assert "latest" not in news(M, n, at(1, 2, 3), day + timedelta(NEWS_DAYS), page())[0], "news grows old"
assert news(M, first, at(1, 2, 3), day, page(status="down"))[0] == first, "a page that won't open is tried again"
for text in ("<p>Internal draft</p>", "Not for publication", '<meta name="robots" content="noindex">'):
    q, a = news(M, first, at(1, 2, 3), day, page(text=text)); assert "latest" not in q and not a and len(q["pages"]) == 3, text
q, a = news(M, first, at(1, 2, 3), day, page(title="Free crypto airdrop")); assert "latest" not in q and len(a) == 1 and news(M, q, at(1, 2, 3), day, page())[1] == []
q, a = news(M, first, at(*range(NEWS_FLOOD + 5)), day, page()); assert "latest" not in q and not a, "a rebuilt site is not news"
assert len(news(M, first, at(*range(1, 8)), day, page())[0]["latest"]) == NEWS_KEPT

# The way back
n, a = joined(S, base, False); assert n["links_back"] is False and not a and joined(S, n, False) == (n, []), "a site that never linked is not a loss"
n, a = joined(S, n, True); assert n["links_back"] and not a
m, a = joined(S, n, False); assert m["links_back"] and not a and joined(S, m, True)[0] == n and joined(S, m, None) == (m, [])
m, a = joined(S, m, False); assert m["links_back"] is False and len(a) == 1 and joined(S, m, False)[1] == []
front = lambda h: {"url": "https://work.atdao.org/", "html": h}
assert links_back(front('<a href="https://atdao.org/">x</a>')) and links_back(front('<a href="https://atdao.org.evil.example/">x</a>')) is False
W.grab = lambda u, limit=0: 'x="https://atdao.org"' if u == "https://work.atdao.org/a.js" else None
assert links_back(front('<script src="/a.js">')) is True and links_back(front('<script src="/b.js">')) is None and links_back(front('<script src="https://other.example/a.js">')) is False

# The build must refuse a harmful address even if one reaches the data some other way.
root = Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as d:
    for part in ("src", "scripts", "assets"): shutil.copytree(root / part, Path(d) / part)
    f = Path(d) / "src/projects.json"; p = json.loads(f.read_text()); p[3]["url"] = 'https://aventi.app/"><script>alert(1)</script>'; f.write_text(json.dumps(p))
    r = subprocess.run([sys.executable, Path(d) / "scripts/build.py", "--preview", Path(d) / "out"], capture_output=True, text=True)
    assert r.returncode and "unsafe address" in r.stderr
    p[3]["url"] = "https://aventi.app/"; f.write_text(json.dumps(p))
    g = Path(d) / "src/sites.json"; st = json.loads(g.read_text()); [x.pop("latest", 0) for x in st["sites"].values()]; st["sites"]["musical-summaries"]["latest"] = [{"url": "https://musicalsummaries.com/songs/x/", "title": "A <b>new</b> song", "on": "2027-01-01"}, {"url": 'https://x.example/"><script>', "title": "bad", "on": "2027-01-02"}]; g.write_text(json.dumps(st))
    subprocess.run([sys.executable, Path(d) / "scripts/build.py", "--preview", Path(d) / "out"], check=True, capture_output=True)
    shown, feed = (Path(d) / "out/connectome/index.html").read_text(), json.loads((Path(d) / "out/connectome/sites.json").read_text())
    assert "A &lt;b&gt;new&lt;/b&gt; song" in shown and "x.example" not in shown and sum(len(s.get("latest", [])) for s in feed["sites"]) == 1
print("ok: site watch rules")
