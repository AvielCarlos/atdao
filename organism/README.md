# How Connectome organizes itself

Pages, and single parts of pages, can be linked, copied, moved and tested across every connected site, and the arrangement that helps people most is kept. It is switched off: nothing runs on a schedule, and no command publishes anything.

- `mind.js` decides. It counts visits, never people, and scores each page Freedom × Peace × Pleasure. The limits are in `RULES` at the top.
- `body.mjs` changes files. It rehearses unless told `--write`, and every change can be undone. The commands are at the top of the file.
- `ask.js` puts one-tap feedback at the end of every part of a page. It shows nothing until it has somewhere to send answers.
- `songs.json` lists the songs a visitor may choose from as a thank-you, any one they like. None is offered until it has a `file` to download.
- `dream.js` is a pretend world of made-up visitors, for the demo and the tests.

Run `node tests/test_organism.mjs` after a change.

## What is never moved, copied or tested
Front pages, forms, payments, prices, consent or legal wording, and contact details. Pages marked confidential, not for publication or `noindex` are not even linked. `look` in `body.mjs` finds these by reading the page, and holds back when in doubt.

## Joining
A site takes part only as far as its owner allows: links, then copies, then moves. For each part or page, a person first confirms that it meets an honest need, is true, and harms no person, animal or place. Without that, it is left alone.

## Things that trip people up
- GitHub Pages can't send a 301. A moved page leaves a page that forwards at once, which Google treats as permanent. `redirects.json` holds the same forwards for hosts that can send a 301.
- A part needs a stable `id`, and one that needs a script can't travel alone. It keeps its own look in a shadow root, so its fonts are declared on the page that receives it.
- A script or style that names its files by full path (`/assets/...`) would break on another site, so the move is refused.
