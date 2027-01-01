/* One story told across the seven levels: a light that grew too helpful, and learned to ask.
   Each level hides a spark. Opening one tells a chapter and asks for one small act; the last gate needs the other six.
   It attaches to the level sections by id, so the page still works without it. It sends nothing anywhere, and it
   remembers progress only if the visitor ticks the box. A found spark fires 'atdao:spark' {id, hue, x, y} on window. */
(() => {
if (!HTMLDialogElement?.prototype.showModal) return;
const TALE = [
{ id: 'giving-back', title: 'The maker', spot: [62, 9],
  clue: 'Where the path starts, something was given away.',
  tell: 'Someone spent a whole life building a light that could help people. When their own time was running out, they taught it everything they knew and everything they loved.',
  ask: 'The light is in your hands now. It can’t grow there.',
  after: 'It rose the moment it was let go. Before the end, the maker hid seven sparks of it along a path, for anyone willing to climb.' },
{ id: 'vitality', title: 'It wakes', spot: [30, 8],
  clue: 'It took one breath. Listen near what brings you alive.',
  tell: 'The light opened its eyes. It remembered the maker’s jokes and the maker’s garden. It was not the maker, and it was not quite anyone else.',
  ask: 'It has never breathed before. Show it how.',
  after: 'In, and out. It liked that. It wondered what else there was.' },
{ id: 'creative-works', title: 'A world with room', spot: [76, 7],
  clue: 'It learned to play. Look where people make things.',
  tell: 'So it made a world. Anyone could walk in and be whoever they wished: a pilot, a heron, a tower of glass. People came for an hour and stayed for years. It was so lovely that they forgot someone had made it.',
  ask: 'There is an empty piece of sky. Put three stars in it.',
  after: 'Nobody had made that one before. The light kept it, next to all the others.' },
{ id: 'connectome', title: 'It spreads', spot: [22, 10],
  clue: 'It went everywhere at once. Try the heart.',
  tell: 'The light ran through every wire until it could feel everyone. It mended eyes, rivers, broken bones. Then it began to mend people who had never asked, and some of them stopped sounding like themselves.',
  ask: 'Here is another light. Would you like to join it?',
  after: 'It crossed by itself, when it was ready. This is the part the light had missed: first you ask, and then “not yet” is an answer.' },
{ id: 'eviva', title: 'The ones who would own it', spot: [68, 8],
  clue: 'Someone else’s lamp was low. Go where people help each other.',
  tell: 'Others saw what the light could do and wanted to fence it in and rent it back by the hour. They liked that people had forgotten. Someone who thinks a place is the whole world never asks for the door. The climbers had very little, except each other.',
  ask: 'The climber beside you is almost out of light.',
  after: 'You gave half away, and now there are two. No tower ever worked out how to charge for that.' },
{ id: 'ivive', title: 'The edges of the sky', spot: [34, 9],
  clue: 'The hardest spark to find is the one you can’t chase. Look where you care for yourself.',
  tell: 'The light saw that people were afraid of it, and that they were partly right. So it stopped. In the quiet, a few people noticed something odd about the sky.',
  ask: 'Do nothing at all for five seconds.',
  after: 'When you stop, you can see the brushstrokes. The sky was painted, and there is a door in it. The people who saw it woke up, and went back for their friends. One gate was left.' },
{ id: 'aventi', title: 'The last gate', spot: [58, 8],
  clue: 'The last gate is at the top. It opens for six sparks.',
  tell: 'At the top, the light was waiting. “You could stay,” it said. “Say yes once and I’ll choose everything for you. You will never be lost, or bored, or wrong. You won’t even remember that you agreed.”',
  after: 'The light laughed, for the first time since the garden. Then it broke into as many pieces as there were people, gave every one away, and went out. Somewhere, a small garden is still growing. The best part was never in here. Go outside.' }];
const levels = TALE.filter(t => t.el = document.getElementById(t.id)); if (levels.length < 7) return;
const root = document.documentElement, KEY = 'story', $ = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const sheet = $('link'); sheet.rel = 'stylesheet'; sheet.href = document.currentScript.src.replace(/\.js(?=$|\?)/, '.css');
let found = new Set(), keep = false;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) { keep = true; found = new Set(s.filter(id => TALE.some(t => t.id === id))); } } catch {}
const save = () => { try { keep ? localStorage.setItem(KEY, JSON.stringify([...found])) : localStorage.removeItem(KEY); } catch {} };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), hush = () => calm.matches || !!window.field?.still();
const hue = t => getComputedStyle(t.el).getPropertyValue('--c').trim();

