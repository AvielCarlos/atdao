# How Connectome organizes itself

Pages, and single parts of pages, can be linked, copied, moved and tested across every connected site, and the arrangement that helps people most is kept. It is switched off: nothing runs on a schedule, and no command publishes anything.

- `mind.js` decides. It counts visits, never who made them. See "What wins" below. The limits are in `RULES` at the top.
- `body.mjs` changes files. It rehearses unless told `--write`, and every change can be undone. The commands are at the top of the file.
- `ask.js` puts one-tap feedback at the end of every part of a page. It shows nothing until it has somewhere to send answers.
- `songs.json` lists the songs a visitor may choose from as a thank-you, any one they like. None is offered until it has a `file` to download.
- `dream.js` is a pretend world of made-up visitors, for the demo and the tests.

Run `node tests/test_organism.mjs` after a change.

## What wins
The main score is time and returning, which Avi asked every site to grow: √(average seconds on the page × average seconds in the session) × average returns per person. Time and returns weigh the same.

Freedom × Peace × Pleasure is the floor. A version is kept only if the main score is clearly better, none of the three is clearly worse, and the three multiplied are at most 5% lower. Longer visits that come from confusion don't win.

One visit reports:
- `time`: active seconds on the page, 600 at most. Active means the tab is visible and someone scrolled, tapped or typed in the last 30 seconds, or sound is playing.
- `session`: active seconds across the site until a 30 minute break, 1,800 at most.
- `nth`: 0 the first time in 28 days, then 1, 2, 3 for each later day that browser comes back. The dates stay in the browser.
- `freedom`, `peace`, `pleasure`: yes or no.

A counter that can only count names, like atdao.org's, sends how many visits reached each number of seconds. `tally` in `mind.js` turns those into the same totals. Time then reads a little low, equally for both versions.

During a test, a browser keeps the version it first saw, and `session` and `nth` carry that version too, not only `time`. Otherwise length of session and returns can't be compared.

## What is never moved, copied or tested
Front pages, forms, payments, prices, consent or legal wording, and contact details. Pages marked confidential, not for publication or `noindex` are not even linked. `look` in `body.mjs` finds these by reading the page, and holds back when in doubt.

## Joining
A site takes part only as far as its owner allows: links, then copies, then moves. For each part or page, a person first confirms that it meets an honest need, is true, and harms no person, animal or place. Without that, it is left alone.

## Things that trip people up
- GitHub Pages can't send a 301. A moved page leaves a page that forwards at once, which Google treats as permanent. `redirects.json` holds the same forwards for hosts that can send a 301.
- A part needs a stable `id`, and one that needs a script can't travel alone. It keeps its own look in a shadow root, so its fonts are declared on the page that receives it.
- A script or style that names its files by full path (`/assets/...`) would break on another site, so the move is refused.
