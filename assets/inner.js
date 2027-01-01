/* The way in. Every star has six points, and every point holds one of the six ways of True Balance with a challenge of its own: three are riddles
   (rings of broken light that shift by a rule nobody states) and three are spatial (a shape in pieces, whole only from where you should be standing).
   The inner shape of a star stays still and shut until its own six are solved. Then it swells, opens on what its level is about underneath,
   and leads on to True Compassion. Progress is kept in this browser only. A nudge is there for anyone who asks. Needs no WebGL. */
(() => {
const data = JSON.parse(document.getElementById('merk-data').textContent), TAU = Math.PI * 2, N = 4, el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; };
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches || window.field?.still?.();
/* press(i) gives how far each ring turns. i = -1 is the shape itself */
const LEVEL = {
 'giving-back': { facet: 'to notice', text: 'Under every gift is someone who noticed. You can’t help with what you haven’t seen.' },
 'vitality': { facet: 'to feel', text: 'The more alive you are, the more you can feel that everyone else is alive too.' },
 'creative-works': { facet: 'to imagine', text: 'To make something for another person, you first have to imagine being them.' },
 'connectome': { facet: 'to understand', text: 'You are the center of your own path. So is everyone you will ever meet.' },
 'eviva': { facet: 'to help', text: 'Work is kindness with its sleeves rolled up. It counts when it reaches someone.' },
 'ivive': { facet: 'to include yourself', text: 'Kindness that leaves you out runs dry. You are one of the people you are here to care for.' },
 'aventi': { facet: 'to be there', text: 'After everything you do for people, what they remember is that you were there.' } };
const GIVE = { n: 3, clue: ["When the rings have given all they can, look at what they circle.", "Three of the four moves will never be enough.", "What have you been walking around?"], rule: 'A ring you turn sends the next one back, so the rings alone can’t finish it. The shape at the center turns the inner ring.', core: true, press: (i, n) => i < 0 ? ring(n, { 0: 1 }) : ring(n, { [i]: 1, [(i + 1) % n]: 3 }) };
const KIND = {
 soul: { n: 3, more: 4, clue: ["Push one way, and something answers the other way.", "Every ring you move has a neighbour who feels it.", "You can’t move one thing. Find out who else moved."], rule: 'A ring you turn sends the next one out the opposite way.', press: (i, n) => i === n - 1 ? ring(n, { [i]: 1 }) : ring(n, { [i]: 1, [i + 1]: 3 }) },
 mind: { n: 3, more: 4, clue: ["It won’t move for you. Ask the ones beside it.", "What you want changes when you change what’s around it.", "Touch the one you don’t want to turn."], rule: 'The ring you touch stays where it is, and the rings beside it turn. The edge ring turns the two inside it.', press: (i, n) => i === n - 1 ? ring(n, { [n - 2]: 1, [n - 3]: 1 }) : ring(n, { [i - 1]: 1, [i + 1]: 1 }) },
 time: { n: 4, clue: ["The harder you try, the further it goes.", "What happens when nothing is asked of it?", "You already know this one. Can you still do it?"], rule: 'Every touch stirs it. Leave it alone, and it settles by itself.', calm: true, press: () => null },
 space: { space: 'plain', clue: ["Every piece is already in its place. You aren’t.", "Nothing here is broken. Who is standing in the wrong spot?", "There is one place in the world where this makes sense."], rule: 'Turn it until the broken lines close into one shape.' },
 reality: { space: 'decoy', clue: ["Two shapes are hidden here. Only one is the one you touched.", "Something false will fit first. Keep looking.", "How would you know if you were looking at the wrong one?"], rule: 'Turn it until the broken lines close. If the wrong shape appears, keep turning.' },
 power: { space: 'gentle', clue: ["Pull hard, and it pulls away. Ask gently.", "It is stronger than you, and it listens.", "How slowly can you want something?"], rule: 'Turn it slowly. A fast pull throws it off.' } };
/* the three highest stars ask more of Soul: the rings alone can’t finish it */
const kind = (l, w) => w === 'soul' && ids.indexOf(l) > 3 ? GIVE : KIND[w];
function ring(n, o) { return Array.from({ length: n }, (_, k) => o[k] || 0); }
/* six ways in three balanced pairs, each facing its other through the center, one on each point of every star, at the same place on all seven. The seventh is what they circle */
const PAIR = ['Soul looks within, and Space makes room for others.', 'Mind wonders, and Reality answers.', 'Time waits, and Power acts.'];
const WAYS = { soul: { name: 'Soul', s: 't', k: 0, c: [1, .74, .8], use: 'Used well, it treats nobody as a means to an end.', pair: PAIR[0] }, mind: { name: 'Mind', s: 't', k: 1, c: [.72, .95, .62], use: 'Used well, it understands before it answers.', pair: PAIR[1] }, time: { name: 'Time', s: 't', k: 2, c: [.68, .72, 1], use: 'Used well, it gives people their hours back.', pair: PAIR[2] },
  space: { name: 'Space', s: 'w', k: 0, c: [.5, .92, .92], use: 'Used well, it brings people into the same room.', pair: PAIR[0] }, reality: { name: 'Reality', s: 'w', k: 1, c: [1, .9, .55], use: 'Used well, it tells the truth, and says so when it doesn’t know.', pair: PAIR[1] }, power: { name: 'Power', s: 'w', k: 2, c: [1, .6, .42], use: 'Used well, it puts the choice in someone else’s hands.', pair: PAIR[2] } };
const ids = Object.keys(LEVEL), ways = Object.keys(WAYS), KEEP = 'atdao.balance', opened = new Set();
/* where Europe's rules apply, progress lasts only as long as the tab */
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
let store = null; try { store = /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|$)/.test(zone) ? sessionStorage : localStorage; } catch {}
try { for (const k of JSON.parse(store.getItem(KEEP) || '[]')) { const [l, w] = String(k).split(':'); if (LEVEL[l] && WAYS[w]) opened.add(l + ':' + w); } } catch {}
const keep = () => { try { opened.size ? store.setItem(KEEP, JSON.stringify([...opened])) : store.removeItem(KEEP); } catch {} window.growth?.act?.(6); document.dispatchEvent(new CustomEvent('inner:changed')); };
const has = (l, w) => opened.has(l + ':' + w), count6 = l => ways.filter(w => has(l, w)).length, full = l => count6(l) === 6, word = (l, w) => data[l][WAYS[w].s][WAYS[w].k][0], next = l => { const i = ways.indexOf(way); return [...ways.slice(i + 1), ...ways.slice(0, i + 1)].find(w => !has(l, w)); };

