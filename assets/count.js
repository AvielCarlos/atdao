/* Counts visits, never people. Main measures: active time on a page, active time in a visit, and days someone comes back.
   Same fields as organism/mind.js: time, session, nth, freedom. What visitors are told: /privacy/.
   It sends steps ("home stayed 60 seconds"), not exact times. Averages come from how many visits reach each step. */
(() => {
const me = document.currentScript, page = document.body.dataset.page || 'other', DAY = 864e5, BREAK = 18e5;
const TIME = [10, 30, 60, 120, 300, 600], SESSION = [...TIME, 1200, 1800];
let store = null; try { store = localStorage; store.getItem('count'); } catch {}
const get = k => { try { return store?.getItem(k); } catch { return null; } }, put = (k, v) => { try { store?.setItem(k, v); } catch {} };

const choice = document.querySelector('[data-count-choice]');
if (choice && store) {
  const show = () => { const off = get('count') === 'off'; choice.textContent = off ? 'Count my visits again' : 'Stop counting my visits'; choice.previousElementSibling.textContent = off ? 'Your visits are not counted in this browser.' : ''; };
  choice.hidden = false; show();
  choice.addEventListener('click', () => { const off = get('count') === 'off'; try { ['visit', 'days'].forEach(k => store.removeItem(k)); } catch {} put('count', off ? 'on' : 'off'); show(); });
}
const off = () => get('count') === 'off';
const live = location.hostname === 'atdao.org' || self.COUNT_TEST;
if (!live || off() || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || (navigator.webdriver && !self.COUNT_TEST)) return;

/* Europe asks for permission before anything is kept in a browser, so there nothing is: only time on the page is counted. */
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
const keep = store && !/^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|$)/.test(zone);

const send = (p, event) => {
  const u = new URL(`https://${me.dataset.site}.goatcounter.com/count`);
  u.search = new URLSearchParams({ p, t: document.title, r: event ? '' : document.referrer.split(/[?#]/)[0], e: !!event, rnd: Math.random().toString(36).slice(2) });
  fetch(u, { mode: 'no-cors', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer' }).catch(() => {});
};
const tell = what => send('atdao ' + what, true);
send('atdao.org' + location.pathname);

const now = Date.now();
let visit = null;
if (keep) {
  try { visit = JSON.parse(get('visit')); } catch {}
  if (!visit || !(now - visit.at < BREAK) || !(visit.s >= 0)) visit = { s: 0, at: now };
  let days = []; try { days = JSON.parse(get('days')) || []; } catch {}
  const midnight = new Date().setHours(0, 0, 0, 0);
  days = (Array.isArray(days) ? days : []).filter(d => midnight - d < 28 * DAY);
  if (!days.includes(midnight)) { days.push(midnight); tell('nth ' + (days.length - 1)); put('days', JSON.stringify(days)); }
  put('visit', JSON.stringify(visit));
}

let here = 0, active = now, last = now;
const wake = () => { active = Date.now(); };
['scroll', 'pointerdown', 'pointermove', 'keydown', 'touchstart'].forEach(e => addEventListener(e, wake, { passive: true }));
setInterval(() => {
  const t = Date.now(), dt = t - last; last = t;
  if (document.hidden || dt > 5000 || off()) return;
  if (t - active > 3e4 && ![...document.querySelectorAll('audio,video')].some(m => !m.paused && !m.muted)) return;
  const a = here; here += dt / 1000;
  TIME.forEach(s => { if (a < s && here >= s) tell(`time ${page} ${s}`); });
  if (!visit) return;
  try { const v = JSON.parse(get('visit')); if (v && v.s > visit.s) visit = v; } catch {}         // another tab may have moved it on
  const b = visit.s; visit = { s: b + dt / 1000, at: t };
  SESSION.forEach(s => { if (b < s && visit.s >= s) tell(`session ${s}`); });
  put('visit', JSON.stringify(visit));
}, 1000);

/* freedom: they went where they were going. Counted once per page view, and never which link. */
let went = false;
document.addEventListener('click', e => { const a = e.target.closest?.('main a[href^="http"]'); if (a && !went && !off() && new URL(a.href).host !== location.host) { went = true; tell('freedom ' + page); } });
})();
