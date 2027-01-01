/* One major star and seven hidden minor ones. The seven are the story's sparks, one on each level. Opening one is a flight through its element,
   then a small sky to read: the stars differ in one way only, and touching them in the right order joins them. Each gives a hint for one kind of
   challenge on the star tetrahedra, then tells its chapter. The major star, on the first screen, is the map of the seven, and a last riddle once all are found.
   Every star is a real button that says how it differs, so nobody needs to see or hear it. Kept in this browser only. */
(() => {
if (!window.inner) return;
/* hints told as small parables, each beside a line from an old book that meets it on one idea, by kind of challenge. The parables are our own.
   Every book line was checked against its source and comes from a public-domain translation. Add a book or a parable: put another entry in the list. */
const LINES = {
 power: [{ tale: 'A girl pulled at a knot all morning, and it only grew tighter. Her grandmother warmed the rope in her hands, then let it go slack. “It was holding on,” she said, “because you were.”', book: ['The softest thing in the world dashes against and overcomes the hardest.', 'Tao Te Ching 43, translated by James Legge'] }],
 soul: [{ tale: 'Two neighbours shared one rope at the well. Whenever one pulled a bucket up, the other’s went down, and each thought the other was angry. One evening they both came at the same hour, and laughed until dark.', book: ['All things are implicated with one another, and the bond is holy.', 'Marcus Aurelius, Meditations VII, translated by George Long'] }],
 reality: [{ tale: 'An innkeeper painted a window on a wall, and for years the guests praised the view. Then a child asked why it was always noon out there. They moved the cupboard and found the real window. It was raining, and it was beautiful.', book: ['The truth would be literally nothing but the shadows of the images.', 'Plato, Republic VII, translated by Benjamin Jowett'] }],
 mind: [{ tale: 'The garden gate would not open for the strongest man in the village. A stranger sat down beside it and asked the children what it leaned on. They showed her two stones. She never touched the gate.', book: ['I will be afflicted that I do not know men.', 'Confucius, Analects I, translated by James Legge'] }],
 space: [{ tale: 'A village wanted to see the star its founder had promised. They moved their lamps every night and blamed each other. A shepherd, lost on the far hill, looked back at their scattered lights and saw it, whole.', book: ['Men are disturbed not by things, but by the views which they take of things.', 'Epictetus, Enchiridion V, translated by T. W. Higginson'] }],
 time: [{ tale: 'A boy dropped a ring in the pond and stirred the mud to find it. The more he looked, the darker the water got. So he gave up and ate his bread. When he glanced down again, there it was.', book: ['Let it be still, and it will gradually become clear.', 'Tao Te Ching 15, translated by James Legge'] }],
 give: [{ tale: 'Every winter the village danced in a ring to keep warm, faster each year. A small girl got dizzy and sat down in the middle, where she found a hearth nobody had lit. It took one match.', book: ['It is on the empty space (for the axle), that the use of the wheel depends.', 'Tao Te Ching 11, translated by James Legge'] }],
 major: [{ tale: 'A woman drew the finest map of the mountain anyone had seen. She could name every stone. One morning a child asked her what it smelled like up there. She put down her pen and went to look for her boots.', book: ['No longer talk at all about the kind of man that a good man ought to be, but be such.', 'Marcus Aurelius, Meditations X, translated by George Long'] }] };

/* seven openings, drawn here from nothing, in the spirit of three films: matter lifting and reassembling, a mind lacing itself together, falling
   letters, a stopped moment seen from every side, dividing cells, strands of light. No picture, sign, music or logo from any film is used */
const FX = (() => {
const TAU = Math.PI * 2, rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, ease = k => (k = Math.max(0, Math.min(1, k))) * k * (3 - 2 * k);
/* the letters that fall all spell one word, compassion, as seven languages write it */
const WORDS = ['compassion', 'करुणा', '慈悲', 'رحمة', 'רחמים', 'συμπόνια', 'misericordia'].map(w => window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(w)].map(s => s.segment) : [...w]), dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const on = ({ pt }, lines, i) => { const [a, b] = lines[i % lines.length], f = rnd(i, 9); return pt(a.map((v, x) => v + (b[x] - v) * f)); };
const F = {
 lift({ g, W, H, hue, e, D, lines, pt }, back) {                    // soil rises grain by grain and becomes the shape; backwards, the shape lets go
  for (let i = 0; i < 900; i++) { const k0 = ease((e / D - .05 - .4 * rnd(i)) / .5), k = back ? 1 - k0 : k0, [tx, ty] = on({ pt }, lines, i), sx = back ? W / 2 + (rnd(i, 2) - .5) * W * 1.3 : W * rnd(i, 2), sy = back ? H / 2 + (rnd(i, 3) - .5) * H * 1.3 : H * (1.02 - .1 * rnd(i, 3)), w = Math.sin(k * Math.PI) * 60, x = sx + (tx - sx) * k + Math.sin(e * 2 + i) * w, y = sy + (ty - sy) * k + Math.cos(e * 1.7 + i * 2) * w * .5;
   g.globalAlpha = .25 + .65 * k; g.fillStyle = i % 4 ? hue : '#fff6e6'; dot(g, x, y, .8 + 1.1 * rnd(i, 5)); } },
 cells({ g, W, H, hue, e, D }) {                                   // one becomes two, two become four
  const R0 = Math.min(W, H) * .2, n = Math.min(6.999, e / D * 7.4), gen = Math.floor(n), f = ease((n - gen) * 1.5); let list = [[W / 2, H / 2, R0]];
  for (let k = 0; k <= gen; k++) { const s = k < gen ? 1 : f; list = list.flatMap(([x, y, r], i) => { const a = k * 1.25 + rnd(i, k) * 1.3, d = r * .86 * s, q = r * (1 - .25 * s); return s > .02 ? [[x + Math.cos(a) * d, y + Math.sin(a) * d, q], [x - Math.cos(a) * d, y - Math.sin(a) * d, q]] : [[x, y, r]]; }); }
  g.fillStyle = hue; for (const [x, y, r] of list) { const b = 1 + .05 * Math.sin(e * 3 + x); g.globalAlpha = .07; dot(g, x, y, r * b); g.globalAlpha = .5; g.strokeStyle = hue; g.lineWidth = 1.2; g.stroke(); g.globalAlpha = .7; dot(g, x, y, Math.max(1, r * .1)); } },
 letters({ g, W, H, hue, e, D }) {                                 // they fall, slow down, and hang still
  const w = 24, cols = Math.ceil(W / w), slow = D * .62, t = e < slow ? e : slow + (1 - Math.exp(-(e - slow) * 2.2)) / 2.2; g.font = '18px system-ui,sans-serif'; g.textAlign = 'center';
  for (let c = 0; c < cols; c++) { const word = WORDS[c % 7], v = 190 + 210 * rnd(c), head = (t * v + rnd(c, 2) * H * 1.6) % (H * 1.5) - H * .1; for (let j = 0; j < 16; j++) { const y = Math.floor((head - j * 25) / 25) * 25; if (y < 0 || y > H) continue; g.globalAlpha = j ? .62 * (1 - j / 16) : .95; g.fillStyle = j ? hue : '#fff6e6'; g.fillText(word[((y / 25 | 0) + c) % word.length], c * w + w / 2, y); } } },
 web({ g, W, H, hue, e, D }) {                                     // one thought reaches the next, outward from the middle
  const P = Array.from({ length: 110 }, (_, i) => { const a = i * 2.39996, q = Math.sqrt(i / 110) * .62; return [W / 2 + Math.cos(a) * q * W * .95 + 9 * Math.sin(e + i), H / 2 + Math.sin(a) * q * H * .95 + 9 * Math.cos(e * .8 + i), i / 110]; }), far = e / D * 1.35;
  for (let i = 0; i < 110; i++) { const p = P[i], k = ease((far - p[2]) * 5); if (!k) continue; for (const s of [1, 5, 8, 13]) { const q = P[i - s]; if (!q) continue; g.globalAlpha = .34 * k; g.strokeStyle = hue; g.lineWidth = 1; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k); g.stroke(); const r = (e * .9 + rnd(i, s)) % 1; g.globalAlpha = .9 * k; g.fillStyle = '#fff6e6'; dot(g, q[0] + (p[0] - q[0]) * r * k, q[1] + (p[1] - q[1]) * r * k, 1.3); } g.globalAlpha = k; g.fillStyle = hue; dot(g, p[0], p[1], 2.8); } },
 stop({ g, W, H, hue, e, D }) {                                    // a burst, held still, while you walk round it
  const a = D * .2, b = D * .78, s = e < a ? 1 - (1 - e / a) ** 3 : 1 + (e > b ? (e - b) * 1.5 : 0) + .02 * (e - a), T = ease((e - a * .7) / (b - a * .7)) * TAU * .8, c = Math.cos(T), n = Math.sin(T), m = Math.min(W, H) * .62;
  for (let i = 0; i < 420; i++) { const u = rnd(i) * 2 - 1, v = rnd(i, 2) * TAU, q = Math.sqrt(1 - u * u), r = .35 + .65 * rnd(i, 3), X = q * Math.cos(v) * r, Y = u * r, Z = q * Math.sin(v) * r, at = k => { const x = X * k * c - Z * k * n, z = X * k * n + Z * k * c, h = 2.1 / Math.max(.25, 2.1 + z); return [W / 2 + x * h * m, H / 2 + Y * k * h * m, h]; }, p = at(s), o = at(s * .86); g.globalAlpha = Math.min(1, .3 * p[2] * p[2]); g.strokeStyle = i % 3 ? hue : '#fff6e6'; g.lineWidth = 1.5 * p[2]; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(p[0], p[1]); g.stroke(); } 
  for (const k of [.45, .72, 1]) { g.globalAlpha = .16; g.strokeStyle = hue; g.lineWidth = 1; g.beginPath(); g.ellipse(W / 2, H / 2, m * k * s, m * k * s * (.16 + .1 * Math.sin(T)), T * .2, 0, TAU); g.stroke(); } },
 strands({ g, W, H, hue, e, D }) {                                 // everything alive sends a thread of light upward
  const n = Math.min(70, W / 11); for (let i = 0; i < n; i++) { const x = W * (i + .5) / n, k = ease((e / D - .35 * rnd(i)) / .55), top = H * (1 - k * 1.1), lean = (W / 2 - x) * .55; for (const [w, a, c] of [[5, .06, hue], [1.1, .5, hue]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let j = 0; j <= 14; j++) { const y = H + (top - H) * j / 14, f = 1 - y / H; g[j ? 'lineTo' : 'moveTo'](x + lean * f * f + Math.sin(e * 1.6 + i + f * 7) * 11 * f, y); } g.stroke(); }
   const r = (e * (.35 + .4 * rnd(i, 4)) + rnd(i, 5)) % 1 * k, f = r * 1.1; g.globalAlpha = .9; g.fillStyle = '#fff6e6'; dot(g, x + lean * f * f + Math.sin(e * 1.6 + i + f * 7) * 11 * f, H * (1 - f), 1.7); } },
 settle(o) { F.lift(o, true); } };
return { F, of: { 'giving-back': ['lift'], vitality: ['cells'], 'creative-works': ['letters'], connectome: ['web'], eviva: ['stop'], ivive: ['strands'], aventi: ['settle'], major: ['letters', 'web', 'stop'] } };
})();