/* the seven shapes, as points and lines */
const S = [-1, 1], PHI = (1 + Math.sqrt(5)) / 2, cube = S.flatMap(x => S.flatMap(y => S.map(z => [x, y, z]))), tetra = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]], icosa = S.flatMap(a => S.flatMap(b => [[0,a,b*PHI],[a,b*PHI,0],[b*PHI,0,a]])),
  dodeca = cube.concat(S.flatMap(a => S.flatMap(b => [[0,a/PHI,b*PHI],[a/PHI,b*PHI,0],[b*PHI,0,a/PHI]]))), cubo = S.flatMap(a => S.flatMap(b => [[a,b,0],[a,0,b],[0,a,b]]));
const grow = () => Math.max(0, Math.min(1, window.growth?.() || 0)), times = w => ids.filter(l => has(l, w)).length;      // each kind deepens as more of it is solved and as someone keeps coming back
const wire = (pts, all) => { const p = pts.map(q => q.map(v => v / Math.hypot(...q))), d = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]), e = []; let m = 9; p.forEach((a, i) => p.slice(0, i).forEach(b => m = Math.min(m, d(a, b)))); p.forEach((a, i) => p.slice(0, i).forEach(b => { if (all || d(a, b) < m * 1.05) e.push([a, b]); })); return e; };
const torus = []; for (let k = 0; k < 16; k++) for (let i = 0; i < 24; i++) torus.push([i, i + 1].map(j => { const v = j / 24 * TAU, u = k / 16 * TAU + v, r = .66 + .34 * Math.cos(v); return [r * Math.cos(u), .34 * Math.sin(v), r * Math.sin(u)]; }));
const SHAPE = [wire(cube), wire(icosa), wire(tetra), [...wire(tetra), ...wire(tetra.map(p => p.map(v => -v)))], wire(dodeca), [...wire(cubo, true)], torus];

