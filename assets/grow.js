/* The site answers a little more fully the more someone comes back, stays and takes part. That is the "grow" gene in src/genes.json.
   growth() runs from 0 on a first visit toward 1 and never falls. Other scripts multiply by it: how far things open, how strong a ripple is, how full a sound.
   What it counts stays in this browser and is never sent: days visited, minutes of real use and things done. Where Europe's rules apply
   only the open tab is used. [data-forget] clears it. Nothing is ever locked behind it, and nothing here asks anyone to return. */
(() => {
if (!(document.body.dataset.genes || '').split(' ').includes('grow')) return;
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
const tabOnly = /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|$)/.test(zone), KEY = 'known';
let box = null; try { box = tabOnly ? sessionStorage : localStorage; } catch {}
let me = { days: 0, last: '', mins: 0, acts: 0 }; try { const s = JSON.parse(box.getItem(KEY)); if (s) for (const k of ['days', 'mins', 'acts']) me[k] = Math.max(0, Math.min(1e5, +s[k] || 0)); me.last = String(s?.last || ''); } catch {}
const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); if (me.last !== day) { me.days++; me.last = day; }
const keep = () => { try { box.setItem(KEY, JSON.stringify(me)); } catch {} }; keep();
window.growth = () => 1 - Math.exp(-(.2 * (me.days - 1) + .03 * me.mins + .01 * me.acts));
let used = 0, moved = performance.now(); const awake = () => moved = performance.now(); for (const e of ['pointermove', 'pointerdown', 'scroll', 'keydown']) addEventListener(e, awake, { passive: true });
setInterval(() => { if (document.hidden || performance.now() - moved > 30000) return; used += 5; if (used % 15 === 0) { me.mins = +(me.mins + .25).toFixed(2); keep(); } }, 5000);
const act = (n = 1) => { me.acts += n; keep(); };                             // depth: what someone does, not how long they stare
window.growth.act = act; window.growth.store = box;
let last = 0; addEventListener('click', () => { const t = performance.now(); if (t - last > 1500) { last = t; act(); } }, { passive: true });
addEventListener('toggle', e => { if (e.target.open) act(2); }, true); addEventListener('atdao:spark', () => act(8));
document.querySelectorAll('[data-forget]').forEach(b => { b.hidden = false; b.addEventListener('click', () => { me = { days: 1, last: day, mins: 0, acts: 0 }; try { box.removeItem(KEY); sessionStorage.removeItem('web'); sessionStorage.removeItem('need'); for (const k of ['atdao.balance', 'atdao.stars', 'atdao.door', 'mandala']) box.removeItem(k); } catch {} document.querySelector('[data-forgot]').textContent = 'Done. The site has forgotten you, and starts fresh.'; }); });
})();