const { store, LEVEL, KIND, GIVE, SHAPE, ids, name, hueOf, chord, tone } = inner._, TAU = Math.PI * 2, KEY = 'atdao.stars', el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; };
const grow = () => Math.max(0, Math.min(1, window.growth?.() || 0)), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches || !!window.field?.still?.();
const found = new Set(); try { for (const k of JSON.parse(store.getItem(KEY) || '[]')) if (ids.includes(k) || k === 'major' || k === 'center') found.add(k); } catch {}
const keep = () => { try { store.setItem(KEY, JSON.stringify([...found])); } catch {} window.growth?.act?.(8); paint(); window.stars?._.painted?.(); };
/* what each sky hides: how its stars differ, lowest first. `way` is the challenge its hint is for */
const SKY = {
 'giving-back': { el: 'Earth', way: 'power', clue: 'Begin with the one who has least.', rule: 'They differ in brightness. Go from the dimmest to the brightest.', say: 'brightness', where: 'Look where things are given away.' },
 'vitality': { el: 'Water', way: 'soul', clue: 'Follow the slowest breath to the quickest.', rule: 'They differ in how fast they breathe. Go from the slowest to the fastest.', say: 'speed', where: 'Look where the body is most alive.' },
 'creative-works': { el: 'Fire', way: 'reality', clue: 'From ember to white heat.', rule: 'They differ in heat. Go from short and red to tall and blue.', say: 'heat', where: 'Look where things are made.' },
 'connectome': { el: 'Air', way: 'mind', clue: 'Start from where you are, and go outward.', rule: 'They differ in distance from the middle of the sky. Go from the closest to the furthest.', say: 'distance from the middle', where: 'Look where everything connects.' },
 'eviva': { el: 'Space', way: 'space', clue: 'They look alike. They are not equally far away.', rule: 'Move, and the near ones move most. Go from the nearest to the furthest.', say: 'distance from you', where: 'Look where people help each other.' },
 'ivive': { el: 'Light', way: 'time', clue: 'They came one at a time. Did you see?', rule: 'They light up in turn, over and over. Touch them in that order.', say: 'turn', where: 'Look where you care for yourself.' },
 'aventi': { el: 'Awareness', way: 'give', clue: 'Each one keeps some company. Count.', rule: 'They differ in how many small lights circle them. Go from the fewest to the most.', say: 'number of lights', where: 'Look at the very top.' } };
