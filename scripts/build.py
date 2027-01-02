#!/usr/bin/env python3
"""Builds atdao.org from src/projects.json and src/targets.json.

Everything search engines and AI assistants read (titles, canonical links, structured
data, sitemap, robots.txt, llms.txt) comes from the same data as the visible pages, so
adding a project once updates all of it.   python3 scripts/build.py
Preview copy with explicit file links:     python3 scripts/build.py --preview OUTDIR
"""
import math, hashlib, html, json, os, re, shutil, sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PREVIEW = len(sys.argv) > 2 and sys.argv[1] == "--preview"
OUT = Path(sys.argv[2]) if PREVIEW else ROOT
SITE = "https://atdao.org/"
P = json.loads((ROOT / "src/projects.json").read_text())
T = json.loads((ROOT / "src/targets.json").read_text())
sys.path.insert(0, str(ROOT / "scripts"))
from watch_sites import PLAIN_URL
for p in P:                                  # an address can come from another site's redirect, so nothing odd gets in
    if not PLAIN_URL.fullmatch(p["url"]): sys.exit(f"{p['name']}: unsafe address {p['url']!r}")
import reach
REACH = reach.apply(P, T)                    # how far each project reaches, from src/reach.json
LANG, LOCALE = ("en", "en_US") if REACH == "global" else ("en-CA", "en_CA")
KEY = (ROOT / "src/indexnow.txt").read_text().strip()
LINKS = json.loads((ROOT / "src/links.json").read_text())
SEEN = json.loads((ROOT / "src/sites.json").read_text())["sites"]   # kept up to date by scripts/watch_sites.py
HEALTH = {p["id"] for p in P if p.get("health")}   # apps whose page can load while their server is down
CH = json.loads((ROOT / "src/chakras.json").read_text())["items"]   # root to crown
GENES = json.loads((ROOT / "src/genes.json").read_text())   # which traits of the living figure are switched on, by page
EAR = '''<button type="button" class="ear" data-sound="icon" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/><path class="x" d="m16 9.5 5 5m0-5-5 5"/></svg></button>''' if "senses" in GENES["everywhere"] else ""
PHYSICS = json.loads((ROOT / "src/physics.json").read_text())["traits"]
GROWN = "So that it can answer you more fully as you return, it keeps the number of days you have visited, your minutes of use and how many things you have done. The lines you draw are kept for your mandala. In European time zones these last only until you close the tab. " if "grow" in GENES["everywhere"] else ""
FORGET = '<p><button type="button" class="btn" data-forget hidden>Forget me and start fresh</button></p><p role="status" data-forgot></p>' if "grow" in GENES["everywhere"] else ""
SOUND = '<button type="button" data-sound hidden>Turn sound on</button>' if "senses" in GENES["everywhere"] else ""
import topics
LV = [v | {"text": v["text"] + (" " + v["paused"] if "paused" in v and SEEN.get(v["id"], {}).get("offline") else "")} for v in topics.levels() if v["ready"]]     # the path, root to crown. "paused" is added only while that site is offline
SEAT = {x["project"]: v for v in LV for x in v["places"] if "project" in x}
for p in P: p["hue"] = CH[SEAT[p["id"]]["at"]]["hue"] if p["id"] in SEAT else "#e6c08a"
TOP = json.loads(Path(os.environ.get("TOP_DATA", ROOT / "src/top-websites.json")).read_text())   # kept up to date by scripts/top_websites.py
GOOGLE = TOP.get("source") == "google"       # Google search counts, or people opening Wikipedia articles
TP = topics.pages(GOOGLE)                          # the leaderboard of each level
T.update(TP)
COUNT = os.environ.get("COUNT_SITE", "" if PREVIEW else json.loads((ROOT / "src/measure.json").read_text())["to"])   # empty means no counting at all
NOT_SENT = "Apart from the rough totals we count, none of it is sent to us" if COUNT else "None of it is sent to us"
TODAY = os.environ.get("BUILD_DAY") or date.today().isoformat()   # the site watch sets BUILD_DAY to see whether anything but the date changed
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
 ("How can I take part?", "Use one of the projects and tell us what would make it better, or join the community on Telegram. Builders can say hello there and tell us what they make."),
],
"connectome": [
 ("What is a personal AI operating system?", "It is one place where an AI keeps track of your goals, your time and what matters to you, and helps you act on them. A chatbot waits for a question. A personal AI operating system remembers the direction you are heading and suggests the next step."),
 ("Is an AI life OS the same thing?", "People use both names. A personal AI operating system often means a work setup of notes, agents and automations. An AI life OS covers the rest of life too: health, people, rest and joy. Connectome is the second kind."),
 ("How is it different from a chatbot?", "A chatbot answers what you ask. Connectome starts from your goals, energy and time, keeps a map of what is possible from there, and offers one next step. What you finish or skip shapes the next suggestion."),
 ("Who or what is Aura?", "Aura is the intelligence inside Connectome. Connectome is the system: the memory, the map and the permissions. Aura is the part you talk to."),
 ("What does IOO mean?", "Internet of Opportunities. It is Connectome’s map of things a person could do next, such as a class, an event, a habit or a project, and what each one leads to."),
 ("Will it do things without asking me?", "Sensitive or irreversible actions need your approval. You decide what it remembers and which paths matter most."),
 ("Is Connectome open source?", "Not at the moment. Its code is private. You can still shape it: try it, then tell us on Telegram what would make it better."),
],
"contribute": [
 ("What does a DAO contributor do?", "Whatever helps the community reach its goal: writing code, testing, design, research, writing, translating, moderating or voting on proposals. Most people start with one small, useful thing."),
 ("Can AI agents vote in a DAO?", "It depends on each DAO’s own rules. Some have tried agents that vote on a member’s behalf. In the Ascension DAO they cannot: agents may read, draft and suggest, and only people vote, approve and award points."),
 ("Do I need to buy a token to join?", "No. There is nothing to buy. You take part by using the projects, sharing ideas or building."),
 ("Are Contribution Points worth money?", "No. They are recognition for the quality of what you contribute. They are not cash, a token, shares or a promise of an investment return."),
 ("Can I contribute without writing code?", "Yes. Suggestions, feedback, design, research and helping other members all count."),
],
"ideas": [
 ("What does antifragile mean?", "Fragile things break under stress. Robust things stay the same. Antifragile things gain from it, the way a muscle does. Nassim Nicholas Taleb coined the word for his 2012 book Antifragile."),
 ("What does anti-rivalrous mean?", "A rivalrous thing leaves less for others when you use it, like a loaf of bread. An anti-rivalrous thing is worth more when more people use it, like a language."),
 ("Does the site keep a record of my touches?", "The web of threads lives in this browser tab and is gone when you close it. Your browser also keeps how many days you have visited, your minutes here and how many things you have done, so the site can answer you more fully. " + NOT_SENT + ", and you can clear it on the privacy page."),
 ("Are these authors part of Ascension Technologies?", "No. Daniel Schmachtenberger and Forrest Landry have no part in this site and have not endorsed it. We read their work, and the reading of it here is our own."),
 ("Can I turn the motion off?", "Yes. Use Pause motion at the foot of any page, or the reduced motion setting on your device. A touch then adds its threads quietly, with no ripple and no vibration."),
 ("Does the site make sound?", "Only if you turn it on. It starts silent. With sound on, each level has its own soft note, and quiet echoes point toward what is hidden. Its voice is hidden on the path, at the level where the old texts place sound. Once you find it, a speaker button appears at the top of every page, and the site remembers."),
],
"mandala": [
 ("How do I make a mandala online?", "Pick a color, then draw inside the circle with a finger or a mouse. Your line is repeated around the center as you move. Add up to 24 lines, or press Grow one for me and it draws itself."),
 ("Is it free?", "Yes. There is nothing to buy and no account to make. The picture you save is yours to use."),
 ("How does giving it away work?", "The link itself holds the drawing and the wish, so nothing is uploaded and we never see it. Anyone with the link can open it, add their own light and pass it on."),
 ("What is a mandala?", "The word is Sanskrit for circle. In Hindu and Buddhist practice a mandala is a sacred map used in meditation and ritual. This is a playful drawing tool inspired by that symmetry, not a ritual one."),
 ("Where is my mandala kept?", "In your browser only, with the lines you draw on other pages of this site. In European time zones it lasts until you close the tab. You can clear it here or on the privacy page."),
],
"chakras": [
 ("How many petals does each chakra have?", "Root 4, sacral 6, solar plexus 10, heart 12, throat 16, third eye 2 and crown 1,000. The first six add up to 50, one petal for each letter of the Sanskrit alphabet as the tradition counts it."),
 ("What shape is each chakra?", "Inside its petals each lotus holds the shape of an element: a square for the root, a crescent for the sacral, a triangle for the solar plexus, a six-pointed star for the heart and a circle for the throat. The third eye is usually drawn with a downward triangle, and the crown holds a full moon."),
 ("Which Platonic solid belongs to each chakra?", "The usual pairing goes by element: cube for the root (earth), icosahedron for the sacral (water), tetrahedron for the solar plexus (fire), octahedron for the heart (air) and dodecahedron for the throat (ether). There are only five Platonic solids, so the third eye and crown have none. The pairing is modern. It joins Greek geometry to Indian lotuses."),
 ("Are the rainbow colours of the chakras traditional?", "No. The rainbow order became popular in the 20th century. The 1577 text describes other colours: a heart lotus that is red, a throat of smoky purple, and a navel lotus dark as a rain cloud."),
 ("Were there always seven chakras?", "No. Traditions differ, and older texts and Tibetan Buddhist sources list other numbers. The familiar set is six chakras plus the crown above them."),
 ("Are chakras scientifically proven?", "Chakras come from yoga and tantra, where they are a map for meditation. They are not organs that medicine can measure, and nothing on this page is medical advice."),
],
"privacy": [
 ("Does atdao.org use cookies?", "No. If you find the songs hidden at our front door and press play, YouTube’s player may keep things in your browser, as it would on any site."),
 ("Can you tell who I am?", "No. We see totals, such as how many visits lasted a minute. We can’t see a list of people or follow one person around."),
 ("Is this true of the other projects too?", "This page is about atdao.org only. Each project has its own site and its own way of working."),
 ("What happens if I call the number on this site?", "Synthesis, Avi’s synthetic intelligence, answers. It is not a person. The call is recorded and transcribed through the voice service ElevenLabs, and we keep both, with no set date yet for deleting them. If you would rather not be recorded, please write to us instead."),
] if COUNT else [
 ("Does atdao.org use cookies?", "No. If you find the songs hidden at our front door and press play, YouTube’s player may keep things in your browser, as it would on any site."),
 ("Does atdao.org count visits?", "No."),
],
"links": [
 ("Who is Aviel Carlos?", "Aviel Carlos Andromeda is the founder of Ascension Technologies in Victoria, British Columbia. Aviel makes the projects on this page and releases music as Rapavi, Tasoavi and Musical Summaries."),
 ("Is this the same as the Linktree?", "It covers the main public links from Aviel’s Linktree, grouped with the rest of the Ascension Technologies projects. The Linktree itself is linked under Follow Aviel."),
],
"top-websites": [
 ("What does this ranking measure?", "How many times people opened a website’s own article on Wikipedia, counted by country over four weeks. One unusually busy day can’t lift a site by itself. It shows which sites people want to know about. It is not a count of Google searches or of visits to the site."),
 ("Why not use Google’s search numbers?", "Google does not publish a free list of the most searched websites, and companies that estimate one do not let others republish it. Wikipedia’s counts are open to everyone, cover many countries and can be checked."),
 ("How often is it updated?", "Every two weeks. If new numbers can’t be fetched, the last good list stays up with its dates."),
 ("Why is my country missing or its list short?", "Wikimedia leaves out some countries to protect readers there, and hides small counts everywhere. A country needs at least three websites above that line to appear here."),
 ("What is left out?", "Adult, gambling and piracy sites, Wikipedia itself, and anything whose count looks automated. Apps and companies count only when they are known mainly as a website or online service. A name without a link is a site that we don’t send people to, because it may not be safe to open."),
],
"about": [
 ("Who founded Ascension Technologies?", "Aviel Carlos Andromeda, who grew up in Victoria, BC and built Aventi to make local events easier to find."),
 ("Where is Ascension Technologies based?", "In Victoria, British Columbia, Canada."),
 ("What does atdao mean?", "It is short for Ascension Technologies DAO, the open community around the company. By happy accident, atdao (also written åtdao) is the word for sun in CHamoru, the language of Guam and the Mariana Islands. We are not connected to the groups there who carry that name."),
]}

