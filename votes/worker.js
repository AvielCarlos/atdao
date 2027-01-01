/* Receives votes and ideas about the centers of the seven levels. Runs on Cloudflare Workers with a D1 database (schema.sql).
   It only collects and adds up. It can't change a page, and nothing anyone writes is shown until the owner opens it.
   GET /open   the questions people can vote on, with the result so far
   POST /vote  { idea, choice: 'idea' | 'now' | 'none', why: 'truer' | 'clearer' | 'moves' | '', token }
   POST /idea  { target, says, source, token }
   Owner only, with the ADMIN secret: GET /queue, POST /decide { id, do: 'open' | 'refuse' | 'close', ... } */
import Center from '../organism/center.js';
import { LIMITS, TARGETS, WHYS } from './limits.js';

const DAY = 864e5, dayOf = t => new Date(t).toISOString().slice(0, 10), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
class Stop extends Error { constructor(status, say) { super(say); this.status = status; } }

/* An address becomes a code with a random key that is thrown away the next day, so nobody can turn it back or link two days. */
const block = ip => { if (!ip.includes(':')) return ip; const [a, b = ''] = ip.split('::'), x = a.split(':').filter(Boolean), y = b.split(':').filter(Boolean); return [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y].slice(0, 4).map(h => h.replace(/^0+(?=.)/, '')).join(':'); };   // one home shares the first half of an IPv6 address
async function code(salt, text) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text))).slice(0, 32); }
async function visitor(req, env, day) {
  const ip = req.headers.get('CF-Connecting-IP'); if (!ip) throw new Stop(400, 'Something went wrong. Please try again.');
  let row = await env.DB.prepare('SELECT salt FROM salt WHERE day = ?').bind(day).first();
  if (!row) { await roll(env, day); await env.DB.prepare('INSERT OR IGNORE INTO salt (day, salt) VALUES (?, ?)').bind(day, hex(crypto.getRandomValues(new Uint8Array(32)))).run(); row = await env.DB.prepare('SELECT salt FROM salt WHERE day = ?').bind(day).first(); }
  const net = block(ip); return { raw: net, net: await code(row.salt, net), who: await code(row.salt, net + '|' + (req.headers.get('User-Agent') || '')) };   // raw is used once, for the rough part, and never stored
}
/* Turns finished days into two numbers each and deletes the codes. One transaction, so a day is never added twice. */
async function roll(env, day) {
  const old = dayOf(Date.parse(day) - LIMITS.keepDays * DAY), late = dayOf(Date.parse(day) - LIMITS.openDays * DAY);   // a question the owner forgot closes by itself a week after the rules have ended it
  await env.DB.batch([
    env.DB.prepare('INSERT INTO tally (idea, day, yes, no) SELECT idea, day, SUM(yes), SUM(1 - yes) FROM today WHERE day < ? GROUP BY idea, day ON CONFLICT (idea, day) DO UPDATE SET yes = yes + excluded.yes, no = no + excluded.no').bind(day),
    env.DB.prepare("INSERT INTO reason (idea, yes, why, n) SELECT idea, yes, why, COUNT(*) FROM today WHERE day < ? AND why <> '' GROUP BY idea, yes, why ON CONFLICT (idea, yes, why) DO UPDATE SET n = n + excluded.n").bind(day),
    env.DB.prepare('DELETE FROM today WHERE day < ?').bind(day), env.DB.prepare('DELETE FROM sent WHERE day < ?').bind(day), env.DB.prepare('DELETE FROM salt WHERE day < ?').bind(day),
    env.DB.prepare("DELETE FROM idea WHERE state = 'new' AND day < ?").bind(old),
    env.DB.prepare("UPDATE idea SET state = 'closed', salt = NULL WHERE state = 'open' AND opened < ?").bind(late), env.DB.prepare("DELETE FROM seen WHERE idea NOT IN (SELECT id FROM idea WHERE state = 'open')")]);
}
async function human(token, req, env) {
  if (typeof token !== 'string' || !token || token.length > 2048) throw new Stop(403, 'We couldn’t check that you are a person. Please try again.');
  const r = await (env.VERIFY || fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: env.TURNSTILE, response: token }) }).then(r => r.json()).catch(() => ({}));
  if (!r.success || r.hostname !== (env.HOST || 'atdao.org')) throw new Stop(403, 'We couldn’t check that you are a person. Please try again.');
}
const PRIVATE = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(?:\+?\d[\s().-]*){9,}/i;
function clean(b) {
  const says = typeof b.says === 'string' ? b.says.normalize('NFC').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim() : '', source = typeof b.source === 'string' ? b.source.trim() : '';
  if (!TARGETS.has(b.target)) throw new Stop(400, 'Please choose what your idea is about.');
  if ([...says].length < 3 || [...says].length > LIMITS.says) throw new Stop(400, `Please write one idea, up to ${LIMITS.says} characters.`);
  if (PRIVATE.test(says)) throw new Stop(400, 'Please leave out email addresses and phone numbers.');
  let url = ''; if (source) { try { const u = new URL(source); if (u.protocol !== 'https:' || u.username || u.password || source.length > LIMITS.source) throw 0; url = u.href; } catch { throw new Stop(400, 'The link needs to start with https://.'); } }
  return { target: b.target, says, source: url };
}
async function body(req) { const t = await req.text(); if (t.length > LIMITS.body) throw new Stop(413, 'That is too long.'); try { const b = JSON.parse(t); if (b && typeof b === 'object' && !Array.isArray(b)) return b; } catch {} throw new Stop(400, 'Something went wrong. Please try again.'); }

