#!/usr/bin/env node
/* Runs the sign-up service against a real SQLite database: what it accepts, what it refuses, what it keeps and how people leave. */
import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite'; 
import worker from '../forms/worker.js'; import { LISTS, LIMITS } from '../forms/lists.js'; import { SCHEMA } from '../forms/schema.js';
const db = new DatabaseSync(':memory:'); SCHEMA.forEach(s => db.exec(s));
const st = (sql, a = []) => ({ bind: (...b) => st(sql, b), go() { const s = db.prepare(sql), v = /\?\d/.test(sql) ? [Object.fromEntries(a.map((x, i) => [i + 1, x]))] : a; return /^\s*SELECT/i.test(sql) ? { results: s.all(...v).map(r => ({ ...r })) } : { meta: { changes: Number(s.run(...v).changes) } }; }, async run() { return this.go(); }, async first() { return this.go().results[0] ?? null; } });
let clock = Date.parse('2027-02-01T10:00:00Z'); const waits = [], mail = []; let post = async () => new Response('{}'); globalThis.fetch = async (u, i) => { mail.push({ u, auth: i.headers.Authorization, ...JSON.parse(i.body) }); return post(); };
const env = { CLOCK: () => clock, DB: { prepare: st, async batch(l) { return l.map(s => s.go()); } } };
const call = (path, init = {}, ip = '203.0.113.5') => worker.fetch(new Request('https://f.test' + path, { ...init, headers: { 'CF-Connecting-IP': ip, ...init.headers } }), env, { waitUntil: p => waits.push(p) });
const join = async (b, { origin, ip } = {}) => { const r = await call('/join', { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b), headers: { Origin: origin ?? LISTS[b.list]?.site ?? 'https://evil.test' } }, ip); return { s: r.status, h: r.headers, ...(await r.json()) }; };
const people = () => db.prepare('SELECT * FROM person ORDER BY id').all(), n = () => people().length;
const guest = { list: 'vitality', email: 'Jo@Example.com', agree: true, name: ' Jo  ', places: ['Vitality Hostel, Oaxaca'], stay: 'A few weeks', alive: '', found: 'A friend' };

// Joining, and what is kept.
let r = await join(guest); assert.equal(r.s, 200); assert.equal(r.h.get('Access-Control-Allow-Origin'), 'https://vitality.atdao.org');
const [p] = people(); assert.deepEqual(JSON.parse(p.answers), { name: 'Jo', places: ['Vitality Hostel, Oaxaca'], stay: 'A few weeks', found: 'A friend' }); assert.equal(p.agreed, LISTS.vitality.says); assert.match(p.code, /^[0-9a-f]{48}$/);
assert.deepEqual(await join({ ...guest, email: 'jo@example.com', name: 'Someone else' }).then(x => [x.s, x.ok]), [200, true], 'the reply never says who is already on a list'); assert.equal(n(), 1); assert.match(people()[0].answers, /"Jo"/, 'nobody can overwrite it');
for (const b of [{ list: 'newsletter', email: 'jo@example.com', agree: true }, { list: 'stewardship', email: 'jo@example.com', agree: true, name: 'J', more: 'Hello' }, { list: 'relics', email: 'jo@example.com', agree: true, pieces: [] }]) assert.equal((await join(b)).s, 200, b.list); assert.equal(n(), 4);

// Refused, with the field to fix.
for (const [b, field] of [[{ email: 'nope' }, 'email'], [{ email: 'a@b.co\nBcc: x@y.co' }, 'email'], [{ email: 'a,b@c.co' }, 'email'], [{ name: ' ' }, 'name'], [{ places: [] }, 'places'], [{ places: ['<b>x</b>'] }, 'places'], [{ stay: ['A few nights', 'Live there'] }, 'stay'], [{ alive: 'x'.repeat(301) }, 'alive'], [{ agree: false }, 'agree'], [{ agree: 'yes' }, 'agree'], [{ found: { a: 1 } }, 'found']]) { r = await join({ ...guest, ...b }); assert.equal(r.s, 400, JSON.stringify(b)); assert.equal(r.field, field); }
assert.equal((await join({ ...guest, list: 'relics' }, { origin: 'https://vitality.atdao.org' })).s, 403, 'each list from its own site only'); assert.equal((await join({ ...guest, list: 'constructor' })).s, 403); r = await join(guest, { origin: 'https://evil.test' }); assert.equal(r.s, 403); assert.equal(r.h.get('Access-Control-Allow-Origin'), null);
assert.equal((await join('x'.repeat(9000), { origin: 'https://vitality.atdao.org' })).s, 413); for (const t of ['[]', 'null', '{']) assert.equal((await join(t, { origin: 'https://vitality.atdao.org' })).s, 400);
r = await join({ ...guest, email: 'robot@example.com', website: 'http://spam' }); assert.equal(r.s, 200); assert.equal(n(), 4, 'a robot is thanked and not kept');

