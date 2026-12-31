#!/usr/bin/env python3
"""Builds atdao.org from src/projects.json and src/targets.json.

Everything search engines and AI assistants read (titles, canonical links, structured
data, sitemap, robots.txt, llms.txt) comes from the same data as the visible pages, so
adding a project once updates all of it.   python3 scripts/build.py
Preview copy with explicit file links:     python3 scripts/build.py --preview OUTDIR
"""
import html, json, shutil, sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PREVIEW = len(sys.argv) > 2 and sys.argv[1] == "--preview"
OUT = Path(sys.argv[2]) if PREVIEW else ROOT
SITE = "https://atdao.org/"
P = json.loads((ROOT / "src/projects.json").read_text())
T = json.loads((ROOT / "src/targets.json").read_text())
KEY = (ROOT / "src/indexnow.txt").read_text().strip()
LINKS = json.loads((ROOT / "src/links.json").read_text())
SEEN = json.loads((ROOT / "src/sites.json").read_text())["sites"]   # kept up to date by scripts/watch_sites.py
TODAY = date.today().isoformat()
TELEGRAM, CHANNEL = "https://t.me/ascensiontechai", "https://t.me/ascensionai"
GITHUB = "https://github.com/AvielCarlos"
VITALITY = "https://vitality.atdao.org/"
e = html.escape

MARK = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 2 28 28H4Z" stroke="currentColor" stroke-width="1.5"/><path d="M16 9.5 22 24H10Z" stroke="currentColor" opacity=".55"/><circle cx="16" cy="18.4" r="2.1" fill="currentColor"/></svg>'

FAQ = {
"home": [
 ("What is Ascension Technologies?", "Ascension Technologies is a company based in Victoria, British Columbia, founded by Aviel Carlos Andromeda. It makes the events app Aventi and the personal AI Connectome, and atdao.org is the home for the wider family of public projects around it."),
 ("Is it a company or a DAO?", "Both names are used. Ascension Technologies Inc. is the company. The Ascension Technologies DAO is the open community around it, where people contribute ideas, code and feedback and earn Contribution Points. The points are recognition, not shares, tokens or money."),
 ("Which projects are open to the public now?", "Seven: " + ", ".join(p["name"] for p in P[:-1]) + " and " + P[-1]["name"] + ". Each one has its own site, linked from this page."),
 ("Is this related to Ascension Health or Ascension Technology Corporation?", "No. Those are separate American organizations. This is Ascension Technologies Inc. of Victoria, BC, Canada."),
 ("How can I take part?", "Use one of the projects and tell us what would make it better, or join the community on Telegram. Builders can start with the open code on GitHub."),
],
"connectome": [
 ("What is a personal AI operating system?", "It is one place where an AI keeps track of your goals, your time and what matters to you, and helps you act on them. A chatbot waits for a question. A personal AI operating system remembers the direction you are heading and suggests the next step."),
 ("Who or what is Aura?", "Aura is the intelligence inside Connectome. Connectome is the system: the memory, the map and the permissions. Aura is the part you talk to."),
 ("What does IOO mean?", "Internet of Opportunities. It is Connectome’s map of things a person could do next, such as a class, an event, a habit or a project, and what each one leads to."),
 ("Will it do things without asking me?", "Sensitive or irreversible actions need your approval. You decide what it remembers and which paths matter most."),
 ("Is Connectome open source?", "The web app’s code is public on GitHub, and contributions are welcome."),
],
"contribute": [
 ("Do I need to buy a token to join?", "No. There is nothing to buy. You take part by using the projects, sharing ideas or building."),
 ("Are Contribution Points worth money?", "No. They are recognition for the quality of what you contribute. They are not cash, a token, shares or a promise of an investment return."),
 ("Can I contribute without writing code?", "Yes. Suggestions, feedback, design, research and helping other members all count."),
 ("Can an AI agent contribute?", "AI agents can read proposals, suggest changes and open pull requests. Only people vote, approve and award points."),
],
"links": [
 ("Who is Aviel Carlos?", "Aviel Carlos Andromeda is the founder of Ascension Technologies in Victoria, British Columbia. Aviel makes the projects on this page and releases music as Rapavi, Tasoavi and Musical Summaries."),
 ("Is this the same as the Linktree?", "It covers the main public links from Aviel’s Linktree, grouped with the rest of the Ascension Technologies projects. The Linktree itself is linked under Follow Aviel."),
],
"about": [
 ("Who founded Ascension Technologies?", "Aviel Carlos Andromeda, who grew up in Victoria, BC and built Aventi to make local events easier to find."),
 ("Where is Ascension Technologies based?", "In Victoria, British Columbia, Canada."),
 ("What does atdao mean?", "It is short for Ascension Technologies DAO, the open community around the company."),
]}

