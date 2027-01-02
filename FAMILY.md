# The family look

One look and flow for atdao.org and every site connected to it. Each site keeps its own name, voice, figure and tools.

## The same everywhere

| Piece | Rule |
|---|---|
| Type | Marcellus for headings, Instrument Sans for everything else, 17px body |
| Colour | Night background `#0c0812`, warm ink `#f6f1ea`, soft text `#cfc6cf`, and one accent per site |
| Living figure | One 3D figure behind the page. It turns slowly, follows the scroll and rests when motion is paused |
| Buttons | One filled light button for the main action, one outlined button beside it, 50px tall, fully rounded |
| Panels | Dark glass, 22px corners. Long text sits on a panel, never straight on the figure |
| Label | A glowing dot and a short line above the title, in the accent colour, never capitals |
| Header | 72px, stays at the top: the triangle goes to atdao.org, the name goes to that site's home, then at most five links. One Menu button on phones |
| Footer | That site's links, then the strip of connected sites, then Pause motion |
| Phone | One number everywhere, +1 236 857 2526, in the footer (`.phone`), always with who answers and that calls are recorded beside it. Change the wording when the phone line changes |
| Reaching people | Text contrast stays high, motion stops for people who ask for less, and a still picture replaces the figure without WebGL |

## Each site's own

| Site | Accent | Figure |
|---|---|---|
| atdao.org | seven colours | seven lotuses on one spine |
| Find Great Service | `#ff6a6a` | root lotus |
| Find Great Leads | `#ffd257` | solar plexus lotus |
| Sector pairs | one accent each, the same on both sides | root view for customers, solar plexus view for providers |
| Event Beautification Victoria | its own gold | its own flower |
| Aventi | `#3fe0a0` | heart lotus |
| Musical Summaries | `#57b9ff` | book, song and record |
| Connectome | `#8c8dff` | third-eye lotus |
| The Stewardship | `#d3a0ff` | crown lotus |
| Vitality | greens | two triangles and six lotuses |
| Ascension Relics | `#e8c37e` | golden domes |
| Links | `#8c8dff` | the whole spine |

## How to use it

1. Copy `assets/site.css`, `field.js`, `site.js`, `still.jpg`, `fonts/` and `connectome/link.js` into your site. Copies keep a mistake on one site from reaching the others.
2. Put anything of your own in a second, small stylesheet.
3. `<section id="…" data-cam="0" data-side=".44">` picks the view: `0` to `6` are the lotuses from root to crown, plus `hero`, `all`, `above`, `ground` and `rest`. `data-side` moves the figure sideways, and `data-dim` on `<body>` quiets it.
4. Give every section an `id` that does not change.
5. On working screens (forms, lists, accounts, payments) set `data-dim=".4"` or leave the figure out. The task comes first.

## Touch

A touch anywhere sends a ripple through the whole page, and leaves it a little richer than before (`assets/ripple.js`, drawn into the view of `assets/field.js`). A site that takes it up keeps these rules: it only listens, so it never holds up a tap, a scroll or a link; words move by a few pixels at most and come back; with motion paused or reduced nothing travels; what it gains is kept in the visitor's own tab and never sent. A touch is also felt, seen and heard (`assets/senses.js`): short fading vibrations on phones that allow them, light along the panels it passes, and a bowl-like note for each level. Sound starts off for everyone and plays only once someone turns it on; then it echoes as a hint from anything hidden (`data-hint`). Nothing may need sound to be found or solved. It is made in the browser, never a recording. Each level's ripple moves like its element. Answers open further as a person returns, stays and takes part (`assets/grow.js`, `growth()`), from counts kept only in their browser. A drag draws a line of light around the lotus (`assets/draw.js`); up and down swipes still scroll, and anything with its own dragging carries `data-own-drag`. The ideas and credits are on https://atdao.org/ideas/.

## Placement

Avi: "ensure the spacing, formatting, and placement of everything is perfect before implimenting anything, every time please".

Before anything is shown or published, look at every page it touches on a phone, a tablet, a laptop and a wide screen, at rest and with everything that opens opened. Then run the measure:

    NODE_PATH=$(npm root -g) node tests/test_layout.js          every page, seven sizes, about 40 seconds
    NODE_PATH=$(npm root -g) node tests/test_layout.js about/   one page

The site check on every pull request runs it too. It fails on sideways scroll, text on text, words cut off or off the side, text under 13px, floating buttons over words, buttons too small to tap, and uneven gaps in a row. It can't judge balance, contrast over moving light or beauty. Eyes do that, and they come first.

## Quiet

One thing to notice at a time. Everything else waits until someone reaches for it: a hover, a touch, a tap on "Go deeper". A new piece takes the place of something, or goes behind a reach. It never adds to what shows at rest.

- The home page's limits are in `src/calm.json`, and `tests/test_quiet.py` fails when a level, the first screen or the page goes past them.
- At rest: one figure, a heading, one line, the ways in and one way onward. Labels, particles and side stories rest faint and wake where someone touches.
- Never hide what someone needs in order to choose honestly: what is planned, paused or not public yet stays in plain sight.
- Hidden finds are extras. Nothing anyone needs sits behind one.

## Away

Avi: "when a mouse is not hovering over the site on desktop/laptop, please slightly dim the site".

Copy two pieces: the `body::after` and `body.away::after` lines from `assets/site.css`, and the last block of `assets/site.js`. A dark sheet of 30% fades in over 1.2 seconds once a mouse has left, and out over 0.6 seconds when it is back. It only ever changes opacity, so nothing flashes. It never shows on touch, while someone uses the keyboard, before a mouse has been seen, in print, or for people who ask for more contrast. `tests/test_away.js` proves each of these.