/* a shape in pieces: every piece is slid along one hidden line of sight, so it only looks whole when you look along that line */
const view = (yaw, pitch) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch); return { on: ([x, y, z]) => { const X = x * a - z * b, Z = x * b + z * a; return [X, y * c - Z * d, y * d + Z * c]; }, eye: [b * c, d, a * c] }; };
const split = (edges, n) => edges.flatMap(([a, b]) => Array.from({ length: n }, (_, i) => [i / n, (i + 1) / n].map(t => a.map((v, x) => v + (b[x] - v) * t))));
let sp = null; const LIM = 1.25, NEAR = .99;
function scatter() {
  const yaw = Math.random() * TAU, pitch = (Math.random() - .5) * 1.5, eye = view(yaw, pitch).eye, slide = (es, d) => es.map(e => ({ e, d, t: (Math.random() < .5 ? -1 : 1) * (.35 + .6 * Math.random()) }));
  const whole3 = id === 'aventi' ? SHAPE[6].filter((_, i) => (i / 24 | 0) % 2 === 0) : SHAPE[ids.indexOf(id)];
  sp = { yaw0: yaw, pitch0: pitch, eye, bits: slide(split(whole3, whole3.length > 40 ? 1 : whole3.length > 20 ? 2 : 3), eye), v: 0, w: 0, false: false };
  if (r.space === 'decoy') { const y2 = yaw + 1.1 + Math.random() * .9, p2 = -pitch * .6, e2 = view(y2, p2).eye; sp.eye2 = e2; sp.bits.push(...slide(split(SHAPE[id === 'giving-back' ? 2 : 0], id === 'giving-back' ? 3 : 2), e2).map(b => ({ ...b, other: true }))); }
  do { sp.yaw = Math.random() * TAU; sp.pitch = (Math.random() - .5) * 1.6; } while (facing(sp.eye) > .8);
}
const facing = e => { const q = view(sp.yaw, sp.pitch).eye; return Math.abs(q[0] * e[0] + q[1] * e[1] + q[2] * e[2]); };
function turn(dx, dy, fast = 0) {
  if (!sp || done) return; if (r.space === 'gentle' && fast > 1.1) { sp.v -= dx * .09; sp.w -= dy * .05; if (!sp.said) { sp.said = true; say.textContent = 'It pulls away.'; } return; }
  sp.yaw += dx; sp.pitch = Math.max(-LIM, Math.min(LIM, sp.pitch + dy)); look(); }
function look() {
  const f = facing(sp.eye), deg = Math.acos(Math.min(1, f)) * 57.3; if (f > NEAR + .003 + .003 * Math.min(1, level / 6)) return solve(); { const n = Math.floor((90 - deg) / 11); if (n !== tier) { if (tier >= 0) tone(NOTE[0] * [1, 9/8, 5/4, 3/2, 5/3, 2, 9/4, 5/2, 3][Math.max(0, n)], .9, .035); tier = n; } }      // it sings higher as you get closer

  const wrong = sp.eye2 && facing(sp.eye2) > NEAR; if (wrong && !sp.false) { buzz(12); tone(NOTE[0] * 1.06, 1); } sp.false = wrong;
  const n = wrong ? (id === 'giving-back' ? 'A pyramid' : 'A cube') + '. Beautiful, and not the one you touched.' : deg < 14 ? 'Nearly whole.' : deg < 32 ? 'Closer.' : ''; if (say.textContent !== n) { if (n === 'Nearly whole.') { buzz(8); tone(NOTE[2], .8, .05); } say.textContent = n; } }

/* ---------- the room ---------- */
const box = el('dialog', { id: 'inner' }), cv = el('canvas'), g = cv.getContext('2d'), clue = el('p', { className: 'clue' }), goal = el('p', { className: 'goal' }), say = el('p', { className: 'say' }), keys = el('div', { className: 'keys' }), stage = el('div', { className: 'stage' }, cv, keys), low = el('div', { className: 'low' }), shut = el('button', { type: 'button', className: 'shut', textContent: 'Leave', onclick: () => box.close() }), tell = el('div', { className: 'tell' });
cv.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status'); box.append(shut, el('div', {}, clue, goal), stage, say, low, tell); document.body.append(box);
let level = 0, tier = -1, id, r, way = 'power', at, show, done, t0, nudges, last, raf = 0, size = 300, glow = -1, calmT = 0, over = -1, hue = '#fff', lit = 0;
const wrap = v => (v % N + N) % N, home = s => s.every(v => wrap(v) === 0);
const TURNS = [['left', -.1, 0], ['right', .1, 0], ['up', 0, -.1], ['down', 0, .1]], moves = () => Array.from({ length: r.n + (r.core ? 1 : 0) }, (_, k) => k - (r.core ? 1 : 0));
function shuffle() { do { at = Array(r.n).fill(0); if (r.calm) at = at.map(() => 1 + Math.random() * 3 | 0); else for (let k = 0; k < 12; k++) { const m = moves(), d = r.press(m[Math.random() * m.length | 0], r.n); at = at.map((v, i) => wrap(v + d[i])); } } while (path().length < (r.calm ? 0 : 3)); show = at.slice(); }
function path() {                                                 // the shortest way home, for a nudge
  if (r.calm) return []; const key = s => s.map(wrap).join(), q = [[at.map(wrap), []]], seen = new Set([key(at)]);
  while (q.length) { const [s, p] = q.shift(); if (home(s)) return p; for (const m of moves()) { const d = r.press(m, r.n), n = s.map((v, i) => wrap(v + d[i])), k = key(n); if (!seen.has(k)) { seen.add(k); q.push([n, [...p, m]]); } } }
  return []; }
