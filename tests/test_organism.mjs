#!/usr/bin/env node
/* Checks Connectome's mind and body: what it may do, how it learns, and that real pages survive being copied, moved and put back. */
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Body, element, look } from '../organism/body.mjs';
const need = createRequire(import.meta.url), Mind = need('../organism/mind.js'), Dream = need('../organism/dream.js');
const R = new URL('..', import.meta.url).pathname;
const good = { need: true, true: true, harmless: true };

// --- the mind ---
const sites = [{ id: 'a', allows: 'move' }, { id: 'b', allows: 'move' }, { id: 'c', allows: 'link' }, { id: 'd', allows: 'none' }];
const cell = (id, home, more = {}) => ({ id, home, words: ['calm'], gate: good, ...more });
let w = Mind.world({ sites, cells: [cell('x', 'a'), cell('y', 'b'), cell('pay', 'a', { pinned: 'it takes payments' }), cell('secret', 'a', { private: true }), cell('odd', 'a', { gate: { need: true, true: true } }), cell('shut', 'd')] });
const C = w.cells;
assert.equal(Mind.may(w, 'move', C.x, 'a', 'b'), 'ask');
assert.equal(Mind.may(w, 'copy', C.x, 'a', 'c'), 'never', 'a site that allows links takes no copies');
assert.equal(Mind.may(w, 'link', C.pay, 'a', 'b'), 'ask'); for (const act of ['copy', 'move', 'test']) assert.equal(Mind.may(w, act, C.pay, 'a'), 'never', `${act} on a pinned page`);
for (const act of ['link', 'copy', 'move', 'test']) { assert.equal(Mind.may(w, act, C.secret, 'a'), 'never'); assert.equal(Mind.may(w, act, C.odd, 'a'), 'never', 'the gate'); assert.equal(Mind.may(w, act, C.shut, 'd'), 'never'); }
const all = { ...w, may: { link: 'self', copy: 'self', move: 'self', test: 'self' } }; assert.equal(Mind.may(all, 'move', C.pay, 'a', 'b'), 'never', 'no setting opens a pinned page');

const n = (p, f, c, j) => ({ people: p, freedom: f, peace: c, pleasure: j });
assert(Mind.score(n(1000, 900, 900, 0)) < Mind.score(n(1000, 300, 300, 300)), 'one empty part cannot be bought with the others');
const t = (a, b, need = 200) => ({ a, b, start: 0, need });
assert.equal(Mind.judge(t(n(50, 10, 40, 5), n(50, 40, 45, 40)), 28).verdict, 'wait', 'too few people');
assert.equal(Mind.judge(t(n(400, 100, 300, 40), n(400, 200, 320, 90)), 10).verdict, 'wait', 'too soon');
assert.equal(Mind.judge(t(n(400, 100, 300, 40), n(400, 200, 320, 90)), 28).verdict, 'keep');
assert.equal(Mind.judge(t(n(400, 200, 320, 90), n(400, 100, 300, 40)), 10).verdict, 'drop', 'harm ends a test early');
assert.equal(Mind.judge(t(n(2000, 500, 1600, 400), n(2000, 1400, 1600, 300)), 28).verdict, 'drop', 'more visits done but fewer people coming back is not a win');
assert.equal(Mind.judge(t(n(90, 20, 70, 9), n(90, 22, 70, 9)), 90).verdict, 'unclear');

const q = Mind.propose(w, { act: 'move', cell: 'x', to: 'b', why: 'test' }); assert.equal(C.x.home, 'a', 'asking changes nothing');
Mind.answer(w, q.id, true); assert.equal(C.x.home, 'b'); assert.deepEqual(C.x.forwards, { a: 'b' }, 'the old address forwards');
Mind.undo(w, q.id); assert.equal(C.x.home, 'a'); assert.deepEqual(C.x.forwards, { b: 'a' }, 'the newer address forwards back');
const q2 = Mind.propose(w, { act: 'copy', cell: 'x', to: 'b' }); Mind.answer(w, q2.id, false); assert.deepEqual(C.x.copies, {}, 'no means no');

