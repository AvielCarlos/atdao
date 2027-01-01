/* What a touch feels and sounds like, and the light it throws on the page. The "senses" gene in src/genes.json.
   Feel: on phones that allow it, two or three fading taps, like the ripple itself. Light: panels, buttons and headings catch it as it passes.
   Sound: made here, with no recordings, and off until someone turns it on. Nothing on the site needs sound to be found or solved. Each level has its own note, and the web's growth adds to the chord.
   Hints: a ripple echoes back from anything hidden (.spark:not(.lit), [data-hint]), from its own side and distance; the pointer hears it come closer.
   With motion paused or reduced there is no vibration and no moving light; sound still follows its own button. */
(() => {
if (!(document.body.dataset.genes || '').split(' ').includes('senses')) return;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)'), still = () => window.field?.still ? window.field.still() : calm.matches;
/* seven notes from steps of three, folded into one octave round the heart: root and crown mirror each other, and so on inward */
const SCALE = [1, 9 / 8, 32 / 27, 4 / 3, 3 / 2, 128 / 81, 16 / 9], STEPS = [1, 3 / 2, 2, 9 / 4, 5 / 2, 3, 4], cams = [...document.querySelectorAll('[data-cam]')];
const here = () => { let c = cams[0]; for (const s of cams) if (s.getBoundingClientRect().top < innerHeight * .55) c = s; const v = c?.dataset.cam; return v === 'above' ? 6 : v === 'floor' ? 0 : v >= 0 && v < 7 ? Math.round(v) : 3; };
const HUES = ['#ff6a6a', '#ff9a4d', '#ffd257', '#54e39a', '#58b4ff', '#8b8dff', '#d79bff'], plain = getComputedStyle(document.documentElement).getPropertyValue('--c').trim();
const hueAt = el => { const c = getComputedStyle(el).getPropertyValue('--c').trim(); return c && c !== plain ? c : HUES[here()]; };

/* ---------- sound ---------- */
let on = false, found = false, ac = null, out = null, sleep = 0, bowls = null, sung = null, again = 0, lull = 0; try { const s = localStorage.getItem('sound'); on = s === 'on'; found = !!s; } catch {}
function wake() {
  const A = window.AudioContext || window.webkitAudioContext; if (!on || !A) return null;
  if (!ac) {
    ac = new A(); out = ac.createGain(); out.gain.setValueAtTime(.45, ac.currentTime); out.gain.linearRampToValueAtTime(1.3, ac.currentTime + 25); const soft = ac.createDynamicsCompressor(), room = ac.createConvolver(), wet = ac.createGain(), n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += .25 * ((Math.random() * 2 - 1) - low); d[i] = low * (1 - i / n) ** 3; } }      // a soft room
    room.buffer = b; wet.gain.value = .5; out.connect(soft); out.connect(room).connect(wet).connect(soft); soft.connect(ac.destination);
    sung = ac.createGain(); sung.gain.value = 1.1; sung.connect(soft); sung.connect(room);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  clearTimeout(sleep); sleep = setTimeout(() => ac.suspend(), 9000); return ac;
}
function bowl(hz, loud, pan = 0, wait = 0, long = 2.6) { const ring = RING[here()];                       // a struck bowl: a few partials, slightly out of step, the high ones gone first
  const a = wake(); if (!a) return; const t = a.currentTime + wait + .01, side = a.createStereoPanner ? a.createStereoPanner() : a.createGain(); if (side.pan) side.pan.value = Math.max(-.8, Math.min(.8, pan)); side.connect(out);
  for (const [k, g, d] of [[1, 1, 1], [1.004, .5, .9], [2.01, .34, .6], [2.98, .16, .36]]) {
    const o = a.createOscillator(), v = a.createGain(), end = t + long * d * ring; o.frequency.value = hz * k; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud * g, t + .014); v.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(v).connect(side); o.start(t); o.stop(end + .02); if (k === 1) o.onended = () => setTimeout(() => side.disconnect(), 900);
  }
}
const RING = [.75, 1.05, .7, 1, 1.35, .85, 1.5];                                // how long each level's element rings
const root = () => 130.81 * SCALE[here()];

