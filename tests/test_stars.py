"""The stars on the home page: six words a level, each facing its mirror, every site and logo in place, every hint with a source, nothing sent."""
import html, json, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
S = json.loads((R / "src/stars.json").read_text())["levels"]; home = (R / "index.html").read_text()
on = "stars" in json.loads((R / "src/genes.json").read_text())["home"]
assert list(S) == [v["id"] for v in json.loads((R / "src/levels.json").read_text())["levels"]]
for i, d in S.items():
    words = [w for s in "tw" for w in d[s]]
    assert len(d["t"]) == len(d["w"]) == 3 and len({w[0] for w in words}) == 6, i
    for w, line, sites in words:
        assert line.endswith(".") and len(sites) >= 2, (i, w)
        for name, addr, n, img, light in sites:
            assert re.fullmatch(r"[a-z0-9.-]+\.[a-z]+(/\S*)?", addr), addr
            assert not img or (R / img).exists(), img
        assert not on or f"<b>{html.escape(w)}</b>" in home, (i, w)
js = {k: (R / f"assets/{k}.js").read_text() for k in ("inner", "merkaba", "stars")}
for k, t in js.items(): assert not re.search(r"fetch\(|sendBeacon|XMLHttpRequest|WebSocket", t), f"{k} promises to send nothing"
assert js["stars"].count("tale: '") == js["stars"].count("translated by") >= 8, "every parable stands beside a credited line"
for k in js: assert on == (f"assets/{k}.js" in home), "rebuild the site"
if on: assert "hidden star" in (R / "privacy/index.html").read_text(), "say on the privacy page what the stars keep"
# every point's first site has a sculpture, and the last question is word for word, linked, and sends nothing
import json as _j, pathlib as _p
_r = _p.Path(__file__).resolve().parent.parent
_f, _c = (_r / "assets/forms.js").read_text(), (_r / "assets/center.js").read_text()
for _l, _d in _j.loads((_r / "src/stars.json").read_text())["levels"].items():
    for _w in _d["t"] + _d["w"]:
        _n = _w[2][0][0]
        assert any(f"{q}{k}{q}: {{" in _f or f"  {k}: {{" in _f for k in (_n, f"{_l}/{_n}") for q in "'"), f"no sculpture for {_n} at {_l}"
assert "'What Radiates from The Center of Infinity?'" in _c
assert not any(x in _c for x in ("fetch(", "sendBeacon", "XMLHttp", "WebSocket")), "the last question must not send anything"
assert "assets/center.js" in (_r / "index.html").read_text() and "assets/forms.js" in (_r / "index.html").read_text()
print("ok: stars,", sum(len(d["t"]) + len(d["w"]) for d in S.values()), "points")
# A Mac drops light that is drawn with no alpha on this see-through canvas, so every shader here must give its light an alpha. Linux test browsers draw it either way.
for body in __import__("re").findall(r"out vec4 o;void main\(\)\{.*?\}`", js["merkaba"], __import__("re").S): assert "o.a=" in body, "merkaba.js draws light with no alpha, which a Mac does not show"
