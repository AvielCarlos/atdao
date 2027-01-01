/* The living field behind every page: seven lotuses on one spine, drawn in WebGL2 with no libraries.
   Petal counts follow the traditional lotuses (4, 6, 10, 12, 16, 2, 1000). Scrolling climbs the spine.
   Each <section data-cam="…"> names the view the camera should hold while it is on screen. */
(() => {
// The physics genes (src/physics.json): 1 is the strength a trait was built with. ?physics=ripple:1.25 tries a candidate on this screen only.
const TUNE = {}; for (const s of [document.body.dataset.physics || '', new URLSearchParams(location.search).get('physics') || '']) for (const t of s.split(',')) { const [k, v] = t.split(':'); if (v && isFinite(v)) TUNE[k] = Math.max(0, Math.min(2, +v)); }
const tuned = window.physics = k => TUNE[k] ?? 1;
window.field = null;                             // otherwise a browser without WebGL hands other scripts the canvas itself, by its id
const canvas = document.getElementById('field');
if (!canvas) return;
const root = document.documentElement;
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { root.classList.add('no-gl'); return; }

const TAU = Math.PI * 2, STEP = 3.3, SEGS = 10;
const HUE = [[1,.25,.27],[1,.5,.2],[1,.8,.25],[.2,.88,.58],[.22,.68,1],[.44,.45,1],[.8,.52,1]];
const PETALS = [4, 6, 10, 12, 16, 2, 1000];

/* ---------- geometry ---------- */
const L = [], T = [], N_GROUPS = 25;           // line instances, triangle vertices
const G = { lotus: i => i, inner: i => 7 + i, solid: i => 14 + i, spine: 21, floor: 22, halo: 23, dome: 24 };
const line = (pts, g, w = 1) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) L.push(...pts[i], ...pts[i + 1], i / n, (i + 1) / n, g, w);
};
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const tri = (a, b, c, g, ua, ub, uc) => {
  const n = norm(cross(sub(b, a), sub(c, a)));
  T.push(...a, ...n, g, ua, ...b, ...n, g, ub, ...c, ...n, g, uc);
};
const circle = (r, y, g, w, n = 96, cx = 0, cz = 0) =>
  line(Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(i / n * TAU), y, cz + r * Math.sin(i / n * TAU)]), g, w);

/* a petal is a few numbers: where it starts, how long and wide it is, how it rises and cups. The graphics chip grows it from those (petalP) */
const LEAF = []; let leaves = [];
const petal = ({ a, r0, len, w, lift, cup, y = 0, g }) => LEAF.push(a, r0, len, w, lift, cup, y, g);

function solid(points, g, scale, w = 1.2) {
  const p = points.map(q => norm(q).map(v => v * scale));
  let min = 9;
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot(...sub(p[i], p[j])));
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++)
    if (Math.hypot(...sub(p[i], p[j])) < min * 1.05) line([p[i], p[j]], g, w);
  const seen = new Set();
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    const n = norm(cross(sub(p[j], p[i]), sub(p[k], p[i]))), d = p.map(q => dot(n, sub(q, p[i])));
    if (!(d.every(x => x < 1e-4) || d.every(x => x > -1e-4))) continue;
    const face = p.map((_, q) => q).filter(q => Math.abs(d[q]) < 1e-4), key = face.join();
    if (seen.has(key)) continue; seen.add(key);
    const c = face.reduce((s, q) => s.map((v, x) => v + p[q][x] / face.length), [0, 0, 0]);
    const e1 = norm(sub(p[face[0]], c)), e2 = cross(n, e1);
    face.sort((x, y) => Math.atan2(dot(sub(p[x], c), e2), dot(sub(p[x], c), e1)) - Math.atan2(dot(sub(p[y], c), e2), dot(sub(p[y], c), e1)));
    face.forEach((q, x) => tri(c, p[q], p[face[(x + 1) % face.length]], g, 0, .8, .8));
  }
  return p;
}

const PHI = (1 + Math.sqrt(5)) / 2, S = [-1, 1];
const tetra = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
const cube = S.flatMap(x => S.flatMap(y => S.map(z => [x, y, z])));
const icosa = S.flatMap(a => S.flatMap(b => [[0, a, b*PHI], [a, b*PHI, 0], [b*PHI, 0, a]]));
const dodeca = cube.concat(S.flatMap(a => S.flatMap(b => [[0, a/PHI, b*PHI], [a/PHI, b*PHI, 0], [b*PHI, 0, a/PHI]])));
const cubocta = S.flatMap(a => S.flatMap(b => [[a, b, 0], [a, 0, b], [0, a, b]]));

for (let i = 0; i < 6; i++) {
  const from = LEAF.length / 8, n = PETALS[i], two = n === 2;
  const w = two ? .92 : Math.min(.74, 1.42 * Math.PI / n * 1.12), off = two ? 0 : Math.PI / 4;
  /* three rings, each the last one divided by the square root of three, and each opened a little less */
  for (let q = 0; q < 3; q++) for (let k = 0; k < n; k++) { const m = 3 ** (-q / 2);
    petal({ a: off + (k + (q % 2) / 2) / n * TAU, r0: [.3, .2, .1][q], len: (two ? 2.1 : 1.78) * (q ? m * 1.16 : 1), w: Math.max(w * m * 1.08, .15), lift: [.42, .82, .98][q], cup: [.55, .7, .9][q], y: .03 * q, g: q % 2 ? G.inner(i) : G.lotus(i) }); }
  circle(2.3, .1, G.inner(i), .45); leaves.push([from, LEAF.length / 8 - from]);
}
/* crown: twenty rings of fifty petals */
const crown = LEAF.length / 8;
for (let t = 0; t < 20; t++) {
  const f = t / 19, n = 50, out = 1.66 * (1 - f) ** .8 + .3;
  for (let k = 0; k < n; k++) petal({ a: (k + (t % 2) / 2 + t * .11) / n * TAU, r0: .02 + .05 * (1 - f), len: out + .17, w: .05 + .1 * (1 - f * .6), lift: .12 + 2.3 * f * f + .55 * f, cup: .5, y: -.06 + .1 * f, g: t % 2 ? G.inner(6) : G.lotus(6) });
}
leaves.push([crown, LEAF.length / 8 - crown]); circle(2.45, -.1, G.lotus(6), .8);

