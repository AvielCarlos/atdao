#!/usr/bin/env node
/* Checks how a level's centre is challenged and how the order is worked out, including against faked votes. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../organism/center.js'), Dream = createRequire(import.meta.url)('../organism/dream.js');
const days = (n, yes, no) => Array.from({ length: n }, () => ({ yes, no })), says = (now, idea, d) => C.weigh({ now, idea, days: d }).verdict;

// Version 1, which a question that opened under it keeps.
{ const says = (now, idea, d) => C.weigh({ now, idea, days: d, rules: 1 }).verdict;
assert.equal(says(.75, 0, days(40, 95, 5)), 'refused', 'popular and false never wins'); assert.equal(says(.75, .25, days(40, 95, 5)), 'refused');
assert.equal(says(1, 1, days(40, 7, 3)), 'suggest'); assert.equal(says(1, 1, days(40, 3, 7)), 'stay'); assert.equal(says(1, 1, days(40, 5, 5)), 'open'); assert.equal(says(1, 1, days(84, 5, 5)), 'stay', 'an unclear vote ends');
assert.equal(says(.5, 1, days(40, 4, 6)), 'suggest', 'the truer one needs fewer people'); assert.equal(says(.5, 1, days(40, 1, 9)), 'stay', 'but it still needs people');
assert.equal(says(1, 1, days(40, 1, 0)), 'wait', 'too few people'); assert.equal(says(1, 1, days(10, 90, 10)), 'wait', 'too soon'); assert.equal(says(.25, .75, []), 'fix');
assert.equal(C.weigh({ now: 1, idea: 1, days: days(40, 7, 3), rules: 99 }).rules, 1, 'an unknown version is the first'); }

// The newest version: it ends when the answer is clear.
assert.equal(C.LATEST, 2); assert.equal(C.weigh({ now: 1, idea: 1 }).rules, 2); assert.equal(C.RULES, C.VERSIONS[2]);
assert.equal(says(.75, 0, days(40, 95, 5)), 'refused', 'popular and false never wins'); assert.equal(says(.75, .25, days(40, 95, 5)), 'refused'); assert.equal(C.weigh({ now: .75, idea: 0, days: days(40, 95, 5) }).scoreIdea, 0);
assert.equal(says(.25, .75, []), 'fix', 'a mistake needs no vote');
assert.equal(says(1, 1, days(28, 2, 0)), 'suggest', '56 people who all agree are enough'); assert.equal(says(1, 1, days(28, 0, 2)), 'stay'); assert.equal(says(1, 1, days(28, 1, 0)), 'wait', 'fewer than 50 are not'); assert.equal(says(1, 1, days(20, 9, 1)), 'wait', 'too soon');
assert.equal(says(1, 1, days(40, 7, 3)), 'suggest'); assert.equal(says(1, 1, days(40, 3, 7)), 'stay'); assert.equal(says(1, 1, days(40, 5, 5)), 'open'); assert.equal(says(1, 1, days(84, 5, 5)), 'stay', 'an unclear vote ends');
assert.equal(says(1, 1, days(83, 0, 0)), 'wait'); assert.equal(says(1, 1, days(84, 0, 0)), 'stay', 'a vote nobody came to ends too'); assert.equal(says(1, 1, []), 'wait');
assert.equal(says(.5, 1, days(40, 5, 5)), 'suggest', 'the truer one needs fewer people'); assert.equal(says(.5, 1, days(40, 1, 9)), 'stay', 'but it still needs people'); assert.equal(says(1, .5, days(40, 6, 4)), 'open', 'and the less true one needs more');
assert(Math.abs(C.weigh({ now: 1, idea: .75 }).bar - 4 / 7) < 1e-9 && C.weigh({ now: .5, idea: 1 }).bar === 1 / 3, 'votes × truth sets the share to beat');
assert.equal(C.odds(0, 0, .5), 1); assert(C.odds(50, 100, .5) < 1 && C.odds(70, 100, .5) > 20 && C.odds(30, 100, .5) < .5);
assert.equal(C.truth([{ truth: 1, sources: ['x'] }, { truth: .25 }]), .25, 'the weakest statement counts'); assert.equal(C.truth([{ truth: 1, sources: [] }]), .5, 'no source, not shown'); assert.equal(C.truth([]), .5);

// A crowd sent for one day: 5,000 fake votes against 400 honest ones, 30% in favour.
const honest = days(40, 3, 7); assert.equal(says(1, 1, honest), 'stay'); for (let i = 0; i < 40; i++) { const d = structuredClone(honest); d[i].yes += 5000; const r = C.weigh({ now: 1, idea: 1, days: d }); assert.equal(r.verdict, 'stay', 'one loud day'); assert(r.cut > 4900); }
// An even vote shouldn't often look like a win, even when someone looks every single day. tests/sim_center.mjs goes much further.
let won = 0; { const r = Dream.seeded(4); for (let i = 0; i < 1000; i++) { const d = []; for (let k = 0; k < 84; k++) { let yes = 0; for (let j = 0; j < 10; j++) yes += r() < .5; d.push({ yes, no: 10 - yes }); if (says(1, 1, d) === 'suggest') { won++; break; } } } } assert(won / 1000 < .05, `an even vote won ${won} of 1000`);

const open = { doIt: true, works: true, free: true, anywhere: true, noAccount: true }, L = [{ id: 'a', access: open }, { id: 'b', access: { ...open, doIt: false } }, { id: 'c', access: {} }], ids = r => r.map(x => x.id).join('');
assert.equal(C.access(open), 1); assert.equal(C.access({ doIt: 'maybe' }), 0, 'unknown is no');
assert.equal(ids(C.route(L)), 'abc'); assert.equal(ids(C.route(L, { b: 5, a: 0 })), 'abc', 'a handful of answers changes nothing'); assert.equal(ids(C.route(L, { b: 900, a: 100 })), 'bac'); assert.equal(ids(C.route(L, { c: 9000 })), 'abc', 'wanted but not open yet stays last');
assert.equal(ids(C.route(L, {}, 'b')), 'bac', 'your own need comes first'); assert.equal(ids(C.route(L, {}, 'c')), 'abc', 'unless nothing is open there');
assert.deepEqual(C.step(['a', 'b', 'c'], { a: 1, b: 1.05, c: .2 }), ['a', 'b', 'c'], 'a small lead moves nothing'); assert.deepEqual(C.step(['a', 'b', 'c'], { a: 1, b: 2, c: 9 }), ['a', 'c', 'b'], 'one swap a round'); assert.deepEqual(C.step(['a', 'b'], { a: 0, b: 0 }), ['a', 'b']);
console.log(`ok: challenges, faked votes and order (an even vote, looked at every day, won ${(won / 10).toFixed(1)}% of the time)`);
