/* How the centre of each level can be improved, challenged, and put in a different order.
   People x truth: a popular idea that isn't true scores nothing, and a true one still needs people behind it.
   It only works things out. Nothing here changes a page. Runs unchanged in a browser and in Node. */
(root => {
const RULES = {
  minVotes: 200, minDays: 28, patience: 84,   // below the first two nothing is decided; at the third an unclear vote ends and the old words stay
  sure: 1.64,                                 // about 95%: votes count for what they show at least, allowing for luck
  passes: .5,                                 // less true than this can't win, however popular
  surge: 3, quiet: 20,                        // one day counts for at most three usual days, so a crowd sent for an afternoon can't decide
  lead: 1.1                                   // to change places, the one behind must be this far ahead
};
/* How true. A person decides it from evidence that anyone can open. It is never voted on. */
const TRUTH = [[1, 'Shown to be true'], [.75, 'Well supported'], [.5, 'A view, or not settled yet'], [.25, 'Doubtful'], [0, 'No evidence for it']];
const named = t => TRUTH.find(([v]) => t >= v)[1];
/* A centre is only as true as its weakest statement. One with no checked statement counts as not settled, never as true. */
const truth = claims => claims.length ? Math.min(...claims.map(c => c.sources?.length || c.truth <= .5 ? c.truth : .5)) : .5;

/* days: [{ yes, no }], one for each day. yes is for the new idea. */
function votes(days) {
  const n = days.map(d => d.yes + d.no), busy = n.filter(x => x).sort((a, b) => a - b), usual = busy.length ? busy[Math.floor((busy.length - 1) / 2)] : 0, top = Math.max(RULES.quiet, RULES.surge * usual);
  return days.reduce((t, d, i) => { const w = n[i] > top ? top / n[i] : 1; t.yes += d.yes * w; t.no += d.no * w; t.cut += n[i] * (1 - w); return t; }, { yes: 0, no: 0, cut: 0 });
}
function share(yes, n, side = -1) {                                                          // Wilson's bound: the least, or with side 1 the most, the real share is likely to be
  if (!n) return side < 0 ? 0 : 1; const z = RULES.sure, p = yes / n, m = z * z / n;
  return (p + m / 2 + side * z * Math.sqrt(p * (1 - p) / n + m / (4 * n))) / (1 + m);
}
/* now and idea are how true each is, 0 to 1. What comes back is a suggestion to the owner, never a change. */
function weigh({ now, idea, days = [] }) {
  const v = votes(days), n = v.yes + v.no, least = share(v.yes, n), most = share(v.yes, n, 1);
  const r = { people: Math.round(n), cut: Math.round(v.cut), yes: n ? v.yes / n : 0, least, most, scoreIdea: least * idea, scoreNow: (1 - least) * now };
  if (now < RULES.passes && idea >= RULES.passes) return { ...r, verdict: 'fix', why: 'What stands there now isn’t true enough. A mistake is corrected, not voted on.' };
  if (idea < RULES.passes) return { ...r, scoreIdea: idea * least, verdict: 'refused', why: 'It isn’t true enough to win, however many people like it.' };
  if (n < RULES.minVotes || days.length < RULES.minDays) return { ...r, verdict: 'wait', why: `Too early to say. It needs ${RULES.minVotes} votes over ${RULES.minDays} days.` };
  if (r.scoreIdea > r.scoreNow) return { ...r, verdict: 'suggest', why: 'It wins on people and truth together. Aviel decides, and then it is tested on the page.' };
  if (most * idea < (1 - most) * now || days.length >= RULES.patience) return { ...r, verdict: 'stay', why: 'What is there now stays.' };
  return { ...r, verdict: 'open', why: 'Too close to call. It stays open.' };
}

/* Accessible: can someone step in today? doIt counts twice, because it is what the level is for. An unknown counts as no. */
const CHECKS = { doIt: 2, works: 1, free: 1, anywhere: 1, noAccount: 1 };
const access = a => Object.entries(CHECKS).reduce((t, [k, w]) => t + w * +(a[k] === true), 0) / 6;
/* Relevant: the share of people who say they need it today. Everyone starts even, and 200 pretend answers keep early ones from swinging it. */
function relevance(wants, ids) { const n = ids.reduce((t, i) => t + (wants[i] || 0), 0); return Object.fromEntries(ids.map(i => [i, ((wants[i] || 0) + 200 / ids.length) / (n + 200)])); }
/* The suggested route: easiest and most wanted first. need puts one person's own answer first, unless nothing is open there yet. */
function route(levels, wants = {}, need = null) {
  const ids = levels.map(l => l.id), rel = relevance(wants, ids);
  return levels.map((l, i) => ({ id: l.id, access: access(l.access), relevance: rel[l.id], score: access(l.access) * rel[l.id], i }))
    .sort((a, b) => (b.id === need && b.access > 0) - (a.id === need && a.access > 0) || b.score - a.score || a.i - b.i);
}
/* If seats could move: one pair of neighbours a round, and only with a clear lead. first is the start of the path. */
function step(order, scores) {
  let best = null; for (let i = 1; i < order.length; i++) { const a = scores[order[i - 1]], b = scores[order[i]], lead = a ? b / a : b ? Infinity : 0; if (lead > RULES.lead && (!best || lead > best.lead)) best = { i, lead }; }
  if (!best) return order; const o = [...order]; [o[best.i - 1], o[best.i]] = [o[best.i], o[best.i - 1]]; return o;
}
const api = { RULES, TRUTH, CHECKS, named, truth, votes, share, weigh, access, relevance, route, step };
if (typeof module === 'object' && module.exports) module.exports = api; else root.Center = api;
})(typeof self === 'object' ? self : globalThis);
