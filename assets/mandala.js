/* A mandala of the visitor's own light. Lines drawn anywhere on the site (assets/draw.js) and sparks found are kept in it, in this browser only.
   Here it can be shaped, breathed with, saved as a picture and given away. A gift is a link: the drawing and one of the wishes below travel in the part after #,
   which browsers never send to a server. Whoever opens it can add their own light and pass it on, so it gains something in every pair of hands.
   Each level is one layer on its own canvas, turned and scaled as a whole, so a phone only moves pictures instead of redrawing every line. */
(() => {
const root = document.getElementById('mandala'); if (!root) return;
const q = s => root.querySelector(s), cv = q('canvas'), g = cv.getContext('2d'), stage = q('.studio'), say = q('[data-say]'), calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => window.field?.still ? window.field.still() : calm.matches;
const PETALS = [4, 6, 10, 12, 16, 2, 20], HUES = ['#ff6a6a', '#ff9a4d', '#ffd257', '#54e39a', '#58b4ff', '#8b8dff', '#d79bff'], MOST = 24, POINTS = 36;
const WISHES = [...root.querySelectorAll('[data-wish]')].map(b => b.textContent);
const KEY = 'mandala', box = (() => { try { return window.growth?.store || sessionStorage; } catch { return null; } })();
const clean = a => (Array.isArray(a) ? a : []).filter(s => s && s.l >= 0 && s.l < 7 && Array.isArray(s.p) && s.p.length > 3 && s.p.every(Number.isFinite)).slice(-MOST).map(s => ({ l: s.l | 0, p: s.p.slice(0, POINTS * 2).map(v => Math.max(-127, Math.min(127, Math.round(v)))) }));
let mine = []; try { mine = clean(JSON.parse(box.getItem(KEY))); } catch {}
let lines = mine, hands = 1, gift = null, level = 3, size = 0, dpr = 1, clock = 0, last = 0, raf = 0, live = null, show = null, breath = 0;
const keep = () => { if (gift) return; mine = lines; try { box.setItem(KEY, JSON.stringify(lines)); } catch {} };

/* ---------- the link ---------- */
const pack = (a, n, wish) => { const b = [1, Math.min(255, n), wish, a.length]; for (const s of a) { b.push(s.l, s.p.length / 2); for (const v of s.p) b.push(v + 128); } return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unpack = t => { try { const b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (b[0] !== 1) return null; const a = []; let i = 4; for (let k = 0; k < Math.min(MOST, b[3]); k++) { const l = b[i++], n = b[i++]; if (!(n <= POINTS) || i + n * 2 > b.length) return null; a.push({ l, p: [...b.subarray(i, i + n * 2)].map(v => v - 128) }); i += n * 2; } const c = clean(a); return c.length ? { lines: c, hands: Math.max(1, b[1]), wish: WISHES[b[2]] ? b[2] : 0 } : null; } catch { return null; } };

/* ---------- drawing ---------- */
const layers = PETALS.map(() => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d'), used: false }; });
function trace(g, s, R, wide, upto = 1) {                                     // one line, repeated for each petal and every second one mirrored
  const p = s.p, n = p.length / 2, m = Math.max(1, (n - 1) * upto), k = R / 127, path = new Path2D(), at = i => { const a = Math.min(n - 1, Math.floor(i)), b = Math.min(n - 1, a + 1), f = i - a; return [(p[a * 2] * (1 - f) + p[b * 2] * f) * k, (p[a * 2 + 1] * (1 - f) + p[b * 2 + 1] * f) * k]; };
  let a = at(0); path.moveTo(...a); for (let i = 1; i < m; i++) { a = at(i); const b = at(Math.min(m, i + 1)); path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } path.lineTo(...at(m));
  const N = PETALS[s.l], t = 2 * Math.atan2(p[1], p[0]), C = Math.cos(t), S = Math.sin(t), [x, y] = at(m); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i++) for (const flip of N === 2 ? [0, 1] : [i % 2]) {
    g.save(); g.rotate(i / N * Math.PI * 2); if (flip) g.transform(C, S, S, -C, 0, 0);
    g.strokeStyle = g.fillStyle = HUES[s.l]; g.globalAlpha = .035; g.fill(path); for (const [w, o] of [[19, .035], [11, .05], [5.5, .1], [2.4, .3], [1.1, .8]]) { g.lineWidth = w * wide; g.globalAlpha = o; g.stroke(path); }
    if (upto === 1) for (const e of [at(0), at(m)]) for (const [r, o] of [[6, .12], [1.7, .95]]) { g.globalAlpha = o; g.beginPath(); g.arc(e[0], e[1], r * wide, 0, 7); g.fill(); }      // a small jewel at each end
    if (upto < 1) { g.fillStyle = '#fff'; g.globalAlpha = .9; g.beginPath(); g.arc(x, y, 2.4 * wide, 0, 7); g.fill(); } g.restore();
  }
}
let shut = false;                                                             // a gift stays closed until it is opened
function bake(upto = lines.length) {
  if (shut) upto = 0;
  const W = Math.round(size * dpr); for (const y of layers) { if (y.c.width !== W) y.c.width = y.c.height = W; y.g.setTransform(1, 0, 0, 1, 0, 0); y.g.clearRect(0, 0, W, W); y.g.setTransform(1, 0, 0, 1, W / 2, W / 2); y.used = false; }
  lines.slice(0, upto).forEach(s => { const y = layers[s.l]; trace(y.g, s, W * .46, dpr); y.used = true; });
}
const turn = l => still() ? 0 : clock * .045 * (l % 2 ? 1 : -1) * (1 - l * .07), swell = l => breath ? breathe().size : still() ? 1 : 1 + .022 * Math.sin(clock * .7 + l * .9);
function breathe() { const t = (performance.now() - breath) / 1000, c = t % 10, up = c < 4, k = up ? c / 4 : 1 - (c - 4) / 6, e = k * k * (3 - 2 * k); return { t, up, size: still() ? 1 : .74 + .26 * e, light: .55 + .45 * e }; }
function paint(now) {
  raf = 0; const dt = Math.min(.05, (now - last) / 1000); last = now; if (!live && !still()) clock += dt; const W = cv.width, R = W * .46; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
  if ((shut || !lines.length) && !live) { g.strokeStyle = 'rgba(255,244,230,.13)'; g.lineWidth = dpr; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.cos(i * Math.PI / 3) * R * .33, Math.sin(i * Math.PI / 3) * R * .33, R * .33, 0, 7); g.stroke(); } for (const r of [.33, .66, .99]) { g.beginPath(); g.arc(0, 0, R * r, 0, 7); g.stroke(); } }
  g.globalCompositeOperation = 'lighter'; const b = breath && breathe(), glow = b ? b.light : 1;
  if (show) play(now);
  layers.forEach((y, l) => { const s = swell(l); g.save(); g.rotate(turn(l)); g.scale(s, s); g.globalAlpha = glow; if (y.used) g.drawImage(y.c, -W / 2, -W / 2); if (live?.l === l && live.p.length > 3) trace(g, live, R, dpr); if (show?.s?.l === l) trace(g, show.s, R, dpr, Math.max(.02, show.k)); g.restore(); });
  if (b) { const t = b.t >= 60 ? 'That was one quiet minute.' : b.up ? 'Breathe in' : 'Breathe out'; if (say.textContent !== t) { say.textContent = t; if (b.t < 60) window.senses?.note?.(b.up ? 196 : 147, .05, 0, 0, 3.4); } if (b.t >= 60) { breath = 0; label(); } }
  if (onscreen && !document.hidden && (live || show || breath || (lines.length && !still()))) kick();
}
let onscreen = true; const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
new IntersectionObserver(e => { onscreen = e[0].isIntersecting; if (onscreen) { last = performance.now(); kick(); } }).observe(stage); document.addEventListener('visibilitychange', kick);
function fit() { const s = stage.clientWidth; if (!s) return; dpr = Math.min(s > 560 ? 1.5 : 2, devicePixelRatio || 1); size = s; cv.width = cv.height = Math.round(s * dpr); if (!show) bake(); if (raf) cancelAnimationFrame(raf); raf = 0; paint(performance.now()); } new ResizeObserver(fit).observe(stage);

/* ---------- it draws itself ---------- */
function unfold(done) { if (!lines.length) return; breath = 0; show = { i: 0, from: performance.now(), each: still() ? 1 : Math.max(260, Math.min(1100, 9000 / lines.length)), k: 0, s: lines[0], done }; bake(0); kick(); }
function play(now) {
  show.k = Math.min(1, (now - show.from) / show.each); show.s = lines[show.i]; if (show.k < 1) return; const s = show.s, y = layers[s.l]; trace(y.g, s, y.c.width * .46, dpr); y.used = true;
  window.senses?.note?.(130.8 * [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25][s.l] * 2, .07, s.p[0] / 160, 0, 2); show.i++; show.from = now; show.k = 0; if (show.i >= lines.length) { const d = show.done; show = null; d?.(); } else show.s = lines[show.i];
}

/* ---------- the hand ---------- */
const local = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * .46) * 127, y = (e.clientY - r.top - r.height / 2) / (r.height * .46) * 127, a = -turn(level), s = swell(level); return [(x * Math.cos(a) - y * Math.sin(a)) / s, (x * Math.sin(a) + y * Math.cos(a)) / s]; };
const thin = p => { const n = p.length / 2; if (n <= POINTS) return p; const o = []; for (let i = 0; i < POINTS; i++) { const k = Math.round(i * (n - 1) / (POINTS - 1)); o.push(p[k * 2], p[k * 2 + 1]); } return o; };
let run = 0;
cv.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button || show) return; try { cv.setPointerCapture(e.pointerId); } catch {} if (breath) { breath = 0; label(); } const a = local(e); live = { l: level, p: [...a] }; run = 0; window.senses?.pluck?.(e.clientX, e.clientY); kick(); });
cv.addEventListener('pointermove', e => { if (!live || !e.isPrimary) return; for (const c of e.getCoalescedEvents?.() || [e]) { const [x, y] = local(c), p = live.p, d = Math.hypot(x - p[p.length - 2], y - p[p.length - 1]); if (d < 3) continue; p.push(x, y); if ((run += d) > 42) { run = 0; window.senses?.pluck?.(c.clientX, c.clientY); } } kick(); });
const end = e => { if (!live || !e.isPrimary) return; const s = live; live = null; if (e.type === 'pointerup' && s.p.length > 5) add(s.l, thin(s.p)); kick(); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
function add(l, p) { lines = clean([...lines, { l, p }]); keep(); bake(); window.growth?.act?.(2); say.textContent = lines.length === 1 ? 'That is the first. Try another color.' : lines.length === MOST ? 'It is full. New lines now replace the oldest.' : ''; label(); }

/* ---------- buttons ---------- */
const on = (n, f) => q(`[data-do="${n}"]`)?.addEventListener('click', f), b = n => q(`[data-do="${n}"]`), giving = q('.giving');
let sure = 0;
function label() { const none = !lines.length; for (const n of ['undo', 'clear', 'unfold', 'save', 'give', 'breathe']) b(n).disabled = none; b('breathe').textContent = breath ? 'Stop' : 'Breathe with it'; b('clear').textContent = sure ? 'Clear it all?' : 'Clear'; if (none) giving.hidden = true; }
root.querySelectorAll('[data-level]').forEach(x => x.addEventListener('click', () => { level = +x.dataset.level; root.querySelectorAll('[data-level]').forEach(o => o.setAttribute('aria-pressed', o === x)); }));
on('undo', () => { lines = lines.slice(0, -1); keep(); bake(); label(); kick(); });
on('clear', () => { if (!sure) { sure = setTimeout(() => { sure = 0; label(); }, 4000); return label(); } clearTimeout(sure); sure = 0; lines = []; keep(); bake(); label(); say.textContent = ''; kick(); });
on('unfold', () => unfold());
on('breathe', () => { breath = breath ? 0 : performance.now(); say.textContent = ''; label(); kick(); });
on('grow', () => {                                                             // for anyone who can't or would rather not draw: curves from sines, never the same twice
  const r = Math.random, a = [], ls = [0, 1, 2, 3, 4, 6].sort(() => r() - .5).slice(0, 4).sort();
  ls.forEach((l, i) => { for (let k = 0; k < 2; k++) { const p = [], w = Math.PI / PETALS[l], lo = 12 + i * 22 + r() * 10, hi = Math.min(122, lo + 22 + r() * 34), bend = (.5 + r()) * w, f = 1 + (r() * 2 | 0); for (let j = 0; j < 22; j++) { const t = j / 21, rad = lo + (hi - lo) * Math.sin(t * Math.PI / (k ? 1 : 2)), ang = -Math.PI / 2 + (k ? (t - .5) * 2 * w : bend * Math.sin(t * Math.PI * f)); p.push(rad * Math.cos(ang), rad * Math.sin(ang)); } a.push({ l, p }); } });
  lines = clean([...lines, ...a]); keep(); label(); unfold(); });
function picture(W = 2048) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = W; const d = x.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W * .7); d.addColorStop(0, '#241331'); d.addColorStop(1, '#0a060e'); x.fillStyle = d; x.fillRect(0, 0, W, W);
  for (const s of lines) { x.save(); x.translate(W / 2, W / 2); x.rotate(turn(s.l)); trace(x, s, W * .44, W / 620); x.restore(); } x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(246,241,234,.6)'; x.font = `${W / 72}px "Instrument Sans",sans-serif`; x.textAlign = 'center'; x.fillText('made with light at atdao.org', W / 2, W * .982); return c; }
