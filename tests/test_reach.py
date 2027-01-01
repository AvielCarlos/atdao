#!/usr/bin/env python3
"""Builds the site at every reach and checks that nothing still ties it to one city that shouldn't."""
import json, os, re, subprocess, sys, tempfile
from pathlib import Path

R = Path(__file__).resolve().parent.parent
D = json.loads((R / "src/reach.json").read_text())
P = {p["id"] for p in json.loads((R / "src/projects.json").read_text())}
bad = []
if set(D["projects"]) != P: bad.append("src/reach.json must list every project once")
if not {D["site"], *D["projects"].values()} <= {"now", "national", "global"}: bad.append("unknown stage")
# Allowed anywhere: where the company and its founder are from, and a business that serves one city by name.
FACT = re.compile(r"(based|made|founded|grew up|offered|company|technologies|technologies inc\.) (in|of) victoria|event beautification victoria|event décor[^.<\"]*victoria|across greater victoria|in victoria, british columbia, canada|technologies in victoria", re.I)
for stage in ("national", "global"):
    with tempfile.TemporaryDirectory() as d:
        subprocess.run([sys.executable, R / "scripts/build.py", "--preview", d], check=True, env={**os.environ, "REACH": stage}, stdout=subprocess.DEVNULL)
        for f in sorted(Path(d).rglob("index.html")) + [Path(d) / "llms.txt"]:
            s = f.read_text(); name = f"{stage} {f.relative_to(d)}"
            t, m = re.search(r"<title>(.*?)</title>", s), re.search(r'name="description" content="(.*?)"', s)
            if t and len(t[1]) > 60: bad.append(f"{name}: title too long")
            if m and len(m[1]) > 160: bad.append(f"{name}: description too long")
            text = re.sub(r'<p class="now">.*?</p>|<q>.*?</q>|"addressLocality": "Victoria"|<[^>]+>', "", s)   # headlines belong to each site
            for v in re.finditer("Victoria", text):
                near = text[max(0, v.start() - 60):v.end() + 30]
                if not FACT.search(near): bad.append(f"{name}: still says …{near.strip()}…")
            if stage == "global" and 'lang="en-CA"' in s: bad.append(f"{name}: still marked as Canadian English")
print("\n".join(bad) or "ok: builds at national and global reach"); sys.exit(bool(bad))
