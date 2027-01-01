/* "Improve or challenge this" at every level: vote on an open question, or send an idea. Talks to votes/worker.js.
   Nothing is asked of any other server until someone opens the sheet, and nothing is sent until they press a button. */
(() => {
const me = document.currentScript, API = me.dataset.api, KEY = me.dataset.key, stars = JSON.parse(document.getElementById('merk-data')?.textContent || '{}');
const el = (t, x = '', p = {}) => Object.assign(document.createElement(t), { textContent: x }, p), how = t => t >= 1 ? 'Shown to be true' : t >= .75 ? 'Well supported' : 'A view, or not settled yet', oops = 'This isn’t working right now. Please try again later.';
/* This browser remembers its own vote, so it isn't asked twice. In Europe only until the tab closes, like the rest of the site. */
let zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
let box = null; try { box = /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta)|$)/.test(zone) ? sessionStorage : localStorage; } catch {}
let mine = {}; try { mine = JSON.parse(box.getItem('votes')) || {}; } catch {} const save = () => { try { box.setItem('votes', JSON.stringify(mine)); } catch {} };
const call = async (path, body) => { const r = await fetch(API + path, { ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), credentials: 'omit', referrerPolicy: 'no-referrer' }), j = await r.json(); if (!r.ok) throw Object.assign(Error(j.error), { said: true }); return j; };

