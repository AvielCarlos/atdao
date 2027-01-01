/* Whatever a visitor opens comes into view, by mouse, finger or key, even at the bottom edge of the screen. Needs Playwright: NODE_PATH=$(npm root -g) node tests/test_open.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(); let bad = 0;
  try {
    for (const [how, o] of [['mouse', { viewport: { width: 1440, height: 820 } }], ['key', { viewport: { width: 1440, height: 820 } }], ['finger', { viewport: { width: 412, height: 860 }, isMobile: true, hasTouch: true }]]) {
      const p = await (await b.newContext({ ...o, reducedMotion: 'reduce' })).newPage(); await p.route(/field\.js/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.field=null' })); await p.goto(`http://localhost:${srv.address().port}/`);
      await p.locator('.ask-need>summary').click(); await p.locator('.picks button').first().click();
      for (const q of ['.whyso', '#ivive .deeper']) {
        const s = p.locator(q + '>summary'); await s.evaluate(e => scrollBy({ top: e.getBoundingClientRect().bottom - innerHeight + 2, behavior: 'instant' })); await p.waitForTimeout(100);
        const r = await s.boundingBox(); if (how === 'mouse') await p.mouse.click(r.x + 30, r.y + 20); else if (how === 'finger') await p.touchscreen.tap(r.x + 30, r.y + 20); else { await s.evaluate(e => e.focus({ preventScroll: true })); await p.keyboard.press('Enter'); }
        await p.waitForTimeout(400); const at = await p.locator(q).evaluate(e => { const t = e.children[1].getBoundingClientRect(); return [e.open, t.top, t.bottom, innerHeight]; });
        assert(at[0] && at[1] > 60 && at[2] < at[3], `${q} by ${how}: opened out of sight ${at}`);
      }
    }
    console.log('ok: what is opened comes into view');
  } catch (e) { console.error(e.message); bad = 1; } await b.close(); srv.close(); process.exit(bad);
});
