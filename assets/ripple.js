/* Touch the page anywhere and a ripple crosses all of it: the lotuses, the light, the logos and the words.
   It fades, but it is not lost. Each one leaves threads in a web around the figure, joined to the threads before it,
   and every touch is answered with a little more than the last. That is the "ripple" gene in src/genes.json.
   The listeners only watch: nothing here holds up a tap, a scroll or a link. With motion paused or reduced nothing travels;
   the threads simply appear. The web is kept in this tab only (sessionStorage) and is gone when the tab closes. */
(() => {
if (!(document.body.dataset.genes || '').split(' ').includes('ripple')) return;
const field = window.field, gl = field?.gl, KEY = 'web', FULL = 2, calm = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => field?.still ? field.still() : calm.matches;
let web = { n: 0, shell: 0, lit: [] }; try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s && Array.isArray(s.lit)) web = s; } catch {}
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(web)); } catch {} };

/* ---------- the words and panels ---------- */
const PICK = '.copy>*,.wrap>h2,.wrap>p,.wrap>.row,.pane,.stack>*,.grid>*,.cols>*,.fine,.stage,.brand,nav.links,.rail a', SKIP = '.merk,.merk *,.orbs,.orbs *,.stops *';
// the words move the way the level's element does: [length in ms, steps, sideways turn, lift]
const MOVES = [[1250, [1, -.25, .06], 0, -.5], [1300, [1, -.75, .45], .25, 0], [700, [1, -.3, .1], 0, .9], [1400, [1, .35, -.25], .9, .2], [1100, [1, -.6, .3], .15, 0], [620, [1, -.5, .2], -.3, 0], [1600, [1, .45, .12], .4, .3]];
function sway(x, y, force) {
  const [long, [k1, k2, k3], side, lift] = MOVES[window.senses?.level?.() ?? 1];
  if (document.querySelector('.menu[open]')) return;      /* an open menu holds still: moving its button squeezes the open sheet into the button's width, and taps fall through to the page */
  const speed = innerHeight * .85, far = Math.hypot(innerWidth, innerHeight), out = [];
  for (const el of document.querySelectorAll(PICK)) {
    if (el.matches(SKIP) || el.querySelector('.orbs,.merk') || out.some(o => o.el.contains(el))) continue;
    const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const cx = Math.max(r.left, Math.min(r.right, x)) * .5 + (r.left + r.width / 2) * .5, cy = Math.max(r.top, Math.min(r.bottom, y)) * .5 + (r.top + r.height / 2) * .5;
    out.push({ el, dx: cx - x, dy: cy - y }); if (out.length > 31) break;
  }
  for (const { el, dx, dy } of out) {
    const d = Math.hypot(dx, dy) || 1, a = 7 * (window.physics?.('sway') ?? 1) * force * (1 - .65 * d / far), at = k => `${((dx - dy * side) / d * a * k).toFixed(2)}px ${(((dy + dx * side) / d - lift) * a * k).toFixed(2)}px`;
    el.animate({ translate: ['0px 0px', at(k1), at(k2), at(k3), '0px 0px'], offset: [0, .22, .5, .76, 1], easing: 'ease-in-out' }, { duration: long, delay: d / speed * 1000, composite: 'add' });
  }
}

