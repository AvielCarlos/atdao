var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../organism/center.js
var require_center = __commonJS({
  "../organism/center.js"(exports, module) {
    ((root) => {
      const VERSIONS = {
        1: {
          minVotes: 200,
          minDays: 28,
          patience: 84,
          // below the first two nothing is decided; at the third an unclear vote ends and the old words stay
          sure: 1.64,
          // about 95%: votes count for what they show at least, allowing for luck
          passes: 0.5,
          // less true than this can't win, however popular
          surge: 3,
          quiet: 20,
          // one day counts for at most three usual days, so a crowd sent for an afternoon can't decide
          lead: 1.1
          // to change places, the one behind must be this far ahead
        },
        /* 2: a vote ends when the answer is clear, not at a fixed number. A clear preference shows in far fewer than 200 votes and a close one needs more,
           and looking every day no longer adds to the chance of a lucky win. A vote that never gets enough people ends too. */
        2: {
          minVotes: 50,
          minDays: 28,
          patience: 84,
          // 50 so that a handful of friends can't be "everyone"; the days so that every kind of week is in it
          odds: 20,
          // how many times likelier the votes must be if one side is really ahead than if it isn't
          grid: 24,
          // how finely "really ahead" is tried, from just ahead to everyone
          passes: 0.5,
          surge: 3,
          quiet: 20,
          lead: 1.1
        }
      };
      const LATEST = Math.max(...Object.keys(VERSIONS)), RULES = VERSIONS[LATEST], rulesOf = /* @__PURE__ */ __name((v) => VERSIONS[v] || VERSIONS[1], "rulesOf");
      const TRUTH = [[1, "Shown to be true"], [0.75, "Well supported"], [0.5, "A view, or not settled yet"], [0.25, "Doubtful"], [0, "No evidence for it"]];
      const named = /* @__PURE__ */ __name((t) => TRUTH.find(([v]) => t >= v)[1], "named");
      const truth = /* @__PURE__ */ __name((claims) => claims.length ? Math.min(...claims.map((c) => c.sources?.length || c.truth <= 0.5 ? c.truth : 0.5)) : 0.5, "truth");
      function votes(days, R = RULES) {
        const n = days.map((d) => d.yes + d.no), busy = n.filter((x) => x).sort((a, b) => a - b), usual = busy.length ? busy[Math.floor((busy.length - 1) / 2)] : 0, top = Math.max(R.quiet, R.surge * usual);
        return days.reduce((t, d, i) => {
          const w = n[i] > top ? top / n[i] : 1;
          t.yes += d.yes * w;
          t.no += d.no * w;
          t.cut += n[i] * (1 - w);
          return t;
        }, { yes: 0, no: 0, cut: 0 });
      }
      __name(votes, "votes");
      function share(yes, n, side = -1, R = VERSIONS[1]) {
        if (!n) return side < 0 ? 0 : 1;
        const z = R.sure, p = yes / n, m = z * z / n;
        return (p + m / 2 + side * z * Math.sqrt(p * (1 - p) / n + m / (4 * n))) / (1 + m);
      }
      __name(share, "share");
      function odds(yes, n, bar, R = RULES) {
        if (!n || bar <= 0 || bar >= 1) return 1;
        const l = [];
        for (let k = 1; k <= R.grid; k++) {
          const q = bar + (1 - bar) * (k / (R.grid + 1)) ** 2;
          l.push(yes * Math.log(q / bar) + (n - yes) * Math.log((1 - q) / (1 - bar)));
        }
        const top = Math.max(...l);
        return Math.exp(top) * l.reduce((t, x) => t + Math.exp(x - top), 0) / l.length;
      }
      __name(odds, "odds");
      function weigh({ now, idea, days = [], rules = LATEST }) {
        const R = rulesOf(rules), v = votes(days, R), n = v.yes + v.no, least = share(v.yes, n), most = share(v.yes, n, 1), bar = now + idea ? now / (now + idea) : 1;
        const r = { rules: VERSIONS[rules] ? +rules : 1, people: Math.round(n), cut: Math.round(v.cut), yes: n ? v.yes / n : 0, bar, least, most, scoreIdea: least * idea, scoreNow: (1 - least) * now };
        if (now < R.passes && idea >= R.passes) return { ...r, verdict: "fix", why: "What stands there now isn\u2019t true enough. A mistake is corrected, not voted on." };
        if (idea < R.passes) return { ...r, scoreIdea: idea * least, verdict: "refused", why: "It isn\u2019t true enough to win, however many people like it." };
        if (!R.odds) {
          if (n < R.minVotes || days.length < R.minDays) return { ...r, verdict: "wait", why: `Too early to say. It needs ${R.minVotes} votes over ${R.minDays} days.` };
          if (r.scoreIdea > r.scoreNow) return { ...r, verdict: "suggest", why: "It wins on people and truth together. Aviel decides, and then it is tested on the page." };
          if (most * idea < (1 - most) * now || days.length >= R.patience) return { ...r, verdict: "stay", why: "What is there now stays." };
          return { ...r, verdict: "open", why: "Too close to call. It stays open." };
        }
        const forIdea = odds(v.yes, n, bar, R), forNow = odds(v.no, n, 1 - bar, R), x = { ...r, forIdea, forNow, scoreIdea: r.yes * idea, scoreNow: (1 - r.yes) * now };
        if (n < R.minVotes || days.length < R.minDays) return days.length >= R.patience ? { ...x, verdict: "stay", why: "Too few people voted to tell. What is there now stays, and the idea can be asked again." } : { ...x, verdict: "wait", why: `Too early to say. It needs at least ${R.minVotes} votes and ${R.minDays} days.` };
        if (forIdea >= R.odds) return { ...x, verdict: "suggest", why: "It is clearly ahead on people and truth together. Aviel decides, and then it is tested on the page." };
        if (forNow >= R.odds) return { ...x, verdict: "stay", why: "What is there now is clearly ahead. It stays." };
        if (days.length >= R.patience) return { ...x, verdict: "stay", why: "Still too close to call. What is there now stays." };
        return { ...x, verdict: "open", why: "Too close to call so far. It stays open." };
      }
      __name(weigh, "weigh");
      const CHECKS = { doIt: 2, works: 1, free: 1, anywhere: 1, noAccount: 1 };
      const access = /* @__PURE__ */ __name((a) => Object.entries(CHECKS).reduce((t, [k, w]) => t + w * +(a[k] === true), 0) / 6, "access");
      function relevance(wants, ids) {
        const n = ids.reduce((t, i) => t + (wants[i] || 0), 0);
        return Object.fromEntries(ids.map((i) => [i, ((wants[i] || 0) + 200 / ids.length) / (n + 200)]));
      }
      __name(relevance, "relevance");
      function route(levels, wants = {}, need = null) {
        const ids = levels.map((l) => l.id), rel = relevance(wants, ids);
        return levels.map((l, i) => ({ id: l.id, access: access(l.access), relevance: rel[l.id], score: access(l.access) * rel[l.id], i })).sort((a, b) => (b.id === need && b.access > 0) - (a.id === need && a.access > 0) || b.score - a.score || a.i - b.i);
      }
      __name(route, "route");
      function step(order, scores) {
        let best = null;
        for (let i = 1; i < order.length; i++) {
          const a = scores[order[i - 1]], b = scores[order[i]], lead = a ? b / a : b ? Infinity : 0;
          if (lead > RULES.lead && (!best || lead > best.lead)) best = { i, lead };
        }
        if (!best) return order;
        const o = [...order];
        [o[best.i - 1], o[best.i]] = [o[best.i], o[best.i - 1]];
        return o;
      }
      __name(step, "step");
      const api = { RULES, VERSIONS, LATEST, TRUTH, CHECKS, named, truth, votes, share, odds, weigh, access, relevance, route, step };
      if (typeof module === "object" && module.exports) module.exports = api;
      else root.Center = api;
    })(typeof self === "object" ? self : globalThis);
  }
});

