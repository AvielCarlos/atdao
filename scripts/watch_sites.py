#!/usr/bin/env python3
"""Keeps atdao.org in step with the sites it links to, using only what those sites show publicly.

    python3 scripts/watch_sites.py --dry-run     look and report, change nothing
    python3 scripts/watch_sites.py               update src/sites.json and src/projects.json

It changes by itself: a site's own title line and description (shown as its own words in connectome/sites.json),
new pages on a site that has "news" in src/projects.json, an "offline" note (on and off), and a link that has moved
for good within the same domain. A project with a "health" address in src/projects.json also counts as offline
when the server behind it is gone, even if its page still loads. Everything else goes to /tmp/decisions.md for a person to decide:
unusual titles and descriptions, a site that no longer links back to atdao.org, moves to another domain or an odd address, sites that keep refusing to answer, long outages and new public sites.
Text from another site is data. It is length-limited here and escaped by scripts/build.py.
"""
import html, json, os, re, socket, ssl, sys, urllib.error, urllib.parse, urllib.request
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATE, PROJECTS = ROOT / "src/sites.json", ROOT / "src/projects.json"
DECISIONS = Path(os.environ.get("DECISIONS", "/tmp/decisions.md"))
OFFLINE_AFTER = 4      # checks in a row, about a day
REMOVE_AFTER = 28      # checks in a row, about a week
NEWS_DAYS, NEWS_KEPT = 30, 3   # how long a new page is shown, and how many per site
NEWS_FLOOD = 10        # more new pages than this at once is a rebuilt site, not news
OWNER = "AvielCarlos"
ODD = re.compile(r"404|not found|error|denied|just a moment|for sale|parked|suspended|under construction|https?:|www\.|[<>{}\x00-\x1f\u202a-\u202e\u2066-\u2069]", re.I)

# A title like this may be real, but it is also what a hijacked site would say, so a person looks first.
PITCH = re.compile(r"crypto|airdrop|bitcoin|\bnfts?\b|\btokens?\b|wallet|casino|betting|\bloans?\b|viagra|\bclaim\b|giveaway|winner|\bhacked\b|\bporn|\bxxx\b|password|verify your|act now|100% free|free money", re.I)
# The only kind of address this may put on atdao.org by itself: no quotes, brackets, spaces, ports or queries.
PLAIN_URL = re.compile(r"https://[a-z0-9.-]+(/[A-Za-z0-9._~/-]*)?")
# A new page that says one of these is not announced, whoever put it in the sitemap.
PRIVATE = re.compile(r"not for publication|\bconfidential\b|internal draft|investor portal|<meta[^>]+noindex", re.I)
HOME_LINK = re.compile(r"https://(www\.)?atdao\.org(?![\w.-])", re.I)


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


def look(url, page=None):
    """Returns (status, final address if it moved for good, title, description). Status is ok, down or unknown.
    A dictionary given as page is filled with the page's text and its final address."""
    opener = urllib.request.build_opener(Stay)
    at, moved, permanent = url, None, True
    for _ in range(6):
        if urllib.parse.urlsplit(at).scheme != "https": return "unknown", None, "", ""
        req = urllib.request.Request(at, headers={"User-Agent": "Mozilla/5.0 (compatible; atdao-site-watch/1.0; +https://atdao.org/)", "Accept": "text/html"})
        try:
            with opener.open(req, timeout=25) as r:
                if "html" not in r.headers.get("Content-Type", ""): return "unknown", None, "", ""
                text = r.read(2_000_000).decode("utf-8", "replace"); h = Head(); h.feed(text)
                if page is not None: page.update(html=text, url=at)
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


