"""The chakra leaderboards: src/top-topics.json joined to the levels that are ready on the path, as pages under /top-websites/.
LEVELS and TOPICS can point at other copies of those two files, for a preview of levels that are not public yet."""
import json, os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

def levels(): return json.loads(Path(os.environ.get("LEVELS", ROOT / "src/levels.json")).read_text())["levels"]
def topics():
    found = json.loads(Path(os.environ.get("TOPICS", ROOT / "src/top-topics.json")).read_text())["topics"]
    return [t | {"sites": list(dict.fromkeys(q for f in t["forms"] for q in f["sites"]))} if "forms" in t else t for t in found]
def pages(google=False):
    """{page key: topic}, for topics whose level is on the path."""
    on = {v["at"] for v in levels() if v["ready"]}
    return {"top-" + t["id"]: t | {"path": f"top-websites/{t['id']}/", "description": (f"The ten websites for {t['topic']} that people search Google for most, renewed with each new month. {t['line']}" if google else f"The ten most looked-up websites for {t['topic']}, from open Wikipedia data, updated every two weeks. {t['line']}")} for t in topics() if t["at"] in on}
