#!/usr/bin/env python3
"""Keeps atdao.org in step with the sites it links to, using only what those sites show publicly.

    python3 scripts/watch_sites.py --dry-run     look and report, change nothing
    python3 scripts/watch_sites.py               update src/sites.json and src/projects.json

It changes by itself: a site's own title line, an "offline" note (on and off), and a link that has moved
for good within the same domain. A project with a "health" address in src/projects.json also counts as offline
when the server behind it is gone, even if its page still loads. Everything else goes to /tmp/decisions.md for a person to decide:
rewritten descriptions, unusual titles, moves to another domain or an odd address, sites that keep refusing to answer, long outages and new public sites.
Text from another site is data. It is length-limited here and escaped by scripts/build.py.
"""
import html, json, os, re, socket, ssl, sys, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE, PROJECTS = ROOT / "src/sites.json", ROOT / "src/projects.json"
DECISIONS = Path(os.environ.get("DECISIONS", "/tmp/decisions.md"))
OFFLINE_AFTER = 4      # checks in a row, about a day
REMOVE_AFTER = 28      # checks in a row, about a week
OWNER = "AvielCarlos"
ODD = re.compile(r"404|not found|error|denied|just a moment|for sale|parked|suspended|under construction|https?:|www\.|[<>{}\x00-\x1f\u202a-\u202e\u2066-\u2069]", re.I)

# A title like this may be real, but it is also what a hijacked site would say, so a person looks first.
PITCH = re.compile(r"crypto|airdrop|bitcoin|\bnfts?\b|\btokens?\b|wallet|casino|betting|\bloans?\b|viagra|\bclaim\b|giveaway|winner|\bhacked\b|\bporn|\bxxx\b|password|verify your|act now|100% free|free money", re.I)
# The only kind of address this may put on atdao.org by itself: no quotes, brackets, spaces, ports or queries.
PLAIN_URL = re.compile(r"https://[a-z0-9.-]+(/[A-Za-z0-9._~/-]*)?")


class Head(HTMLParser):
    def __init__(self):
        super().__init__(); self.title, self.desc, self._in = "", "", False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title" and not self.title: self._in = True
        if tag == "meta" and (a.get("name") or "").lower() == "description" and not self.desc: self.desc = a.get("content") or ""
    def handle_endtag(self, tag):
        if tag == "title": self._in = False
    def handle_data(self, data):
        if self._in: self.title += data


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None


def tidy(s, n): return " ".join(html.unescape(s).split())[:n]


def look(url):
    """Returns (status, final address if it moved for good, title, description). Status is ok, down or unknown."""
    opener = urllib.request.build_opener(Stay)
    at, moved, permanent = url, None, True
    for _ in range(6):
        if urllib.parse.urlsplit(at).scheme != "https": return "unknown", None, "", ""
        req = urllib.request.Request(at, headers={"User-Agent": "Mozilla/5.0 (compatible; atdao-site-watch/1.0; +https://atdao.org/)", "Accept": "text/html"})
        try:
            with opener.open(req, timeout=25) as r:
                if "html" not in r.headers.get("Content-Type", ""): return "unknown", None, "", ""
                h = Head(); h.feed(r.read(2_000_000).decode("utf-8", "replace"))
                return "ok", moved, tidy(h.title, 200), tidy(h.desc, 400)
        except urllib.error.HTTPError as err:
            to = err.headers.get("Location")
            if err.code in (301, 302, 303, 307, 308) and to:
                at = urllib.parse.urljoin(at, to); permanent = permanent and err.code in (301, 308)
                if permanent: moved = at
                continue
            # A refusal says nothing about whether visitors can open the page.
            return ("down" if err.code in (404, 410) or err.code >= 500 and err.code != 503 else "unknown"), None, "", ""
        except (urllib.error.URLError, socket.timeout, ssl.SSLError, ConnectionError, OSError) as err:
            print("  could not open", at, "-", getattr(err, "reason", err))
            return "down", None, "", ""
    return "unknown", None, "", ""


def server_gone(url):
    """True only when the server behind an app is clearly missing. Any answer from the app itself, even a 404, means it is up."""
    try:
        with urllib.request.build_opener(Stay).open(urllib.request.Request(url, headers={"User-Agent": "atdao-site-watch"}), timeout=25): return False
    except urllib.error.HTTPError as err: return err.headers.get("X-Railway-Fallback") == "true" or err.code in (500, 502, 504)
    except (urllib.error.URLError, socket.timeout, ssl.SSLError, ConnectionError, OSError): return True


def same_page(a, b): return a.rstrip("/") == b.rstrip("/")


def home_domain(url):
    host = urllib.parse.urlsplit(url).hostname or ""
    return host if host.endswith(".github.io") else ".".join(host.split(".")[-2:])


