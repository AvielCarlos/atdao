/* The front door, built with DOOR=1: it stands once, opens, remembers, and never stands before anyone who should walk straight in.
   Needs Playwright: NODE_PATH=$(npm root -g) node tests/test_door.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'door-')); execFileSync('python3', [path.join(__dirname, '../scripts/build.py'), '--preview', root], { env: { ...process.env, DOOR: '1' } });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }; let broken = false;
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (broken && /door\.js/.test(f)) { r.writeHead(404); return r.end(); } fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
let bad = 0; const ok = (on, what) => { if (!on) bad++; console.log(on ? 'ok  ' : 'FAIL', what); };
srv.listen(0, async () => {
  const at = `http://localhost:${srv.address().port}/`, gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], b = await chromium.launch({ args: gl });
  const fresh = async (o = {}) => { const c = await b.newContext({ viewport: { width: 412, height: 780 }, isMobile: true, hasTouch: true, ...o }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => ok(false, 'page error: ' + e.message)); return p; };
  const locked = p => p.evaluate(() => !!document.getElementById('door')), free = p => p.evaluate(() => !document.getElementById('door') && !document.querySelector('main').inert && !document.documentElement.matches('.locked,.under') && getComputedStyle(document.documentElement).overflowY !== 'hidden');
  let p = await fresh(); await p.goto(at); await p.waitForSelector('#door.ready', { state: 'attached' });
  ok(await p.evaluate(() => document.querySelector('main').inert && /A path that leads to living/.test(document.querySelector('h1').textContent) && document.querySelectorAll('h1').length === 1), 'the door stands, and the whole page waits beneath it');
  ok(await p.evaluate(() => !window.field?.view), 'the page beneath rests until the door opens');
  await p.evaluate(() => { const s = document.getElementById('door').look.stones; for (let i = 0; i < 6; i++) while (s[i].k) s[i].b.click(); });
  await p.waitForFunction(() => !document.getElementById('door')); await p.waitForFunction(() => window.field?.view); ok(await free(p), 'solving it opens the page, and the page wakes');
  await p.reload(); await p.waitForTimeout(800); ok(!await locked(p) && await free(p), 'next time they walk straight in'); await p.context().close();
  p = await fresh(); await p.goto(at + '#eviva'); ok(!await locked(p), 'a link to a part of the page is never locked'); await p.context().close();
  p = await fresh(); await p.goto(at + 'about/index.html'); ok(!await locked(p), 'other pages have no door'); await p.click('.brand'); await p.waitForTimeout(800); ok(!await locked(p), 'someone already on the site walks in'); await p.context().close();
  for (const from of ['https://www.google.com/', 'https://chatgpt.com/']) { p = await fresh(); await p.goto(at, { referer: from }); await p.waitForTimeout(800); ok(!await locked(p) && await free(p), `someone who follows a link from ${new URL(from).host} walks in`); await p.context().close(); }
  broken = true; p = await fresh(); await p.goto(at); await p.waitForTimeout(1500); ok(await free(p), 'if the door cannot load, the page is open'); await p.context().close(); broken = false;
  p = await fresh(); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; }); await p.goto(at); await p.waitForTimeout(1500); ok(await free(p), 'without 3D there is no door'); await p.context().close();
  await b.close(); srv.close(); console.log(bad ? `${bad} failed` : 'door: all good'); process.exit(bad ? 1 : 0);
});