if GOOGLE:
    T["top-websites"].update(title="Top Websites by Country: The World’s Most Searched", description="The most searched websites in the world and in every country we can count, ranked by Google searches and renewed whenever Google publishes a new month.")
    FAQ["top-websites"] = [
     ("What does this ranking measure?", "How many times people searched Google for each website in the month shown. We add up the ways people type its name and address. Google rounds these numbers, so treat them as close, not exact."),
     ("Is this the same as visits?", "No. Many people open a site from an app or a bookmark without searching for it. This shows what people ask Google for."),
     ("Where do the numbers come from?", "From Google Ads, which shares how often words are searched in each country. We get them through a data company called DataForSEO."),
     ("How often is it updated?", "We look for new numbers every week. Google publishes a new month about halfway through the next one. If new numbers can’t be fetched, the last good list stays up with its month."),
     ("Why is my country missing?", "Google does not share search numbers for every country, and a country needs at least ten websites with a count to appear here."),
     ("What is left out?", "Adult, gambling and piracy sites. Apps and companies count only when they are known mainly as a website or online service. Names that are also ordinary words, such as Line or Threads, count only when the search makes the website clear, so they may sit lower than they should. A name without a link is a site that we don’t send people to, because it may not be safe to open."),
    ]
for k, t in TP.items() if GOOGLE else ():
    FAQ[k] = [
     ("How was this list made?", f"We chose which websites belong to {t['topic']}. Their order comes only from how often people around the world searched Google for each one in the month shown. It is not a count of visits."),
     ("Why is a website I know missing?", "It may sit under another level, or be searched for too rarely to reach the top ten."),
     ("How often does it change?", "Once a month, when Google publishes new numbers. If they can’t be fetched, the last good list stays up with its month.")] + ([("What counts as creative work?", t["about"])] if "about" in t else [])
for k, t in TP.items() if not GOOGLE else ():
    FAQ[k] = [
     ("How was this list made?", f"We chose which websites belong to {t['topic']}. Their order comes only from how often people around the world opened each site’s own article on Wikipedia over four weeks. It is not a count of Google searches or of visits."),
     ("Why is a website I know missing?", "It may sit under another level, have no article of its own, or be looked up too rarely to be counted."),
     ("How often does it change?", "Every two weeks. If new numbers can’t be fetched, the last good list stays up with its dates.")] + ([("What counts as creative work?", t["about"])] if "about" in t else [])

def href(depth, path, anchor=""):
    base = "../" * depth + path
    if PREVIEW: base += "index.html"
    return (base or "./") + anchor

# the menu is one seed of life. Seven circles, each just wide enough to reach the next; inside each circle the same seven again, and in those again at a third (seed-geometry). The crown stands on top, the heart is the center
SIX = [(round(math.sin(math.pi * k / 3), 4), round(-math.cos(math.pi * k / 3), 4)) for k in range(6)]
def ring(r, x=0, y=0): return "".join(f'<circle cx="{round(x + a * r, 3):g}" cy="{round(y + b * r, 3):g}" r="{r:g}"/>' for a, b in [(0, 0)] + SIX)
SEED = '<svg class="defs" width="0" height="0" aria-hidden="true"><defs><g id="seed-in">' + ring(.5) + '</g><g id="seed-deep">' + "".join(ring(.1667, a * .5, b * .5) for a, b in SIX) + '</g></defs></svg>'
SPOT = {6: 0, 4: 1, 1: 2, 0: 3, 2: 4, 5: 5}      # level: its place on the ring, clockwise from the top; the heart (3) is in the middle
def glyph(): return '<svg class="glyph" viewBox="-2.1 -2.1 4.2 4.2" aria-hidden="true">' + "".join(f'<circle cx="{(SIX[SPOT[i]] if i in SPOT else (0, 0))[0]:g}" cy="{(SIX[SPOT[i]] if i in SPOT else (0, 0))[1]:g}" r="1" stroke="{CH[i]["hue"]}"/>' for i in range(7)) + "</svg>"

def nav(depth, key):
    items = [("home", "", "#projects", "Projects"), ("connectome", "connectome/", "", "Connectome"), ("contribute", "contribute/", "", "Contribute"), ("about", "about/", "", "About")]
    links = "".join(f'<a href="{href(depth, p, a)}" data-key="{k}"{" aria-current=page" if k == key and k != "home" else ""}>{n}</a>' for k, p, a, n in items)
    tg = f'<a href="{TELEGRAM}">Community</a>'
    levels = "".join(f'<a href="{href(depth, "", "#" + v["id"])}" style="--c:{CH[v["at"]]["hue"]};--x:{(SIX[SPOT[v["at"]]] if v["at"] in SPOT else (0, 0))[0]:g};--y:{(SIX[SPOT[v["at"]]] if v["at"] in SPOT else (0, 0))[1]:g}"><svg viewBox="-1.02 -1.02 2.04 2.04" aria-hidden="true"><circle class="rim" r="1"/><use href="#seed-in"/><use class="deep" href="#seed-deep"/></svg><span>{e(v["name"])}</span></a>' for v in reversed(LV))      # the crown on top, as in the picture
    pages = "".join(f'<a href="{href(depth, p, a)}"{" aria-current=page" if k == key else ""}>{n}</a>' for k, p, a, n in [("projects", "", "#projects", "All projects"), ("mandala", "mandala/", "", "Your mandala"), ("top-websites", "top-websites/", "", "Top websites"), ("contribute", "contribute/", "", "Contribute"), ("about", "about/", "", "About")])
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap"><a class="brand" href="{href(depth, "")}">{MARK}<span>Ascension Technologies</span></a>
<nav class="links" aria-label="Main">{links}{tg}</nav>
{EAR}<details class="menu"><summary>{glyph()}<span>Menu</span></summary><div class="sheet">{SEED}<button type="button" class="shut">{glyph()}<span>Close</span></button><nav class="levels" aria-label="The seven levels"><svg class="web" viewBox="-4 -4 8 8" aria-hidden="true">{ring(1)}{ring(2)}</svg>{levels}</nav><nav class="pages" aria-label="Pages">{pages}{tg}</nav></div></details></div></header>'''

# the one public number. What it says about the call must stay true of the live phone line
TEL, TEL_SHOWN = "+12368572526", "+1 236 857 2526"
PHONE = f'<p class="phone"><a href="tel:{TEL}">Call {TEL_SHOWN}</a><span>Synthesis, Avi’s synthetic intelligence, not a person, answers and can take a message. Calls are recorded and transcribed. Calls only, no texts, and not for emergencies.</span></p>'
def footer(depth):
    proj = "".join(f'<li><a href="{e(p["url"])}">{e(p["name"])}</a></li>' for p in P)
    return f'''<footer data-cam="rest"><div class="wrap"><div class="cols">
