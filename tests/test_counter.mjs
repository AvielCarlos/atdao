#!/usr/bin/env node
/* Runs the counter against a real SQLite database: what it accepts, what it refuses and what it keeps. Node 22.5 or newer. */
import assert from 'node:assert/strict'; import { DatabaseSync } from 'node:sqlite'; import { readFileSync } from 'node:fs';
import worker, { known, NAMES, PER_DAY } from '../count/worker.js';
const db = new DatabaseSync(':memory:'); db.exec(readFileSync(new URL('../count/tables.txt', import.meta.url), 'utf8'));
let clock = Date.parse('2027-02-01T23:59:00Z'), broken = false;
const env = { CLOCK: () => clock, DB: { prepare: sql => ({ bind: (...a) => ({ async run() { if (broken) throw new Error('down'); return { meta: { changes: Number(db.prepare(sql).run(Object.fromEntries(a.map((x, i) => [i + 1, x]))).changes) } }; } }) }) } };
const call = async (body, { origin = 'https://atdao.org', method = 'POST', path = '/count' } = {}) => (await worker.fetch(new Request('https://c.test' + path, { method, headers: { Origin: origin, 'CF-Connecting-IP': '203.0.113.5', 'User-Agent': 'Someone' }, ...(method === 'POST' ? { body } : {}) }), env)).status;
const rows = () => db.prepare('SELECT day, what, n FROM seen ORDER BY day, what').all().map(r => ({ ...r }));

for (const t of ['atdao.org/', 'atdao.org/about/', 'atdao.org/top-websites/creative-works/', 'atdao time home 30', 'atdao session 1800', 'atdao nth 27', 'atdao depth top-websites 100', 'atdao acts home 30', 'atdao asked home', 'atdao helped home yes', 'atdao missing home lost', 'atdao freedom home', 'atdao from search', 'atdao door met', 'atdao door solved', 'atdao door skip']) assert(known(t), t);
for (const t of ['', 'atdao', 'atdao.org/a b/', 'atdao.org/About/', 'evil.org/', 'atdao time home 31', 'atdao nth 28', 'atdao helped home maybe', 'atdao missing home my name', 'atdao from google.com', 'atdao door', 'atdao door left', 'atdao time jo@example.com 30', 'atdao.org/\n', 'atdao asked ' + 'x'.repeat(200), "atdao.org/'; DROP TABLE seen;--/"]) assert(!known(t), JSON.stringify(t));

assert.equal(await call('atdao.org/'), 204); assert.equal(await call('atdao.org/'), 204); assert.equal(await call('atdao from ai'), 204);
clock += 120000; assert.equal(await call('atdao.org/'), 204);
assert.deepEqual(rows(), [{ day: '2027-02-01', what: 'atdao from ai', n: 1 }, { day: '2027-02-01', what: 'atdao.org/', n: 2 }, { day: '2027-02-02', what: 'atdao.org/', n: 1 }]);
const before = rows();
assert.equal(await call('hello'), 400); assert.equal(await call('x'.repeat(5000)), 400); assert.equal(await call('atdao.org/', { origin: 'https://evil.test' }), 403); assert.equal(await call('', { method: 'GET' }), 405); assert.equal(await call('atdao.org/', { path: '/' }), 404);
assert.deepEqual(rows(), before); assert(!/203\.0|Someone/.test(JSON.stringify(rows())), 'nothing about the person');

// Another site sends only its own names, and nobody can borrow them.
const links = { origin: 'https://links.atdao.org' };
for (const t of ['links.atdao.org/', 'links helped yes', 'links helped no', ...['talk', 'safety', 'health', 'food', 'rights', 'learn', 'give'].map(x => 'links helped by ' + x)]) { assert.equal(await call(t, links), 204, t); assert.equal(await call(t), 400, t); }
for (const t of ['links helped by money', 'links helped', 'atdao.org/', 'atdao helped home yes', 'links helped yes ']) assert.equal(await call(t, links), 400, t);
const arms = { stewardship: ['', 'index.html', 'signup.html', 'proposals.html'], vitality: ['', 'about/', 'canon/', 'guest-list/', 'hostels/', 'practice/', 'take-part/', 'test/', 'villages/'], relics: [''] };
for (const [name, pages] of Object.entries(arms)) { const from = { origin: `https://${name}.atdao.org` };
  for (const t of [...pages.map(p => `${name}.atdao.org/${p}`), `${name} finished`, `${name} helped yes`, `${name} helped no`]) { assert.equal(await call(t, from), 204, t); assert.equal(await call(t), 400, t); assert.equal(await call(t, links), 400, t); }
  for (const t of [`${name}.atdao.org/doctrine.html`, `${name}.atdao.org/a/b/`, `${name}.atdao.org/made-up/`, ...Object.keys(arms).filter(x => x !== name).flatMap(x => [`${x}.atdao.org/`, `${x} finished`, `${x} helped yes`]), `${name} finished calm`, `${name} helped maybe`, `${name} helped yes\n`, 'atdao.org/', 'links helped yes']) assert.equal(await call(t, from), 400, t); }
const allow = async origin => (await worker.fetch(new Request('https://c.test/count', { method: 'POST', headers: { Origin: origin }, body: 'x' }), env)).headers.get('Access-Control-Allow-Origin');
assert.equal(await allow('https://links.atdao.org'), 'https://links.atdao.org'); assert.equal(await allow('https://evil.test'), 'https://atdao.org');

// A flood: new names stop at one limit, all counting stops at the other, and the next day starts again.
db.exec(`WITH RECURSIVE i(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM i WHERE x < ${NAMES}) INSERT OR IGNORE INTO seen SELECT '2027-02-02', 'f' || x, 1 FROM i`);
await call('atdao asked about'); assert(!rows().some(r => r.what === 'atdao asked about'), 'no new names'); await call('atdao.org/'); assert.equal(rows().find(r => r.day === '2027-02-02' && r.what === 'atdao.org/').n, 2, 'known ones go on');
db.exec(`UPDATE total SET n = ${PER_DAY} WHERE day = '2027-02-02'`); assert.equal(await call('atdao.org/'), 429); clock += 864e5; assert.equal(await call('atdao.org/'), 204);
broken = true; const log = console.error; console.error = () => {}; assert.equal(await call('atdao.org/'), 503); console.error = log;
console.log('ok: the counter');
