/* What a mouse hides: the menu and the path used only with a finger, on phones and tablets, upright and sideways.
   The menu must catch every tap itself, close on Close, an empty spot, Escape and its links, and keep the page where it was. Tablets must show what a laptop shows.
   Needs Playwright: NODE_PATH=$(npm root -g) node tests/test_touch.js */
const { chromium } = require('./walk_in'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
let bad = 0; const ok = (on, what) => { if (!on) bad++; console.log(on ? 'ok  ' : 'FAIL', what); };
srv.listen(0, async () => {
  const at = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }); await c.route(u => !u.href.startsWith(at), r => r.abort()); const p = await c.newPage(); p.setDefaultTimeout(60000); await p.goto(at); await p.waitForTimeout(1500); await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; }); return p; };
  for (const [w, h] of [[360, 600], [412, 780], [844, 390], [820, 1180]]) {
    const p = await open(w, h), on = () => p.evaluate(() => document.querySelector('.menu').open), key = async () => { const r = await p.locator(await on() ? '.menu .shut' : '.menu summary').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(700); await p.waitForFunction(() => !document.getAnimations().some(a => a.playState !== 'finished' && a.effect.getComputedTiming().endTime !== Infinity && a.effect.target?.closest('.menu'))); await p.waitForTimeout(300); }, n = `${w}x${h}`;
    await p.evaluate(() => document.getElementById('connectome').scrollIntoView()); await p.waitForTimeout(1200); const y = await p.evaluate(() => scrollY);
    await key(); ok(await on(), `${n} menu opens`);
    ok(await p.evaluate(() => [...document.querySelectorAll('.sheet a')].every(a => { const r = a.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top >= 0; })), `${n} every link fits and is easy to tap`);
    /* once, a ripple moved the button and squeezed the open menu into the button's width (Avi's phone, 2027-01-01) */
    ok(await p.evaluate(() => { const s = document.querySelector('.sheet'), full = () => { const r = s.getBoundingClientRect(); return r.left === 0 && r.top === 0 && Math.abs(r.right - innerWidth) < 1 && Math.abs(r.bottom - innerHeight) < 1; }, m = document.querySelector('.menu'), t = document.querySelector('.top'), a = full(); m.style.cssText = 'translate:3px 3px;filter:blur(1px)'; t.style.transform = 'translateY(4px)'; const b = full(); m.style.cssText = ''; t.style.transform = ''; return a && b && s.scrollHeight <= innerHeight; }), `${n} the open menu covers the screen, even if the page moves its button`);
    ok(await p.evaluate(() => [...document.querySelectorAll('.sheet a')].every(a => { const r = a.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(a.querySelector('span') || a); const q = g.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return q.left >= r.left - 1 && q.right <= r.right + 1 && q.bottom <= innerHeight && a.contains(at); })), `${n} every word sits inside its circle and takes its own tap`);
    ok(await p.evaluate(() => document.querySelectorAll('.menu .levels a').length === 7 && document.querySelector('main').inert), `${n} seven levels, page beneath out of reach`);
    await p.touchscreen.tap(6, h - 6); await p.waitForFunction(() => !document.querySelector('.menu').open, null, { timeout: 8000 }).catch(() => {}); ok(!await on(), `${n} a tap on an empty spot closes it`);
    await key(); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.menu').open, null, { timeout: 8000 }).catch(() => {}); ok(!await on(), `${n} Escape closes it`);
    await key(); await key(); ok(!await on() && Math.abs(await p.evaluate(() => scrollY) - y) < 3 && !await p.evaluate(() => document.querySelector('main').inert), `${n} Close closes it and the page has not moved`);
    await key(); const r = await p.locator('.menu .levels a', { hasText: 'Eviva' }).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForFunction(() => !document.querySelector('.menu').open, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
    ok(!await on() && p.url() === at + '#eviva' && await p.evaluate(() => { const r = document.getElementById('eviva').getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2; }), `${n} a tap on Eviva goes to Eviva, not to what lies beneath`);
    await p.context().close();
  }
  for (const [w, h] of [[820, 1180], [1024, 1366], [1180, 820]]) {
    const p = await open(w, h), n = `${w}x${h}`; await p.waitForFunction(() => document.querySelector('.stops.on'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => [...document.querySelectorAll('.stops b')].every(b => { const r = b.getBoundingClientRect(); return r.right <= innerWidth - 8 && r.top > 60 && r.bottom < innerHeight; }) && document.querySelectorAll('.stops.on b').length === 7), `${n} the first screen names all seven levels`);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.rail')).display !== 'none'), `${n} level dots`);
    await p.evaluate(() => { const e = document.getElementById('eviva'); e.scrollIntoView({ block: innerHeight > innerWidth ? 'start' : 'center' }); });
    const words = await p.waitForFunction(() => document.querySelector('#eviva .merk.look') && !document.querySelector('#eviva .wait .pt') && [...document.querySelectorAll('#eviva .pt b')].every(b => getComputedStyle(b).opacity > .9), null, { timeout: 60000 }).then(() => true, () => false); ok(words, `${n} the star's words come without a mouse`);
    ok(await p.evaluate(() => [...document.querySelectorAll('#eviva .places a,#eviva .deeper summary')].every(a => a.getBoundingClientRect().bottom <= innerHeight)), `${n} every project is on the first view of its level`);
    await p.context().close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} failed` : 'touch: all good'); process.exit(bad ? 1 : 0);
});