const HEAT = ['#ff4a2e', '#ff8a35', '#ffc44d', '#fff0c4', '#dfeaff', '#9fc4ff', '#7aa2ff'], NOTE = [196, 220, 261.63, 293.66, 329.63, 392, 440];

const box = el('dialog', { id: 'sky' }), cv = el('canvas'), g = cv.getContext('2d'), top = el('p', { className: 'clue' }), say = el('p', { className: 'say' }), spots = el('div', { className: 'spots' }), low = el('div', { className: 'low' }), tell = el('div', { className: 'tell' }), shut = el('button', { type: 'button', className: 'shut', textContent: 'Leave', onclick: () => box.close() });
cv.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status'); box.append(cv, spots, shut, top, say, low, tell); document.body.append(box);
let id, S, phase, at0, W = 0, H = 0, last = 0, raf = 0, pts = [], chain = [], lost = null, misses = 0, hint = -1, px = 0, py = 0, mx = 0, my = 0, hue = '#fff', timers = [], travel = 0;
const later = (ms, f) => timers.push(setTimeout(f, ms)), go = p => { phase = p; at0 = performance.now(); box.dataset.phase = p; };
/* dust for the flight. Each element moves it its own way */
const dust = Array.from({ length: 620 }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random(), Math.random()]);
const MOVE = { Earth: (d, t) => [0, (t * .035 * (.4 + d[3])) % 2], Water: (d, t) => [.05 * Math.sin(t * .8 + d[1] * 5), .07 * Math.sin(t * 1.1 + d[0] * 6)], Fire: (d, t) => [.03 * Math.sin(t * 1.7 + d[3] * 40), -(t * .12 * (.3 + d[3])) % 2], Air: (d, t) => { const a = t * .16 * (.5 + d[3]), c = Math.cos(a), s = Math.sin(a); return [d[0] * (c - 1) - d[1] * s, d[0] * s + d[1] * (c - 1)]; }, Space: (d, t) => { const k = .12 * Math.sin(t * .5); return [d[0] * k, d[1] * k]; }, Light: () => [0, 0], Awareness: (d, t) => { const a = t * .1, k = 1 - .18 * (1 + Math.sin(t * .4)) / 2, c = Math.cos(a) * k, s = Math.sin(a) * k; return [d[0] * (c - 1) - d[1] * s, d[0] * s + d[1] * (c - 1)]; } };
const fit = () => { W = box.clientWidth; H = box.clientHeight; const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
const glows = {}; function glow(c, mist) { const key = c + !!mist; if (glows[key]) return glows[key]; const n = el('canvas'); n.width = n.height = 128; const q = n.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); if (mist) { r.addColorStop(0, c); r.addColorStop(.45, `color-mix(in srgb,${c} 35%,transparent)`); } else { r.addColorStop(0, '#fff'); r.addColorStop(.08, '#fff'); r.addColorStop(.2, c); } r.addColorStop(1, 'transparent'); q.globalAlpha = 1; q.fillStyle = r; q.fillRect(0, 0, 128, 128); return glows[key] = n; }
const star = (x, y, r, c, a = 1, rays = .6, tall = 1) => { g.globalAlpha = a; g.drawImage(glow(c), x - r, y - r * tall, r * 2, r * 2 * tall); if (rays) { g.globalAlpha = a * rays; g.strokeStyle = '#fff6e6'; g.lineWidth = .9; g.beginPath(); g.moveTo(x - r * 1.5, y); g.lineTo(x + r * 1.5, y); g.moveTo(x, y - r * 1.9 * tall); g.lineTo(x, y + r * 1.9 * tall); g.stroke(); } };

