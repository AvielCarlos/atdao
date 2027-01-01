/* Lets anyone say how any part of a page felt, in one tap, and thanks them for it.

   <script src="/ask.js" data-to="https://an-address-that-counts" data-page="chakras"
           data-songs="https://…/songs.json" data-news="https://…/news.json" defer></script>

   It adds one small question to the end of every <section id> inside <main>. Without data-to it adds nothing, because asking
   people for an answer that goes nowhere would be dishonest. It sends the page, the part, the answer and any words they typed.
   No name, no cookie, no visitor number. The thank-you is the same for every answer, so nobody is paid to be nice,
   and it comes once per part in 28 days, so there is nothing to farm. The thank-you is one Musical Summaries song, any one the
   person chooses from data-songs. data-news is {"part id": "what people's answers changed"}, shown beside the question. Answers here are never posted as public reviews. */
(root => {
const DAY = 864e5, KEY = 'ask:';
const WHY = { yes: ['It answered my question', 'It felt good', 'I will come back'], no: ['I could not find it', 'Hard to follow', 'It felt pushy', 'Something is wrong here'] };
const store = { get: k => { try { return +localStorage.getItem(KEY + k) || 0; } catch { return 0; } }, set: k => { try { localStorage.setItem(KEY + k, Date.now()); } catch {} } };
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text || '' }, props);

/* One song, any one they choose. Songs without a file yet are not offered. take(song) may stand in for the download. */
function songs(list, { take } = {}) {
  const ready = (list || []).filter(s => take || /^https:/.test(s.file || '')); if (!ready.length) return null;
  const box = el('div', '', { className: 'gift' }), pick = el('select'), lead = el('b', 'A song for you. Choose any one:'), go = el('button', 'Download it', { type: 'button' });
  pick.setAttribute('aria-label', 'Choose a song'); ready.forEach((s, i) => pick.append(el('option', s.title + (s.by ? ', from ' + s.by : ''), { value: i })));
  go.onclick = () => { const s = ready[pick.value]; if (take) take(s); else { const a = el('a', '', { href: s.file, download: s.title + '.mp3', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }
    const t = el('span', `Enjoy “${s.title}”.`); t.tabIndex = -1; box.replaceChildren(t); if (/^https:/.test(s.page || '')) box.append(' ', el('a', 'About this song', { href: s.page })); t.focus({ preventScroll: true }); };
  box.append(lead, pick, go); return box;
}
function mount(spot, { id, send, thanks, news }) {
  const box = el('div', '', { className: 'ask' }), first = Date.now() - store.get(id) > 28 * DAY; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'How was this part?');
  const show = (...kids) => box.replaceChildren(...kids);
  const pick = good => {
    const said = { part: id, good }; send(said);                                          // the tap alone counts; everything after it is optional
    const why = WHY[good ? 'yes' : 'no'].map(t => el('button', t, { type: 'button', onclick: () => { send({ ...said, why: t, more: true }); done(); } }));
    const words = el('input', '', { type: 'text', maxLength: 280, placeholder: 'Or in your own words', autocomplete: 'off' }); words.setAttribute('aria-label', 'In your own words');
    const go = el('form', '', { onsubmit: e => { e.preventDefault(); if (words.value.trim()) send({ ...said, words: words.value.trim(), more: true }); done(); } });
    go.append(words, el('button', 'Send', { type: 'submit' }));
    const lead = el('span', good ? 'Thank you. What helped?' : 'Thank you for being honest. What was missing?'); lead.tabIndex = -1;
    show(lead, ...why, go); lead.focus({ preventScroll: true });
    if (first) store.set(id);
  };
  const done = () => { const t = el('span', 'Thank you. That is already counted.'); show(t); if (first && thanks) { const g = thanks(); if (g) box.append(g); } t.tabIndex = -1; t.focus({ preventScroll: true }); };
  show(el('span', 'Did this help?'), el('button', 'Yes', { type: 'button', onclick: () => pick(true) }), el('button', 'Not really', { type: 'button', onclick: () => pick(false) }));
  if (news) spot.append(el('p', 'Changed because of your answers: ' + news, { className: 'asknews' }));
  spot.append(box); return box;
}
const CSS = '.ask{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:20px auto 0;width:min(1100px,100% - 40px);font-size:16px}.ask button,.ask input,.ask select{min-height:44px;padding:8px 16px;border-radius:99px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-size:16px}.ask button{cursor:pointer}.ask form{display:flex;gap:8px;flex:1 1 260px;margin:0}.ask input{flex:1;min-width:0}.ask select{max-width:100%}.ask select option{color:#111;background:#fff}.ask .gift{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;width:100%}.asknews{width:min(1100px,100% - 40px);margin:20px auto 0;font-size:16px}.ask span:focus{outline:0}';
root.Ask = { mount, songs, CSS };
const me = document.currentScript, to = me && me.dataset.to;
if (to && /^https:/.test(to)) {
  document.head.append(el('style', CSS));
  const send = a => { const b = JSON.stringify({ page: me.dataset.page || location.pathname, ...a }); navigator.sendBeacon?.(to, b) || fetch(to, { method: 'POST', body: b, keepalive: true, credentials: 'omit', mode: 'no-cors' }).catch(() => {}); };
  const page = me.dataset.page || location.pathname, read = u => /^https:/.test(u || '') ? fetch(u, { credentials: 'omit' }).then(r => r.ok ? r.json() : {}).catch(() => ({})) : Promise.resolve({});
  Promise.all([read(me.dataset.songs), read(me.dataset.news)]).then(([gift, news]) =>
    document.querySelectorAll('main section[id]').forEach(s => mount(s, { id: page + '#' + s.id, send: a => send({ ...a, part: s.id }), thanks: () => songs(gift.songs), news: typeof news[s.id] === 'string' ? news[s.id] : '' })));
}
})(self);
