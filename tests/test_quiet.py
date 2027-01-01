#!/usr/bin/env python3
"""The home page stays calm: how many words, controls and sections show before anyone reaches for more, against src/calm.json."""
import json, pathlib
from html.parser import HTMLParser
R = pathlib.Path(__file__).resolve().parents[1]; L = json.loads((R / "src/calm.json").read_text()); VOID = {"br", "img", "input", "meta", "link", "hr", "source"}
class Seen(HTMLParser):
    """Text and controls outside closed details, and outside the star's points, which show only on reach."""
    def __init__(s): super().__init__(); s.at, s.out, s.sections = [], {}, 0
    def handle_starttag(s, t, a):
        if t in VOID: return
        a = dict(a); c = (a.get("class") or "").split()
        if t == "section": s.sections += 1; s.out[a.get("id") or f"section {s.sections}"] = s.cur = {"words": 0, "controls": 0, "level": "center" in c, "hero": "hero" in c}
        shut = bool(s.at and s.at[-1][1]); up = bool(s.at and s.at[-1][0] == "up")
        if s.at and s.at[-1][0] == "details": shut = s.at[-1][1] if t == "summary" else True
        if "two" in c and "pane" not in c or "heart" in c or t in ("script", "svg") or (up and t == "p"): shut = True
        if t in ("a", "button", "summary") and not shut and s.sections: s.cur["controls"] += 1
        s.at.append((t if t == "details" and "open" not in a else "up" if "up" in c else "", shut, t))
    def handle_endtag(s, t):
        while s.at and s.at.pop()[2] != t: pass
    def handle_data(s, d):
        if s.sections and s.at and not s.at[-1][1]: s.cur["words"] += len([w for w in d.split() if w != "·"])
p = Seen(); p.feed((R / "index.html").read_text()); bad = []
assert sum(v["level"] for v in p.out.values()) == 7 and sum(v["hero"] for v in p.out.values()) == 1, "the page's sections were not read"
for k, v in p.out.items():
    lim = L["level"] if v["level"] else L["hero"] if v["hero"] else None
    if lim: bad += [f"{k} shows {v[n]} {n} at once, more than {lim[n]}" for n in lim if v[n] > lim[n]]
if p.sections > L["sections"]: bad.append(f"the page has {p.sections} sections, more than {L['sections']}")
assert not bad, "; ".join(bad) + ". Put something behind a touch, or take something away"
print("ok: quiet,", ", ".join(f"{k} {v['words']}/{v['controls']}" for k, v in p.out.items() if v["level"] or v["hero"]), f"and {p.sections} sections")