// Limits for one day, and no network address anywhere.
const many = async (k, ip) => { let ok = 0; for (let i = 0; i < k; i++) ok += (await join({ list: 'newsletter', email: `p${i}@${ip.replace(/\W/g, '')}.example.com`, agree: true }, { ip })).s === 200; return ok; };
assert.equal(await many(LIMITS.perNet + 3, '198.51.100.9'), LIMITS.perNet); assert.equal(await many(3, '2001:db8:1:2:a::1') + await many(LIMITS.perNet, '2001:db8:1:2:b::1'), LIMITS.perNet, 'one IPv6 home is one network');
assert(!JSON.stringify(['person', 'salt', 'sent'].map(t => db.prepare(`SELECT * FROM ${t}`).all())).match(/198\.51|203\.0|2001:db8/));
for (let i = 0; i < 40; i++) await many(LIMITS.perNet, `192.0.2.${i}`); assert.equal(db.prepare('SELECT SUM(n) n FROM sent').get().n, LIMITS.perDay); assert.equal((await join({ ...guest, email: 'late@example.com' }, { ip: '192.0.2.200' })).s, 429);
clock += 864e5; await worker.scheduled({}, env); assert.equal(db.prepare('SELECT COUNT(*) n FROM sent').get().n + db.prepare('SELECT COUNT(*) n FROM salt').get().n, 0, 'yesterday’s codes are gone'); assert.equal((await join({ ...guest, email: 'late@example.com' })).s, 200);

// Leaving: opening the link changes nothing, pressing the button deletes.
const before = n(), way = '/leave?c=' + p.code; let t = await (await call(way)).text(); assert.match(t, /Leave the Vitality guest list\?/); assert.equal(n(), before);
t = await (await call(way, { method: 'POST' })).text(); assert.match(t, /You have left/); assert.equal(n(), before - 1); assert(!people().some(x => x.code === p.code));
for (const c of ['', p.code, "' OR 1=1", 'f'.repeat(48)]) assert.match(await (await call('/leave?c=' + encodeURIComponent(c), { method: 'POST' })).text(), /not on this list/); assert.equal(n(), before - 1);
assert.equal((await call('/join')).status, 404); assert.equal((await call('/')).status, 404); assert.equal((await call('/join', { method: 'OPTIONS', headers: { Origin: 'https://relics.atdao.org' } })).headers.get('Access-Control-Allow-Origin'), 'https://relics.atdao.org');

// Notices to ourselves: only with the secret, only for someone new, only where a list asks, never who it was, and never in the way of a sign-up.
await Promise.all(waits); assert.equal(mail.length, 0, 'no secret, no email'); env.RESEND_KEY = 'k'; clock += 864e5;
const fresh = { ...guest, email: 'ana@example.com', name: 'Ana', alive: 'Singing at dawn', places: ['Vitality Village, Chiang Mai', 'Vitality Hostel, Oaxaca'] };
await join(fresh); await join(fresh); await join({ ...fresh, email: 'bad' }); await join({ ...fresh, email: 'bot@example.com', website: 'x' }); await join({ list: 'newsletter', email: 'ana@example.com', agree: true }); await Promise.all(waits);
assert.equal(mail.length, 1); const [m] = mail; assert.equal(m.u, 'https://api.resend.com/emails'); assert.equal(m.auth, 'Bearer k'); assert.deepEqual(m.to, ['vitality@atdao.org']); assert.equal(m.subject, 'New on the Vitality guest list: Vitality Village, Chiang Mai and Vitality Hostel, Oaxaca'); assert.match(m.text, /A few weeks/); assert.doesNotMatch(JSON.stringify(m), /Ana|ana@|Singing/);
const errors = console.error; console.error = () => {}; for (const [i, f] of [async () => { throw new TypeError('offline'); }, async () => new Response('', { status: 403 })].entries()) { post = f; assert.equal((await join({ ...fresh, email: `c${i}@example.com` })).s, 200); } await Promise.all(waits); console.error = errors; assert.equal(mail.length, 3); assert(people().some(x => x.email === 'c1@example.com'));
console.log('ok: sign-up service');
