#!/usr/bin/env node
/* What the counter's answers may and may not teach us: few, many, noisy and harmful. */
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { learn, check, allowed, range, ENOUGH, NEVER } from '../count/learn.js'; import { known } from '../count/worker.js';
const plan = (o = {}) => ({ since: '2027-01-02', places: { vitality: { name: 'Vitality' } }, ideas: [], changes: [], ...o });
const at = (day, place, yes, no) => { const [s, p] = place.split(' '), name = a => `${s} helped${p ? ' ' + p : ''} ${a}`; return [{ day, what: name('yes'), n: yes }, { day, what: name('no'), n: no }].filter(r => r.n); };
const idea = { id: 'i', place: 'atdao home', what: 'Say it plainly.', need: 'I am lost.', true: true, harmless: true, touches: ['words'] };
const T = '2027-03-20';

let r = learn([], plan(), T); assert.equal(r.next.do, 'nothing'); assert.match(r.say, /Nobody has answered/);
r = learn([...at('2027-01-01', 'atdao home', 50, 0), ...at('2027-01-03', 'atdao home', 0, 1)], plan({ ideas: [idea] }), '2027-01-05');
assert.equal(r.answers, 1, 'our own test day is left out'); assert.equal(r.next.do, 'nothing', 'one "no" changes nothing'); assert.match(r.say, /^1 person answered/);
r = learn(at('2027-03-10', 'atdao home', 1, ENOUGH - 2), plan({ ideas: [idea] }), T); assert.equal(r.next.do, 'nothing', 'one short of enough'); assert(r.few.some(f => f.id === 'atdao home'));
r = learn(at('2027-03-10', 'atdao home', 1, ENOUGH - 1), plan({ ideas: [idea] }), T); assert.equal(r.next.do, 'try'); assert.equal(r.next.id, 'i'); assert.equal(r.missed[0].id, 'atdao home');
r = learn(at('2027-03-10', 'vitality', 28, 2), plan(), T); assert.equal(r.helped[0].name, 'Vitality'); assert.match(r.next.say, /Leave everything/);
r = learn([...at('2027-03-10', 'vitality', 15, 15), ...at('2027-03-10', 'atdao home', 5, 35)], plan({ ideas: [{ ...idea, id: 'v', place: 'vitality' }, idea] }), T); assert.equal(r.next.place, 'atdao home', 'the greatest need first, and only one'); assert.equal(r.mixed[0].id, 'vitality');
r = learn(at('2027-01-10', 'vitality', 0, 90), plan(), T); assert.equal(r.answers, 0, 'older than 28 days');

// What was missing chooses the idea, once enough people say the same.
const why = (k, n) => ({ day: '2027-03-10', what: 'atdao missing home ' + k, n }), low = at('2027-03-10', 'atdao home', 5, 35), fix = { ...idea, id: 'f', meets: 'broken' };
assert.equal(learn([...low, why('broken', 9), why('lost', 2)], plan({ ideas: [idea, fix] }), T).next.id, 'f'); assert.equal(learn([...low, why('broken', 2)], plan({ ideas: [idea, fix] }), T).next.id, 'i', 'two taps are not a reason');
r = learn([...low, why('much', 9)], plan({ ideas: [idea, fix] }), T); assert.equal(r.next.do, 'think', 'an idea that misses the reason is not tried'); assert.match(r.next.say, /too much/);

// The front door speaks once enough have met it.
const door = (met, solved, skip) => [['met', met], ['solved', solved], ['skip', skip]].map(([k, n]) => ({ day: '2027-03-10', what: 'atdao door ' + k, n }));
r = learn(door(40, 12, 8), plan(), T); assert.equal(r.door.left, 20); assert.match(r.say, /Of 40 people .* 12 solved it, 8 walked past it and 20 left/); assert(!/front door/.test(learn(door(12, 2, 1), plan(), T).say)); assert.equal(learn(door(3, 3, 1), plan(), T).door.left, 0);

// What only people decide is never suggested, and neither is an idea nobody has checked.
for (const t of NEVER) assert(!allowed({ ...idea, touches: ['words', t] }), t);
for (const k of ['need', 'true', 'harmless', 'touches']) assert(!allowed({ ...idea, [k]: undefined }), k);
r = learn(at('2027-03-10', 'atdao home', 1, 60), plan({ ideas: [{ ...idea, touches: ['price'] }] }), T); assert.equal(r.next.do, 'think');