// A pretend world: a page that truly belongs elsewhere finds its place, a bad idea fades, a good one spreads, and nothing pinned moves.
const gene = () => ({ words: { now: 0, pool: [{ v: 'old', idea: 'as it is' }, { v: 'plain', idea: 'plain answer first' }, { v: 'shout', idea: 'louder title' }] } });
const cells = []; for (const s of ['a', 'b']) for (let i = 0; i < 4; i++) cells.push(cell(s + i, s, { words: [i % 2 ? 'calm' : 'music', 'joy'], genes: gene() }));
const lost = cell('lost', 'a', { words: ['calm', 'music'] }), till = cell('till', 'a', { words: ['calm'], pinned: 'it takes payments' });
const run = seed => {
  const w = Mind.world({ sites: sites.slice(0, 2), cells: structuredClone([...cells, lost, till]), may: { link: 'self', copy: 'self', move: 'self', test: 'self' } }), rnd = Dream.seeded(seed);
  const truth = { lost: { base: [.5, .8, .4], suits: 'b' }, till: { base: [.5, .8, .4], suits: 'b' } }; for (const c of cells) truth[c.id] = { base: [.4, .75, .3], genes: { words: [1, 1.25, .7] } };
  for (let d = 0; d < 400; d++) Dream.live(Mind, w, truth, { a: 60, b: 340 }, rnd); return w;
};
let plain = 0, shout = 0, moved = 0;
for (let s = 1; s <= 6; s++) {
  const w = run(s); moved += w.cells.lost.home === 'b' || !!w.cells.lost.copies.b;
  for (const c of cells) { const g = w.cells[c.id].genes.words.now; plain += g === 1; shout += g === 2; }
  assert.equal(w.cells.till.home, 'a'); assert.deepEqual(w.cells.till.copies, {}); assert(Object.keys(w.links).length > 0);
  for (const c of Object.values(w.cells)) assert(Mind.paths(w, c.id).length <= Mind.RULES.maxLinks);
}
assert(moved >= 5, `the page found its people in ${moved} of 6 worlds`); assert(plain > 24 && shout === 0, `good idea kept ${plain}, bad idea kept ${shout} of 48`);

// How often does a change that does nothing get kept?
let kept = 0; { const rnd = Dream.seeded(9); for (let i = 0; i < 2000; i++) { const a = Mind.none(), b = Mind.none(); for (const c of [a, b]) for (let k = 0; k < 500; k++) { c.people++; c.freedom += rnd() < .4; c.peace += rnd() < .8; c.pleasure += rnd() < .2; } kept += Mind.judge(t(a, b, 500), 28).verdict === 'keep'; } }
assert(kept / 2000 < .07, `a useless change was kept ${kept} of 2000 times`);

// --- the body, on this site's own pages and a small second site ---
const T = mkdtempSync(join(tmpdir(), 'organism-')), A = join(T, 'atdao'), V = join(T, 'second'); mkdirSync(A); mkdirSync(join(V, 'practice'), { recursive: true });
for (const f of ['index.html', 'sitemap.xml', 'about', 'chakras', 'contribute', 'links', 'connectome', 'assets']) cpSync(join(R, f), join(A, f), { recursive: true });
const plainPage = (t, b) => `<!DOCTYPE html><html><head><title>${t}</title></head><body><main><h1>${t}</h1>${b}</main></body></html>`;
writeFileSync(join(V, 'index.html'), plainPage('Second', '')); writeFileSync(join(V, 'practice/index.html'), plainPage('Practice', '<p>Breathe.</p>')); writeFileSync(join(V, 'sitemap.xml'), '<urlset>\n<url><loc>https://second.example/</loc></url>\n</urlset>');
const conf = { journal: join(T, 'journal.json'), sites: { atdao: { dir: A, url: 'https://atdao.org/', pages: ['', 'about/', 'chakras/', 'contribute/', 'links/', 'connectome/'] }, second: { dir: V, url: 'https://second.example/', pages: ['', 'practice/', 'chakras/'] } } };
const files = d => readdirSync(d, { recursive: true }).filter(f => statSync(join(d, f)).isFile()).sort().map(f => f + ':' + readFileSync(join(d, f)).toString('base64').length + ':' + readFileSync(join(d, f), 'base64')).join('\n');
const read = (d, f) => readFileSync(join(d, f), 'utf8'), B = () => new Body(conf);

for (const [h, r] of [['<form>', 'collects'], ['<b>CA$29 a month</b>', 'price'], ['Internal draft. Not for publication', 'publication'], ['<label>I agree that</label>', 'consent'], ['<meta name="robots" content="noindex">', 'search'], ['<a href="tel:555">', 'contact']]) assert(look(h).join().includes(r), r);
mkdirSync(join(V, 'draft')); writeFileSync(join(V, 'draft/index.html'), plainPage('Draft', 'Not for publication'));
assert.throws(() => B().link('atdao', 'chakras/', 'second', 'draft/'), /publication/, 'a private page is not even linked');
assert.throws(() => B().move('atdao', '', 'second', 'x/'), /front page/); assert.throws(() => B().copy('atdao', 'chakras/', 'second', '../out/'), /address/); assert.throws(() => B().copy('atdao', 'chakras/', 'second', 'practice/'), /already lives/);

