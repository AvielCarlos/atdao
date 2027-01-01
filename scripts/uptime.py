#!/usr/bin/env python3
"""Notices within the hour when a site or service of ours stops answering.

    python3 scripts/uptime.py --rehearse    look at everything plus a page that is really missing, tell no one
    python3 scripts/uptime.py               look, and open or close one issue per site (needs GH_TOKEN)

It only reads: a page is opened, a service is asked a question that stores nothing. It never sends a sign-up,
a count or a vote. Something that fails is looked at again after WAIT seconds, and only what fails both
times counts as down, so one slow answer wakes nobody. Each thing that is down gets one issue assigned to
the owner, which GitHub emails; the issue is closed by itself when the thing answers again.
"""
import json, os, socket, ssl, subprocess, sys, time, urllib.error, urllib.request

WAIT = 300
MISSING = ("a page that is really missing", "GET", "https://atdao.org/this-page-is-missing-on-purpose/", 200, "")
# name, method, address, the status a healthy one gives, words its answer must hold
WATCHED = [
    ("atdao.org", "GET", "https://atdao.org/", 200, "atdao"),
    ("links.atdao.org", "GET", "https://links.atdao.org/", 200, "<title"),
    ("stewardship.atdao.org", "GET", "https://stewardship.atdao.org/", 200, "<title"),
    ("vitality.atdao.org", "GET", "https://vitality.atdao.org/", 200, "<title"),
    ("relics.atdao.org", "GET", "https://relics.atdao.org/", 200, "<title"),
    ("service.atdao.org", "GET", "https://service.atdao.org/", 200, "<title"),
    ("work.atdao.org", "GET", "https://work.atdao.org/", 200, "<title"),
    # A service that has been removed answers 404 to everything, so each is asked something only it answers this way.
    ("the sign-up service", "OPTIONS", "https://atdao-forms.atdao.workers.dev/join", 204, ""),
    ("the visit counter", "GET", "https://atdao-count.atdao.workers.dev/count", 405, ""),
]
TITLE = "Down: "


class Stay(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None


def ask(method, url):
    """Returns (status, the first part of the answer), or (0, why) when nothing answered."""
    req = urllib.request.Request(url, method=method, headers={"User-Agent": "Mozilla/5.0 (compatible; atdao-uptime/1.0; +https://atdao.org/)", "Origin": "https://atdao.org", "Access-Control-Request-Method": "POST"} if method == "OPTIONS" else {"User-Agent": "Mozilla/5.0 (compatible; atdao-uptime/1.0; +https://atdao.org/)"})
    try:
        with urllib.request.build_opener(Stay).open(req, timeout=25) as r: return r.status, r.read(200000).decode("utf-8", "replace")
    except urllib.error.HTTPError as err: return err.code, ""
    except (urllib.error.URLError, socket.timeout, ssl.SSLError, ConnectionError, OSError) as err: return 0, str(getattr(err, "reason", err))[:120]


def fault(thing, ask=ask):
    """Empty when the thing is well, otherwise one plain sentence on what is wrong."""
    name, method, url, want, words = thing
    status, text = ask(method, url)
    if status == 0: return f"did not answer ({text})"
    if status != want: return f"answered {status}, not {want}"
    if words and words.lower() not in text.lower(): return "answered, but not with its own page"
    return ""


def down(things, ask=ask, wait=time.sleep, pause=WAIT):
    """Looks once, then once more at whatever failed. Returns {name: what is wrong} for what failed both times."""
    first = {t[0]: f for t in things if (f := fault(t, ask))}
    if not first: return {}
    wait(pause)
    return {t[0]: f for t in things if t[0] in first and (f := fault(t, ask))}


def plan(broken, open_issues, names):
    """What to tell the owner: (names to open an issue for, issue numbers to close). open_issues is {name: number}."""
    return [n for n in names if n in broken and n not in open_issues], [open_issues[n] for n in names if n in open_issues and n not in broken]


def gh(*a): return subprocess.run(["gh", *a], check=True, capture_output=True, text=True).stdout


def main():
    if "--rehearse" in sys.argv:
        broken = down(WATCHED + [MISSING], pause=20)
        for t in WATCHED + [MISSING]: print(f"{'DOWN' if t[0] in broken else 'ok  '}  {t[0]}" + (f": {broken[t[0]]}" if t[0] in broken else ""))
        if MISSING[0] not in broken: sys.exit("The missing page was not noticed, so this check would not notice an outage either.")
        if len(broken) > 1: sys.exit("Something of ours was really down during the rehearsal, see above.")
        return
    names = [t[0] for t in WATCHED]
    broken = down(WATCHED)
    for n in names: print(f"{'DOWN' if n in broken else 'ok  '}  {n}" + (f": {broken[n]}" if n in broken else ""))
    found = json.loads(gh("issue", "list", "--state", "open", "--search", f'"{TITLE}" in:title', "--json", "number,title", "--limit", "50"))
    open_issues = {i["title"][len(TITLE):]: i["number"] for i in found if i["title"].startswith(TITLE)}
    start, stop = plan(broken, open_issues, names)
    log = f"{os.environ.get('GITHUB_SERVER_URL', 'https://github.com')}/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/runs/{os.environ.get('GITHUB_RUN_ID', '')}"
    for n in start:
        url = next(t[2] for t in WATCHED if t[0] == n)
        gh("issue", "create", "--title", TITLE + n, "--assignee", os.environ["GITHUB_REPOSITORY_OWNER"], "--body",
           f"**{n}** {broken[n]}, twice, five minutes apart.\n\nAddress: {url}\n\nThis issue closes by itself when it answers again. Log: {log}")
    for number in stop: gh("issue", "close", str(number), "--comment", f"It answers again. Log: {log}")


if __name__ == "__main__": main()
