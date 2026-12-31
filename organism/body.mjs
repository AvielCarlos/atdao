#!/usr/bin/env node
/* Connectome's body: copies, moves and links real pages and parts of pages between folders of websites, and puts them back.

   node organism/body.mjs look  sites.json atdao chakras/
   node organism/body.mjs copy  sites.json atdao chakras/ vitality chakras/ [--write]
   node organism/body.mjs move  sites.json atdao chakras/ vitality chakras/ [--write]
   node organism/body.mjs part  sites.json atdao chakras/#petals vitality practice/ [--move] [--write]
   node organism/body.mjs link  sites.json atdao chakras/ vitality practice/ [--write]
   node organism/body.mjs undo  sites.json <number> [--write]

   sites.json: {"journal": "journal.json", "sites": {"atdao": {"dir": "/path", "url": "https://atdao.org/"}}}
   Without --write it only says what it would do. It works on folders and never publishes: publishing stays with each site.
   A page's address in these commands is its folder, ending in a slash. */
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hash = b => b === null ? null : createHash('sha256').update(b).digest('hex');
const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ASSET = /\.(css|js|mjs|png|jpe?g|webp|gif|svg|ico|woff2?|mp3|mp4|webm|json|glb|webmanifest)$/i;

/* Things that never travel by themselves. Better to hold back a page that could have moved than to move one that should not. */
const HOLD = [
  [/<form\b|<input\b|<textarea\b|<select\b/i, 'it collects something from people'],
  [/js\.stripe\.com|checkout\.stripe|paypal\.com\/sdk|square(up)?\.com\/(v2|js)/i, 'it takes payments'],
  [/(?:CA|US)?\$\s?\d|\b\d+(?:\.\d\d)?\s?(?:CAD|USD)\b/i, 'it shows a price'],
  [/\bI (?:agree|consent)\b|privacy policy<\/h1|terms of (?:service|use)<\/h1/i, 'it holds consent or legal wording'],
  [/not for publication|\bconfidential\b|internal draft|investor portal/i, 'it says it is not for publication'],
  [/<meta[^>]+name=["']robots["'][^>]*noindex/i, 'its owner keeps it out of search'],
  [/href=["'](?:tel:|mailto:)/i, 'it shows contact details'],
];
export function look(html, page = 'x/') {
  const text = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/\1>/gi, '');
  const main = (text.match(/<main\b[\s\S]*<\/main>/i) || [text])[0];                      // the business's own address in a footer is no secret
  const why = HOLD.filter(([r]) => r.test(r.source.includes('stripe') ? html : r.source.includes('mailto') ? main : text)).map(h => h[1]);
  if (!page || page === '/') why.unshift('it is a front page');
  return why;
}

export class Body {
  constructor(conf) {
    this.conf = conf; this.sites = conf.sites; this.plan = new Map();
    this.journal = conf.journal && existsSync(conf.journal) ? JSON.parse(readFileSync(conf.journal, 'utf8')) : [];
  }
  /* Files: everything goes through a plan first, so a change is made whole or not at all. */
  path(site, p) {
    const s = this.sites[site]; if (!s) throw new Error(`unknown site ${site}`);
    const root = realpathSync(s.dir), f = resolve(root, p);
    if (f !== root && !f.startsWith(root + sep)) throw new Error(`outside the site: ${p}`);
    for (let d = f; d !== root; d = dirname(d)) if (existsSync(d) && lstatSync(d).isSymbolicLink()) throw new Error(`a shortcut to somewhere else: ${p}`);
    return f;
  }
  read(site, p) { const f = this.path(site, p); return this.plan.has(f) ? this.plan.get(f) : existsSync(f) ? readFileSync(f) : null; }
  text(site, p) { const b = this.read(site, p); return b === null ? null : b.toString('utf8'); }
  put(site, p, body) { this.plan.set(this.path(site, p), Buffer.from(body)); }
  url(site, page) { return new URL(page, this.sites[site].url).href; }
  page(site, page) {
    if (!/^(?:[\w.-]+\/)*$/.test(page) || page.includes('..')) throw new Error(`not a page address: ${page}`);
    return page + 'index.html';
  }
  commit(entry, write) {
    const files = [...this.plan].map(([file, after]) => { const before = existsSync(file) ? readFileSync(file) : null; return { file, before, after }; }).filter(f => f.before === null || !f.before.equals(f.after));
    this.plan.clear();
    const did = { n: this.journal.length + 1, ...entry, files: files.map(f => f.file) };
    if (!write) return { ...did, written: false };
    if (!this.conf.journal) throw new Error('a journal is needed, or the change could not be undone');
    this.journal.push({ ...entry, n: did.n, files: files.map(f => ({ file: f.file, before: f.before && f.before.toString('base64'), after: hash(f.after) })) });
    mkdirSync(dirname(this.conf.journal), { recursive: true }); writeFileSync(this.conf.journal, JSON.stringify(this.journal, null, 1));   // written first, so a crash can still be undone
    for (const f of files) { mkdirSync(dirname(f.file), { recursive: true }); writeFileSync(f.file, f.after); }
    return { ...did, written: true };
  }
  undo(n, write) {
    const e = this.journal.find(e => e.n === n); if (!e || e.undone) throw new Error('nothing to undo with that number');
    for (const f of e.files) { const now = existsSync(f.file) ? readFileSync(f.file) : null; if (hash(now) !== f.after) throw new Error(`changed since then, so it needs a person: ${f.file}`); }
    if (write) {
      for (const f of e.files) f.before === null ? rmSync(f.file) : writeFileSync(f.file, Buffer.from(f.before, 'base64'));
      e.undone = true;
      if (e.act === 'move') {                                                             // people may have saved the newer address
        this.put(e.to, this.page(e.to, e.toPage), this.forward(this.url(e.from, e.page), e.title)); this.rule(e.to, e.toPage, this.url(e.from, e.page));
        for (const [f, b] of this.plan) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, b); } this.plan.clear();
      }
      writeFileSync(this.conf.journal, JSON.stringify(this.journal, null, 1));
    }
    return { act: 'undo', of: e.act, files: e.files.map(f => f.file), written: !!write };
  }

  /* Pages are carried with their own pictures, fonts, styles and scripts, so nothing runs from another site. */
  asset(from, to, p, seen) {
    const dest = `parts/${from}/${p}`; if (seen.has(p)) return dest; seen.add(p);
    const b = this.read(from, p); if (b === null) return null;
    this.put(to, dest, b);
    if (/\.css$/i.test(p)) for (const m of b.toString('utf8').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      if (/^(data:|https?:|#)/.test(m[1])) continue;
      if (m[1].startsWith('/')) throw new Error(`a style names a file by its full path, which would break: ${m[1]}`);
      this.asset(from, to, relative('.', join(dirname(p), m[1].split(/[?#]/)[0])).split(sep).join('/'), seen);
    }
    return dest;
  }
  carry(html, from, page, to, toPage) {
    const base = new URL(this.url(from, page)), root = new URL(this.sites[from].url), seen = new Set(), depth = '../'.repeat(toPage.split('/').length - 1);
    const go = v => {
      const s = v.trim(); if (!s || /^(#|data:|mailto:|tel:|javascript:)/i.test(s)) return v;
      const u = new URL(s.replace(/&amp;/g, '&'), base); if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return v;
      const p = decodeURIComponent(u.pathname.slice(root.pathname.length));
      if (ASSET.test(p)) { const d = this.asset(from, to, p, seen); if (d) return depth + d + u.search + u.hash; }
      if (u.pathname === base.pathname && u.hash) return u.hash;
      return esc(u.href);
    };
    const out = html
      .replace(/(<(?:script|img|source|video|audio|link|a|use|image)\b[^>]*?\s(?:src|href|poster|xlink:href)=)(["'])(.*?)\2/gi, (m, a, q, v) => /rel=["'](?:canonical|alternate)/i.test(m) ? m : a + q + go(v) + q)
      .replace(/(\ssrcset=)(["'])(.*?)\2/gi, (m, a, q, v) => a + q + v.split(',').map(x => { const [u, ...r] = x.trim().split(/\s+/); return [go(u), ...r].join(' '); }).join(', ') + q);
    for (const p of seen) if (/\.m?js$/.test(p) && /["'`]\/(?:assets|parts|images|img|fonts)\//.test(this.text(from, p))) throw new Error(`a script names files by their full path, which would break: ${p}`);
    return out;
  }
  forward(url, title) {
    return `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>${esc(title || 'This page has moved')}</title>\n<meta http-equiv="refresh" content="0; url=${esc(url)}">\n<link rel="canonical" href="${esc(url)}">\n<meta name="viewport" content="width=device-width, initial-scale=1"></head>\n<body><p>This page has moved to <a href="${esc(url)}">${esc(url)}</a>.</p></body></html>\n`;
  }
  /* For hosts that can send a real 301. GitHub Pages cannot, so there the forward page above does the work. */
  rule(site, page, url) {
    const r = JSON.parse(this.text(site, 'redirects.json') || '{}'); for (const k in r) if (r[k] === this.url(site, page)) r[k] = url;
    if (url) r['/' + page] = url; else delete r['/' + page];
    this.put(site, 'redirects.json', JSON.stringify(r, null, 1) + '\n');
  }
  map(site, url, on) {
    const s = this.text(site, 'sitemap.xml'); if (!s) return;
    const cut = s.replace(new RegExp(`\\s*<url>\\s*<loc>${rx(esc(url))}</loc>[\\s\\S]*?</url>`), '');
    this.put(site, 'sitemap.xml', on ? cut.replace(/\s*<\/urlset>/, `\n<url><loc>${esc(url)}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>`) : cut);
  }
  source(from, page) {
    const html = this.text(from, this.page(from, page)); if (html === null) throw new Error(`no such page: ${page}`);
    if (/http-equiv=["']refresh/i.test(html)) throw new Error('that address already forwards somewhere else');
    return html;
  }
  free(to, page) { const now = this.text(to, this.page(to, page)); if (now !== null && !/http-equiv=["']refresh/i.test(now)) throw new Error(`something already lives there: ${page}`); }
  canonical(html, url) {
    const tag = `<link rel="canonical" href="${esc(url)}">`;
    return /<link[^>]+rel=["']canonical["'][^>]*>/i.test(html) ? html.replace(/<link[^>]+rel=["']canonical["'][^>]*>/i, tag) : html.replace(/<\/head>/i, tag + '</head>');
  }

  /* A copy tells search engines and people where it lives. Only the home address is offered to search. */
  copy(from, page, to, toPage, write) {
    const html = this.source(from, page), why = look(html, page); if (why.length) throw new Error('held back: ' + why.join(', '));
    this.free(to, toPage);
    const home = this.url(from, page);
    let h = this.carry(html, from, page, to, toPage).replace(/<script[^>]+application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi, '');
    h = this.canonical(h, home);
    const line = `<p data-connectome-home style="margin:0;padding:12px 20px;text-align:center;font-size:15px">This page also lives at <a href="${esc(home)}">${esc(home.replace(/^https?:\/\//, ''))}</a>, its home.</p>`;
    h = /<\/body>/i.test(h) ? h.replace(/<\/body>/i, () => line + '</body>') : h + line;
    this.put(to, this.page(to, toPage), h);
    return this.commit({ act: 'copy', from, page, to, toPage }, write);
  }
  /* A move keeps the old address working for good. */
  move(from, page, to, toPage, write) {
    const html = this.source(from, page), why = look(html, page); if (why.length) throw new Error('held back: ' + why.join(', '));
    const spot = this.text(to, this.page(to, toPage)), old = this.url(from, page), now = this.url(to, toPage);
    if (spot !== null && !spot.includes('data-connectome-home') && !/http-equiv=["']refresh/i.test(spot)) throw new Error(`something already lives there: ${toPage}`);
    const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
    const turn = s => s.replace(new RegExp(rx(old) + `(?=["'#?<\\s\\\\]|$)`, 'g'), () => now);
    this.put(to, this.page(to, toPage), this.canonical(turn(this.carry(html, from, page, to, toPage)), now));
    for (const site in this.sites) for (const p of this.sites[site].pages || []) {        // links on every connected page go straight to the new address
      const f = this.page(site, p); if (site === to && p === toPage) continue; const s = this.text(site, f); if (s === null) continue;
      const at = this.url(site, p);
      const t = s.replace(/(<a\b[^>]*?\shref=)(["'])(.*?)\2/gi, (m, a, q, v) => { try { const u = new URL(v.replace(/&amp;/g, '&'), at), hash = u.hash; u.hash = ''; return u.href === old ? a + q + esc(now + hash) + q : m; } catch { return m; } });
      const u = /http-equiv=["']refresh/i.test(t) ? t.replaceAll(esc(old), esc(now)) : t;  // an earlier forward skips the stop in the middle
      if (u !== s) this.put(site, f, u);
    }
    this.put(from, this.page(from, page), this.forward(now, title && title.replace(/&amp;/g, '&')));
    this.rule(from, page, now); this.map(from, old, false); this.map(to, now, true);
    const r = JSON.parse(this.text(to, 'redirects.json') || '{}'); if (r['/' + toPage]) this.rule(to, toPage, null);
    return this.commit({ act: 'move', from, page, to, toPage, title }, write);
  }
  /* A link, in one list at the foot of the page's own content. */
  link(from, page, to, toPage, write) {
    const f = this.page(from, page), html = this.source(from, page), url = this.url(to, toPage);
    const name = ((this.text(to, this.page(to, toPage)) || '').match(/<title>([\s\S]*?)<\/title>/i) || [])[1]; if (!name) throw new Error('no page there to link to');
    const shy = [html, this.source(to, toPage)].flatMap(h => look(h, 'x/')).filter(r => /publication|out of search/.test(r)); if (shy.length) throw new Error('held back: ' + shy[0]);
    if (html.includes(`href="${esc(url)}"`)) throw new Error('already linked');
    const li = `<li><a href="${esc(url)}">${name.replace(/<[^>]*>/g, '')}</a></li>`;
    const h = html.includes('data-connectome-paths') ? html.replace(/(<nav data-connectome-paths[\s\S]*?)<\/ul>/, (m, a) => a + li + '</ul>')
      : html.replace(/<\/main>/i, () => `<nav data-connectome-paths aria-label="Where to go next" style="width:min(1100px,100% - 40px);margin:0 auto;padding:24px 0"><p>Where to go next</p><ul>${li}</ul></nav></main>`);
    if (h === html) throw new Error('no <main> to add the link to');
    this.put(from, f, h); return this.commit({ act: 'link', from, page, to, toPage }, write);
  }
  /* One part of a page: any element with an id. It keeps its own look inside its own space, so two sites' styles cannot collide. */
  part(from, where, to, toPage, { move = false } = {}, write) {
    const [page, id] = where.split('#'), html = this.source(from, page), el = element(html, id); if (!el) throw new Error(`no part named ${id}`);
    const why = look(el.html, 'part/').concat(look(html, 'part/').filter(w => /publication|out of search/.test(w))); if (why.length) throw new Error('held back: ' + why.join(', '));
    if (/<script\b|<canvas\b/i.test(el.html)) throw new Error('held back: it needs a script to work, so the whole page has to travel');
    const f = this.page(to, toPage), host = this.source(to, toPage); if (element(host, id)) throw new Error(`that page already has a part named ${id}`);
    const seen = new Set(), depth = '../'.repeat(toPage.split('/').length - 1), css = [];
    for (const m of html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)) {
      const u = new URL(m[0].match(/href=["'](.*?)["']/i)[1], this.url(from, page)); if (u.origin !== new URL(this.sites[from].url).origin) continue;
      const p = u.pathname.slice(new URL(this.sites[from].url).pathname.length), d = this.asset(from, to, p, seen); if (!d) continue;
      const s = this.text(from, p), fonts = s.match(/@font-face\s*{[^}]*}/g) || [], inner = d.replace(/\.css$/, '.part.css'), face = d.replace(/\.css$/, '.fonts.css');
      this.put(to, inner, s.replace(/@font-face\s*{[^}]*}/g, '').replace(/:root\b/g, ':host').replace(/(^|[},\s])body(?=\s*[{,])/g, '$1:host'));
      this.put(to, face, fonts.join('\n')); css.push([depth + inner, depth + face]);
    }
    const style = (html.match(/<style\b[^>]*>([\s\S]*?)<\/style>/i) || [])[1];
    const home = this.url(from, page) + '#' + id, body = this.carry(el.html, from, page, to, toPage)
      .replace(/(\shref=)(["'])#(.*?)\2/g, (m, a, q, v) => element(el.html, v) ? m : a + q + esc(this.url(from, page)) + '#' + v + q);   // links to the rest of its old page still work
    const box = `<div id="${esc(id)}" data-connectome-part="${esc(home)}"><template shadowrootmode="open">${css.map(c => `<link rel="stylesheet" href="${c[0]}">`).join('')}${style ? `<style>${style.replace(/:root\b/g, ':host')}</style>` : ''}<style>:host{display:block;overflow-x:clip;overflow-wrap:anywhere}</style>${body}${move ? '' : `<p style="padding:8px 20px;font-size:15px">From <a href="${esc(home)}">${esc(home.replace(/^https?:\/\//, ''))}</a></p>`}</template></div>`;
    let h = host.includes('<!--connectome-->') ? host.replace('<!--connectome-->', () => box + '<!--connectome-->') : host.replace(/<\/main>/i, () => box + '</main>');
    if (h === host) throw new Error('no <main> to put the part in');
    for (const c of css) h = h.replace(/<\/head>/i, () => `<link rel="stylesheet" href="${c[1]}"></head>`);
    this.put(to, f, h);
    if (move) this.put(from, this.page(from, page), html.slice(0, el.start) + `<p id="${esc(id)}" style="width:min(1100px,100% - 40px);margin:24px auto">This part has moved to <a href="${esc(this.url(to, toPage) + '#' + id)}">${esc(this.url(to, toPage).replace(/^https?:\/\//, ''))}</a>.</p>` + html.slice(el.end));
    return this.commit({ act: move ? 'move part' : 'copy part', from, page: where, to, toPage }, write);
  }
}

const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
/* Finds the element with this id and where it ends, skipping comments and scripts. */
export function element(html, id) {
  const t = /<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g; let m, start = -1, depth = 0, name = '';
  while ((m = t.exec(html))) {
    if (!m[3]) continue; const tag = m[3].toLowerCase();
    if (start < 0) { if (!m[2] && (m[4].match(/\sid=(["'])(.*?)\1/) || [])[2] === id) { if (VOID.has(tag)) return { start: m.index, end: t.lastIndex, html: m[0] }; start = m.index; name = tag; depth = 1; } continue; }
    if (tag !== name || /\/$/.test(m[4])) continue;
    depth += m[2] ? -1 : 1; if (!depth) return { start, end: t.lastIndex, html: html.slice(start, t.lastIndex) };
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const args = process.argv.slice(2), write = args.includes('--write'), mv = args.includes('--move'), [act, conf, a, b, c, d] = args.filter(x => !x.startsWith('--'));
  if (!conf) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].split('\n').slice(1).join('\n')); process.exit(1); }
  const body = new Body(JSON.parse(readFileSync(conf, 'utf8')));
  try {
    const r = act === 'look' ? { page: b, heldBack: look(body.source(a, b), b) } : act === 'undo' ? body.undo(+a, write) : act === 'part' ? body.part(a, b, c, d, { move: mv }, write) : ['copy', 'move', 'link'].includes(act) ? body[act](a, b, c, d, write) : (() => { throw new Error('unknown act'); })();
    console.log(JSON.stringify(r, null, 1)); if (r.written === false) console.log('Nothing was changed. Add --write to do it.');
  } catch (e) { console.error(e.message); process.exit(1); }
}
