/* What a touch feels and sounds like, and the light it throws on the page. The "senses" gene in src/genes.json.
   Feel: on phones that allow it, two or three fading taps, like the ripple itself. Light: panels, buttons and headings catch it as it passes.
   Sound: made here, with no recordings, and off until someone presses Turn sound on. Each level has its own note, and the web's growth adds to the chord.
   With motion paused or reduced there is no vibration and no moving light; sound still follows its own button. */
(() => {
if (!(document.body.dataset.genes || '').split(' ').includes('senses')) return;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)'), still = () => window.field?.still ? window.field.still() : calm.matches;
const SCALE = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 15 / 8], STEPS = [1, 3 / 2, 2, 9 / 4, 5 / 2, 3, 4], cams = [...document.querySelectorAll('[data-cam]')];
const here = () => { let c = cams[0]; for (const s of cams) if (s.getBoundingClientRect().top < innerHeight * .55) c = s; const v = c?.dataset.cam; return v === 'above' ? 6 : v === 'floor' ? 0 : v >= 0 && v < 7 ? Math.round(v) : 3; };
const HUES = ['#ff6a6a', '#ff9a4d', '#ffd257', '#54e39a', '#58b4ff', '#8b8dff', '#d79bff'], plain = getComputedStyle(document.documentElement).getPropertyValue('--c').trim();
const hueAt = el => { const c = getComputedStyle(el).getPropertyValue('--c').trim(); return c && c !== plain ? c : HUES[here()]; };

/* ---------- sound ---------- */
let on = false, ac = null, out = null, sleep = 0; try { on = localStorage.getItem('sound') === 'on'; } catch {}
function wake() {
  const A = window.AudioContext || window.webkitAudioContext; if (!on || !A) return null;
  if (!ac) {
    ac = new A(); out = ac.createGain(); out.gain.value = 1.3; const soft = ac.createDynamicsCompressor(), room = ac.createConvolver(), wet = ac.createGain(), n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += .25 * ((Math.random() * 2 - 1) - low); d[i] = low * (1 - i / n) ** 3; } }      // a soft room
    room.buffer = b; wet.gain.value = .5; out.connect(soft); out.connect(room).connect(wet).connect(soft); soft.connect(ac.destination);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  clearTimeout(sleep); sleep = setTimeout(() => ac.suspend(), 9000); return ac;
}
function bowl(hz, loud, pan = 0, wait = 0, long = 2.6) {                       // a struck bowl: a few partials, slightly out of step, the high ones gone first
  const a = wake(); if (!a) return; const t = a.currentTime + wait + .01, side = a.createStereoPanner ? a.createStereoPanner() : a.createGain(); if (side.pan) side.pan.value = Math.max(-.8, Math.min(.8, pan)); side.connect(out);
  for (const [k, g, d] of [[1, 1, 1], [1.004, .5, .9], [2.01, .34, .6], [2.98, .16, .36]]) {
    const o = a.createOscillator(), v = a.createGain(), end = t + long * d; o.frequency.value = hz * k; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud * g, t + .014); v.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(v).connect(side); o.start(t); o.stop(end + .02); if (k === 1) o.onended = () => setTimeout(() => side.disconnect(), 900);
  }
}
const root = () => 130.81 * SCALE[here()];

/* ---------- light on the page ---------- */
function shine(x, y, force) {
  const speed = innerHeight * .85, hit = [];
  for (const el of document.querySelectorAll('.pane,.btn,.copy h1,.copy h2,.wrap>h2')) {
    const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const nx = Math.max(r.left, Math.min(r.right, x)), ny = Math.max(r.top, Math.min(r.bottom, y)); hit.push({ el, r, nx, ny, d: Math.hypot(nx - x, ny - y) });
  }
  hit.sort((a, b) => a.d - b.d); hit.length = Math.min(hit.length, 9); const hues = hit.map(h => hueAt(h.el));
  hit.forEach(({ el, r, nx, ny, d }, i) => {
    const delay = d / speed * 1000, time = { duration: 1100, delay, easing: 'ease-out' }, lit = Math.max(.25, 1 - d / innerHeight * .7) * Math.min(1, force);
    if (/^H/.test(el.tagName)) el.animate({ textShadow: ['0 0 0 transparent', `0 0 22px ${hues[i]}`, '0 0 0 transparent'], offset: [0, .25, 1] }, time);
    else { el.style.setProperty('--hue', hues[i]); el.style.setProperty('--tx', (nx - r.left | 0) + 'px'); el.style.setProperty('--ty', (ny - r.top | 0) + 'px'); el.animate({ opacity: [0, lit, 0], offset: [0, .22, 1] }, { ...time, pseudoElement: '::after' }); }
  });
  return hit.map(h => h.d / speed);
}

/* ---------- a touch ---------- */
window.senses = (x, y, force = 1, count = 0) => {
  const quiet = still(), passes = quiet ? [] : shine(x, y, force), pan = x / innerWidth * 1.6 - .8;
  if (!quiet && coarse.matches && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.([Math.round(14 * force), 70, 11, 95, 7]); } catch {}
  if (!on) return;
  const base = root(), up = 1 - y / innerHeight, step = STEPS[Math.max(0, Math.min(4, Math.round(up * 4)))], more = Math.min(3, Math.floor(count / 6));
  bowl(base, .2 * force, pan * .4, 0, 3.4); bowl(base * step * 2, .12 * force, pan);
  for (let i = 0; i < more; i++) bowl(base * STEPS[i + 1] * 2, .045, pan * (i % 2 ? -1 : 1), .09 * (i + 1), 2);      // the more the web has grown, the fuller the answer
  passes.filter(t => t > .12).slice(0, 4).forEach((t, i) => bowl(base * STEPS[2 + i] * 2, .03, pan * (i % 2 ? -.8 : .8), t, 1.2));       // what the ripple passes rings
};

window.senses.level = here;
window.senses.pluck = (x, y) => {                                            // small plucked notes along a drawn line, higher toward the top
  if (on) bowl(root() * 2 * STEPS[Math.max(0, Math.min(6, Math.floor((1 - y / innerHeight) * 7)))], .07, x / innerWidth * 1.6 - .8, 0, 1.1);
  if (coarse.matches && !still() && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(7); } catch {}
};

/* ---------- the rest of the page, when sound is on ---------- */
let last = -1, then = 0;
addEventListener('scroll', () => { if (!on || !ac || performance.now() - then < 250) return; then = performance.now(); const l = here(); if (last >= 0 && l !== last) bowl(65.4 * 2 * SCALE[l], .07, 0, 0, 3); last = l; }, { passive: true });
let over = null; addEventListener('pointerover', e => { if (!on || !ac || e.pointerType !== 'mouse') return; const a = e.target.closest?.('a,button,summary'); if (a && a !== over) bowl(root() * 4, .018, e.clientX / innerWidth * 1.6 - .8, 0, .7); over = a; }, { passive: true });
const buttons = document.querySelectorAll('[data-sound]'), label = () => buttons.forEach(b => { b.textContent = on ? 'Turn sound off' : 'Turn sound on'; });
if (window.AudioContext || window.webkitAudioContext) {
  buttons.forEach(b => { b.hidden = false; b.addEventListener('click', () => { on = !on; try { on ? localStorage.setItem('sound', 'on') : localStorage.removeItem('sound'); } catch {} label(); if (on) { last = here(); const r = root(); [1, 1.5, 2].forEach((k, i) => bowl(r * k * 2, .1, 0, i * .12)); } else ac?.suspend(); }); });
  label();
}
addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); });
})();
