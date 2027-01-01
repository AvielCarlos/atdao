/* A star tetrahedron round each lotus: two interlocking tetrahedra.
   The one pointing up is the true side, the one pointing down is the side the world knows. Each has three words at its base,
   and every word sits exactly opposite its mirror, through the center. The tips of neighbouring levels touch, so seven shapes make one chain.
   It is faint from afar, opens as you arrive and is brightest at the word you touch. With no WebGL the words are plain buttons. */
(() => {
const data = JSON.parse(document.getElementById('merk-data').textContent), sets = [...document.querySelectorAll('.merk')], root = document.documentElement;

/* ---------- a word, opened ---------- */
const box = document.createElement('dialog'); box.id = 'point'; box.setAttribute('aria-labelledby', 'pt-h'); document.body.append(box);
const el = (t, p = {}, ...kids) => { const n = Object.assign(document.createElement(t), p); n.append(...kids); return n; };
const lightOf = (s, k) => Object.values(window.inner?.WAYS || {}).find(l => l.s === s && l.k === k);
const glow = (s, k) => { const l = lightOf(s, k); if (!l) return []; const p = el('p', { className: 'light', textContent: `Its way is ${l.name}. ${l.use} ${l.pair}` }); p.style.setProperty('--l', inner.css(l.c)); return [p]; };
function show(id, s, k) {
  const d = data[id], [word, line, sites] = d[s][k], o = s === 't' ? 'w' : 't', none = sites.filter(x => !x[2]);
  box.style.setProperty('--c', getComputedStyle(document.getElementById(id)).getPropertyValue('--c'));
  const logo = x => { const l = el('span', { className: 'logo' + (x[4] && x[3] ? ' dark' : '') }); l.setAttribute('aria-hidden', 'true'); l.append(x[3] ? el('img', { src: x[3], alt: '' }) : x[0][0].toUpperCase()); return l; };
  const w = Object.keys(window.inner?.WAYS || {}).find(n => inner.WAYS[n].s === s && inner.WAYS[n].k === k), won = w && inner.has(id, w);
  const solve = w && el('button', { type: 'button', className: won ? '' : 'go', textContent: won ? 'Solved. Play it again' : `Solve this point, the way of ${inner.WAYS[w].name}`, onclick: () => { box.close(); inner.play(id, w); } });
  const go = el('button', { type: 'button', className: won ? 'go' : '', textContent: 'See its mirror: ' + d[o][k][0], onclick: () => show(id, o, k) });
  box.replaceChildren(el('p', { className: 'side', textContent: s === 't' ? d.c[0] : d.c[0].replace('True ', '') + ', as the world knows it' }), el('h2', { id: 'pt-h', textContent: word }), el('p', { textContent: line }), ...glow(s, k), ...(w ? [el('div', { className: 'row' }, solve)] : []),
    el('ol', {}, ...sites.map(x => el('li', {}, el('a', { href: 'https://' + x[1] + '/', target: '_blank', rel: 'noopener nofollow' }, logo(x), el('b', { textContent: x[0] }), el('span', { textContent: x[2] ? x[2].toLocaleString('en-CA') + ' look-ups' : 'not counted yet' }))))),
    el('p', { className: 'note', textContent: (s === 't' ? 'Places people go looking for it. No website can give it to you.' : 'The sites people look up most for this, out of the ones we follow.') + (none.length < sites.length ? ' Look-ups are Wikipedia page views, December 4 to 31, 2026.' : '') }),
    el('div', { className: 'row' }, go, el('button', { type: 'button', textContent: 'Close', onclick: () => box.close() })));
  if (!box.open) box.showModal(); (won || !w ? go : solve).focus({ preventScroll: true }); box.scrollTop = 0;
}
box.addEventListener('click', e => { if (e.target === box) box.close(); });
/* the inner shape stays shut until its six points are solved. Until then the line under the text says how many are left and leads to the next one */
const hint = el('p', { id: 'hint' }); hint.setAttribute('role', 'status'); document.body.append(hint); let hid = 0;
const hinting = t => { hint.textContent = t; hint.classList.add('on'); clearTimeout(hid); hid = setTimeout(() => hint.classList.remove('on'), 3200); };
const label = () => { for (const m of sets) { const n = inner.count6(m.dataset.id), h = m.querySelector('.heart'); m.querySelector('.inside button').textContent = n === 6 ? 'Open the inner shape' : n ? `${n} of 6 points solved. Solve the next one` : 'Solve its six points to wake the inner shape'; h.classList.toggle('awake', n === 6); h.tabIndex = n === 6 ? 0 : -1; } window.field?.kick?.(); };
if (window.inner) { label(); document.addEventListener('inner:changed', label);
  for (const m of sets) { const b = m.querySelector('.inside button'), h = m.querySelector('.heart'), id = m.dataset.id, from = () => { const r = h.classList.contains('live') && h.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; };
    b.onclick = () => inner.full(id) ? inner.open(id, from()) : inner.play(id, inner.next(id)); h.onclick = () => inner.open(id, from()) || hinting(`Still asleep. ${inner.count6(id)} of its 6 points are solved.`); } }
for (const m of sets) m.addEventListener('click', e => { const b = e.target.closest('.pt'); if (b) show(m.dataset.id, b.dataset.s, +b.dataset.k); });

/* ---------- the shape ---------- */
const field = window.field; if (!field || !window.Coins || !sets.length) return;
const canvas = document.createElement('canvas'); canvas.id = 'portal'; canvas.setAttribute('aria-hidden', 'true');
const gl = canvas.getContext('webgl2', { antialias: !window.Glow, alpha: true, premultipliedAlpha: true }); if (!gl) return;
let K, edgeP, faceP, lightP, quad, forms, film, moteP;
try {
K = Coins(gl); quad = K.quadV;
edgeP = K.prog(`layout(location=0)in vec2 q;uniform mat4 VP;uniform vec3 A,B;uniform vec2 res;uniform float w;uniform vec2 dz;out float x,t,z;void main(){vec4 a=VP*vec4(A,1.),b=VP*vec4(B,1.);vec2 d=normalize((b.xy/b.w-a.xy/a.w)*res);t=q.x*.5+.5;x=q.y;vec4 p=mix(a,b,t);z=dz.y>0.?clamp((dz.x-p.w)/dz.y,-1.,1.):0.;p.xy+=vec2(-d.y,d.x)*q.y*w*(1.+.35*z)/res*2.*p.w;gl_Position=p;}`,
`in float x,t,z;uniform vec3 hue;uniform float a,b0,b1,time,run,w,film,hole;out vec4 o;void main(){float d=abs(x)*w,k=mix(exp(-d*d/2.6)+exp(-d*.24)*.2,exp(-d*d/1.5)*1.55+exp(-d*.5)*.16,film);float near=mix(b0,b1,t)+pow(max(0.,mix(b0,b1,t)),2.)*.6;float r=pow(max(0.,.5+.5*cos(6.2832*(t-time*.2+run))),16.);o=vec4(mix(hue,vec3(1.,.97,.9),.3+.4*r)*k*(a*(.55+.9*r)+near*a*mix(1.5,.8,film))*(1.-film*min(1.,b0)*smoothstep(.22,.12,t))*(1.-film*min(1.,b1)*smoothstep(.78,.88,t))*(1.-hole*exp(-pow(abs((t-.5)/.17),2.)))*smoothstep(1.,.7,abs(x))*(z<0.?1.+.68*z:1.+.5*z),0.);o.a=min(1.,max(o.r,max(o.g,o.b)));}`);
faceP = K.prog(`uniform mat4 VP;uniform vec3 T[3];out vec3 c,w;void main(){int i=gl_VertexID%3;c=vec3(i==0,i==1,i==2);w=T[i];gl_Position=VP*vec4(w,1.);}`,
`in vec3 c,w;uniform vec3 hue,own,N,F,M;uniform float a,lit,time,film;out vec4 o;void main(){float e=min(c.x,min(c.y,c.z));vec3 v=hue*(.018+lit+.11*exp(-e*9.));if(film>.5){vec3 q=w-M;float f=pow(max(0.,1.-abs(dot(N,F))),2.),h=dot(q,F)*.9+dot(q,N)*.4;float thin=.5+.5*cos(6.2832*(h*.5+f*.8+time*.035));vec3 turn=mix(own,own.brg,.13*thin);float s=.5+.5*sin(dot(q,vec3(2.1,3.4,1.3))*1.9+time*.35+2.*sin(dot(q,vec3(1.7,-1.1,2.3))*1.4-time*.22));v=mix(turn,hue,.22+.4*thin)*(.008+lit*(.14+.5*s*s*s)+.24*f*(.06+lit)+.24*exp(-e*16.)+.05*exp(-e*5.));}o=vec4(v*a,0.);o.a=min(1.,max(o.r,max(o.g,o.b)));}`);
/* a point of light, and a logo made of light in its own colours: its white parts fall away, black ones glow white, and the lines behind it dim so it reads */
lightP = K.prog(`layout(location=0)in vec2 q;uniform mat4 VP,M;uniform float s;out vec2 uv,p;void main(){uv=vec2(q.x*.5+.5,.5-q.y*.5);p=q;gl_Position=VP*M*vec4(q*s,0.,1.);}`,
`in vec2 uv,p;uniform sampler2D face;uniform vec3 hue;uniform float glow,mark,pale;out vec4 o;void main(){float d=dot(p,p),g=(exp(-d*5.)*.55+exp(-d*60.)*1.4)*glow*smoothstep(1.,.6,d);vec4 t=texture(face,uv),b=textureLod(face,uv,4.2);vec3 c=t.rgb/max(t.a,.01),e=b.rgb/max(b.a,.01);
float v=t.a*mix(1.-min(c.r,min(c.g,c.b)),max(c.r,max(c.g,c.b)),pale),k=smoothstep(.1,.5,v),n=b.a*mix(1.-min(e.r,min(e.g,e.b)),max(e.r,max(e.g,e.b)),pale),top=max(c.r,max(c.g,c.b)),tob=max(e.r,max(e.g,e.b));
vec3 W=vec3(1.,.97,.9),own=mix(W,c/max(top,.01),smoothstep(.2,.45,top)),air=mix(W,e/max(tob,.01),smoothstep(.2,.45,tob));
float edge=1.-smoothstep(.35,.95,n);o.rgb=hue*g+(own*k*(.62+.5*edge)+W*k*(.1+.32*edge)+air*n*.55*(1.-k))*mark*smoothstep(1.,.8,d);
o.a=min(1.,max(max(o.r,max(o.g,o.b)),mark*.62*exp(-d*d*2.6)*smoothstep(1.,.6,d)));}`);
forms = window.Forms?.(gl); film = window.Glow?.(gl, matchMedia('(pointer: coarse)').matches);
/* fine light that a sculpture gathers out of, and that keeps drifting round it */
moteP = K.prog(`uniform mat4 VP;uniform vec3 at,R,U,F;uniform float s,open,t,px;out float l;float h(float n){return fract(sin(n*127.1)*43758.5453);}void main(){float i=float(gl_VertexID),a=h(i)*6.2832,z=h(i+.37)*2.-1.,late=h(i+.71)*.45,k=smoothstep(late,late+.55,open),q=sqrt(1.-z*z);a+=t*(.25+.3*h(i+.11))+(1.-k)*3.;float r=s*mix(2.5+h(i+.53),.95+.3*h(i+.53)+.05*sin(t+i),k);gl_Position=VP*vec4(at+(R*cos(a)*q+U*z+F*sin(a)*q)*r,1.);gl_PointSize=px*(1.1+2.2*h(i+.9)*h(i+.2));l=smoothstep(0.,.25,open)*(.16+.9*sin(min(1.,k*1.05)*3.1416))*(.6+.4*sin(t*1.3+i*2.));}`,
`in float l;uniform vec3 hue;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);o=vec4(mix(hue,vec3(1.,.97,.9),.5)*exp(-d*3.5)*smoothstep(1.,.5,d)*max(0.,l)*2.2,0.);o.a=min(1.,max(o.r,max(o.g,o.b)));}`);
} catch (e) { console.warn('merkaba:', e.message); return; }
document.getElementById('field').after(canvas); root.classList.add('stars');

const TAU = Math.PI * 2, ease = t => (t = Math.min(1, Math.max(0, t))) * t * (3 - 2 * t), tall = matchMedia('(max-aspect-ratio:95/100),(max-width:600px),(max-width:900px) and (min-height:500px)'), LINE = [1, .95, .84];
const levels = sets.map(m => ({ m, at: +m.dataset.at, d: data[m.dataset.id], text: [...m.parentElement.children].find(x => x !== m), pts: ['t', 'w'].flatMap(s => [0, 1, 2].map(k => ({ s, k, a: m.querySelector(`[data-s=${s}][data-k="${k}"]`), coin: null, open: 0, want: false }))) }));
let W = 0, H = 0, lull = 0, bold = 1, stale = true; const grown = () => Math.max(0, Math.min(1, window.growth?.() || 0));
/* each level's light moves like its element: earth, water, fire, air, space, light, awareness */
const PACE = [.5, .8, 1.7, 1.3, .7, 2.2, .35], ELEM = [t => .05 * Math.sin(t * .5), t => .2 * Math.sin(t * 1.1), t => .1 * Math.sin(t * 1.9) + .06 * Math.sin(t * 3.1), t => .14 * Math.sin(t * .9) * Math.sin(t * 2.3), t => .18 * Math.sin(t * .45), t => .14 * Math.sin(t * 1.3), t => .12 * Math.sin(t * .3)];
const size = () => { stale = false; const r = Math.min(devicePixelRatio || 1, 2); const k = film ? Math.min(1, Math.sqrt(5.5e6 / (canvas.clientWidth * canvas.clientHeight * r * r || 1))) : 1; W = canvas.width = Math.round(canvas.clientWidth * r * k); H = canvas.height = Math.round(canvas.clientHeight * r * k); };
const wake = ms => { lull = Math.max(lull, performance.now() + ms); field.busy = true; field.kick(); };
for (const v of levels) for (const p of v.pts) {
  p.hold = on => { p.want = on; p.a.classList.toggle('held', on); wake(800); }; const on = () => p.hold(true), off = e => { if (e.pointerType !== 'touch') p.hold(false); };      // a tap has no hover, so what it woke stays until the next tap
  for (const n of ['pointerenter', 'pointerdown', 'focus']) p.a.addEventListener(n, on); for (const n of ['pointerleave', 'pointercancel', 'blur']) p.a.addEventListener(n, off);
}
field.swell = Array(7).fill(0); field.hush = Array(7).fill(0);
for (const v of levels) { v.heart = v.m.querySelector('.heart'); const on = () => { v.in = true; wake(900); }, off = () => { v.in = false; wake(900); }; for (const n of ['pointerenter', 'pointerdown', 'focus']) v.heart.addEventListener(n, on); for (const n of ['pointerleave', 'pointercancel', 'blur']) v.heart.addEventListener(n, off); }
const dress = (v, all) => { for (const p of v.pts) if (!p.asked && (all || p.s === 'w')) { p.asked = true; const x = v.d[p.s][p.k][2][0]; K.dress({ img: x[3], letter: x[0][0].toUpperCase(), light: x[4] === 1 }, 256).then(c => { p.coin = c; field.kick(); }); } };

/* one touch, two answers: the swipe that draws a line round the heart (assets/draw.js) also turns the chakra, star and flower together. draw.js owns the touch and hands each step on here, so whatever draws also spins, and nothing competes for the finger.
   Every bit of the movement adds speed in the direction the swipe set off in, like a mallet round a bowl, so circling works as well as a straight line, and the longer it goes on the more each bit adds. Several swipes add up, a swipe the other way slows it and turns it back, and a finger held still quiets it.
   It turns the chakra it passes over, or the nearest one when it passes none. Its top speed (assets/bowls.js) keeps the petals from blurring backward and the bowl from turning harsh. Up and down still scrolls, because then nothing is drawn. Words and links still take a plain press */
const reach = (v, x, y) => { const p = v.pos; if (!p || p[1] < -p[2] || p[1] > innerHeight + p[2]) return 1e9; return Math.hypot(Math.max(0, Math.abs(x - p[0]) - p[2] * 1.3), Math.max(0, Math.abs(y - p[1]) - p[3]) * 1.6) + Math.abs(y - p[1]) * .01; };
const under = (x, y) => levels.find(v => v.spot) || levels.map(v => [reach(v, x, y), v]).sort((a, b) => a[0] - b[0]).find(q => q[0] < 1e9)?.[1];
let held = null, moved = 0; const third = TAU / 3;
field.grip = (x, y) => { held = { x, y, x0: x, y0: y, way: 0, far: 0, v: null, still: performance.now() }; moved = 0; };
field.rub = (x, y) => {
  const g = held; if (!g) return; const step = Math.hypot(x - g.x, y - g.y); if (!step) return; g.x = x; g.y = y; moved += step; if (!g.way) { if (Math.abs(x - g.x0) < 4 || Math.abs(x - g.x0) < Math.abs(y - g.y0)) return; g.way = Math.sign(x - g.x0); }
  const v = under(x, y); if (!v || !window.Bowls) return; if (v !== g.v) { g.v = v; root.classList.add('spinning'); }
  const size = Math.max(90, Math.min(260, v.pos[2])); g.far += step; g.still = performance.now(); field.spin[v.at] = Bowls.push(field.spin[v.at], g.way * step / size, g.far / size, field.feel); field.spun = { level: v.at, speed: field.spin[v.at], far: g.far }; wake(1500); };
/* an app that shows the page inside itself can take a sideways swipe away after a few steps: the chakra then gets a good flick instead of nearly nothing */
field.drop = gone => { const g = held; if (gone && g?.v && g.way && Math.abs(g.x - g.x0) > Math.abs(g.y - g.y0) * 1.5 && Math.abs(field.spin[g.v.at]) < 4) { field.spin[g.v.at] = g.way * 4; field.spun = { level: g.v.at, speed: g.way * 4, far: g.far }; wake(1500); } held = null; root.classList.remove('spinning'); };
addEventListener('pointerdown', () => moved = 0, true);
addEventListener('click', e => { if (moved >= 9 && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); } moved = 0; }, true);

/* at rest a star is quiet: its words stay hidden until someone points at it, taps it or reaches it by keyboard. A touch screen has nothing to point with, so there the words come by themselves once a level has settled, and one tap opens a word */
const FINGER = matchMedia('(hover:none)'), settled = v => FINGER.matches && v.came > 1.1;
const inside = (v, e) => v.spot && Math.hypot(e.clientX - v.spot[0], e.clientY - v.spot[1]) < v.spot[2] * 1.12; let first = false;
const look = (v, on) => { if (!!v.look === on) return; v.look = on; v.m.classList.toggle('look', on); if (!on) for (const p of v.pts) p.hold(false); wake(900); };
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') for (const v of levels) look(v, !!inside(v, e)); }, { passive: true });
addEventListener('pointerdown', e => { first = false; if (e.pointerType === 'mouse' || document.querySelector('dialog[open]')) return; for (const v of levels) { const was = v.look, on = !!inside(v, e) || settled(v), at = e.target.closest('.pt'); look(v, on); if (on) for (const p of v.pts) p.hold(p.a === at); if (on && !was && e.target.closest('.pt')) first = true; } }, true);
addEventListener('click', e => { if (first && e.detail && e.target.closest('.pt')) { e.preventDefault(); e.stopImmediatePropagation(); } first = false; }, true);
for (const v of levels) { v.m.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) look(v, true); }); v.m.addEventListener('focusout', () => look(v, false)); }