<div><a class="brand" href="{href(depth, "")}">{MARK}<span>Ascension Technologies</span></a><p style="color:var(--soft);max-width:22em;margin-top:8px">From intention into fulfilled, conscious, real-world action. Made in Victoria, British Columbia.</p></div>
<div><h3>Projects</h3><ul>{proj}</ul></div>
<div><h3>Ascension</h3><ul><li><a href="{VITALITY}">Vitality</a></li><li><a href="{href(depth, "connectome/")}">About Connectome</a></li><li><a href="{href(depth, "contribute/")}">Contribute</a></li><li><a href="{href(depth, "about/")}">About and mission</a></li><li><a href="{href(depth, "links/")}">All links and music</a></li><li><a href="{href(depth, "chakras/")}">Chakra geometry in 3D</a></li><li><a href="{href(depth, "mandala/")}">Make a mandala</a></li><li><a href="{href(depth, "ideas/")}">Ideas we build on</a></li><li><a href="{href(depth, "top-websites/")}">Top websites by country</a></li></ul></div>
<div><h3>Community</h3><ul><li><a href="{TELEGRAM}">Telegram community</a></li><li><a href="{CHANNEL}">Telegram announcements</a></li><li><a href="{GITHUB}">GitHub</a></li><li><a href="{LINKS["linktree"]}">Linktree</a></li></ul></div>
</div>{PHONE}<div class="fine"><span>© {date.today().year} Ascension Technologies Inc.</span><a href="{href(depth, "privacy/")}">Privacy</a>{SOUND}<button type="button" data-motion hidden>Pause motion</button></div></div></footer>'''

HAND = [('Earth', 4), ('Water', 6), ('Fire', 10), ('Air', 12), ('Space', 16), ('Light', 2), ('Awareness', 20)]
WISHES = ['May today be lighter than yesterday.', 'I saw something beautiful and thought of you.', 'Thank you. What you did mattered.', 'You don’t have to carry it alone.', 'I am proud of you.', 'Rest. The light will keep.', 'I’m sorry. I would like to begin again.', 'Go on. You are closer than you think.']
def faq_html(key, first=True):
    return "".join(f'<details class="q"{" open" if first and i == 0 else ""}><summary>{e(q)}</summary><p>{e(a)}</p></details>' for i, (q, a) in enumerate(FAQ[key]))

ORG = {"@type": "Organization", "@id": SITE + "#org", "name": "Ascension Technologies", "legalName": "Ascension Technologies Inc.", "alternateName": ["Ascension Technologies DAO", "ATDAO"],
       "url": SITE, "logo": SITE + "assets/icon-512.png", "description": T["home"]["description"], "slogan": "From intention into fulfilled, conscious, real-world action.",
       "address": {"@type": "PostalAddress", "addressLocality": "Victoria", "addressRegion": "BC", "addressCountry": "CA"},
       "founder": {"@id": SITE + "about/#founder"}, "sameAs": [GITHUB, TELEGRAM, CHANNEL]}
PERSON = {"@type": "Person", "@id": SITE + "about/#founder", "name": "Aviel Carlos Andromeda", "jobTitle": "Founder", "worksFor": {"@id": SITE + "#org"}, "url": SITE + "about/",
          "sameAs": [u for g in LINKS["groups"] if g["id"] == "follow" for _, _, u in g["links"]]}

AV = "https://www.wisdomlib.org/hinduism/book/shat-cakra-nirupana-english/d/doc"
SOURCES = [("Shat-chakra-nirupana (1577), translated by Arthur Avalon: the root", AV + "1144826.html"), ("The sacral lotus, verses 14 to 18", AV + "1144834.html"), ("The navel lotus", AV + "1144836.html"), ("The heart lotus, verses 22 to 27", "https://de.wisdomlib.org/hinduism/book/shat-cakra-nirupana-english/d/doc1144847.html"), ("The throat lotus, verses 28 to 31", AV + "1144852.html"), ("The third eye, from verse 32", AV + "1144855.html"), ("The crown, verse 41", AV + "1144868.html"),
           ("Plato’s solids and the elements (PBS NOVA)", "https://www.pbs.org/wgbh/nova/article/beautiful-losers-platos-geometry-of-elements"), ("Chakra: history and variations (Wikipedia)", "https://en.wikipedia.org/wiki/Chakra")]

IDEAS = [("Civilization Emerging, by Daniel Schmachtenberger", "https://civilizationemerging.com/"), ("Solving the Generator Functions of Existential Risk, Daniel Schmachtenberger, 2017", "https://civilizationemerging.com/solving-generator-function/"), ("An Immanent Metaphysics, by Forrest Landry: about the book and where to read it", "https://civilizationemerging.com/an-immanent-metaphysics/"), ("An Immanent Metaphysics at UVSM Publications: the coming edition", "https://uvsmpublications.com/publications/an-immanent-metaphysics/"), ("The quote on love and choice, with its source in the 2023 edition", "https://www.transfigurism.org/quotations/forrest-landry-on-agency-love-fear-choice"), ("Non-Relativistic Ethics, from Delicate Fire, a show co-created by Forrest Landry", "https://delicatefire.substack.com/p/reading-non-relativistic-ethics-aec06"), ("Antifragility: where the word comes from (Wikipedia)", "https://en.wikipedia.org/wiki/Antifragility")]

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
    page = {"@type": kind, "@id": url + "#page", "url": url, "name": t["title"], "description": t["description"], "inLanguage": LANG, "isPartOf": {"@id": SITE + "#site"}, "about": {"@id": SITE + ("#connectome" if key == "connectome" else "#org")}, "primaryImageOfPage": SITE + "assets/og.jpg", "dateModified": TODAY}
    g = [ORG, PERSON, {"@type": "WebSite", "@id": SITE + "#site", "url": SITE, "name": "Ascension Technologies", "publisher": {"@id": SITE + "#org"}, "inLanguage": LANG}, page,
         {"@type": "FAQPage", "@id": url + "#faq", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ[key]]}]
    if key == "home":
        g.append({"@type": "ItemList", "@id": SITE + "#projects", "name": "Public projects", "numberOfItems": len(P), "itemListElement": [{"@type": "ListItem", "position": i + 1, "item": item(p)} for i, p in enumerate(P)]})
    else:
        if key == "chakras":
            pic = {"@type": "ImageObject", "contentUrl": SITE + CHART, "width": 1600, "height": 1000, "caption": IMG[key][3], "creditText": "Ascension Technologies", "creator": {"@id": SITE + "#org"}}
            page.update(primaryImageOfPage=pic, about={"@type": "Thing", "name": "Chakra", "sameAs": "https://en.wikipedia.org/wiki/Chakra"})
            g.append({"@type": "Article", "@id": url + "#article", "headline": t["title"], "description": t["description"], "image": pic, "author": {"@id": SITE + "#org"}, "publisher": {"@id": SITE + "#org"}, "datePublished": "2026-12-31", "dateModified": TODAY, "mainEntityOfPage": {"@id": url + "#page"}, "citation": [u for _, u in SOURCES]})
        if key == "top-websites" or key in TP:
            ranked = TOP["lists"]["topic:" + TP[key]["id"] if key in TP else "world"]
            g.append({"@type": "ItemList", "@id": url + "#ranking", "name": f"Most {MOST} websites for {TP[key]['topic']}" if key in TP else f"Most {MOST} websites in the world", "itemListOrder": "https://schema.org/ItemListOrderAscending", "numberOfItems": len(ranked), "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": TOP["sites"][x[0]][0]} for i, x in enumerate(ranked)]})
            page.update(dateModified=TOP["updated"])
        if key == "connectome": g.append(item(next(p for p in P if p["id"] == "connectome")))
        g.append({"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Ascension Technologies", "item": SITE}, {"@type": "ListItem", "position": 2, "name": "Top websites" if key in TP else key.replace("-", " ").capitalize(), "item": SITE + T["top-websites"]["path"] if key in TP else url}] + ([{"@type": "ListItem", "position": 3, "name": TP[key]["name"], "item": url}] if key in TP else [])})
    return json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False).replace("</", "<\\/")

BODY = """
<p style="color:var(--soft)">Around the lotuses, one body of light changes as you climb: a cell, a cell dividing, a helix, a mind, a world, a tree, a galaxy. Scroll back up and it all runs backwards. One level keeps a silent bell: the old texts place sound in the throat. Touch the page anywhere: a ripple crosses it, fades, and leaves new threads behind. <a href="%s">See the ideas behind it</a></p>""" % ("ideas/" + "index.html" * PREVIEW) if "mind" in GENES.get("home", []) else ""
CHART = "assets/chakras/seven-chakra-shapes-petals-geometry.jpg"
EXTRA = {"top-websites": ("top.css", ["coins.js", "podium.js", "top.js"]), "home": ("portal.css" + " route.css" * ("route" in GENES.get("home", [])), ["route.js"] * ("route" in GENES.get("home", [])) + ["mind.js"] * ("mind" in GENES.get("home", [])) + ["coins.js", "bloom.js"] + (["inner.js", "forms.js", "merkaba.js", "stars.js", "center.js"] if "stars" in GENES.get("home", []) else ["portal.js"]) + ["story.js"] * ("story" in GENES.get("home", [])))} | {k: ("top.css", ["coins.js", "podium.js", "top.js", "bloom.js"]) for k in TP}      # a page's own stylesheet and scripts
IMG = {"chakras": (CHART, 1600, 1000, "Chart of the seven chakras with their petals and inner shapes, from the four-petalled root to the thousand-petalled crown")}
# The third measure, next to time and returns. assets/count.js shows it, once in a visit. It earns nothing, and it can be ignored.
HELPED = '''<div class="wrap pane helped" data-helped hidden><h2>Did this help you, or help you help someone?</h2><div class="row"><button type="button" class="btn" value="yes">Yes</button><button type="button" class="btn" value="no">Not really</button></div><p class="note" role="status">Answer only if you like. We count the answers, never who gave them.</p></div>
'''
# Every style sheet and script link carries a version made from the file's contents. Browsers keep files for ten minutes or more, and without this
# a new page can run with an old script, which once left the stars undrawn. A script's version also covers the style sheet of the same name, which it may load.
# The front door: a puzzle in front of the home page, for someone's first arrival only. Off until "door" joins "home" in src/genes.json; DOOR=1 switches it on for a preview.
# The page itself stays whole underneath, so search engines, people without 3D and people who followed any link here, from another site or this one, all walk straight in. The puzzle meets those who type the address or open it from a bookmark
DOOR = "door" in GENES.get("home", []) or os.environ.get("DOOR") == "1"
def door(up):
    tag = {x: hashlib.sha256((ROOT / "assets" / x).read_bytes()).hexdigest()[:8] for x in ("door.js", "door.css")}
    return f'''<script>(() => {{ const d = document, root = d.documentElement, K = "atdao.door", kept = () => {{ try {{ return localStorage.getItem(K); }} catch {{}} }};
if (location.hash || kept() || (d.referrer && location.origin !== "null") || !window.WebGL2RenderingContext) return;
const box = d.createElement("div"), css = d.createElement("link"), js = d.createElement("script"), wake = () => {{ root.classList.remove("under"); window.field?.kick?.(); }}, away = () => {{ box.remove(); root.classList.remove("locked"); wake(); }};
box.id = "door"; box.style.cssText = "position:fixed;inset:0;z-index:9999;background:#020609"; css.rel = "stylesheet"; css.href = "{up}assets/door.css?v={tag["door.css"]}"; js.src = "{up}assets/door.js?v={tag["door.js"]}"; js.onerror = away;
root.classList.add("under", "locked"); d.head.append(css); d.body.prepend(box); new MutationObserver(() => box.classList.contains("gone") && wake()).observe(box, {{ attributes: true, attributeFilter: ["class"] }});
addEventListener("atdao:entered", e => {{ if (e.detail.how !== "no-webgl") try {{ localStorage.setItem(K, "1"); }} catch {{}} wake(); }}, {{ once: true }});
d.addEventListener("DOMContentLoaded", () => d.body.append(js)); setTimeout(() => {{ if (!box.classList.contains("ready") && box.isConnected && !box.querySelector("canvas")) away(); }}, 12000); }})()</script>
'''

def versioned(doc):
    def v(m):
        name = m[2]; files = [ROOT / "assets" / name] + ([ROOT / "assets" / name.replace(".js", ".css")] if name.endswith(".js") else [])
        return f'{m[1]}{name}?v={hashlib.sha256(b"".join(f.read_bytes() for f in files if f.exists())).hexdigest()[:8]}"'
    return re.sub(r'((?:href|src)="(?:\.\./|/)*assets/)([a-z-]+\.(?:css|js))"', v, doc)
def page(key, body, dim=1):
    if COUNT and key != "privacy":
        head, join, tail = body.rpartition('<section class="band join"')   # it sits under the page's last invitation, so the page gains no section
        body = head + join + (HELPED.strip() + '</section>').join(tail.rsplit('</section>', 1)) if join else body + '\n<section class="band" data-cam="all" data-side="0">' + HELPED.strip() + '</section>'
    img, iw, ih, ialt = IMG.get(key, ("assets/og.jpg", 1200, 630, "Seven glowing lotus forms rising along one spine of light"))
    t = T[key]; depth = t["path"].count("/"); up = "../" * depth; url = SITE + t["path"]
    search = '<meta name="claude:search" content="Preview of a website redesign: a dark, glowing page where seven 3D lotus chakras on one spine turn slowly behind the text. Visitors climb a path of levels, from what brings you alive up to living it, then see it from above as a mandala. A company home page or landing page.">' if PREVIEW else ""
    on = GENES["everywhere"] + GENES.get(key, [])
    genes = f' data-genes="{" ".join(on)}"' if on else ""
    tuned = ",".join(f"{k}:{t['now']:g}" for k, t in PHYSICS.items() if t["now"] != 1)          # only what differs from how it was built
    genes += f' data-physics="{tuned}"' if tuned else ""
    ready = ' data-ready="%s"' % "".join(str(int(any(v["at"] == i for v in LV))) for i in range(7)) if key == "home" else ""
    count = f'\n<script src="{up}assets/count.js" data-to="{e(COUNT)}" defer></script>' if COUNT else ""
    css, js = EXTRA.get(key, ("", []))
    css = "".join(f'\n<link rel="stylesheet" href="{up}assets/{x}">' for x in css.split() + ["merkaba.css", "inner.css", "stars.css", "center.css"] * (key == "home" and "stars" in on))
    if key == "home" and "stars" in on: css += "\n<script>document.documentElement.classList.add('hold');addEventListener('load',()=>document.documentElement.classList.remove('hold'))</script>"          # the plain word lists stay folded until the star is drawn, and open if it can't be
    if key in TP: css += "\n<script>try{if(sessionStorage.getItem('bloom'))document.documentElement.classList.add('bloom-in')}catch{}</script>"
    count = "".join(f'\n<script src="{up}assets/{x}" defer></script>' for x in ["grow.js"] * ("grow" in GENES["everywhere"]) + ["ripple.js"] * ("ripple" in GENES["everywhere"]) + ["senses.js"] * ("senses" in GENES["everywhere"]) + ["draw.js"] * ("draw" in GENES["everywhere"]) + js) + count
    doc = f'''<!DOCTYPE html>
