/* The page rests darker only when a mouse has been here and left: not before, not for touch, not for the keyboard. NODE_PATH=$(npm root -g) node tests/test_away.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let f = path.join(root, q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/about/`);
  const dark = () => p.evaluate(() => +getComputedStyle(document.body, '::after').opacity), leave = type => p.evaluate(t => document.documentElement.dispatchEvent(new PointerEvent('pointerleave', { pointerType: t })), type), rest = ms => p.waitForTimeout(ms), faded = () => p.evaluate(() => Promise.all(document.body.getAnimations({ subtree: true }).filter(a => a.effect.pseudoElement === '::after' && a.effect.target === document.body).map(a => a.finished.catch(() => 0))));
  await leave('mouse'); await rest(700); await faded(); assert.equal(await dark(), 0, 'dark before a mouse was seen');
  await p.mouse.move(280, 290); await p.mouse.move(300, 300); await leave('touch'); await rest(700); await faded(); assert.equal(await dark(), 0, 'dark after a touch');
  await leave('mouse'); const seen = [], when = []; for (let i = 0; i < 24; i++) { await rest(80); const [t, v] = await p.evaluate(() => [document.timeline.currentTime, +getComputedStyle(document.body, '::after').opacity]); when.push(t); seen.push(v); }
  assert(seen.every((v, i) => !i || v >= seen[i - 1] - .001) && seen.every((v, i) => !i || v - seen[i - 1] <= (when[i] - when[i - 1]) * .0008 + .001)  /* by the page's own clock: full strength takes at least .4 s, on a slow computer too */, 'not a gentle fade: ' + seen); assert(Math.abs(seen.at(-1) - .3) < .01, 'rests at ' + seen.at(-1));
  await p.mouse.move(320, 310); await rest(800); await faded(); assert.equal(await dark(), 0, 'stays dark when the mouse is back');
  await p.keyboard.press('Tab'); await leave('mouse'); await rest(900); await faded(); assert.equal(await dark(), 0, 'dark while the keyboard is in use');
  await p.mouse.move(300, 320); await leave('mouse'); await rest(900); await p.keyboard.press('Tab'); await rest(800); await faded(); assert.equal(await dark(), 0, 'a key does not wake it');
  await b.close(); srv.close(); console.log('ok: rests darker only when a mouse has left');
});