const side3 = (a, b, e) => { const u = a.map((n, i) => b[i] - n), v = a.map((n, i) => e[i] - n), n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]], l = Math.hypot(...n) || 1; return n.map(x => x / l); };
/* how much a face catches the light: front faces that turn toward it glow, so the shape reads as solid */
const lit3 = (a, b, e, m, c) => { const u = a.map((n, i) => b[i] - n), v = a.map((n, i) => e[i] - n), n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]], o = a.map((x, i) => (x + b[i] + e[i]) / 3 - m[i]), l = Math.hypot(...n) * (n[0]*o[0] + n[1]*o[1] + n[2]*o[2] < 0 ? -1 : 1) || 1, L = [0, 1, 2].map(i => -c.f[i] * .55 - c.r[i] * .6 + c.u[i] * .58), dot = (p, q) => p[0]*q[0] + p[1]*q[1] + p[2]*q[2]; return dot(n, c.f) / l > 0 ? 0 : .03 + .26 * Math.max(0, dot(n, L) / l); };
/* three meanings in the one star, each a way it turns and shines. The Cross, self-sacrifice: seen from its square side two beams cross, and the center dims as its light travels out.
   The Tao, balance: what one half gains the other rests, so the sum never changes. The Hexagram, alignment: a star whose six points are solved turns to its long axis and holds still.
   The cross is played when something is given: as you reach Giving back. Only the star inside turns, so the words keep their places */