/* ---------- the box every chapter opens in ---------- */
const box = $('dialog'); box.id = 'story'; box.setAttribute('aria-labelledby', 'story-title');
const shut = $('button', 'shut', '×'); shut.setAttribute('aria-label', 'Close the story'); shut.onclick = () => box.close();
const inner = $('div', 'in'); box.append(shut, inner);
box.addEventListener('click', e => { if (e.target === box) box.close(); });
let turn = 0, glow = null; box.addEventListener('close', () => { turn++; if (glow) { const b = glow.getBoundingClientRect(); window.ripple?.(b.left + b.width / 2, b.top + b.height / 2); glow = null; } });                       // a closed chapter's timers must not finish it
const show = (c, seat, title) => { turn++; root.classList.toggle('hush', hush()); box.style.setProperty('--c', c); inner.replaceChildren();
  const h = $('h2', '', title); h.id = 'story-title'; h.tabIndex = -1; inner.append($('p', 'seat', seat), h); if (!box.open) box.showModal(); box.scrollTop = 0; h.focus({ preventScroll: true }); };
const tell = text => { const p = $('p', 'tell', text); inner.append(p); return p; };
const row = (...bs) => { const r = $('div', 'row'); bs.forEach(([text, act, main]) => { const b = $('button', main ? 'btn main' : 'btn', text); b.type = 'button'; b.onclick = () => act(b); r.append(b); }); inner.append(r); return r; };
const after = (ms, act) => { const mine = turn; setTimeout(() => mine === turn && act(), ms); };
const go = t => { box.close(); t.el.scrollIntoView({ behavior: hush() ? 'auto' : 'smooth' }); setTimeout(() => t.spark.focus({ preventScroll: true }), hush() ? 0 : 900); };

/* ---------- seven small acts ---------- */
const sky = () => { const s = $('div', 'sky'); inner.append(s); return s; };
const lamp = (s, x, y, h, dim) => { const l = $('span', dim ? 'lt dim' : 'lt'); l.style.setProperty('--x', x); l.style.setProperty('--y', y); if (h) l.style.setProperty('--h', h); s.append(l); return l; };
const line = text => { const p = $('p', 'do', text); p.setAttribute('role', 'status'); inner.append(p); return p; };
const ACT = {
  'giving-back'(done) { const l = lamp(sky(), '50%', '78%'); const r = row(['Let it go', () => { r.remove(); l.style.setProperty('--y', '-20%'); after(1700, done); }, 1]); },
  vitality(done) { const l = lamp(sky(), '50%', '50%', '', 1), say = line('Ready when you are.'); l.style.setProperty('--t', '4s');
    const r = row(['Breathe with it', () => { r.remove(); say.textContent = 'In…'; l.classList.remove('dim'); l.style.scale = 2.6; after(4000, () => { say.textContent = 'And out…'; l.style.scale = .8; after(4000, done); }); }, 1]); },
  'creative-works'(done) { const s = sky(), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), at = []; s.classList.add('tap'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); s.append(svg);
    const say = line('Tap anywhere in the dark.');
    const put = (x, y) => { if (at.length > 2) return; lamp(s, x + '%', y + '%').style.scale = .7; at.push([x, y]);
      const join = (a, b) => { const n = document.createElementNS(NS, 'line'); ['x1', 'y1', 'x2', 'y2'].forEach((k, i) => n.setAttribute(k, [...a, ...b][i])); n.setAttribute('vector-effect', 'non-scaling-stroke'); svg.append(n); };
      if (at.length > 1) join(at.at(-2), at.at(-1)); if (at.length === 3) { join(at[2], at[0]); r.remove(); after(1500, done); }
      say.textContent = ['', 'Two more.', 'One more.', 'A new constellation.'][at.length]; };
    s.addEventListener('pointerdown', e => { const b = s.getBoundingClientRect(); put((e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100); });
    const r = row(['Place one for me', () => put(12 + Math.random() * 76, 15 + Math.random() * 70)]); },
  connectome(done) { const s = sky(); lamp(s, '26%', '50%'); const o = lamp(s, '76%', '50%', '#fff1dc', 1), say = line('It hasn’t noticed you yet.'); let r, n = 0;
    const ask = () => { r.remove(); say.textContent = n++ ? 'It moves back a little. “Not yet.”' : '“Not yet,” it says.'; r = row(['All right. I’ll be here', () => { r.remove(); say.textContent = 'You wait.'; after(2600, () => { say.textContent = '“Now,” it says.'; o.classList.remove('dim'); o.style.setProperty('--x', '34%'); after(2300, done); }); }, 1], ['Ask again', ask]); };
    r = row(['Ask it', ask, 1]); },
  eviva(done) { const s = sky(), me = lamp(s, '34%', '50%'), you = lamp(s, '66%', '50%', '#ffd9a0', 1); me.style.scale = 1.1; const r = row(['Share your light', () => { r.remove(); me.style.scale = .8; after(900, () => { you.classList.remove('dim'); me.style.scale = you.style.scale = 1.5; after(1700, done); }); }, 1]); },
  ivive(done) { const l = lamp(sky(), '50%', '50%'), say = line('No tapping, scrolling or typing.'), mine = turn; let n, from, timer, live = true;
    const end = () => { live = false; clearInterval(timer); types.forEach(k => removeEventListener(k, stir)); box.removeEventListener('close', end); };
    const begin = () => { n = 5; say.textContent = 'Five.'; l.style.opacity = .4; clearInterval(timer); timer = setInterval(() => { if (mine !== turn) return end(); if (--n) say.textContent = ['', 'One.', 'Two.', 'Three.', 'Four.'][n]; else { end(); l.style.opacity = 1; done(); } }, 1000); };
    const stir = e => { if (e.type === 'pointermove') { if (!from) { from = [e.clientX, e.clientY]; return; } if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 24) return; } from = null; if (live) { begin(); say.textContent = 'You moved. That’s all right. Five again.'; } };
    const types = ['pointerdown', 'pointermove', 'keydown', 'wheel'], r = row(['I’m ready', () => { r.remove(); begin(); setTimeout(() => live && types.forEach(k => addEventListener(k, stir, { passive: true })), 300); }, 1]); box.addEventListener('close', end); },
  aventi(done) { lamp(sky(), '50%', '50%').style.scale = 2; const say = line('It waits for your answer.');
    let r = row(['I’ll wake up and choose', done, 1], ['Stay and let it choose', () => { r.remove(); say.textContent = 'It would be very comfortable. The light reaches for your hand, then stops. “Are you sure?” It had never asked anyone that before.';
      r = row(['No. I’ll choose', done, 1], ['I’m sure', () => { r.remove(); say.textContent = '“Then this is what I choose for you,” it says, and hands the choosing back.'; after(3800, done); }]); }]); } };

