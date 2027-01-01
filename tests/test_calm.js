// Nothing on the home page may flash. Steps the page's clock by hand, looks at every frame, and fails when any part of the screen
// jumps in light and comes straight back. Needs Playwright: node tests/test_calm.js (about 40 seconds)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(b); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (name, ms, steps, each, at) => {
    const c = await b.newContext({ viewport: { width: 900, height: 600 } }), p = await c.newPage(), eye = await c.newPage(), cdp = await c.newCDPSession(p), bad = []; p.on('pageerror', e => bad.push(e.message));
    await p.addInitScript(() => { addEventListener('click', e => { if (e.target.closest?.('a')) e.preventDefault(); }, true); let now = 1000,      /* clicks may land on a link, and must not leave the page */
      q = [], n = 0; performance.now = () => now; window.requestAnimationFrame = f => (q.push([++n, f]), n); window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
      window.__step = dt => { now += dt; for (const a of document.getAnimations()) { a.pause(); const t = (a.currentTime ?? 0) + dt; if (t >= a.effect.getComputedTiming().endTime) try { a.finish(); } catch {} else a.currentTime = t; } const r = q; q = []; for (const [, f] of r) f(now); }; });
    await p.goto(`http://localhost:${srv.address().port}/`); if (at) await p.evaluate(s => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector(s).scrollIntoView({ block: 'center' }); }, at);
    const seen = []; for (let k = 0; k < steps; k++) { await each?.(p, k); await p.evaluate(d => __step(d), ms); const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
      seen.push(await eye.evaluate(async d => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + d)).blob(), { resizeWidth: 45, resizeHeight: 30, resizeQuality: 'high' }), x = new OffscreenCanvas(45, 30).getContext('2d'); x.drawImage(i, 0, 0); const q = x.getImageData(0, 0, 45, 30).data; return Array.from({ length: 1350 }, (_, j) => (q[j * 4] * 2 + q[j * 4 + 1] * 5 + q[j * 4 + 2]) / 8); }, data)); }
    for (const w of [1, 2]) for (let k = w; k < steps - w; k++) { let n = 0; for (let j = 0; j < 1350; j++) { const u = seen[k][j] - seen[k - w][j], v = seen[k][j] - seen[k + w][j]; if (u * v > 0 && Math.min(Math.abs(u), Math.abs(v)) > 18) n++; } assert(n < 4, `${name}: ${n} of 1350 parts of the screen flash at step ${k}`); }
    assert.deepStrictEqual(bad, []); await c.close();
  };
  await Promise.all([run('a slow computer', 40, 50), run('quick clicks', 33, 50, (p, k) => k > 15 && k % 4 === 0 && k < 36 ? p.mouse.click(430 + k * 3, 560) : 0, '#eviva'),
    run('resizing the window', 33, 30, (p, k) => k > 12 && k < 22 && k % 3 === 0 ? p.setViewportSize({ width: 900, height: 600 - k }) .then(() => p.setViewportSize({ width: 900, height: 600 })) : 0)]);
  await b.close(); srv.close(); console.log('ok: nothing flashes on a slow computer, under quick clicks or while resizing');
})().catch(e => { console.error(e.message); process.exit(1); });