const count = () => at.filter(v => wrap(v) === 0).length;
const pairs = l => el('ul', { className: 'six' }, ...[0, 1, 2].map(k => { const two = ['t', 'w'].map(s => ways.find(w => WAYS[w].s === s && WAYS[w].k === k)), n = el('li', { textContent: PAIR[k] }); ['--l', '--m'].forEach((v, i) => n.style.setProperty(v, has(l, two[i]) ? css(WAYS[two[i]].c) : '#ffffff2e')); return n; }));
const start = (which, from) => { id = which; hue = getComputedStyle(document.getElementById(id)).getPropertyValue('--c').trim() || '#fff'; box.style.setProperty('--c', hue); if (from) { box.style.setProperty('--ox', from.x + 'px'); box.style.setProperty('--oy', from.y + 'px'); } box.className = ''; hear(); };
function open(which, from) {                                      // the inner shape: only once its six are solved
  if (!full(which)) return false; start(which, from); box.setAttribute('aria-label', 'The inner shape of ' + name(id)); r = { n: 0 }; at = show = []; sp = null; keys.replaceChildren(); low.replaceChildren(); goal.textContent = clue.textContent = say.textContent = ''; box.classList.add('open'); t0 = last = performance.now(); done = t0; if (!box.open) box.showModal(); fit(); tick(); chord(8); setTimeout(reveal, still() ? 200 : 2300); return true; }
function play(which, w, from) {
  way = w; start(which, from); r = kind(id, w); const deep = times(w) + grow() * 3; if (r.more && deep >= 3) r = { ...r, n: r.more }; level = deep; box.setAttribute('aria-label', 'The way of ' + WAYS[w].name + ', ' + word(id, w) + ', ' + name(id)); done = 0; sp = null; r.space ? scatter() : shuffle(); nudges = 0; glow = -1; calmT = 0; t0 = last = performance.now(); clue.textContent = r.clue[Math.min(2, level / 2 | 0)]; goal.textContent = level < 2 ? r.space ? 'Make the shape whole.' : r.calm ? 'Let every ring come to rest.' : 'Join the light, from the edge to the shape.' : ''; tier = -1; pull = null; say.textContent = ''; tell.replaceChildren(); { const k = window.stars?.knows(r.core ? 'give' : w); if (k) say.textContent = `The star of ${stars.named(k)} told you: ${r.rule}`; }
  keys.replaceChildren(...(r.space ? TURNS.map(([n, x, y]) => el('button', { type: 'button', textContent: 'Turn it ' + n, onclick: () => turn(x, y) })) : []), ...(r.space ? [] : moves()).map(i => { const b = el('button', { type: 'button', textContent: i < 0 ? 'Touch the shape' : 'Turn ring ' + (i + 1), onclick: () => press(i) }); b.onfocus = () => { if (b.matches(':focus-visible')) over = i; }; b.onblur = () => over = -1; return b; }));
  low.replaceChildren(el('button', { type: 'button', textContent: 'A nudge', onclick: nudge })); if (!box.open) box.showModal(); fit(); tick();
}
const name = k => document.getElementById('h-' + k)?.textContent || k;
function press(i, back) {
  if (done || r.space) return; glow = -1;
  if (r.calm) { at = at.map(v => v + 1 + (Math.random() * 2 | 0)); if (home(at)) at[0]++; calmT = 0; buzz([8, 40, 8]); tone(NOTE[0] / 2, .6); say.textContent = 'It stirs.'; return; }
  if (i < 0 && !r.core) { say.textContent = 'Not from here. Not yet.'; return; }
  const d = r.press(i, r.n); at = at.map((v, k) => v + (d[k] === 3 ? -1 : d[k]) * (back ? -1 : 1)); buzz(12); d.forEach((m, k) => m && tone(NOTE[k] * (wrap(at[k]) ? 1 : 2), wrap(at[k]) ? .7 : 1.6, .07, k * .05)); status();
}
function status() { if (home(at)) return solve(); const n = count(); say.textContent = n ? `${n} of ${r.n} rings in line` : ''; }
function nudge() {
  nudges++; if (r.space) { say.textContent = nudges === 1 ? window.stars ? stars.book(way) : 'Turn it. It’s only broken from here.' : nudges === 2 ? r.rule : 'It turns a little of the way for you.'; if (nudges > 2) sp.help = .5; return; }
  if (nudges === 1 && window.stars) say.textContent = stars.book(r.core ? 'give' : way); else if (nudges === 1) say.textContent = 'The light wants to run unbroken, from the edge to the shape.'; else if (nudges === 2) say.textContent = r.rule;
  else if (r.calm) say.textContent = 'Hands off. Breathe out.'; else { glow = path()[0]; say.textContent = glow < 0 ? 'Touch the shape at the center.' : ['The inner ring is glowing. Turn it.', 'The middle ring is glowing. Turn it.', 'The outer ring is glowing. Turn it.'][glow]; } }
