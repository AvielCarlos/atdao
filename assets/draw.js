/* Drag anywhere and your line is drawn all around the lotus, as many times as the level has petals. Let go and it folds into the heart,
   which answers with a ripple. That is the "draw" gene in src/genes.json.
   Scrolling wins: an up or down swipe on a phone scrolls as always, and only a sideways start draws. Text can still be selected from text.
   Anything that handles its own dragging can carry data-own-drag. With motion paused or reduced the line stays still and fades out. */
(() => {
if (!(document.body.dataset.genes || '').split(' ').includes('draw')) return;
const PETALS = [4, 6, 10, 12, 16, 2, 20], HUES = ['#ff6a6a', '#ff9a4d', '#ffd257', '#54e39a', '#58b4ff', '#8b8dff', '#d79bff'], LONG = 220;
const OWN = 'input,textarea,select,dialog,[role=dialog],[contenteditable],[data-own-drag]:not(.pt,.heart),.stage', calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => window.field?.still ? window.field.still() : calm.matches;
let cv = null, g = null, dpr = 1, raf = 0, down = null, line = null;
function sheet() {
  if (!cv) { cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:60;pointer-events:none;mix-blend-mode:screen'; g = cv.getContext('2d'); }
  dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; if (!cv.isConnected) document.body.append(cv);
}
function begin() {
  const at = window.senses?.level?.() ?? 3, mid = window.field?.mid?.() || [innerWidth / 2, innerHeight / 2];
  sheet(); line = { at, pts: [], n: PETALS[at], hue: HUES[at], cx: Math.max(0, Math.min(innerWidth, mid[0])), cy: Math.max(60, Math.min(innerHeight - 60, mid[1])), len: 0, note: 0, end: 0, gone: false };
  cancelAnimationFrame(raf); raf = requestAnimationFrame(paint);
}
function add(x, y) {
  const p = line.pts, l = p[p.length - 1], d = l ? Math.hypot(x - line.cx - l[0], y - line.cy - l[1]) : 9; if (d < 3) return;
  p.push([x - line.cx, y - line.cy]); if (p.length > LONG) p.shift(); line.len += d; line.note += d;
  if (line.note > 85) { line.note = 0; window.senses?.pluck?.(x, y); }
}
// the line moves as its element does: water sways, fire flickers upward, air turns, space hums, mind trembles finely
const live = ([x, y], i, at, t) => { const s = Math.sin(i * .3 - t * 5) * 4, m = Math.hypot(x, y) || 1; return at === 0 ? [x, y + Math.abs(Math.sin(t * 2)) * 2] : at === 1 ? [x - y / m * s, y + x / m * s] : at === 2 ? [x + Math.sin(i * 1.7 + t * 19) * 1.6, y - Math.abs(Math.sin(i * .9 + t * 11)) * 5]
  : at === 3 ? [x - y * .06 * Math.sin(t * 1.3 + i * .02), y + x * .06 * Math.sin(t * 1.3 + i * .02)] : at === 4 ? [x * (1 + .012 * Math.sin(t * 9 + i * .5)), y * (1 + .012 * Math.sin(t * 9 + i * .5))] : at === 5 ? [x + Math.sin(i * 2.1 + t * 31) * .8, y + Math.cos(i * 2.3 + t * 29) * .8] : [x * (1 + .05 * Math.sin(t * 1.6)), y * (1 + .05 * Math.sin(t * 1.6))]; };
function paint(now) {
  const L = line; if (!L) return; const quiet = still(), span = L.gone ? 260 : quiet ? 700 : 950 * (window.physics?.('settle') ?? 1), k = L.end ? Math.min(1, (now - L.end) / span) : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  if (k >= 1) { const { cx, cy, len, gone } = L; line = null; cv.remove(); if (!gone && len > 60) window.growth?.act(2); if (!gone && len > 60) window.ripple?.(cx, cy, Math.min(500, len / 3)); return; }
  const fold = quiet || L.gone ? 0 : k * k * (3 - 2 * k), size = 1 - .96 * fold, spin = fold * 1.9, fade = L.end ? (fold ? 1 - k ** 4 : 1 - k) : 1, P = quiet ? L.pts : L.pts.map((p, i) => live(p, i, L.at, now / 1000)), parts = 3, step = Math.ceil(P.length / parts) || 1;
  g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  for (let s = 0; s < parts; s++) {
    const a = P.slice(Math.max(0, s * step - 1), (s + 1) * step); if (a.length < 2) continue; const path = new Path2D(); path.moveTo(...a[0]);
    for (let i = 1; i < a.length - 1; i++) path.quadraticCurveTo(a[i][0], a[i][1], (a[i][0] + a[i + 1][0]) / 2, (a[i][1] + a[i + 1][1]) / 2); path.lineTo(...a[a.length - 1]);
    for (let i = 0; i < L.n; i++) {                                         // one copy for each petal, every second one mirrored
      const r = spin + i / L.n * Math.PI * 2, c = Math.cos(r) * size * dpr, q = Math.sin(r) * size * dpr, m = i % 2 && L.n > 2 ? -1 : 1, lit = fade * (i ? .8 : 1) * [.45, .75, 1][s];
      if (m < 0) { const t = 2 * (Math.atan2(P[0][1], P[0][0])), C = Math.cos(t), S = Math.sin(t); g.setTransform(c * C - q * S, q * C + c * S, c * S + q * C, q * S - c * C, L.cx * dpr, L.cy * dpr); } else g.setTransform(c, q, -q, c, L.cx * dpr, L.cy * dpr);
      g.strokeStyle = L.hue; g.globalAlpha = .24 * lit; g.lineWidth = i ? 9 : 14; g.stroke(path); g.globalAlpha = .9 * lit; g.lineWidth = i ? 1.9 : 2.8; g.stroke(path);
      if (!i) { g.strokeStyle = '#fff6ea'; g.globalAlpha = .7 * lit; g.lineWidth = 1; g.stroke(path); }
    }
  }
  raf = requestAnimationFrame(paint);
}
/* What is drawn is kept for the visitor's own mandala (assets/mandala.js), in their browser. light(level) adds a ring for something found. */
const store = (() => { try { return window.growth?.store || sessionStorage; } catch { return null; } })(); let told = 0;
function save(l, p) { try { const a = JSON.parse(store.getItem('mandala') || '[]'); a.push({ l, p: p.map(v => Math.max(-127, Math.min(127, Math.round(v)))) }); store.setItem('mandala', JSON.stringify(a.slice(-24))); } catch {} }
function gather({ pts, at, len }) {
  if (len < 110 || pts.length < 4) return; const n = Math.min(32, pts.length), k = 254 / Math.min(innerWidth, innerHeight), p = []; let far = 1; for (let i = 0; i < n; i++) { const q = pts[Math.round(i * (pts.length - 1) / (n - 1))]; p.push(q[0] * k, q[1] * k); far = Math.max(far, Math.hypot(q[0] * k, q[1] * k)); }
  save(at, p.map(v => v * Math.min(1, 124 / far))); const to = document.querySelector('a[href*="mandala/"]'); let seen = true; try { seen = sessionStorage.getItem('kept'); } catch {}
  if (++told === 2 && !seen && to) { try { sessionStorage.setItem('kept', '1'); } catch {} const a = document.createElement('a'); a.className = 'kept'; a.href = to.href; a.textContent = 'Your lines are kept in your mandala'; document.body.append(a); setTimeout(() => a.remove(), 7000); } }
const lit = {}; window.light = l => { const now = performance.now(); if (!(l >= 0 && l < 7) || now - (lit[l] ?? -1e9) < 3000) return; lit[l] = now; const p = [], w = Math.PI / PETALS[l], r = 38 + l * 12; for (let i = 0; i < 17; i++) { const t = i / 16, a = (t * 2 - 1) * w - Math.PI / 2, d = r + 14 * Math.sin(t * Math.PI); p.push(d * Math.cos(a), d * Math.sin(a)); } save(l, p); };
addEventListener('atdao:spark', e => { const l = HUES.indexOf(String(e.detail?.hue).toLowerCase()); window.light(l < 0 ? window.senses?.level?.() ?? 3 : l); });
const stop = gone => { if (down?.on && line) { line.end = performance.now(); line.gone = gone; if (!gone) gather(line); } if (down?.on) window.field?.drop?.(gone); down = null; };
const onText = e => { const r = document.caretRangeFromPoint?.(e.clientX, e.clientY) || (p => p && { startContainer: p.offsetNode })(document.caretPositionFromPoint?.(e.clientX, e.clientY)); if (r?.startContainer?.nodeType !== 3) return false;
  const a = document.createRange(); a.selectNodeContents(r.startContainer); return [...a.getClientRects()].some(b => e.clientX >= b.left - 4 && e.clientX <= b.right + 4 && e.clientY >= b.top - 4 && e.clientY <= b.bottom + 4); };
addEventListener('pointerdown', e => { if (!e.isPrimary || e.button || e.target.closest?.(OWN)) return; down = { x: e.clientX, y: e.clientY, on: false, text: e.pointerType !== 'mouse' || onText(e) }; }, { passive: true });
addEventListener('pointermove', e => {
  if (!down || !e.isPrimary) return; if (!e.buttons) return stop(false);
  if (!down.on) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 14) return; down.on = true; begin(); add(down.x, down.y); window.field?.grip?.(down.x, down.y); }
  for (const p of e.getCoalescedEvents?.() || [e]) { add(p.clientX, p.clientY); window.field?.rub?.(p.clientX, p.clientY); }      // the same movement turns the chakra (assets/merkaba.js)
}, { passive: true });
addEventListener('pointerup', () => stop(false), { passive: true }); addEventListener('pointercancel', () => stop(true), { passive: true }); addEventListener('blur', () => stop(true));
document.addEventListener('selectstart', e => { if (down && !down.text) e.preventDefault(); });      // a drag from an empty place draws; a drag from words still selects them
const view = window.visualViewport, zoomed = () => document.documentElement.classList.toggle('zoomed', view.scale > 1.02); view?.addEventListener('resize', zoomed);      // zoomed in, a sideways swipe must still move the page
})();