<html lang="{LANG}">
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
<meta property="og:locale" content="{LOCALE}">
<meta property="og:title" content="{e(t["title"])}">
<meta property="og:description" content="{e(t["description"])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{img}">
<meta property="og:image:width" content="{iw}">
<meta property="og:image:height" content="{ih}">
<meta property="og:image:alt" content="{ialt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(t["title"])}">
<meta name="twitter:description" content="{e(t["description"])}">
<meta name="twitter:image" content="{SITE}{img}">
<link rel="icon" href="{up}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{up}assets/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{up}assets/apple-touch-icon.png">
<link rel="manifest" href="{up}site.webmanifest">
<link rel="alternate" type="text/plain" href="{up}llms.txt" title="Guide for AI assistants">
<link rel="preload" href="{up}assets/fonts/marcellus.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{up}assets/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{up}assets/site.css">{css}
<link rel="stylesheet" href="{up}assets/look.css">
<script type="application/ld+json">{ld(key)}</script>
</head>
<body data-page="{key}" data-dim="{dim}"{ready}{genes}>
{door(up) if DOOR and key == "home" else ""}<canvas id="field" aria-hidden="true"></canvas>
{nav(depth, key)}
<main id="main">
{body}
</main>
{footer(depth)}
<script src="{up}assets/glow.js" defer></script>
<script src="{up}assets/field.js" defer></script>
<script src="{up}assets/site.js" defer></script>{count}
</body>
</html>
'''
    f = OUT / t["path"] / "index.html"; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(versioned(doc))

# ---------- leaderboard pieces ----------
def day(s, year=True): d = date.fromisoformat(s); return f"{d.day} {d:%B}" + (f" {d.year}" if year else "")
def tlogo(i, depth=1):
    n, _, _, has, light = TOP["sites"][i]
    return f'<span class="logo{" dark" if has and light else ""}" aria-hidden="true">' + (f'<img src="{"../" * depth}assets/logos/{i}.webp" alt="" loading="lazy">' if has else e(n[0].upper())) + "</span>"
def moved(k, old):
    if not TOP["before"]: return "<i></i>"
    return '<i class="new">New</i>' if old is None else f'<i class="rise">Up {old - k}</i>' if old > k else f'<i class="fall">Down {k - old}</i>' if old < k else "<i>Same</i>"
tname = lambda x: TOP["sites"][x[0]][0]
OUTWARD = json.loads((ROOT / "src/top-links.json").read_text())
def tlink(i):
    """A site's own address, or nothing for a site that we name but don't send people to."""
    at = TOP["sites"][i][1]; host = at.split("/")[0]
    return "" if host in OUTWARD["unlinked"] else f'https://{"www." * (host in OUTWARD["www"])}{at}{"" if "/" in at else "/"}'
def tgo(i): return f'<b><a href="{e(tlink(i))}">{e(TOP["sites"][i][0])}</a></b>' if tlink(i) else f'<b>{e(TOP["sites"][i][0])}</b>'
MOST, COUNTS = ("searched", "Google searches") if GOOGLE else ("looked-up", "Look-ups")
SPAN = f"{date.fromisoformat(TOP['to']):%B %Y}" if GOOGLE else f'{day(TOP["from"], TOP["from"][:4] != TOP["to"][:4])} to {day(TOP["to"])}'
def steps(rows, d): return "".join(f'<li value="{k}">{tlogo(x[0], d)}{tgo(x[0])}<span>{e(TOP["sites"][x[0]][1])}</span></li>' for k, x in enumerate(rows[:3], 1))
def ranks(rows, d): return "".join(f'<li><em>{k}</em>{tlogo(i, d)}<div>{tgo(i)}<span>{e(TOP["sites"][i][2] or TOP["sites"][i][1])}</span></div><small>{n:,}</small>{moved(k, old)}</li>' for k, (i, n, old) in enumerate(rows[3:], 4))
def kinds(t):
    """The first three of every form inside a topic, such as music or film."""
    if "forms" not in t: return ""
    every = json.loads((ROOT / "src/top-catalog.json").read_text())["sites"]
    none = lambda f: f'<p class="note">{e(", ".join(every[q][0] for q in f["sites"][:-1]) + " and " + every[f["sites"][-1]][0])} belong here, but we have no usable numbers for them yet.</p>'
    top = lambda f: TOP["lists"].get(f"topic:{t['id']}:{f['name']}", [])
    return f'''<section class="band" id="forms" data-cam="above" data-side="0" data-dim=".22"><div class="wrap pane"><h2>The first three of every kind</h2><div class="forms">{"".join(f'<div><h3>{e(f["name"])}</h3>' + (none(f) if not top(f) else "<ol>" + "".join(f'<li>{tlogo(i, 2)}{tgo(i)}<small>{n:,}</small></li>' for i, n, _ in top(f)) + "</ol>") + "</div>" for f in t["forms"])}</div></div></section>'''
def topdata(keys, rows=None):
    d = {"sites": {x[0]: TOP["sites"][x[0]] for x in rows}, "lists": {"here": rows}} if rows else {k: TOP[k] for k in keys} | {"to": {i: tlink(i) for i in TOP["sites"] if tlink(i)}, "lists": {c: v for c, v in TOP["lists"].items() if c[:6] != "topic:"}}
    return f'<script type="application/json" id="top-data">{json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")}</script>'

# ---------- home ----------
def now(id):
    """The site's own title, as last seen, or a note that it is offline."""
    s = SEEN.get(id, {})
    if s.get("offline") and id in HEALTH: return '<p class="now off">Paused right now: its server is offline, so signing in may not work. We check it four times a day.</p>'
    if s.get("offline"): return '<p class="now off">This site is offline right now. We check it four times a day.</p>'
    return f'<p class="now">On the site now: <q>{e(s["title"])}</q></p>' if s.get("title") else ""

def place(x):
    p = next((p for p in P if p["id"] == x.get("project")), None)
    if not p and "path" not in x and "url" not in x: return f'<li><div class="soon"><b>{e(x["name"])}</b><span>{e(x["line"])}</span></div></li>'
    url = p["url"] if p else href(0, x["path"]) if "path" in x else x["url"]
    mark = ' id="%s"' % p["id"] if p and p["id"] not in {v["id"] for v in LV} else ""          # keeps old links to a project working
    return f'<li{mark}><a href="{e(url)}"><div><b>{e(p["name"] if p else x["name"])}</b><span>{e(x["line"])}</span></div><i>{e(x["cta"])}</i></a></li>'

def orbs(v):
    """The level's top three websites: plain links, which assets/portal.js lifts into a triangle around the lotus."""
    t = TP.get(LEAD.get(v["at"]))
    if not t: return ""
    link = href(0, t["path"]); three = TOP["lists"]["topic:" + t["id"]][:3]; name = lambda i: e(TOP["sites"][i][0])
    return f'''<div class="orbs" data-at="{v["at"]}"><p><a href="{link}">See the top 10 websites for {e(t["topic"])}</a></p>''' + "".join(f'''<a href="{link}" data-k="{k}" data-img="{f"assets/logos/{i}.webp" if TOP["sites"][i][3] else ""}" data-letter="{name(i)[0].upper()}" data-light="{TOP["sites"][i][4]}" aria-label="{name(i)}, number {k + 1} for {e(t["topic"])}. Opens the top 10.">{tlogo(i, 0)}<b>{name(i)}</b></a>''' for k, (i, *_) in enumerate(three)) + "</div>"
LEAD = {t["at"]: k for k, t in TP.items()}

STARS = json.loads((ROOT / "src/stars.json").read_text())
def idea(v):
    """A concept told as its steps, and plainly as a concept."""
    i = v.get("idea")
    return f'<p class="lead-in">{e(i["lead"])}</p><ol class="steps">{"".join(f"<li>{e(s)}</li>" for s in i["steps"])}</ol><p class="lead-in">{e(i["end"])}</p>' if i else ""
def star(v):
    """The star tetrahedron round a level: six words as plain buttons, which assets/merkaba.js lifts onto its points, and the way to its inner shape."""
    d = STARS["levels"][v["id"]]; t = TP.get(LEAD.get(v["at"]))
    side = lambda s: "".join(f'<button type="button" class="pt" data-own-drag data-s="{s}" data-k="{k}" aria-haspopup="dialog"><b>{e(w)}</b><small>{e(sites[0][0])}</small></button>' for k, (w, _, sites) in enumerate(d[s]))
    top = f'<p><a href="{href(0, t["path"])}">See the top 10 websites for {e(t["topic"])}</a></p>' if t else ""
    inside = '<p class="inside"><button type="button">Solve its six points to wake the inner shape</button></p>' + (f'<p class="names">{e(STARS["names"])}</p>' if v["id"] == "connectome" else "") + top
    return f'''<div class="merk" data-at="{v["at"]}" data-id="{v["id"]}"><details class="deeper"><summary>Go deeper</summary><p class="why">{e(v["more"])}</p>{idea(v)}<p class="core"><b>{e(d["c"][0])}</b> {e(d["c"][1])}</p>{inside}</details><div class="two"><div class="w"><h3><i></i>As the world knows it</h3>{side("w")}</div><div class="t"><h3><i></i>{e(d["c"][0])}</h3>{side("t")}</div></div><button type="button" class="heart" data-own-drag tabindex="-1" aria-hidden="true"></button></div>'''
SKY = '<script type="application/json" id="merk-data">' + json.dumps(STARS["levels"], ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>\n" if "stars" in GENES.get("home", []) else ""

BELL = '<button type="button" class="bell" data-bell hidden aria-label="A silent bell. Ring it to let this site make sound"></button>' if "senses" in GENES["everywhere"] else ""          # at the throat, where the old texts place sound
def level(k, v):
    c, up = CH[v["at"]], LV[k + 1] if k + 1 < len(LV) else None
    nxt = f'<div class="up"><a href="#{up["id"]}" style="--n:{CH[up["at"]]["hue"]}">Next level up: {e(up["name"])}</a><p>{e(v["next"][up["id"]])}</p></div>' if up else ""
    return f'''<section class="center{" right" if v["at"] % 2 else ""}" id="{v["id"]}" data-cam="{v["at"]}" style="--c:{c["hue"]}" aria-labelledby="h-{v["id"]}"><div class="wrap"><div class="copy">