solid(cube, G.solid(0), .5); solid(icosa, G.solid(1), .52); solid(tetra, G.solid(2), .62);
solid(tetra, G.solid(3), .64); solid(tetra.map(p => p.map(v => -v)), G.solid(3), .64); solid(dodeca, G.solid(4), .54);
{ const p = solid(cubocta, G.solid(5), .66, 1); p.push([0, 0, 0]);          // Metatron: 13 points, every one joined to every other
  for (let i = 0; i < 13; i++) for (let j = 0; j < i; j++) line([p[i], p[j]], G.solid(5), .4); }
for (let k = 0; k < 22; k++) line(Array.from({ length: 41 }, (_, i) => {     // torus
  const v = i / 40 * TAU, u = k / 22 * TAU + v, r = .5 + .27 * Math.cos(v); return [r * Math.cos(u), .27 * Math.sin(v), r * Math.sin(u)]; }), G.solid(6), .6);

{ const lo = -4, hi = STEP * 6 + 3.4, n = 420;                              // central channel and the two that weave around it
  line(Array.from({ length: 61 }, (_, i) => [0, lo + (hi - lo) * i / 60, 0]), G.spine, 1);
  for (const s of S) line(Array.from({ length: n + 1 }, (_, i) => {
    const y = lo + (hi - lo) * i / n, a = y / STEP * Math.PI, r = .62 * Math.sin(a) * s; return [r, y, r * .0 + .34 * Math.sin(a * 2) * s]; }), G.spine, 1.1); }
{ const r = 1.35;                                                          // Flower of Life beneath the root
  for (let q = -3; q <= 3; q++) for (let s = -3; s <= 3; s++) if (Math.abs(q + s) <= 3)
    circle(r, 0, G.floor, .75, 60, r * (q + s / 2), r * s * Math.sqrt(3) / 2);
  circle(r * 4, 0, G.floor, 1, 128); circle(r * 4.12, 0, G.floor, .6, 128); }
{ const len = Math.hypot(1, PHI), up = ([x, y, z]) => [x, (y + z * PHI) / len, (z - y * PHI) / len];   // geodesic domes standing on it
  const v = icosa.map(p => up(p)), at = p => norm(p), faces = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++)
    if ([[i, j], [j, k], [i, k]].every(([a, b]) => Math.hypot(...sub(v[a], v[b])) < 2.1)) {
      const [a, b, c] = [v[i], v[j], v[k]], m = (p, q) => at(p.map((n, x) => n + q[x])), ab = m(a, b), bc = m(b, c), ca = m(c, a);
      faces.push([at(a), ab, ca], [at(b), bc, ab], [at(c), ca, bc], [ab, bc, ca]); }
  const dome = (r, cx, cz, w) => { const seen = new Set(), put = p => [cx + p[0] * r, p[1] * r, cz + p[2] * r];
    for (const f of faces) if (f.every(p => p[1] > -1e-3)) {
      tri(...f.map(put), G.dome, .55, .55, .55);
      f.forEach((p, i) => { const q = f[(i + 1) % 3], key = [p, q].map(n => n.map(x => Math.round(x * 99) + 0).join()).sort().join('|');
        if (!seen.has(key)) { seen.add(key); line([put(p), put(q)], G.dome, w); } }); } };
  dome(1.35, 0, 0, 1.1);
  for (let k = 0; k < 6; k++) dome(.68, 2.7 * Math.cos(k / 6 * TAU), 2.7 * Math.sin(k / 6 * TAU), .8); }
for (let k = 0; k < 3; k++) circle(5.4 + k * .16, 0, G.halo, .5, 160);

/* ---------- gl ---------- */
const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = (v, f) => { const p = gl.createProgram(), h = '#version 300 es\nprecision highp float;\n';
  gl.attachShader(p, sh(gl.VERTEX_SHADER, h + v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, h + f)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u }; };
/* up to three ripples at once (x, y, age, strength): how far the front pushes a point on screen, and how bright it makes it. ripple.js sends them */
const WAVE = `uniform vec4 R[3],RE;uniform float rasp,rup;vec3 wave(vec2 s){vec3 o=vec3(0.);for(int i=0;i<3;i++){vec2 e=(s-R[i].xy)*vec2(rasp,1.);float l=length(e),f=l-R[i].z*RE.x,g=exp(-f*f*RE.z)*R[i].w,c=cos(f*RE.y)*g;o.xy+=(e+vec2(-e.y,e.x)*RE.w)/max(l,.01)*c;o.y+=rup*g;o.z+=g*.5;}o.xy*=vec2(.085/rasp,.085);return o;}`;
const LENS = `uniform vec3 pnt;uniform vec3 pull;vec3 lens(vec2 s,float j){vec2 e=(s-pnt.xy)*vec2(rasp,1.);float d=dot(e,e),f=exp(-d*5.5)*pnt.z,v=length(pull.xy);vec2 m=v>1e-4?pull.xy/v:vec2(0.),o=e*inversesqrt(d+.012)*f*(.25+.16*j);o+=m*(dot(e,m)*2.+(j-.35)*.8)*f*min(v,1.);return vec3(o/vec2(rasp,1.),f*(.35+.65*min(v,1.)));}`;
const HEAD = WAVE + `uniform mat4 VP; uniform mat4 M[${N_GROUPS}]; uniform vec4 C[${N_GROUPS}]; uniform vec2 off;`;