// A change is judged by whether people were helped, after enough answers and enough days.
const c = { id: 'i', place: 'atdao home', what: 'Plainer words', live: '2027-02-10' }, p = plan({ changes: [c], ideas: [idea] });
const judge = (before, after, today = T, q = p) => check([...at('2027-02-01', 'atdao home', ...before), ...after.flatMap(([d, y, n]) => at(d, 'atdao home', y, n))], q.changes[0], q, today).verdict;
assert.equal(judge([20, 20], [['2027-02-20', 36, 4]]), 'keep'); assert.equal(judge([36, 4], [['2027-02-20', 20, 20]]), 'put it back'); assert.equal(judge([24, 16], [['2027-02-20', 26, 14]]), 'no clear change');
assert.equal(judge([20, 20], [['2027-02-20', 36, 4]], '2027-02-25'), 'wait', 'good news waits its 28 days'); assert.equal(judge([38, 2], [['2027-02-20', 10, 30]], '2027-02-25'), 'put it back', 'harm does not wait');
assert.equal(judge([20, 20], [['2027-02-20', 5, 0]]), 'wait'); assert.equal(judge([5, 0], [['2027-02-20', 36, 4]]), 'unclear', 'nothing to compare with'); assert.equal(judge([20, 20], [], '2027-02-10'), 'not yet');
assert.equal(judge([20, 20], [['2027-02-10', 400, 0]]), 'wait', 'the day it went live counts for neither');
const two = plan({ changes: [c, { ...c, id: 'j', live: '2027-02-15' }] }); assert.equal(judge([20, 20], [['2027-02-20', 40, 0]], T, two), 'unclear', 'the next change does not lend its credit');
assert.equal(judge([20, 20], [['2027-02-20', 40, 0]], T, plan({ changes: [c, { ...c, id: 'j' }] })), 'unclear', 'two at once');

// One step at a time: undo harm, then let a trial finish, then begin something new.
const other = at('2027-03-10', 'vitality', 2, 40), v = { ...idea, id: 'v', place: 'vitality' };
r = learn([...at('2027-02-01', 'atdao home', 38, 2), ...at('2027-03-01', 'atdao home', 10, 30), ...other], { ...p, ideas: [v] }, T); assert.equal(r.next.do, 'put back');
r = learn([...at('2027-02-01', 'atdao home', 38, 2), ...at('2027-03-01', 'atdao home', 10, 30), ...other], { ...p, ideas: [v], changes: [{ ...c, closed: true }] }, T); assert.equal(r.next.id, 'v', 'a settled change stops asking');
r = learn([...at('2027-02-01', 'atdao home', 20, 20), ...at('2027-03-01', 'atdao home', 5, 1), ...other], { ...p, ideas: [v] }, T); assert.equal(r.next.do, 'wait'); assert.match(r.say, /Change nothing else/);

// Noise: 400 pretend pages where nothing really changed. Few may be called better or worse.
let seed = 7; const coin = q => (seed = seed * 48271 % 2147483647) / 2147483647 < q, draw = (n, q) => { let y = 0; for (let i = 0; i < n; i++) y += coin(q); return [y, n - y]; };
let wrong = 0, caught = 0; for (let i = 0; i < 400; i++) { wrong += /keep|put/.test(judge(draw(40, .6), [['2027-02-20', ...draw(40, .6)]])); caught += judge(draw(150, .5), [['2027-02-20', ...draw(150, .7)]]) === 'keep'; }
assert(wrong < 60, `luck was called a result ${wrong} times in 400`); assert(caught > 340, `a real gain was seen only ${caught} times in 400`);
assert(range(0, 0)[1] === 1 && range(1, 1)[0] < .3, 'one answer proves little');

// The real list: each idea is complete, and each name is one the counter accepts.
const real = JSON.parse(readFileSync(new URL('../count/changes.json', import.meta.url), 'utf8')), ids = [...real.ideas, ...real.changes.filter(x => !real.ideas.some(y => y.id === x.id))].map(x => x.id);
assert.equal(new Set(ids).size, ids.length); for (const i of real.ideas) assert(i.need && i.what && Array.isArray(i.touches), i.id); for (const x of real.changes) assert(x.id && x.place && x.what && /^\d{4}-\d\d-\d\d$/.test(x.live), x.id);
for (const s of Object.keys(real.places)) assert(known(`${s} helped yes`, `https://${s}.atdao.org`), s);
console.log(`ok: few, many, noisy and harmful answers (luck called a result ${wrong} of 400, a 20 point gain seen ${caught} of 400)`);