<p class="seat">{BELL if v["at"] == 4 else ""}{c["name"]} · {e(v["gloss"])}</p><h2 id="h-{v["id"]}">{e(v["name"])}</h2>
<p class="what">{e(v["text"])}</p>{"" if SKY else f'<p class="why">{e(v["more"])}</p>'}
{f'<p class="plan">{e(v["plan"])}</p>' if "plan" in v else ""}<div class="pane places"><ul>{"".join(map(place, v["places"]))}</ul></div>{star(v) if SKY else orbs(v)}{nxt}</div></div></section>'''

def status(id):
    s = SEEN.get(id, {})
    if s.get("offline"): return '<small class="off">' + ("Paused right now: its server is offline, so signing in may not work." if id in HEALTH else "Offline right now.") + "</small>"
    return ""          # what each site says right now is on the Connectome page, so this list stays short

ROUTE = json.loads((ROOT / "src/route.json").read_text())
def ease(r): return {**r["access"], **({"doIt": False, "works": False} if r.get("watch") in {k for k, s in SEEN.items() if s.get("offline")} else {})}
def route():
    """"What do you need today?": plain links to the levels, easiest to step into first. assets/route.js puts a visitor's own answer first."""
    if "route" not in GENES.get("home", []): return ""
    L = {v["id"]: v for v in LV}; R = {k: (sum((2 if c == "doIt" else 1) * ok for c, ok in ease(r).items()) / 6, r.get("paused", r["open"]) if ease(r) != r["access"] else r["open"]) for k, r in ROUTE["levels"].items() if k in L}; hue = {k: CH[L[k]["at"]]["hue"] for k in R}
    way = sorted(R, key=lambda k: (-R[k][0], not ease(ROUTE["levels"][k])["works"], L[k]["at"]))
    out = lambda k: "".join(f'<a class="out" href="{x["url"]}" style="--c:{hue[k]}">{e(x["say"])}<span class="sr"> with {e(x["to"])}</span></a>' for x in ROUTE["straight"]["links"] if x["after"] == k)      # a need that one project answers goes straight there
    picks = "".join(f'<a href="#{k}" data-id="{k}" style="--c:{hue[k]}">{e(say)}</a>{out(k)}' for k, say in ROUTE["needs"].items() if k in R)
    steps = "".join(f'<li data-id="{k}"{"" if R[k][0] else ' class="shut"'}><a href="#{k}" style="--n:{hue[k]}">{e(L[k]["name"])}</a>{"" if R[k][0] else f'<small>{e(ROUTE["levels"][k].get("shut", "nothing open yet"))}</small>'}</li>' for k in way)
    why = "".join(f'<tr><th scope="row">{e(L[k]["name"])}</th><td>{R[k][0]:.0%}</td><td style="white-space:normal;color:var(--soft)">{e(R[k][1])}</td></tr>' for k in way)
    return f'''<div class="route"><details class="ask-need"><summary class="btn main"><h2 id="need">What do you need today?</h2></summary><div class="picks" role="group" aria-labelledby="need">{picks}</div><p class="says" role="status">Or start with what is easiest to step into today:</p><ol>{steps}</ol>
<details class="whyso"><summary>Why this order?</summary><p>Your own answer comes first. The rest follow by how easily you can step in today: whether you can do something there, whether it is working, and whether it is free, open everywhere and needs no account.</p><table><thead><tr><th scope="col">Level</th><th scope="col">Ease</th><th scope="col">Today</th></tr></thead><tbody>{why}</tbody></table></details></details></div>'''

rail = '<nav class="rail" aria-label="Jump to a level">' + "".join(f'<a href="#{v["id"]}" style="--c:{CH[v["at"]]["hue"]}"><span>{e(v["name"])}</span></a>' for v in LV) + "</nav>"
stops = '<nav class="stops" aria-label="Levels of the path">' + "".join(f'<a href="#{v["id"]}" data-at="{v["at"]}" style="--c:{CH[v["at"]]["hue"]}"><b>{e(v["name"])}</b><span>{e(v["gloss"])}</span></a>' for v in reversed(LV)) + "</nav>"
open_now = [(p["id"], p["name"], p["kind"], p["url"], p["hue"], p["label"]) for p in P] + [("vitality", "Vitality", "The philosophy these projects grew from", VITALITY, CH[1]["hue"], "vitality.atdao.org")]
inpath = {v["id"] for v in LV} | set(SEAT)
directory = "".join(f'<li style="--c:{h}"{"" if i in inpath else " id=" + i}><a href="{e(u)}"><b>{e(n)}</b><span>{e(k)}{status(i)}</span><i>{"connectome web app" if i == "connectome" else e(l)}</i></a></li>' for i, n, k, u, h, l in open_now)
on = {v["at"]: v["name"] for v in LV}
forms = "".join(f'<tr style="--c:{c["hue"]}"><td class="dot">{c["name"]} <span style="color:var(--soft)">({c["sanskrit"]})</span></td><td>{c["petals"]:,}</td><td>{e(c["solid"])}</td><td>{e(on.get(i, "Still forming"))}</td></tr>' for i, c in reversed(list(enumerate(CH))))

VOICES = {k: v for k, v in json.loads((ROOT / "src/voices.json").read_text()).items() if k != "note"}      # older voices beside the story's chapters
voices = f'<script type="application/json" id="voices">{json.dumps(VOICES, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")}</script>\n' if "story" in GENES.get("home", []) else ""
page("home", f'''{voices}{SKY}{rail}
{stops}<section class="hero path" id="path" data-cam="path"><div class="wrap"><div class="copy"><h1>A path that leads to living</h1>
<p class="lead">Find what brings you alive, make something of it, be useful to someone, then go and enjoy the day.</p>
{route() or f'''<div class="row"><a class="btn main" href="#{LV[0]["id"]}">Start at {e(LV[0]["name"])}</a><a class="btn" href="#{LV[-1]["id"]}">Go straight to {e(LV[-1]["name"])}</a></div>'''}</div></div></section><div class="map" data-cam="path"></div>
<script>if(matchMedia("(max-width:699px) and (max-aspect-ratio:95/100),(max-width:600px)").matches)document.getElementById("path").dataset.cam="hero"</script>
{"".join(level(k, v) for k, v in enumerate(LV))}
<section class="gather" id="projects" data-cam="above"><div class="wrap"><h2>Seen from above, it is one thing</h2><p class="lead">The center is everything, the center is everywhere.<br>The whole thing is Connectome.</p></div></section>
<section class="list" data-cam="above" aria-label="Everything open to the public"><div class="wrap"><ul class="pane dir">{directory}</ul>
<p class="mid more"><a href="{href(0, "connectome/", "#sites")}">See how the sites connect</a></p></div></section>
<section class="band below" id="yours" data-cam="above" data-side="0"><div class="wrap"><h2>Now make one of your own</h2><p class="lead">Every line you draw on this path is kept for you. See what it has become, breathe with it, and give it to someone who needs some light.</p>
<div class="row"><a class="btn main" href="{href(0, "mandala/")}">Open your mandala</a></div></div></section>
<section class="band below" id="promise" data-cam="floor" data-side="0"><div class="wrap"><h2>And beneath it all, a promise</h2><p class="lead">AI as steward of life, not master of it. The Stewardship is an open doctrine for AI that serves life.</p>
<div class="row"><a class="btn main" href="https://stewardship.atdao.org/">Read the doctrine</a></div></div></section>
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div><h2>Good questions</h2></div><div>{faq_html("home", False)}<details class="q"><summary>What am I looking at?</summary><div class="stack">
<p>The figure behind these pages is drawn live as you scroll. It follows the seven chakras of Indian tradition, each with its traditional number of lotus petals, rising along a central channel with two others weaving around it.</p>{BODY}
<p style="color:var(--soft)">The solids inside the lotuses come from sacred geometry. Pairing them with chakras is a modern habit, and here it is our own choice. The Flower of Life rests beneath the root.{" Small, faint lotuses are levels still forming." if len(LV) < len(CH) else ""}</p>
<p><a href="{href(0, "chakras/")}">See the shape and petals of each chakra up close</a></p>
<div class="scroll"><table><thead><tr><th scope="col">Centre</th><th scope="col">Petals</th><th scope="col">Form inside</th><th scope="col">On our path</th></tr></thead><tbody>{forms}</tbody></table></div></div></details></div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>Come build it with us</h2><p class="lead">Bring an idea, a skill or just an honest opinion. There is nothing to buy, and every real contribution is recognized.</p>
<div class="row"><a class="btn main" href="{TELEGRAM}">Join on Telegram</a></div></div></section>''')

# ---------- connectome ----------
def fresh():
    """New pages the site watch found on the other sites, newest first. Nothing at all when there are none."""
    name = {p["id"]: p["name"] for p in P} | {"vitality": "Vitality"}
    new = sorted(((n["on"], name[i], n) for i, s in SEEN.items() if i in name and not s.get("offline") for n in s.get("latest", []) if PLAIN_URL.fullmatch(n["url"])), key=lambda x: (x[0], x[1]), reverse=True)[:8]
    return '<h3 id="new">New on our sites</h3><ul class="src">' + "".join(f'<li><a href="{e(n["url"])}">{e(n["title"])}</a>, on {e(site)}</li>' for _, site, n in new) + "</ul>" if new else ""
crumb = f'<p class="crumb"><a href="{href(1, "")}">Ascension Technologies</a></p>'
APP = next(p for p in P if p["id"] == "connectome")["url"]
page("connectome", f'''<section class="sub hero" data-cam="3" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>A personal AI operating system for your life</h1>
<p class="lead">Connectome helps you move from where you are to where you want to be. Its intelligence, Aura, learns what matters to you, maps what is possible and helps you take the next real step.</p>
<div class="row"><a class="btn main" href="{e(APP)}">Open Connectome</a></div>{now("connectome") if SEEN.get("connectome", {}).get("offline") else ""}</div></div></section>
<section class="band" data-cam="5" data-side="0"><div class="wrap pane"><h2>How it works</h2><div class="grid four">
<div><h3>It starts with you</h3><p>You share your goals, your time, your energy and what you care about. You can see and change what it keeps.</p></div>
<div><h3>It maps what is possible</h3><p>The Internet of Opportunities graph links big wishes, like health or freedom, to goals, practices and single steps you can take.</p></div>
<div><h3>It separates now from later</h3><p>Now fits the energy and time you have today. Later holds the trips, courses and bigger moves you are growing toward.</p></div>
<div><h3>It learns from real life</h3><p>What you finish, save and skip teaches it what works for you, so the next suggestion is a better one.</p></div></div></div></section>
<section class="band" data-cam="4" data-side="0"><div class="wrap two pane"><div class="stack"><h2>A whole life, in balance</h2><p>Connectome looks at your life through four lenses, so one part never crowds out the rest.</p></div>
<div class="scroll"><table><thead><tr><th scope="col">Lens</th><th scope="col">What it cares about</th></tr></thead><tbody>
<tr><th scope="row">iVive</th><td>Vitality: health, skill, learning and recovery</td></tr><tr><th scope="row">Eviva</th><td>Contribution: service, mentoring and meaningful work</td></tr>
<tr><th scope="row">Aventi</th><td>Experience: events, travel, play and connection. It is also <a href="https://aventi.app/">its own app</a></td></tr><tr><th scope="row">Rest</th><td>The recovery that keeps the other three going</td></tr></tbody></table></div></div></section>
<section class="band" id="sites" data-cam="above" data-side="0"><div class="wrap two pane"><div class="stack"><h2>The whole thing is Connectome</h2><p>A connectome is a map of connections. Aura keeps one for a person. Our sites keep one for the family of projects.</p></div>
<div class="stack"><p>atdao.org looks in on every project site four times a day. When a site changes its headline, adds a page, moves or goes offline, this one follows. It also checks that every site links back.</p>
<p>It then shares what it saw as <a href="sites.json">one open list</a>. Any site in the family can read that list, so news can travel from each site to all the others.</p>{fresh()}</div></div></section>
<section class="band" data-cam="5" data-side="0"><div class="wrap two pane"><h2>Questions about Connectome</h2><div>{faq_html("connectome")}</div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>Take the next real step</h2><div class="row"><a class="btn main" href="{e(APP)}">Open Connectome</a><a class="btn" href="{href(1, "contribute/")}">See how to help</a></div></div></section>''')

# ---------- contribute ----------
earn = [("Share quick feedback", "2"), ("Submit a suggestion", "5"), ("Your suggestion is accepted", "25"), ("Your suggestion ships", "50"), ("Fix a bug", "50 to 150"), ("Ship a small feature", "200 to 400"), ("Build a major system", "500 to 1,000")]
tiers = [("Observer", "0", "Read proposals and join the community"), ("Contributor", "100", "Vote on design tests and give feedback"), ("Builder", "500", "Submit proposals and help set priorities"), ("Steward", "3,000", "Join planning and governance")]
page("contribute", f'''<section class="sub hero" data-cam="3" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>How to contribute to a DAO, with nothing to buy</h1>
<p class="lead">The Ascension Technologies DAO is the open community around our projects. You take part by using them, improving them or building them, and real contributions earn Contribution Points.</p>
<div class="row"><a class="btn main" href="{TELEGRAM}">Join on Telegram</a></div></div></div></section>
<section class="band" data-cam="3" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Five steps that work in any DAO</h2><p>A DAO is a group that decides together under open rules. The way in is nearly always the same.</p></div>
<ol class="steps"><li><b>Pick a purpose you care about.</b> You will be giving it your evenings.</li><li><b>Read before you write.</b> The rules, the last few proposals, and the chat.</li><li><b>Check what it asks of you.</b> Some DAOs need a token to vote. Ours has none to buy.</li><li><b>Do one small, finished thing.</b> Fix a typo, test a page, answer a newcomer.</li><li><b>Say what you did and ask what is next.</b> Trust grows from there.</li></ol></div></section>
<section class="band" data-cam="3" data-side="0"><div class="wrap pane"><h2>Two ways in to ours</h2><div class="grid">
<div><h3>As someone who uses it</h3><p>Open <a href="{e(APP)}">Connectome</a>, try it for real, and send a suggestion when something could be better. You don’t need to write any code.</p></div>
<div><h3>As someone who builds</h3><p>Say hello on Telegram and tell us what you make. Propose one clear improvement, and we will work out the first step together.</p></div></div></div></section>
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
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>The founder</h2></div><div class="stack"><p>Aviel Carlos Andromeda grew up in Victoria and built <a href="https://aventi.app/">Aventi</a> to make local events easier to find. The other projects grew from the same wish: less time looking at life through a screen, and more time in it. The philosophy they grew from has its own home at <a href="{VITALITY}">Vitality</a>.</p>
<p>You can reach Aviel through the <a href="{TELEGRAM}">Telegram community</a> or <a href="https://aventi.app/contact">Aventi’s contact page</a>, or call <a href="tel:{TEL}" style="white-space:nowrap">{TEL_SHOWN}</a> and leave a message with Synthesis, Avi’s synthetic intelligence. Calls are recorded and transcribed.</p></div></div></section>
<section class="band" data-cam="3" data-side="0"><div class="wrap two pane"><h2>Who we learn from</h2><div class="stack"><p>Two bodies of work shape how this site behaves. Daniel Schmachtenberger’s <a href="https://civilizationemerging.com/">Civilization Emerging</a> asks how a civilization can gain from strain instead of breaking. Forrest Landry’s <a href="https://civilizationemerging.com/an-immanent-metaphysics/">An Immanent Metaphysics</a> starts from the living meeting between things.</p>
<p>Touch this page and you can feel both. <a href="{href(1, "ideas/")}">See how we use their ideas</a></p></div></div></section>
<section class="band" data-cam="5" data-side="0"><div class="wrap two pane"><h2>Quick answers</h2><div>{faq_html("about")}</div></div></section>
<section class="band join" data-cam="above"><div class="wrap"><h2>See what is open today</h2><div class="row"><a class="btn main" href="{href(1, "", "#projects")}">See all seven projects</a></div></div></section>''')