const chord = n => [1, 1.5, 2, 2.5, 3, 3.75, 4, 5].slice(0, n).forEach((k, i) => tone(NOTE[0] * k, 3.4, .05, i * .16));
function solve() { opened.add(id + ':' + way); keep(); window.light?.(ids.indexOf(id)); buzz([14, 60, 14, 60, 40]); chord(2 + count6(id)); done = performance.now(); say.textContent = ''; box.classList.add('open'); setTimeout(solved, still() ? 200 : 2300); }
const b = (t, f, c = '') => el('button', { type: 'button', textContent: t, onclick: f, className: c }), six = l => { const s = el('span', { className: 'dots' }, ...ways.map(w => { const i = el('i'); i.style.setProperty('--c', css(WAYS[w].c)); if (has(l, w)) i.className = 'on'; return i; })); s.setAttribute('aria-hidden', 'true'); return s; };
/* keeping progress by phone number is only offered once something major has opened */
const carry = () => el('div', { className: 'carry' }, el('b', { textContent: 'You have opened something worth keeping.' }), 'Soon you can take it to your other devices with your phone number. Until then it stays in this browser.');
function solved() {                                               // one point, opened
  if (!box.open || !done) return; const W = WAYS[way], [wd, line] = data[id][W.s][W.k], n = count6(id), to = next(id), h = el('h2', { tabIndex: -1, textContent: wd }), p = el('p', { className: 'wakes' }, el('b', { textContent: 'The way of ' + W.name + ' is open here. ' }), W.use + ' ' + W.pair); p.style.setProperty('--l', css(W.c));
  tell.replaceChildren(h, el('p', { className: 'big', textContent: line }), p, el('p', { className: 'left' }, six(id), n < 6 ? ` ${n} of 6 points solved on ${name(id)}.` : ` All six are in balance. The inner shape of ${name(id)} is awake.`),
    el('div', { className: 'row' }, to ? b(`Next: ${WAYS[to].name}, ${word(id, to)}`, () => play(id, to), 'go') : b('Open the inner shape', () => open(id), 'go'), b('Back to the star', () => box.close())));
  box.classList.add('told'); h.focus({ preventScroll: true }); box.scrollTop = 0; }
function reveal() {                                               // the inner shape, opened
  if (!box.open || !done) return; const d = data[id], L = LEVEL[id], list = a => a.map(x => x[0]).join(', '), h = el('h2', { tabIndex: -1, textContent: 'The inner nature of ' + name(id) });
  tell.replaceChildren(h, el('p', { className: 'big', textContent: L.text }),
    el('ol', { className: 'span' }, el('li', {}, el('span', { textContent: 'What the world sees' }), el('b', { textContent: list(d.w) })), el('li', {}, el('span', { textContent: 'What it is, when it’s true' }), el('b', { textContent: list(d.t) })), el('li', {}, el('span', { textContent: 'What it is, all the way in' }), el('b', { textContent: L.facet[0].toUpperCase() + L.facet.slice(1) }))),
    carry(), ...(id === 'connectome' ? [names()] : []), el('p', { className: 'left' }, seven(), ` ${ids.filter(full).length} of 7 stars are open.` + (!window.center ? '' : ids.every(full) ? ' One last question is ready.' : ' One last question waits for all seven.')), ...(window.center?.ready() ? [el('div', { className: 'row' }, b(center.done() ? 'Return to the center' : 'Answer the last question', () => { box.close(); center.open(); }, 'go'))] : []),
    el('div', { className: 'row' }, b('Go all the way in', whole, 'go'), b('Back to the star', () => box.close())));
  box.classList.add('told'); h.focus({ preventScroll: true }); box.scrollTop = 0; }
