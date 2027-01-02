/* Counts visits, never people. Main measures: active time on a page, active time in a visit, and days someone comes back.
   Beside them: depth (how far down, in quarters), acts (things touched or opened) and helped (one optional question).
   Same fields as organism/mind.js: time, session, nth, freedom. What visitors are told: /privacy/.
   It sends steps ("home stayed 60 seconds"), not exact times. Averages come from how many visits reach each step. */
(() => {
const me = document.currentScript, page = document.body.dataset.page || 'other', DAY = 864e5, BREAK = 18e5;
const TIME = [10, 30, 60, 120, 300, 600], SESSION = [...TIME, 1200, 1800], DEPTH = [25, 50, 75, 100], ACTS = [1, 3, 10, 30];
let store = null; try { store = localStorage; store.getItem('count'); } catch {}
const get = k => { try { return store?.getItem(k); } catch { return null; } }, put = (k, v) => { try { store?.setItem(k, v); } catch {} };

const choice = document.querySelector('[data-count-choice]');
if (choice && store) {
  const show = () => { const off = get('count') === 'off'; choice.textContent = off ? 'Count my visits again' : 'Stop counting my visits'; choice.previousElementSibling.textContent = off ? 'Your visits are not counted in this browser.' : ''; };
  choice.hidden = false; show();
  choice.addEventListener('click', () => { const off = get('count') === 'off'; try { ['visit', 'days'].forEach(k => store.removeItem(k)); } catch {} put('count', off ? 'on' : 'off'); show(); });
}
const off = () => get('count') === 'off';
/* Only the page at its own address counts, so a copy shown somewhere else on the site, such as a preview, sends nothing. */
let own = ''; try { own = new URL(document.querySelector('link[rel=canonical]').href).pathname; } catch {}
const live = (location.hostname === 'atdao.org' || self.COUNT_TEST) && own === location.pathname;
if (!live || off() || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || (navigator.webdriver && !self.COUNT_TEST)) return;

/* Europe asks for permission before anything is kept in a browser, so there nothing is: each page is counted by itself. */
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
const keep = store && !/^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|$)/.test(zone);

/* One name at a time, such as "atdao time home 30". Nothing else goes with it. What may be sent is listed in count/worker.js. */
const send = body => { fetch(me.dataset.to, { method: 'POST', body, credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer' }).catch(() => {}); };
const tell = what => send('atdao ' + what);
send('atdao.org' + location.pathname);

/* Where a visit came from, as one of six kinds. The address itself is never sent. */
let host = ''; try { host = new URL(document.referrer).hostname; } catch {}
const is = list => new RegExp(`(^|\\.)(${list})$`).test(host);
if (host !== location.hostname) tell('from ' + (!host ? 'direct' : is('atdao\\.org|aventi\\.app|eventbeautification\\.ca|musicalsummaries\\.com|avielcarlos\\.github\\.io') ? 'ours'
  : is('chatgpt\\.com|openai\\.com|perplexity\\.ai|claude\\.ai|gemini\\.google\\.com|copilot\\.microsoft\\.com') ? 'ai' : is('google\\.[a-z.]+|bing\\.com|duckduckgo\\.com|yahoo\\.com|ecosia\\.org|search\\.brave\\.com') ? 'search'
  : is('facebook\\.com|instagram\\.com|t\\.co|x\\.com|reddit\\.com|linkedin\\.com|lnkd\\.in|youtube\\.com|tiktok\\.com|t\\.me|telegram\\.org|linktr\\.ee') ? 'social' : 'elsewhere'));

/* Until the front door opens, its touches belong to the puzzle, not to the page behind it. */
const shut = () => document.documentElement.classList.contains('locked');
/* How many meet the puzzle, solve it or walk past it. */
let met = false;
addEventListener('atdao:entered', e => { const how = e.detail?.how; if (met && !off() && (how === 'solved' || how === 'skip')) tell('door ' + how); });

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

/* depth and acts. Acts weigh the same as in assets/grow.js: a touch 1, an opened answer 2, a found spark 8. */
let deep = 0, acts = 0, touched = 0;
const reach = (steps, was, is, say) => steps.forEach(n => { if (was < n && is >= n) tell(say(n)); });
const act = n => { if (off() || shut()) return; const a = acts; acts += n; reach(ACTS, a, acts, k => `acts ${page} ${k}`); };
document.addEventListener('pointerdown', e => { if (e.target.closest?.('[data-helped]') || e.timeStamp - touched < 1500 && touched) return; touched = e.timeStamp; act(1); }, { passive: true });
document.addEventListener('toggle', e => { if (e.target.open && e.target.matches?.('details')) act(2); }, true);
addEventListener('atdao:spark', () => act(8));

/* helped: shown once in a visit, and seen counts as shown. Where nothing is kept, only the first page of a visit asks. */
const ask = document.querySelector('[data-helped]'), first = !document.referrer.startsWith(location.origin + '/');
if (ask && (visit ? !visit.h : first)) {
  ask.hidden = false;
  const seen = new IntersectionObserver(x => {
    if (!x.some(e => e.isIntersecting) || off()) return;
    seen.disconnect(); tell('asked ' + page);
    if (visit) { visit.h = 1; put('visit', JSON.stringify(visit)); }
  }, { threshold: .5 });
  seen.observe(ask);
  const said = ask.querySelector('[role=status]'), MISSING = { lost: 'I couldn’t find it', unclear: 'It wasn’t clear', much: 'It was too much', broken: 'Something didn’t work' };
  ask.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.missing) { if (!off()) tell(`missing ${page} ${b.dataset.missing}`); said.textContent = 'Thank you. That tells us what to make better.'; said.focus({ preventScroll: true }); ask.querySelector('.row').remove(); return; }
    if (ask.dataset.done) return;
    ask.dataset.done = 1; if (!off()) tell(`helped ${page} ${b.value}`);
    said.textContent = b.value === 'yes' ? 'Thank you. We will do more of what helped.' : 'Thank you for saying so. If you like, tap what was missing.';
    said.tabIndex = -1; said.focus({ preventScroll: true }); ask.querySelector('.row').remove();
    if (b.value === 'no') {
      const row = document.createElement('div'); row.className = 'row missing';
      row.append(...Object.entries(MISSING).map(([k, t]) => { const o = document.createElement('button'); o.type = 'button'; o.className = 'btn'; o.dataset.missing = k; o.textContent = t; return o; })); said.after(row);
    }
  });
}

let here = 0, active = now, last = now;
const wake = () => { active = Date.now(); };
['scroll', 'pointerdown', 'pointermove', 'keydown', 'touchstart'].forEach(e => addEventListener(e, wake, { passive: true }));
setInterval(() => {
  const t = Date.now(), dt = t - last; last = t;
  if (document.hidden || dt > 5000 || off()) return;
  if (t - active > 3e4 && ![...document.querySelectorAll('audio,video')].some(m => !m.paused && !m.muted)) return;
  if (!met && shut() && document.querySelector('#door .d-words')) { met = true; tell('door met'); }
  const a = here; here += dt / 1000;
  if (here >= 3) { const d = Math.min(100, Math.ceil((scrollY + innerHeight + 2) / document.documentElement.scrollHeight * 100)); if (d > deep) { const was = deep; deep = d; reach(DEPTH, was, deep, k => `depth ${page} ${k}`); } }
  TIME.forEach(s => { if (a < s && here >= s) tell(`time ${page} ${s}`); });
  if (!visit) return;
  try { const v = JSON.parse(get('visit')); if (v && v.s > visit.s) visit = v; } catch {}         // another tab may have moved it on
  const b = visit.s; visit = { ...visit, s: b + dt / 1000, at: t };
  SESSION.forEach(s => { if (b < s && visit.s >= s) tell(`session ${s}`); });
  put('visit', JSON.stringify(visit));
}, 1000);

/* freedom: they went where they were going. Counted once per page view, and never which link. */
let went = false;
document.addEventListener('click', e => { const a = e.target.closest?.('main a[href^="http"]'); if (a && !went && !off() && new URL(a.href).host !== location.host) { went = true; tell('freedom ' + page); } });
})();
