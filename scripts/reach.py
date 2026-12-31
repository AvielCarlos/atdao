"""Puts the wording for each project's reach (now, national, global) over the usual wording. See src/reach.json."""
import json, os
from pathlib import Path

STAGES = ["now", "national", "global"]
DATA = json.loads((Path(__file__).resolve().parent.parent / "src/reach.json").read_text())


def words(id, stage):
    """Changes up to and including this stage, so a stage with nothing of its own keeps the one before."""
    out = {}
    for s in STAGES[1:STAGES.index(stage) + 1]: out.update(DATA["words"].get(id, {}).get(s, {}))
    return out


def apply(projects, targets):
    """Changes both in place and returns the site's stage. REACH=national or global tries a stage without saving it."""
    trial = os.environ.get("REACH")
    for p in projects: p.update(words(p["id"], trial or DATA["projects"][p["id"]]))
    site = trial or DATA["site"]
    targets["home"].update(words("site", site))
    return site
