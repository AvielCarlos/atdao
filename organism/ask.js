/* Lets anyone say how any part of a page felt, in one tap, and thanks them for it.

   <script src="/ask.js" data-to="https://an-address-that-counts" data-page="chakras" defer></script>

   It adds one small question to the end of every <section id> inside <main>. Without data-to it adds nothing, because asking
   people for an answer that goes nowhere would be dishonest. It sends the page, the part, the answer and any words they typed.
   No name, no cookie, no visitor number. The thank-you is the same for every answer, so nobody is paid to be nice,
   and it comes once per part in 28 days, so there is nothing to farm. Answers here are never posted as public reviews. */
(root => {
const DAY = 864e5, KEY = 'ask:';
const WHY = { yes: ['It answered my question', 'It felt good', 'I will come back'], no: ['I could not find it', 'Hard to follow', 'It felt pushy', 'Something is wrong here'] };
const store = { get: k => { try { return +localStorage.getItem(KEY + k) || 0; } catch { return 0; } }, set: k => { try { localStorage.setItem(KEY + k, Date.now()); } catch {} } };
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text || '' }, props);

function mount(spot, { id, send, thanks }) {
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
  spot.append(box); return box;
}
const CSS = '.ask{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:20px auto 0;width:min(1100px,100% - 40px);font-size:16px}.ask button,.ask input{min-height:44px;padding:8px 16px;border-radius:99px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-size:16px}.ask button{cursor:pointer}.ask form{display:flex;gap:8px;flex:1 1 260px;margin:0}.ask input{flex:1;min-width:0}.ask span:focus{outline:0}';
root.Ask = { mount, CSS };
const me = document.currentScript, to = me && me.dataset.to;
if (to && /^https:/.test(to)) {
  document.head.append(el('style', CSS));
  const send = a => { const b = JSON.stringify({ page: me.dataset.page || location.pathname, ...a }); navigator.sendBeacon?.(to, b) || fetch(to, { method: 'POST', body: b, keepalive: true, credentials: 'omit', mode: 'no-cors' }).catch(() => {}); };
  const page = me.dataset.page || location.pathname;
  document.querySelectorAll('main section[id]').forEach(s => mount(s, { id: page + '#' + s.id, send: a => send({ ...a, part: s.id }) }));
}
})(self);
