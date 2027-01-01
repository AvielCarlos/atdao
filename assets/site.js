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
/* the menu covers the page. It closes on a link, on Close, on an empty spot, with Escape and with the phone's Back button, and the page beneath is out of reach until then */
const menu = document.querySelector('.menu');
if (menu) {
  const sheet = menu.querySelector('div'), key = menu.querySelector('summary'), behind = document.querySelectorAll('main,footer,.rail,.stops,.skip'); let watch = null;
  const close = () => { menu.open = false; };
  menu.addEventListener('click', e => { if (e.target.closest('a') || !e.target.closest('summary,a')) close(); });
  menu.addEventListener('toggle', () => { const on = menu.open; for (const x of behind) x.inert = on; watch?.destroy(); watch = null;
    if (!on) { if (sheet.contains(document.activeElement) || document.activeElement === document.body) key.focus({ preventScroll: true }); return; }
    const now = document.querySelector('.rail a[aria-current]')?.hash; for (const a of sheet.querySelectorAll('.levels a')) { if (home && a.hash === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    sheet.scrollTop = 0; if (window.CloseWatcher) { watch = new CloseWatcher(); watch.onclose = close; } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) close(); });
  addEventListener('popstate', close);
  matchMedia('(max-width:900px)').addEventListener('change', e => { if (!e.matches) close(); });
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