/* how strongly each one shows may be varied by the rounds (src/physics.json). What never varies: the light that leaves the center is the light that arrives, the two halves always add up to the same, and alignment always ends still */
const GIVING = window.physics?.('give') ?? 1, BALANCE = window.physics?.('balance') ?? 1, ALIGN = window.physics?.('align') || 1;
const GAVE = 6.3, BREATH = 7.28, dot3 = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(n => n / l); }, resting = matchMedia('(prefers-reduced-motion: reduce)');
const solved = v => window.inner?.count6(v.m.dataset.id) || 0, offer = v => { if (v.gift === undefined || v.gift >= GAVE) v.gift = 0; wake(900); };
const poses = (c, d) => { const F = unit(c.eye.map((n, i) => n - d.mid[i])), m = dot3(c.u, F), u = unit(c.u.map((n, i) => n - F[i] * m)), r = [u[1]*F[2] - u[2]*F[1], u[2]*F[0] - u[0]*F[2], u[0]*F[1] - u[1]*F[0]], R = r.map((n, i) => (n + u[i]) * Math.SQRT1_2), U = r.map((n, i) => (u[i] - n) * Math.SQRT1_2), at = (x, y, z) => R.map((n, i) => (n * x + U[i] * y + F[i] * z) / Math.sqrt(3)); return { rest: [d.axis, d.front], cross: [at(1, 1, 1), at(1, -1, -1)], hex: [F, u], F }; };
/* the star inside: its own long axis and first corner, eased between the three poses and kept square */
const innerStar = (v, c, d, dt) => { const P = poses(c, d), to = v.give > .5 || v.gift < GAVE ? P.cross : v.agree > .5 ? P.hex : P.rest, k = resting.matches || !v.a ? 1 : 1 - Math.exp(-dt * 2.6 / (v.agree > 0 ? ALIGN : 1)); let a = unit((v.a || to[0]).map((n, i) => n + (to[0][i] - n) * k)), b = (v.b || to[1]).map((n, i) => n + (to[1][i] - n) * k); const m = dot3(a, b); b = unit(b.map((n, i) => n - a[i] * m)); v.a = a; v.b = b; const e = [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
  d.F = P.F; return sg => [a, ...[0, 1, 2].map(j => a.map((n, i) => -n / 3 + .943 * (Math.cos(j * third) * b[i] + Math.sin(j * third) * e[i])))].map(p => p.map(n => n * sg)); };
field.seen = (c, dt) => { bold = 1 + .45 * grown();
  if (stale) size();
  const VP = Float32Array.from(c.vp); for (let i = 0; i < 4; i++) { VP[i*4] += c.offX * VP[i*4+3]; VP[i*4+1] += c.offY * VP[i*4+3]; }
  if (film) film.begin(W, H); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true);
  gl.useProgram(edgeP.p); gl.uniform1f(edgeP.u.film, film ? 1 : 0); gl.useProgram(faceP.p); gl.uniform1f(faceP.u.film, film ? 1 : 0); gl.uniform3fv(faceP.u.F, c.f); gl.uniform1f(faceP.u.time, c.beat); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const woke = window.inner?.woke() || 0, now = c.clock, beat = c.beat, R = c.step / 2, flat = Math.hypot(c.f[0], c.f[2]) || 1, fwd = [-c.f[0] / flat, 0, -c.f[2] / flat], far = c.path > .02 ? c.path : 0, draws = [];
  for (const v of levels) {
    const near = c.at[v.at] || 0, here = ease((near - .3) / .6), show = Math.max(here, far), live = near > .8, hue = c.hues[v.at];
    for (const p of v.pts) p.a.classList.toggle('live', live); if (near > .02) dress(v, true); else if (far) dress(v);
    const chain = Math.max(show, .12 * (1 - far));
    /* as you arrive the axis leans toward you, so the six words stand in two clear rows; from afar the seven stand in one straight line */
    const up = [0, 1, 2].map(i => (i === 1 ? 1 - here : 0) + here * (c.u[i] * .982 - c.f[i] * .25)), l = Math.hypot(...up), Y = up.map(n => n / l);
    const whirl = field.spin[v.at]; if (held?.v === v && performance.now() - held.still > 500) field.spin[v.at] *= Math.exp(-field.tick * 4);      // a finger resting on a bowl quiets it
    if (whirl || v.turn) { v.turn = (v.turn || 0) + whirl * field.tick; if (Math.abs(whirl) < 1.2 && held?.v !== v) v.turn += (Math.round(v.turn / third) * third - v.turn) * (1 - Math.exp(-dt * 4 * (1 - Math.abs(whirl) / 1.2))); if (Math.abs(whirl) > .02) wake(200); } v.m.classList.toggle('whirl', Math.abs(whirl) > 2.4);
    const sway = (v.turn || 0) * here + (.1 + .05 * here) * Math.sin(now * .28 + v.at) * (1 - far) * (1 - (v.agree || 0) * here) + far * (1 - here) * now * .12, dotY = fwd[0]*Y[0] + fwd[2]*Y[2], Z0 = fwd.map((n, i) => n - dotY * Y[i]), zl = Math.hypot(...Z0), Z1 = Z0.map(n => n / zl), X1 = [Y[1]*Z1[2] - Y[2]*Z1[1], Y[2]*Z1[0] - Y[0]*Z1[2], Y[0]*Z1[1] - Y[1]*Z1[0]];
    const core = c.step * v.at + field.coreAt(v.at), mid = [0, c.step * v.at + field.coreAt(v.at) * here, 0], s = R * (1 + .012 * Math.sin(now * .8 + v.at)), ring = s * .943, P = (h, r, a) => mid.map((m, i) => m + Y[i] * h + r * (Math.cos(a) * Z1[i] * (1 - .12 * here) + Math.sin(a) * X1[i]));
    field.swell[v.at] += ((!window.inner?.full(v.m.dataset.id) ? 0 : v.in ? (v.at === 6 ? .6 : 1) : v.at === 6 ? .12 : .42) * (1 - .55 * GIVING * (v.give || 0)) - field.swell[v.at]) * (1 - Math.exp(-dt * 7)); v.heart.classList.toggle('live', live); if (!live) { v.spot = null; if (v.look) look(v, false); } v.came = live ? (v.came || 0) + dt : 0; if (!v.look && settled(v)) look(v, true); v.glad = (v.glad || 0) + ((v.look || live && v.came < 5 ? 1 : 0) - (v.glad || 0)) * (1 - Math.exp(-dt * 1.4)); v.say = (v.say || 0) + ((v.look ? 1 : 0) - (v.say || 0)) * (1 - Math.exp(-dt * 5));
    const still = resting.matches || !!field.still?.(), six = solved(v) === 6, giving = v.m.dataset.id === 'giving-back', slow = still ? 1 : 1 - Math.exp(-dt * 1.6), open = !!document.querySelector('dialog[open]');
    if (!live) v.met = false; else if (!v.met && here > .98) { v.met = true; v.sang = false; if (giving && !six) { offer(v); window.senses?.meaning?.('give', v.at, GIVING); v.sang = true; } }
    if (live && !v.sang && !six && v.came > 3.5 && !v.look && !open) { v.sang = true; window.senses?.meaning?.('balance', v.at, BALANCE); }      // once a visit
    if (!six) v.six = false; else if (v.six === undefined) v.six = true; else if (!v.six && live && !open) { v.six = true; window.senses?.meaning?.('align', v.at, ALIGN); }
    if (live && !open && v.gift < GAVE) { v.gift += dt; wake(300); }
    v.give = (v.give || 0) + ((still ? +(giving && !six) : +(live && v.gift > 0 && v.gift < GAVE)) - (v.give || 0)) * slow; v.agree = (v.agree ?? +six) + (+six - (v.agree ?? +six)) * (still ? 1 : 1 - Math.exp(-dt * 1.6 / ALIGN)); if (six && v.agree > .999) v.agree = 1;
    field.hush[v.at] = .68 * here * Math.max(v.give, v.agree * (1 - Math.max(v.say, v.near = (v.near || 0) + (+!!v.in - (v.near || 0)) * slow)));      // the level's own solid rests while the star inside speaks, and comes back when someone points at it
    v.tide = still ? 0 : .38 * BALANCE * Math.sin(beat * TAU / BREATH + v.at) * here * (1 - v.say) * (1 - v.agree);
    if (live) { const w = VP[7] * core + VP[15], x = ((VP[4] * core + VP[12]) / w * .5 + .5) * canvas.clientWidth, y = (.5 - (VP[5] * core + VP[13]) / w * .5) * canvas.clientHeight; v.spot = [x, y, 1.75 / .31998 / w * canvas.clientHeight / 2]; v.heart.style.setProperty('--d', Math.max(56, .5 / .31998 / w * canvas.clientHeight) + 'px'); v.heart.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
    { const w = VP[7] * core + VP[15], k = canvas.clientHeight / 2 / .31998 / w; v.pos = w > 0 ? [((VP[4] * core + VP[12]) / w * .5 + .5) * canvas.clientWidth, (.5 - (VP[5] * core + VP[13]) / w * .5) * canvas.clientHeight, 1.75 * k, Math.max(22, c.step * .5 * k)] : null; }
    const tipT = P(s, 0, 0), tipW = P(-s, 0, 0);
    for (const p of v.pts) { p.open += (+p.want - p.open) * (1 - Math.exp(-dt * 9)); const a = sway + [0, -TAU / 3, TAU / 3][p.k] + (p.s === 'w' ? Math.PI : 0); p.side = Math.abs(Math.sin(a)); p.at = P((p.s === 't' ? -1 : 1) * s / 3, ring, a); }
    draws.push({ v, hue, mid, axis: Y, side: X1, front: Z1, show, near: ease((near - .8) / .16), here, far, chain, live, tips: { t: tipT, w: tipW }, top: live && tall.matches && v.text ? v.text.getBoundingClientRect().top : Infinity });
  }
  const won = (v, p) => window.inner && inner.has(v.m.dataset.id, p.way ||= Object.keys(inner.WAYS).find(n => inner.WAYS[n].s === p.s && inner.WAYS[n].k === p.k));
  const face = (x, y, z, k) => { const m = [...c.r, 0, ...c.u, 0, ...c.f.map(n => -n), 0, x, y, z, 1]; return K.mul(new Float32Array(m), K.model(0, 0, 0, .3 * Math.sin(now * .6 + k * 1.9), .05 * Math.sin(now * .7 + k))); };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(quad);
  for (const d of draws) {
    const mine = window.inner?.full(d.v.m.dataset.id), calm = 1 - .55 * Math.max(...d.v.pts.map(p => p.open)), A0 = calm * bold * (1 - .5 * GIVING * d.v.give) * (.67 + .33 * d.v.glad) * (1 + ELEM[d.v.at](beat) * (.6 + .8 * grown())) * (film ? 1 + .1 * woke + (mine ? .06 : 0) : 1 + .3 * woke + (mine ? .2 : 0)) * (d.here * .62 + (1 - d.here) * (d.far ? .2 * d.far : .05));
    const star = innerStar(d.v, c, d, dt), S1 = R, base = A0;
    for (const s of ['t', 'w']) {
      const A = base * (1 + (s === 't' ? d.v.tide : -d.v.tide)), q = d.v.pts.filter(p => p.s === s), V = [d.tips[s], ...q.map(p => p.at)], lit = q.map(p => Math.max(p.open, won(d.v, p) ? (film ? .13 : .45) : 0)), o = [Math.max(...q.map(p => p.open)) * .5, ...lit], hue = s === 't' ? LINE : mine ? d.hue.map((n, i) => n * .55 + LINE[i] * .45) : d.hue.map(n => n * .8 + .2), side = q.map(p => p.side), rim = d.here, W8 = (i, j) => 1 - rim + rim * (i ? .25 + 2.6 * side[i-1] * side[j-1] : .3 + 1.9 * side[j-1]);      // seen from the front, the two outer triangles carry the star
      gl.useProgram(faceP.p); gl.uniformMatrix4fv(faceP.u.VP, false, VP); gl.uniform3fv(faceP.u.hue, hue); gl.uniform3fv(faceP.u.M, d.mid); gl.uniform3fv(faceP.u.own, d.hue);
      for (const f of [[0,1,2],[0,2,3],[0,3,1],[1,2,3]]) { gl.uniform3fv(faceP.u.T, f.flatMap(i => V[i])); gl.uniform3fv(faceP.u.N, side3(V[f[0]], V[f[1]], V[f[2]])); gl.uniform1f(faceP.u.lit, d.here / (1 + 1.6 * Math.max(...f.map(i => o[i]))) * lit3(V[f[0]], V[f[1]], V[f[2]], d.mid, c)); gl.uniform1f(faceP.u.a, (d.v.at === 6 ? .5 : 1) * A * (mine ? .5 : 1) * (1 + 2 * Math.max(...f.map(i => i ? q[i-1].open : o[0])))); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.useProgram(edgeP.p); gl.uniformMatrix4fv(edgeP.u.VP, false, VP); gl.uniform2f(edgeP.u.res, W, H); gl.uniform1f(edgeP.u.w, 15 + 5 * d.here); gl.uniform2f(edgeP.u.dz, VP[3]*d.mid[0] + VP[7]*d.mid[1] + VP[11]*d.mid[2] + VP[15], d.here > .02 ? R / d.here : 0); gl.uniform1f(edgeP.u.time, beat * PACE[d.v.at]); gl.uniform3fv(edgeP.u.hue, hue);
      const edge = (a, b, k, x, y, n) => { gl.uniform3fv(edgeP.u.A, a); gl.uniform3fv(edgeP.u.B, b); gl.uniform1f(edgeP.u.a, k); gl.uniform1f(edgeP.u.b0, x); gl.uniform1f(edgeP.u.b1, y); gl.uniform1f(edgeP.u.run, n / 6); gl.drawArrays(gl.TRIANGLES, 0, 6); };
      [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1]].forEach(([i, j], n) => edge(V[i], V[j], A * W8(i, j) * (i ? 1 : 1 - .9 * d.v.give * Math.max(0, 1 - side[j-1] * 1.6)), o[i], o[j], n));
      const g = d.v.give, lone = Math.max(g, d.v.agree); if (lone > .02 && d.here > .05) for (const [n, r, k] of [[0, 1 / 3, .9], [1, 1 / 9, .7]]) { const S0 = s === 't' ? 1 : -1, size = S1 * r * (n ? 1 - .6 * g : 1 + .8 * g), I = star(S0).map(p => p.map((n, i) => d.mid[i] + n * size)), base = A0 / (1 - .5 * GIVING * g) * k * lone * (.8 + .2 * Math.max(d.v.say, +!!d.v.in, g));
        gl.uniform1f(edgeP.u.w, 9 + 3 * g); [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1]].forEach(([i, j], m) => { const p = dot3(star(S0)[i], d.F), q = dot3(star(S0)[j], d.F), beam = Math.max(0, 1 - Math.abs(p - q) * 4) * (p + q > 0 ? 1 : .2); gl.uniform1f(edgeP.u.hole, Math.min(.98, .9 * GIVING * g) * beam); edge(I[i], I[j], base * (i && j ? 1 : 1 - .65 * d.v.agree * (1 - g)) * (1 - g + g * (beam * (n ? .15 : 1.15) + (1 - beam) * .22)), 0, 0, m); }); gl.uniform1f(edgeP.u.hole, 0); gl.uniform1f(edgeP.u.w, 15 + 5 * d.here); }
      q.forEach((p, i) => { const far = d.v.pts.find(x => x.s !== s && x.k === p.k); if (p.open > .02) edge(p.at, far.at, .5 * p.open * d.here, 1, .6, i); });      // the line to its mirror, through the center
    }
  }
  /* what the center gives leaves by four equal arms */
  for (const d of draws) if (d.v.give > .02 && d.here > .05) { const moving = !resting.matches && !field.still?.(), far = R * .98; gl.useProgram(edgeP.p); gl.uniform3fv(edgeP.u.hue, LINE); gl.uniform1f(edgeP.u.w, 13); gl.uniform2f(edgeP.u.dz, 0, 0); gl.uniform1f(edgeP.u.b0, 0); gl.uniform1f(edgeP.u.b1, 0);
    gl.uniform1f(edgeP.u.hole, 0); for (const arm of [c.r, c.u, c.r.map(n => -n), c.u.map(n => -n)]) for (const j of moving ? [0, 1] : [0]) { const t = moving ? ((d.v.gift || 0) / 3.15 + j / 2) % 1 : .8, tail = Math.max(0, t - .34), k = d.v.give * d.here * (moving ? Math.sin(Math.PI * t) : .6); gl.uniform3fv(edgeP.u.A, d.mid.map((n, i) => n + arm[i] * far * tail)); gl.uniform3fv(edgeP.u.B, d.mid.map((n, i) => n + arm[i] * far * t)); gl.uniform1f(edgeP.u.a, .3 * GIVING * k); gl.uniform1f(edgeP.u.b1, .7); gl.uniform1f(edgeP.u.run, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.uniform1f(edgeP.u.b1, 0); }
  /* each word has a small star of its own round its logo, always turning, so its depth shows */
  const fine = Math.min(1, Math.max(.6, canvas.clientWidth / 1000)) * Math.max(1, W / canvas.clientWidth * .8);
  for (const d of draws) if (d.here > .05) d.v.pts.forEach((p, i) => { const S = .4 * d.here * (1 + .2 * p.open), a0 = beat * .5 * (i % 2 ? -1 : 1) + i, tip = (sg, k) => k < 0 ? p.at.map((m, j) => m + d.axis[j] * S * sg) : p.at.map((m, j) => m - d.axis[j] * S * sg / 3 + S * .943 * (Math.cos(a0 + k * third + (sg < 0 ? Math.PI : 0)) * d.front[j] + Math.sin(a0 + k * third + (sg < 0 ? Math.PI : 0)) * d.side[j]));
    gl.useProgram(edgeP.p); gl.uniform1f(edgeP.u.w, 11 * fine); gl.uniform2f(edgeP.u.dz, VP[3]*p.at[0] + VP[7]*p.at[1] + VP[11]*p.at[2] + VP[15], S);
    for (const sg of [1, -1]) { const V = [-1, 0, 1, 2].map(k => tip(sg, k)); gl.uniform3fv(edgeP.u.hue, sg > 0 ? LINE : d.hue.map(n => n * .8 + .2)); gl.uniform1f(edgeP.u.b0, 0); gl.uniform1f(edgeP.u.b1, 0); gl.uniform1f(edgeP.u.a, .75 * d.here * (.3 + .7 * d.v.say) * (1 - .8 * p.open) * (1 - .5 * Math.max(...d.v.pts.map(x => x.open)))); for (const [x, y] of [[0,1],[0,2],[0,3],[1,2],[2,3],[3,1]]) { gl.uniform3fv(edgeP.u.A, V[x]); gl.uniform3fv(edgeP.u.B, V[y]); gl.drawArrays(gl.TRIANGLES, 0, 6); } } });
  gl.useProgram(edgeP.p); gl.uniform2f(edgeP.u.dz, 0, 0);
  /* the six ways: each joins its own point on every star, root to crown. Brighter between two stars as their points are solved */
  if (window.inner) for (const [i, w, l] of Object.entries(inner.WAYS).map(([w, l], i) => [i, w, l])) { const P = draws.map(d => d.v.pts.find(p => p.s === l.s && p.k === l.k).at); gl.uniform3fv(edgeP.u.hue, l.c);
    for (let j = 0; j + 1 < P.length; j++) { const d = draws[j], e = draws[j + 1], on = (inner.has(d.v.m.dataset.id, w) + inner.has(e.v.m.dataset.id, w)) / 2, a = bold * (.3 + .7 * on) * Math.max(far * .5, Math.max(d.here, e.here) * .42 * (.14 + .86 * Math.max(d.v.say, e.v.say))); if (a < .01) continue; gl.uniform1f(edgeP.u.w, 11 + 8 * on); gl.uniform3fv(edgeP.u.A, P[j]); gl.uniform3fv(edgeP.u.B, P[j + 1]); gl.uniform1f(edgeP.u.a, a); gl.uniform1f(edgeP.u.b0, 0); gl.uniform1f(edgeP.u.b1, 0); gl.uniform1f(edgeP.u.run, i / 6 + j / 7); gl.drawArrays(gl.TRIANGLES, 0, 6); } }
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  const slim = tall.matches ? .85 : Math.min(1, Math.max(.66, canvas.clientWidth / 1400));      // smaller where the star stands close to the words beside it
  for (const d of draws) { const r = d.live && !tall.matches && d.v.text?.getBoundingClientRect(), seen = document.documentElement.clientWidth, mid = d.v.spot?.[0] ?? 0; d.from = r && r.right < mid ? r.right + 6 : 0; d.to = r && r.left > mid ? r.left - 6 : seen; }
  for (const d of draws) d.v.pts.forEach((p, i) => {
    const grow = Math.max(d.here, p.s === 'w' ? d.far : 0); if (grow < .02) return;
    const s = (.42 - .12 * d.here + .1 * d.far / (d.far + d.here + 1e-6)) * grow * ease(p.born = Math.min(1, (p.born || 0) + (p.coin ? dt / .7 : 0))) * (1 + .24 * p.open), M = face(...p.at, i), D = M.map((n, j) => j < 12 ? n * s : n);
    const lit = (size, glow, mark, own) => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.useProgram(lightP.p); gl.uniformMatrix4fv(lightP.u.VP, false, VP); gl.uniformMatrix4fv(lightP.u.M, false, M); gl.uniform1f(lightP.u.s, size); gl.uniform3fv(lightP.u.hue, own ? own : p.s === 't' ? LINE : d.hue.map(n => n * .75 + .25)); gl.uniform1f(lightP.u.glow, glow); gl.uniform1f(lightP.u.mark, mark); gl.uniform1f(lightP.u.pale, d.v.d[p.s][p.k][2][0][4] === 1 ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, p.coin.logo); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); };
    if (p.coin) { lit(.3 * grow, .9 * (1 - p.open), 0); if (p.open > .02) { const f = p.form ??= forms?.pick(d.v.d[p.s][p.k][2][0][0], d.v.m.dataset.id) || 0; if (f) { lit(1.3 * grow, .34 * p.open, 0, f.hue); forms.draw(f, VP, c, p.at, .42 * d.here * slim, p.open, beat); const mote = moteP.u; gl.useProgram(moteP.p); gl.uniformMatrix4fv(mote.VP, false, VP); gl.uniform3fv(mote.at, p.at); gl.uniform3fv(mote.R, c.r); gl.uniform3fv(mote.U, c.u); gl.uniform3fv(mote.F, c.f); gl.uniform1f(mote.s, .42 * d.here * slim); gl.uniform1f(mote.open, p.open); gl.uniform1f(mote.t, beat); gl.uniform1f(mote.px, H / 300); gl.uniform3fv(mote.hue, f.hue); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, 110); gl.depthMask(true); gl.disable(gl.BLEND); } else lit(.42 * grow * (.7 + .3 * p.open), .12 * p.open, p.open); } }
    if (d.live) { const w = VP[3]*M[12] + VP[7]*M[13] + VP[11]*M[14] + VP[15], q = j => (VP[j]*M[12] + VP[4+j]*M[13] + VP[8+j]*M[14] + VP[12+j]) / w, x = (q(0) * .5 + .5) * canvas.clientWidth, y = (.5 - q(1) * .5) * canvas.clientHeight, dia = (.74 * s + (tall.matches ? .08 : .13) * d.here) / .31998 / w * canvas.clientHeight;
      p.a.style.setProperty('--d', Math.max(48, dia) + 'px'); const R = .42 * d.here * slim / .31998 / w * canvas.clientHeight / 2; p.spot = [x, y, R]; p.a.style.setProperty('--r', Math.max(R + 7, dia / 2 + 5) + 'px'); p.a.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; const half = (p.wide ||= p.a.firstElementChild.offsetWidth) / 2 + 8; p.a.style.setProperty('--x', (Math.max(0, d.from + half - x) - Math.max(0, x + half - d.to)) + 'px'); const f = Math.min(1, Math.max(0, (d.top - y - dia / 2 - (p.s === 't' ? 30 : 6)) / 40)); p.a.style.setProperty('--f', f * d.near); p.a.classList.toggle('under', f < .4); const nh = ((p.slimw ||= p.a.lastElementChild.scrollWidth) / 2) + 8; p.a.style.setProperty('--n', (Math.max(0, d.from + nh - x) - Math.max(0, x + nh - d.to)) + 'px'); p.a.classList.toggle('tight', p.s === 'w' && y - Math.max(R + 7, dia / 2 + 5) - 46 < 70); }
  });
  if (film) film.end(.55);
  if (field.busy && performance.now() > lull) field.busy = false;
};
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); field.seen = null; root.classList.remove('stars'); });
field.levels = levels; new ResizeObserver(() => { stale = true; for (const v of levels) for (const p of v.pts) p.wide = p.slimw = 0; field.kick(); }).observe(canvas); field.kick();

})();