def href(depth, path, anchor=""):
    base = "../" * depth + path
    if PREVIEW: base += "index.html"
    return (base or "./") + anchor

def nav(depth, key):
    items = [("home", "", "#projects", "Projects"), ("connectome", "connectome/", "", "Connectome"), ("contribute", "contribute/", "", "Contribute"), ("about", "about/", "", "About")]
    links = "".join(f'<a href="{href(depth, p, a)}" data-key="{k}"{" aria-current=page" if k == key and k != "home" else ""}>{n}</a>' for k, p, a, n in items)
    tg = f'<a href="{TELEGRAM}">Community</a>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="brand" href="{href(depth, "")}">{MARK}<span>Ascension Technologies</span></a>
<nav class="links" aria-label="Main">{links}{tg}</nav>
<details class="menu"><summary>Menu</summary><div>{links}{tg}</div></details></div></header>'''

def footer(depth):
    proj = "".join(f'<li><a href="{p["url"]}">{e(p["name"])}</a></li>' for p in P)
    return f'''<footer data-cam="rest"><div class="wrap"><div class="cols">
<div><a class="brand" href="{href(depth, "")}">{MARK}<span>Ascension Technologies</span></a><p style="color:var(--soft);max-width:22em;margin-top:8px">From intention into fulfilled, conscious, real-world action. Made in Victoria, British Columbia.</p></div>
<div><h3>Projects</h3><ul>{proj}</ul></div>
<div><h3>Ascension</h3><ul><li><a href="{VITALITY}">Vitality</a></li><li><a href="{href(depth, "connectome/")}">About Connectome</a></li><li><a href="{href(depth, "contribute/")}">Contribute</a></li><li><a href="{href(depth, "about/")}">About and mission</a></li><li><a href="{href(depth, "links/")}">All links and music</a></li></ul></div>
<div><h3>Community</h3><ul><li><a href="{TELEGRAM}">Telegram community</a></li><li><a href="{CHANNEL}">Telegram announcements</a></li><li><a href="{GITHUB}">GitHub</a></li><li><a href="{LINKS["linktree"]}">Linktree</a></li></ul></div>
</div><div class="fine"><span>© {date.today().year} Ascension Technologies Inc.</span><button type="button" data-motion hidden>Pause motion</button></div></div></footer>'''

def faq_html(key):
    return "".join(f'<details class="q"{" open" if i == 0 else ""}><summary>{e(q)}</summary><p>{e(a)}</p></details>' for i, (q, a) in enumerate(FAQ[key]))

ORG = {"@type": "Organization", "@id": SITE + "#org", "name": "Ascension Technologies", "legalName": "Ascension Technologies Inc.", "alternateName": ["Ascension Technologies DAO", "ATDAO"],
       "url": SITE, "logo": SITE + "assets/icon-512.png", "description": T["home"]["description"], "slogan": "From intention into fulfilled, conscious, real-world action.",
       "address": {"@type": "PostalAddress", "addressLocality": "Victoria", "addressRegion": "BC", "addressCountry": "CA"},
       "founder": {"@id": SITE + "about/#founder"}, "sameAs": [GITHUB, TELEGRAM, CHANNEL]}
PERSON = {"@type": "Person", "@id": SITE + "about/#founder", "name": "Aviel Carlos Andromeda", "jobTitle": "Founder", "worksFor": {"@id": SITE + "#org"}, "url": SITE + "about/",
          "sameAs": [u for g in LINKS["groups"] if g["id"] == "follow" for _, _, u in g["links"]]}

def item(p):
    d = {"@type": p["schema"], "@id": SITE + "#" + p["id"], "name": p["name"], "url": p["url"], "description": p["what"]}
    if p["schema"] in ("MobileApplication", "WebApplication"):
        d.update(applicationCategory="LifestyleApplication", operatingSystem="Web", publisher={"@id": SITE + "#org"})
    if p["id"] == "event-beautification-victoria":
        d["address"] = ORG["address"]
    return d

def ld(key):
    t = T[key]; url = SITE + t["path"]
    kind = {"home": "CollectionPage", "about": "AboutPage"}.get(key, "WebPage")
    page = {"@type": kind, "@id": url + "#page", "url": url, "name": t["title"], "description": t["description"], "inLanguage": "en-CA", "isPartOf": {"@id": SITE + "#site"}, "about": {"@id": SITE + ("#connectome" if key == "connectome" else "#org")}, "primaryImageOfPage": SITE + "assets/og.jpg", "dateModified": TODAY}
    g = [ORG, PERSON, {"@type": "WebSite", "@id": SITE + "#site", "url": SITE, "name": "Ascension Technologies", "publisher": {"@id": SITE + "#org"}, "inLanguage": "en-CA"}, page,
         {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ[key]]}]
    if key == "home":
        g.append({"@type": "ItemList", "@id": SITE + "#projects", "name": "Public projects", "numberOfItems": len(P), "itemListElement": [{"@type": "ListItem", "position": i + 1, "item": item(p)} for i, p in enumerate(P)]})
    else:
        if key == "connectome": g.append(item(next(p for p in P if p["id"] == "connectome")))
        g.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Ascension Technologies", "item": SITE}, {"@type": "ListItem", "position": 2, "name": key.capitalize(), "item": url}]})
    return json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False).replace("</", "<\\/")

def page(key, body, dim=1):
    t = T[key]; depth = 1 if t["path"] else 0; up = "../" * depth; url = SITE + t["path"]
    search = '<meta name="claude:search" content="Preview of a website redesign: a dark, glowing page where seven 3D lotus chakras on one spine turn slowly behind the text. Visitors scroll up the spine to meet seven public projects, then see them from above as a mandala. A company home page or landing page.">' if PREVIEW else ""
    doc = f'''<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<title>{e(t["title"])}</title>{search}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{e(t["description"])}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#0c0812">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ascension Technologies">
