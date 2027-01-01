"""Google search counts for the websites in src/top-catalog.json, from DataForSEO's Google Ads search volume.
One task holds up to 1,000 search words for one country and costs about US$0.06; asking for the status and the countries is free.
Needs DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD. Results stay free to fetch for 30 days, so paid tasks are kept in
src/top-pending.json, and a run that stops half way never pays twice for a month."""
import base64, calendar, json, os, re, sys, time, urllib.error, urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API, PENDING = "https://api.dataforseo.com/v3/keywords_data/google_ads/", ROOT / "src/top-pending.json"
MOST, WAIT = 260, 100 * 60          # most tasks one run may pay for; seconds to wait for them

def ready(): return bool(os.environ.get("DATAFORSEO_LOGIN") and os.environ.get("DATAFORSEO_PASSWORD"))

def live(): return json.loads((ROOT / "src/top-words.json").read_text())["live"]

def call(path, body=None):
    key = base64.b64encode(f"{os.environ['DATAFORSEO_LOGIN']}:{os.environ['DATAFORSEO_PASSWORD']}".encode()).decode()
    req = urllib.request.Request(API + path, json.dumps(body).encode() if body else None, {"Authorization": "Basic " + key, "Content-Type": "application/json"})
    try: answer = json.load(urllib.request.urlopen(req, timeout=120))
    except urllib.error.HTTPError as err: sys.exit(f"DataForSEO refused {path.split('/')[0]}: {err.code}" + (" (check the login and password)" if err.code == 401 else ""))
    if answer["status_code"] != 20000: sys.exit(f"DataForSEO: {answer['status_code']} {answer['status_message']}")
    return answer["tasks"]

def month():
    """(first day, last day) of the newest month Google has counted."""
    s = call("status")[0]["result"][0]; y, m = s["last_year_in_monthly_searches"], s["last_month_in_monthly_searches"]
    return date(y, m, 1).isoformat(), date(y, m, calendar.monthrange(y, m)[1]).isoformat()

def words(sites):
    """{search word: site id}. Every word belongs to one site only."""
    given, out = json.loads((ROOT / "src/top-words.json").read_text())["words"], {}
    for q, s in sites.items():
        plain = re.sub(r"[^\w .&'-]", "", s[0].lower()).strip()
        for w in given.get(q) or dict.fromkeys([plain, s[1]] if "/" not in s[1] and s[1].count(".") < 3 else [plain]):
            if out.setdefault(w.lower(), q) != q: raise ValueError(f"'{w}' is given to both {sites[out[w.lower()]][0]} and {s[0]}")
    if len(out) > 1000: raise ValueError(f"{len(out)} search words; one task holds 1,000")
    return out

def add_up(rows, owner, newest):
    """rows: one country's answer. Returns {site: searches in the newest month}. Google gives words it treats as one the same
    history, so a history that repeats for a site is counted once."""
    found = {}
    for r in rows or []:
        q, hist = owner.get(r["keyword"].lower()), tuple(sorted((m["year"], m["month"], m["search_volume"] or 0) for m in r.get("monthly_searches") or []))
        n = next((v for y, m, v in hist if (y, m) == newest), 0)
        if q and n: found.setdefault(q, {})[hist] = n
    return {q: sum(h.values()) for q, h in found.items()}

def counts(sites, last, only=None):
    """Returns ({code or 'world': {site: searches}}, {code: country name}). only: a few country codes, for a cheap test."""
    w, newest = words(sites), (int(last[:4]), int(last[5:7])); inside = json.loads((ROOT / "src/top-words.json").read_text())["in_country"]
    lands = {x["country_iso_code"]: x for x in call("locations")[0]["result"] if x["location_type"] == "Country" and x["country_iso_code"]}
    print(f"Google has {len(lands)} countries; newest month {last[:7]}")
    if only: lands = {c: lands[c] for c in only}
    names = {c: x["location_name"] for c, x in lands.items()}
    kept = json.loads(PENDING.read_text()) if PENDING.exists() and not only else {}
    tasks = kept.get("tasks", {}) if kept.get("month") == last and (date.today() - date.fromisoformat(kept["made"])).days < 28 else {}
    todo = [c for c in ["world", *sorted(lands)] if c not in tasks]
    if len(todo) > MOST: sys.exit(f"{len(todo)} tasks is more than the limit of {MOST}")
    cost = 0
    for i in range(0, len(todo), 100):
        part = todo[i:i + 100]                 # no location means the whole world
        for c, t in zip(part, call("search_volume/task_post", [{"keywords": list(w), "tag": c} | ({} if c == "world" else {"location_code": lands[c]["location_code"]}) for c in part])):
            cost += t.get("cost") or 0
            if t["status_code"] == 20100: tasks[c] = t["id"]
            else: print(f"{c}: {t['status_code']} {t['status_message']}")
        if not only: PENDING.write_text(json.dumps({"month": last, "made": kept.get("made") if kept.get("month") == last and len(todo) < len(lands) else date.today().isoformat(), "tasks": tasks}) + "\n")
    print(f"{len(todo)} tasks, US${cost:.2f}")
    refused = [c for c in todo if c not in tasks]
    if "world" in refused or len(refused) > .1 * len(todo): sys.exit(f"{len(refused)} tasks were not accepted. Is there enough credit?")
    out, left, end = {}, dict(tasks), time.time() + WAIT
    while left and time.time() < end:
        for c, i in list(left.items()):
            t = call("search_volume/task_get/" + i)[0]
            if t["status_code"] in (40601, 40602): continue                       # handed over, or still in the queue
            del left[c]
            if t["status_code"] != 20000: print(f"{c}: {t['status_code']} {t['status_message']}"); continue
            own = {k.lower(): q for k, q in w.items()} | inside.get(c, {}); out[c] = add_up(t["result"], own, newest)
        if left: time.sleep(60)
    if left: sys.exit(f"{len(left)} tasks are not ready yet. They are paid for and will be read next time.")
    return out, names