function open(which, then) {
  id = which; S = SKY[id] || { el: 'Awareness', major: true }; hue = S.major ? '#ffe6b8' : hueOf(id); box.style.setProperty('--c', hue); timers.forEach(clearTimeout); timers = []; chain = []; lost = null; misses = 0; hint = -1; travel = 0; S.then = then; S.acts = FX.of[S.major ? 'major' : id]; S.len = still() ? .5 : S.acts.length * 3.4 + 1.9; tell.replaceChildren(); spots.replaceChildren(); low.replaceChildren(); say.textContent = '';
  box.setAttribute('aria-label', S.major ? 'The major star' : 'The star of ' + S.el); top.textContent = S.major ? 'The major star' : 'The star of ' + S.el; if (!box.open) box.showModal(); fit(); go('fly'); last = performance.now(); tick(); tone(98, 4, .1); tone(147, 4, .05, .5); tone(196, 3, .04, 1.2);
  const on = () => { if (phase === 'fly') S.major ? map() : riddle(); }; S.skip = on; later(S.len * 1000, on); if (!still()) low.replaceChildren(el('button', { type: 'button', className: 'quiet', textContent: 'Skip', onclick: on })); shut.focus({ preventScroll: true });
}
function seat(n) {                                                // places for the stars, clear of each other and of the words
  const r = Math.min(W * .4, H * .265), a0 = Math.random() * TAU;
  if (id === 'connectome') return Array.from({ length: n }, (_, i) => { const a = a0 + i * 2.4, q = (.16 + .84 * i / (n - 1)); return [Math.cos(a) * q * Math.min(W * .42, r * 1.5), Math.sin(a) * q * r]; });
  const out = []; for (let k = 0; out.length < n; k++) { const p = [(Math.random() * 2 - 1) * Math.min(W * .4, r * 1.7), (Math.random() * 2 - 1) * r]; if (out.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > r * (k < 400 ? .62 : .42))) out.push(p); } return out; }
