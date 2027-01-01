/* One body of light that changes form as the path climbs: a helix around the whole spine, then a cell, the cell dividing,
   a helix, a mind, a world it spreads across, a tree regrowing, a galaxy, and at last everywhere at once.
   Drawn inside field.js's own view. Each trait is a gene named in data-genes (src/genes.json), so a round of evolution can switch it:
   mind = the body, time = scrolling moves time forward and back, touch = it parts under a finger and mends. */
(() => {
const field = window.field, genes = (document.body.dataset.genes || '').split(' '), gl = field?.gl; if (!gl || !genes.includes('mind')) return;
const TAU = Math.PI * 2, N = innerWidth < 900 ? 6400 : 14000, calm = matchMedia('(prefers-reduced-motion: reduce)');
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, span = (a, b) => a + (b - a) * rnd();
const ball = () => { const y = span(-1, 1), a = rnd() * TAU, r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), far = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
/* n points strewn along lines, each with its place on the line, so light can run along it */
const along = (lines, n, soft = .02) => { const sum = []; let all = 0; for (const l of lines) sum.push(all += l.w || far(l.a, l.b));
  return Array.from({ length: n }, () => { const q = rnd() * all, l = lines[sum.findIndex(s => s >= q)], t = rnd(), p = l.at ? l.at(t) : mix(l.a, l.b, t); return [...p.map(v => v + span(-soft, soft)), (l.p0 || 0) + t * (l.p1 ?? 1)]; }); };
const helix = (r, h, turns, n) => Array.from({ length: n }, (_, i) => { const t = rnd(), y = (t - .5) * h, a = t * turns * TAU;
  if (i % 4 === 0) { const s = Math.round(t * turns * 11) / (turns * 11), b = s * turns * TAU, k = span(-1, 1); return [k * r * Math.cos(b), (s - .5) * h, k * r * Math.sin(b), s * 3]; }
  const s = i % 2 ? 0 : Math.PI, j = .05 * r; return [r * Math.cos(a + s) + span(-j, j), y + span(-j, j), r * Math.sin(a + s) + span(-j, j), t * 3]; });

/* points laid evenly over a ball, like seeds in a sunflower. Each daughter cell is filled from the part of the mother it came from */
const even = (i, n, r) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, k = Math.sqrt(1 - y * y); return [r * k * Math.cos(a), r * y, r * k * Math.sin(a)]; };
const cells = (mid, r) => { const n = Math.ceil(N / mid.length), out = new Array(N), bins = mid.map(() => []), rest = [];
  for (let i = 0; i < N; i++) { const q = even(i, N, 2.5); let b = 0; mid.forEach((c, k) => { if (far(c, q) < far(mid[b], q)) b = k; }); bins[b].length < n ? bins[b].push(i) : rest.push(i); }
  bins.forEach((b, k) => { while (b.length < n && rest.length) b.push(rest.pop()); b.forEach((i, x) => { const core = x % 11 === 0, q = even(x, b.length, core ? r * .2 : r); out[i] = [...q.map((v, a) => v + mid[k][a]), core ? rnd() : q[1] / r * .5 + k * .3]; }); });
  return out; };
const mind = () => { const nodes = Array.from({ length: 74 }, () => { const b = ball(), k = Math.cbrt(span(.25, 1)); return [b[0] * k * 3.3, b[1] * k * 2.5 + .2, b[2] * k * 3.3]; }), lines = [];
  nodes.forEach((a, i) => nodes.map((b, j) => [far(a, b), j]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([, j]) => { const b = nodes[j], m = mix(a, b, .5).map(v => v + span(-.3, .3)); if (j > i || rnd() < .4) lines.push({ a, b, p0: rnd(), at: t => mix(mix(a, m, t), mix(m, b, t), t) }); }));
  const k = Math.round(N * .22); return [...along(lines, N - k, .012), ...Array.from({ length: k }, () => { const n = nodes[Math.floor(rnd() * nodes.length)], q = ball(), r = .16 * rnd(); return [n[0] + q[0] * r, n[1] + q[1] * r, n[2] + q[2] * r, rnd()]; })]; };
const world = () => { const R = 2.55, towns = Array.from({ length: 46 }, ball), lines = [];
  for (let i = 0; i < 120; i++) { const a = towns[Math.floor(rnd() * 46)], b = towns[Math.floor(rnd() * 46)], d = far(a, b); if (d < .15 || d > 1.5) continue;
    lines.push({ w: d, p0: rnd(), at: t => { const m = mix(a, b, t), l = Math.hypot(...m), h = R * (1 + d * .17 * Math.sin(Math.PI * t)); return m.map(v => v / l * h); } }); }
  const k = Math.round(N * .42); return [...along(lines, N - k, .012), ...Array.from({ length: k }, (_, i) => { const y = 1 - 2 * (i + .5) / k, a = i * 2.39996, r = Math.sqrt(1 - y * y); return [R * r * Math.cos(a), R * y, R * r * Math.sin(a), rnd()]; })]; };
const tree = () => { const lines = [], grow = (a, dir, len, depth, p, down) => { const b = a.map((v, i) => v + dir[i] * len); lines.push({ a, b, w: len * (depth > 3 ? 1.5 : 1), p0: p, p1: .22 });
    if (depth) for (let k = 0, n = depth > 4 ? 3 : 2; k < n; k++) { const q = ball(), d = dir.map((v, i) => v + q[i] * .72 + (i === 1 ? (down ? -.08 : .1) : 0)), l = Math.hypot(...d); grow(b, d.map(v => v / l), len * span(.7, .86), depth - 1, p + .22, down); } };
  for (let k = 0; k < 3; k++) { grow([0, -2, 0], [.16 * Math.cos(k * 2.1), 1, .16 * Math.sin(k * 2.1)], .98, 5, 0, false); const r = [.75 * Math.cos(k * 2.1 + 1), -.66, .75 * Math.sin(k * 2.1 + 1)]; grow([0, -2, 0], r, .75, 3, 0, true); }
  return along(lines, N, .022); };
const galaxy = () => Array.from({ length: N }, (_, i) => { if (i % 7 === 0) { const b = ball(), r = 1.1 * rnd() ** 1.5; return [b[0] * r, b[1] * r * .5, b[2] * r, rnd()]; }
  const t = rnd() ** .75, r = .8 + 4.9 * t, a = Math.log(r) * 2.3 + (i % 3) * TAU / 3 + span(-1, 1) * rnd() * .62; return [r * Math.cos(a), span(-1, 1) * .22 * (1.2 - t) + .1, r * Math.sin(a), t * 2]; });
const FORMS = [helix(3.4, 27, 3, N), cells([[0, .2, 0]], 2.5), cells([[-1.45, .2, 0], [1.45, .2, 0]], 1.8), cells([-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x * 1.24, .2 + y * 1.24, z * 1.24]))), 1.24),
  helix(2.2, 15, 2.2, N), mind(), world(), tree(), galaxy(), Array.from({ length: N }, () => [span(-10, 10), span(-7, 7), span(-10, 10), rnd()])];
