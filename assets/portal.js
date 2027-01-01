/* The top three websites of each level, as three logos in an equilateral triangle around its lotus.
   A logo opens a little, like a portal, when it is pointed at, focused or pressed. On touch screens they open in turn by themselves.
   Choosing one draws it into the chakra while the other two turn to light, then bloom.js carries the visitor to that chakra's leaderboard.
   Everything is a plain link underneath: with no WebGL, or with motion paused or reduced, the same links just work. */
(() => {
const field = window.field, sets = [...document.querySelectorAll('.orbs')], root = document.documentElement; if (!field || !sets.length || !window.Coins) return;
const canvas = document.createElement('canvas'); canvas.id = 'portal'; canvas.setAttribute('aria-hidden', 'true');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return;
let K, sigil, disc, quad;
try {
K = Coins(gl);
const V = `layout(location=0)in vec2 q;uniform mat4 VP,M;uniform float s;out vec2 p;void main(){p=q*s;gl_Position=VP*M*vec4(p,0.,1.);}`;
sigil = K.prog(V, `in vec2 p;uniform vec3 hue;uniform float a,time,R,still,gather;out vec4 o;float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 v=b-a;t=clamp(dot(p-a,v)/dot(v,v),0.,1.);return length(p-a-v*t);}
void main(){vec2 v[3];for(int i=0;i<3;i++){float k=1.5708+2.0944*float(i);v[i]=R*vec2(cos(k),sin(k));}float l=0.,t;
for(int i=0;i<3;i++){float d=seg(p,v[i],v[(i+1)%3],t),run=pow(max(0.,.5+.5*cos(6.2832*(t-time*.16))),10.);l+=exp(-d*d*2600.)*(.5+.9*run)+exp(-d*9.)*.07;
d=seg(p,v[i],vec2(0.),t);run=pow(max(0.,.5+.5*cos(6.2832*(t-time*.3+float(i)/3.))),14.);l+=exp(-d*d*3600.)*(.1+run*(.7+gather*2.));}
float r=length(p);l+=exp(-pow(abs((r-R)*44.),2.))*.3+exp(-pow(abs((r-R*.5)*50.),2.))*.16;l*=smoothstep(R*1.5,R,r);o=vec4(mix(hue,vec3(1.,.97,.9),.25)*l*a,0.);}`);
disc = K.prog(V, `in vec2 p;uniform vec3 hue;uniform float a,time,open;out vec4 o;void main(){float r=length(p)/.74,k=atan(p.y,p.x),l=0.;float reach=1.06+.62*open;
for(int i=0;i<4;i++){float f=float(i)/3.,R=mix(1.05,reach,f)+.03*open*cos(k*(6.+float(i)*2.)+time*(i%2==0?.9:-.9));l+=exp(-pow(abs((r-R)*mix(26.,34.,f)),2.))*mix(.9,.35,f)*(.35+.65*open);}
float swirl=pow(max(0.,.5+.5*cos(k*6.+r*9.-time*2.4)),3.)*smoothstep(1.,1.1,r)*smoothstep(reach,1.1,r);l+=swirl*.55*open;l+=exp(-max(r-1.,0.)*mix(9.,3.6,open))*mix(.16,.5,open)*step(.9,r);
o=vec4(mix(hue,vec3(1.,.97,.9),.3*open)*l*a,0.);}`);
quad = K.quadV;
} catch (e) { console.warn('portal:', e.message); return; }
document.getElementById('field').after(canvas); root.classList.add('portals');

const SIZE = .58, LIFT = .04, TURN = Math.PI * 2 / 3, ease = t => (t = Math.min(1, Math.max(0, t))) * t * (3 - 2 * t), touch = matchMedia('(hover:none)'), tall = matchMedia('(max-aspect-ratio:95/100),(max-width:600px),(max-width:900px) and (min-height:500px)');
const levels = sets.map(el => ({ el, at: +el.dataset.at, links: [...el.querySelectorAll('a[data-k]')], text: [...el.parentElement.children].find(x => x !== el && !x.matches('.map')), coins: [], open: [0, 0, 0], want: -1, asked: false }));
const src = new Set(); let W = 0, H = 0, dpr = 1, trip = null, lull = 0;
let stale = true; const size = () => { stale = false; dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.width = Math.round(canvas.clientWidth * dpr); H = canvas.height = Math.round(canvas.clientHeight * dpr); };
const still = () => document.querySelector('[data-motion]')?.getAttribute('aria-pressed') === 'true' || matchMedia('(prefers-reduced-motion:reduce)').matches;
const dress = v => { if (v.asked) return; v.asked = true; v.links.forEach((a, k) => K.dress({ img: a.dataset.img, letter: a.dataset.letter, light: a.dataset.light === '1' }, 256).then(c => { v.coins[k] = c; field.kick(); })); };
for (const v of levels) v.links.forEach((a, k) => {
  const on = () => { v.want = k; wake(700); ahead(a.href); }, off = () => { if (v.want === k) v.want = -1; wake(700); };
  a.addEventListener('pointerenter', on); a.addEventListener('pointerdown', on); a.addEventListener('focus', on); a.addEventListener('pointerleave', off); a.addEventListener('pointercancel', off); a.addEventListener('blur', off);
  a.addEventListener('click', e => { if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || still() || !a.classList.contains('live')) return; e.preventDefault(); if (trip) return;
    trip = { v, k, t: 0, href: a.href }; field.busy = true; root.classList.add('going'); field.kick(); });
});
function ahead(url) { if (src.has(url)) return; src.add(url); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = url; document.head.append(l); }
function wake(ms) { lull = Math.max(lull, performance.now() + ms); field.busy = true; field.kick(); }
function home() { trip = null; field.zoom = 0; field.busy = false; root.classList.remove('going'); field.kick(); }
addEventListener('pageshow', e => { if (e.persisted) home(); });

field.seen = (c, dt) => {
  if (stale) size();
  const VP = Float32Array.from(c.vp); for (let i = 0; i < 4; i++) { VP[i*4] += c.offX * VP[i*4+3]; VP[i*4+1] += c.offY * VP[i*4+3]; }
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (trip) { trip.t += dt; field.zoom = ease(trip.t / 1.5); }
  const face = [...c.r, 0, ...c.u, 0, ...c.f.map(n => -n), 0], now = c.clock, draws = [];
  for (const v of levels) {
    const near = v.at in c.at ? c.at[v.at] : 0, far = c.path > .02 ? c.path : 0, show = Math.max(ease((near - .35) / .5), far), mine = trip?.v === v, hue = c.hues[v.at], live = near > .8 && !trip;
    const top = near > .8 && tall.matches && v.text ? v.text.getBoundingClientRect().top : Infinity;      // in a narrow window the text scrolls up over the logos
    v.links.forEach(a => a.classList.toggle('live', near > .8)); if (near > .02 || far) dress(v); if (show < .01) continue;
    const zoomed = far > near, mid = [0, c.step * v.at + (zoomed ? .2 : LIFT), 0], radius = zoomed ? 1.42 : c.aspect < .95 ? 1.34 : 1.52, t = mine ? trip.t : 0, lean = .05 * Math.sin(now * .35 + v.at);
    const turn = touch.matches && v.want < 0 && live ? Math.floor(now / 2.2) % 4 : -1;
    const B = new Float32Array([...face, ...mid, 1]);
    draws.push({ B, hue, v, show, zoomed, radius, t, mine });
    draws.at(-1).coins = v.links.map((a, k) => {
      const goal = v.want === k ? 1 : turn === k ? .55 * Math.sin(Math.PI * (now / 2.2 % 1)) : 0; v.open[k] += (goal - v.open[k]) * (1 - Math.exp(-dt * 9)); if (mine && trip.k === k) v.open[k] = Math.max(v.open[k], ease(t / .3));
      const o = v.open[k], went = mine && trip.k === k, in1 = went ? ease((t - .12) / 1.05) : 0, lost = mine && !went ? ease(t / .85) : 0;
      const ang = Math.PI / 2 + [0, TURN, -TURN][k] + lean + in1 * 2.1 + lost * .5, r = radius * (1 - in1) * (1 + lost * .35) * (.55 + .45 * show), x = r * Math.cos(ang), y = r * Math.sin(ang) + .05 * Math.sin(now * .9 + k * 2.1 + v.at) * (1 - in1);
      const k2 = v.seen?.[k], [bx, by] = k2 && field.push ? field.push(k2[0], k2[1]) : [0, 0], sx = k2 ? bx * .32 * k2[2] * c.aspect : 0, sy = k2 ? by * .32 * k2[2] : 0;      // a ripple from ripple.js carries the logos too
      const burst = went ? ease((t - 1.1) / .5) : 0, s = (zoomed ? .6 : SIZE) * show * (1 + .26 * o) * (1 + .35 * in1 + 1.3 * burst), z = .25 + .5 * o + in1 * .6;
      const M = K.mul(B, K.model(x + sx, y + sy, z, .34 * Math.sin(now * .6 + k * 1.9 + v.at) * (1 - o) + in1 * in1 * Math.PI * 2, -.06 + .05 * Math.sin(now * .7 + k))).map((n, i) => i < 12 ? n * s : n), D = K.mul(B, K.model(x + sx, y + sy, z - .12, 0, 0)).map((n, i) => i < 12 ? n * s : n);
      if (near > .8) { const w = VP[3]*M[12] + VP[7]*M[13] + VP[11]*M[14] + VP[15], at = i => (VP[i]*M[12] + VP[4+i]*M[13] + VP[8+i]*M[14] + VP[12+i]) / w, px = (at(0) * .5 + .5) * canvas.clientWidth, py = (.5 - at(1) * .5) * canvas.clientHeight, rest = (v.seen ??= [])[k] = [at(0) - bx, at(1) - by, w], d = .74 * s / .31998 / w * canvas.clientHeight; 
        a.style.setProperty('--d', Math.max(48, d) + 'px'); a.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`;
        const clear = Math.min(1, Math.max(0, (top - py - d / 2 - 34) / 40)); a.style.setProperty('--f', clear); a.classList.toggle('under', clear < .4); }
      return { M, D, o, s, gone: went ? burst : lost, c: v.coins[k] };
    });
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindVertexArray(quad);
  gl.useProgram(sigil.p); gl.uniformMatrix4fv(sigil.u.VP, false, VP); gl.uniform1f(sigil.u.time, now);
  for (const d of draws) { gl.uniformMatrix4fv(sigil.u.M, false, d.B); gl.uniform1f(sigil.u.s, d.radius * 1.5); gl.uniform1f(sigil.u.R, d.radius); gl.uniform3fv(sigil.u.hue, d.hue); gl.uniform1f(sigil.u.gather, d.mine ? ease(d.t / .6) : 0); gl.uniform1f(sigil.u.a, d.show * (d.zoomed ? .35 : .85) * (d.mine ? 1 - ease((d.t - .7) / .6) : 1)); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  gl.useProgram(disc.p); gl.uniformMatrix4fv(disc.u.VP, false, VP); gl.uniform1f(disc.u.time, now);
  for (const d of draws) for (const q of d.coins) { gl.uniformMatrix4fv(disc.u.M, false, q.D); gl.uniform1f(disc.u.s, 1.6); gl.uniform3fv(disc.u.hue, d.hue); gl.uniform1f(disc.u.open, q.o); gl.uniform1f(disc.u.a, d.show * (1 - q.gone)); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  for (const d of draws) for (const q of d.coins) if (q.c && q.s > .02 && q.gone < 1) K.draw(q.c, VP, q.M, c.eye, d.hue, { layers: d.zoomed ? 1 : 6, gone: q.gone });
  if (trip && trip.t > 1.05 && !trip.sent) { trip.sent = true; const y = c.step * trip.v.at + LIFT, w = VP[7] * y + VP[15], to = trip.href;
    const done = () => { location.href = to; }; window.bloom ? bloom.out({ x: ((VP[4] * y + VP[12]) / w * .5 + .5) * innerWidth, y: (.5 - (VP[5] * y + VP[13]) / w * .5) * canvas.clientHeight, hue: c.hues[trip.v.at] }).then(done) : done(); }
  if (!trip && field.busy && performance.now() > lull) field.busy = false;
};
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); field.seen = null; root.classList.remove('portals'); if (trip) location.href = trip.href; });
new ResizeObserver(() => { stale = true; field.kick(); }).observe(canvas); field.kick();
})();
