/* Keeps the sign-ups from our own forms. Runs on Cloudflare Workers with a D1 database (schema.js).
   It sends one kind of email: a note to ourselves that someone joined, for the lists with a `tell` address.
   POST /join   { list, email, agree: true, ...answers }   from that list's own site only
   GET  /leave?c=code   a page with one button. POST /leave?c=code   deletes that person from that list. */
import { LISTS, LIMITS } from './lists.js';

const DAY = 864e5, dayOf = t => new Date(t).toISOString().slice(0, 10), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
class Stop extends Error { constructor(status, say, field) { super(say); this.status = status; this.field = field; } }

/* A network address becomes a code with a random key that is thrown away the next day. It only counts sign-ups. */
const block = ip => { if (!ip.includes(':')) return ip; const [a, b = ''] = ip.split('::'), x = a.split(':').filter(Boolean), y = b.split(':').filter(Boolean); return [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y].slice(0, 4).map(h => h.replace(/^0+(?=.)/, '')).join(':'); };
async function network(req, env, day) {
  const ip = req.headers.get('CF-Connecting-IP'); if (!ip) throw new Stop(400, 'Something went wrong. Please try again.');
  const read = () => env.DB.prepare('SELECT salt FROM salt WHERE day = ?').bind(day).first(); let row = await read();
  if (!row) { await forget(env, day); await env.DB.prepare('INSERT OR IGNORE INTO salt (day, salt) VALUES (?, ?)').bind(day, random(32)).run(); row = await read(); }
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(row.salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(block(ip)))).slice(0, 32);
}
const forget = (env, day) => env.DB.batch(['salt', 'sent'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE day < ?`).bind(day)));

const tidy = v => typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim() : '';
const EMAIL = /^[^\s@<>"(),:;\\[\]]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
function read(b, list) {
  const email = tidy(b.email); if (email.length > 254 || !EMAIL.test(email)) throw new Stop(400, 'Please check your email address.', 'email');
  const answers = {};
  for (const [k, f] of Object.entries(list.fields)) {
    if (f.of) {
      const v = [...new Set([b[k]].flat().filter(x => x !== undefined && x !== ''))];
      if (v.some(x => !f.of.includes(x)) || (!f.many && v.length > 1)) throw new Stop(400, 'Please choose from the list.', k);
      if (f.need && !v.length) throw new Stop(400, f.many ? 'Please choose at least one.' : 'Please choose one.', k);
      if (v.length) answers[k] = f.many ? v : v[0];
    } else {
      const v = tidy(b[k]); if (f.need && !v) throw new Stop(400, 'Please fill this in.', k);
      if ([...v].length > f.max) throw new Stop(400, `Please keep this under ${f.max} characters.`, k); if (v) answers[k] = v;
    }
  }
  if (b.agree !== true) throw new Stop(400, 'Please tick the box so we may email you.', 'agree');
  return { email, answers };
}
/* Tells us that someone joined, without who: names, addresses and written answers stay in the database, so leaving still deletes everything.
   It runs after the reply, and the sign-up is safe whatever happens here. Without the RESEND_KEY secret it does nothing. */
async function tell(list, answers, env) {
  if (!list.tell || !env.RESEND_KEY) return;
  const picked = Object.entries(list.fields).filter(([k, f]) => f.of && answers[k]).map(([k]) => [answers[k]].flat().join(' and '));
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${env.RESEND_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `Sign-ups <${list.tell}>`, to: [list.tell], subject: `New on ${list.title}${picked.length ? ': ' + picked[0] : ''}`, text: `Someone joined ${list.title}.\n\n${picked.map(x => '- ' + x).join('\n')}\n\nTheir name, email address and words are in the atdao-forms database on Cloudflare.` }) });
    if (!r.ok) console.error('notice refused', r.status);
  } catch (e) { console.error('notice failed', e.name); }
}
async function join(req, env, day, now, later) {
  const t = await req.text(); if (t.length > LIMITS.body) throw new Stop(413, 'That is too long.');
  let b; try { b = JSON.parse(t); } catch {} if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Stop(400, 'Something went wrong. Please try again.');
  const list = typeof b.list === 'string' && Object.hasOwn(LISTS, b.list) ? LISTS[b.list] : null;
  if (!list || req.headers.get('Origin') !== list.site) throw new Stop(403, 'Please use the form on our site.');
  if (b.website) return { ok: true };                                            // a field people can't see: only a robot fills it in
  const { email, answers } = read(b, list), net = await network(req, env, day);
  const all = await env.DB.prepare('SELECT COALESCE(SUM(n), 0) n FROM sent WHERE day = ?').bind(day).first(); if (all.n >= LIMITS.perDay) throw new Stop(429, 'Many people are joining today. Please try again tomorrow.');
  const n = await env.DB.prepare('INSERT INTO sent (day, net, n) VALUES (?1, ?2, 1) ON CONFLICT (day, net) DO UPDATE SET n = n + 1 WHERE n < ?3').bind(day, net, LIMITS.perNet).run();
  if (!n.meta.changes) throw new Stop(429, 'That is enough sign-ups from your network for today. Please try again tomorrow.');
  // Someone already on the list keeps their place. The reply is the same, so nobody can use this to find out who is on it.
  const kept = await env.DB.prepare('INSERT INTO person (list, email, answers, agreed, at, code) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (list, email) DO NOTHING').bind(b.list, email, JSON.stringify(answers), list.says, now, random(24)).run();
  if (kept.meta.changes) later(tell(list, answers, env));
  return { ok: true };
}

const page = (title, body, status = 200) => new Response(`<!DOCTYPE html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#0c0812;color:#f6f1ea;font:17px/1.6 system-ui,sans-serif}main{max-width:30rem;text-align:center}h1{font:400 2rem/1.15 Georgia,serif;margin:0 0 14px;text-wrap:balance}p{margin:0;color:#cfc6cf}button{margin-top:28px;min-height:50px;padding:12px 26px;border:0;border-radius:99px;background:#f6f1ea;color:#0c0812;font:600 1rem/1 system-ui,sans-serif;cursor:pointer}button:focus-visible{outline:2px solid #f6f1ea;outline-offset:4px}</style></head><body><main>${body}</main></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
async function leave(req, url, env) {
  const c = url.searchParams.get('c') || '', p = /^[0-9a-f]{48}$/.test(c) ? await env.DB.prepare('SELECT id, list FROM person WHERE code = ?').bind(c).first() : null;
  if (!p) return page('You are not on this list', '<h1>You are not on this list</h1><p>This link has been used, or it was cut short. Either way, we hold nothing under it.</p>');
  const title = LISTS[p.list]?.title || 'this list';
  if (req.method === 'POST') { await env.DB.prepare('DELETE FROM person WHERE id = ?').bind(p.id).run(); return page('You have left', `<h1>You have left ${title}</h1><p>Your email address and answers are deleted. Go well.</p>`); }
  return page('Leave the list', `<h1>Leave ${title}?</h1><p>We will delete your email address and your answers.</p><form method="post"><button>Leave and delete</button></form>`);   // asks first, because mail scanners open links
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), from = req.headers.get('Origin'), now = new Date(env.CLOCK?.() ?? Date.now()).toISOString(), day = now.slice(0, 10), ours = Object.values(LISTS).some(l => l.site === from);
    const reply = (x, status = 200, extra = {}) => new Response(x === null ? null : JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', 'Cache-Control': 'no-store', ...(ours ? { 'Access-Control-Allow-Origin': from } : {}), ...extra } });
    try {
      if (url.pathname === '/leave' && (req.method === 'GET' || req.method === 'POST')) return await leave(req, url, env);
      if (url.pathname === '/join' && req.method === 'OPTIONS') return reply(null, 204, { 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' });
      if (url.pathname === '/join' && req.method === 'POST') return reply(await join(req, env, day, now, p => ctx.waitUntil(p)));
      throw new Stop(404, 'Not found');
    } catch (e) { if (!(e instanceof Stop)) console.error(e.name); return reply({ error: e instanceof Stop ? e.message : 'Something went wrong. Please try again later.', field: e.field }, e.status || 500); }
  },
  async scheduled(_, env) { await forget(env, dayOf(env.CLOCK?.() ?? Date.now())); }
};
