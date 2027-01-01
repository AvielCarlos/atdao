/* Marks the current project on the side rail, and keeps the old home-page anchors working. */
(() => {
const moved = { contributions: 'contribute', 'user-dao': 'contribute', governance: 'contribute', vision: 'about', directive: 'about', 'how-it-works': 'connectome', 'whats-live': 'connectome' };
const home = document.body.dataset.page === 'home';
const go = () => { const to = moved[location.hash.slice(1)]; if (home && to) location.replace(document.querySelector(`nav a[data-key="${to}"]`).href); };
go(); addEventListener('hashchange', go);
const rail = document.querySelectorAll('.rail a');
if (rail.length) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    const a = document.querySelector(`.rail a[href="#${e.target.id}"]`); if (!a) return;
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-50% 0px -50% 0px' });
  rail.forEach(a => { const s = document.querySelector(a.hash); if (s) io.observe(s); });
}
/* something that opens below the edge of the screen looks as if nothing happened, so what was opened comes into view */
let pressed = null; addEventListener('click', e => { pressed = e.target.closest?.('summary')?.parentElement; }, true);      // a key press on a summary is a click too
document.querySelector('main').addEventListener('toggle', e => { const d = e.target; if (!d.open || d !== pressed) return; pressed = null; const r = d.getBoundingClientRect(), by = Math.min(r.bottom + 24 - innerHeight, r.top - 96); if (by > 0) scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, true);
/* the menu is a seed: the small seven circles in the header open into the large ones, and fold back into the small ones. The sheet sits in the browser's top layer, where nothing in the page can squeeze, move or blur it.
   It closes on Close, a link, an empty spot, Escape and the phone's Back button, and the page beneath rests and is out of reach until then */
const menu = document.querySelector('.menu');
if (menu) {
  const root = document.documentElement, sheet = menu.querySelector('.sheet'), key = menu.querySelector('summary'), shut = menu.querySelector('.shut'), web = menu.querySelector('.web'), nodes = [...sheet.querySelectorAll('.levels a')], behind = document.querySelectorAll('main,footer,.rail,.stops,.skip'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let watch = null, busy = null; const mid = r => [r.left + r.width / 2, r.top + r.height / 2];
  /* every circle travels between its own place and one point: the small seed, or the circle that was chosen */
  const fold = (to, out) => { if (calm.matches || !sheet.animate) return []; const time = out ? 610 : 1050, ease = 'cubic-bezier(.16,1,.3,1)', moves = [sheet.animate({ backgroundColor: out ? ['rgb(10,6,16)', 'rgba(10,6,16,0)'] : ['rgba(10,6,16,0)', 'rgb(10,6,16)'], backgroundSize: ['100% 100%', '100% 100%'] }, { duration: out ? 610 : 350, fill: 'both', easing: out ? 'ease-in' : 'ease-out' })];
    for (const [i, n] of [web, ...nodes].entries()) { const [x, y] = mid(n.getBoundingClientRect()), small = { transform: `translate(${to[0] - x}px,${to[1] - y}px) scale(.09) rotate(-60deg)`, opacity: 0 }, full = { transform: 'none', opacity: 1 }, wait = out || !i ? 0 : 35 * (n.style.getPropertyValue('--x') === '0' && n.style.getPropertyValue('--y') === '0' ? 0 : i);
      moves.push(n.animate(out ? [full, { opacity: 1, offset: .5 }, small] : [small, { opacity: 1, offset: .25 }, full], { duration: time, delay: wait, easing: out ? 'cubic-bezier(.6,0,.8,.4)' : ease, fill: 'both' })); }
    moves.push(sheet.querySelector('.pages').animate({ opacity: out ? [1, 0] : [0, 1], translate: out ? ['0 0', '0 17px'] : ['0 29px', '0 0'] }, { duration: out ? 350 : 610, delay: out ? 0 : 350, easing: ease, fill: 'both' })); return moves; };
  const rest = on => { root.classList.toggle('under', on); for (const x of behind) x.inert = on; if (!on) window.field?.kick?.(); };
  const open = () => { if (menu.open) return; menu.open = true; try { sheet.popover = 'manual'; sheet.showPopover(); } catch {} sheet.scrollTop = 0; rest(true);
    const now = document.querySelector('.rail a[aria-current]')?.hash; for (const a of nodes) { if (home && a.hash === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    busy = fold(mid(key.querySelector('svg').getBoundingClientRect()), false); shut.focus({ preventScroll: true }); if (window.CloseWatcher) { watch = new CloseWatcher(); watch.onclose = () => close(); } };
  const close = (to, fast) => { if (!menu.open || sheet.classList.contains('going')) return; sheet.classList.add('going'); watch?.destroy(); watch = null; busy?.forEach(m => m.cancel()); for (const x of behind) x.inert = false;
    const done = () => { moves.forEach(m => m.cancel()); sheet.classList.remove('going'); rest(false); try { sheet.hidePopover(); } catch {} menu.open = false; if (!to) key.focus({ preventScroll: true }); }, moves = fast ? [] : fold(to || mid(key.querySelector('svg').getBoundingClientRect()), true);
    if (moves.length) { let ended = false; const once = () => { if (!ended) { ended = true; done(); } }; Promise.all(moves.map(m => m.finished)).then(once, once); setTimeout(once, 900); } else done(); };
  key.addEventListener('click', e => { e.preventDefault(); open(); });
  sheet.addEventListener('click', e => { const a = e.target.closest('a'); if (a) { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) close(mid(a.getBoundingClientRect())); } else close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) close(); }); addEventListener('popstate', () => { if (!sheet.classList.contains('going')) close(null, true); }); addEventListener('pagehide', () => close([0, 0], true));
  matchMedia('(max-width:900px)').addEventListener('change', e => { if (!e.matches) close(null, true); });
}
})();
/* arrival: what is still below the screen waits a little lower, then rises once (assets/look.css). Nothing waits if motion is unwelcome, or if this can't run */
(() => {
if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver || !getComputedStyle(document.documentElement).getPropertyValue('--open')) return;
const go = () => { const all = [...document.querySelectorAll('main :is(.center .copy,.gather .wrap,.below .wrap,.join .wrap)>*,main .pane:not(.copy .pane)')].filter(x => x.getClientRects().length && x.getBoundingClientRect().top > innerHeight && !x.closest('.wait') && !x.matches('.merk') && getComputedStyle(x).position !== 'absolute');
  const io = new IntersectionObserver(es => { let i = 0; for (const { target: x, isIntersecting: on, boundingClientRect: r } of es) if (on || r.top < 0) { io.unobserve(x); x.style.setProperty('--i', on ? Math.min(i++, 6) : 0); x.classList.add('came'); x.classList.remove('wait'); setTimeout(() => x.classList.remove('came'), 2600); } }, { rootMargin: '0px 0px -2% 0px' });
  for (const x of all) { x.classList.add('wait'); io.observe(x); } };
if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
/* away: a mouse that has been here and leaves lets the page rest a little darker. Never for touch, never while someone uses the keyboard, and never before the mouse really moved: browsers send one still mouse event of their own as a page loads (FAMILY.md, "Away") */
(() => {
const body = document.body, page = document.documentElement; let keys = false, seen = false, wait = 0, at = '';
const back = () => { clearTimeout(wait); body.classList.remove('away'); };
page.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse' || !seen || keys) return; clearTimeout(wait); wait = setTimeout(() => body.classList.add('away'), 350); });
for (const n of ['pointerenter', 'pointermove']) page.addEventListener(n, e => { const now = e.clientX + ' ' + e.clientY; if (e.pointerType === 'mouse' && now !== at) { if (at) { seen = true; keys = false; } at = now; } back(); }, { passive: true });
addEventListener('pointerdown', back, { passive: true }); addEventListener('keydown', () => { keys = true; back(); });
})();