# ---------- the ideas behind the site ----------
CE, GEN, IMM, MFLB = "https://civilizationemerging.com/", "https://civilizationemerging.com/solving-generator-function/", "https://civilizationemerging.com/an-immanent-metaphysics/", "https://mflb.com/"
older = f'''<section class="band" id="older-voices" data-cam="5" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Older voices</h2><p style="color:var(--soft)">Buddhist, Christian and Muslim</p></div><div class="stack">
<p>Beside each chapter of the <a href="{href(1, "")}">story on the home page</a> you can open a short passage from each of these three traditions, with its source.</p>
<p>{e(VOICES["use"])}</p><p class="note">{e(VOICES["credit"])}</p></div></div></section>
''' if "story" in GENES.get("home", []) else ""
page("ideas", f'''<section class="sub hero" data-cam="3" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>Touch this page. It grows.</h1>
<p class="lead">A ripple crosses everything you can see, then fades. What it leaves behind is a new set of threads, tied to the ones already there. The more it is touched, the more it can hold. Drag to draw with light, and listen: what is hidden echoes back.</p>
<div class="row"><a class="btn main" href="#how">See the ideas behind it</a></div></div></div></section>
<section class="band" id="how" data-cam="3" data-side="0"><div class="wrap pane"><h2>From an idea to something you can feel</h2><div class="grid">
<div><h3>It gains from being disturbed</h3><p>Every touch is answered with a little more than the last. The more you come back, stay and take part, the further things open. That is antifragility in miniature.</p></div>
<div><h3>Nothing is thrown away</h3><p>The ripple’s light becomes the web. Living systems work in closed loops like this, where the end of one thing feeds the next.</p></div>
<div><h3>No one loses</h3><p>What your touch adds takes nothing from anyone. We want the projects here to work the same way.</p></div>
<div><h3>It begins where you are</h3><p>The ripple starts under your finger, and nowhere else. The moment of contact comes first, and the pattern grows out of it. Drag, and your line is drawn all around the lotus, then folds into its heart.</p></div>
<div><h3>The same for everyone</h3><p>Any page, any screen, any visitor: the same touch gets the same kind of answer. You can see it, hear it, and feel it on phones that allow it.</p></div>
<div><h3>No sudden jumps</h3><p>Each level moves like its element: earth is heavy, water runs in rings, fire leaps, air turns. It settles smoothly. It never holds up a link, and you can pause it whenever you like.</p></div></div></div></section>
<section class="band" id="civilization-emerging" data-cam="4" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Civilization Emerging</h2><p style="color:var(--soft)">Daniel Schmachtenberger</p></div><div class="stack">
<p>Civilization Emerging gathers Daniel Schmachtenberger’s public talks and essays on how a global civilization could last. One question on its front page is how to make a world that is anti-fragile while powerful technology spreads into more and more hands.</p>
<p>His 2017 essay on the roots of existential risk gives a demanding answer: <q>Anti-fragility in the presence of decentralized exponential technology requires anti-rivalry.</q> Win-lose games multiplied by that kind of power end themselves. He also asks for closed loops, which do not use up one place and pile up waste in another.</p>
<p><b>What we take from it:</b> build things that get better as more people use them, and ask of each one who might lose by it.</p>
<div class="row"><a class="btn" href="{CE}">Visit Civilization Emerging</a><a class="btn" href="{GEN}">Read the essay</a></div></div></div></section>
<section class="band" id="immanent-metaphysics" data-cam="5" data-side="0"><div class="wrap two pane"><div class="stack"><h2>An Immanent Metaphysics</h2><p style="color:var(--soft)">Forrest Landry</p></div><div class="stack">
<p>Forrest Landry’s book looks for the ground that being, knowing and choosing share. It works with three aspects of anything real. As we read it, the immanent is the living interaction itself, the omniscient is the view from outside, and the transcendent is what makes either possible. The three are distinct, and never found apart. The immanent is the most basic.</p>
<p>Two of its ideas become guides for acting well. Symmetry means staying the same when only the surroundings change. Continuity means that small changes have small effects. And on love, in six words: <q>Love is that which enables choice.</q></p>
<p><b>What we take from it:</b> start from the meeting between a person and the thing in front of them, treat people alike, avoid nasty surprises, and leave them with more choice than they came with.</p>
<div class="row"><a class="btn" href="{IMM}">About the book</a><a class="btn" href="{MFLB}">Forrest Landry’s site</a></div></div></div></section>
{older}<section class="band" id="where" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Where you meet them here</h2></div><ul class="src">
<li><a href="{href(1, "")}">The path</a> starts at whichever level fits you, and every level leads on to another.</li>
<li><a href="{href(1, "connectome/")}">Connectome</a> is meant to learn from what you finish and what you skip, so a wrong suggestion makes the next one better.</li>
<li><a href="{href(1, "contribute/")}">Contributing</a> is open, with nothing to buy. Each useful thing one person adds is there for everyone.</li>
<li><a href="https://stewardship.atdao.org/">The Stewardship</a> keeps people in charge of decisions that matter.</li></ul></div></section>
<section class="band" id="ask" data-cam="6" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Questions</h2><p style="color:var(--soft)">A page that grows threads is a picture of these ideas, not proof of them. The originals say far more, and say it better.</p></div><div>{faq_html("ideas")}</div></div></section>
<section class="band" id="sources" data-cam="above" data-side="0"><div class="wrap two pane"><h2>Sources</h2><ul class="src">{"".join(f'<li><a href="{u}">{e(n)}</a></li>' for n, u in IDEAS)}</ul></div></section>''')

# ---------- mandala ----------
EXTRA["mandala"] = ("mandala.css", ["mandala.js"])
def do(n, t, more="", cls="btn"): return f'<button type="button" class="{cls}" data-do="{n}"{more}>{t}</button>'
page("mandala", f'''<section class="sub hero slim" data-cam="above" data-side="0"><div class="wrap"><div class="copy">{crumb}<h1>Draw with light</h1>
<p class="lead">Make a mandala with one finger. Keep it, breathe with it, or give it to someone.</p></div></div></section>
<section id="mandala" data-cam="above" data-side="0" aria-label="Mandala maker"><div class="wrap"><div><div class="studio" data-own-drag><canvas role="img" aria-label="Your mandala. Draw here, or press Grow one for me."></canvas>
<div class="hello" hidden><p data-hands></p>{do("open", "Open it", "", "btn main")}</div><div class="words" role="status" hidden><p></p></div></div><p data-say role="status"></p></div>
<div class="pane"><div class="make"><h2 style="font-size:1.5rem">Pick a light</h2><div class="hues">{"".join(f'<button type="button" data-level="{i}" aria-pressed="{str(i == 3).lower()}" style="--c:{CH[i]["hue"]}">{n} <small>{k}</small></button>' for i, (n, k) in enumerate(HAND))}</div>
<div class="tools">{do("give", "Give it to someone", "", "btn main")}{do("grow", "Grow one for me")}{do("breathe", "Breathe with it")}{do("unfold", "Watch it unfold")}{do("save", "Save as a picture")}{do("undo", "Undo")}{do("clear", "Clear")}</div>
<div class="giving" hidden><h2 style="font-size:1.5rem">Send a wish with it</h2><div class="wishes">{"".join(f'<button type="button" data-wish aria-pressed="{str(i == 0).lower()}">{e(w)}</button>' for i, w in enumerate(WISHES))}</div>
<div class="tools">{do("share", "Send it", " hidden", "btn main")}{do("copy", "Copy the link")}</div><input data-link readonly hidden aria-label="Link to your mandala"><p data-gave role="status" style="margin-top:12px"></p></div></div>
<div class="after"><h2 style="font-size:1.5rem">It grows in every pair of hands</h2><p style="color:var(--soft);margin:10px 0 22px">Add a line of your own and give it to someone else, or keep it just as it is.</p><div class="tools">{do("add", "Add your light", "", "btn main")}{do("own", "Make a new one")}</div></div></div></div></section>
<section class="band" id="ask" data-cam="3" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Questions</h2><p style="color:var(--soft)">The numbers beside each light are how many times your line is repeated. The first six follow the petals of the seven chakra lotuses. <a href="{href(1, "chakras/")}">See them up close</a></p></div><div>{faq_html("mandala")}</div></div></section>''', .3)

