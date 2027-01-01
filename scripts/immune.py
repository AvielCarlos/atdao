#!/usr/bin/env python3
"""The site's immune system: it tells self from not-self, and it remembers.

Everything in this repository is published, so a stranger's script, a private file
or an unsafe workflow here is an infection. Each run looks with four senses:

  loads      pages may load scripts, styles, frames, media and forms only from the site itself
  scripts    scripts may name only the hosts listed in src/immune.json
  files      nothing private (keys, databases and their rows, spreadsheets of people) may be published
  workflows  GitHub Actions keep least permissions, trusted or pinned actions, no injectable text

and then with its memory: every antibody in src/immune.json is a past attack or fault,
here or elsewhere, kept as a pattern that must never appear again.

  python3 scripts/immune.py            check the repository
  python3 scripts/immune.py --live     also check the pages as the world is being served them
  python3 scripts/immune.py --learn ID --pattern REGEX --sample TEXT --from "what happened" [--where "*.js"]

It only reads this repository and this site's own public pages. It never probes anyone else.
It watches; it does not feel or know. A person decides what to do with what it finds.
"""
import argparse, datetime, fnmatch, json, os, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP = {".git", "node_modules", "__pycache__"}
TEXT = {".html", ".js", ".mjs", ".css", ".json", ".py", ".yml", ".yaml", ".md", ".txt", ".xml", ".svg", ".webmanifest", ".sql", ""}
OWN = {"src/immune.json", "scripts/immune.py", "tests/test_immune.py"}  # these describe infections, so they hold samples of them

TAG = re.compile(r"<(script|iframe|frame|link|img|form|object|embed|video|audio|source|track|base|input|button)\b([^>]*)>", re.I | re.S)
ATTR = re.compile(r"""\b(src|href|action|formaction|data|srcset|poster|rel)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", re.I)
LINK_LOADS = re.compile(r"stylesheet|preload|prefetch|prerender|modulepreload|import|icon|manifest|dns-prefetch|preconnect", re.I)
REFRESH = re.compile(r"""<meta\b[^>]*http-equiv\s*=\s*["']?refresh[^>]*>""", re.I)
URL = re.compile(r"""(?:https?:|wss?:)?//([a-z0-9.-]+\.[a-z]{2,})""", re.I)
INJECTABLE = re.compile(r"\$\{\{[^}]*github\.(head_ref|event\.(issue|pull_request|comment|review|discussion|head_commit|pages)[\w.\[\]*]*\.(title|body|message|name|email|ref|label|default_branch))[^}]*\}\}")


def rules(root=ROOT):
    return json.loads((Path(root) / "src" / "immune.json").read_text(encoding="utf-8"))


def files(root):
    for d, ds, fs in os.walk(root):
        ds[:] = [x for x in ds if x not in SKIP]
        for f in fs:
            p = Path(d) / f
            yield p.relative_to(root).as_posix(), p


def read(p):
    try:
        return p.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return ""


def host_ok(host, allowed):
    host = host.lower().rstrip(".")
    return any(host == a or host.endswith("." + a) for a in allowed)


def sense_loads(name, html, r):
    """Pages load code, frames, media and forms only from the site itself."""
    allowed = r["self"] + r["may_load_from"]
    out = []
    for tag, rest in TAG.findall(html):
        attrs = {k.lower(): (a or b or c).strip("\"' ") for k, a, b, c in ATTR.findall(rest)}
        if tag.lower() == "link" and not LINK_LOADS.search(attrs.get("rel", "")):
            continue
        for k, v in attrs.items():
            if k == "rel":
                continue
            if re.match(r"\s*(javascript|vbscript):", v, re.I) or (re.match(r"\s*data:", v, re.I) and tag.lower() in ("script", "iframe", "frame", "object", "embed")):
                out.append(f"{name}: <{tag}> runs code from its own {k}")
            for h in URL.findall(v):
                if not host_ok(h, allowed):
                    out.append(f"{name}: <{tag}> reaches outside the site, to {h}")
    for m in REFRESH.findall(html):
        for h in URL.findall(m):
            if not host_ok(h, r["self"] + r["may_redirect_to"]):
                out.append(f"{name}: the page sends visitors away to {h}")
    for h in re.findall(r"""\bhref\s*=\s*["']?\s*((?:javascript|vbscript):)""", html, re.I):
        out.append(f"{name}: a link runs code ({h})")
    return out


def sense_scripts(name, js, r):
    """Scripts name only hosts we know."""
    allowed = r["self"] + r["scripts_may_name"]
    return [f"{name}: the script names a host it has no reason to know, {h}" for h in sorted(set(URL.findall(js))) if not host_ok(h, allowed)]


def sense_files(names, r):
    """Nothing private is published."""
    pats = [re.compile(p, re.I) for p in r["never_publish"]]
    return [f"{n}: this kind of file must never be published" for n in names if any(p.search(n) for p in pats)]


def sense_workflow(name, y, r):
    """Workflows keep least permissions, trusted or pinned actions, and no injectable text."""
    out = []
    if not re.search(r"^permissions:", y, re.M):
        out.append(f"{name}: no top-level permissions, so every job gets the default ones")
    if re.search(r"permissions:\s*write-all", y):
        out.append(f"{name}: write-all permissions")
    if re.search(r"^\s*pull_request_target\s*:|^on:.*pull_request_target|^\s*-\s*pull_request_target", y, re.M):
        out.append(f"{name}: pull_request_target runs a stranger's pull request with this repository's secrets")
    for owner, ref in re.findall(r"uses:\s*([\w.-]+)/[^@\s]+@(\S+)", y):
        if owner not in r["trusted_action_owners"] and not re.fullmatch(r"[0-9a-f]{40}", ref):
            out.append(f"{name}: an action from {owner} is not pinned to an exact commit")
    for line in y.splitlines():
        if INJECTABLE.search(line) and not re.match(r"\s*(-\s*)?if:", line):
            out.append(f"{name}: text that a stranger can write is placed where it could run as a command")
    return out


def sense_memory(name, text, r):
    """Every antibody is something that must never appear again."""
    out = []
    for a in r["antibodies"]:
        if any(fnmatch.fnmatch(name, w.strip()) or fnmatch.fnmatch(name.rsplit("/", 1)[-1], w.strip()) for w in a.get("where", "*").split(",")):
            if re.search(a["pattern"], text):
                out.append(f"{name}: antibody {a['id']} recognised it. {a['from']}")
    return out


def examine(root=ROOT):
    root, r, found, names = Path(root), rules(root), [], []
    for name, p in files(root):
        names.append(name)
        if name in OWN or p.suffix.lower() not in TEXT:
            continue
        text = read(p)
        if p.suffix == ".html":
            found += sense_loads(name, text, r)
        if p.suffix in (".js", ".mjs") and not name.startswith(("tests/", "scripts/")):
            found += sense_scripts(name, text, r)
        if name.startswith(".github/workflows/"):
            found += sense_workflow(name, text, r)
        if p.suffix == ".sql" and re.search(r"(?i)\binsert\s+into\b|\bcopy\s+\S+.*\bfrom\s+stdin", text):
            found.append(f"{name}: a database file that holds rows of data must never be published; a schema alone is fine")
        found += sense_memory(name, text, r)
    return found + sense_files(names, r)


def examine_live(root=ROOT):
    """Look at the pages as they are served, which catches a change made at the host or the domain."""
    r, found = rules(root), []
    for url in re.findall(r"<loc>(.*?)</loc>", read(Path(root) / "sitemap.xml")):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "atdao-immune/1 (+https://atdao.org/)"})
            with urllib.request.urlopen(req, timeout=20) as s:
                final, html = s.geturl(), s.read(2_000_000).decode("utf-8", "replace")
        except Exception as e:  # an outage is the site watch's job, not an infection
            print(f"  could not read {url}: {e}")
            continue
        if not host_ok(re.sub(r"^https?://([^/]+).*", r"\1", final), r["self"]) or not final.startswith("https://"):
            found.append(f"{url}: visitors end up at {final}")
        found += sense_loads(url, html, r) + sense_memory(url.rstrip("/") + "/index.html", html, r)
    return found


