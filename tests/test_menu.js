/* The open menu covers the whole screen through every ripple, and takes its own taps. On Avi's phone each ripple moved the button and squeezed the sheet into the button's width (2027-01-01).
   Needs Playwright: NODE_PATH=$(npm root -g) node tests/test_menu.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
let bad = 0; const ok = (on, what) => { if (!on) bad++; console.log(on ? 'ok  ' : 'FAIL', what); };
srv.listen(0, async () => {
  const at = `http://localhost:${srv.address().port}/`, b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [w, h] of [[360, 640], [384, 714], [820, 1180]]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), p = await c.newPage(); await p.goto(at, { timeout: 60000 }); await p.waitForTimeout(1500);
    const tap = async s => { const r = await p.locator(s).first().boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
    const worst = () => p.evaluate(() => new Promise(done => { const t0 = performance.now(), s = document.querySelector('.menu > div'); let low = 1e9, n = 0; window.ripple(innerWidth * .5, innerHeight * .8); const go = () => { const r = s.getBoundingClientRect(); low = Math.min(low, r.width); n++; performance.now() - t0 < 1800 ? requestAnimationFrame(go) : done([low, n]); }; go(); }));
    for (const turn of ['first', 'second']) { await tap('.menu summary'); const [low, n] = await worst(); ok(low >= w - 1, `${w}x${h} ${turn} opening: never narrower than the screen in ${n} frames (least ${Math.round(low)})`); if (turn === 'first') { await tap('.menu summary'); await p.waitForTimeout(1500); ok(!await p.evaluate(() => document.querySelector('.menu').open), `${w}x${h} Close closes it`); } }
    await p.waitForTimeout(1200); await tap('.menu > div a[href*="about"]'); await p.waitForURL(/about/, { timeout: 20000 }).catch(() => {}); ok(/about/.test(p.url()), `${w}x${h} a tap on About opens About`); await c.close();
  }
  await b.close(); srv.close(); console.log(bad ? `${bad} failed` : 'menu: all good'); process.exit(bad ? 1 : 0);
});
