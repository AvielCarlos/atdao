#!/usr/bin/env node
/* Says what helped, what didn't and the one next step: node scripts/learn.mjs totals.json [--json]
   count/README.md says how to get the totals. Keep them out of this repository, and don't run this in GitHub Actions, where the log is public. */
import { readFileSync } from 'node:fs'; import { learn } from '../count/learn.js';
const [file, flag] = process.argv.slice(2); if (!file) { console.error('Needs the file of totals. See count/README.md.'); process.exit(1); }
let rows = JSON.parse(readFileSync(file, 'utf8')); while (rows[0]?.results) rows = rows[0].results;
if (rows.some(r => !r.day)) { console.error('The totals need their days. Use the second query in count/README.md.'); process.exit(1); }
const r = learn(rows, JSON.parse(readFileSync(new URL('../count/changes.json', import.meta.url), 'utf8')), process.env.TODAY || new Date().toISOString().slice(0, 10));
console.log(flag === '--json' ? JSON.stringify(r, null, 1) : [r.say, ...r.checks.map(c => `\n${c.what}: ${c.verdict}. ${c.why}`)].join('\n'));