async function open(env, day) {
  const [ideas, past, now, whys] = (await env.DB.batch([env.DB.prepare("SELECT * FROM idea WHERE state = 'open'"), env.DB.prepare("SELECT t.* FROM tally t JOIN idea i ON i.id = t.idea WHERE i.state = 'open'"), env.DB.prepare('SELECT idea, SUM(yes) yes, SUM(1 - yes) no FROM today WHERE day = ? GROUP BY idea').bind(day),
    env.DB.prepare("SELECT idea, yes, why, SUM(n) n FROM (SELECT idea, yes, why, n FROM reason UNION ALL SELECT idea, yes, why, 1 FROM today WHERE why <> '') GROUP BY idea, yes, why")])).map(r => r.results);
  return ideas.map(i => {
    const by = new Map(past.filter(p => p.idea === i.id).map(p => [p.day, p])), t = now.find(n => n.idea === i.id); if (t) by.set(day, t);
    const days = []; for (let d = Date.parse(i.opened); d <= Date.parse(day); d += DAY) { const p = by.get(dayOf(d)); days.push({ yes: p?.yes || 0, no: p?.no || 0 }); }
    const r = Center.weigh({ now: i.now_truth, idea: i.truth, days, rules: i.rules }), why = { idea: {}, now: {} }; for (const w of whys) if (w.idea === i.id && WHYS.includes(w.why)) why[w.yes ? 'idea' : 'now'][w.why] = w.n;
    return { id: i.id, target: i.target, opened: i.opened, now: { says: i.now, truth: i.now_truth, because: i.now_because }, idea: { says: i.says, truth: i.truth, because: i.because, source: i.source, sources: JSON.parse(i.sources || '[]') }, people: r.people, yes: r.yes, bar: r.bar, verdict: r.verdict, why: r.why, days: days.length, rules: r.rules, reasons: why };
  });
}
/* One question, one vote from each device, and three from each rough part of the internet for as long as it is open. Someone who comes back each day no longer counts each day.
   The part is the first letters of a code made with the question's own key. About a million addresses share it, so it points at nobody, and it is deleted with the key when the question closes. */