let bgP, lineP, meshP, dustP, petalP;
try {
bgP = prog(`void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`,
`uniform vec2 res,at;uniform vec3 hue;uniform float dim,beat,fog;out vec4 o;${WAVE}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float mist(vec2 p){float s=0.,a=.55;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(.866,-.5,.5,.866)*p*1.732+3.1;a*=.5;}return s;}
void main(){vec2 p=(gl_FragCoord.xy/res*2.-1.);vec2 q=(p-at)*vec2(res.x/res.y,1.);float d=length(q);
vec3 deep=hue*.045+vec3(.012,.011,.02);vec3 c=deep*.7+hue*(.15*exp(-d*d*1.5)+.035*exp(-d*.9))*dim;
/* light leaves the center: mist it passes through, and six soft beams that turn slowly */
vec2 m=q*1.1+vec2(beat*.012,-beat*.008);float w=mist(m),v=mist(m*1.35+w*1.7);vec3 kin=mix(hue.brg,hue.gbr,.35)*.8+hue*.35;
c+=(hue*pow(v,2.)*.34+kin*pow(w,3.)*.2)*exp(-d*.95)*dim*fog;float a=atan(q.y,q.x)+beat*.01;c+=hue*pow(max(0.,.5+.5*cos(a*6.+v*1.6)),3.)*exp(-d*1.7)*smoothstep(.0,.5,d)*.055*dim;
c*=1.-.5*smoothstep(.55,1.75,length(p));float k=wave(p).z;c+=(hue*.4+.06)*k*k*1.6;o=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,1.);}`);

lineP = prog(`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec2 t;layout(location=4)in vec2 g;
${HEAD}uniform vec2 res;uniform float px;out float d;out float w;out float gw;out float vt;out vec4 col;flat out float gi;
void main(){int i=int(g.x);vec4 A=VP*M[i]*vec4(a,1.),B=VP*M[i]*vec4(b,1.);float n=.15;
if(A.w<n&&B.w<n){gl_Position=vec4(2.,2.,2.,1.);return;}
if(A.w<n)A=mix(A,B,(n-A.w)/(B.w-A.w));if(B.w<n)B=mix(B,A,(n-B.w)/(A.w-B.w));
A.xy+=off*A.w;B.xy+=off*B.w;vec3 wa=wave(A.xy/A.w),wb=wave(B.xy/B.w);A.xy+=wa.xy*A.w;B.xy+=wb.xy*B.w;
vec2 sa=A.xy/A.w*res,sb=B.xy/B.w*res,dir=sb-sa;float l=length(dir);dir=l>1e-4?dir/l:vec2(1.,0.);
vec4 P=mix(A,B,q.x);float k=clamp(9./P.w,.35,2.2);w=g.y*px*k*.62;gw=px*(3.+5.*k)*(.55+.45*g.y);float r=w+gw*1.6;d=q.y*r;
P.xy+=vec2(-dir.y,dir.x)*q.y*r/res*2.*P.w*.5;gl_Position=P;vt=mix(t.x,t.y,q.x);gi=g.x;
col=C[i];col.a*=(1.+1.3*mix(wa.z,wb.z,q.x))*smoothstep(.2,1.6,P.w)*mix(1.,.2,smoothstep(16.,60.,P.w));}`,
`in float d,w,gw,vt;in vec4 col;flat in float gi;uniform float time,film;out vec4 o;
void main(){float x=abs(d),fine=mix(w,w*.72,film),core=1.-smoothstep(max(fine-.7,0.),fine+.7,x),glow=exp(-x*x/(gw*gw))*mix(.16,.07,film);
float k=gi>20.5&&gi<21.5?7.:1.;float pulse=pow(max(0.,.5+.5*cos(6.2832*(vt*k-time*(k>2.?.32:.09)))),k>2.?18.:8.);
float e=.5+pulse*(k>2.?2.6:.75);o=vec4((mix(col.rgb,vec3(1.),core*(.1+.42*pulse))*core*mix(.72,1.05+.9*pulse,film)+col.rgb*glow)*e*col.a,1.);}`);

meshP = prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 g;${HEAD}uniform vec3 eye;out vec3 vn;out vec3 ve;out float u;out vec4 col;flat out float sp;flat out float g0;
void main(){int i=int(g.x);g0=g.x;sp=i>13?.22:.03;vec4 W=M[i]*vec4(p,1.);vn=mat3(M[i])*n;ve=eye-W.xyz;u=g.y;vec4 P=VP*W;P.xy+=off*P.w;vec3 k=wave(P.xy/max(P.w,.1));P.xy+=k.xy*P.w;gl_Position=P;col=C[i];col.a*=1.+k.z;
col.a*=smoothstep(.3,2.,P.w)*mix(1.,.2,smoothstep(16.,60.,P.w));}`,
`in vec3 vn,ve;in float u;in vec4 col;flat in float sp;flat in float g0;uniform float skinned;out vec4 o;void main(){vec3 v=normalize(ve),n=normalize(vn);float f=abs(dot(n,v)),rim=pow(max(0.,1.-f),2.4);
vec3 l=normalize(vec3(.4,.85,.3));float s=pow(abs(dot(n,normalize(l+v))),40.);
/* glass with a skin thin enough to split light, lit from the heart of the flower */
vec3 skin=.5+.5*cos(6.2832*(f*1.2+u*.4+vec3(0.,.33,.67))),tint=mix(col.rgb,col.rgb*.45+skin*.7,min(1.,(.24+.6*rim)*skinned));float heart=exp(-u*4.)*step(.001,u)*(1.-step(13.5,g0));
o=vec4((tint*(.03+.25*rim+.085*u*u*u+.15*heart)+vec3(1.,.96,.9)*s*sp*1.5)*col.a,1.);}`);

/* living glass. Light is born in the heart of the flower, runs up through each petal, pools where it is thick and leaves by the edge */
petalP = prog(`layout(location=0)in vec2 q;layout(location=1)in vec4 a;layout(location=2)in vec4 b;${HEAD}uniform vec3 eye;uniform float beat;out vec3 N,E;out vec2 uv;out vec3 hue;flat out float id;
vec3 leaf(float u,float v){float h=a.w*pow(max(sin(3.14159*pow(u,.78)),0.),.9),r=a.y+a.z*u*(1.-.14*u*u*b.x),t=h*v;return vec3(r,b.z+b.x*u*u*a.z*.72+b.y*v*v*h*(1.-.35*u)+.018*sin(beat*.9+a.x*3.)*u*u,t);}
void main(){int i=int(b.w);float u=q.y,v=q.x;vec3 p=leaf(u,v),d=leaf(min(u+.02,1.),v)-leaf(max(u-.02,0.),v),c=leaf(clamp(u,.06,.94),v+.05)-leaf(clamp(u,.06,.94),v-.05);float x=cos(a.x),z=sin(a.x);mat3 T=mat3(x,0.,z,0.,1.,0.,-z,0.,x);
vec4 W=M[i]*vec4(T*p,1.);N=mat3(M[i])*(T*cross(c,d));E=eye-W.xyz;uv=vec2(v,u);hue=C[i].rgb;id=fract(a.x*7.13);vec4 P=VP*W;P.xy+=off*P.w;vec3 k=wave(P.xy/max(P.w,.1));P.xy+=k.xy*P.w;gl_Position=P;}`,
`in vec3 N,E;in vec2 uv;in vec3 hue;flat in float id;uniform float op,lum,skinned,beat,small;out vec4 o;void main(){vec3 v=normalize(E),n=normalize(N);float f=dot(n,v);if(f<0.){n=-n;f=-f;}float t=uv.y,s=abs(uv.x),rim=pow(max(0.,1.-f),3.);
vec3 deep=hue*hue*.16+hue*.03,mid=hue*.42,pale=mix(hue,vec3(1.,.97,.93),.5);
vec3 L=normalize(vec3(-.35,.85,.4));float lamb=.5+.5*dot(n,L),through=pow(max(0.,.5-.5*dot(n,L)),1.5);
float born=exp(-t*3.2),thin=smoothstep(.35,1.,max(s,t*t));
vec3 c=mix(deep,mid,.05+.72*lamb*lamb)*(.5+.5*t)+hue*through*.2+mix(hue,pale,.55)*born*.55+mix(hue,pale,.4)*thin*thin*.16;
/* veins, as fine as the distance allows */
float ws=fwidth(s)+1e-5,wt=fwidth(t)+1e-5,k=t*10.-s*2.4,wk=fwidth(k)+1e-5,vein=(1.-smoothstep(0.,wk*1.4,abs(fract(k)-.5)-.012))*smoothstep(.45,.08,wk)*(1.-s)*(1.-small);float rib=(1.-smoothstep(0.,ws*1.6,s-.006))*(1.-t)*(1.-small);
c+=pale*(vein*.13+rib*.4);
/* a skin thin enough to split light */
vec3 skin=.5+.5*cos(6.2832*(f*1.15+t*.45+id*.3+beat*.012+vec3(0.,.33,.67)));c+=mix(pale,skin,.72)*(.05+.62*rim)*min(1.,skinned*.75);
vec3 R=reflect(-v,n);float h=pow(max(dot(R,L),0.),60.),h2=pow(max(dot(R,normalize(vec3(.7,.3,.6))),0.),24.);c+=vec3(1.,.97,.92)*h*.9+skin*h2*.14;
float edge=smoothstep(1.-ws*1.8-.02,1.,s)*(1.-small*.6)+smoothstep(1.-wt*2.-.01,1.,t);c+=pale*clamp(edge,0.,1.)*.62;
float run=pow(max(0.,.5+.5*cos(6.2832*(t*.6-beat*.09+id*.2))),10.);c+=pale*run*(.05+.2*edge+.25*rib);
float al=op*clamp(.72+.2*rim+.25*born+.3*edge,0.,1.);c/=max(1.,max(c.r,max(c.g,c.b))*.72);o=vec4(c*lum*op,al);}`);

dustP = prog(`layout(location=0)in vec4 p;uniform mat4 VP;uniform vec2 off;uniform float time,beat,px,sp;out float a;out float m;${WAVE}${LENS}
void main(){vec3 q=p.xyz;float lo=-5.,h=31.;q.y=lo+mod(q.y-lo+time*(.05+.14*p.w),h);float r=time*.03*(.4+p.w);q.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*q.xz;
vec4 P=VP*vec4(q,1.);float w=P.w;P.xy+=off*w;vec3 k=wave(P.xy/max(w,.1));P.xy+=k.xy*w*1.6;vec3 z=lens(P.xy/max(w,.1),p.w);P.xy+=z.xy*w;gl_Position=P;gl_PointSize=clamp(px*(1.+p.w*2.)*(13.+22.*smoothstep(.93,1.,p.w))/w,1.,26.*px);m=(q.y+1.)/20.;
a=smoothstep(.6,3.,w)*(1.-smoothstep(16.,44.,w))*(.35+.65*sin(beat*(.3+p.w)+p.x*9.)*.5+.3)*(1.+2.*k.z+1.1*z.z);}`,
`in float a,m;uniform vec3 H[7];uniform float dim;out vec4 o;void main(){vec2 c=gl_PointCoord*2.-1.;float d=dot(c,c);if(d>1.)discard;
float x=clamp(m,0.,.999)*6.;int i=int(x);vec3 h=mix(H[i],H[min(i+1,6)],fract(x));o=vec4(mix(h,vec3(1.),.35)*exp(-d*3.5)*a*.55*dim,1.);}`);
} catch (err) { console.warn('field:', err.message); root.classList.add('no-gl'); return; }

const film = window.Glow?.(gl, innerWidth < 900) || null;      // soft bloom and a film-like roll-off (assets/glow.js); without it everything still draws, a little flatter
const buf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
const vao = (setup) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; };
const attr = (loc, size, stride, at, div) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, at * 4); if (div) gl.vertexAttribDivisor(loc, 1); };
const lineV = vao(() => { buf([0,-1, 1,-1, 0,1, 1,1]); attr(0, 2, 2, 0); buf(L); attr(1, 3, 10, 0, 1); attr(2, 3, 10, 3, 1); attr(3, 2, 10, 6, 1); attr(4, 2, 10, 8, 1); });
const meshV = vao(() => { buf(T); attr(0, 3, 8, 0); attr(1, 3, 8, 3); attr(2, 2, 8, 6); });
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const DUST = 900, dustV = vao(() => { buf(Array.from({ length: DUST }, () => { const a = rnd() * TAU, r = 1 + 11 * Math.sqrt(rnd()); return [r * Math.cos(a), rnd() * 31 - 5, r * Math.sin(a), rnd()]; }).flat()); attr(0, 4, 4, 0); });
const FINE = innerWidth < 900 ? [6, 12] : [8, 18], leafQ = []; { const [A, B] = FINE, at = (x, y) => [x / A * 2 - 1, y / B]; for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) leafQ.push(...at(x, y), ...at(x + 1, y), ...at(x + 1, y + 1), ...at(x, y), ...at(x + 1, y + 1), ...at(x, y + 1)); }
const LOW = [4, 7], lowQ = []; { const [A, B] = LOW, at = (x, y) => [x / A * 2 - 1, y / B]; for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) lowQ.push(...at(x, y), ...at(x + 1, y), ...at(x + 1, y + 1), ...at(x, y), ...at(x + 1, y + 1), ...at(x, y + 1)); }      // the crown's thousand are small, so each needs less
const leafV = leaves.map(([from], i) => vao(() => { buf(i === 6 ? lowQ : leafQ); attr(0, 2, 2, 0); buf(LEAF); attr(1, 4, 8, from * 8, 1); attr(2, 4, 8, from * 8 + 4, 1); }));
const nLines = L.length / 10, nTris = T.length / 8;

/* ---------- camera views ---------- */
const mid = STEP * 3;
const VIEWS = { hero: { y: mid - .2, d: 17.5, pitch: .34, yaw: -.5, roll: -.2, x: .4, f: -1 }, all: { y: mid, d: 30, pitch: .16, yaw: 7.4, roll: 0, x: .42, f: -1 },
  above: { oy: -.3, y: STEP * 6, d: 11.5, pitch: 1.55, yaw: 8.2, roll: 0, x: 0, f: -2 }, rest: { y: -1, d: 15, pitch: .62, yaw: 9.4, roll: 0, x: 0, f: -3 },
  ground: { y: -1.5, d: 11.6, pitch: .5, yaw: -.35, roll: 0, x: -.48, f: -4 } };
VIEWS.path = { y: mid + 1.75, d: 50, pitch: .2, yaw: -.5, roll: 0, x: .3, f: -5 }; VIEWS.floor = { ...VIEWS.ground, f: -6 };      // the whole spine at once, and the ground without its domes
for (let i = 0; i < 7; i++) VIEWS[i] = { y: STEP * i + .12, d: i === 6 ? 9.4 : 8.6, pitch: [.42,.5,.44,.52,.46,.4,.36][i], yaw: .4 + i * .85, roll: 0, x: i % 2 ? -.44 : .44, f: i };
const ready = [...(document.body.dataset.ready || '1111111')].map(Number), stops = document.querySelector('.stops'), marksAt = stops ? [...stops.children] : [], phone = matchMedia('(max-width:900px),(max-aspect-ratio:95/100)');
const sections = [...document.querySelectorAll('[data-cam]')].filter(el => el.getClientRects().length).map(el => ({ el, rest: el.matches('.band,.list,.slim,#mandala') ? .36 : 1, dim: +(el.dataset.dim || document.body.dataset.dim || 1), v: { ...VIEWS[el.dataset.cam], ...(el.dataset.side ? { x: +el.dataset.side } : {}) } }));
let dimAll = 1;
/* How a ripple moves at each level, root to crown: speed, rings, sharpness, swirl, lift, fading. Earth is slow and heavy, water runs in rings, fire leaps up,
   air turns, space rings on, mind is a quick fine line, and the crown opens wide and slowly. */
const ELEMENTS = [[1.15, 6, 13, 0, -.25, 1.5], [1.35, 15, 9, .12, 0, 1], [2.2, 11, 24, 0, .6, 1.5], [1.6, 6, 7, .95, .12, 1], [1.6, 21, 12, .2, 0, .85], [2.5, 26, 34, -.35, 0, 1.3], [1.15, 7, 6, .5, .2, .8]]; let el = [1.7, 9, 20, 0, 0, 1.15], goal = el;
const waves = new Float32Array(12), start = new Float32Array(3);
const share = window.field = { zoom: 0, swell: null, coreAt: i => i === 6 ? 1.05 : .5, busy: false, seen: null, kick: () => kick(), gl, layer: null, web: null, until: 0, pace: null, still: () => paused, height: () => canvas.clientHeight, WAVE, LENS, pnt: [0, 0, 0], pull: [0, 0, 0], over: 0, setWave: u => { if (u.pnt) { gl.uniform3fv(u.pnt, share.pnt); gl.uniform3fv(u.pull, share.pull); } gl.uniform4fv(u.R, waves); gl.uniform1f(u.rasp, W / H); if (!('RE' in u)) { const p = gl.getParameter(gl.CURRENT_PROGRAM); u.RE = gl.getUniformLocation(p, 'RE'); u.rup = gl.getUniformLocation(p, 'rup'); } gl.uniform4f(u.RE, el[0], el[1], el[2], el[3]); gl.uniform1f(u.rup, el[4]); },
  send: (x, y, force) => { goal = ELEMENTS[window.senses?.level?.()] || goal; let n = 0; for (let i = 1; i < 3; i++) if (waves[i * 4 + 3] < waves[n * 4 + 3]) n = i; if (waves[n * 4 + 3] > .12) return; if (!waves[3] && !waves[7] && !waves[11]) el = goal.slice(); waves.set([x, y, 0, 1e-6], n * 4); start[n] = force; },      // three at once: a fourth waits rather than cutting one off in full light
  push: (x, y) => { let a = 0, b = 0; for (let i = 0; i < 12; i += 4) { const g = waves[i + 3]; if (g < .004) continue; const p = (x - waves[i]) * W / H, q = y - waves[i + 1], l = Math.hypot(p, q), f = l - waves[i + 2] * el[0], n = Math.exp(-f * f * el[2]) * g * .085, k = Math.cos(f * el[1]) * n / Math.max(l, .01); a += (p - q * el[3]) * k; b += (q + p * el[3]) * k + n * el[4]; } return [a, b]; } };      // portal.js draws its logos in this view: seen(view) after each frame, zoom moves in on the lotus in focus
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const formOf = (f, i) => i === 0 || f === -5 ? 0 : f >= 0 ? [1, 3, 4, 5, 6, 7, 8][f] : f === -2 ? 8 : 9;                        // which form mind.js takes in each view
let marks = [], ends = [];
// a level arrives at marks and holds until ends. Upright screens show the figure above the words, so there it has to arrive with the top of its section, not the middle
/* where a level's star may stand: below the header, and on an upright screen above the words. stand() moves and, only if it must, steps the camera back until both tips fit */
let room = null; const level0 = document.querySelector('.center .merk')?.closest('.center'), bar = document.querySelector('.top');
const tips = (v, i, oy) => { const Y = v.u.map((n, j) => n * .982 - v.f[j] * .25), l = Math.hypot(...Y), m = v.vp; return [1, -1].map(g => { const q = Y.map((n, j) => n / l * STEP / 2 * g + (j === 1 ? STEP * i + share.coreAt(i) : 0)); return (m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]) / (m[3] * q[0] + m[7] * q[1] + m[11] * q[2] + m[15]) + oy; }); };
const stand = (c, v, oy, aspect, calm) => { const i = cur.at.indexOf(Math.max(...cur.at)), w = ease(Math.min(1, Math.max(0, cur.at[i] * 2 - 1))) * calm; if (!room || w <= 0 || !root.classList.contains('stars')) return [v, oy]; const [T, B, tallest] = room, fit = Math.min(T - B, tallest); let [t, b] = tips(v, i, oy);
  for (let n = 0; n < 3 && t - b > fit; n++) { c.d *= 1 + ((t - b) / fit - 1) * w; v = viewProj(c, aspect); [t, b] = tips(v, i, oy); if (w < 1) break; }
  return [v, oy + w * (t > T ? T - t : b < B ? Math.min(B - b, T - t) : 0)]; };
const measure = () => { const tall = innerWidth < innerHeight, high = canvas.clientHeight || innerHeight; room = level0 && bar ? [1 - 2 * (bar.offsetHeight + 24) / high, innerWidth / innerHeight < .95 ? 1 - 2 * (parseFloat(getComputedStyle(level0).paddingTop) - 17) / high : -1, innerWidth / innerHeight < .95 ? 2 : 2 * (innerWidth * .5 - 29) / 1.24 / high] : null;      /* beside the words, its side points need half the width */ marks = []; ends = []; for (const s of sections) { const r = s.el.getBoundingClientRect(), top = r.top + scrollY, mid = top + r.height / 2, up = tall && s.v.f >= 0, at = up ? Math.min(mid, top + innerHeight * .5) : mid; marks.push(at); ends.push(up ? Math.max(at, top + r.height - innerHeight * .5) : at); } };
const weights = f => Array.from({ length: 7 }, (_, i) => f >= 0 ? (i === f ? 1 : .045) : f === -5 ? (i === 6 ? 1.5 : 3.1) : f === -1 ? 1.2 : f === -2 ? [1.5,1.4,1.3,1.1,.95,.9,.36][i] : f === -4 || f === -6 ? [.3,.12,.05,.05,.05,.05,.05][i] : .1);
const hueOf = f => f >= 0 ? HUE[f] : f === -5 ? [.34,.24,.56] : f === -1 ? [.42,.3,.72] : f === -2 ? [.52,.36,.8] : f === -4 || f === -6 ? [.6,.4,.18] : [.7,.22,.3];
const floorOf = f => ({ '-6': 1.25, '-4': 1.25, '-3': 1, '-2': .5, 0: .5 })[f] ?? .3, domeOf = f => ({ '-4': 1.15, '-3': .4, '-2': 0, '-1': .45, 0: .12 })[f] ?? 0;
const spineOf = f => f === -5 ? 2.2 : f === -4 || f === -6 ? .3 : f === -2 ? .12 : f < 0 ? .85 : .16;
function target() {
  const y = scrollY + innerHeight / 2; let i = 0;
  if (!marks.length) return null;
  while (i < marks.length - 1 && y > marks[i + 1]) i++;
  const j = Math.min(i + 1, marks.length - 1), raw = j === i ? 0 : Math.min(1, Math.max(0, (y - ends[i]) / (marks[j] - ends[i])));
  const t = ease(Math.min(1, Math.max(0, (raw - .12) / .76))), a = sections[i].v, b = sections[j].v, o = {};
  for (const k of ['y', 'd', 'pitch', 'yaw', 'roll', 'x']) o[k] = lerp(a[k], b[k], t); o.oy = lerp(a.oy || 0, b.oy || 0, t);
  const wa = weights(a.f), wb = weights(b.f), ha = hueOf(a.f), hb = hueOf(b.f);
  o.w = wa.map((v, k) => lerp(v, wb[k], t)); o.h = ha.map((v, k) => lerp(v, hb[k], t));
  o.floor = lerp(floorOf(a.f), floorOf(b.f), t); o.dome = lerp(domeOf(a.f), domeOf(b.f), t); o.earth = lerp(+(a.f === -4 || a.f === -6), +(b.f === -4 || b.f === -6), t); o.path = lerp(+(a.f === -5), +(b.f === -5), t); o.all = lerp(+(a.d === 30), +(b.d === 30), t);
  o.dim = lerp(sections[i].dim, sections[j].dim, t); o.rest = lerp(sections[i].rest, sections[j].rest, t);      // where words stand in the middle, the flowers behind them rest
  o.at = weights(-9).map((_, k) => lerp(+(a.f === k), +(b.f === k), t));
  o.open = lerp(a.f === -2 ? 1 : 0, b.f === -2 ? 1 : 0, t);
  o.form = lerp(formOf(a.f, i), formOf(b.f, j), t);
  o.turn = share.layer && a.f >= 0 && b.f >= 0 ? Math.sin(Math.PI * t) : 0;                                                        // between two levels the lotuses step back and the change of form takes the light
  o.spine = lerp(spineOf(a.f), spineOf(b.f), t);
  return o;
}

/* ---------- maths ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; };
const model = (y, ry, rx, s) => { const c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx);
  return [c*s, 0, -d*s, 0, d*f*s, e*s, c*f*s, 0, d*e*s, -f*s, c*e*s, 0, 0, y, 0, 1]; };
function viewProj(c, aspect) {
  const cp = Math.cos(c.pitch), eye = [c.d*cp*Math.sin(c.yaw), c.y + c.d*Math.sin(c.pitch), c.d*cp*Math.cos(c.yaw)];
  const f = norm(sub([0, c.y, 0], eye)); let r = norm([-f[2], 0, f[0]]); let u = cross(r, f);
  const k = Math.cos(c.roll), s = Math.sin(c.roll); [r, u] = [r.map((v, i) => v*k + u[i]*s), u.map((v, i) => v*k - r[i]*s)];
  const V = [r[0],u[0],-f[0],0, r[1],u[1],-f[1],0, r[2],u[2],-f[2],0, -dot(r,eye),-dot(u,eye),dot(f,eye),1];
  const t = 1 / Math.tan(.31), n = .1, z = 90;
  return { eye, r, u, f, vp: mul([t/aspect,0,0,0, 0,t,0,0, 0,0,(z+n)/(n-z),-1, 0,0,2*z*n/(n-z),0], V) };
}

/* ---------- loop ---------- */
let scale = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.75), W = 0, H = 0, cur = null, clock = 40, beat = 40, body = 0, woven = 0, last = 0, slow = 0, px = 0, py = 0, mx = 0, my = 0, raf = 0, step = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let paused = calm.matches; try { const s = localStorage.getItem('motion'); if (s) paused = s === 'off'; } catch {}
let stale = true;
const size = () => { stale = true; };                                   // setting a canvas's size empties it, so it waits for the next drawing and is never seen blank
const fitted = () => { if (!stale) return; stale = false; const w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale); if (w !== W || h !== H) { W = canvas.width = w; H = canvas.height = h; } measure(); };

/* the names beside the lotuses, while the whole spine is in view */
function label(vp, ox, oy) {
  const on = cur.path > .9; stops.classList.toggle('on', on);
  if (on) for (const el of marksAt) {
    const y = STEP * el.dataset.at + .2, at = k => vp[12 + k] + vp[4 + k] * y, w = at(3);
    el.style.transform = `translate(${((at(0) / w + ox) * .5 + .5) * innerWidth + (phone.matches ? 62 : 96)}px,${(.5 - (at(1) / w + oy) * .5) * canvas.clientHeight}px) translateY(-50%)`;
  }
}

function draw() {
  const aspect = W / H, tall = aspect < .95, c = { ...cur };
  if (tall) { c.d *= cur.fit; c.x = -.52 * cur.path; }
  dimAll = cur.dim; const z = share.zoom; c.d *= 1 - .5 * z; c.x *= 1 - z;
  if (!tall) c.d *= 1 + .42 * cur.all; c.oy = cur.oy + cur.all * (1 - 2 * ((bar?.offsetHeight || 67) + 17 + .032 * innerHeight) / (canvas.clientHeight || innerHeight) - (STEP * 6 + 1.35 - mid) * Math.cos(c.pitch) / (c.d * .3205));      /* the crown stands just under the header, and the rest follow it down */ c.yaw += px * .16; c.pitch += py * .08;
  const offX = c.x, [{ eye, vp, r, u, f }, offY] = stand(c, viewProj(c, aspect), c.oy + (tall ? (root.classList.contains('stars') ? .28 - .06 * cur.at[6] : .42) * cur.up * (1 - cur.path) * (1 - z) : 0), aspect, 1 - z);
  if (stops) label(vp, offX, offY);
  share.view = { vp, eye, r, u, f, offX, offY, aspect, clock, beat, at: cur.at, path: cur.path, step: STEP, hues: HUE, px: scale, turn: cur.turn, y: cur.y, W, H };
  const M = [], C = [], behind = root.classList.contains('stars');      // a flower behind a star steps back, so the glass is what you see
  for (let k = 0; k < N_GROUPS; k++) { M.push(null); C.push(null); }
  const breathe = i => 1 + .025 * Math.sin(clock * .8 - i * .9);
  for (let i = 0; i < 7; i++) {
    const y = STEP * i, s = (ready[i] ? 1 : .5) * breathe(i) * (1 - (behind ? .2 * cur.at[i] : 0)) * (1 + cur.open * [2.5, 1.85, 1.35, .95, .5, .12, -.42][i]), a = cur.w[i] * (1 - .14 * body) * (1 - .3 * cur.turn) * dimAll * (ready[i] ? 1 : .3) * (1 - .56 * cur.open) * (1 - .5 * (behind ? cur.at[i] : 0)), core = a * (1 - .8 * cur.open), dir = i % 2 ? -1 : 1, h = HUE[i], dense = i === 6 ? .42 - .2 * (cur.at[6] || 0) : 1;
    M[G.lotus(i)] = model(y, clock * .11 * dir + i, 0, s); C[G.lotus(i)] = [...h, a * dense];
    M[G.inner(i)] = model(y + .04, -clock * .15 * dir + i, 0, s); C[G.inner(i)] = [...h.map(v => v * .8 + .15), a * .7 * dense];
    M[G.solid(i)] = model(y + (share.coreAt(i)) + .06 * Math.sin(clock * .7 + i), clock * .42 * dir, i === 6 ? .5 + .2 * Math.sin(clock * .3) : clock * .27, s * (1 + .38 * (share.swell?.[i] || 0))); C[G.solid(i)] = [...h.map(v => v * .55 + .42), core * (1 + .9 * (share.swell?.[i] || 0)) * (1 - (share.hush?.[i] || 0))];
  }
  M[G.spine] = model(0, clock * .05, 0, 1); C[G.spine] = [.95, .84, .7, cur.spine * dimAll];
  const land = 1 - .24 * cur.earth;                                       // drawn in a little, so its rim clears the words
  M[G.floor] = model(-2.1, clock * .035, 0, land); C[G.floor] = [1, lerp(.52, .7, cur.earth), lerp(.42, .4, cur.earth), cur.floor * dimAll];
  M[G.halo] = model(-2.1, 0, 0, land + .05 * Math.sin(clock * .5)); C[G.halo] = [1, .7, .5, cur.floor * .6 * dimAll];
  M[G.dome] = model(-2.1, clock * .035, 0, land); C[G.dome] = [1, .8, .52, cur.dome * dimAll];
  const ms = new Float32Array(M.flatMap(m => [...m])), cs = new Float32Array(C.flat());

  film?.begin(W, H); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(bgP.p); gl.uniform2f(bgP.u.res, W, H); gl.uniform2f(bgP.u.at, offX, offY); gl.uniform3fv(bgP.u.hue, cur.h); gl.uniform1f(bgP.u.dim, dimAll); gl.uniform1f(bgP.u.beat, beat); gl.uniform1f(bgP.u.fog, tuned('mist')); share.setWave(bgP.u); gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* the flowers, farthest first. Only one that is fully there hides what is behind it */
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.useProgram(petalP.p); share.setWave(petalP.u); gl.uniformMatrix4fv(petalP.u.VP, false, vp); gl.uniformMatrix4fv(petalP.u.M, false, ms); gl.uniform4fv(petalP.u.C, cs); gl.uniform2f(petalP.u.off, offX, offY); gl.uniform3fv(petalP.u.eye, eye); gl.uniform1f(petalP.u.beat, beat); gl.uniform1f(petalP.u.skinned, tuned('skin'));
  for (const i of [0, 1, 2, 3, 4, 5, 6].sort((a, b) => Math.hypot(eye[0], eye[1] - STEP * b, eye[2]) - Math.hypot(eye[0], eye[1] - STEP * a, eye[2]))) { const op = Math.min(1, cur.w[i] * (1 - .3 * cur.turn)) * (ready[i] ? 1 : .4) * Math.min(1, dimAll * 1.4) * (.55 + .45 * cur.rest), lum = Math.min(1, dimAll * 1.2) * cur.rest * (1 - .22 * (behind ? cur.at[i] : 0)) * (i === 6 ? .84 : 1); if (op < .01) continue;
    gl.depthMask(op > .6); gl.uniform1f(petalP.u.op, op); gl.uniform1f(petalP.u.lum, lum); gl.uniform1f(petalP.u.small, i === 6 ? 1 : 0); gl.bindVertexArray(leafV[i]); gl.drawArraysInstanced(gl.TRIANGLES, 0, (i === 6 ? lowQ : leafQ).length / 2, leaves[i][1]); }
  gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
  for (const [P, v] of [[meshP, meshV], [lineP, lineV]]) {
    gl.useProgram(P.p); share.setWave(P.u); gl.uniformMatrix4fv(P.u.VP, false, vp); gl.uniformMatrix4fv(P.u.M, false, ms); gl.uniform4fv(P.u.C, cs); gl.uniform2f(P.u.off, offX, offY); gl.bindVertexArray(v);
    if (P === meshP) { gl.uniform3fv(P.u.eye, eye); gl.uniform1f(P.u.skinned, tuned('skin')); gl.drawArrays(gl.TRIANGLES, 0, nTris); }
    else { gl.uniform2f(P.u.res, W, H); gl.uniform1f(P.u.px, scale); gl.uniform1f(P.u.time, beat); gl.uniform1f(P.u.film, film ? 1 : 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nLines); }
  }
  gl.useProgram(dustP.p); share.setWave(dustP.u); gl.uniformMatrix4fv(dustP.u.VP, false, vp); gl.uniform2f(dustP.u.off, offX, offY); gl.uniform1f(dustP.u.time, clock); gl.uniform1f(dustP.u.beat, beat); gl.uniform1f(dustP.u.px, scale); gl.uniform1f(dustP.u.dim, dimAll * .55); gl.uniform3fv(dustP.u.H, HUE.flat());
  gl.bindVertexArray(dustV); gl.drawArrays(gl.POINTS, 0, DUST); gl.disable(gl.DEPTH_TEST);
  share.layer?.(share.view, cur.form, body * dimAll * (1 - share.zoom) * (1 + .2 * cur.turn), cur.h, cur.y, step);
  share.web?.(share.view, dimAll * (1 - share.zoom), cur.h, step, woven);
  film?.end(.62 * tuned('glow'));
}
const fitFor = c => { const a = W / H; return { fit: c.path > .5 ? 1.12 : c.d > 12 ? Math.max(1, .62 / a) : Math.max(1, .86 / a), up: c.d > 12 && c.pitch < 1 ? 0 : c.pitch > 1.2 ? 0 : 1 }; };

function frame(now) {
  raf = 0; fitted();
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; step = dt;
  const aim = target(); if (!aim) return;
  Object.assign(aim, fitFor(aim));
  if (!cur) cur = aim;
  const k = calm.matches ? 1 : 1 - Math.exp(-dt * 5.5); let move = 0;
  for (const key in aim) if (Array.isArray(aim[key])) cur[key] = cur[key].map((v, i) => lerp(v, aim[key][i], k));
    else { move += Math.abs(aim[key] - cur[key]); cur[key] = lerp(cur[key], aim[key], k); }
  if (!paused) { px = lerp(px, mx, k * .4); py = lerp(py, my, k * .4); clock += dt * (share.pace ? share.pace(dt) : 1); beat += dt; }
  const soft = 1 - Math.exp(-dt * 2.2); if (share.layer) body += (1 - body) * soft; if (share.web) woven += (1 - woven) * soft;      // parts that finish loading late rise into view
  for (let i = 0; i < 6; i++) if (el[i] !== goal[i]) { if (el === goal) break; el[i] += (goal[i] - el[i]) * (1 - Math.exp(-dt * 3)); }
  for (let i = 0; i < 3; i++) if (waves[i * 4 + 3]) { const t = waves[i * 4 + 2] += dt * tuned('spread'), g = start[i] * Math.exp(-t * el[5] * tuned('spread')) * ease(Math.min(1, t * 4)) * ease(Math.min(1, Math.max(0, (3.4 - t) / .8))); waves[i * 4 + 3] = t > 3.4 ? 0 : Math.max(g, 1e-6); }
  { const q = share.pnt, v = share.pull, k2 = 1 - Math.exp(-dt * 9); if (share.to) for (const i of [0, 1]) { const d = (share.to[i] - q[i]) * (i ? 1 : W / H) * k2; v[i] += (d / Math.max(dt, .008) * .55 - v[i]) * (1 - Math.exp(-dt * 6)); q[i] += (share.to[i] - q[i]) * k2; } q[2] += ((share.over && !paused ? (.6 + .75 * Math.min(1, window.growth?.() || 0)) * tuned('open') : 0) - q[2]) * (1 - Math.exp(-dt * 4)); }
  draw(); try { share.seen?.(share.view, dt); } catch (e) { console.warn('field:', e.message); share.seen = null; root.classList.remove('stars', 'portals'); document.getElementById('portal')?.remove(); }      // a fault in what is drawn on top must not stop the picture beneath
  if (!paused && dt > .034) { if (++slow > 40 && scale > .8) { scale *= .8; slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  if (!paused || move > .002 || share.busy || now < share.until) kick();
}
const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); });
addEventListener('resize', () => { size(); kick(); });
addEventListener('scroll', kick, { passive: true });
addEventListener('load', () => { measure(); kick(); });
document.documentElement.addEventListener('pointerleave', () => share.over = 0);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const n = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2]; if (!share.over && share.pnt[2] < .05) { share.pnt[0] = n[0]; share.pnt[1] = n[1]; } share.to = n; share.over = 1; mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
document.addEventListener('visibilitychange', () => { last = performance.now(); kick(); });
new ResizeObserver(measure).observe(document.body);
document.querySelectorAll('[data-motion]').forEach(b => {
  const label = () => { b.textContent = paused ? 'Play motion' : 'Pause motion'; b.setAttribute('aria-pressed', paused); };
  b.addEventListener('click', () => { paused = !paused; try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch {} label(); last = performance.now(); kick(); });
  b.hidden = false; label();
});
size(); kick(); root.classList.add('gl');
})();