/* ---------- the web ---------- */
let weave = () => {};
if (gl && field.WAVE) try {
  const PHI = (1 + Math.sqrt(5)) / 2, F = 4, norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, ico = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]]));
  const V = [], ids = new Map(), E = [], known = new Set(), id = p => { const q = norm(p), k = q.map(v => Math.round(v * 500) + 0).join(); if (!ids.has(k)) { ids.set(k, V.length); V.push(q); } return ids.get(k); };
  const join = (a, b) => { const k = a < b ? a + '-' + b : b + '-' + a; if (!known.has(k)) { known.add(k); E.push([a, b]); } }, d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) if (d2(ico[i], ico[j]) < 2.1 && d2(ico[j], ico[k]) < 2.1 && d2(ico[i], ico[k]) < 2.1) {
    const at = (u, v) => id(ico[i].map((n, x) => (n * (F - u - v) + ico[j][x] * u + ico[k][x] * v) / F));
    for (let u = 0; u < F; u++) for (let v = 0; v < F - u; v++) { const a = at(u, v), b = at(u + 1, v), c = at(u, v + 1); join(a, b); join(b, c); join(c, a); } }
  const near = V.map(() => []); E.forEach(([a, b], i) => { near[a].push([i, b]); near[b].push([i, a]); });
  const MAX = E.length * (FULL + 1), data = new Float32Array(MAX * 8); let used = 0;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `layout(location=0)in vec2 q;layout(location=1)in vec4 a;layout(location=2)in vec4 b;uniform mat4 VP;uniform vec2 off,res;uniform vec3 eye;uniform float cy,size,turn,now,px,quiet;out float d;out float glow;${field.WAVE}
vec4 put(vec3 v,float shell,out float front){float r=turn*(shell==1.?-1.:1.),c=cos(r),s=sin(r);v.xz=mat2(c,-s,s,c)*v.xz;vec3 w=v*size*(1.+shell*.2);w.y+=cy;front=dot(v,normalize(eye-vec3(0.,cy,0.)));vec4 P=VP*vec4(w,1.);P.xy+=off*P.w;vec3 k=wave(P.xy/P.w);P.xy+=k.xy*P.w;glow=k.z;return P;}
void main(){float age=now-b.w,grow=quiet>.5?1.:smoothstep(0.,1.1,age),f,g,h;vec3 e=mix(a.xyz,b.xyz,grow);vec4 A=put(a.xyz,a.w,f);g=glow;vec4 B=put(e,a.w,h);vec2 x=(B.xy/B.w-A.xy/A.w)*res;float l=length(x);x=l>.01?x/l:vec2(1.,0.);
float r=px*2.6;vec4 P=mix(A,B,q.x);P.xy+=vec2(-x.y,x.x)*q.y*r/res*2.*P.w;gl_Position=P;d=q.y*2.6;float born=age<0.?0.:smoothstep(0.,.9,age);
glow=born*((.09+.19*smoothstep(-.3,.9,mix(f,h,q.x)))*(1.-.22*a.w)+.8*exp(-age*1.1)*(1.-quiet*.6)+.9*mix(g,glow,q.x));}`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `in float d,glow;uniform vec3 hue;uniform float light;out vec4 o;void main(){float x=abs(d);o=vec4(mix(hue,vec3(1.,.96,.88),.45)*(exp(-x*x*2.2)+.16*exp(-x*x*.5))*glow*light,1.);}`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (const n of ['VP', 'off', 'res', 'eye', 'cy', 'size', 'turn', 'now', 'px', 'quiet', 'hue', 'light', 'R', 'rasp']) u[n] = gl.getUniformLocation(p, n);
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0,-1, 1,-1, 0,1, 1,1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 1) * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null);
  const thread = (i, from, shell, born) => { const [a, b] = E[i], s = from === b ? b : a; data.set([...V[s], shell, ...V[s === a ? b : a], born], used++ * 8); }, send = () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, used * 8)); };
  web.lit = web.lit.filter(i => i >= 0 && i < E.length); web.shell = Math.min(FULL, Math.max(0, web.shell | 0));
  for (let s = 0; s < web.shell; s++) E.forEach((_, i) => thread(i, -1, s, -99)); web.lit.forEach(i => thread(i, -1, web.shell, -99)); send();
  let view = null, size = 1, clock = 0;
  const turnOf = c => c.clock * .045;
  weave = (x, y) => {                                                     // new threads start from the knot nearest the touch and grow outward, joining what is there
    if (!view || (web.shell === FULL && web.lit.length >= E.length)) return;
    const t = turnOf(view) * (web.shell === 1 ? -1 : 1), c = Math.cos(t), s = Math.sin(t), m = view.vp, k = size * (1 + web.shell * .2), eye = [view.eye[0], view.eye[1] - view.y, view.eye[2]]; let best = 0, least = 1e9;
    V.forEach((v, i) => { const X = (c * v[0] + s * v[2]) * k, Y = v[1] * k + view.y, Z = (-s * v[0] + c * v[2]) * k; if (X * eye[0] + (Y - view.y) * eye[1] + Z * eye[2] < 0) return;
      const w = m[3]*X + m[7]*Y + m[11]*Z + m[15], d = Math.hypot(((m[0]*X + m[4]*Y + m[8]*Z + m[12]) / w + view.offX - x) * view.aspect, (m[1]*X + m[5]*Y + m[9]*Z + m[13]) / w + view.offY - y); if (d < least) { least = d; best = i; } });
    let want = Math.min(16, 6 + Math.floor(web.n / 4)); const lit = new Set(web.lit), seen = new Set([best]), line = [[best, 0]];
    while (line.length && want) { const [v, deep] = line.shift(); for (const [i, to] of near[v]) { if (want && !lit.has(i)) { lit.add(i); web.lit.push(i); thread(i, v, web.shell, clock + deep * .16 + .12); want--; } if (!seen.has(to)) { seen.add(to); line.push([to, deep + 1]); } } }
    if (web.lit.length >= E.length && web.shell < FULL) { web.shell++; web.lit = []; }
    send();
  };
  field.mid = () => { if (!view) return null; const m = view.vp, w = m[7] * view.y + m[15]; return [((m[4] * view.y + m[12]) / w + view.offX + 1) / 2 * innerWidth, (1 - (m[5] * view.y + m[13]) / w - view.offY) / 2 * (field.height?.() || innerHeight)]; };      // where the lotus sits on the screen
  field.web = (c, light, hue, dt, rise = 1) => {
    view = c; clock += dt; size = Math.hypot(c.eye[0], c.eye[1] - c.y, c.eye[2]) * .32 * .84 * Math.min(1, c.aspect * 1.35); if (!used) return;
    gl.useProgram(p); gl.bindVertexArray(vao); gl.uniformMatrix4fv(u.VP, false, c.vp); gl.uniform2f(u.off, c.offX, c.offY); gl.uniform2f(u.res, c.W, c.H); gl.uniform3fv(u.eye, c.eye); gl.uniform1f(u.cy, c.y); gl.uniform1f(u.size, size); gl.uniform1f(u.turn, turnOf(c)); gl.uniform1f(u.now, clock); gl.uniform1f(u.px, c.px); gl.uniform1f(u.quiet, +still());
    field.setWave(u); gl.uniform3fv(u.hue, hue.map(n => n * .8 + .2)); gl.uniform1f(u.light, Math.max(light, .3) * rise); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, used);
  };
  field.kick();
} catch (err) { console.warn('ripple:', err.message); field.web = null; }