// worker.js
var import_center = __toESM(require_center());

// limits.js
var LIMITS = { body: 4e3, says: 280, source: 300, perNet: 3, perPart: 3, partHex: 3, ideasPerNet: 5, ideasPerDay: 200, votesPerDay: 2e4, waiting: 1e3, keepDays: 90, openDays: 91 };
var WHYS = ["truer", "clearer", "moves"];
var LEVELS = ["giving-back", "vitality", "creative-works", "connectome", "eviva", "ivive", "aventi"];
var PARTS = ["", "/c", "/w0", "/w1", "/w2", "/t0", "/t1", "/t2"];
var TARGETS = new Set(LEVELS.flatMap((l) => PARTS.map((p) => l + p)));

// worker.js
var DAY = 864e5;
var dayOf = /* @__PURE__ */ __name((t) => new Date(t).toISOString().slice(0, 10), "dayOf");
var hex = /* @__PURE__ */ __name((b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""), "hex");
var Stop = class extends Error {
  static {
    __name(this, "Stop");
  }
  constructor(status, say) {
    super(say);
    this.status = status;
  }
};
var block = /* @__PURE__ */ __name((ip) => {
  if (!ip.includes(":")) return ip;
  const [a, b = ""] = ip.split("::"), x = a.split(":").filter(Boolean), y = b.split(":").filter(Boolean);
  return [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill("0"), ...y].slice(0, 4).map((h) => h.replace(/^0+(?=.)/, "")).join(":");
}, "block");
async function code(salt, text) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(salt), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text))).slice(0, 32);
}
__name(code, "code");
async function visitor(req, env, day) {
  const ip = req.headers.get("CF-Connecting-IP");
  if (!ip) throw new Stop(400, "Something went wrong. Please try again.");
  let row = await env.DB.prepare("SELECT salt FROM salt WHERE day = ?").bind(day).first();
  if (!row) {
    await roll(env, day);
    await env.DB.prepare("INSERT OR IGNORE INTO salt (day, salt) VALUES (?, ?)").bind(day, hex(crypto.getRandomValues(new Uint8Array(32)))).run();
    row = await env.DB.prepare("SELECT salt FROM salt WHERE day = ?").bind(day).first();
  }
  const net = block(ip);
  return { raw: net, net: await code(row.salt, net), who: await code(row.salt, net + "|" + (req.headers.get("User-Agent") || "")) };
}
__name(visitor, "visitor");
async function roll(env, day) {
  const old = dayOf(Date.parse(day) - LIMITS.keepDays * DAY), late = dayOf(Date.parse(day) - LIMITS.openDays * DAY);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO tally (idea, day, yes, no) SELECT idea, day, SUM(yes), SUM(1 - yes) FROM today WHERE day < ? GROUP BY idea, day ON CONFLICT (idea, day) DO UPDATE SET yes = yes + excluded.yes, no = no + excluded.no").bind(day),
    env.DB.prepare("INSERT INTO reason (idea, yes, why, n) SELECT idea, yes, why, COUNT(*) FROM today WHERE day < ? AND why <> '' GROUP BY idea, yes, why ON CONFLICT (idea, yes, why) DO UPDATE SET n = n + excluded.n").bind(day),
    env.DB.prepare("DELETE FROM today WHERE day < ?").bind(day),
    env.DB.prepare("DELETE FROM sent WHERE day < ?").bind(day),
    env.DB.prepare("DELETE FROM salt WHERE day < ?").bind(day),
    env.DB.prepare("DELETE FROM idea WHERE state = 'new' AND day < ?").bind(old),
    env.DB.prepare("UPDATE idea SET state = 'closed', salt = NULL WHERE state = 'open' AND opened < ?").bind(late),
    env.DB.prepare("DELETE FROM seen WHERE idea NOT IN (SELECT id FROM idea WHERE state = 'open')")
  ]);
}
__name(roll, "roll");
async function human(token, req, env) {
  if (typeof token !== "string" || !token || token.length > 2048) throw new Stop(403, "We couldn\u2019t check that you are a person. Please try again.");
  const r = await (env.VERIFY || fetch)("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret: env.TURNSTILE, response: token }) }).then((r2) => r2.json()).catch(() => ({}));
  if (!r.success || r.hostname !== (env.HOST || "atdao.org")) throw new Stop(403, "We couldn\u2019t check that you are a person. Please try again.");
}
__name(human, "human");
var PRIVATE = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(?:\+?\d[\s().-]*){9,}/i;
function clean(b) {
  const says = typeof b.says === "string" ? b.says.normalize("NFC").replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim() : "", source = typeof b.source === "string" ? b.source.trim() : "";
  if (!TARGETS.has(b.target)) throw new Stop(400, "Please choose what your idea is about.");
  if ([...says].length < 3 || [...says].length > LIMITS.says) throw new Stop(400, `Please write one idea, up to ${LIMITS.says} characters.`);
  if (PRIVATE.test(says)) throw new Stop(400, "Please leave out email addresses and phone numbers.");
  let url = "";
  if (source) {
    try {
      const u = new URL(source);
      if (u.protocol !== "https:" || u.username || u.password || source.length > LIMITS.source) throw 0;
      url = u.href;
    } catch {
      throw new Stop(400, "The link needs to start with https://.");
    }
  }
  return { target: b.target, says, source: url };
}
__name(clean, "clean");
async function body(req) {
  const t = await req.text();
  if (t.length > LIMITS.body) throw new Stop(413, "That is too long.");
  try {
    const b = JSON.parse(t);
    if (b && typeof b === "object" && !Array.isArray(b)) return b;
  } catch {
  }
  throw new Stop(400, "Something went wrong. Please try again.");
}
__name(body, "body");
async function open(env, day) {
  const [ideas, past, now, whys] = (await env.DB.batch([
    env.DB.prepare("SELECT * FROM idea WHERE state = 'open'"),
    env.DB.prepare("SELECT t.* FROM tally t JOIN idea i ON i.id = t.idea WHERE i.state = 'open'"),
    env.DB.prepare("SELECT idea, SUM(yes) yes, SUM(1 - yes) no FROM today WHERE day = ? GROUP BY idea").bind(day),
    env.DB.prepare("SELECT idea, yes, why, SUM(n) n FROM (SELECT idea, yes, why, n FROM reason UNION ALL SELECT idea, yes, why, 1 FROM today WHERE why <> '') GROUP BY idea, yes, why")
  ])).map((r) => r.results);
  return ideas.map((i) => {
    const by = new Map(past.filter((p) => p.idea === i.id).map((p) => [p.day, p])), t = now.find((n) => n.idea === i.id);
    if (t) by.set(day, t);
    const days = [];
    for (let d = Date.parse(i.opened); d <= Date.parse(day); d += DAY) {
      const p = by.get(dayOf(d));
      days.push({ yes: p?.yes || 0, no: p?.no || 0 });
    }
    const r = import_center.default.weigh({ now: i.now_truth, idea: i.truth, days, rules: i.rules }), why = { idea: {}, now: {} };
    for (const w of whys) if (w.idea === i.id && WHYS.includes(w.why)) why[w.yes ? "idea" : "now"][w.why] = w.n;
    return { id: i.id, target: i.target, opened: i.opened, now: { says: i.now, truth: i.now_truth, because: i.now_because }, idea: { says: i.says, truth: i.truth, because: i.because, source: i.source, sources: JSON.parse(i.sources || "[]") }, people: r.people, yes: r.yes, bar: r.bar, verdict: r.verdict, why: r.why, days: days.length, rules: r.rules, reasons: why };
  });
}
__name(open, "open");
async function part(env, id, net) {
  let q = await env.DB.prepare("SELECT salt FROM idea WHERE id = ? AND state = 'open'").bind(id).first();
  if (!q) return null;
  if (!q.salt) {
    await env.DB.prepare("UPDATE idea SET salt = ? WHERE id = ? AND state = 'open' AND salt IS NULL").bind(hex(crypto.getRandomValues(new Uint8Array(32))), id).run();
    q = await env.DB.prepare("SELECT salt FROM idea WHERE id = ?").bind(id).first();
  }
  return (await code(q.salt, net)).slice(0, LIMITS.partHex);
}
__name(part, "part");
async function vote(b, req, env, day) {
  if (!Number.isSafeInteger(b.idea) || !["idea", "now", "none"].includes(b.choice) || (b.why ?? "") !== "" && !WHYS.includes(b.why)) throw new Stop(400, "Something went wrong. Please try again.");
  await human(b.token, req, env);
  const { who, net, raw } = await visitor(req, env, day), full = new Stop(409, "This vote couldn\u2019t be counted. The question may have closed, or enough people have voted from your network.");
  const where = await part(env, b.idea, raw);
  if (where === null) throw full;
  const less = /* @__PURE__ */ __name(() => env.DB.prepare("UPDATE seen SET n = n - 1 WHERE idea = ? AND part = ? AND n > 0").bind(b.idea, where).run(), "less");
  if (b.choice === "none") {
    if ((await env.DB.prepare("DELETE FROM today WHERE day = ? AND who = ? AND idea = ?").bind(day, who, b.idea).run()).meta.changes) await less();
    return { ok: true };
  }
  const yes = +(b.choice === "idea"), why = b.why || "";
  if ((await env.DB.prepare("UPDATE today SET yes = ?, why = ? WHERE day = ? AND who = ? AND idea = ?").bind(yes, why, day, who, b.idea).run()).meta.changes) return { ok: true, until: dayOf(Date.parse(day) + DAY) + "T00:00:00Z" };
  if (!(await env.DB.prepare("INSERT INTO seen (idea, part, n) VALUES (?1, ?2, 1) ON CONFLICT (idea, part) DO UPDATE SET n = n + 1 WHERE n < ?3").bind(b.idea, where, LIMITS.perPart).run()).meta.changes) throw full;
  const r = await env.DB.prepare(`INSERT INTO today (day, who, net, idea, yes, why) SELECT ?1, ?2, ?3, ?4, ?5, ?8 WHERE EXISTS (SELECT 1 FROM idea WHERE id = ?4 AND state = 'open')
    AND (SELECT COUNT(*) FROM today WHERE day = ?1 AND idea = ?4 AND net = ?3 AND who <> ?2) < ?6 AND (SELECT COUNT(*) FROM today WHERE day = ?1 AND idea = ?4) < ?7 ON CONFLICT (day, who, idea) DO NOTHING`).bind(day, who, net, b.idea, yes, LIMITS.perNet, LIMITS.votesPerDay, why).run();
  if (!r.meta.changes) {
    await less();
    throw full;
  }
  return { ok: true, until: dayOf(Date.parse(day) + DAY) + "T00:00:00Z" };
}
__name(vote, "vote");
async function suggest(b, req, env, day) {
  const i = clean(b);
  await human(b.token, req, env);
  const { net } = await visitor(req, env, day);
  const full = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM idea WHERE day = ?1) today, (SELECT COUNT(*) FROM idea WHERE state = 'new') waiting").bind(day).first();
  if (full.today >= LIMITS.ideasPerDay || full.waiting >= LIMITS.waiting) throw new Stop(429, "Many ideas are waiting to be checked. Please come back another day.");
  const n = await env.DB.prepare("INSERT INTO sent (day, net, n) VALUES (?1, ?2, 1) ON CONFLICT (day, net) DO UPDATE SET n = n + 1 WHERE n < ?3").bind(day, net, LIMITS.ideasPerNet).run();
  if (!n.meta.changes) throw new Stop(429, "Thank you. That is enough ideas for today.");
  await env.DB.prepare("INSERT INTO idea (target, says, source, day) SELECT ?1, ?2, ?3, ?4 WHERE NOT EXISTS (SELECT 1 FROM idea WHERE target = ?1 AND says = ?2 COLLATE NOCASE)").bind(i.target, i.says, i.source, day).run();
  return { ok: true };
}
__name(suggest, "suggest");
async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map((t) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))));
  const p = new Uint8Array(x), q = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i];
  return d === 0;
}
__name(same, "same");
async function decide(b, env, day) {
  const id = b.id;
  if (!Number.isSafeInteger(id)) throw new Stop(400, "id?");
  if (b.do === "refuse") return { changed: (await env.DB.prepare("DELETE FROM idea WHERE id = ? AND state = 'new'").bind(id).run()).meta.changes };
  if (b.do === "close") {
    const [c] = await env.DB.batch([env.DB.prepare("UPDATE idea SET state = 'closed', salt = NULL WHERE id = ? AND state = 'open'").bind(id), env.DB.prepare("DELETE FROM seen WHERE idea = ?").bind(id)]);
    return { changed: c.meta.changes };
  }
  if (b.do !== "open") throw new Stop(400, "do?");
  const ok = /* @__PURE__ */ __name((t) => import_center.default.TRUTH.some(([v]) => v === t), "ok"), text = /* @__PURE__ */ __name((t) => typeof t === "string" && t.trim(), "text");
  if (!ok(b.truth) || !ok(b.now_truth) || !text(b.now) || !text(b.because) || !text(b.now_because) || !Array.isArray(b.sources) || !b.sources.every((s) => /^https:\/\//.test(s))) throw new Stop(400, "Needs now, now_truth, now_because, truth, because and sources.");
  if (b.truth < import_center.default.RULES.passes) throw new Stop(400, "Below 50% true: refuse it.");
  if (b.now_truth < import_center.default.RULES.passes) throw new Stop(400, "What stands there now is below 50% true: correct it, without a vote.");
  if (b.truth > 0.5 && !b.sources.length) throw new Stop(400, "More than a view needs a source.");
  const r = await env.DB.prepare("UPDATE OR IGNORE idea SET state = 'open', opened = ?, now = ?, now_truth = ?, now_because = ?, truth = ?, because = ?, sources = ?, rules = ?, salt = ? WHERE id = ? AND state = 'new'").bind(day, b.now, b.now_truth, b.now_because, b.truth, b.because, JSON.stringify(b.sources), import_center.default.LATEST, hex(crypto.getRandomValues(new Uint8Array(32))), id).run();
  if (!r.meta.changes) throw new Stop(409, "Not waiting, or another question about the same thing is open.");
  return { changed: 1 };
}
__name(decide, "decide");
var worker_default = {
  async fetch(req, env) {
    const site = env.SITE || "https://atdao.org", from = req.headers.get("Origin"), path = new URL(req.url).pathname, day = dayOf(env.CLOCK?.() ?? Date.now());
    const reply = /* @__PURE__ */ __name((x, status = 200, extra = {}) => new Response(x === null ? null : JSON.stringify(x), { status, headers: { "Content-Type": "application/json", "X-Content-Type-Options": "nosniff", "Access-Control-Allow-Origin": site, Vary: "Origin", "Cache-Control": "no-store", ...extra } }), "reply");
    try {
      if (req.method === "OPTIONS") return reply(null, 204, { "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" });
      if (path === "/queue" || path === "/decide") {
        if (!env.ADMIN || env.ADMIN.length < 32 || !await same(req.headers.get("Authorization") || "", "Bearer " + env.ADMIN)) throw new Stop(404, "Not found");
        if (path === "/queue" && req.method === "GET") return reply({ untrusted: (await env.DB.prepare("SELECT id, target, says, source, day FROM idea WHERE state = 'new' ORDER BY id LIMIT 100").all()).results });
        if (path === "/decide" && req.method === "POST") return reply(await decide(await body(req), env, day));
      }
      if (path === "/open" && req.method === "GET") return reply({ open: await open(env, day) }, 200, { "Cache-Control": "public, max-age=60" });
      if ((path === "/vote" || path === "/idea") && req.method === "POST") {
        if (from !== site) throw new Stop(403, "Please use atdao.org.");
        const b = await body(req);
        return reply(await (path === "/vote" ? vote : suggest)(b, req, env, day));
      }
      throw new Stop(404, "Not found");
    } catch (e) {
      if (!(e instanceof Stop)) console.error(e.name);
      return reply({ error: e instanceof Stop ? e.message : "Something went wrong. Please try again later." }, e.status || 500);
    }
  },
  async scheduled(_, env) {
    await roll(env, dayOf(env.CLOCK?.() ?? Date.now()));
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