function riddle() {
  const again = found.has(id) ? 1 : 0, n = Math.min(7, 5 + again + Math.round(grow())); pts = seat(n).map((p, i) => ({ x: p[0], y: p[1], k: i, c: id === 'creative-works' ? HEAT[Math.round(i * 6 / (n - 1))] : hue, ph: Math.random() * TAU }));
  top.textContent = S.clue; say.textContent = ''; buttons(i => `Star, ${S.say} ${i + 1} of ${n}`); low.replaceChildren(el('button', { type: 'button', textContent: 'A nudge', onclick: nudge })); go('read'); }
function buttons(label) { pts.forEach(p => { p.b = el('button', { type: 'button', onclick: () => touch(p), onpointerenter: () => { if (phase === 'read') tone(NOTE[p.k], 1, .025); }, onfocus: () => p.hot = 1, onblur: () => p.hot = 0 }); p.b.setAttribute('aria-label', label(p.k)); }); spots.replaceChildren(...pts.slice().sort((a, b) => a.y - b.y).map(p => p.b)); }
function nudge() { if (phase !== 'read') return; if (++misses && say.textContent !== (S.rule || ORDER)) say.textContent = S.rule || ORDER; else hint = chain.length; }
function touch(p) {
  if (phase !== 'read' || chain.includes(p)) return; hint = -1;
  if (p.k === chain.length) { chain.push(p); p.t = performance.now(); tone(NOTE[p.k] * 2, 1.8, .07); navigatorBuzz(10); say.textContent = chain.length < pts.length ? `${chain.length} of ${pts.length} joined` : ''; if (chain.length === pts.length) later(700, join); return; }
  lost = { c: chain, t: performance.now() }; chain = []; misses++; tone(103, 1.2, .07); navigatorBuzz([6, 40, 6]); say.textContent = misses > 2 ? (S.rule || ORDER) : 'The line lets go. Look at how they differ.'; }
const navigatorBuzz = v => { if (!still() && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(v); } catch {} };
function join() { spots.replaceChildren(); low.replaceChildren(); top.textContent = ''; say.textContent = ''; go('join'); chord(8); later(still() ? 500 : 4200, S.major ? finale : opened); }
const b = (t, f, c = '') => el('button', { type: 'button', textContent: t, onclick: f, className: c }), panel = (...k) => { const h = k[0]; h.tabIndex = -1; tell.replaceChildren(...k); go('told'); h.focus({ preventScroll: true }); tell.scrollTop = 0; };
function opened() {
  const fresh = !found.has(id); found.add(id); keep(); window.light?.(ids.indexOf(id)); const K = S.way === 'give' ? GIVE : KIND[S.way], w = S.way === 'give' ? 'soul' : S.way, L = S.way === 'give' && ids.indexOf(id) < 4 ? 'aventi' : id, left = ids.filter(k => !found.has(k)).length;
  panel(el('h2', { textContent: `The star of ${S.el} is lit` }), voices(S.way), el('p', {}, 'When a point says “' + K.clue[0] + '”'), el('p', { className: 'hint', textContent: K.rule }),
    el('p', { className: 'left', textContent: left ? `${7 - left} of 7 minor stars are lit.` : 'All seven are lit. The major star at the top of the page has changed.' }),
    el('div', { className: 'row' }, ...(S.then ? [b('Hear its story', () => { const f = S.then; box.close(); f(); }, 'go')] : []), b(`Use the hint on ${inner.WAYS[w].name}`, () => { box.close(); inner.play(L, w); }, S.then ? '' : 'go'), b('Back to the page', () => box.close()))); }