const start = files(A) + files(V); B().copy('atdao', 'chakras/', 'second', 'chakras/', false); assert.equal(files(A) + files(V), start, 'a rehearsal writes nothing');
const c1 = B().copy('atdao', 'chakras/', 'second', 'chakras/', true); let h = read(V, 'chakras/index.html');
assert(h.includes('<link rel="canonical" href="https://atdao.org/chakras/">') && h.includes('data-connectome-home') && !h.includes('ld+json') && !read(V, 'sitemap.xml').includes('chakras'), 'a copy points home');
for (const m of h.matchAll(/(?:src|href)="(\.\.\/parts\/[^"?#]+)/g)) assert(existsSync(join(V, 'chakras', m[1])), 'missing ' + m[1]);
assert(!/<script[^>]+src="https?:/.test(h), 'no script runs from the other site'); assert(existsSync(join(V, 'parts/atdao/assets/fonts/marcellus.woff2')), 'fonts travel too');
B().undo(c1.n, true); assert.equal(files(A) + files(V), start, 'undoing a copy leaves no trace');

const before = read(A, 'index.html'); B().copy('atdao', 'chakras/', 'second', 'chakras/', true);
const m1 = B().move('atdao', 'chakras/', 'second', 'chakras/', true); h = read(V, 'chakras/index.html'); const f = read(A, 'chakras/index.html');
assert(h.includes('<link rel="canonical" href="https://second.example/chakras/">') && !h.includes('data-connectome-home') && !h.includes('"https://atdao.org/chakras/"'), 'the moved page is at home');
assert(f.includes('content="0; url=https://second.example/chakras/"') && f.includes('rel="canonical" href="https://second.example/chakras/"'), 'the old address forwards');
assert(!read(A, 'sitemap.xml').includes('/chakras/') && read(V, 'sitemap.xml').includes('https://second.example/chakras/')); assert.equal(JSON.parse(read(A, 'redirects.json'))['/chakras/'], 'https://second.example/chakras/');
assert(before.includes('href="chakras/') && !read(A, 'index.html').includes('href="chakras/') && read(A, 'index.html').includes('https://second.example/chakras/'), 'links go straight there');
assert.throws(() => B().move('atdao', 'chakras/', 'second', 'again/'), /already forwards/);
B().undo(m1.n, true); assert.equal(read(A, 'index.html'), before); assert(read(A, 'chakras/index.html').includes('<h1')); assert(read(V, 'chakras/index.html').includes('url=https://atdao.org/chakras/'), 'the newer address forwards back');

const l = B().link('atdao', 'chakras/', 'second', 'practice/', true); assert(read(A, 'chakras/index.html').includes('<a href="https://second.example/practice/">Practice</a>')); assert.throws(() => B().link('atdao', 'chakras/', 'second', 'practice/'), /already linked/);
writeFileSync(join(A, 'chakras/index.html'), read(A, 'chakras/index.html') + '<!-- someone else -->'); assert.throws(() => B().undo(l.n, true), /needs a person/, 'never overwrites later work');
assert.equal(element('<p id="z"></p><div id="q"><div>1</div><!-- </div> --><div>2</div></div><div>3</div>', 'q').html, '<div id="q"><div>1</div><!-- </div> --><div>2</div></div>');
writeFileSync(join(A, 'about/index.html'), read(A, 'about/index.html').replace('</main>', '<section id="truth"><h2>One honest test</h2><p>Does it bring you alive?</p><a href="#story">Story</a></section></main>'));
const p = B().part('atdao', 'about/#truth', 'second', 'practice/', { move: true }, true); assert(read(V, 'practice/index.html').includes('One honest test') && !read(A, 'about/index.html').includes('One honest test') && read(A, 'about/index.html').includes('id="truth"') && read(V, 'practice/index.html').includes('href="https://atdao.org/about/#story"'));
B().undo(p.n, true); assert(read(A, 'about/index.html').includes('One honest test') && !read(V, 'practice/index.html').includes('honest'));
console.log(`ok: Connectome's rules, learning and page moves (useless changes kept ${(kept / 20).toFixed(1)}% of the time)`);