# ---------- privacy ----------
counted = f'''<section class="band" id="counted" data-cam="6" data-side="0"><div class="wrap two pane"><h2>What we count</h2><div class="stack">
<p>We want this site to be worth your time and worth coming back to, so we count a few things:</p>
<ul class="src"><li>how long a page is in active use, in rough steps such as 30 seconds or 2 minutes</li><li>how long a whole visit lasts, in the same rough steps</li><li>how many days a browser has come back in the last 28</li><li>how far down a page someone went, in quarters, and roughly how many times they touched or opened something</li><li>the answer to “Did this help you, or help you help someone?”, if you give one, and which of four things was missing, if you tap one</li></ul>
<p>We also count page views, whether a visit came from a search, an AI assistant, social media, one of our own sites or somewhere else, whether it led on to one of the projects, and how many people meet the puzzle at our front door, solve it or walk past it. We don’t record which address sent you or which link you chose.</p></div></div></section>
<section class="band" id="kept" data-cam="5" data-side="0"><div class="wrap pane"><h2>Where it is kept</h2><div class="grid">
<div><h3>In your browser</h3><p>The days you visited in the last 28, the length of your current visit, and whether it has already shown you our one question. They stay on your device. We only receive “a third day” or “two minutes”, with nothing that says it was you.</p></div>
<div><h3>In our own counter</h3><p>It keeps one number for each thing on each day, such as “12 people stayed 30 seconds on this page”. It stores no internet address, browser type, language or country. It runs on <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a>, which handles your internet address to deliver the message, as it would for any website.</p></div>
<div><h3>Nowhere else</h3><p>We don’t sell it, share it, use it for ads or join it to anything else about you.</p></div>
<div><h3>If you play the songs</h3><p>Songs are hidden at our front door. They play from YouTube, and only if you press play. YouTube then sees your internet address and that you came from this site, under <a href="https://policies.google.com/privacy">Google’s privacy policy</a>. Until you press play, nothing goes there.</p></div></div></div></section>
<section class="band" id="stop" data-cam="4" data-side="0"><div class="wrap two pane"><h2>How to stop it</h2><div class="stack"><p>Press the button, and this browser is no longer counted and what it kept is erased. If your browser sends a “do not track” or Global Privacy Control signal, we already don’t count you.</p>
<p role="status"></p><button type="button" class="btn" data-count-choice hidden>Stop counting my visits</button>
<p>If your device is set to a European time zone, our counting keeps nothing in your browser. It only counts what happens on each page by itself: time, how far down, touches and your answer.</p></div></div></section>''' if COUNT else '<section class="band" id="counted" data-cam="6" data-side="0"><div class="wrap two pane"><h2>What we count</h2><p>Nothing. This site does not count visits.</p></div></section>'
page("privacy", f'''<section class="sub hero" data-cam="6" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>{"We count visits, never people" if COUNT else "We don’t count your visits"}</h1>
<p class="lead">No cookies, no ads and no profile of you.</p></div></div></section>
{counted}
<section class="band" id="ask" data-cam="all" data-side="0"><div class="wrap two pane"><h2>Questions</h2><div>{faq_html("privacy")}<p class="note">Your browser also remembers if you pause the motion or turn the sound on and, until you close the tab, the threads your touches have added to the figure. {"Once you have come through the puzzle at the front door, it remembers that, so you walk straight in next time. " if DOOR else ""}{"If you tick the box in the story on the home page, it remembers the sparks you found until you untick it. " if "story" in GENES.get("home", []) else ""}{"It keeps your answer to “What do you need today?” until you close the tab. " if "route" in GENES.get("home", []) else ""}{"If you solve a point on a star or light a hidden star on the home page, it remembers which, and whether you solved the last question, until you begin again or press the button below. In European time zones that lasts only until you close the tab. " if SKY else ""}{GROWN}{NOT_SENT}. For anything else, reach Ascension Technologies Inc. through the <a href="{TELEGRAM}">Telegram community</a> or <a href="https://aventi.app/contact">Aventi’s contact page</a>.</p>{FORGET}</div></div></section>''', .6)

# ---------- chakras ----------
def lotus(c):
    """The traditional diagram: petals around the shape of the element."""
    n, h, o = c["petals"], c["hue"], []
    def ring(n, r0, r1, w, off=0, op=1):
        for k in range(n):
            a = 360 * k / n + off
            o.append(f'<path transform="rotate({a:.2f})" d="M0-{r0}C{w}-{r0 + (r1 - r0) * .35:.1f} {w * .7:.1f}-{r0 + (r1 - r0) * .75:.1f} 0-{r1}C-{w * .7:.1f}-{r0 + (r1 - r0) * .75:.1f} -{w}-{r0 + (r1 - r0) * .35:.1f} 0-{r0}Z" fill="{h}" fill-opacity="{.16 * op:.2f}" stroke="{h}" stroke-opacity="{op}"/>')
    if n == 1000:
        for t in range(20): ring(50, 74 + t * 5, 92 + t * 5.6, 5 + t * .28, 3.6 * (t % 2), .34 + .02 * t)
    elif n == 2: ring(2, 78, 186, 62, 90)
    else: ring(n, 78, 172, min(56, 340 / n), 45 if n == 4 else 0)
    o.append(f'<circle r="76" fill="#120b1a" stroke="{h}"/>')
    tri = lambda s: f'<path d="M0 {58 * s}L{50.2} {-29 * s}H-{50.2}Z"/>'
    o.append(f'<g fill="{h}" fill-opacity=".22" stroke="#fff6ea" stroke-width="2.4" stroke-linejoin="round">' + {"root": '<path d="M-44-44H44V44H-44Z"/>', "sacral": '<path d="M-52-14A54 54 0 1 0 52-14A60 60 0 0 1-52-14Z"/>', "solar-plexus": tri(1), "heart": tri(1) + tri(-1), "throat": '<circle r="50"/>', "third-eye": tri(1), "crown": '<circle r="50" fill-opacity=".5"/>'}[c["id"]] + "</g>")
    alt = f'{c["name"]} chakra ({c["sanskrit"]}): {n:,} petals around a {c["shape"].lower()}'
    return alt, f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400" width="800" height="800" role="img"><title>{alt}</title><rect x="-200" y="-200" width="400" height="400" fill="#120b1a"/><g fill="none" stroke-width="1.5">{"".join(o)}</g></svg>'
pics = ROOT / "assets/chakras"; pics.mkdir(exist_ok=True)
def cname(c): return f'{c["id"]}-chakra-{c["sanskrit"].lower()}-{c["petals"]}-petals.svg'
for c in CH: (pics / cname(c)).write_text(lotus(c)[1])
chart = "".join(f'<tr style="--c:{c["hue"]}"><th scope="row" class="dot"><a href="#{c["id"]}">{c["name"]}</a> <span>{c["sanskrit"]}</span></th><td>{c["petals"]:,}</td><td>{c["shape"]}</td><td>{c["element"]}</td><td>{e(c["solid"])}</td><td>{c["old"]}</td></tr>' for c in reversed(CH))
def lotus_section(i, c):
    v = next((v for v in LV if v["at"] == i), None)
    ours = f'<p class="now">On our own path, this centre is <a href="{href(1, "", "#" + v["id"])}">{e(v["name"])}</a>.</p>' if v else ""
    return f'''<section class="center chakra{" right" if i % 2 else ""}" id="{c["id"]}" data-cam="{i}" style="--c:{c["hue"]}" aria-labelledby="h-{c["id"]}"><div class="wrap"><div class="copy">
<div class="crest"><img src="../assets/chakras/{cname(c)}" alt="{lotus(c)[0]}" width="132" height="132" loading="lazy"><div><p class="seat">{c["sanskrit"]} · {c["seat"]}</p><h2 id="h-{c["id"]}">{c["name"]} chakra</h2></div></div>
<p class="what">{e(c["text"])}</p><p class="why">{e(c["form"])}</p>
<dl><div><dt>Petals</dt><dd>{c["petals"]:,}</dd></div><div><dt>Shape</dt><dd>{c["shape"]}</dd></div><div><dt>Element</dt><dd>{c["element"]}</dd></div><div><dt>Seed sound</dt><dd>{c["seed"]}</dd></div><div><dt>Colour in 1577</dt><dd>{c["old"]}</dd></div><div><dt>Colour today</dt><dd>{c["now"]}</dd></div></dl>
{ours}</div></div></section>'''
page("chakras", f'''<nav class="rail" aria-label="Seven chakras">{"".join(f'<a href="#{c["id"]}" style="--c:{c["hue"]}"><span>{c["name"]}</span></a>' for c in CH)}</nav>
<section class="sub hero" data-cam="all" data-side=".45"><div class="wrap"><div class="copy">{crumb}<h1>The seven chakra shapes, in living geometry</h1>
<p class="lead">Each chakra is a lotus with its own number of petals and its own shape inside: square, crescent, triangle, star, circle, a downward triangle and the full moon. Scroll, and each one turns in front of you.</p>
<div class="row"><a class="btn main" href="#root">Start at the root</a><a class="btn" href="#chart">See the whole chart</a></div></div></div></section>
<section class="band" id="chart" data-cam="above" data-side="0"><div class="wrap pane"><h2>Chart of the seven chakras</h2>
<div class="scroll"><table class="chart"><thead><tr><th scope="col">Chakra</th><th scope="col">Petals</th><th scope="col">Shape inside</th><th scope="col">Element</th><th scope="col">Solid in our figure</th><th scope="col">Lotus colour in 1577</th></tr></thead><tbody>{chart}</tbody></table></div>
<p class="note">Petals and the five element shapes are traditional. The solids are modern. The lotus colours come from the Shat-chakra-nirupana, the Sanskrit text of 1577 behind many modern charts.</p></div></section>
{"".join(lotus_section(i, c) for i, c in enumerate(CH))}
<section class="band" data-cam="above" data-side="0"><div class="wrap pane"><h2>Two geometries, one figure</h2><div class="grid">
<div><h3>The Indian one is flat</h3><p>Squares, crescents and triangles are yantras: shapes to hold in the mind while you breathe and sound a seed syllable. Each stands for an element, from earth up to space.</p></div>
<div><h3>The Greek one is solid</h3><p>Plato matched the regular solids to the same kind of list: earth, water, fire, air and the cosmos. We know of no old source in either tradition that joins the two. The pairing came much later.</p></div>
<div><h3>Why we joined them</h3><p>Because they rhyme. A triangle becomes a tetrahedron, a square becomes a cube, and a flat star becomes a solid one. We think it is beautiful, and we would rather say it is ours than call it ancient.</p></div></div></div></section>
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>The chart as a picture</h2><p>Free to save, print or share for teaching and personal practice. A link back to this page is kind.</p></div><a href="../{CHART}"><img class="wide" src="../{CHART}" alt="{IMG["chakras"][3]}" width="1600" height="1000" loading="lazy"></a></div></section>
<section class="band" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>Questions people ask</h2><h3>Where this comes from</h3><ul class="src">{"".join(f'<li><a href="{u}">{e(n)}</a></li>' for n, u in SOURCES)}</ul></div><div>{faq_html("chakras")}</div></div></section>
<section class="band join" data-cam="ground" data-side="0"><div class="wrap"><h2>From the map to the walk</h2><p class="lead">Vitality is where we ask what brings you alive. Connectome helps you take the next step toward it.</p><div class="row"><a class="btn main" href="{VITALITY}">Visit Vitality</a><a class="btn" href="{href(1, "connectome/")}">Meet Connectome</a></div></div></section>''')