/* ---------- light on the page ---------- */
const lit = new WeakMap();                                                     // a part still glowing finishes first, so quick taps never make it strobe
function shine(x, y, force) {
  const speed = innerHeight * .85, hit = [];
  for (const el of document.querySelectorAll('.pane,.btn,.copy h1,.copy h2,.wrap>h2')) {
    const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || lit.get(el) > performance.now()) continue;
    const nx = Math.max(r.left, Math.min(r.right, x)), ny = Math.max(r.top, Math.min(r.bottom, y)); hit.push({ el, r, nx, ny, d: Math.hypot(nx - x, ny - y) });
  }
  hit.sort((a, b) => a.d - b.d); hit.length = Math.min(hit.length, 9); const hues = hit.map(h => hueAt(h.el));
  hit.forEach(({ el, r, nx, ny, d }, i) => {
    const delay = d / speed * 1000, time = { duration: 1900, delay, easing: 'ease-in-out' }, glow = Math.max(.25, 1 - d / innerHeight * .7) * .5 * Math.min(1, force); lit.set(el, performance.now() + delay + 1900);
    if (/^H/.test(el.tagName)) el.animate({ textShadow: ['0 0 0 transparent', `0 0 22px color-mix(in srgb,${hues[i]} 60%,transparent)`, '0 0 0 transparent'], offset: [0, .4, 1] }, time);
    else { el.style.setProperty('--hue', hues[i]); el.style.setProperty('--tx', (nx - r.left | 0) + 'px'); el.style.setProperty('--ty', (ny - r.top | 0) + 'px'); el.animate({ opacity: [0, glow, 0], offset: [0, .4, 1] }, { ...time, pseudoElement: '::after' }); }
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
  echo(x, y);
  passes.filter(t => t > .12).slice(0, 4).forEach((t, i) => bowl(base * STEPS[2 + i] * 2, .03, pan * (i % 2 ? -.8 : .8), t, 1.2));       // what the ripple passes rings
};

window.senses.level = here; window.senses.sound = () => on; window.senses.note = (hz, loud = .06, pan = 0, wait = 0, long = 1.2) => { if (on) bowl(hz, Math.min(.2, loud), pan, wait, long); };
/* the three meanings, heard: giving is the center's note falling as four others take it up, balance is a mirrored pair trading loudness, and alignment is two notes a hair apart sliding into one. k is how strongly it shows */
window.senses.meaning = (what, level, k = 1) => {
  if (!on || !k || !navigator.userActivation?.hasBeenActive) return; const low = 130.81, give = Math.min(.95, .55 * k);
  if (what === 'give') { bowl(low * SCALE[3], .15 * (1 - give), 0, 0, 1.2); bowl(low * SCALE[3], .15 * give, 0, 0, .5); [0, 2, 4, 6].forEach((i, n) => bowl(low * 2 * SCALE[i], .3 * give / 4, (n - 1.5) * .4, .35 + n * .2, 3.1)); }
  if (what === 'balance') { const i = level === 3 ? 2 : level, far = i < 3 ? -.4 : .4; bowl(low * SCALE[i], .07 * k, far, 0, 3.1); bowl(low * SCALE[6 - i], .07 * k, -far, 1.82, 3.1); }
  if (what === 'align') { const a = wake(); if (!a) return; const t = a.currentTime + .03, long = 1.82 * k, v = a.createGain(), hz = low * SCALE[3]; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.1, t + .12); v.gain.setValueAtTime(.1, t + long); v.gain.exponentialRampToValueAtTime(.0001, t + long + 2.6); v.connect(out);
    for (const off of [1, 0]) { const o = a.createOscillator(); o.frequency.setValueAtTime(hz * (1 + .012 * off), t); if (off) for (let n = 1; n <= 20; n++) o.frequency.linearRampToValueAtTime(hz * (1 + .012 * (1 - n / 20) ** 4), t + long * n / 20); o.connect(v); o.start(t); o.stop(t + long + 2.7); if (!off) o.onended = () => setTimeout(() => v.disconnect(), 900); } }
};
window.senses.pluck = (x, y) => {                                            // small plucked notes along a drawn line, higher toward the top
  if (on) bowl(root() * 2 * STEPS[Math.max(0, Math.min(6, Math.floor((1 - y / innerHeight) * 7)))], .07, x / innerWidth * 1.6 - .8, 0, 1.1);
  if (coarse.matches && !still() && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(7); } catch {}
};

/* each chakra is a singing bowl, rubbed by its own turning (assets/bowls.js). Silent like the rest until sound has been found */
window.senses.spin = speed => {
  if (!on || !window.Bowls || document.hidden || !navigator.userActivation?.hasBeenActive) return; const busy = speed.some(v => Math.abs(v) > .06), now = performance.now();
  if (!bowls) { if (!busy || !wake()) return; bowls = Bowls(ac, sung, { tune: window.field?.feel }); } if ((busy || !bowls.quiet()) && now > again) { again = now + 1000; wake(); bowls.deepen(window.senses.known ?? window.growth?.()); } bowls.spin(speed);
  clearTimeout(lull); const ring = () => { bowls.spin(Array(7).fill(0)); if (!bowls.quiet() && ac.state === 'running') lull = setTimeout(ring, 50); }; lull = setTimeout(ring, 200);      // no more frames, as under the open menu: the bowls ring out by themselves
};

