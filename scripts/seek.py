#!/usr/bin/env python3
"""Ask DataForSEO what people search for near each page's subject, as raw material for the search-metadata genes.

  python3 scripts/seek.py                 what a run would cost, and nothing is asked or spent
  python3 scripts/seek.py --run --max 1   ask, never spending more than US$1, and write seek.json

Needs DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in the environment, never in this repository.
It only suggests. A person or Claude still decides whether a page honestly answers a search, and Avi sees each change first.
Prices are DataForSEO's, read 1 January 2027: Labs $0.012 a request plus $0.00012 a row; a live results page $0.004.
"""
import argparse, base64, json, os, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.dataforseo.com/v3/"
ROWS, ASK, ROW, PAGE = 100, .012, .00012, .004
CANADA, ENGLISH = 2124, "en"
SKIP = {"note", "privacy", "links", "about", "home"}          # searched by name, so there is nothing to discover


def pages():
    return {k: v for k, v in json.loads((ROOT / "src/targets.json").read_text()).items() if k not in SKIP}


def price(n):
    return n * (ASK + ROWS * ROW) + n * PAGE


def ask(path, task):
    key = base64.b64encode(f"{os.environ['DATAFORSEO_LOGIN']}:{os.environ['DATAFORSEO_PASSWORD']}".encode()).decode()
    req = urllib.request.Request(API + path, json.dumps([task]).encode(), {"Authorization": "Basic " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r:
        d = json.load(r)
    t = (d.get("tasks") or [{}])[0]
    if t.get("status_code") != 20000:
        raise RuntimeError(f"{path}: {t.get('status_message') or d.get('status_message')}")
    return (t.get("result") or [{}])[0].get("items") or [], float(t.get("cost") or 0)


def rank(rows):
    """Searches people really make, easiest first for their size. Rows with no count are left out, never guessed."""
    out = []
    for r in rows:
        n, hard = (r.get("keyword_info") or {}).get("search_volume"), (r.get("keyword_properties") or {}).get("keyword_difficulty")
        if n and hard is not None:
            out.append({"search": r["keyword"], "monthly": n, "difficulty": hard, "gap": round((min(100, n ** .5) * (100 - hard)) ** .5, 1)})
    return sorted(out, key=lambda x: -x["gap"])


def seek(limit, ask=ask):
    spent, found, left = 0.0, {}, []
    for k, p in pages().items():
        if spent + price(1) > limit:
            left.append(k); continue
        rows, a = ask("dataforseo_labs/google/keyword_suggestions/live", {"keyword": p["search"], "location_code": CANADA, "language_code": ENGLISH, "limit": ROWS, "include_seed_keyword": True})
        top, b = ask("serp/google/organic/live/advanced", {"keyword": p["search"], "location_code": CANADA, "language_code": ENGLISH, "depth": 10})
        spent += a + b
        found[k] = {"now": p["title"], "searches": rank(rows)[:15], "first_page": [{"title": i.get("title"), "site": i.get("domain")} for i in top if i.get("type") == "organic"][:10]}
    return {"spent_usd": round(spent, 4), "not_asked": left, "pages": found}


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("--run", action="store_true"); a.add_argument("--max", type=float, default=1.0); a.add_argument("--out", default="seek.json"); a = a.parse_args()
    n = len(pages()); print(f"{n} pages, about US${price(n):.2f} a run")
    if a.run:
        if not os.environ.get("DATAFORSEO_LOGIN"): sys.exit("No DataForSEO login is set, so nothing was asked.")
        d = seek(a.max); Path(a.out).write_text(json.dumps(d, indent=1, ensure_ascii=False)); print(f"spent US${d['spent_usd']}, wrote {a.out}")