# ---------- top websites ----------
world, lands = TOP["lists"]["world"], sorted((c for c in TOP["lists"] if c in TOP["names"]), key=lambda c: TOP["names"][c])
def seats(d, skip=""): return '<ul class="seats">' + "".join(f'<li style="--c:{CH[t["at"]]["hue"]}"><a href="{href(d, t["path"])}"><small>{CH[t["at"]]["name"]}</small><b>{e(t["name"])}: {e(t["topic"])}</b><span>{e(", ".join(map(tname, TOP["lists"]["topic:" + t["id"]][:3])))}</span></a></li>' for k, t in reversed(TP.items()) if k != skip) + "</ul>"
CHAKRAS = f'<section class="band" id="levels" data-cam="above" data-side="0"><div class="wrap pane"><h2>The top ten for each level of our path</h2>{seats(1)}</div></section>' if TP else ""
SRC = '<h3>Sources</h3><ul class="src">' + ('<li>Google Ads search volume, through <a href="https://dataforseo.com/">DataForSEO</a></li>' if GOOGLE else '<li><a href="https://meta.wikimedia.org/wiki/Differential_privacy">Wikimedia’s page views by country</a></li>') + '<li><a href="https://www.wikidata.org/">Wikidata, for names and addresses</a></li><li>Logos from <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>, <a href="https://github.com/gilbarbara/logos">SVG Logos</a> and <a href="https://simpleicons.org/">Simple Icons</a></li></ul><p class="note">Logos belong to their owners. Showing one here does not mean that they endorse this page, or that we endorse them. A letter stands in where we have no logo we may use.</p>'
page("top-websites", f'''<section class="board" id="top" data-cam="above" data-side=".2"><div class="wrap"><div>{crumb}<h1>The websites people {"search for" if GOOGLE else "look up"} most</h1>
<p class="lead">Ranked for the whole world and for {len(lands)} countries, {"by how often people search Google for each site. Updated when Google publishes a new month." if GOOGLE else "from how often people look each site up on Wikipedia. Updated every two weeks."}</p>
<label class="pick"><span>Show the ranking for</span><select id="country"><option value="world">The whole world</option>{"".join(f'<option value="{c}">{e(TOP["names"][c])}</option>' for c in lands)}</select></label></div>
<div class="stage"><canvas id="podium" aria-hidden="true"></canvas><ol class="steps3" aria-label="Top three">{steps(world, 1)}</ol></div></div></section>
<section class="list" id="ranking" data-cam="above" data-side="0"><div class="wrap pane"><div class="head3"><h2>Next in <span data-where>the world</span></h2><p>{COUNTS}, {SPAN}</p></div>
<ol class="ranks" start="4">{ranks(world, 1)}</ol><p class="note" id="few" hidden>This list is shorter because only these sites were {"searched for" if GOOGLE else "looked up"} often enough here to be counted.</p></div></section>
{CHAKRAS}<section class="band" id="countries" data-cam="above" data-side="0"><div class="wrap pane"><h2>The top three in every country</h2><ul class="lands">{"".join(f'<li><a href="#ranking" data-go="{c}"><b>{e(TOP["names"][c])}</b><span>{e(", ".join(map(tname, TOP["lists"][c][:3])))}</span></a></li>' for c in lands)}</ul></div></section>
<section class="band" id="how" data-cam="all" data-side="0"><div class="wrap two pane"><div class="stack"><h2>How it is counted</h2>{SRC}</div><div>{faq_html("top-websites")}</div></div></section>
{topdata(("before", "names", "sites"))}''', .22)

for k, t in TP.items():
    c, v, rows_ = CH[t["at"]], next(v for v in LV if v["at"] == t["at"]), TOP["lists"]["topic:" + t["id"]]
    page(k, f'''<section class="hero seatpage" id="top" data-cam="{t["at"]}" data-side=".45" data-dim="1" style="--c:{c["hue"]}"><div class="wrap"><div class="copy chakra"><p class="crumb"><a href="{href(2, "", "#" + v["id"])}">{e(v["name"])} on the path</a></p>
<p class="seat">{c["name"]} chakra · {c["sanskrit"]}</p><h1>Top websites for {e(t["topic"])}</h1><p class="lead">{e(c["text"])}</p><p class="why">On our path this centre is {e(v["name"])}: {e(v["gloss"][0].lower() + v["gloss"][1:])}.</p>
<dl><div><dt>Petals</dt><dd>{c["petals"]:,}</dd></div><div><dt>Shape</dt><dd>{c["shape"]}</dd></div><div><dt>Element</dt><dd>{c["element"]}</dd></div></dl></div></div></section>
<section class="board solo" id="three" data-cam="above" data-side="0" data-dim=".22" style="--c:{c["hue"]}"><div class="wrap"><h2>The three most {"searched" if GOOGLE else "looked up"}</h2><div class="stage"><canvas id="podium" aria-hidden="true"></canvas><ol class="steps3" aria-label="Top three">{steps(rows_, 2)}</ol></div></div></section>
<section class="list" id="ranking" data-cam="above" data-side="0" data-dim=".22"><div class="wrap pane"><div class="head3"><h2>The rest of the top {"ten" if len(rows_) == 10 else len(rows_)}</h2><p>{COUNTS} worldwide, {SPAN}</p></div><ol class="ranks" start="4">{ranks(rows_, 2)}</ol></div></section>
{kinds(t)}<section class="band" id="how" data-cam="{t["at"]}" data-side="0" data-dim=".4"><div class="wrap two pane"><div class="stack"><h2>How it is counted</h2>{SRC}</div><div>{faq_html(k)}</div></div></section>
<section class="band" id="levels" data-cam="all" data-side="0" data-dim=".5"><div class="wrap pane"><h2>The other levels</h2>{seats(2, k)}<p class="note"><a href="{href(2, "top-websites/")}">See the whole world and every country</a></p></div></section>{topdata((), rows_)}''')

# ---------- links ----------
def rows(links): return "".join(f'<li><a href="{e(u)}"><b>{e(n)}</b><span>{e(d)}</span></a></li>' for n, d, u in links)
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
llms = f"# Ascension Technologies\n\n> {T['home']['description']}\n\nAscension Technologies Inc. is a company in Victoria, British Columbia, Canada, founded by Aviel Carlos Andromeda. atdao.org is its home page and the hub for seven public projects. It is not related to Ascension Health or Ascension Technology Corporation.\n\n## Public projects\n" + "".join(f"- [{p['name']}]({p['url']}): {p['kind']}. {p['what']}\n" for p in P) + "\n## The path, from the first level to the top\n" + "".join(f"- {v['name']} ({v['gloss'].lower()}): {v['text']} {v['more']}\n" for v in LV) + "\n## Pages on this site\n" + "".join(f"- [{t['title']}]({SITE}{t['path']}): {t['description']}\n" for k, t in T.items() if k != "note") + f"\n## Sister site\n- [Vitality]({VITALITY}): True Vitality, the philosophy these projects grew from, and the hostels and villages planned from it.\n\n## Community\n- [Telegram community]({TELEGRAM})\n- [Telegram announcements]({CHANNEL})\n- [GitHub]({GITHUB})\n" + "".join(f"\n## {g['name']}\n" + "".join(f"- [{n}]({u}): {d}\n" for n, d, u in g["links"]) for g in LINKS["groups"])
(OUT / "llms.txt").write_text(llms + f"\n## More detail\n- [Every site and its current headline, as JSON]({SITE}connectome/sites.json)\n- [Projects and questions in full]({SITE}llms-full.txt)\n")
(OUT / "llms-full.txt").write_text(llms + "\n" + "".join(f"## {p['name']}\n{p['what']}\n" + "".join(f"- {f}\n" for f in p["facts"]) + f"- Website: {p['url']}\n\n" for p in P) + "## The seven chakras: petals, shapes and geometry\n\n" + "".join(f"- {c['name']} ({c['sanskrit']}): {c['petals']:,} petals; shape: {c['shape'].lower()}; element: {c['element'].lower()}; seed sound: {c['seed']}; lotus colour in the 1577 text: {c['old'].lower()}; solid in our figure (a modern pairing): {c['solid']}\n" for c in CH) + "\n## Questions and answers\n\n" + "".join(f"### {q}\n{a}\n\n" for k in FAQ for q, a in FAQ[k]))
def seen(id, name, kind, url):
    s = SEEN.get(id, {})
    return {"id": id, "name": name, "kind": kind, "url": url, "now": s.get("title", ""), "offline": bool(s.get("offline")), "about": s.get("about") or "", "latest": [{"title": n["title"], "url": n["url"], "on": n["on"]} for n in s.get("latest", []) if PLAIN_URL.fullmatch(n["url"])]}
family = [{"id": "atdao", "name": "Ascension Technologies", "kind": "Home of the seven projects", "url": SITE, "now": T["home"]["title"], "offline": False}] + [seen(p["id"], p["name"], p["kind"], p["url"]) for p in P] + [seen("vitality", "Vitality", "Sister site: the philosophy the projects grew from", VITALITY)]
(OUT / "connectome/sites.json").write_text(json.dumps({"name": "Connectome: the Ascension Technologies sites", "home": SITE, "sites": family}, ensure_ascii=False, indent=1) + "\n")
shutil.copy(ROOT / "src/link.js", OUT / "connectome/link.js")
(OUT / f"{KEY}.txt").write_text(KEY)
(OUT / "site.webmanifest").write_text(json.dumps({"name": "Ascension Technologies", "short_name": "Ascension", "start_url": "/", "display": "browser", "background_color": "#0c0812", "theme_color": "#0c0812", "icons": [{"src": "/assets/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=1))
if not PREVIEW:
    (OUT / "404.html").write_text(versioned(f'<!DOCTYPE html><html lang="{LANG}"><head><meta charset="utf-8"><title>Page not found | Ascension Technologies</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="/assets/site.css"></head><body data-page="404"><canvas id="field" aria-hidden="true"></canvas><main class="hero" data-cam="all"><div class="wrap"><div class="copy"><h1>This path isn’t here</h1><p class="lead">The page may have moved. Everything public starts from the home page.</p><div class="row"><a class="btn main" href="/">Go to the home page</a></div></div></div></main><script src="/assets/field.js" defer></script></body></html>\n'))
print("built", OUT)
