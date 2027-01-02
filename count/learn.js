/* Turns the counter's totals into one plain summary: what helped, what didn't, one next step, and whether the last change helped.
   It reads and suggests. It changes nothing, and it runs the same in Node, in a Worker and in a browser.
   learn(rows, plan, today)  rows: [{ day: '2027-02-01', what: 'atdao helped home yes', n: 3 }], plan: changes.json, today: '2027-02-01'
   Helping is judged by what people said, never by how long they stayed. Too few answers is an answer too: then it says so and proposes nothing. */
export const ENOUGH = 30, DAYS = 28, SURE = 1.645, HARM = 2.326;      // answers and days before a word is said, about 95% sure to call it better, 99% to call off a harmful change early
/* What no suggestion from here may touch. People decide these, in their own time. */
export const NEVER = ['safety', 'price', 'privacy'];
/* What someone may tap after "Not really". It points to the kind of idea to try first, once at least FEW people say the same. */
export const MISSING = { lost: 'people couldn’t find what they came for', unclear: 'it wasn’t clear', much: 'it was too much', broken: 'something didn’t work' }, FEW = 5;
const DAY = 864e5, plus = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-CA')} ${n === 1 ? one : more}`, percent = x => Math.round(x * 100) + '%';

/* Every place that asks "Did this help you?", with the name it counts under. */
export function places(rows, plan) {
  const out = { ...plan.places };
  for (const { what } of rows) { const page = /^atdao (?:asked|helped) ([a-z0-9-]+)(?: (?:yes|no))?$/.exec(what)?.[1]; if (page) out['atdao ' + page] ||= { name: `the ${page.replaceAll('-', ' ')} page` }; }
  return out;
}
/* What one place heard from one day up to, and not including, another. */
export function heard(rows, place, from, to) {
  const [site, page] = place.split(' '), sum = name => rows.reduce((s, r) => s + (r.what === name && r.day >= from && r.day < to ? +r.n || 0 : 0), 0), at = page ? ' ' + page : '';
  const yes = sum(`${site} helped${at} yes`), no = sum(`${site} helped${at} no`);
  const missing = page ? Object.fromEntries(Object.keys(MISSING).map(k => [k, sum(`${site} missing ${page} ${k}`)])) : {}, most = Object.keys(missing).sort((a, b) => missing[b] - missing[a])[0];
  return { missing, most: missing[most] >= FEW ? most : null, yes, no, answers: yes + no, asked: page ? sum(`${site} asked ${page}`) : null, finished: page ? null : sum(`${site} finished`) };
}
/* The range the true share of people helped probably lies in (Wilson). Few answers give a wide one. */
export function range(yes, n, z = 1.96) {
  if (!n) return [0, 1];
  const p = yes / n, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, m - w), Math.min(1, m + w)];
}
/* Above zero means more people were helped after than before, and the further from zero the surer. */
export function shift(a, b) {
  const p = (a.yes + b.yes) / (a.answers + b.answers), s = Math.sqrt(p * (1 - p) * (1 / a.answers + 1 / b.answers));
  return s ? (b.yes / b.answers - a.yes / a.answers) / s : 0;
}

/* Did one change help? Its time ends where the next change to the same place begins, so two changes never share the credit. */
export function check(rows, change, plan, today) {
  const same = plan.changes.filter(c => c !== change && c.place === change.place), last = same.map(c => c.live).filter(d => d <= change.live).sort().at(-1), next = same.map(c => c.live).filter(d => d > change.live).sort()[0];
  const from = [plan.since, plus(change.live, -DAYS), last && plus(last, 1)].filter(Boolean).sort().at(-1), to = [plus(today, 1), next].filter(Boolean).sort()[0], start = plus(change.live, 1);      // the day it went live holds both versions, so it counts for neither
  const before = heard(rows, change.place, from, change.live), after = heard(rows, change.place, start, to), ran = Math.max(0, days(start, [today, to].sort()[0])), say = (verdict, why) => ({ id: change.id, what: change.what, place: change.place, verdict, why, before, after });
  if (today < start) return say('not yet', `It goes live on ${change.live}.`);
  if (last === change.live) return say('unclear', 'Another change to the same place went live that day, so nobody can tell which one did it.');
  if (before.answers < ENOUGH) return say('unclear', `Only ${many(before.answers, 'answer')} came before it, so there is too little to compare with.`);
  const z = after.answers < ENOUGH ? null : shift(before, after), moved = after.answers ? `${percent(before.yes / before.answers)} said it helped before, and ${percent(after.yes / after.answers)} after` : '';
  if (z !== null && z <= -HARM) return say('put it back', `${moved}. Fewer people were helped.`);
  if (next && next <= today && (z === null || ran < DAYS)) return say('unclear', 'The next change came before this one had been heard.');
  if (z === null || ran < DAYS) return say('wait', `${many(after.answers, 'answer')} of ${ENOUGH}, and ${many(ran, 'day')} of ${DAYS}.`);
  if (z >= SURE) return say('keep', `${moved}. More people were helped.`);
  if (z <= -SURE) return say('put it back', `${moved}. Fewer people were helped.`);
  return say('no clear change', `${moved}. That is too close to tell apart from luck.`);
}
/* An idea has to meet a real need, be true and harm nobody, and it may not touch what only people decide. */
export function allowed(idea) { return !!(idea.need && idea.true && idea.harmless) && Array.isArray(idea.touches) && !idea.touches.some(t => NEVER.includes(t)); }

