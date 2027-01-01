#!/usr/bin/env node
/* Runs the vote service against a real SQLite database: counting, limits, private details, and what is deleted the next day. */
import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync } from 'node:fs';
import worker from '../votes/worker.js'; import { LIMITS, TARGETS } from '../votes/limits.js';
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../votes/schema.sql', import.meta.url), 'utf8'));
const num = sql => /\?\d/.test(sql), st = (sql, a = []) => ({ bind: (...b) => st(sql, b), go() { const s = db.prepare(sql), v = num(sql) ? [Object.fromEntries(a.map((x, i) => [i + 1, x]))] : a; return /^\s*SELECT/i.test(sql) ? { results: s.all(...v).map(r => ({ ...r })) } : { meta: { changes: Number(s.run(...v).changes) } }; }, async all() { return this.go(); }, async run() { return this.go(); }, async first() { return this.go().results[0] ?? null; } });
let clock = Date.parse('2027-02-01T10:00:00Z'), sure = true; const ADMIN = 'a'.repeat(40);
const env = { ADMIN, TURNSTILE: 's', SITE: 'https://atdao.org', HOST: 'atdao.org', CLOCK: () => clock, VERIFY: async () => Response.json({ success: sure, hostname: 'atdao.org' }), DB: { prepare: st, async batch(l) { db.exec('BEGIN'); try { const r = l.map(s => s.go()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } } } };
const ask = async (path, b, { ip = '203.0.113.5', ua = 'one', origin = 'https://atdao.org', auth } = {}) => { const r = await worker.fetch(new Request('https://v.test' + path, { method: b ? 'POST' : 'GET', body: b && (typeof b === 'string' ? b : JSON.stringify(b)), headers: { 'CF-Connecting-IP': ip, 'User-Agent': ua, ...(origin && { Origin: origin }), ...(auth && { Authorization: 'Bearer ' + auth }) } }), env); return { s: r.status, h: r.headers, ...(await r.json()) }; };
const count = t => db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, says = 'Giving that leaves both people freer.';
assert.equal(TARGETS.size, 56);

// Ideas: checked, never shown by themselves, and never with private details.
assert.equal((await ask('/idea', { target: 'giving-back/c', says, source: '', token: 't' })).s, 200);
await ask('/idea', { target: 'giving-back/c', says: says.toUpperCase(), token: 't' }); assert.equal(count('idea'), 1, 'repeats are dropped');
assert.deepEqual((await ask('/open')).open, [], 'nothing shows before the owner opens it');
for (const [b, why] of [[{ target: 'nope' }, 'target'], [{ says: 'x'.repeat(281) }, 'long'], [{ says: 'Write to me at jo@example.com' }, 'email'], [{ says: 'Call 250 555 0199 22' }, 'phone'], [{ source: 'javascript:alert(1)' }, 'link'], [{ source: 'http://a.test' }, 'http']]) assert.equal((await ask('/idea', { target: 'vitality', says: 'An idea', token: 't', ...b })).s, 400, why);
assert.equal((await ask('/idea', 'x'.repeat(5000))).s, 413); assert.equal((await ask('/idea', '[]')).s, 400); assert.equal((await ask('/idea', { target: 'vitality', says: 'An idea', token: 't' }, { origin: 'https://evil.test' })).s, 403);
sure = false; assert.equal((await ask('/idea', { target: 'vitality', says: 'An idea', token: 't' })).s, 403, 'not a person'); sure = true;
for (let i = 0; i < 9; i++) await ask('/idea', { target: 'vitality', says: 'Idea ' + i, token: 't' }, { ip: '198.51.100.9' }); assert.equal(count('idea'), 1 + LIMITS.ideasPerNet, 'five a day from one network');

// Owner only.
for (const auth of [undefined, 'wrong', '']) { assert.equal((await ask('/queue', null, { auth })).s, 404); assert.equal((await ask('/decide', { id: 1, do: 'refuse' }, { auth })).s, 404); }
const q = await ask('/queue', null, { auth: ADMIN }); assert.equal(q.untrusted.length, 6);
const good = { id: 1, do: 'open', now: 'Sharing what grows.', now_truth: .5, now_because: 'A view.', truth: .5, because: 'A view.', sources: [] }, dec = b => ask('/decide', { ...good, ...b }, { auth: ADMIN });
assert.equal((await dec({ truth: .25 })).s, 400, 'an untrue idea is never voted on'); assert.equal((await dec({ now_truth: .25 })).s, 400, 'a mistake is corrected, not voted on'); assert.equal((await dec({ truth: .75 })).s, 400, 'needs a source'); assert.equal((await dec({ truth: .6 })).s, 400);
assert.equal((await dec({})).s, 200); assert.equal((await ask('/open')).open[0].verdict, 'wait');
assert.equal((await ask('/decide', { id: 2, do: 'refuse' }, { auth: ADMIN })).changed, 1); assert.equal(db.prepare('SELECT COUNT(*) n FROM idea WHERE id = 2').get().n, 0, 'a refused idea is deleted');

// Votes: one a device, three a network, can be changed the same day.
const vote = (choice, o) => ask('/vote', { idea: 1, choice, token: 't' }, o), res = async () => { const [o] = (await ask('/open')).open; return [o.people, Math.round(o.yes * o.people)]; };
await vote('idea'); await vote('idea'); assert.deepEqual(await res(), [1, 1]); await vote('now'); assert.deepEqual(await res(), [1, 0]); await vote('none'); assert.deepEqual(await res(), [0, 0]); await vote('idea');
for (const ua of ['two', 'three']) assert.equal((await vote('idea', { ua })).s, 200); assert.equal((await vote('idea', { ua: 'four' })).s, 409); assert.equal((await vote('now', { ua: 'two' })).s, 200, 'still free to change'); await vote('idea', { ua: 'two' });
const six = k => ({ ip: `2001:db8:1:2:${k}::1`, ua: 'v6' + k }); for (let k = 1; k < 6; k++) await vote('now', six(k)); assert.deepEqual(await res(), [6, 3], 'one IPv6 home is one network');
assert.equal((await ask('/vote', { idea: 99, choice: 'idea', token: 't' })).s, 409); assert.equal((await ask('/vote', { idea: '1 OR 1', choice: 'idea', token: 't' })).s, 400);
assert(!JSON.stringify(['salt', 'idea', 'today', 'sent', 'tally'].map(t => db.prepare(`SELECT * FROM ${t}`).all())).match(/203\.0\.113|2001:db8/), 'no address is stored');

// The next day: only two numbers are left, added once, even if the clean-up runs twice or a visitor comes first.
const code = db.prepare('SELECT who FROM today').get().who; clock += 864e5; await vote('now'); assert.deepEqual({ ...db.prepare('SELECT * FROM tally').get() }, { idea: 1, day: '2027-02-01', yes: 3, no: 3 });
await worker.scheduled({}, env); await worker.scheduled({}, env); assert.equal(count('tally'), 1); assert.equal(count('today'), 1); assert.equal(count('salt'), 1); assert(!db.prepare('SELECT who FROM today').all().some(r => r.who === code)); assert.deepEqual(await res(), [7, 3]);

// 40 days of honest votes, then a flood that the rules cut down.
for (let d = 0; d < 40; d++) { clock += 864e5; for (let i = 0; i < 10; i++) await vote(i < 3 ? 'idea' : 'now', { ip: `192.0.2.${i}`, ua: 'h' + i }); } assert.equal((await ask('/open')).open[0].verdict, 'stay');
db.prepare("UPDATE tally SET yes = yes + 5000 WHERE day = '2027-02-10'").run(); assert.equal((await ask('/open')).open[0].verdict, 'stay', 'one loud day');
clock += LIMITS.keepDays * 864e5; await worker.scheduled({}, env); assert.equal(db.prepare("SELECT COUNT(*) n FROM idea WHERE state = 'new'").get().n, 0, 'unread ideas don’t stay forever');
assert.equal((await ask('/decide', { id: 1, do: 'close' }, { auth: ADMIN })).changed, 1); assert.equal((await vote('idea')).s, 409); assert.equal((await ask('/open')).h.get('access-control-allow-origin'), 'https://atdao.org'); assert.equal((await ask('/none')).s, 404);
console.log('ok: votes, ideas, limits, privacy and clean-up');