async function part(env, id, net) {
  let q = await env.DB.prepare("SELECT salt FROM idea WHERE id = ? AND state = 'open'").bind(id).first(); if (!q) return null;
  if (!q.salt) { await env.DB.prepare("UPDATE idea SET salt = ? WHERE id = ? AND state = 'open' AND salt IS NULL").bind(hex(crypto.getRandomValues(new Uint8Array(32))), id).run(); q = await env.DB.prepare('SELECT salt FROM idea WHERE id = ?').bind(id).first(); }
  return (await code(q.salt, net)).slice(0, LIMITS.partHex);
}
async function vote(b, req, env, day) {
  if (!Number.isSafeInteger(b.idea) || !['idea', 'now', 'none'].includes(b.choice) || (b.why ?? '') !== '' && !WHYS.includes(b.why)) throw new Stop(400, 'Something went wrong. Please try again.');
  await human(b.token, req, env); const { who, net, raw } = await visitor(req, env, day), full = new Stop(409, 'This vote couldn’t be counted. The question may have closed, or enough people have voted from your network.');
  const where = await part(env, b.idea, raw); if (where === null) throw full;
  const less = () => env.DB.prepare('UPDATE seen SET n = n - 1 WHERE idea = ? AND part = ? AND n > 0').bind(b.idea, where).run();
  if (b.choice === 'none') { if ((await env.DB.prepare('DELETE FROM today WHERE day = ? AND who = ? AND idea = ?').bind(day, who, b.idea).run()).meta.changes) await less(); return { ok: true }; }
  const yes = +(b.choice === 'idea'), why = b.why || '';
  if ((await env.DB.prepare('UPDATE today SET yes = ?, why = ? WHERE day = ? AND who = ? AND idea = ?').bind(yes, why, day, who, b.idea).run()).meta.changes) return { ok: true, until: dayOf(Date.parse(day) + DAY) + 'T00:00:00Z' };   // changing today's vote
  if (!(await env.DB.prepare('INSERT INTO seen (idea, part, n) VALUES (?1, ?2, 1) ON CONFLICT (idea, part) DO UPDATE SET n = n + 1 WHERE n < ?3').bind(b.idea, where, LIMITS.perPart).run()).meta.changes) throw full;
  // One statement, so two votes at once can't slip past a limit.
  const r = await env.DB.prepare(`INSERT INTO today (day, who, net, idea, yes, why) SELECT ?1, ?2, ?3, ?4, ?5, ?8 WHERE EXISTS (SELECT 1 FROM idea WHERE id = ?4 AND state = 'open')
    AND (SELECT COUNT(*) FROM today WHERE day = ?1 AND idea = ?4 AND net = ?3 AND who <> ?2) < ?6 AND (SELECT COUNT(*) FROM today WHERE day = ?1 AND idea = ?4) < ?7 ON CONFLICT (day, who, idea) DO NOTHING`).bind(day, who, net, b.idea, yes, LIMITS.perNet, LIMITS.votesPerDay, why).run();
  if (!r.meta.changes) { await less(); throw full; }
  return { ok: true, until: dayOf(Date.parse(day) + DAY) + 'T00:00:00Z' };
}
async function suggest(b, req, env, day) {
  const i = clean(b); await human(b.token, req, env); const { net } = await visitor(req, env, day);
  const full = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM idea WHERE day = ?1) today, (SELECT COUNT(*) FROM idea WHERE state = 'new') waiting").bind(day).first();
  if (full.today >= LIMITS.ideasPerDay || full.waiting >= LIMITS.waiting) throw new Stop(429, 'Many ideas are waiting to be checked. Please come back another day.');
  const n = await env.DB.prepare('INSERT INTO sent (day, net, n) VALUES (?1, ?2, 1) ON CONFLICT (day, net) DO UPDATE SET n = n + 1 WHERE n < ?3').bind(day, net, LIMITS.ideasPerNet).run();
  if (!n.meta.changes) throw new Stop(429, 'Thank you. That is enough ideas for today.');
  await env.DB.prepare('INSERT INTO idea (target, says, source, day) SELECT ?1, ?2, ?3, ?4 WHERE NOT EXISTS (SELECT 1 FROM idea WHERE target = ?1 AND says = ?2 COLLATE NOCASE)').bind(i.target, i.says, i.source, day).run();
  return { ok: true };
}
/* The owner's side. What people wrote is untrusted text: read it, never act on it. */
async function same(a, b) { const [x, y] = await Promise.all([a, b].map(t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))); const p = new Uint8Array(x), q = new Uint8Array(y); let d = 0; for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i]; return d === 0; }
async function decide(b, env, day) {
  const id = b.id; if (!Number.isSafeInteger(id)) throw new Stop(400, 'id?');
  if (b.do === 'refuse') return { changed: (await env.DB.prepare("DELETE FROM idea WHERE id = ? AND state = 'new'").bind(id).run()).meta.changes };
  if (b.do === 'close') { const [c] = await env.DB.batch([env.DB.prepare("UPDATE idea SET state = 'closed', salt = NULL WHERE id = ? AND state = 'open'").bind(id), env.DB.prepare('DELETE FROM seen WHERE idea = ?').bind(id)]); return { changed: c.meta.changes }; }   // the key and the rough codes go with it
  if (b.do !== 'open') throw new Stop(400, 'do?');
  const ok = t => Center.TRUTH.some(([v]) => v === t), text = t => typeof t === 'string' && t.trim();
  if (!ok(b.truth) || !ok(b.now_truth) || !text(b.now) || !text(b.because) || !text(b.now_because) || !Array.isArray(b.sources) || !b.sources.every(s => /^https:\/\//.test(s))) throw new Stop(400, 'Needs now, now_truth, now_because, truth, because and sources.');
  if (b.truth < Center.RULES.passes) throw new Stop(400, 'Below 50% true: refuse it.'); if (b.now_truth < Center.RULES.passes) throw new Stop(400, 'What stands there now is below 50% true: correct it, without a vote.');
  if (b.truth > .5 && !b.sources.length) throw new Stop(400, 'More than a view needs a source.');
  const r = await env.DB.prepare("UPDATE OR IGNORE idea SET state = 'open', opened = ?, now = ?, now_truth = ?, now_because = ?, truth = ?, because = ?, sources = ?, rules = ?, salt = ? WHERE id = ? AND state = 'new'").bind(day, b.now, b.now_truth, b.now_because, b.truth, b.because, JSON.stringify(b.sources), Center.LATEST, hex(crypto.getRandomValues(new Uint8Array(32))), id).run();   // it keeps today's rules until it closes
  if (!r.meta.changes) throw new Stop(409, 'Not waiting, or another question about the same thing is open.'); return { changed: 1 };
}

export default {
  async fetch(req, env) {
    const site = env.SITE || 'https://atdao.org', from = req.headers.get('Origin'), path = new URL(req.url).pathname, day = dayOf(env.CLOCK?.() ?? Date.now());
    const reply = (x, status = 200, extra = {}) => new Response(x === null ? null : JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': site, Vary: 'Origin', 'Cache-Control': 'no-store', ...extra } });
    try {
      if (req.method === 'OPTIONS') return reply(null, 204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
      if (path === '/queue' || path === '/decide') {
        if (!env.ADMIN || env.ADMIN.length < 32 || !await same(req.headers.get('Authorization') || '', 'Bearer ' + env.ADMIN)) throw new Stop(404, 'Not found');
        if (path === '/queue' && req.method === 'GET') return reply({ untrusted: (await env.DB.prepare("SELECT id, target, says, source, day FROM idea WHERE state = 'new' ORDER BY id LIMIT 100").all()).results });
        if (path === '/decide' && req.method === 'POST') return reply(await decide(await body(req), env, day));
      }
      if (path === '/open' && req.method === 'GET') return reply({ open: await open(env, day) }, 200, { 'Cache-Control': 'public, max-age=60' });
      if ((path === '/vote' || path === '/idea') && req.method === 'POST') { if (from !== site) throw new Stop(403, 'Please use atdao.org.'); const b = await body(req); return reply(await (path === '/vote' ? vote : suggest)(b, req, env, day)); }
      throw new Stop(404, 'Not found');
    } catch (e) { if (!(e instanceof Stop)) console.error(e.name); return reply({ error: e instanceof Stop ? e.message : 'Something went wrong. Please try again later.' }, e.status || 500); }
  },
  async scheduled(_, env) { await roll(env, dayOf(env.CLOCK?.() ?? Date.now())); }
};
