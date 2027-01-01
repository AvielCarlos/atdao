/* Fills the podium, and runs the country chooser on /top-websites/. The first list is already in the page; the chooser swaps in another one. */
(() => {
const here = document.currentScript.src, D = JSON.parse(document.getElementById('top-data').textContent), $ = s => document.querySelector(s), pick = $('#country');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const src = id => D.sites[id][3] ? new URL(`logos/${id}.webp`, here).href : '';
const logo = id => { const [name, , , has, light] = D.sites[id], n = el('span', 'logo' + (has && light ? ' dark' : ''), has ? null : name[0].toUpperCase()); n.setAttribute('aria-hidden', 'true'); if (has) { const i = el('img'); i.src = src(id); i.alt = ''; i.loading = 'lazy'; n.append(i); } return n; };
const move = (rank, old) => { const [cls, text] = !D.before ? ['', ''] : old == null ? ['new', 'New'] : old > rank ? ['rise', `Up ${old - rank}`] : old < rank ? ['fall', `Down ${rank - old}`] : ['', 'Same']; return el('i', cls, text); };
const name = id => { const b = el('b', '', D.to[id] ? null : D.sites[id][0]); if (D.to[id]) { const a = el('a', '', D.sites[id][0]); a.href = D.to[id]; b.append(a); } return b; };
const podium = rows => window.topPodium?.show(rows.slice(0, 3).map(([id]) => ({ img: src(id), letter: D.sites[id][0][0].toUpperCase(), light: D.sites[id][4] })));
if (!pick) return podium(D.lists.here);
function show(code, push) {
  const rows = D.lists[code]; if (!rows) return;
  pick.value = code; const where = code === 'world' ? 'the world' : D.names[code];
  document.querySelectorAll('[data-where]').forEach(n => n.textContent = where);
  $('.steps3').replaceChildren(...rows.slice(0, 3).map(([id], k) => { const li = el('li'); li.append(logo(id), name(id), el('span', '', D.sites[id][1])); li.value = k + 1; return li; }));
  $('.ranks').replaceChildren(...rows.slice(3).map(([id, n, old], k) => { const li = el('li'), d = el('div'); d.append(name(id), el('span', '', D.sites[id][2] || D.sites[id][1])); li.append(el('em', '', k + 4), logo(id), d, el('small', '', n.toLocaleString(document.documentElement.lang)), move(k + 4, old)); return li; }));
  $('#few').hidden = rows.length >= 10; podium(rows);
  if (push) history.replaceState(null, '', code === 'world' ? location.pathname : '#' + code.toLowerCase());
}
const fromHash = () => { const c = location.hash.slice(1).toUpperCase(); return D.lists[c] ? c : ''; };
pick.addEventListener('change', () => show(pick.value, true));
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); show(a.dataset.go, true); $('#top').scrollIntoView(); pick.focus({ preventScroll: true }); }));
addEventListener('hashchange', () => fromHash() && show(fromHash()));
if (fromHash()) show(fromHash()); else podium(D.lists.world);
})();
