/* A pretend world for trying Connectome's mind: made-up visitors with hidden tastes. Used by the demo and the tests, never by a live site. */
(root => {
function seeded(n) { return () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* truth[cell] = { base: [freedom, peace, pleasure], time: usual seconds, suits: the site whose people it truly suits,
   genes: { gene: [lift per version] } }. A lift is one number, or [how much longer they stay, how much better it serves them]. */
function live(Mind, w, truth, crowd, rnd) {
  const sites = Object.keys(w.sites).filter(s => crowd[s]), sum = sites.reduce((t, s) => t + crowd[s], 0);
  const pick = (list, f) => { let r = rnd() * list.reduce((t, x) => t + f(x), 0); for (const x of list) if ((r -= f(x)) <= 0) return x; return list[list.length - 1]; };
  const bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  /* One person on one page, and every later day they come back to it. before = seconds already spent elsewhere on the site. */
  const go = (cell, site, via, from, before) => {
    const c = w.cells[cell], t = truth[cell]; if (!t) return 0;
    const run = w.trials.find(x => x.cell === cell && !x.done), version = run && (rnd() < .5 ? 'a' : 'b');
    const want = 1 + .5 * c.words.reduce((s, x) => s + (w.needs[x] || 0), 0) / Math.max(1, c.words.length);
    let stay = want * (t.suits ? (via === t.suits ? 1.3 : .9) : 1), serve = stay;
    for (const g in c.genes) { const v = run && run.gene === g && version === 'b' ? run.new : c.genes[g].now, [l, m = l] = [(t.genes?.[g] || [])[v] ?? 1].flat(); stay *= l; serve *= m; }
    const hit = p => rnd() < Math.min(.97, p * serve); let first = 0;
    for (let nth = 0; nth < 6; nth++) {
      const time = (t.time || 40) * stay * Math.exp(.8 * bell() - .32); if (!nth) first = time;
      Mind.visit(w, { cell, site, via, from, version, nth, time, session: time + before, freedom: hit(t.base[0]), peace: rnd() < Math.min(.98, t.base[1] * Math.sqrt(serve)), pleasure: hit(t.base[2]) });
      if (rnd() > Math.min(.8, .7 * t.base[2] * stay)) break;
    }
    return first;
  };
  for (let i = 0; i < sum; i++) {
    const site = pick(sites, s => crowd[s]), pages = Object.values(w.cells).filter(c => (c.home === site || c.copies[site]) && truth[c.id]); if (!pages.length) continue;
    let c = pages[Math.floor(rnd() * pages.length)]; let spent = go(c.id, site, site, null, 0);
    for (let hop = 0; hop < 3; hop++) {
      const next = Mind.paths(w, c.id); if (!next.length || rnd() > .6) break;
      const n = pick(next, x => x.w), to = w.cells[n.to]; spent += go(to.id, to.copies[site] ? site : to.home, site, c.id, spent); c = to;
    }
  }
  Mind.day(w, rnd);
}
const api = { seeded, live };
if (typeof module === 'object' && module.exports) module.exports = api; else root.Dream = api;
})(typeof self === 'object' ? self : globalThis);