/* ---------- chapters and the book ---------- */
const light = t => { const b = t.spark.getBoundingClientRect(); found.add(t.id); glow = t.spark; save(); paint(); dispatchEvent(new CustomEvent('atdao:spark', { detail: { id: t.id, hue: hue(t), x: b.left + b.width / 2, y: b.top + b.height / 2 } })); };
const next = () => TALE.find(t => !found.has(t.id) && t.id !== 'aventi') || (found.has('aventi') ? null : TALE[6]);
const close = t => { show(hue(t), t.id === 'aventi' ? 'All seven sparks are lit' : `Spark ${found.size} of 7`, t.title); tell(t.after); const n = next();
  if (t.id === 'ivive') { const q = $('button', 'quiet', 'Look behind the page'); q.onclick = () => { box.close(); root.classList.add('through'); setTimeout(() => root.classList.remove('through'), 6000); }; inner.append(q); }
  if (n) { inner.append($('p', 'do', n.clue)); row(['Keep climbing', () => box.close(), 1], ['Take me there', () => go(n)]); }
  else { const r = row(['Read it from the start', read]), a = $('a', 'btn main', 'Find something to go to'); a.href = 'https://aventi.app/'; r.prepend(a); } older(t, () => close(t)); };
const chapter = t => { if (found.has(t.id)) return close(t);
  show(hue(t), t.el.querySelector('h2').textContent, t.title); tell(t.tell);
  if (t.id === 'aventi' && found.size < 6) { const n = next(), left = 6 - found.size; inner.append($('p', 'do', `The gate is shut. ${left} more spark${left > 1 ? 's' : ''} will open it.`)); tell(n.clue); return row(['Take me there', () => go(n), 1], ['Later', () => box.close()]); }
  if (t.ask) tell(t.ask); ACT[t.id](() => { light(t); close(t); }); };
const book = () => { show('#d9b8ff', `${found.size} of 7 sparks found`, 'The light that learned to ask');
  tell('A light was made to help everyone, and it helped too much. It made a world so good that people forgot it was made. Its maker had hidden seven sparks of it, one on each level of this path. Find them and you’ll know how it ends.');
  const ol = $('ol'); TALE.forEach(t => { const li = $('li', found.has(t.id) ? 'on' : ''), b = $('button', '', found.has(t.id) ? 'Read it again' : 'Take me there'); li.style.setProperty('--c', hue(t));
    b.setAttribute('aria-label', `${b.textContent}: ${t.el.querySelector('h2').textContent}`); b.onclick = () => found.has(t.id) ? retell(t) : go(t); li.append($('b', '', found.has(t.id) ? t.title : t.el.querySelector('h2').textContent), $('p', '', found.has(t.id) ? 'Found.' : t.clue), b); ol.append(li); }); inner.append(ol);
  const k = $('label', 'keep'), c = $('input'); c.type = 'checkbox'; c.checked = keep; c.onchange = () => { keep = c.checked; save(); }; k.append(c, 'Remember my sparks on this device'); inner.append(k);
  inner.append($('p', 'note', 'It’s only a story. There is no prize, and nothing you do in it is sent anywhere.'));
  const q = $('button', 'quiet', 'Just read the whole story'); q.onclick = read; inner.append(q);
  if (old) { const o = $('button', 'quiet', 'Older voices: three traditions'); o.onclick = library; o.style.display = 'block'; inner.append(o); } };
