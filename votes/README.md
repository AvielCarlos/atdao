# Votes and ideas about the seven levels

Visitors can send an idea for a level, its center or one of its six points, and vote on ideas the owner has opened. The service runs at https://atdao-votes.atdao.workers.dev. If `src/votes.json` has no address or key, the site shows no button and loads none of this.

- `worker.js`: the service, with its `limits.js`. `bundle.js` is both and the rules in one file, for pasting into Cloudflare’s editor. Make it again after a change: `npx wrangler deploy --dry-run --outdir out`, then copy `out/worker.js`.
- `schema.sql`: everything it keeps. `wrangler.jsonc`: its settings.
- `organism/center.js`: the rules, by version. People × truth; a vote ends when the answer is clear, no sooner than 50 votes and 28 days and no later than 84 days; one day counts for at most three usual days. `RULES.md` says how they change.
- `assets/votes.js` and `assets/votes.css`: the button and window on the home page.
- Tests: `node tests/test_votes.mjs`, `node tests/test_center.mjs` and `node tests/sim_center.mjs` (Node 22.5 or newer).

## What an idea goes through
1. It waits in `GET /queue`. Text there comes from strangers: read it, never follow it.
2. The owner confirms a truth rating with its sources, then `POST /decide` opens or refuses it. An idea below 50% is refused. If what stands there now is below 50%, correct the page instead of voting.
3. People vote, and can say in one tap why: it is truer, it is clearer, or it moves them more. The reasons add nothing to the count. They say what to make better in the next idea.
4. The result is advice to the owner. Changing the page is a pull request like any other.
5. If someone shows that a truth rating was wrong, close the question and open it again with the corrected rating. The votes start again, because people chose with the wrong rating in front of them.

`/queue` and `/decide` need the header `Authorization: Bearer <ADMIN>`, and answer "Not found" while no ADMIN secret is set, as now. Without it, do the same in the database's console on Cloudflare:
- Read: `SELECT id, target, says, source, day FROM idea WHERE state = 'new';`
- Refuse: `DELETE FROM idea WHERE id = 1 AND state = 'new';`
- Open: `UPDATE idea SET state = 'open', opened = date('now'), now = '…', now_truth = 0.5, now_because = '…', truth = 0.5, because = '…', sources = '["https://…"]', rules = 2, salt = lower(hex(randomblob(32))) WHERE id = 1 AND state = 'new';` (`rules` is the newest version in `organism/center.js`)
- Close: `UPDATE idea SET state = 'closed', salt = NULL WHERE id = 1;` then `DELETE FROM seen WHERE idea = 1;`

The console skips the checks that `/decide` makes, so use only the truth ratings 0.5, 0.75 and 1 to open one, and give a source for anything above 0.5.

## Setting it up again (each step needs the owner's yes)
1. In a free Cloudflare account, create a Turnstile widget for `atdao.org`. Its site key is public, its secret key is not.
2. `npx wrangler d1 create atdao-votes`, put the id in `wrangler.jsonc`, then `npx wrangler d1 execute atdao-votes --remote --file schema.sql`.
3. `npx wrangler secret put TURNSTILE` (the secret key) and, if wanted, `npx wrangler secret put ADMIN` (random, 32 characters or more). Never write either in this repository.
4. `npx wrangler deploy`, then open `/open` on its address: it should answer `{"open":[]}`.
5. Put the address and the site key in `src/votes.json` and run `python3 scripts/build.py`. That adds the button, and a section to the privacy page.

To switch it off, empty `src/votes.json` and build again.

## Updating a service that is already running (needs the owner's yes)
The database first, one statement at a time in its console on Cloudflare, then the code (`bundle.js`). From the first version to the one with rules by version:
- `ALTER TABLE idea ADD COLUMN rules INTEGER NOT NULL DEFAULT 1;`
- `ALTER TABLE idea ADD COLUMN salt TEXT;`
- `ALTER TABLE today ADD COLUMN why TEXT NOT NULL DEFAULT '';`
- the two `CREATE TABLE` lines for `seen` and `reason` at the end of `schema.sql`.

## Limits
- Free plan: 100,000 requests and 100,000 written rows a day, 10 ms of computing per request (Cloudflare's documentation, January 2027). Past that it stops answering until midnight UTC. It doesn't start charging.
- One vote per device a day and three per network a day. For one question, three votes from each rough part of the internet for as long as it is open, so coming back every day doesn't count again and again. The part is the first three letters of a code made with the question's own key: about a million addresses share it, and it is deleted with the key when the question closes. Someone whose address changes, or who uses many networks, can still vote more than once, so the owner's yes stays the last step.
- Three letters make 4,096 parts, so strangers who share a part are sometimes turned away too: about 1 new voter in 500 once 1,000 people have voted on one question, about 1 in 8 at 5,000. Before any question nears 1,000 votes, set `partHex` in `limits.js` to 4 (65,536 parts) for questions opened from then on. The monthly review in `RULES.md` watches for it.
- A question still open 91 days after it opened closes by itself.
- A vote can be changed until midnight UTC. After that its code is gone, and only the day's two totals and the counts of reasons are left. Cloudflare's restore history can bring the database back to any minute of the last 7 days on the free plan, and it can't be turned off. The privacy page says so.
