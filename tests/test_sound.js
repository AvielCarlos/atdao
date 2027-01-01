/* The site starts silent for everyone, turns on only from its own switch, and remembers. Needs Playwright: NODE_PATH=$(npm root -g) node tests/test_sound.js */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch(); let bad = 0;
  try {
    const c = await b.newContext({ viewport: { width: 1000, height: 700 } }), p = await c.newPage(), at = `http://localhost:${srv.address().port}/`;
    await c.addInitScript(() => { window.made = 0; const A = window.AudioContext; window.AudioContext = class extends A { constructor() { super(); window.made++; } }; });
    await c.route(/field\.js/, r => r.fulfill({ contentType: 'text/javascript', body: 'window.field=null' }));
    for (const u of ['', 'about/', 'ideas/']) { await p.goto(at + u); await p.mouse.click(300, 300); await p.keyboard.press('Tab'); await p.mouse.wheel(0, 900); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => window.senses.sound()), false, u + ': sound is on without being asked'); assert.equal(await p.evaluate(() => window.made), 0, u + ': it made sound without being asked'); }
    const speaker = () => p.evaluate(() => [...document.querySelectorAll('[data-sound]')].every(b => !b.hidden)), none = () => p.evaluate(() => [...document.querySelectorAll('[data-sound]')].every(b => b.hidden));
    assert(await none(), 'the speaker stays away until the bell is found');
    await p.goto(at); assert(await none()); await p.focus('[data-bell]'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => window.senses.sound()), true, 'the bell turns it on, by keyboard'); assert(await speaker(), 'and the speaker appears');
    await p.goto(at + 'about/'); assert.equal(await p.evaluate(() => window.senses.sound()), true, 'it is remembered'); assert(await speaker(), 'on every page');
    await p.evaluate(() => document.querySelector('[data-sound]').click()); await p.goto(at); assert.equal(await p.evaluate(() => window.senses.sound()), false, 'off is remembered'); assert(await speaker(), 'the speaker stays once found');
    console.log('ok: silent until asked, and it remembers');
  } catch (e) { console.error(e.message); bad = 1; } await b.close(); srv.close(); process.exit(bad);
});