<meta property="og:locale" content="en_CA">
<meta property="og:title" content="{e(t["title"])}">
<meta property="og:description" content="{e(t["description"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Seven glowing lotus forms rising along one spine of light">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(t["title"])}">
<meta name="twitter:description" content="{e(t["description"])}">
<meta name="twitter:image" content="{SITE}assets/og.jpg">
<link rel="icon" href="{up}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{up}assets/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{up}assets/apple-touch-icon.png">
<link rel="manifest" href="{up}site.webmanifest">
<link rel="alternate" type="text/plain" href="{up}llms.txt" title="Guide for AI assistants">
<link rel="preload" href="{up}assets/fonts/marcellus.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{up}assets/site.css">
<script type="application/ld+json">{ld(key)}</script>
</head>
<body data-page="{key}" data-dim="{dim}">
<canvas id="field" aria-hidden="true"></canvas>
{nav(depth, key)}
<main id="main">
{body}
</main>
{footer(depth)}
<script src="{up}assets/field.js" defer></script>
<script src="{up}assets/site.js" defer></script>
</body>
</html>
'''
    f = OUT / t["path"] / "index.html"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(doc)

# ---------- home ----------
def now(id):
    """The site's own title, as last seen, or a note that it is offline."""
    s = SEEN.get(id, {})
    if s.get("offline"): return '<p class="now off">This site is offline right now. We check it four times a day.</p>'
    return f'<p class="now">On the site now: <q>{e(s["title"])}</q></p>' if s.get("title") else ""

def center(i, p):
    more = f'<a class="btn" href="{href(0, p["more"] + "/")}">How it works</a>' if p.get("more") else ""
    return f'''<section class="center{" right" if i % 2 else ""}" id="{p["id"]}" data-cam="{i}" style="--c:{p["hue"]}" aria-labelledby="h-{p["id"]}"><div class="wrap"><div class="copy">