export function learn(rows, plan, today) {
  const from = [plan.since, plus(today, 1 - DAYS)].sort().at(-1), to = plus(today, 1), all = places(rows, plan), rest = [], helped = [], missed = [], mixed = [], few = [];
  for (const [id, { name }] of Object.entries(all)) {
    const h = heard(rows, id, from, to), [low, high] = range(h.yes, h.answers), one = { id, name, ...h, low, high };
    (h.answers < ENOUGH ? few : low > .5 ? helped : high < .5 ? missed : mixed).push(one); rest.push(one);
  }
  const share = p => p.yes / p.answers; helped.sort((a, b) => b.low - a.low); missed.sort((a, b) => share(a) - share(b)); mixed.sort((a, b) => share(a) - share(b)); few.sort((a, b) => b.answers - a.answers);
  const checks = plan.changes.map(c => check(rows, c, plan, today)), latest = place => plan.changes.filter(c => c.place === place).sort((a, b) => a.live < b.live ? 1 : -1)[0]?.id;
  const standing = c => latest(c.place) === c.id && !plan.changes.find(x => x.id === c.id).closed;            // once a change has been settled, or another has replaced it, it stops asking
  const back = checks.find(c => c.verdict === 'put it back' && standing(c)), trial = checks.find(c => c.verdict === 'wait' && standing(c));
  const need = [...missed, ...mixed][0], fits = need ? plan.ideas.filter(i => i.place === need.id && !plan.changes.some(c => c.id === i.id) && allowed(i)) : [], idea = need?.most ? fits.find(i => i.meets === need.most) : fits[0], most = need?.most ? ` Most often, ${MISSING[need.most]}.` : '';
  /* One step at a time, in this order: undo harm, let a trial finish, then meet the greatest need. */
  const next = back ? { do: 'put back', place: back.place, id: back.id, say: `Put back how it was before “${back.what}”. ${back.why}` }
    : trial ? { do: 'wait', place: trial.place, id: trial.id, say: `Change nothing else yet. “${trial.what}” is still being heard: ${trial.why}` }
    : idea ? { do: 'try', place: need.id, id: idea.id, say: `Try this on ${need.name}: ${idea.what} It is for someone who thinks: “${idea.need}”${most}` }
    : need ? { do: 'think', place: need.id, say: `${need.name[0].toUpperCase() + need.name.slice(1)} needs a new idea. ${percent(share(need))} of ${many(need.answers, 'answer')} said it helped, and nothing on the list fits it.${most}` }
    : { do: 'nothing', say: helped.length ? 'Leave everything as it is. Where enough people answered, it helped.' : 'Change nothing yet. There are too few answers to learn from.' };
  /* The front door is the first step of a visit: who meets the puzzle, and who never gets past it. A lost message can't make it less than none. */
  const way = how => rows.reduce((s, r) => s + (r.what === 'atdao door ' + how && r.day >= from && r.day < to ? +r.n || 0 : 0), 0), door = { met: way('met'), solved: way('solved'), skip: way('skip') }; door.left = Math.max(0, door.met - door.solved - door.skip);
  const answers = rest.reduce((s, p) => s + p.answers, 0), asked = rest.reduce((s, p) => s + (p.asked || 0), 0), yes = rest.reduce((s, p) => s + p.yes, 0), list = l => l.map(p => `${p.name} (${p.yes} of ${p.answers})`).join(', ');
  const say = [answers ? `${many(answers, 'person', 'people')} answered since ${from}, and ${yes} said it helped.` : `Nobody has answered since ${from}.`,
    helped.length && `It helped on ${list(helped)}.`, missed.length && `It did not help enough on ${list(missed)}.`, mixed.length && `It is split on ${list(mixed)}.`,
    few.length && !helped.length && !missed.length && !mixed.length && `No place has the ${ENOUGH} answers it takes to tell help from luck.`, door.met >= ENOUGH && `Of ${many(door.met, 'person', 'people')} who met the puzzle at the front door, ${door.solved} solved it, ${door.skip} walked past it and ${door.left} left.`, next.say].filter(Boolean).join(' ');
  return { from, to: today, answers, yes, asked, helped, missed, mixed, few, door, checks, next, say };
}