/* Cloudflare's check that a person is there. It usually asks nothing. */
let ready = null, widget = null, settle = null;
const load = () => ready ||= new Promise((ok, no) => { const s = el('script', '', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', onload: () => ok(window.turnstile), onerror: () => { ready = null; s.remove(); no(Error()); } }); document.head.append(s); });
async function token() {
  const t = await load(); widget ??= t.render(check, { sitekey: KEY, theme: 'dark', execution: 'execute', appearance: 'interaction-only', callback: x => settle?.ok(x), 'error-callback': () => { settle?.no(Error()); return true; } });
  t.reset(widget); return new Promise((ok, no) => { settle = { ok, no }; t.execute(check); });
}

const sheet = el('dialog', '', { className: 'sheet' }), head = el('header'), title = el('h2', '', { id: 'sheet-name' }), votes = el('div'), form = el('form'), check = el('div'); sheet.setAttribute('aria-labelledby', 'sheet-name');
head.append(title, el('button', 'Close', { type: 'button', onclick: () => sheet.close() })); document.body.append(sheet); sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
const field = (t, hint, input) => { const a = el('label', t); a.append(el('small', hint), input); return a; };
const about = el('select', '', { name: 'target' }), idea = el('textarea', '', { name: 'says', maxLength: 280, minLength: 3, rows: 3, required: true }), source = el('input', '', { name: 'source', type: 'url', placeholder: 'https://', pattern: 'https://.*', maxLength: 300 }), send = el('button', 'Send it to be checked', { type: 'submit', className: 'main' }), told = el('p'); told.setAttribute('role', 'status');
form.append(field('What is it about?', 'The level, its center or one of its six points.', about), field('What should it say instead?', 'One clear idea, up to 280 characters.', idea), field('How do you know?', 'A link anyone can open. Leave it empty if it is a view.', source), el('small', 'Please leave out names and private details. Nobody else sees it until it has been checked.'), send, told);
form.onsubmit = async e => { e.preventDefault(); send.disabled = true; told.textContent = 'Sending…'; try { await call('/idea', { target: about.value, says: idea.value, source: source.value, token: await token() }); idea.value = source.value = ''; told.textContent = 'Thank you. It will be checked before anyone votes on it.'; } catch (x) { told.textContent = x.said ? x.message : oops; } send.disabled = false; };
sheet.append(head, votes, el('h3', 'Have something better, or think this is wrong?'), form, check);

const parts = id => { const s = document.getElementById(id), d = stars[id], l = [['', s.querySelector('h2').textContent, s.querySelector('.what').textContent]]; if (d) { l.push(['/c', d.c[0], d.c[1]]); for (const k of ['w', 't']) d[k].forEach((x, i) => l.push([`/${k}${i}`, x[0], x[1]])); } return l.map(([k, n, t]) => ({ key: id + k, name: n, says: t })); };
function side(name, x) { const d = el('div'), why = el('small', `${how(x.truth)}. ${x.because} `), url = x.sources?.[0]; if (url) why.append(el('a', 'See the source', { href: url, target: '_blank', rel: 'noopener nofollow ugc' })); d.append(el('small', name), el('p', `“${x.says}”`, { className: 'says' }), why); return d; }
function question(q, name) {
  const d = el('section'), pair = el('div', '', { className: 'pair' }), acts = el('div', '', { className: 'acts' }), tell = el('p', '', { className: 'tell' }); tell.setAttribute('role', 'status'); pair.append(side('What it says now', q.now), side('Suggested instead', q.idea));
  const count = `${q.people} ${q.people === 1 ? 'person has' : 'people have'} chosen so far. ${q.why}`, past = () => mine[q.id] && Date.now() > Date.parse(mine[q.id].until);
  const whys = el('div', '', { className: 'acts whys' }), send = async (choice, why, from) => {
    for (const x of [...acts.children, ...whys.children]) x.disabled = true; tell.textContent = 'Sending…'; let bad = '';
    try { const r = await call('/vote', { idea: q.id, choice, why, token: await token() }); if (choice === 'none') delete mine[q.id]; else mine[q.id] = { choice, why, until: r.until }; save(); } catch (x) { bad = x.said ? x.message : oops; }
    say(); if (bad) tell.textContent = bad; from.focus({ preventScroll: true });
  };
  const say = () => { const m = mine[q.id]; tell.textContent = !m ? count : past() ? 'Your vote is counted. Thank you.' : `Your vote is in. You can change it until ${new Date(m.until).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. If you like, say why.`; for (const b of acts.children) { b.setAttribute('aria-pressed', m?.choice === b.dataset.k); b.disabled = past(); } whys.hidden = !m || past(); for (const b of whys.children) { b.setAttribute('aria-pressed', m?.why === b.dataset.k); b.disabled = false; } };
  for (const [k, t] of [['idea', 'I prefer the suggestion'], ['now', 'Keep what it says now']]) { const b = el('button', t, { type: 'button', onclick: () => send(mine[q.id]?.choice === k ? 'none' : k, '', b) }); b.dataset.k = k; acts.append(b); }
  /* Why, in one tap and never in words: it tells the owner what to make better next, and it adds nothing to the count. */
  for (const [k, t] of [['truer', 'It is truer'], ['clearer', 'It is clearer'], ['moves', 'It moves me more']]) { const b = el('button', t, { type: 'button', onclick: () => send(mine[q.id].choice, mine[q.id].why === k ? '' : k, b) }); b.dataset.k = k; whys.append(b); }
  say(); d.append(el('h3', name), pair, acts, whys, tell, el('small', 'Think one of the two ratings is wrong? Send a link that shows it, below. A corrected rating starts the vote again.')); return d;
}
async function open(id) {
  const l = parts(id); title.textContent = `Improve or challenge ${l[0].name}`; sheet.style.setProperty('--c', document.getElementById(id).style.getPropertyValue('--c')); told.textContent = '';
  about.replaceChildren(...l.map(p => el('option', `${p.name}: ${p.says}`, { value: p.key }))); votes.replaceChildren(el('p', 'Looking for open questions…', { className: 'tell' })); sheet.showModal(); sheet.scrollTop = 0; load().catch(() => {});
  let q = null; try { q = (await call('/open')).open; } catch {} if (title.textContent !== `Improve or challenge ${l[0].name}`) return;
  const here = (q || []).filter(x => l.some(p => p.key === x.target)); votes.replaceChildren(...(here.length ? here.map(x => question(x, l.find(p => p.key === x.target).name)) : [el('p', q ? 'There is nothing to vote on here yet. Send the first idea.' : oops, { className: 'tell' })]));
}
for (const s of document.querySelectorAll('section.center')) { const d = el('div', '', { className: 'ask-center' }), copy = s.querySelector('.copy'); d.append(el('button', 'Improve or challenge this', { type: 'button', onclick: () => open(s.id) })); copy.insertBefore(d, copy.querySelector('.up')); }
})();