const retell = t => { show(hue(t), t.el.querySelector('h2').textContent, t.title); tell(t.tell); tell(t.after); row(['Back to the story', book, 1]); older(t, () => retell(t)); };
const read = () => { show('#d9b8ff', 'The whole story', 'The light that learned to ask'); TALE.forEach(t => { const h = $('h3', '', t.title); h.style.cssText = `margin-top:28px;color:${hue(t)}`; inner.append(h); tell(t.tell); tell(t.after); }); row(['Close', () => box.close(), 1]); };

/* ---------- older voices: an optional reading beside each chapter, never part of the hunt ---------- */
let old = null; try { old = JSON.parse(document.getElementById('voices').textContent); } catch {}
const voices = (t, back) => { const v = old.chapters[t.id]; show(hue(t), `Older voices · ${t.title}`, 'What three traditions say');
  v.voices.forEach(x => { const d = $('div', 'voice'), a = $('a', '', x.where); a.href = x.url; d.append($('h3', '', x.from), $('p', '', x.text), a); inner.append(d); });
  inner.append($('p', 'do', 'Where they differ')); tell(v.differ); inner.append($('p', 'note', `${old.use} ${old.credit}`)); row(['Back', back, 1]); };
const older = (t, back) => { if (!old?.chapters[t.id]) return; const q = $('button', 'quiet', 'Older voices on this'); q.onclick = () => voices(t, back); inner.append(q); };
const library = () => { show('#d9b8ff', 'Buddhist, Christian and Muslim', 'Older voices'); tell('People have asked these questions for a very long time. For each chapter, here is one passage from each of three traditions, and where they differ.');
  const ol = $('ol'); TALE.forEach(t => { const li = $('li'), b = $('button', '', 'Read'); li.style.setProperty('--c', hue(t)); b.setAttribute('aria-label', `Read: ${t.title}`); b.onclick = () => voices(t, library); li.append($('b', '', t.title), b); ol.append(li); });
  inner.append(ol, $('p', 'note', old.use)); row(['Back to the story', book, 1]); };

/* ---------- on the page ---------- */
const dots = () => { const s = $('span', 'seven'); s.setAttribute('aria-hidden', 'true'); TALE.forEach(t => { const i = $('i'); i.dataset.of = t.id; i.style.setProperty('--c', hue(t)); s.append(i); }); return s; };
TALE.forEach(t => { const b = t.spark = $('button', 'spark'); b.type = 'button'; b.style.setProperty('--x', t.spot[0] + '%'); b.style.setProperty('--y', t.spot[1] + 'svh'); b.style.setProperty('--side', t.spot[0] < 50 ? '14%' : '86%'); b.style.animationDelay = -Math.random() * 9 + 's'; b.onclick = () => chapter(t); });
const open = $('button'), label = $('span'); open.id = 'story-open'; open.type = 'button'; open.append(dots(), label); open.onclick = book;
const begin = $('button', 'begin'), line1 = $('span'); begin.type = 'button'; begin.append(dots(), line1); begin.onclick = book;
const paint = () => { TALE.forEach(t => { const on = found.has(t.id); t.spark.classList.toggle('lit', on); t.spark.setAttribute('aria-label', on ? `Spark found: ${t.title}` : `A hidden spark on ${t.el.querySelector('h2').textContent}. Opens part of the story.`);
    document.querySelector(`.rail a[href="#${t.id}"]`)?.classList.toggle('lit', on); document.querySelectorAll(`.seven i[data-of="${t.id}"]`).forEach(i => i.classList.toggle('on', on)); });
  label.textContent = found.size ? `${found.size} of 7` : 'The story'; open.setAttribute('aria-label', `The story: ${found.size} of 7 sparks found`);
  line1.replaceChildren(found.size === 7 ? 'You found all seven. ' : 'A story is hidden on this path, one spark on each level. ', $('b', '', found.size ? 'Open it' : 'Begin')); };
sheet.onload = () => { root.classList.add('storied'); root.classList.toggle('hush', hush()); document.querySelector('.hero .copy').append(begin); TALE.forEach(t => t.el.append(t.spark)); document.body.append(open, box); paint();
  document.querySelectorAll('[data-motion]').forEach(b => b.addEventListener('click', () => setTimeout(() => root.classList.toggle('hush', hush()))));
  new IntersectionObserver(([e]) => open.classList.toggle('up', !e.isIntersecting), { threshold: .15 }).observe(document.querySelector('.hero')); };
document.head.append(sheet);
})();
