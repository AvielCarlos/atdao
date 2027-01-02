# Our own visit counter

It keeps one number for each thing on each day, such as `atdao.org/about/` or `atdao time home 30`. No address, browser, language, country, cookie or code for a person is stored. What may be counted is listed in `worker.js`, site by site, and everything else is refused. It runs on Cloudflare's free plan.

It is off while `to` in `src/measure.json` is empty.

## Switching it on

1. In Cloudflare, make a D1 database named `atdao-count` and run `tables.txt` in its console.
2. Make a Worker named `atdao-count` from `worker.js`. Bind the database to it as `DB`, and keep logs off.
3. Check that `https://atdao-count.atdao.workers.dev/count` answers 405 in a browser.
4. Put that address in `to` in `src/measure.json`, build, and release. If `src/immune.json` exists, list the host there too.

## Adding another site

Give it a line in `SITES` in `worker.js` with the names it may send, add them to `tests/test_counter.mjs`, and deploy the Worker again. That site's own privacy words must say what is counted. links.atdao.org has one, and The Stewardship, Vitality and Ascension Relics share the `ARMS` line: page views, `NAME finished` and `NAME helped yes/no`. Their pages are listed by name, so a new page there needs adding here or its views are refused.

## Reading the totals

Run this in the database's console, save the answer as JSON outside this repository, then run `python3 scripts/visits.py totals.json`:

```sql
SELECT what, SUM(n) AS n FROM seen WHERE day >= date('now', '-28 days') GROUP BY what ORDER BY n DESC;
```

## What the answers teach

`learn.js` turns the answers to "Did this help you?" into one plain summary, one next step, and a check of the last change. It only suggests. Save this query's answer as JSON outside this repository, then run `node scripts/learn.mjs totals.json`:

```sql
SELECT day, what, n FROM seen ORDER BY day, what;
```

- **Few answers:** under 30 in 28 days from one place, it says so and proposes nothing. Luck looks like a result in small numbers.
- **One step at a time:** it asks to undo a change that helped fewer people, then to let a trial finish, and only then to try something new where the fewest were helped.
- **The check:** it compares the share who said "yes" in the 28 days before a change with the share after, once both have 30 answers and 28 days have passed. Clear harm is called early. If help held steady, time and return visits decide (`scripts/visits.py`).
- **The limits:** it never suggests a change to safety, prices or privacy, or an idea that nobody has checked. People decide, and nothing is released by it.

`changes.json` is its memory. When a change goes live, add it under `changes` with its `id`, `place`, `what` and `live` day, so that it can be checked. Two changes to one place in the same weeks can't be told apart.

The numbers can be inflated by someone sending false counts, as with any public counter. A daily limit keeps a flood inside the free plan.