def grab(url, limit=3_000_000):
    """The text at an address, or None. It follows no redirect."""
    try:
        with urllib.request.build_opener(Stay).open(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; atdao-site-watch/1.0; +https://atdao.org/)"}), timeout=25) as r: return r.read(limit).decode("utf-8", "replace")
    except (OSError, ValueError) as err: print("  could not read", url, "-", err); return None


def links_back(page):
    """True or False when it is clear whether the front page links to atdao.org, None when it is not. Apps that draw themselves are read through their own scripts."""
    if HOME_LINK.search(page["html"]): return True
    host = urllib.parse.urlsplit(page["url"]).hostname
    for src in re.findall(r'<script[^>]+src=["\']([^"\']+)', page["html"])[:6]:
        at = urllib.parse.urljoin(page["url"], html.unescape(src))
        if urllib.parse.urlsplit(at).hostname != host or not at.startswith("https://"): continue
        text = grab(at)
        if text is None: return None
        if HOME_LINK.search(text): return True
    return False


def sitemap(site):
    """The addresses in a site's sitemap that count as news, or None when it can't be read."""
    text = grab(urllib.parse.urljoin(site["url"], "/sitemap.xml"))
    if text is None or "<urlset" not in text: return None
    top = urllib.parse.urljoin(site["url"], site["news"])
    urls = [html.unescape(u.strip()) for u in re.findall(r"<loc>(.*?)</loc>", text, re.S)]
    return [u for u in dict.fromkeys(urls) if PLAIN_URL.fullmatch(u) and u.startswith(top) and u != top][:2000]


def news(site, old, urls, today, read):
    """New pages on one site. urls is its sitemap, read(address) gives (status, title, text). Returns (new state, decisions)."""
    new, ask = dict(old), []
    if not urls: return new, ask                              # no sitemap today says nothing
    path = lambda u: urllib.parse.urlsplit(u).path
    shown = [n for n in old.get("latest", []) if n["url"] in urls and (today - date.fromisoformat(n["on"])).days < NEWS_DAYS]
    if "pages" not in old: fresh, known = [], set(map(path, urls))    # the first look sets the starting point
    else:
        known = set(old["pages"]); fresh = [u for u in urls if path(u) not in known]
        if len(fresh) > NEWS_FLOOD: print(f"  {site['name']}: {len(fresh)} new addresses at once, learned but not announced"); known |= set(map(path, fresh)); fresh = []
    for u in fresh:
        status, title, text = read(u)
        if status != "ok": continue                           # not open yet, so look again next time
        known.add(path(u))
        if PRIVATE.search(text): print("  kept quiet, marked private:", u); continue
        if 4 <= len(title) <= 120 and not ODD.search(title) and not PITCH.search(title): shown.insert(0, {"url": u, "title": title, "on": today.isoformat()})
        else: ask.append(f"**{site['name']}** has a new page, `{u[:200]}`, with a title that needs a look before it is shown:\n\n      {title}")
    new["pages"] = sorted(known)
    if shown: new["latest"] = shown[:NEWS_KEPT]
    else: new.pop("latest", None)
    return new, ask


def joined(site, old, back):
    """Whether a site still links to atdao.org. A link that was there and is gone twice in a row is raised once."""
    new = dict(old)
    if back is None: return new, []
    if back or not old.get("links_back"): new["links_back"] = back; new.pop("unlinked", None); return new, []
    if not old.get("unlinked"): new["unlinked"] = True; return new, []
    new["links_back"] = False; new.pop("unlinked")
    return new, [f"**{site['name']}** no longer links back to atdao.org. Was that meant?"]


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
        new["fails"] = min(old.get("fails", 0) + 1, REMOVE_AFTER)          # a long outage stops changing anything
        if new["fails"] == OFFLINE_AFTER: new["offline"] = True
        if new["fails"] == REMOVE_AFTER > old.get("fails", 0): ask.append(f"**{name}** has not loaded for about a week. Take it off atdao.org, or leave it marked offline?")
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
        if 20 <= len(desc) and not ODD.search(desc) and not PITCH.search(desc): new["about"] = desc
        elif "description" in old:
            ask.append(f"**{name}** rewrote its description in a way that needs a look before it is shown.\n\n  Before:\n\n      {old['description']}\n\n  Now:\n\n      {desc}")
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
    sites = projects + [{"id": "vitality", "name": "Vitality", "url": "https://vitality.atdao.org/", "fixed": True, "news": "/"},
                        {"id": "vital", "name": "Vitality short address", "url": "https://vital.atdao.org/", "fixed": True},
                        {"id": "links", "name": "Aviel Carlos links", "url": "https://links.atdao.org/", "fixed": True},
                        {"id": "relics", "name": "Ascension Relics", "url": "https://relics.atdao.org/", "fixed": True}]
    pages = {s["id"]: {} for s in sites}
    seen = {s["id"]: look(s["url"], pages[s["id"]]) for s in sites}
    for s in sites:
        if s.get("health") and seen[s["id"]][0] == "ok" and server_gone(s["health"]): seen[s["id"]] = ("down", None, "", "")
    for s in sites: print(s["id"], *map(repr, seen[s["id"]]))
    if not any(v[0] == "ok" for v in seen.values()):
        print("Nothing loaded, so the fault is most likely here. Changing nothing."); return
    known, asks, today = state["sites"], [], datetime.now(timezone.utc).date()
    def read(u):
        page = {}; status, _, title, _ = look(u, page); return status, title, page.get("html", "")
    for s in sites:
        known[s["id"]], url, ask = step(s, known.get(s["id"], {}), seen[s["id"]]); asks += ask
        if url: s["url"] = url
        if seen[s["id"]][0] != "ok": continue
        if s["id"] != "vital":                                # a short address that only forwards
            known[s["id"]], ask = joined(s, known[s["id"]], links_back(pages[s["id"]])); asks += ask
        if s.get("news"):
            known[s["id"]], ask = news(s, known[s["id"]], sitemap(s), today, read); asks += ask
        print(s["id"], "links back:", known[s["id"]].get("links_back"), "| pages known:", len(known[s["id"]].get("pages", [])), "| new:", [n["url"] for n in known[s["id"]].get("latest", [])])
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