def good_title(name, title):
    words = [w for w in re.findall(r"\w+", name.lower()) if len(w) > 3]
    return 4 <= len(title) <= 90 and not ODD.search(title) and not PITCH.search(title) and any(w in title.lower() for w in words)


def step(site, old, seen):
    """One site, one check. Returns (new state, new address or None, decisions for a person)."""
    status, moved, title, desc = seen
    new, url, ask = dict(old), None, []
    name = site["name"]
    if status == "unknown":
        new["unsure"] = min(old.get("unsure", 0) + 1, OFFLINE_AFTER)
        if new["unsure"] == OFFLINE_AFTER > old.get("unsure", 0): ask.append(f"**{name}** has refused the site watch for about a day. Please open it and check that it works.")
        return new, url, ask
    new.pop("unsure", None)
    if status == "down":
        new["fails"] = old.get("fails", 0) + 1
        if new["fails"] == OFFLINE_AFTER: new["offline"] = True
        if new["fails"] == REMOVE_AFTER: ask.append(f"**{name}** has not loaded for about a week. Take it off atdao.org, or leave it marked offline?")
        return new, url, ask
    new.pop("fails", None); new.pop("offline", None)
    if moved and not same_page(moved, site["url"]):
        if old.get("moving") == moved:               # seen twice in a row
            new.pop("moving", None)
            if PLAIN_URL.fullmatch(moved) and home_domain(moved) == home_domain(site["url"]) and not site.get("fixed"): url = moved
            elif old.get("asked_move") != moved:
                new["asked_move"] = moved
                ask.append(f"**{name}** now forwards to another address: `{moved[:200]}`. Should atdao.org link there?")
        else: new["moving"] = moved
    else: new.pop("moving", None)
    if title and title != old.get("title"):
        if good_title(name, title): new["title"] = title; new.pop("odd_title", None)
        elif title != old.get("odd_title"):
            new["odd_title"] = title
            ask.append(f"**{name}** has a title that needs a look before it is shown:\n\n      {title}")
    if desc and desc != old.get("description"):
        if "description" in old:
            ask.append(f"**{name}** rewrote its description. Should its text on atdao.org change too?\n\n  Before:\n\n      {old['description']}\n\n  Now:\n\n      {desc}")
        new["description"] = desc
    return new, url, ask


def public_pages():
    req = urllib.request.Request(f"https://api.github.com/users/{OWNER}/repos?per_page=100&type=owner", headers={"Accept": "application/vnd.github+json", "User-Agent": "atdao-site-watch"})
    if os.environ.get("GITHUB_TOKEN"): req.add_header("Authorization", "Bearer " + os.environ["GITHUB_TOKEN"])
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return sorted(x["name"] for x in json.load(r) if x["has_pages"] and not (x["private"] or x["fork"] or x["archived"]))
    except (OSError, ValueError) as err:
        print("could not list repositories:", err); return None


def main():
    dry = "--dry-run" in sys.argv
    state, projects = json.loads(STATE.read_text()), json.loads(PROJECTS.read_text())
    sites = projects + [{"id": "vitality", "name": "Vitality", "url": "https://vitality.atdao.org/", "fixed": True},
                        {"id": "vital", "name": "Vitality short address", "url": "https://vital.atdao.org/", "fixed": True}]
    seen = {s["id"]: look(s["url"]) for s in sites}
    for s in sites:
        if s.get("health") and seen[s["id"]][0] == "ok" and server_gone(s["health"]): seen[s["id"]] = ("down", None, "", "")
    for s in sites: print(s["id"], *map(repr, seen[s["id"]]))
    if not any(v[0] == "ok" for v in seen.values()):
        print("Nothing loaded, so the fault is most likely here. Changing nothing."); return
    known, asks = state["sites"], []
    for s in sites:
        known[s["id"]], url, ask = step(s, known.get(s["id"], {}), seen[s["id"]]); asks += ask
        if url: s["url"] = url
    repos = public_pages()
    if repos is not None:
        print("public Pages repositories:", repos)
        if state["repos"]: asks += [f"**{r}** is a new public site on your GitHub. Add it to atdao.org?" for r in repos if r not in state["repos"]]
        state["repos"] = sorted(set(state["repos"]) | set(repos))
    now = datetime.now(timezone.utc)
    if datetime.fromisoformat(state["alive"]) < now - timedelta(days=30): state["alive"] = now.date().isoformat() + "T00:00:00+00:00"   # GitHub stops schedules in quiet repositories
    body = "\n\n".join(f"- {a}" for a in asks)
    print("\nFor a person to decide:\n" + (body or "nothing"))
    if dry: return
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n")
    text = json.dumps(projects, ensure_ascii=False, indent=1)
    if text.strip() != PROJECTS.read_text().strip(): PROJECTS.write_text(text + "\n")
    if asks: DECISIONS.write_text("The site watch found something it does not decide by itself.\n\n" + body + "\n")


if __name__ == "__main__": main()