const WILD = [1, .12, .12, .8, 1, .7, 1, 1, 1], LIGHT = [.85, 1, 1.05, 1.15, 1.05, 1.05, 1.05, .95, 1.3, .4];

const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
let p, u = {}, v, buf;
try { p = gl.createProgram();
gl.attachShader(p, sh(gl.VERTEX_SHADER, `layout(location=0)in vec4 A;layout(location=1)in vec4 B;layout(location=2)in vec2 s;uniform mat4 VP;uniform vec2 off;uniform vec4 hit;uniform vec3 near;uniform float t,time,beat,px,cy,wild,asp;out float a;out float m;${field.WAVE}${field.LENS}
void main(){float k=smoothstep(s.x*.5,s.x*.5+.5,t),mid=sin(3.14159*k)*wild;vec3 q=mix(A.xyz,B.xyz,k);float ph=mix(A.w,B.w,step(.5,k));
q+=.016*vec3(sin(time*.9+s.x*40.),cos(time*.8+s.y*50.),sin(time*.7+s.y*30.))+mid*vec3(sin(s.y*31.+q.y),.5+1.3*s.y,cos(s.x*27.+q.y))*.75;
float r=time*.07+mid*(.5+s.y)*1.1,c=cos(r),d=sin(r);q.xz=mat2(c,-d,d,c)*q.xz;q.y+=cy;vec4 P=VP*vec4(q,1.);float w=P.w;P.xy+=off*w;
vec3 wv=wave(P.xy/max(w,.1));P.xy+=wv.xy*w*1.4;vec3 lz=lens(P.xy/max(w,.1),s.x);P.xy+=lz.xy*w;vec2 e=(P.xy/w-hit.xy)*vec2(asp,1.);float l=length(e),f=exp(-l*l*5.)*hit.z;P.xy+=(normalize(e+1e-4)*(.3+.5*s.x)+vec2(sin(s.y*40.),.6+s.y)*.22)*f*vec2(1./asp,1.)*w;
vec2 g=(P.xy/w-near.xy)*vec2(asp,1.);float warm=exp(-dot(g,g)*9.)*near.z;
gl_Position=P;float run=pow(max(0.,.5+.5*cos(6.2832*(ph-beat*.13))),12.);gl_PointSize=clamp(px*(.85+s.y*s.y*1.5)*(10./w)*(1.+.7*run+.5*warm),1.1*px,5.*px);
a=smoothstep(.8,3.2,w)*(.34+.3*s.y+1.1*run+.45*f+.6*warm+.35*mid+.9*wv.z+.8*lz.z);a*=mix(1.,.1,smoothstep(.36,.66,abs(P.x/w-off.x))*hit.w);m=.3*s.x+.45*run+.3*f;}`));
gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `in float a,m;uniform vec3 hue;uniform float light;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.)discard;o=vec4(mix(hue,vec3(1.,.97,.9),m)*exp(-d*3.)*a*light,1.);}`));
gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
for (const n of ['VP','off','hit','near','t','time','beat','px','cy','wild','asp','hue','light','R','rasp','pnt','pull']) u[n] = gl.getUniformLocation(p, n);
v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: N * 2 }, rnd)), gl.STATIC_DRAW); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(FORMS.flat(2)), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.bindVertexArray(null);
} catch (e) { console.warn('mind:', e.message); return; }

