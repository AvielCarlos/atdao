/* The top three as a podium: three glass pillars, each opening into a lotus with a logo floating above it.
   WebGL2, no libraries, drawn to match field.js. window.topPodium.show([{img,letter,light}×3]) changes the logos.
   Without WebGL the plain HTML podium underneath stays in view. */
(() => {
const canvas = document.getElementById('podium'); if (!canvas) return;
const stage = canvas.parentElement, gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
if (!gl) return;
const TAU = Math.PI * 2, R = .78;
const HUE = [[1,.8,.36],[.72,.8,1],[1,.56,.34]], TOP = [2.35, 1.62, 1.08], PETALS = [12, 10, 8], SIDE = [0, -1, 1];
const lines = [], tris = [];                                       // a.xyz b.xyz pillar along0 along1 weight | pos normal pillar u
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const line = (p, k, w) => { for (let i = 0; i < p.length - 1; i++) lines.push(...p[i], ...p[i+1], k, i / (p.length - 1), (i + 1) / (p.length - 1), w); };
const tri = (a, b, c, k, u) => { const n = norm(cross(sub(b, a), sub(c, a))); [a, b, c].forEach((p, i) => tris.push(...p, ...n, k, u[i])); };
const ring = (r, y, k, w, n = 72) => line(Array.from({ length: n + 1 }, (_, i) => [r * Math.cos(i / n * TAU), y, r * Math.sin(i / n * TAU)]), k, w);
for (let k = 0; k < 3; k++) {
  const h = TOP[k], n = 48, at = (i, y, r = R) => [r * Math.cos(i / n * TAU), y, r * Math.sin(i / n * TAU)];
  for (let i = 0; i < n; i++) {
    tri(at(i, 0), at(i, h), at(i + 1, h), k, [0, 1, 1]); tri(at(i, 0), at(i + 1, h), at(i + 1, 0), k, [0, 1, 0]);
    tri([0, h, 0], at(i + 1, h), at(i, h), k, [.35, .9, .9]);
  }
  for (let i = 0; i < 16; i++) line([at(i * 3, 0), at(i * 3, h)], k, .45);
  ring(R, h, k, 1.5); ring(R * .9, h, k, .5); ring(R, 0, k, 1.1); ring(R * 1.16, 0, k, .6); ring(R, h - .12, k, .5);
  for (const [len, wide, lift, turn, w] of [[.62, .2, .34, 0, 1.1], [.4, .15, .44, .5, .7]]) for (let j = 0; j < PETALS[k]; j++) {
    const a = (j + turn) / PETALS[k] * TAU, c = Math.cos(a), s = Math.sin(a), m = wide * 12 / PETALS[k];
    const P = (u, v) => { const t = m * Math.sin(Math.PI * Math.pow(u, .78)) * v, r = .36 + len * u; return [r * c - t * s, h + .02 + lift * u * u + .3 * v * v * m * Math.sin(Math.PI * u), r * s + t * c]; };
    for (const v of [-1, 1]) line(Array.from({ length: 13 }, (_, i) => P(i / 12, v)), k, w);
    for (let i = 0; i < 8; i++) for (const v of [-1, 0]) { const q = i / 8, z = (i + 1) / 8; tri(P(q, v), P(q, v + 1), P(z, v + 1), k, [q, q, z]); tri(P(q, v), P(z, v + 1), P(z, v), k, [q, z, z]); }
  }
}
let K, lineP, meshP, digitP;
try {
K = Coins(gl); const { prog } = K;
lineP = prog(`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec4 g;uniform mat4 VP;uniform vec3 at[3],hue[3];uniform float lit[3];uniform vec2 res;uniform float px;out float d,w,t;out vec3 c;
void main(){int k=int(g.x);vec4 A=VP*vec4(a+at[k],1.),B=VP*vec4(b+at[k],1.);vec2 D=normalize((B.xy/B.w-A.xy/A.w)*res+1e-5);vec4 P=mix(A,B,q.x);w=g.w*px*.75;float r=w+px*6.;d=q.y*r;P.xy+=vec2(-D.y,D.x)*d/res*2.*P.w;gl_Position=P;t=mix(g.y,g.z,q.x);c=hue[k]*lit[k];}`,
`in float d,w,t;in vec3 c;uniform float time;out vec4 o;void main(){float x=abs(d),core=1.-smoothstep(max(w-.7,0.),w+.7,x),glow=exp(-x*x/(w*w*6.+9.))*.16,p=pow(max(0.,.5+.5*cos(6.2832*(t-time*.1))),8.);o=vec4((mix(c,vec3(1.),core*(.2+.4*p))*core*.7+c*glow)*(.62+p*.7),0.);}`);
meshP = prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 g;uniform mat4 VP;uniform vec3 at[3],hue[3],eye;uniform float lit[3];out vec3 N,E,c;out float u;void main(){int k=int(g.x);vec3 W=p+at[k];N=n;E=eye-W;u=g.y;c=hue[k]*lit[k];gl_Position=VP*vec4(W,1.);}`,
`in vec3 N,E,c;in float u;out vec4 o;void main(){vec3 v=normalize(E),n=normalize(N);float rim=pow(max(0.,1.-abs(dot(n,v))),2.2),s=pow(abs(dot(n,normalize(v+normalize(vec3(.4,.85,.3))))),40.);o=vec4(c*(.03+.17*rim+.15*u*u*u)+s*.06,.05);}`);
digitP = prog(`layout(location=0)in vec2 q;uniform mat4 VP,M;uniform vec3 s;out vec2 uv;void main(){uv=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=VP*M*vec4(q*s.xy,s.z,1.);}`,
`in vec2 uv;uniform sampler2D face;uniform vec4 tint;out vec4 o;void main(){o=vec4(tint.rgb*texture(face,uv).a*tint.a,0.);}`);
} catch (e) { console.warn('podium:', e.message); return; }

const { vao, texture, board, mul, model, dress, drop, quadV } = K;
const lineV = vao([[[0,-1,1,-1,0,1,1,1], 2, [[0, 2]]], [lines, 10, [[1, 3], [2, 3], [3, 4]], 1]]), meshV = vao([[tris, 8, [[0, 3], [1, 3], [2, 2]]]]);

let digits = null, coins = [null, null, null], coming = null, flip = 0, turn = 0;
document.fonts.load('200px Marcellus').catch(() => {}).then(() => { digits = [1, 2, 3].map(n => { const [c, p] = board(); p.fillStyle = '#fff'; p.font = '430px Marcellus, serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(n, 256, 285); return texture(c); }); kick(); });
window.topPodium = { async show(three) { const mine = ++turn, next = await Promise.all([0, 1, 2].map(k => three[k] ? dress(three[k]) : null));
  if (mine !== turn) return next.forEach(drop); stage.classList.add('live');
  if (paused || !coins.some(Boolean)) { coins.forEach(drop); coins = next; } else { if (coming) coming.forEach(drop); coming = next; flip = Math.max(flip, .001); } kick(); } };

const calm = matchMedia('(prefers-reduced-motion: reduce)'); let paused = calm.matches; try { const s = localStorage.getItem('motion'); if (s) paused = s === 'off'; } catch {}
let W = 0, H = 0, dpr = 1, gap = 2, clock = 3, last = 0, raf = 0, seen = true, mx = 0, px = 0;
const FOV = .5; let TALL = 5.15, D = 10;
function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.width = Math.round(canvas.clientWidth * dpr); H = canvas.height = Math.round(canvas.clientHeight * dpr); TALL = Math.max(5.15, 5.75 * H / W); D = TALL / 2 / Math.tan(FOV / 2); const wide = TALL * W / H; gap = Math.min(wide / 3, 2.15); stage.style.setProperty('--span', Math.min(100, gap * 3 / wide * 100) + '%'); kick(); }
function draw() {
  const asp = W / H, t = 1 / Math.tan(FOV / 2), n = 1, z = 40, yaw = px * .13, pit = .15, cy = TALL / 2 - .3, eye = [D * Math.sin(yaw) * Math.cos(pit), cy + D * Math.sin(pit), D * Math.cos(yaw) * Math.cos(pit)];
  const f = norm(sub([0, cy, 0], eye)), r = norm([-f[2], 0, f[0]]), u = cross(r, f), dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const VP = mul([t/asp,0,0,0, 0,t,0,0, 0,0,(z+n)/(n-z),-1, 0,0,2*z*n/(n-z),0], [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -dot(r,eye),-dot(u,eye),dot(f,eye),1]);
  const fit = Math.min(1, gap / 2.02), at = SIDE.flatMap(s => [s * gap, 0, s ? -.25 : .1]), lit = coins.map(c => c ? 1 : .3);
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  const spin = flip ? flip * flip * (3 - 2 * flip) * TAU : 0;
  for (let k = 0; k < 3; k++) if (coins[k]) {
    const M = model(SIDE[k] * gap, TOP[k] + 1.32 + .07 * Math.sin(clock * 1.1 + k * 2), at[k * 3 + 2], .42 * Math.sin(clock * .55 + k * 1.7) + spin, -.05 + .05 * Math.sin(clock * .7 + k)).map((v, i) => i < 12 ? v * fit : v);
    K.draw(coins[k], VP, M, eye, HUE[k]);
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  for (const P of [meshP, lineP]) { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.VP, false, VP); gl.uniform3fv(P.u.at, at); gl.uniform3fv(P.u.hue, HUE.flat()); gl.uniform1fv(P.u.lit, lit); }
  gl.useProgram(meshP.p); gl.uniform3fv(meshP.u.eye, eye); gl.bindVertexArray(meshV); gl.drawArrays(gl.TRIANGLES, 0, tris.length / 8);
  gl.useProgram(lineP.p); gl.uniform2f(lineP.u.res, W, H); gl.uniform1f(lineP.u.px, dpr); gl.uniform1f(lineP.u.time, clock); gl.bindVertexArray(lineV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lines.length / 10);
  if (digits) { gl.useProgram(digitP.p); gl.uniformMatrix4fv(digitP.u.VP, false, VP); gl.bindVertexArray(quadV);
    for (let k = 0; k < 3; k++) { gl.bindTexture(gl.TEXTURE_2D, digits[k]); gl.uniformMatrix4fv(digitP.u.M, false, model(SIDE[k] * gap, TOP[k] * .47, at[k * 3 + 2], 0, 0)); gl.uniform4f(digitP.u.tint, ...HUE[k].map(v => v * .4 + .6), .92 * lit[k]); const s = [.52, .42, .34][k]; gl.uniform3f(digitP.u.s, s, s, R + .01); gl.drawArrays(gl.TRIANGLES, 0, 6); } }
}
function frame(now) { raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  if (!paused) { clock += dt; px += (mx - px) * .05; }
  if (flip) { const was = flip; flip += dt * 1.25; if (was < .5 && flip >= .5 && coming) { coins.forEach(drop); coins = coming; coming = null; } if (flip >= 1) { flip = 0; if (coming) flip = .001; } }
  draw(); if (!paused || flip) kick(); }
function kick() { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); }
new ResizeObserver(size).observe(canvas); new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; kick(); }).observe(stage);
document.addEventListener('visibilitychange', kick); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mx = e.clientX / innerWidth * 2 - 1; }, { passive: true });
document.querySelectorAll('[data-motion]').forEach(b => b.addEventListener('click', () => setTimeout(() => { paused = b.getAttribute('aria-pressed') === 'true'; kick(); })));
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.classList.remove('live'); });
})();