const pick = w => LINES[w][(window.growth ? Math.round(growth() * 20) : 0) % LINES[w].length], quote = ([q, by]) => el('blockquote', {}, el('p', { textContent: '“' + q + '”' }), el('cite', { textContent: by }));
const voices = w => { const l = pick(w); return el('div', { className: 'voices' }, el('p', { className: 'tale', textContent: l.tale }), quote(l.book)); };
/* ---------- the major star ---------- */
const ORDER = 'They are the seven levels. Go from the ground, red, up to violet.', hex = () => { const r = Math.min(W * .36, H * .27); return [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.sin(i * TAU / 6) * r, -Math.cos(i * TAU / 6) * r])]; };
function map() {
  const all = ids.every(k => found.has(k)), h = hex(), seats = all ? [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - .5) : [1, 2, 3, 0, 4, 5, 6]; pts = ids.map((k, i) => ({ x: h[seats[i]][0], y: h[seats[i]][1], k: i, c: hueOf(k), lit: found.has(k), ph: i }));
  if (all) { top.textContent = 'You have seven lights. Where does the climb begin?'; buttons(i => `${SKY[ids[i]].el}, ${name(ids[i])}`); low.replaceChildren(b('A nudge', nudge)); return go('read'); }
  const n = ids.filter(k => found.has(k)).length, next = ids.find(k => !found.has(k)); go('map'); top.textContent = n ? `${n} of its seven lights are back.` : 'It has lost its seven lights.'; say.textContent = SKY[next].where;
  low.replaceChildren(b('Go and look', () => { box.close(); const s = document.getElementById(next); s.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); }, 'go')); }
function finale() {
  found.add('major'); keep(); const lines = ['Seven lights.', 'One star.', 'It was never far away. It was waiting for someone to look.']; top.textContent = lines[0]; go('end'); const step = still() ? 900 : 2600; lines.slice(1).forEach((t, i) => later(step * (i + 1), () => { top.textContent = t; tone(NOTE[i + 2], 3, .05); }));
  later(step * 3 + 600, () => { top.textContent = ''; panel(el('h2', { textContent: 'The major star is whole' }), voices('major'), inner._.carry(), el('div', { className: 'row' }, b('Go and show them', () => box.close(), 'go'), b('Watch it again', () => open('major')))); }); }