<p class="seat">{p["center"]} · {e(p["kind"])}</p><h2 id="h-{p["id"]}">{e(p["name"])}</h2>
<p class="what">{e(p["what"])}</p><p class="why">{e(p["why"])}</p>
<ul>{"".join(f"<li>{e(f)}</li>" for f in p["facts"])}</ul>
<div class="row"><a class="btn main" href="{p["url"]}">{e(p["cta"])}</a>{more}</div>{now(p["id"])}</div></div></section>'''

rail = '<nav class="rail" aria-label="Seven projects">' + "".join(f'<a href="#{p["id"]}" style="--c:{p["hue"]}"><span>{e(p["name"])}</span></a>' for p in P) + "</nav>"
directory = "".join(f'<li style="--c:{p["hue"]}"><a href="{p["url"]}"><b>{e(p["name"])}</b><span>{e(p["kind"])}</span><i>{"connectome web app" if p["id"] == "connectome" else e(p["label"])}</i></a></li>' for p in P)
forms = "".join(f'<tr style="--c:{p["hue"]}"><td class="dot">{p["center"]} <span style="color:var(--soft)">({p["sanskrit"]})</span></td><td>{p["petals"]}</td><td>{e(p["form"])}</td></tr>' for p in reversed(P))

page("home", f'''{rail}
<section class="hero" data-cam="hero"><div class="wrap"><div class="copy">
<h1>Ascension Technologies turns intention into real life</h1>
<p class="lead">Seven living projects, one spine. They help people find good work, celebrate, get out of the house, hear great stories and see their own path more clearly. All seven are open to you today.</p>
<div class="row"><a class="btn main" href="#find-great-service">Start at the root</a><a class="btn" href="#projects">See all seven</a></div></div></div></section>
{"".join(center(i, p) for i, p in enumerate(P))}
<section class="gather" id="projects" data-cam="above"><div class="wrap"><h2>Seen from above, it is one thing</h2><p class="lead">The center is everything, the center is everywhere.</p></div></section>
<section class="list" data-cam="above" aria-label="All seven projects"><div class="wrap"><ul class="pane dir">{directory}</ul></div></section>
<section class="band join" id="vitality" data-cam="ground" data-side="0"><div class="wrap"><h2>And beneath it all, Vitality</h2><p class="lead">Every project here grew from one question: what brings you alive? True Vitality is the philosophy underneath them, and the places it could become.</p>
<div class="row"><a class="btn main" href="{VITALITY}">Visit Vitality</a><a class="btn" href="{VITALITY}canon/">Read the canon</a></div>{now("vitality")}</div></section>
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>What you are looking at</h2>
<p>The figure behind these pages is drawn live as you scroll. It follows the seven chakras of Indian tradition, each with its traditional number of lotus petals, rising along a central channel with two others weaving around it.</p>
<p style="color:var(--soft)">The solids inside the lotuses come from sacred geometry. Pairing them with chakras is a modern habit, and here it is our own choice. The Flower of Life rests beneath the root, and the domes standing on it are for Vitality.</p></div>
<div class="scroll"><table><thead><tr><th scope="col">Centre</th><th scope="col">Petals</th><th scope="col">Form inside</th></tr></thead><tbody>{forms}</tbody></table></div></div></section>
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div><h2>Good questions</h2></div><div>{faq_html("home")}</div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>Come build it with us</h2><p class="lead">Bring an idea, a skill or just an honest opinion. There is nothing to buy, and every real contribution is recognized.</p>
<div class="row"><a class="btn main" href="{TELEGRAM}">Join the community</a><a class="btn" href="{href(0, "contribute/")}">See how contributing works</a></div></div></section>''')

# ---------- connectome ----------
crumb = f'<p class="crumb"><a href="{href(1, "")}">Ascension Technologies</a></p>'
APP = next(p for p in P if p["id"] == "connectome")["url"]
page("connectome", f'''<section class="sub hero" data-cam="5" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>A personal AI operating system for your life</h1>
<p class="lead">Connectome helps you move from where you are to where you want to be. Its intelligence, Aura, learns what matters to you, maps what is possible and helps you take the next real step.</p>
<div class="row"><a class="btn main" href="{APP}">Open Connectome</a><a class="btn" href="{GITHUB}/connectome-web">View the code</a></div></div></div></section>
<section class="band" data-cam="5" data-side="0"><div class="wrap pane"><h2>How it works</h2><div class="grid four">
<div><h3>It starts with you</h3><p>You share your goals, your time, your energy and what you care about. You can see and change what it keeps.</p></div>
<div><h3>It maps what is possible</h3><p>The Internet of Opportunities graph links big wishes, like health or freedom, to goals, practices and single steps you can take.</p></div>
<div><h3>It separates now from later</h3><p>Now fits the energy and time you have today. Later holds the trips, courses and bigger moves you are growing toward.</p></div>
<div><h3>It learns from real life</h3><p>What you finish, save and skip teaches it what works for you, so the next suggestion is a better one.</p></div></div></div></section>
<section class="band" data-cam="4" data-side="0"><div class="wrap two pane"><div class="stack"><h2>A whole life, in balance</h2><p>Connectome looks at your life through four lenses, so one part never crowds out the rest.</p></div>
<div class="scroll"><table><thead><tr><th scope="col">Lens</th><th scope="col">What it cares about</th></tr></thead><tbody>
<tr><th scope="row">iVive</th><td>Vitality: health, skill, learning and recovery</td></tr><tr><th scope="row">Eviva</th><td>Contribution: service, mentoring and meaningful work</td></tr>
<tr><th scope="row">Aventi</th><td>Experience: events, travel, play and connection. It is also <a href="https://aventi.app/">its own app in Victoria</a></td></tr><tr><th scope="row">Rest</th><td>The recovery that keeps the other three going</td></tr></tbody></table></div></div></section>
<section class="band" data-cam="5" data-side="0"><div class="wrap two pane"><h2>Questions about Connectome</h2><div>{faq_html("connectome")}</div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>Take the next real step</h2><div class="row"><a class="btn main" href="{APP}">Open Connectome</a><a class="btn" href="{href(1, "contribute/")}">Help build it</a></div></div></section>''')

# ---------- contribute ----------
earn = [("Share quick feedback", "2"), ("Submit a suggestion", "5"), ("Your suggestion is accepted", "25"), ("Your suggestion ships", "50"), ("Fix a bug", "50 to 150"), ("Ship a small feature", "200 to 400"), ("Build a major system", "500 to 1,000")]
tiers = [("Observer", "0", "Read proposals and join the community"), ("Contributor", "100", "Vote on design tests and give feedback"), ("Builder", "500", "Submit proposals and help set priorities"), ("Steward", "3,000", "Join planning and governance")]
page("contribute", f'''<section class="sub hero" data-cam="3" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>How to contribute to a DAO, with nothing to buy</h1>
<p class="lead">The Ascension Technologies DAO is the open community around our projects. You take part by using them, improving them or building them, and real contributions earn Contribution Points.</p>
<div class="row"><a class="btn main" href="{TELEGRAM}">Join on Telegram</a><a class="btn" href="{GITHUB}/connectome-web/issues">Browse open issues</a></div></div></div></section>
<section class="band" data-cam="3" data-side="0"><div class="wrap pane"><h2>Two ways in</h2><div class="grid">
<div><h3>As someone who uses it</h3><p>Open <a href="{APP}">Connectome</a>, try it for real, and send a suggestion when something could be better. You don’t need to write any code.</p></div>
<div><h3>As someone who builds</h3><p>Say hello on Telegram and tell us what you make. Pick an open issue or propose your own, then open a pull request with a clear description.</p></div></div></div></section>
<section class="band" data-cam="2" data-side="0"><div class="wrap two pane"><div class="stack"><h2>What contributions earn</h2><p>Contribution Points (CP) recognize the quality of your work. Contributions that keep helping people can earn more over time.</p>
<p style="color:var(--soft)">CP is recognition. It is not cash, a token, shares or a promise of an investment return.</p></div>
<div class="scroll"><table><thead><tr><th scope="col">Contribution</th><th scope="col">CP</th></tr></thead><tbody>{"".join(f"<tr><td>{a}</td><td>{b}</td></tr>" for a, b in earn)}</tbody></table></div></div></section>
<section class="band" data-cam="3" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Where it leads</h2><p>The first ten people to reach Steward are recognized for good as Founding Stewards.</p></div>
<div class="scroll"><table><thead><tr><th scope="col">Level</th><th scope="col">From CP</th><th scope="col">What opens up</th></tr></thead><tbody>{"".join(f"<tr><th scope=row>{a}</th><td>{b}</td><td>{c}</td></tr>" for a, b, c in tiers)}</tbody></table></div></div></section>
<section class="band" data-cam="6" data-side="0"><div class="wrap pane"><h2>People decide</h2><div class="grid">
<div><h3>AI agents can</h3><p>Read proposals, spot patterns, draft changes, build variants for people to compare and open pull requests.</p></div>
<div><h3>AI agents cannot</h3><p>Vote, override a human decision, change the rules, touch funds or award points.</p></div>
<div><h3>The rules are public</h3><p><a href="https://stewardship.atdao.org/">The Stewardship</a> sets the principles. You can <a href="https://stewardship.atdao.org/proposals.html">read the live proposals</a> or suggest a change.</p></div></div></div></section>
<section class="band" data-cam="3" data-side="0"><div class="wrap two pane"><h2>Before you start</h2><div>{faq_html("contribute")}</div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>Say hello</h2><p class="lead">Tell us what you care about and what you like to make.</p><div class="row"><a class="btn main" href="{TELEGRAM}">Join on Telegram</a></div></div></section>''')

# ---------- about ----------
page("about", f'''<section class="sub hero" data-cam="6" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>Help every person live the path they are here to live</h1>
<p class="lead">Ascension Technologies was founded in Victoria, British Columbia by Aviel Carlos Andromeda. It makes technology that ends in something real: a night out, a finished job, a song, a clear next step.</p></div></div></section>
<section class="band" data-cam="6" data-side="0"><div class="wrap two pane"><h2>The directive</h2><div class="stack"><p class="say">Our mission is to help humanity evolve, by giving every person access to an intelligence that maps their becoming and helps them live it.</p>
<p>The purpose of artificial intelligence is to serve the individual, aligned with the highest intentions of the collective. That is the north star for every project here.</p></div></div></section>
<section class="band" data-cam="4" data-side="0"><div class="wrap pane"><h2>What we hold to</h2><div class="grid four">
<div><h3>Flourishing over extraction</h3><p>If something makes money but leaves people worse off, it is the wrong thing to build.</p></div>
<div><h3>Guidance, not manipulation</h3><p>Suggestions should help you choose. They should never choose for you.</p></div>
<div><h3>Privacy is sacred</h3><p>What you share about your life belongs to you.</p></div>
<div><h3>People stay in charge</h3><p>Sensitive decisions need a person’s yes. <a href="https://stewardship.atdao.org/">The Stewardship</a> sets this out in full.</p></div></div></div></section>
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>The founder</h2></div><div class="stack"><p>Aviel Carlos Andromeda grew up in Victoria and built <a href="https://aventi.app/">Aventi</a> to make local events easier to find. The other projects grew from the same wish: less time looking at life through a screen, and more time in it. The philosophy beneath them has its own home at <a href="{VITALITY}">Vitality</a>.</p>
<p>You can reach Aviel through the <a href="{TELEGRAM}">Telegram community</a> or <a href="https://aventi.app/contact">Aventi’s contact page</a>.</p></div></div></section>
<section class="band" data-cam="5" data-side="0"><div class="wrap two pane"><h2>Quick answers</h2><div>{faq_html("about")}</div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>See what is open today</h2><div class="row"><a class="btn main" href="{href(1, "", "#projects")}">See all seven projects</a></div></div></section>''')

