#!/usr/bin/env python3
"""Checks that the uptime watch only reads, alerts only after two failures in a row, and tells the owner once."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from uptime import MISSING, WATCHED, down, fault, plan

well = lambda method, url: next((t[3], "<title>atdao</title>") for t in WATCHED if t[2] == url)
assert all(fault(t, well) == "" for t in WATCHED), "a healthy answer is no fault"

# It never writes: only reading methods, and never an address that takes a sign-up, a count or a vote by GET.
for name, method, url, want, words in WATCHED + [MISSING]:
    assert method in ("GET", "OPTIONS") and url.startswith("https://") and "?" not in url, name
    assert not (method == "GET" and url.endswith(("/join", "/vote", "/idea", "/leave"))), name
assert len({t[0] for t in WATCHED}) == len(WATCHED), "names are the issue titles, so each is used once"

home = WATCHED[0]
assert "did not answer" in fault(home, lambda m, u: (0, "timed out"))
assert "404" in fault(home, lambda m, u: (404, ""))
assert "not with its own page" in fault(home, lambda m, u: (200, "<title>This domain is for sale</title>")), "a parked page is not our site"
gone = lambda m, u: (404, "")
assert all(fault(t, gone) for t in WATCHED), "a removed service, which answers 404 to everything, is noticed"

waits = []
assert down(WATCHED, well, waits.append) == {} and waits == [], "nothing wrong, nothing waited for"

calls = []
def once(m, u):                                   # the home page fails the first time only
    calls.append(u); return (503, "") if u == home[2] and calls.count(u) == 1 else well(m, u)
assert down(WATCHED, once, waits.append) == {} and waits == [300], "one slow answer wakes nobody"
assert calls.count(home[2]) == 2 and calls.count(WATCHED[1][2]) == 1, "only what failed is looked at again"

twice = lambda m, u: (503, "") if u == home[2] else well(m, u)
assert list(down(WATCHED, twice, lambda s: None)) == [home[0]], "two failures in a row count as down"

names = [t[0] for t in WATCHED]
assert plan({home[0]: "x"}, {}, names) == ([home[0]], []), "a new outage opens one issue"
assert plan({home[0]: "x"}, {home[0]: 7}, names) == ([], []), "an outage already reported is not reported again"
assert plan({}, {home[0]: 7}, names) == ([], [7]), "recovery closes it"
assert plan({}, {"something else": 9}, names) == ([], []), "other issues are left alone"
print("uptime watch: ok")