on('save', () => picture().toBlob(f => { if (!f) return; const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = 'my-mandala.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); say.textContent = 'Saved as a picture.'; }, 'image/png'));
let wish = 0; on('give', () => { giving.hidden = !giving.hidden; if (!giving.hidden) giving.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }); });
root.querySelectorAll('[data-wish]').forEach((x, i) => x.addEventListener('click', () => { wish = i; root.querySelectorAll('[data-wish]').forEach(o => o.setAttribute('aria-pressed', o === x)); }));
const link = () => location.href.split('#')[0].split('?')[0] + '#g=' + pack(lines, hands, wish);
on('copy', async () => { const u = link(), f = q('[data-link]'); f.value = u; f.hidden = false; try { await navigator.clipboard.writeText(u); q('[data-gave]').textContent = 'Copied. Paste it to someone who comes to mind.'; } catch { f.select(); q('[data-gave]').textContent = 'Here is the link. Copy it, and send it to someone who comes to mind.'; } window.growth?.act?.(6); });
if (navigator.share) { b('share').hidden = false; on('share', () => navigator.share({ title: 'A mandala made of light', text: 'I made this for you.', url: link() }).then(() => { q('[data-gave]').textContent = 'Given.'; window.growth?.act?.(6); }, () => {})); }

/* ---------- a gift arrives ---------- */
const hello = q('.hello');
function arrive() {
  const m = location.hash.match(/^#g=([\w-]{8,6000})$/); if (!m) return; const d = unpack(m[1]), h = document.querySelector('h1'); if (!d) { say.textContent = 'This link is incomplete, so the gift in it can’t be opened. Ask for it again, or make one of your own.'; return; }
  shut = true; gift = d; lines = d.lines; hands = d.hands; layers.forEach(y => y.used = false); bake(0); root.classList.add('gift'); document.body.classList.add('given'); h.textContent = 'Someone made this for you'; hello.hidden = false; q('.words').hidden = true; giving.hidden = true; label(); scrollTo({ top: 0, behavior: 'instant' });
  q('[data-hands]').textContent = d.hands > 1 ? `${d.hands} people have added their light to it so far.` : 'It is made of light, and it opens for you.'; }
on('open', () => { shut = false; hello.hidden = true; unfold(() => { q('.words').hidden = false; q('.words p').textContent = WISHES[gift.wish]; }); });
on('add', () => { if (shut) { shut = false; hello.hidden = true; bake(); } hands = Math.min(255, hands + 1); root.classList.remove('gift'); document.body.classList.remove('given'); q('.words').hidden = true; say.textContent = 'Add your own light to it, then give it to someone else.'; label(); stage.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' }); });
on('own', () => { shut = false; gift = null; hands = 1; lines = mine; history.replaceState(null, '', location.pathname); root.classList.remove('gift'); document.body.classList.remove('given'); q('.words').hidden = hello.hidden = true; document.querySelector('h1').textContent = TITLE; bake(); label(); kick(); });
const TITLE = document.querySelector('h1').textContent; addEventListener('hashchange', arrive);
fit(); label(); arrive(); if (!gift && lines.length) { say.textContent = 'This is what you have drawn on your way here.'; unfold(); }
})();