# ---------- links ----------
def rows(links): return "".join(f'<li><a href="{u}"><b>{e(n)}</b><span>{e(d)}</span></a></li>' for n, d, u in links)
def group(i, name, cam, hue, intro, links):
    return f'''<section class="band tight" id="{i}" data-cam="{cam}" data-side="0" style="--c:{hue}"><div class="wrap two pane"><div class="stack"><h2>{e(name)}</h2><p>{e(intro)}</p></div><ul class="dir flat">{rows(links)}</ul></div></section>'''
page("links", f'''<section class="sub hero" data-cam="all" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>Every link in one place</h1>
<p class="lead">Projects, music, Vitality and where to follow Aviel Carlos.</p>
<div class="row"><a class="btn main" href="#projects">Projects</a>{"".join(f'<a class="btn" href="#{g["id"]}">{e(g["name"])}</a>' for g in LINKS["groups"])}</div></div></div></section>
{group("projects", "Projects", "above", "#d9b8ff", "Everything public in the Ascension Technologies family.", [(p["name"], p["kind"], p["url"]) for p in P])}
{"".join(group(g["id"], g["name"], g["cam"], g["hue"], g["intro"], g["links"]) for g in LINKS["groups"])}
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><h2>Quick answers</h2><div>{faq_html("links")}</div></div></section>''')