/* ---------- drawing ---------- */
function tick() {
  cancelAnimationFrame(raf); if (!box.open) return; const now = performance.now(), dt = Math.min(.05, (now - last) / 1000), t = now / 1000, e = (now - at0) / 1000, calm = still(); last = now; raf = requestAnimationFrame(tick);
  const cx = W / 2, cy = H * .52, fly = phase === 'fly' ? Math.sin(Math.min(1, Math.max(0, e - S.len + 2.6) / 2.6) * Math.PI) : phase === 'join' ? Math.min(1, Math.max(0, e - 1.4) / 2) ** 2 * 1.3 : 0, v = calm ? 0 : .02 + fly * 1.5 + .02 * grow(); travel += dt * v; px += (mx - px) * Math.min(1, dt * 5); py += (my - py) * Math.min(1, dt * 5);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#040208'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const R = Math.max(W, H) * (.5 + .12 * i), x = cx + Math.sin(t * .05 + i * 2.1) * W * .28 - px * 20 * i, y = cy + Math.cos(t * .04 + i * 1.7) * H * .22 - py * 20 * i; g.globalAlpha = .09 + .07 * fly; g.drawImage(glow(hue, 1), x - R, y - R, 2 * R, 2 * R); }      // slow clouds
  const mv = MOVE[S.el], far = Math.max(W, H) * .62; g.strokeStyle = '#fff6e6';
  for (const d of dust) { const z = 1 - ((d[2] + travel) % 1), o = calm ? [0, 0] : mv(d, t), x0 = ((d[0] + o[0] + 3) % 2) - 1, y0 = ((d[1] + o[1] + 3) % 2) - 1, q = .35 / (z + .12), x = cx + x0 * far * q - px * 26 * q, y = cy + y0 * far * q - py * 26 * q; if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue; const a = Math.min(1, (1 - z) * 1.5) * Math.min(1, z * 9 + .1), s = .5 + q * .75;
    g.globalAlpha = a * (.5 + .4 * d[3]); g.lineWidth = s; const q2 = .35 / (z + .12 + fly * .09); g.beginPath(); g.moveTo(x, y); g.lineTo(fly > .02 ? cx + x0 * far * q2 - px * 26 * q2 : x + .01, fly > .02 ? cy + y0 * far * q2 - py * 26 * q2 : y); g.stroke(); }
  if (phase === 'fly' && !calm) { const n = S.acts.length, each = 3.4; S.acts.forEach((name, i) => { const q = e - i * each, D = i === n - 1 ? each + .6 : each + .5; if (q < 0 || q > D + .3) return; const A = Math.min(1, q / .5) * Math.min(1, (D + .3 - q) / .7), size = Math.min(W, H) * .27; g.save(); layer(A, () => FX.F[name]({ g: lg, W, H, hue, e: q, D, lines: SHAPE[S.major ? 3 : ids.indexOf(id)], pt: v => spun(v, W / 2, H / 2, size, t) })); g.restore(); }); }
  if (phase === 'fly' && (calm || e > S.len - 2.1)) { const k = calm ? .3 : Math.min(1, (e - S.len + 2.1) / 2), r = 12 + k ** 5 * Math.max(W, H) * .9; star(cx, cy, r, hue, 1 - Math.max(0, k - .86) * 7, .5 * (1 - k)); }
  if (phase === 'read' || phase === 'map' || phase === 'join') sky(cx, cy, t, e, calm);
  if (phase === 'end' || (phase === 'told' && S.major)) shape(cx, cy, Math.min(W, H) * .32, t, Math.min(1, e / 1.5) * (phase === 'told' ? .25 : 1), SHAPE[3]);
}
/* an act is drawn on its own sheet, so it can fade as one */
const sheet = el('canvas'), lg = sheet.getContext('2d'); function layer(a, f) { const d = cv.width / W; if (sheet.width !== cv.width || sheet.height !== cv.height) { sheet.width = cv.width; sheet.height = cv.height; } lg.setTransform(d, 0, 0, d, 0, 0); lg.clearRect(0, 0, W, H); lg.globalCompositeOperation = 'lighter'; lg.lineCap = 'round'; f(); g.globalAlpha = a; g.drawImage(sheet, 0, 0, W, H); }
const spun = ([x, y, z], cx, cy, s, t, more = 0) => { const A = t * .4 + more, B = .45, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B); [x, z] = [x * ca - z * sa, x * sa + z * ca]; [y, z] = [y * cb - z * sb, y * sb + z * cb]; const m = 3 / (3 + z); return [cx + x * m * s, cy - y * m * s]; };
function sky(cx, cy, t, e, calm) {
  const n = pts.length, into = phase === 'join' ? Math.min(1, e / 1.5) : 0, k = into * into * (3 - 2 * into), come = phase === 'read' ? Math.min(1, e / 1.2) : 1, turnOf = (t * 1.35) % (n + 2.5);
  for (const p of pts) {
    let x = p.x, y = p.y, r = 21, a = .8, rays = .5, tall = 1, orb = 0; const depth = 1 - p.k / (n - 1), sway = calm ? 0 : 1;
    if (!S.major) switch (id) {
      case 'giving-back': a = .2 + .8 * p.k / (n - 1); r = 12 + 15 * p.k / (n - 1); break;
      case 'vitality': { const s = .5 + .5 * Math.sin(t * (.9 + p.k * 1.15) + p.ph); a = .35 + .65 * s; r = 13 + 13 * s; break; }
      case 'creative-works': tall = 1 + .22 * p.k + (calm ? 0 : .1 * Math.sin(t * 2.6 + p.ph)); y += (calm ? 0 : 1.5 * Math.sin(t * 2.1 + p.ph)); break;
      case 'eviva': { const m = 8 + 58 * depth; x += -px * m + sway * Math.sin(t * .7) * m * .55; y += -py * m * .6; r = 17 + 5 * depth; break; }
      case 'ivive': { const d = turnOf - p.k, f = d > 0 && d < 1.2 ? Math.sin(d / 1.2 * Math.PI) : 0; a = .16 + .84 * f; r = 15 + 13 * f; break; }
      case 'aventi': orb = p.k + 1; } else { a = p.lit === false ? .1 : .9; r = p.lit === false ? 12 : 24; }
    if (chain.includes(p)) { a = 1; r = Math.max(r, 24); } if (hint === p.k) { a = 1; r = 30 + 4 * Math.sin(t * 2.4); } if (p.hot) r += 4;
    p.X = cx + x; p.Y = cy + y; p.b && (p.b.style.transform = `translate(${p.X}px,${p.Y}px) translate(-50%,-50%)`);
    star(p.X, p.Y, r * (1 - k * .6), p.c, a * come * (1 - k), rays, tall);
    if (p.lit === false) { g.globalAlpha = .35; g.strokeStyle = p.c; g.lineWidth = 1; g.beginPath(); g.arc(p.X, p.Y, 15, 0, TAU); g.stroke(); }
    for (let j = 0; j < orb; j++) { const q = j / orb * TAU + (calm ? 0 : t * .7) + p.ph; g.globalAlpha = .9 * come * (1 - k); g.fillStyle = '#fff6e6'; g.beginPath(); g.arc(p.X + Math.cos(q) * 27, p.Y + Math.sin(q) * 27, 2.2, 0, TAU); g.fill(); } }
  const path = (c, a) => { if (c.length < 2) return; for (const [w, o, col] of [[9, .14, hue], [1.6, .9, '#fff6e6']]) { g.globalAlpha = o * a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); c.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.X, p.Y)); g.stroke(); } };
  path(chain, 1 - k); if (lost) { const f = 1 - (performance.now() - lost.t) / 900; f > 0 ? path(lost.c, f) : lost = null; }
  if (phase === 'map') { g.globalAlpha = .12; g.strokeStyle = hue; g.lineWidth = 1; for (const [a, b] of [[0,2],[2,5],[5,0],[1,4],[4,6],[6,1]]) { g.beginPath(); g.moveTo(pts[a].X, pts[a].Y); g.lineTo(pts[b].X, pts[b].Y); g.stroke(); } }
  if (k) { const out = Math.max(0, e - 1.9); shape(cx, cy, Math.min(W, H) * .3 * (.5 + .5 * k) * (1 + (calm ? 0 : out ** 3 * 1.6)), t, k * Math.max(0, 1 - out / 2.3), SHAPE[S.major ? 3 : ids.indexOf(id)], calm ? 0 : 4.4 * (q => q * q * (3 - 2 * q))(Math.min(1, e / 2.8))); const f = Math.max(0, 1 - Math.abs(e - 3.7) / .8); if (f && !calm) { g.globalAlpha = f * .8; const R = Math.max(W, H); g.drawImage(glow(hue), cx - R, cy - R, 2 * R, 2 * R); } }
}
function shape(cx, cy, s, t, a, lines, more = 0) { const P = v => spun(v, cx, cy, s, t, more);
  for (const [w, o, c] of [[8, .13, hue], [1.5, .9, '#fff6e6']]) { g.globalAlpha = o * a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [p, q] of lines) { g.moveTo(...P(p)); g.lineTo(...P(q)); } g.stroke(); } }
