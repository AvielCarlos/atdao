#!/usr/bin/env python3
"""Checks how visit totals become averages."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from visits import measure

c = {"atdao.org/": 100, "atdao.org/about/": 10, "atdao time home 10": 80, "atdao time home 30": 50, "atdao time home 60": 10, "atdao depth home 25": 100, "atdao depth home 50": 50,
     "atdao session 10": 80, "atdao session 30": 40, "atdao nth 0": 50, "atdao nth 1": 20, "atdao nth 2": 5, "atdao helped home yes": 27, "atdao helped home no": 9, "atdao asked home": 60, "atdao helped about yes": 2, "atdao freedom home": 20}
site, p = measure(c, {"home": "", "about": "about/", "links": "links/"})
assert site == {"people": 50, "days back per person": .5, "seconds in a visit that passed 10": 20}, site
assert p["home"] == {"visits": 100, "seconds": 21, "depth": 38, "acts": 0, "left for a project": .2, "asked": 60, "answers": 36, "helped": .75}, p["home"]
assert p["about"]["helped"] == "too few answers" and "links" not in p
assert measure({}, {"home": ""})[1] == {}
print("ok: visit measures")
