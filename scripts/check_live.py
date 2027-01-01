#!/usr/bin/env python3
"""Compares the live atdao.org with this folder. Ends with 0 when they match or the site can't be reached, and 1 when they differ.

    python3 scripts/check_live.py
"""
import re, sys, urllib.error, urllib.request
from pathlib import Path

ROOT, SITE = Path(__file__).resolve().parent.parent, "https://atdao.org/"
pages = [u.removeprefix(SITE) + "index.html" for u in re.findall(r"<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text())]
differ, read = [], 0
for f in pages + ["llms.txt", "connectome/sites.json", "assets/site.css"]:
    try:
        with urllib.request.urlopen(urllib.request.Request(SITE + f.removesuffix("index.html"), headers={"User-Agent": "atdao-site-watch"}), timeout=25) as r: live = r.read()
    except urllib.error.HTTPError as err:
        if err.code == 404: differ.append(f + " (missing)")
        else: print("could not read", f, err)
        continue
    except OSError as err: print("could not read", f, err); continue
    read += 1
    if live != (ROOT / f).read_bytes(): differ.append(f)
print(f"read {read} files; different: {differ or 'none'}")
sys.exit(bool(differ))