const hit = [0, 0, 0], near = [0, 0, 0], want = [0, 0, 0]; let over = 0;
const spot = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / field.height() * 2];
if (genes.includes('touch')) {
  addEventListener('pointerdown', e => { if (field.still()) return; [want[0], want[1]] = spot(e); want[2] = 1; if (hit[2] < .05) [hit[0], hit[1]] = want; }, { passive: true });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { [near[0], near[1]] = spot(e); over = 1; } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => over = 0);
}
/* At rest the body is faint, so one thing at a time holds the eye. It wakes where someone touches or moves, and as the page travels between levels */
let awake = 0, stir = 0; for (const n of ['pointerdown', 'pointermove']) addEventListener(n, e => { if (n === 'pointerdown' || e.pointerType === 'mouse' && !e.target.closest?.('.copy,.pane,header,footer')) stir = n === 'pointerdown' ? 1 : Math.max(stir, .55); }, { passive: true });
let was = scrollY, pace = 1;
if (genes.includes('time')) field.pace = dt => { const speed = (scrollY - was) / Math.max(dt, .008) / innerHeight; was = scrollY; pace += (1 + Math.max(-9, Math.min(9, speed * 4)) - pace) * (1 - Math.exp(-dt * 4)); return pace; };
field.layer = (c, form, light, hue, y, dt) => {
  const last = FORMS.length - 1; if (calm.matches) form = Math.round(form); form = Math.max(0, Math.min(last, form));
  const i = Math.min(last - 1, Math.floor(form)), t = form - i, still = field.still(); want[2] *= still ? 0 : Math.exp(-dt * 1.5); { const k = 1 - Math.exp(-dt * 7); for (let j = 0; j < 3; j++) hit[j] += (want[j] - hit[j]) * k; if (still) hit[2] = 0; } near[2] += ((over && !still ? 1 : 0) - near[2]) * (1 - Math.exp(-dt * 5));
  gl.useProgram(p); field.setWave(u); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, i * N * 16); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, (i + 1) * N * 16);
  gl.uniformMatrix4fv(u.VP, false, c.vp); gl.uniform2f(u.off, c.offX, c.offY); gl.uniform4f(u.hit, hit[0], hit[1], hit[2], c.aspect < .95 ? 0 : Math.min(1, Math.max(Math.abs(c.offX) * 3 - .3, c.turn * 1.6, 0))); gl.uniform3fv(u.near, near); gl.uniform1f(u.t, t); gl.uniform1f(u.time, c.clock); gl.uniform1f(u.beat, c.beat); gl.uniform1f(u.px, c.px); gl.uniform1f(u.cy, y); gl.uniform1f(u.wild, still ? 0 : WILD[i]); gl.uniform1f(u.asp, c.aspect);
  gl.uniform3fv(u.hue, hue.map(n => n * .5 + .5)); stir *= Math.exp(-dt * .9); awake += (Math.max(stir, c.turn * .8) - awake) * (1 - Math.exp(-dt * 2.2));
  gl.uniform1f(u.light, light * (.2 + .8 * (still ? 0 : awake)) * (LIGHT[i] + (LIGHT[i + 1] - LIGHT[i]) * t)); gl.drawArrays(gl.POINTS, 0, N);
};
field.kick();
})();