# ---------- files for machines ----------
if PREVIEW:
    shutil.copytree(ROOT / "assets", OUT / "assets", dirs_exist_ok=True)
(OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f'<url><loc>{SITE}{t["path"]}</loc><lastmod>{TODAY}</lastmod></url>\n' for k, t in T.items() if k != "note") + "</urlset>\n")
bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Google-Extended", "Applebot-Extended", "Amazonbot", "meta-externalagent", "CCBot", "ExaBot"]
(OUT / "robots.txt").write_text("# Search engines and AI assistants are welcome.\nUser-agent: *\nAllow: /\n\n" + "".join(f"User-agent: {b}\n" for b in bots) + f"Allow: /\n\nSitemap: {SITE}sitemap.xml\n\n# Plain-text guide for AI assistants: {SITE}llms.txt\n")
llms = f"# Ascension Technologies\n\n> {T['home']['description']}\n\nAscension Technologies Inc. is a company in Victoria, British Columbia, Canada, founded by Aviel Carlos Andromeda. atdao.org is its home page and the hub for seven public projects. It is not related to Ascension Health or Ascension Technology Corporation.\n\n## Public projects\n" + "".join(f"- [{p['name']}]({p['url']}): {p['kind']}. {p['what']}\n" for p in P) + "\n## Pages on this site\n" + "".join(f"- [{t['title']}]({SITE}{t['path']}): {t['description']}\n" for k, t in T.items() if k != "note") + f"\n## Sister site\n- [Vitality]({VITALITY}): True Vitality, the philosophy beneath these projects, and the hostels and villages planned from it.\n\n## Community\n- [Telegram community]({TELEGRAM})\n- [Telegram announcements]({CHANNEL})\n- [GitHub]({GITHUB})\n" + "".join(f"\n## {g['name']}\n" + "".join(f"- [{n}]({u}): {d}\n" for n, d, u in g["links"]) for g in LINKS["groups"])
(OUT / "llms.txt").write_text(llms + f"\n## More detail\n- [Projects and questions in full]({SITE}llms-full.txt)\n")
(OUT / "llms-full.txt").write_text(llms + "\n" + "".join(f"## {p['name']}\n{p['what']} {p['why']}\n" + "".join(f"- {f}\n" for f in p["facts"]) + f"- Website: {p['url']}\n\n" for p in P) + "## Questions and answers\n\n" + "".join(f"### {q}\n{a}\n\n" for k in FAQ for q, a in FAQ[k]))
(OUT / f"{KEY}.txt").write_text(KEY)
(OUT / "site.webmanifest").write_text(json.dumps({"name": "Ascension Technologies", "short_name": "Ascension", "start_url": "/", "display": "browser", "background_color": "#0c0812", "theme_color": "#0c0812", "icons": [{"src": "/assets/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=1))
if not PREVIEW:
    (OUT / "404.html").write_text(f'<!DOCTYPE html><html lang="en-CA"><head><meta charset="utf-8"><title>Page not found | Ascension Technologies</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/assets/site.css"></head><body data-page="404"><canvas id="field" aria-hidden="true"></canvas><main class="hero" data-cam="all"><div class="wrap"><div class="copy"><h1>This path isn’t here</h1><p class="lead">The page may have moved. Everything public starts from the home page.</p><div class="row"><a class="btn main" href="/">Go to the home page</a></div></div></div></main><script src="/assets/field.js" defer></script></body></html>\n')
print("built", OUT)