box.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }); addEventListener('resize', () => { if (box.open) fit(); });
box.addEventListener('close', () => { if (box.open) return; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; });

/* ---------- on the page ---------- */
const major = el('button', { type: 'button', id: 'major', onclick: () => open('major') }, el('i'), el('b')); major.setAttribute('aria-haspopup', 'dialog'); major.dataset.hint = ''; document.getElementById('path')?.append(major);
const pass = new WeakSet();
addEventListener('click', e => { const s = e.target.closest?.('.spark'), L = s?.closest('section')?.id; if (!s || !SKY[L] || found.has(L) || pass.has(s)) return; e.preventDefault(); e.stopImmediatePropagation(); open(L, () => { pass.add(s); s.click(); pass.delete(s); }); }, true);
function paint() { const n = ids.filter(k => found.has(k)).length; major.style.setProperty('--n', n); major.setAttribute('aria-label', `The major star. ${n} of 7 lights found`); major.lastChild.textContent = found.has('major') ? 'Whole' : n ? `${n} of 7` : ''; for (const k of ids) document.getElementById(k)?.querySelector('.spark')?.classList.toggle('faint', !found.has(k)); }
paint(); setTimeout(paint, 600);
window.stars = { book: w => { const l = pick(w); return `“${l.book[0]}” ${l.book[1].split(',')[0]}`; }, open, found, knows: w => Object.keys(SKY).find(k => SKY[k].way === w && found.has(k)), named: k => SKY[k].el, _: { keep, next: () => pts.find(p => p.k === chain.length), get phase() { return phase; } } };
})();