def learn(a, root=ROOT):
    """Turn an attack or a fault into a permanent check. The sample proves the antibody works."""
    p = Path(root) / "src" / "immune.json"
    r = json.loads(p.read_text(encoding="utf-8"))
    if any(x["id"] == a.learn for x in r["antibodies"]):
        sys.exit(f"An antibody named {a.learn} already exists.")
    if not re.search(a.pattern, a.sample):
        sys.exit("The pattern does not catch the sample, so it would protect nothing.")
    r["antibodies"].append({"id": a.learn, "learned": datetime.date.today().isoformat(), "from": a.origin, "where": a.where, "pattern": a.pattern, "sample": a.sample})
    p.write_text(json.dumps(r, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    hits = [f for f in examine(root) if f"antibody {a.learn} " in f]
    print(f"Learned {a.learn}." + (" It already recognises:\n  " + "\n  ".join(hits) if hits else " The site is clear of it."))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--live", action="store_true")
    ap.add_argument("--report", help="write what was found to this file, for the workflow to raise")
    ap.add_argument("--learn", metavar="ID")
    ap.add_argument("--pattern"), ap.add_argument("--sample"), ap.add_argument("--from", dest="origin"), ap.add_argument("--where", default="*")
    a = ap.parse_args()
    if a.learn:
        if not (a.pattern and a.sample and a.origin):
            sys.exit("--learn needs --pattern, --sample and --from.")
        learn(a)
        sys.exit(0)
    found = examine() + (examine_live() if a.live else [])
    n = len(rules()["antibodies"])
    if not found:
        print(f"Immune check passed: four senses and {n} antibodies found nothing foreign.")
        sys.exit(0)
    print("Immune check found something foreign:\n  " + "\n  ".join(found))
    if a.report:
        Path(a.report).write_text("The immune check found something that does not belong. Nothing was changed; this needs a person.\n\n" + "\n".join(f"- {f}" for f in found) + "\n\nIf it is an attack or a fault, fix it, then teach the system so it never returns: `python3 scripts/immune.py --learn`. If it is something you added on purpose, list the host in `src/immune.json`.\n", encoding="utf-8")
    sys.exit(1)
