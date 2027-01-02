// What the counter really sends, in a real browser with a pretend clock. Needs Playwright: node tests/test_count.js
const { chromium } = require('./walk_in'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const R = fs.mkdtempSync(path.join(require('os').tmpdir(), 'count-'));
require('child_process').execFileSync('python3', [path.join(__dirname, '../scripts/build.py'), '--preview', R], { env: { ...process.env, COUNT_SITE: 'https://count.test/count' } });
const all = [];
(async () => {
  const srv = http.createServer((q, s) => { let f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'application/octet-stream' }); s.end(b); }); }).listen(0);
  const base = `http://localhost:${srv.address().port}`, b = await chromium.launch();
  const open = async (opt = {}) => {
    const c = await b.newContext({ timezoneId: opt.zone || 'America/Vancouver' }), sent = [];
    await c.route(/count\.test/, r => { sent.push({ url: r.request().url(), p: r.request().postData() }); all.push(sent.at(-1)); r.fulfill({ status: 204 }); });
    await c.route(/field\.js/, r => r.fulfill({ body: '' }));
    if (!opt.asVisitor) await c.addInitScript(() => { self.COUNT_TEST = true; });
    if (opt.gpc) await c.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }));
    const p = await c.newPage(); await p.clock.install({ time: new Date('2027-01-05T10:00:00-08:00') });
    const use = async s => { for (let i = 0; i < s; i += 10) { await p.mouse.move(i % 99, 9); await p.clock.runFor(10000); } await new Promise(r => setTimeout(r, 150)); };      // the last request needs a moment to arrive on a busy machine
    const names = () => sent.filter(x => x.p.startsWith('atdao ')).map(x => x.p.replace('atdao ', '')), main = () => names().filter(n => !/^(depth|acts|asked|from)/.test(n));
    return { c, p, sent, use, names, main };
  };
  let t = await open(); await t.p.goto(base + '/'); await t.use(70);
  assert.deepStrictEqual(t.main(), ['nth 0', 'time home 10', 'session 10', 'time home 30', 'session 30', 'time home 60', 'session 60']);
  assert.strictEqual(t.sent[0].p, 'atdao.org/'); assert.strictEqual(t.sent[1].p, 'atdao from direct'); assert(t.sent.every(x => x.url === 'https://count.test/count'), 'nothing in the address');
  const { known } = await import('../count/worker.js');
  await t.p.clock.runFor(200000); assert(!t.names().includes('time home 120'), 'idle time was counted');
  t.sent.length = 0; await t.p.goto(base + '/about/'); await t.use(30);
  assert(t.names().includes('session 120') && t.names().includes('time about 30') && !t.names().some(n => n.startsWith('nth')), 'a visit carries on across pages: ' + t.names());
  t.sent.length = 0; await t.p.clock.setSystemTime(new Date('2027-01-06T10:00:00-08:00')); await t.p.goto(base + '/'); await t.use(20);
  assert(t.names().includes('nth 1') && t.names().includes('session 10'), 'next day: ' + t.names());
  await t.p.evaluate(() => { const a = document.querySelector('main a[href^="https://aventi"]'); a.addEventListener('click', e => e.preventDefault()); a.click(); a.click(); });
  await t.p.waitForTimeout(100); assert.strictEqual(t.names().filter(n => n === 'freedom home').length, 1);
  assert(!/\d{6,}/.test(JSON.stringify(t.sent)), 'nothing like an id or a date is sent');
  await t.p.goto(base + '/privacy/'); await t.p.click('[data-count-choice]'); t.sent.length = 0; await t.use(40); await t.p.goto(base + '/'); await t.use(40);
  assert.strictEqual(t.sent.length, 0, 'the off switch'); assert.strictEqual(await t.p.evaluate(() => localStorage.days || localStorage.visit || ''), '');
  t = await open({ zone: 'Europe/Paris' }); await t.p.goto(base + '/'); await t.use(40);
  assert.deepStrictEqual(t.main(), ['time home 10', 'time home 30']); assert.strictEqual(await t.p.evaluate(() => Object.keys(localStorage).filter(k => k !== 'atdao.door').length), 0, 'nothing kept in Europe');
  // Depth, acts and the question
  const end = () => t.p.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' })), shown = () => t.p.evaluate(() => { const s = document.querySelector('[data-helped]'); return !!s && !s.hidden; });
  t = await open(); await t.p.goto(base + '/about/'); await t.use(10);
  assert(!t.names().includes('depth about 100') && !t.names().some(n => n.startsWith('asked')), 'nobody has reached the end yet: ' + t.names());
  await end(); await t.use(10); assert(['50', '75', '100'].every(d => t.names().filter(n => n === 'depth about ' + d).length === 1), 'depth: ' + t.names());
  await t.p.locator('[data-helped]').scrollIntoViewIfNeeded(); await t.use(10); assert.strictEqual(t.names().filter(n => n === 'asked about').length, 1, 'asked');
  await t.p.locator('main details:not([open])').first().evaluate(d => { d.open = true; }); await t.p.waitForTimeout(100); assert(t.names().includes('acts about 1'), 'acts: ' + t.names());
  const before = t.names().filter(n => n.startsWith('acts')).length;
  await t.p.click('[data-helped] button[value=no]'); await t.p.waitForTimeout(150);
  assert.strictEqual(t.names().filter(n => n === 'helped about no').length, 1); assert.strictEqual(t.names().filter(n => n.startsWith('acts')).length, before, 'answering is not engagement');
  assert.strictEqual(await t.p.locator('[data-helped] button').count(), 4, 'four things that may have been missing'); await t.p.click('[data-missing=unclear]'); await t.p.waitForTimeout(150);
  assert.strictEqual(t.names().filter(n => n.startsWith('missing')).join(), 'missing about unclear'); assert(/Thank you/.test(await t.p.textContent('[data-helped] [role=status]')) && !(await t.p.isVisible('[data-helped] button')));
  await t.p.goto(base + '/contribute/'); assert.strictEqual(await shown(), false, 'asked once in a visit'); await t.use(20);
  await t.p.goto(base + '/links/'); assert.strictEqual(await shown(), false, 'the visit still remembers after counting on');
  await t.p.clock.setSystemTime(new Date('2027-01-05T14:00:00-08:00')); await t.p.goto(base + '/'); assert.strictEqual(await shown(), true, 'a new visit may be asked again');
  await t.p.goto(base + '/privacy/'); assert.strictEqual(await t.p.locator('[data-helped]').count(), 0, 'never on the privacy page');
  t = await open({ zone: 'Europe/Paris' }); await t.p.goto(base + '/about/'); assert.strictEqual(await shown(), true); await t.p.evaluate(() => { location.href = '/links/'; }); await t.p.waitForURL('**/links/'); assert.strictEqual(await shown(), false, 'Europe: only the first page asks');
  assert.strictEqual(await t.p.evaluate(() => Object.keys(localStorage).filter(k => k !== 'atdao.door').length), 0);
  for (const o of [{ gpc: true }, { asVisitor: true }]) { t = await open(o); await t.p.goto(base + '/'); await t.use(40); assert.strictEqual(t.sent.length, 0, JSON.stringify(o)); assert.strictEqual(await shown(), false); }
  t = await open(); await t.p.goto(base + '/about/', { referer: 'https://www.google.com/search?q=secret' }); await t.p.waitForTimeout(100);
  assert(t.names().includes('from search') && !/secret|google/.test(JSON.stringify(t.sent)), 'only the kind of place'); t.sent.length = 0; await t.p.goto(base + '/links/', { referer: base + '/about/' }); await t.p.waitForTimeout(100); assert(!t.names().some(n => n.startsWith('from')), 'moving inside the site is not an arrival');
  // Behind the closed front door touches belong to the puzzle, not the page. A plain stand-in for the puzzle keeps this quick
  t = await open(); await t.c.route(/door\.js/, r => r.fulfill({ contentType: 'text/javascript', body: 'document.querySelector("#door").innerHTML = "<canvas></canvas><div class=d-words></div>"' })); await t.c.addInitScript(() => localStorage.removeItem('atdao.door')); await t.p.goto(base + '/'); await t.p.waitForSelector('#door', { state: 'attached' }); await t.use(20);
  await t.p.evaluate(() => document.querySelector('#door').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await t.p.waitForTimeout(100);
  assert(t.names().includes('time home 10') && !t.names().some(n => /^acts/.test(n)), 'behind the door: ' + t.names());
  assert.strictEqual(t.names().filter(n => n === 'door met').length, 1, 'met once: ' + t.names());
  await t.p.evaluate(() => { dispatchEvent(new CustomEvent('atdao:entered', { detail: { how: 'solved' } })); document.querySelector('#door').remove(); document.documentElement.classList.remove('locked'); }); await new Promise(r => setTimeout(r, 1600)); await t.p.evaluate(() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await t.p.waitForTimeout(100); assert.strictEqual(t.names().filter(n => n === 'door solved').length, 1, 'solved: ' + t.names()); assert(t.names().includes('acts home 1'), 'the page counts once the door is open: ' + t.names());
  // A copy of a page at another address sends nothing
  fs.mkdirSync(path.join(R, 'copy')); fs.copyFileSync(path.join(R, 'about/index.html'), path.join(R, 'copy/index.html'));
  t = await open(); await t.p.goto(base + '/copy/'); await t.use(40); assert.strictEqual(t.sent.length, 0, 'a copy elsewhere: ' + JSON.stringify(t.sent)); assert.strictEqual(await shown(), false);
  const no = [...new Set(all.map(x => x.p))].filter(x => !known(x)); assert.deepStrictEqual(no, [], 'the counter must accept all that is sent');
  console.log('ok: counting, depth, acts, the question, breaks, return days, off switch, Europe and privacy signals'); await b.close(); srv.close();
})().catch(e => { console.error(e.message); process.exit(1); });