/* ---------- hints ---------- */
const hidden = () => [...document.querySelectorAll('.spark:not(.lit),[data-hint]')].map(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }).filter(h => h.w);
function echo(x, y) {
  const all = hidden(); if (!all.length) return; const base = root() * 4, seen = all.filter(h => h.y > 0 && h.y < innerHeight && h.x > 0 && h.x < innerWidth);
  for (const h of seen.slice(0, 2)) { const wait = .45 + Math.hypot(h.x - x, h.y - y) / innerHeight * .9, pan = h.x / innerWidth * 1.6 - .8; bowl(base * 1.5, .05, pan, wait, .9); bowl(base * 2, .035, pan, wait + .13, 1.1); }
  if (!seen.length) { const near = all.reduce((a, b) => Math.abs(a.y) < Math.abs(b.y) ? a : b), up = near.y < 0; [0, 1].forEach(i => bowl(base * (up === !!i ? 1.5 : 1), .016, 0, .7 + i * .16, .8)); }      // out of sight: two faint notes, rising for above and falling for below
}
let near = 1e9, heard = 0;
addEventListener('pointermove', e => {
  if (!on || !ac || e.pointerType !== 'mouse' || e.buttons || performance.now() - heard < 240) return; heard = performance.now();
  let best = 1e9, at = null; for (const h of hidden()) { const d = Math.hypot(h.x - e.clientX, h.y - e.clientY); if (d < best) { best = d; at = h; } }
  if (best < 190 && best < near - 22) bowl(root() * 4 * (1 + Math.floor((190 - best) / 48) * .25), .012 + .03 * (1 - best / 190), at.x / innerWidth * 1.6 - .8, 0, .6);      // warmer
  near = best;
}, { passive: true });
addEventListener('atdao:spark', () => { if (on) [1, 5 / 4, 3 / 2, 2, 5 / 2].forEach((k, i) => bowl(root() * 2 * k, .09, (i - 2) * .25, .1 + i * .11, 2.6)); });
addEventListener('toggle', e => { if (on && ac && e.target.matches?.('details')) [1, 1.5].forEach((k, i) => bowl(root() * 4 * (e.target.open ? k : 2.5 - k), .03, 0, i * .09, .8)); }, true);

/* ---------- the rest of the page, when sound is on ---------- */
let last = -1, then = 0;
addEventListener('scroll', () => { if (!on || !ac || performance.now() - then < 250) return; then = performance.now(); const l = here(); if (last >= 0 && l !== last) bowl(65.4 * 2 * SCALE[l], .07, 0, 0, 3); last = l; }, { passive: true });
let over = null; addEventListener('pointerover', e => { if (!on || !ac || e.pointerType !== 'mouse') return; const a = e.target.closest?.('a,button,summary'); if (a && a !== over) { const pan = e.clientX / innerWidth * 1.6 - .8; bowl(root() * 4, .018, pan, 0, .7); if (a.host && a.host !== location.host) bowl(root() * 6, .012, pan, .08, .7); } over = a; }, { passive: true });
const buttons = document.querySelectorAll('[data-sound]'), label = () => buttons.forEach(b => { const t = on ? 'Turn sound off' : 'Turn sound on'; if (b.dataset.sound === 'icon') { b.setAttribute('aria-label', t); b.title = t; b.classList.toggle('mute', !on); } else b.textContent = t; });
if (window.AudioContext || window.webkitAudioContext) {
  /* the switch is something to find: a silent bell at the throat. Ringing it turns sound on, and from then on the speaker stays at the top of every page */
  const bell = document.querySelector('[data-bell]'), show = () => buttons.forEach(b => b.hidden = !found); show();
  if (bell) { bell.hidden = false; bell.classList.toggle('rung', found && on); bell.addEventListener('click', () => { const first = !found; found = true; if (!on) buttons[0].click(); else bowl(root() * 2, .12); show(); bell.classList.add('rung');
    if (first) { const p = document.createElement('p'); p.className = 'kept'; p.setAttribute('role', 'status'); document.body.append(p); p.textContent = 'You found its voice. The speaker at the top turns it off.'; setTimeout(() => p.remove(), 6000); } }); }
  buttons.forEach(b => { b.addEventListener('click', () => { on = !on; try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch {} label(); if (on) { last = here(); const r = root(); [1, 1.5, 2].forEach((k, i) => bowl(r * k * 2, .1, 0, i * .12)); } else { bowls?.stop(); ac?.suspend(); } }); });
  label();
}
addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend(); });
})();
