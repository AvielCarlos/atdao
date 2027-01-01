/* Connectome's mind: decides which pages and parts should be linked, copied, moved or tested, and learns from what happens.
   It only decides. organism/body.mjs changes files, and only after the yes that RULES.may asks for.
   Runs unchanged in a browser and in Node. It keeps counts, never people. */
(root => {
const RULES = {
  minPeople: 200, minDays: 28,          // the same floor as evolution.md: below this, nothing is decided
  patience: 3,                          // rounds before an unclear test ends and the plainer, older version stays
  sure: 1.64, harm: 2.33, power: .84,   // about 95% sure to keep, 99% to stop early for harm, 80% chance of seeing a real gain
  aim: .5,                              // the smallest gain a test is sized to see
  slack: .05,                           // a winner may not leave Freedom x Peace x Pleasure lower than this
  pageCap: 600, sessionCap: 1800,       // seconds: a tab left open can't count for more
  restDays: 90,                         // a page that moved or was copied then rests, so search engines and people can settle
  maxCopies: 2, maxLinks: 5, scouts: 2, faint: .06,
  may: { link: 'ask', test: 'ask', copy: 'ask', move: 'ask', putBack: 'self' }   // 'self' only once the owner has said so
};
const GOALS = ['freedom', 'peace', 'pleasure'];
const none = () => ({ people: 0, visits: 0, time: 0, time2: 0, sessions: 0, session: 0, session2: 0, back: 0, back2: 0, freedom: 0, peace: 0, pleasure: 0 });
const add = (a, b) => { for (const k in none()) a[k] += b[k]; return a; };
/* What one visit reports. nth is 0 the first time in 28 days, then 1, 2, 3 for each later day that browser comes back.
   Counting 2 x nth - 1 each time keeps the spread of returns per person exact without knowing who anyone is. */
const num = (x, top) => Math.max(0, Math.min(top, +x || 0));
function record(v) {
  const t = num(v.time, RULES.pageCap), s = Math.max(t, num(v.session, RULES.sessionCap)), n = Math.floor(num(v.nth, 27));
  return { people: +(n === 0), visits: 1, time: t, time2: t * t, sessions: 1, session: s, session2: s * s, back: +(n > 0), back2: n && 2 * n - 1, freedom: +!!v.freedom, peace: +!!v.peace, pleasure: +!!(v.pleasure || n) };
}

/* The same totals from a counter that can only count names, such as atdao.org's. time and session say how many reached each step,
   { 10: 90, 30: 60 }, and a visit is taken to have lasted as long as the last step it reached. nth says how many came for the 1st, 2nd ... time,
   { 0: 70, 1: 20 }. Visits, sessions and people are counted apart, because some browsers send only part of this. */
function tally({ visits = 0, time = {}, sessions = 0, session = {}, nth = {}, freedom = 0, peace = 0, pleasure = 0 }) {
  const c = none(), most = (x, n) => num(x, n); c.visits = num(visits, Infinity); c.sessions = num(sessions, Infinity);
  for (const [k, steps, n, cap] of [['time', time, c.visits, RULES.pageCap], ['session', session, c.sessions, RULES.sessionCap]]) {
    let was = 0, left = n; for (const s of Object.keys(steps).map(Number).filter(s => s > 0 && s <= cap).sort((a, b) => a - b)) { left = most(steps[s], left); c[k] += (s - was) * left; c[k + '2'] += (s * s - was * was) * left; was = s; }
  }
  for (const k in nth) { const n = Math.floor(num(k, 27)), x = num(nth[k], Infinity); if (n) { c.back += x; c.back2 += (2 * n - 1) * x; } else c.people += x; }
  c.freedom = most(freedom, c.visits); c.peace = most(peace, c.visits); c.pleasure = most(pleasure, c.visits);
  return c;
}

/* The main score, what Avi asked every site to grow: time enjoyed on the page, length of the whole session, and how many times
   people come back. Time and returns weigh the same: √(time x session) x returns per person. */
const START = { time: [30, 900, 'visits'], session: [60, 3600, 'sessions'], back: [.2, .3, 'people'] };   // two pretend visits, so a page nobody has seen yet has a score
function mean(c, k) {
  const [m0, v0, of] = START[k], n = c[of] + 2, m = (c[k] + 2 * m0) / n, sq = (c[k + '2'] + 2 * (v0 + m0 * m0)) / n;
  return { m, v: Math.max(0, sq - m * m) / (n * m * m) };                                   // v: how unsure the average is, as a share of itself
}
const score = c => Math.sqrt(mean(c, 'time').m * mean(c, 'session').m) * mean(c, 'back').m;
const spread = c => ((Math.sqrt(mean(c, 'time').v) + Math.sqrt(mean(c, 'session').v)) / 2) ** 2 + mean(c, 'back').v;   // the two times rise together, so their doubt adds in full

/* The floor, which no gain in time can buy back. Freedom: did what they came for. Peace: did not leave at once, get stuck or
   report a problem. Pleasure: came back, or said it helped. Each is a share of visits, and the three are multiplied. */
const share = (c, k) => (c[k] + 1) / (c.visits + 2);
const good = c => GOALS.reduce((s, k) => s * share(c, k), 1);
const holds = (a, b) => good(b) >= good(a) * (1 - RULES.slack);

/* Is b better than a? z above zero means yes, and the further from zero the surer. */
function compare(a, b) {
  const z = Math.log(score(b) / score(a)) / Math.sqrt(spread(a) + spread(b));
  const worse = GOALS.filter(k => {
    const p = share(a, k), q = share(b, k), v = (1 - p) / ((a.visits + 2) * p) + (1 - q) / ((b.visits + 2) * q);
    return Math.log(q / p) / Math.sqrt(v) < -RULES.sure;
  });
  return { z, gain: score(b) / score(a) - 1, goals: good(b) / good(a) - 1, worse, holds: holds(a, b) };
}
/* People each version needs before a gain of this size can be told from luck. */
function peopleNeeded(c, gain = RULES.aim) {
  return Math.max(RULES.minPeople, Math.ceil((RULES.sure + RULES.power) ** 2 * 2 * spread(c) * (c.people + 2) / Math.log(1 + gain) ** 2));
}
/* A test is judged once, when it has the people it was planned for. Looking early and stopping at a lucky moment
   would crown winners that are not. Only harm ends a test early. */
function judge(t, day) {
  const days = day - t.start, r = compare(t.a, t.b), n = Math.min(t.a.people, t.b.people);
  if (n >= RULES.minPeople && r.z < -RULES.harm) return { ...r, verdict: 'drop', why: 'it was clearly doing harm' };
  if (days < RULES.minDays) return { ...r, verdict: 'wait' };
  if (n < t.need) return days < RULES.patience * RULES.minDays ? { ...r, verdict: 'wait' } : { ...r, verdict: 'unclear', why: 'too few people to tell' };
  if (r.worse.length) return { ...r, verdict: 'drop', why: 'it lowered ' + r.worse.join(' and ') };
  if (r.z >= RULES.sure && !r.holds) return { ...r, verdict: 'unclear', why: 'people stayed longer or came back more, but it did not serve them as well' };
  if (r.z >= RULES.sure) return { ...r, verdict: 'keep', why: 'people enjoyed it longer and came back more' };
  return { ...r, verdict: 'unclear', why: 'no clear difference' };
}

/* The gate comes before any number. A page or part with no answer to these is only ever left alone. */
function gate(cell) {
  const g = cell.gate || {};
  if (!g.need) return 'nobody has said what honest need it serves';
  if (!g.true) return 'nobody has confirmed that it is true';
  if (!g.harmless) return 'nobody has confirmed that it harms no person, animal or place';
  return null;
}
const RANK = { none: 0, link: 1, copy: 2, move: 3 };
/* 'never', 'ask' or 'self' for one act on one cell, given each site owner's own limits. */
function may(w, act, cell, ...sites) {
  if (gate(cell)) return 'never';
  if (cell.private) return 'never';
  if (act !== 'link' && cell.pinned) return 'never';
  const need = { link: 1, test: 1, copy: 2, move: 3, putBack: 0 }[act];
  if (act === 'test' && w.sites[cell.home].tests === false) return 'never';
  for (const id of sites) { const s = w.sites[id]; if (!s || s.off || RANK[s.allows] < need) return 'never'; }
  return sites.some(id => w.sites[id].askAlways) ? 'ask' : w.may[act];
}

function world({ sites, cells, needs = {}, may: m = {} }) {
  const w = { day: 0, next: 1, sites: {}, cells: {}, links: {}, trials: [], asks: [], log: [], needs, ideas: {}, usual: .25, may: { ...RULES.may, ...m } };
  for (const s of sites) w.sites[s.id] = { allows: 'link', ...s };
  for (const c of cells) w.cells[c.id] = { words: [], kind: 'page', genes: {}, copies: {}, rested: -RULES.restDays, slow: 0, fast: 0, flow: {}, seen: {}, ...c };
  return w;
}
const at = (c, site) => c.seen[site] ||= none();
/* One visit: who it was is never asked. from = the site or cell that led here. How good it was, 0 to 1, rests on time and returning;
   a visit that ended badly counts for nothing, however long it was. */
const worth = o => !o.peace ? 0 : (o.time / (o.time + 60) + o.session / (o.session + 180) + 2 * o.back) / 4;
function visit(w, v) {
  const c = w.cells[v.cell], one = record(v);
  add(at(c, v.site), one);
  if (v.via) add(c.flow[v.via] ||= none(), one);
  const g = worth(one);
  c.fast += .05 * (g - c.fast); c.slow += .005 * (g - c.slow);
  const l = w.links[v.from + '>' + v.cell];
  if (l) { l.used++; l.w = Math.max(0, Math.min(1, l.w + .03 * (g - w.usual))); }   // a path grows when it serves people better than usual
  w.usual += .001 * (g - w.usual);
  const t = w.trials.find(t => t.cell === v.cell && !t.done);
  if (t && v.version) add(v.version === 'b' ? t.b : t.a, one);
}

const topics = (a, b) => { const s = new Set(a.words); return b.words.filter(x => s.has(x)).length / Math.max(1, Math.min(a.words.length, b.words.length)); };
const wanted = (w, c) => c.words.reduce((t, x) => t + (w.needs[x] || 0), 0);
const out = (w, id) => Object.keys(w.links).filter(k => k.startsWith(id + '>'));
const waiting = (w, act, cell, to) => w.asks.some(a => a.act === act && a.cell === cell && a.to === to);

function propose(w, a) {
  const c = w.cells[a.cell], ok = may(w, a.act, c, ...new Set([c.home, a.to && w.sites[a.to] ? a.to : a.to ? w.cells[a.to].home : c.home]));
  if (ok === 'never' || waiting(w, a.act, a.cell, a.to)) return null;
  if (a.act === 'link' && out(w, a.cell).length + w.asks.filter(q => q.act === 'link' && q.cell === a.cell).length >= RULES.maxLinks) return null;
  a.id = w.next++; a.day = w.day;
  if (ok === 'self') return act(w, a, 'by itself');
  w.asks.push(a); return a;
}
function answer(w, id, yes) {
  const i = w.asks.findIndex(a => a.id === id); if (i < 0) return null;
  const [a] = w.asks.splice(i, 1);
  if (yes) return act(w, a, 'with your yes');
  (w.no ||= {})[a.act + a.cell + (a.to || '') + (a.gene || '')] = w.day;                 // a no, from you or from visitors, is remembered for a year
  return note(w, a, 'left as it is, your choice', null);
}
const refused = (w, a) => { const d = w.no?.[a.act + a.cell + (a.to || '') + (a.gene || '')]; return d !== undefined && w.day - d < 365; };
function note(w, a, how, back) { const e = { ...a, how, day: w.day, back }; w.log.push(e); return e; }

/* Every act stores what puts it back. */
function act(w, a, how) {
  const c = w.cells[a.cell];
  if (a.act === 'link') {
    const k = a.cell + '>' + a.to; w.links[k] = { w: .3, used: 0, born: w.day };
    return note(w, a, how, { link: k });
  }
  if (a.act === 'copy') {
    c.copies[a.to] = { day: w.day }; c.rested = w.day; const base = { ...at(c, c.home) }; c.seen[a.to] = none();
    c.copies[a.to].base = base;
    return note(w, a, how, { uncopy: a.to });
  }
  if (a.act === 'move') {
    const old = c.home; const was = c.copies[a.to]; delete c.copies[a.to];
    c.forwards = { ...(c.forwards || {}), [old]: a.to }; delete c.forwards[a.to];
    for (const s in c.forwards) c.forwards[s] = a.to;                                    // one hop, never a chain
    c.home = a.to; c.rested = w.day;
    return note(w, a, how, { home: old, copy: was && { day: w.day, base: was.base } });
  }
  if (a.act === 'test') {
    const g = c.genes[a.gene];
    w.trials.push({ id: a.id, cell: c.id, gene: a.gene, old: g.now, new: a.version, idea: g.pool[a.version].idea, start: w.day, a: none(), b: none(), need: peopleNeeded(totals(c)) });
    return note(w, a, how, { trial: a.id });
  }
}
const totals = c => Object.values(c.seen).reduce((t, s) => add(t, s), none());
function undo(w, id, how = 'put back by you') {
  const e = w.log.find(e => e.id === id && e.back); if (!e) return null;
  const c = w.cells[e.cell], b = e.back; e.back = null;
  if (b.link) delete w.links[b.link];
  if (b.uncopy) { delete c.copies[b.uncopy]; delete c.seen[b.uncopy]; }
  if (b.home) { const gone = c.home; c.home = b.home; c.forwards = { ...c.forwards, [gone]: b.home }; delete c.forwards[b.home]; for (const s in c.forwards) c.forwards[s] = b.home; if (b.copy) { c.copies[gone] = b.copy; delete c.forwards[gone]; } }
  if (b.trial) { const t = w.trials.find(t => t.id === b.trial); if (t) { t.done = 'undone'; } if (b.gene) c.genes[b.gene].now = b.was; }
  if (b.now !== undefined) { c.genes[e.gene].now = b.now; delete c.genes[e.gene].pool[b.now].faded; }
  return note(w, { act: 'putBack', cell: e.cell, to: e.to, of: e.act, gene: e.gene }, how, null);
}

/* One day passes: trails fade, scouts look for new paths, and pages drift toward the people they help. */
function day(w, rnd = Math.random) {
  w.day++;
  const cells = Object.values(w.cells);
  for (const [k, l] of Object.entries(w.links)) {
    const c = w.cells[k.split('>')[1]];
    // Liquid: when what happens differs from what usually happens, old trails fade faster and it relearns quickly.
    const surprise = c.slow ? Math.min(1, Math.abs(c.fast - c.slow) / c.slow) : 0;
    l.w *= 1 - (.004 + .05 * surprise);
    if (l.w < RULES.faint && w.day - l.born > RULES.minDays) { delete w.links[k]; (w.no ||= {})['link' + k.replace('>', '')] = w.day; note(w, { act: 'fade', cell: k.split('>')[0], to: k.split('>')[1] }, 'faded because few people found it useful', null); }
  }
  for (const c of cells) {                                                               // a page has only so much attention to give, so its paths compete
    const mine = out(w, c.id), t = mine.reduce((s, k) => s + w.links[k].w, 0); if (t > 1.6) for (const k of mine) w.links[k].w *= 1.6 / t;
  }
  const pairs = [];
  for (const a of cells) if (out(w, a.id).length < RULES.maxLinks) for (const b of cells) {
    if (a === b || a.kind !== 'page' || w.links[a.id + '>' + b.id]) continue;
    const s = topics(a, b) * (1 + wanted(w, b)); if (s > .15) pairs.push([s * (.5 + rnd()), a.id, b.id]);
  }
  let open = RULES.scouts - w.asks.filter(a => a.act === 'link').length;
  for (const [, a, b] of pairs.sort((x, y) => y[0] - x[0])) {
    if (open <= 0) break;
    const p = { act: 'link', cell: a, to: b, why: 'they are about the same thing' + (wanted(w, w.cells[b]) ? ', and people are looking for it now' : '') };
    if (!refused(w, p) && propose(w, p)) open--;
  }
  for (const c of cells) {
    for (const s in c.copies) {                                                         // each copy is weighed against its home over the same days
      const k = c.copies[s], home = none(); for (const f in home) home[f] = Math.max(0, at(c, c.home)[f] - k.base[f]);
      const j = judge({ a: home, b: at(c, s), start: k.day, need: peopleNeeded(home) }, w.day);
      if (j.verdict === 'drop') { const e = w.log.find(e => e.act === 'copy' && e.cell === c.id && e.to === s && e.back); if (e) undo(w, e.id, 'put back by itself: ' + j.why); }
      if (j.verdict === 'keep' && w.day - c.rested >= RULES.restDays) { const p = { act: 'move', cell: c.id, to: s, why: 'people enjoy it longer there than at home, and come back more', gain: j.gain }; if (!refused(w, p)) propose(w, p); }
    }
    if (w.day - c.rested < RULES.restDays || Object.keys(c.copies).length >= RULES.maxCopies) continue;
    const all = Object.values(c.flow).reduce((t, f) => t + f.freedom, 0);
    for (const s in c.flow) if (s !== c.home && !c.copies[s] && c.flow[s].people >= RULES.minPeople && c.flow[s].freedom / all > 1 / 3 && score(c.flow[s]) > score(c.flow[c.home] || none()) && holds(c.flow[c.home] || none(), c.flow[s])) {
      const p = { act: 'copy', cell: c.id, to: s, why: `${Math.round(100 * c.flow[s].freedom / all)}% of the people it helps come from there, and they enjoy it more` }; if (!refused(w, p)) propose(w, p);
    }
  }
  for (const t of w.trials) if (!t.done) {
    const j = judge(t, w.day); if (j.verdict === 'wait') continue;
    t.done = j.verdict; t.gain = j.gain; const c = w.cells[t.cell], g = c.genes[t.gene];
    const i = w.ideas[t.idea] ||= { tried: 0, sum: 0 }; i.tried++; i.sum += Math.log(1 + Math.max(-.9, j.gain)) * (j.verdict === 'unclear' ? .25 : 1);
    if (j.verdict === 'keep') { g.now = t.new; g.pool[t.old].faded = w.day; } else g.pool[t.new].faded = w.day;
    note(w, { id: w.next++, act: j.verdict, cell: t.cell, gene: t.gene, idea: t.idea, why: j.why, gain: j.gain }, 'after a fair test', j.verdict === 'keep' ? { now: t.old } : null);
  }
  if (w.day % RULES.minDays === 0) breed(w, rnd);
}
/* A round of the gene pool. Ideas that won elsewhere are carried to a related page first; one new idea is always tried too.
   One gene per page at a time, and at most half of a site's pages, so the rest show what would have happened anyway. */
function breed(w, rnd = Math.random) {
  for (const s of Object.values(w.sites)) {
    const mine = Object.values(w.cells).filter(c => c.home === s.id), busy = mine.filter(c => w.trials.some(t => t.cell === c.id && !t.done) || w.asks.some(a => a.act === 'test' && a.cell === c.id)).length;
    let room = Math.floor(mine.length / 2) - busy; const picks = [];
    for (const c of mine) if (!w.trials.some(t => t.cell === c.id && !t.done) && !w.asks.some(a => a.act === 'test' && a.cell === c.id) && !Object.keys(c.copies).length)
      for (const gene in c.genes) c.genes[gene].pool.forEach((v, i) => {
        if (i === c.genes[gene].now || v.faded !== undefined) return;
        const k = w.ideas[v.idea]; picks.push([(k ? k.sum / k.tried : .1) + .2 * rnd(), c.id, gene, i, k]);
      });
    const used = new Set();
    for (const [, cell, gene, version, k] of picks.sort((a, b) => b[0] - a[0])) {
      if (room <= 0) break; if (used.has(cell)) continue;
      const p = { act: 'test', cell, gene, version, why: k && k.sum > 0 ? 'this idea already helped on another page' : 'a new idea to try' };
      if (!refused(w, p) && propose(w, p)) { used.add(cell); room--; }
    }
  }
}
const paths = (w, id) => out(w, id).map(k => ({ to: k.split('>')[1], w: w.links[k].w })).sort((a, b) => b.w - a.w);

const api = { RULES, world, visit, day, breed, answer, undo, propose, act, may, gate, score, good, mean, record, tally, share, compare, judge, peopleNeeded, paths, totals, none };
if (typeof module === 'object' && module.exports) module.exports = api; else root.Mind = api;
})(typeof self === 'object' ? self : globalThis);
