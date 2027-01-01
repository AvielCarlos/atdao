"""The story on the home page: one chapter per level, in path order, kept light and honest."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
js, home = (ROOT / "assets/story.js").read_text(), (ROOT / "index.html").read_text()
ids = re.findall(r"^\{ id: '([a-z-]+)'", js, re.M)
assert ids == [v["id"] for v in json.loads((ROOT / "src/levels.json").read_text())["levels"]], ids
on = "story" in json.loads((ROOT / "src/genes.json").read_text())["home"]
assert on == ("assets/story.js" in home), "rebuild the site"
assert all(home.count(f'<section class="center{s}" id="{i}"') for i, s in zip(ids, ["", " right"] * 4))
assert not re.search(r"fetch\(|sendBeacon|XMLHttpRequest|WebSocket", js), "the story promises to send nothing"
assert "There is no prize" in js
if on: assert "sparks" in (ROOT / "privacy/index.html").read_text(), "say on the privacy page what the story keeps"
print("ok: story,", len(ids), "chapters")
