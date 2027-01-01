/* Spacing and placement, measured on every page at nine screen sizes, with everything that opens shut and then open:
   nothing wider than the screen, no text on other text, nothing cut off, no button on top of words, no tiny text, room to tap, even gaps in rows.
   It finds what can be measured. Looking at the pages still comes first. Needs Playwright: NODE_PATH=$(npm root -g) node tests/test_layout.js [page] */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const SIZES = [[360, 740], [412, 860], [844, 390], [768, 1024], [1024, 1366], [1024, 768], [1280, 800], [1440, 820], [1920, 1080]];
const pages = process.argv[2] ? [process.argv[2] === 'home' ? '' : process.argv[2]] : [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/atdao\.org\/([^<]*)<\/loc>/g)].map(m => m[1]);
const look = touch => {
  const bad = [], W = document.documentElement.clientWidth, say = (k, el, more = '') => bad.push(`${k}: "${(el.innerText || el.getAttribute('aria-label') || el.className || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 46)}"${more}`);
  const shown = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden=true],.skip,dialog,.stops,.scroll') && !(parseFloat(getComputedStyle(e).width) <= 1);
  const fixed = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true; return false; };
  if (document.documentElement.scrollWidth > W) bad.push(`wider than the screen by ${document.documentElement.scrollWidth - W}`);
  const text = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (!n.data.trim() || /SCRIPT|STYLE|OPTION/.test(e.tagName) || !shown(e)) continue; const r = document.createRange(); r.selectNodeContents(n); const size = parseFloat(getComputedStyle(e).fontSize);
    if (size < 13) say('tiny text', e, ` ${size}px`);
    for (const q of r.getClientRects()) if (q.width > 2) { if (q.left < -1 || q.right > W + 1) say('runs off the side', e); text.push({ e, fix: fixed(e), l: q.left + 1, r: q.right - 1, t: q.top + q.height * .22, b: q.bottom - q.height * .22 }); }
    for (let x = e; x && x !== document.body; x = x.parentElement) { if (!/hidden|clip/.test(getComputedStyle(x).overflow) || x.clientWidth < 3) continue; const c = x.getBoundingClientRect(); if ([...r.getClientRects()].some(q => q.width > 2 && (q.right > c.right + 2 || q.left < c.left - 2 || q.bottom > c.bottom + 4 || q.top < c.top - 4))) { say('cut off', e); break; } } }
  const over = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b, flow = text.filter(t => !t.fix).sort((a, b) => a.t - b.t);
  for (let i = 0; i < flow.length; i++) for (let j = i + 1; j < flow.length && flow[j].t < flow[i].b; j++) if (flow[i].e !== flow[j].e && over(flow[i], flow[j])) say('text on text', flow[i].e, ` and "${flow[j].e.innerText.trim().slice(0, 30)}"`);
  const taps = [...document.querySelectorAll('a,button,summary,select,input,textarea')].filter(e => shown(e) && !e.disabled), box = new Map(taps.map(e => [e, e.getBoundingClientRect()]));
  for (const e of taps) { const r = box.get(e), prose = e.tagName === 'A' && getComputedStyle(e).display === 'inline'; if (touch && !prose && r.width && (r.height < 34 || r.width < 24)) say('hard to tap', e, ` ${r.width | 0} by ${r.height | 0}`);
    if (!fixed(e) && getComputedStyle(e).position === 'absolute') for (const t of flow) if (!e.contains(t.e) && r.left + r.width * .3 < t.r && r.right - r.width * .3 > t.l && r.top + r.height * .3 < t.b && r.bottom - r.height * .3 > t.t) { say('a button on words', e, ` over "${t.e.innerText.trim().slice(0, 30)}"`); break; } }
  /* a button that floats in the corner covers whatever scrolls under it */
  for (const e of taps) if (getComputedStyle(e).position === 'fixed') { const r = e.getBoundingClientRect(), m = document.querySelector('main .wrap').getBoundingClientRect(); if (r.left < m.right - 2 && r.right > m.left + 2 && r.top > 90) say('floats over the words', e); }
  for (const row of document.querySelectorAll('main *')) { const s = getComputedStyle(row); if (s.display !== 'grid' || row.children.length < 3 || !shown(row)) continue; const k = [...row.children].filter(shown).map(x => x.getBoundingClientRect()), top = k.filter(r => Math.abs(r.top - k[0].top) < 2).sort((a, b) => a.left - b.left); const g = top.slice(1).map((r, i) => r.left - top[i].right); if (g.length > 1 && Math.max(...g) - Math.min(...g) > 3) say('uneven gaps', row, ' ' + g.map(Math.round).join(', ')); }
  return [...new Set(bad)];
};
srv.listen(0, async () => {
  const b = await chromium.launch(), at = `http://localhost:${srv.address().port}/`, all = new Map(); let n = 0;
  await Promise.all(SIZES.map(async ([w, h]) => {
    const touch = w < 1000, c = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' }), p = await c.newPage(); await p.route(/field\.js/, r => r.fulfill({ contentType: 'text/javascript', body: "window.field=null;document.documentElement.classList.add('gl','stars')" }));
    for (const u of pages) { await p.goto(at + u); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
      for (const how of ['shut', 'open']) { if (how === 'open') { await p.evaluate(() => { document.querySelectorAll('main details').forEach(d => d.open = true); document.querySelector('[data-bell]')?.click(); }); await p.evaluate(() => { scrollTo({ top: innerHeight * 2, behavior: 'instant' }); }); await p.waitForTimeout(500); }
        for (const x of await p.evaluate(look, touch)) { const k = `/${u} ${x}`; if (!all.has(k)) all.set(k, new Set()); all.get(k).add(w); } n++; } }
    await c.close(); }));
  await b.close(); srv.close();
  for (const [k, s] of [...all].sort()) console.error(`${k}  [${[...s].sort((a, b) => a - b).join(' ')}]`);
  console.log(all.size ? `${all.size} things out of place` : `ok: ${n} views in place, on ${pages.length} pages at ${SIZES.length} sizes`); process.exit(all.size ? 1 : 0);
});