const css = c => `rgb(${c.map(v => v * 255 | 0)})`;
const seven = () => { const s = el('span', { className: 'dots' }, ...ids.map(k => { const i = el('i'); i.style.setProperty('--c', getComputedStyle(document.getElementById(k)).getPropertyValue('--c')); if (full(k)) i.className = 'on'; return i; })); s.setAttribute('aria-hidden', 'true'); return s; };
const names = () => el('p', { className: 'names', textContent: document.querySelector('.names')?.textContent || '' });
const ASK = ['Who did you walk past today?', 'Whose day could you feel, if you slowed down?', 'What is it like to be the person you find hardest?', 'What does someone near you already know that you don’t?', 'What small thing could you do before tonight?', 'What would you say to yourself, if you were your friend?', 'Who would be glad if you simply came over?'];
let ask = Math.random() * 7 | 0;
function whole() {
  const h = el('h2', { tabIndex: -1, textContent: 'True Compassion' }), q = el('p', { className: 'big' }, ASK[ask]), again = el('button', { type: 'button', className: 'go', textContent: 'Ask me another', onclick: () => { ask = (ask + 1) % 7; q.textContent = ASK[ask]; } });
  q.setAttribute('aria-live', 'polite');
  tell.replaceChildren(h, el('p', { textContent: 'To notice, to feel, to imagine, to understand, to help, to include yourself, and to be there. Seven shapes, one thing. Nobody finishes it, and you can start anywhere.' }), el('h3', { textContent: 'True Balance' }), pairs(id),
    el('p', { className: 'tao' }, '“The Tao produced One; One produced Two; Two produced Three; Three produced All things.” Tao means the way. We read it here as one center, two pyramids and three pairs. The Tao Te Ching names three treasures, and the first is gentleness, often translated as compassion.', el('small', { textContent: 'Tao Te Ching 42 and 67, translated by James Legge' })), q,
    el('div', { className: 'row' }, again, el('button', { type: 'button', textContent: 'Go and find out', onclick: () => box.close() }), b('Begin again from nothing', e => { if (e.target.dataset.sure) { opened.clear(); keep(); box.close(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Press again to clear every star'; } })));
  box.classList.add('told', 'whole'); h.focus({ preventScroll: true }); }

/* ---------- feel: a soft note for each ring, a chord when the light mends, and a light buzz on phones that have one. Sound stays off until asked for ---------- */
const NOTE = [220, 277.18, 329.63, 440];
function tone(f, long = .9, loud = .09, wait = 0) { window.senses?.note?.(f, loud, 0, wait, long); }
const buzz = p => { if (!still()) try { navigator.vibrate?.(p); } catch {} };
const main = document.querySelector('[data-sound]'), ear = el('button', { type: 'button', className: 'shut hush', onclick: () => { main?.click(); hear(); tone(NOTE[0]); } }), hear = () => { const sound = !!window.senses?.sound?.(); ear.textContent = sound ? 'Sound off' : 'Sound on'; ear.setAttribute('aria-label', sound ? 'Turn sound off' : 'Turn sound on'); ear.hidden = !main || main.hidden; }; box.append(ear);

/* ---------- drawing ---------- */
const IN = .25, band = () => (1 - IN) / r.n;
function fit() { const w = stage.clientWidth, h = stage.clientHeight; size = Math.min(w, h); const d = Math.min(devicePixelRatio || 1, 2); cv.width = cv.height = size * d; cv.style.width = cv.style.height = size + 'px'; g.setTransform(d, 0, 0, d, 0, 0); }
const bend = (f, k) => (.9 + .12 * k) * Math.sin(f * (2.4 + k * .35)) + .35 * Math.sin(f * 7 + k);      // how a stream winds on its way in; different on each level
function drawSpace(now) {
  const c = size / 2, calm = still(), p = done ? Math.min(1, (now - done) / (calm ? 1 : 2200)) : 0, R0 = c * (.5 + .1 * p), V = view(sp.yaw, sp.pitch), join = 1 - Math.min(1, p * 3), f = Math.max(0, (facing(sp.eye) - .6) / .4), big = 1 + p * p * p * 8;
  g.clearRect(0, 0, size, size); g.save(); g.translate(c, c); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  g.globalAlpha = .18 + .3 * f * (1 - p); g.strokeStyle = hue; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, (c - 6) * (1 + p * p), 0, TAU); g.stroke();
  const L = sp.bits.map(b => { const q = b.e.map(a => V.on(a.map((v, i) => v + b.d[i] * b.t * join))); return { b, q, z: (q[0][2] + q[1][2]) / 2 }; });
  for (const { b, q, z } of L) { const fade = b.other ? 1 - Math.min(1, p * 2.4) : 1 - p * p * .9, lit = Math.max(.35, Math.min(1, .72 + z * .28));
    for (const [w, a, col] of [[11, .1, hue], [4.5, .32, hue], [1.9, .95, '#fff6e6']]) { g.globalAlpha = Math.min(1, a * lit * fade * (.8 + .5 * f)); g.strokeStyle = col; g.lineWidth = w * (.75 + .35 * lit); g.beginPath(); g.moveTo(q[0][0] * R0 * big, -q[0][1] * R0 * big); g.lineTo(q[1][0] * R0 * big, -q[1][1] * R0 * big); g.stroke(); } }
  if (p) { const q = g.createRadialGradient(0, 0, 0, 0, 0, c); q.addColorStop(0, '#fff6e6'); q.addColorStop(1, 'transparent'); g.globalAlpha = .7 * Math.sin(p * Math.PI); g.fillStyle = q; g.fillRect(-c, -c, size, size); }
  g.restore();
}
function drift(dt) {                                              // a throw runs on a little; a nudge turns it part of the way
  if (Math.abs(sp.v) + Math.abs(sp.w) > 1e-4 && !still()) { sp.yaw += sp.v; sp.pitch = Math.max(-LIM, Math.min(LIM, sp.pitch + sp.w)); sp.v *= Math.exp(-dt * 3); sp.w *= Math.exp(-dt * 3); if (!pull) look(); } else if (still()) sp.v = sp.w = 0;
  if (sp.help > 0 && !done) { const [x, y] = need(), k = Math.min(1, dt * 1.6); sp.help -= dt; sp.yaw += x * k; sp.pitch += y * k; look(); } }
function need() { let x = (sp.yaw0 - sp.yaw) % TAU; if (x > Math.PI) x -= TAU; if (x < -Math.PI) x += TAU; return [x, sp.pitch0 - sp.pitch]; }
function draw(now) { if (r.space) return drawSpace(now);
  const c = size / 2, Rm = c - 6, k = ids.indexOf(id), t = (now - t0) / 1000, calm = still(), p = done ? Math.min(1, (now - done) / (calm ? 1 : 2200)) : 0, near = r.n ? count() / r.n : 1; g.clearRect(0, 0, size, size); g.save(); g.translate(c, c); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const spin = calm ? 0 : .05 * Math.sin(t * .5), w = band();
  for (let i = 0; i < r.n; i++) {
    const a = show[i] * TAU / 12 + spin, out = 1 + p * p * (1.2 + i * .5), r0 = IN + w * i, hot = i === over || i === glow, ok = wrap(at[i]) === 0;
    g.save(); g.rotate(a); g.scale(out, out); const fade = 1 - p * p;
    if (hot) { g.globalAlpha = .13 * fade; g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(0, 0, (r0 + w) * Rm, 0, TAU); g.arc(0, 0, r0 * Rm, 0, TAU, true); g.fill(); }
    for (const [wid, al, off, col] of [[13, .12, 0, hue], [5, .4, 0, hue], [1.8, .95, 0, '#fff6e6'], [1.1, .4, .5, hue], [1.1, .4, -.5, hue]]) for (let s = 0; s < 3; s++) {
      g.globalAlpha = al * fade * (.75 + .25 * near) * (done ? 1 + .6 * Math.sin(p * Math.PI) : 1); g.strokeStyle = col; g.lineWidth = wid * (hot ? 1.3 : 1); g.beginPath();
      for (let q = 0; q <= 14; q++) { const f = r0 + w * (.035 + .93 * q / 14), th = s * TAU / 3 + bend(f, k) + off * (1.1 - f) - Math.PI / 2; g[q ? 'lineTo' : 'moveTo'](f * Rm * Math.cos(th), f * Rm * Math.sin(th)); } g.stroke(); }
    g.restore(); g.globalAlpha = (ok ? .55 : .2) * fade; g.strokeStyle = hue; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, (r0 + w) * Rm * out, 0, TAU); g.stroke();
  }
  const sz = Rm * IN * (.74 + (over === -1 && hover ? .12 : 0) + .05 * near) * (1 + (calm ? 0 : .03 * Math.sin(t * 1.6))) * (1 + p * p * p * 9), A = t * (calm ? 0 : .35 + .5 * p) + .5, B = .5 + t * (calm ? 0 : .17), ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B);
  const pt = ([x, y, z]) => { [x, z] = [x * ca - z * sa, x * sa + z * ca]; [y, z] = [y * cb - z * sb, y * sb + z * cb]; const m = 3.2 / (3.2 + z); return [x * m * sz, y * m * sz]; }, lines = SHAPE[k].map(e => e.map(pt));
  for (const [wd, al, col] of [[6, k > 4 ? .05 : .13, hue], [1.3, k > 4 ? .5 : .9, '#fff6e6']]) { g.globalAlpha = al * (1 - p * p * .85) * (glow === -1 && nudges > 2 && r.core && path()[0] === -1 ? 1.4 : 1); g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); for (const [a, b] of lines) { g.moveTo(...a); g.lineTo(...b); } g.stroke(); }
  if (p) { const q = g.createRadialGradient(0, 0, 0, 0, 0, c); q.addColorStop(0, '#fff6e6'); q.addColorStop(1, 'transparent'); g.globalAlpha = .4 * Math.sin(p * Math.PI); g.fillStyle = q; g.fillRect(-c, -c, size, size); }
  g.restore();
}
function tick() {
  cancelAnimationFrame(raf); if (!box.open) return; const now = performance.now(), real = Math.min(1, (now - last) / 1000), dt = Math.min(.05, real); last = now;
  if (!r.space) show = show.map((v, i) => still() ? at[i] : v + (at[i] - v) * (1 - Math.exp(-dt * 8)));
  if (sp && !done) drift(dt);
  if (r.calm && !done) { calmT += real; if (calmT > 3) { calmT = 1.2; const i = at.findIndex(v => wrap(v)); if (i >= 0) { at[i] += wrap(at[i]) === 3 ? 1 : -1; say.textContent = ''; } if (home(at)) solve(); } }
  if (!box.classList.contains('told')) draw(now); raf = requestAnimationFrame(tick);
}
let hover = false; const where = e => { const b = cv.getBoundingClientRect(), d = Math.hypot(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2) / (size / 2 - 6); return d < IN ? -1 : d > 1.04 ? null : Math.min(r.n - 1, (d - IN) / band() | 0); };
cv.addEventListener('pointermove', e => { if (r.space) { cv.style.cursor = pull ? 'grabbing' : 'grab'; return; } const w = where(e); hover = w === -1; over = w ?? -1; cv.style.cursor = w === null ? '' : 'pointer'; }); cv.addEventListener('pointerleave', () => { hover = false; over = -1; });
let pull = null, slid = 0; const turnOf = e => { const b = cv.getBoundingClientRect(); return Math.atan2(e.clientY - b.y - b.height / 2, e.clientX - b.x - b.width / 2); };      // drag a ring round, either way
cv.addEventListener('pointerdown', e => { slid = 0; if (r.space) { pull = { x: e.clientX, y: e.clientY, t: performance.now() }; if (sp) sp.v = sp.w = 0; try { cv.setPointerCapture(e.pointerId); } catch {} return; } const w = where(e); if (w === null || w < 0) return; pull = { i: w, a: turnOf(e), sum: 0 }; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointermove', e => { if (!pull) return; if (r.space) { const n = performance.now(), dx = e.clientX - pull.x, dy = e.clientY - pull.y, sp2 = Math.hypot(dx, dy) / Math.max(8, n - pull.t); pull.x = e.clientX; pull.y = e.clientY; pull.t = n; turn(-dx / size * 2.6, dy / size * 2.6, sp2); return; } const a = turnOf(e); let d = a - pull.a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; pull.a = a; pull.sum += d; if (Math.abs(pull.sum) > TAU / 14) { slid = 1; press(pull.i, pull.sum < 0); pull.sum -= Math.sign(pull.sum) * TAU / 12; } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => pull = null);
cv.addEventListener('click', e => { if (r.space) return; if (slid) { slid = 0; return; } const w = where(e); if (w !== null) press(w); if (e.pointerType === 'touch') { over = -1; hover = false; } });
box.addEventListener('close', () => { if (box.open) return; cancelAnimationFrame(raf); done = 0; document.dispatchEvent(new CustomEvent('inner:closed')); }); addEventListener('resize', () => { if (box.open) { fit(); draw(performance.now()); } });
window.inner = { WAYS, css, has, full, count6, play, open, woke: () => opened.size / 42, next: l => ways.find(w => !has(l, w)), _: { store, LEVEL, KIND, GIVE, SHAPE, ids, name, chord, tone, carry, hueOf: k => getComputedStyle(document.getElementById(k)).getPropertyValue('--c').trim() || '#fff', opened, keep, get at() { return at; }, path: () => path(), need: () => need(), space: () => !!r.space, size: () => size } };
})();
