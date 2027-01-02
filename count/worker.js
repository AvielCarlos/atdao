/* Counts what assets/count.js sends. Runs on Cloudflare Workers with a D1 database (tables.txt).
   It keeps one number for each thing on each day, and nothing about who did it: no address, no browser, no cookie, no code made from them.
   POST /count  the name of one thing, as plain text, such as "atdao.org/about/" or "atdao time home 30"
   There is no way to read the totals from outside. The owner reads them in Cloudflare (README.md). */
const PAGE = /^atdao\.org\/(?:[a-z0-9-]{1,40}\/){0,3}$/, KEY = '[a-z0-9-]{1,60}';
const STEP = new RegExp(`^atdao (?:time ${KEY} (?:10|30|60|120|300|600)|session (?:10|30|60|120|300|600|1200|1800)|nth (?:\\d|1\\d|2[0-7])|depth ${KEY} (?:25|50|75|100)|acts ${KEY} (?:1|3|10|30)|from (?:search|ai|social|ours|elsewhere|direct)|(?:asked|freedom) ${KEY}|door (?:met|solved|skip)|helped ${KEY} (?:yes|no)|missing ${KEY} (?:lost|unclear|much|broken))$`);
/* Each site may send only its own names. To add one, give it a line here. */
const LINKS = /^(?:links\.atdao\.org\/|links helped (?:yes|no)|links helped by (?:talk|safety|health|food|rights|learn|give))$/, HOME = 'https://atdao.org';
/* The other arms send their own page views, "finished" for the one thing each site is for, and the answer to one question. */
const ARMS = { stewardship: '(?:(?:governance|ideas|index|log|proposals|signup)\\.html)?', vitality: '(?:(?:about|canon|guest-list|hostels|practice|take-part|test|villages)\\/)?', relics: '' };
const arm = ([name, pages]) => { const may = new RegExp(`^(?:${name}\\.atdao\\.org\\/${pages}|${name} (?:finished|helped (?:yes|no)))$`); return [`https://${name}.atdao.org`, t => may.test(t)]; };
const SITES = new Map([[HOME, t => PAGE.test(t) || STEP.test(t)], ['https://links.atdao.org', t => LINKS.test(t)], ...Object.entries(ARMS).map(arm)]);
export const known = (t, site = HOME) => t.length <= 140 && !!SITES.get(site)?.(t);
export const NAMES = 2000, PER_DAY = 40000;      // most different things, and most counts, in one day. Each count writes two rows, and the free plan allows 100,000 a day

export default {
  async fetch(req, env) {
    const from = req.headers.get('Origin'), site = SITES.has(from) ? from : HOME, say = (status, extra = {}) => new Response(null, { status, headers: { 'Access-Control-Allow-Origin': site, Vary: 'Origin', 'Cache-Control': 'no-store', ...extra } });
    if (new URL(req.url).pathname !== '/count') return say(404);
    if (req.method !== 'POST') return say(405, { Allow: 'POST' });
    if (from !== site) return say(403);
    if (+(req.headers.get('Content-Length') || 0) > 600) return say(413);
    const what = await req.text(); if (!known(what, site)) return say(400);
    const day = new Date(env.CLOCK?.() ?? Date.now()).toISOString().slice(0, 10);
    try {
      const run = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).run()).meta.changes;
      if (!await run('INSERT INTO total (day, n) VALUES (?1, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1 WHERE n < ?2', day, PER_DAY)) return say(429);
      if (!await run('UPDATE seen SET n = n + 1 WHERE day = ?1 AND what = ?2', day, what))                  // only the first of its kind each day has to look at the others
        await run('INSERT INTO seen (day, what, n) SELECT ?1, ?2, 1 WHERE (SELECT COUNT(*) FROM seen WHERE day = ?1) < ?3 ON CONFLICT (day, what) DO UPDATE SET n = n + 1', day, what, NAMES);
    } catch (e) { console.error(e.name); return say(503); }
    return say(204);
  }
};