/* ---------- the touch ---------- */
function touch(x, y, held = 0) {                                              // a longer press sends a stronger one
  const quiet = still(), force = Math.min(1.75, (.7 + .25 * Math.min(1, web.n / 30)) * (1 + .35 * Math.min(1, (+held || 0) / 500)) * (1 + .6 * (window.growth?.() || 0))), push = force * (window.physics?.('ripple') ?? 1), nx = x / innerWidth * 2 - 1, ny = 1 - y / (field?.height?.() || innerHeight) * 2;
  weave(nx, ny); web.n++; keep();
  if (!quiet) { field?.send?.(nx, ny, push); sway(x, y, force); }
  window.senses?.(x, y, force, web.n);
  if (field?.kick) { field.until = performance.now() + 2600; field.kick(); }
}
window.ripple = touch;                                                       // other scripts can start one: ripple(x, y) in page pixels from the top left of the window
let down = null; const typing = e => e.target.closest?.('input,textarea,select,dialog,[role=dialog],[contenteditable],.studio');
addEventListener('pointerdown', e => { if (!e.isPrimary || e.button || typing(e)) return; if (e.pointerType === 'mouse') return touch(e.clientX, e.clientY); down = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, { passive: true });
addEventListener('pointerup', e => { if (down && e.isPrimary && e.timeStamp - down.t < 600 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) touch(e.clientX, e.clientY, e.timeStamp - down.t); down = null; }, { passive: true });
addEventListener('pointercancel', () => down = null, { passive: true });
})();
