#!/usr/bin/env node
/* Plays thousands of pretend votes under every version of the rules in organism/center.js, and checks the newest against the guards below.
   A new version is judged here by whether it gets the answer right, sooner. Never by how many votes it brings in: the number of votes is not a score anywhere in this file.
   node tests/sim_center.mjs          the guards, and a table of every version side by side
   node tests/sim_center.mjs --json   the same numbers, for a report */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../organism/center.js'), Dream = createRequire(import.meta.url)('../organism/dream.js');
const RUNS = +process.env.RUNS || 1500, LAST = 84;
const GUARDS = { luck: .05, cheat: .05 };        // the most often an idea that isn't really ahead may win, by luck or by one patient cheat. Only ever lowered.

const poisson = (r, m) => { let k = 0, p = 1; const L = Math.exp(-m); do { k++; p *= r(); } while (p > L); return k - 1; };
/* One question. perDay real voters a day of whom `share` prefer the idea; extra(day) adds votes that aren't honest. Ends at the first clear answer, as the owner would act on it. */
function play(r, rules, { perDay, share, now = 1, idea = 1, extra = () => 0 }) {
  const days = [];
  for (let d = 1; d <= LAST; d++) {
    const n = poisson(r, perDay); let yes = 0; for (let i = 0; i < n; i++) yes += r() < share; days.push({ yes: yes + extra(d, rules), no: n - yes });
    const v = C.weigh({ now, idea, days, rules }).verdict; if (v === 'suggest' || v === 'stay') return { v, d };
  }
  return { v: 'never', d: LAST };
}
function run(rules, world, seed) {
  const r = Dream.seeded(seed), out = { suggest: 0, stay: 0, never: 0 }, took = [];
  for (let i = 0; i < RUNS; i++) { const x = play(r, rules, world); out[x.v]++; if (x.v === 'suggest') took.push(x.d); }
  took.sort((a, b) => a - b); return { wins: out.suggest / RUNS, never: out.never / RUNS, days: took.length ? took[Math.floor(took.length / 2)] : null };
}
/* Someone at home who comes back every day with three browsers. Under version 1 the service counted them again each day; from version 2 a network counts three times for one question, ever. */
const patient = (d, rules) => rules < 2 ? 3 : d === 1 ? 3 : 0;
const WORLDS = [
  ['An even split, 3 voters a day', { perDay: 3, share: .5 }, 'luck'], ['An even split, 10 a day', { perDay: 10, share: .5 }, 'luck'], ['An even split, 40 a day', { perDay: 40, share: .5 }, 'luck'],
  ['45% prefer it, 10 a day', { perDay: 10, share: .45 }, 'luck'],
  ['Less true (well supported against shown), 57% prefer it, 10 a day', { perDay: 10, share: 4 / 7, now: 1, idea: .75 }, 'luck'],   // 57% is exactly what those two ratings ask for, so it isn't ahead
  ['40% prefer it, 3 a day, and one patient cheat', { perDay: 3, share: .4, extra: patient }, 'cheat'], ['45% prefer it, 10 a day, and one patient cheat', { perDay: 10, share: .45, extra: patient }, 'cheat'],
  ['55% prefer it, 10 a day', { perDay: 10, share: .55 }], ['60% prefer it, 3 a day', { perDay: 3, share: .6 }], ['60% prefer it, 10 a day', { perDay: 10, share: .6 }],
  ['70% prefer it, 1 a day', { perDay: 1, share: .7 }], ['70% prefer it, 3 a day', { perDay: 3, share: .7 }], ['70% prefer it, 10 a day', { perDay: 10, share: .7 }],
  ['85% prefer it, 1 a day', { perDay: 1, share: .85 }], ['85% prefer it, 3 a day', { perDay: 3, share: .85 }]
];
const versions = Object.keys(C.VERSIONS).map(Number), table = WORLDS.map(([name, world, guard], i) => ({ name, guard, by: Object.fromEntries(versions.map(v => [v, run(v, world, 100 + i)])) }));

// The guards, for the newest version.
const latest = C.LATEST, before = versions.at(-2);
for (const t of table) if (t.guard) assert(t.by[latest].wins <= GUARDS[t.guard], `${t.name}: won ${(100 * t.by[latest].wins).toFixed(1)}% of the time under version ${latest}`);
for (const t of table) assert.equal(t.by[latest].never, 0, `${t.name}: some votes never ended under version ${latest}`);
assert.equal(C.weigh({ now: 1, idea: .25, days: Array(40).fill({ yes: 99, no: 1 }), rules: latest }).verdict, 'refused', 'popular and untrue never wins');
if (before) {                                   // and it must be better where it counts: right answers, sooner, when people clearly prefer the idea
  const clear = table.filter(t => !t.guard && /70%|85%/.test(t.name)), sum = v => clear.reduce((s, t) => s + t.by[v].wins, 0);
  assert(sum(latest) > sum(before), `version ${latest} finds fewer clear preferences than version ${before}`);
}
if (process.argv.includes('--json')) console.log(JSON.stringify({ runs: RUNS, guards: GUARDS, table }));
else {
  const cell = x => `${(100 * x.wins).toFixed(0).padStart(3)}%${x.days ? ` day ${String(x.days).padStart(2)}` : '       '}${x.never ? ` (${(100 * x.never).toFixed(0)}% never end)` : ''}`;
  console.log(`How often the idea wins within ${LAST} days, and the usual day it does (${RUNS} pretend votes each)\n` + table.map(t => `${t.guard ? '! ' : '  '}${t.name.padEnd(68)}${versions.map(v => `v${v} ${cell(t.by[v])}`.padEnd(34)).join('')}`).join('\n') + `\n! should not win. ok: version ${latest} keeps the guards`);
}
