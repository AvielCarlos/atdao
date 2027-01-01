/* The last question. It waits until the inner shapes of all seven stars are open, and then the major star asks it: what radiates from the center of infinity?
   The seven lights leave the spine and run along one endless line, whose crossing is its center. Every answer is met with a reply and lights one of the seven,
   and together the seven describe the answer without naming it. Solving it draws everything into the center, and then sends it out again.
   What someone types stays on the page: it is never kept or sent. Whether it was answered is kept beside the stars, in this browser. */
(() => {
if (!window.inner || !window.stars) return;
const SEVEN = [1, 9/8, 32/27, 4/3, 3/2, 128/81, 16/9].map(n => n * 130.81);      // the site's own seven notes, root to crown
const QUESTION = 'What Radiates from The Center of Infinity?', { ids, LEVEL, SHAPE, name, hueOf, chord, tone } = inner._, TAU = Math.PI * 2, { found } = stars, DONE = 'center';
/* ---------- answers ---------- */
/* compassion, as people write it in many languages. Add one: put it in the list, in small letters */
const YES = ['compassion', 'compasion', 'compasión', 'compaixão', 'compassione', 'mitgefühl', 'medeleven', 'medfølelse', 'medkänsla', 'współczucie', 'сострадание', 'співчуття', 'συμπόνια', 'merhamet', 'karuna', 'karuṇā', 'करुणा', 'করুণা', 'ਦਇਆ', '慈悲', '慈', '悲', '同情心', '思いやり', '자비', '연민', 'rahma', 'rahmah', 'رحمة', 'رحمه', 'שפקת', 'rachamim', 'רחמים', 'חמלה', 'huruma', 'misericordia', 'lòng từ bi', 'từ bi', 'ubuntu', 'aroha'];
/* near answers, and the ones people reach for first. Each reply is true, and points a little further in. First match wins */
const NEAR = [
 [/\b(love|amor|amour|liebe|agape|metta|bhakti|loving kindness|lovingkindness)\b/, 'So close. What is love called when it meets someone who is hurting, and stays?'],
 [/\b(kindness|kind|care|caring|mercy|empathy|sympathy|benevolence|gentleness|tenderness|goodness|generosity|giving|forgiveness|grace)\b/, 'Very near. There is one word that holds this, and feeling with someone, and doing something about it.'],
 [/\b(god|allah|christ|jesus|buddha|brahman|divine|holy|spirit|source|creator|krishna)\b/, 'Many people give it that name. What would it feel like to be close to it, on your worst day?'],
 [/\b(tao|dao|the way|balance|harmony|oneness|unity|one)\b/, 'That is how it moves. What does it feel like, when it reaches a person?'],
 [/\b(me|myself|i|i am|you|us|we|self|soul|heart|humanity|everyone|people)\b/, 'You are standing in the right place. What comes out of you, at your best?'],
 [/\b(light|energy|radiation|photons?|heat|warmth|sun|stars?|gravity|waves?|vibration|frequency|sound|hawking radiation)\b/, 'It does shine. But this kind is only seen when someone receives it.'],
 [/\b(consciousness|awareness|mind|thought|wisdom|knowledge|truth|intelligence|understanding|presence)\b/, 'That is how it sees. What does it do, once it has seen?'],
 [/\b(life|living|vitality|creation|creativity|growth|birth|joy|happiness|bliss|peace|freedom|pleasure|beauty|hope|enlightenment)\b/, 'That grows wherever it lands. What is the thing itself?'],
 [/\b(everything|all|universe|infinity|infinite|eternity|existence|being|reality|space|time|possibility)\b/, 'All of it comes from there. What holds all of it gently?'],
 [/\b(nothing|nothingness|void|emptiness|zero|silence|stillness|darkness|0)\b/, 'It is quiet enough for that. And still something reaches you from it. What?'],
 [/\b(power|force|strength|will)\b/, 'It is stronger than that, and it never pushes.'],
 [/\b(42|forty two)\b/, 'Good guess. That is how many points you solved to get here. What were they for?'] ];
const OTHER = ['Look at what has just lit up.', 'Not that, and it was worth asking.', 'The line bends, and comes back to the middle.', 'Look for what the seven have in common.'];
const FACETS = ids.map(k => LEVEL[k].facet), WIDE = 'Seven ways of doing one thing. What is the thing?';
const clean = s => s.normalize('NFKC').toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{M}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const apart = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] !== b[j-1])); return d[a.length][b.length]; };
function judge(text) {
  const s = clean(text); if (!s) return { empty: true }; const words = s.split(' ');
  if (!/\b(not|no|never|isn't|without|nor)\b/.test(s) && (YES.some(y => y.length < 4 && /[^\x00-\x7f]/.test(y) ? s === y : (' ' + s + ' ').includes(' ' + y + ' ')) || words.some(w => w === 'compassionate' || (w.length > 7 && apart(w, 'compassion') < 3)))) return { yes: true };
  const n = NEAR.find(([r]) => r.test(s)); return { say: n ? n[1] : null }; }

/* ---------- the room ---------- */
const el = (t, p = {}, ...k) => { const n = Object.assign(document.createElement(t), p); n.append(...k); return n; }, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches || !!window.field?.still?.();
const box = el('dialog', { id: 'center' }), cv = el('canvas'), g = cv.getContext('2d'), ask = el('h2', { id: 'center-q', tabIndex: -1 }), say = el('p', { className: 'reply' }), list = el('ol', { className: 'lit' }), tell = el('div', { className: 'tell' }), shut = el('button', { type: 'button', className: 'shut', textContent: 'Leave', onclick: () => box.close() });
const input = el('input', { type: 'text', maxLength: 80, autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' }), form = el('form', {}, input, el('button', { className: 'go', textContent: 'Answer' })), nudge = el('button', { type: 'button', className: 'quiet', textContent: 'A nudge' });
input.setAttribute('aria-labelledby', 'center-q'); input.setAttribute('autocapitalize', 'off'); cv.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status'); box.setAttribute('aria-labelledby', 'center-q'); list.setAttribute('aria-label', 'What the seven lights say');
const panel = el('div', { className: 'asking' }, ask, form, say, list, nudge); box.append(cv, shut, panel, tell); document.body.append(box);
let phase = '', at0 = 0, last = 0, raf = 0, timers = [], lit = 0, tries = 0, W = 0, H = 0, heat = 0, run = 0, hues = [], sent = null;
const later = (ms, f) => timers.push(setTimeout(f, ms)), go = p => { phase = p; at0 = performance.now(); box.dataset.phase = p; }, ready = () => found.has(DONE) || ids.every(inner.full);
const fit = () => { river?.fit(); W = box.clientWidth; H = box.clientHeight; const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
function open() {
  if (!ready()) return false; timers.forEach(clearTimeout); timers = []; lit = tries = heat = run = 0; hues = ids.map(hueOf); list.replaceChildren(); tell.replaceChildren(); say.textContent = ''; input.value = ''; sent = null; nudge.hidden = false;
  ask.setAttribute('aria-label', QUESTION); ask.replaceChildren(...QUESTION.split(' ').flatMap((w, i) => { const s = el('span', { textContent: w }); s.style.setProperty('--i', i); s.setAttribute('aria-hidden', 'true'); return [s, ' ']; }));
  if (!box.open) box.showModal(); fit(); go('come'); last = performance.now(); tick(); ids.forEach((_, i) => tone(SEVEN[i], 3.5, .05, i * .38)); shut.focus({ preventScroll: true });
  later(still() ? 300 : 4200, () => { go('ask'); tone(55, 6, .1); ask.focus({ preventScroll: true }); }); later(still() ? 400 : 7600, () => { if (phase === 'ask' && matchMedia('(pointer:fine)').matches && document.activeElement === ask) input.focus({ preventScroll: true }); }); return true; }
function light() {                                                // one of the seven speaks
  if (lit >= 7) return false; const i = lit++, li = el('li', { textContent: FACETS[i] }); li.style.setProperty('--c', hues[i]); list.append(li); tone(SEVEN[i] * 2, 2.6, .07); return true; }
const spell = n => 'compassion'.split('').map((c, i) => i < n || i > 9 - Math.max(0, n - 2) ? c : '·').join(' ');
function help() { if (phase !== 'ask') return; if (light()) say.textContent = lit === 7 ? WIDE : 'One of the seven lights up.'; else { run = Math.min(5, run + 1); say.textContent = run === 1 ? WIDE + ' It has ten letters in English.' : spell(run - 1); } }
nudge.onclick = help;
form.addEventListener('submit', e => { e.preventDefault(); if (phase !== 'ask') return; const j = judge(input.value); if (j.empty) return input.focus(); if (j.yes) return solve(); tries++; sent = { t: performance.now() }; tone(146.8, 2.2, .06); tone(155.6, 2.2, .03, .1); light(); say.textContent = j.say || (lit === 7 ? WIDE : OTHER[(tries - 1) % OTHER.length]); input.select(); });
const WORDS = [['compassion', 'en'], ['करुणा', 'sa'], ['慈悲', 'zh'], ['رحمة', 'ar'], ['רחמים', 'he'], ['συμπόνια', 'el'], ['misericordia', 'la']], DRAW = 2.4, HUSH = 1.3, OUT = 7;
function solve() { input.blur(); while (lit < 7) lit++; say.textContent = ''; go('draw'); [...SEVEN].reverse().forEach((f, i) => tone(f * 2, 1.6, .05, i * .26)); const s = still(); later(s ? 100 : (DRAW + HUSH) * 1000, () => { go('out'); chord(8); [0, 1, 2, 3, 4, 5, 6].forEach(i => tone(SEVEN[i] * 2, 5, .05, .5 + i * .55)); try { s || navigator.vibrate?.([20, 80, 20, 80, 120]); } catch {} }); later(s ? 400 : (DRAW + HUSH + 5.6) * 1000, done); }
const b = (t, f, c = '') => el('button', { type: 'button', textContent: t, onclick: f, className: c });
function done() {
  const first = !found.has(DONE); found.add(DONE); stars._.keep(); if (first) window.growth?.act?.(30); const h = el('h2', { tabIndex: -1, textContent: 'True Compassion' });
  tell.replaceChildren(h, el('p', { className: 'big', textContent: 'The center of infinity is everywhere, so it is also where you are sitting.' }),
    el('p', { textContent: 'You noticed, felt, imagined, understood, helped, included yourself, and stayed. That was never seven things. It radiates from anyone who does one of them, and it doesn’t run out by being given.' }), el('p', { className: 'big', textContent: 'Who will feel it first?' }), inner._.carry(),
    el('div', { className: 'row' }, b('Go and let it out', () => box.close(), 'go'), b('Watch it again', () => { tell.replaceChildren(); solve(); }), ...(found.has('major') || ids.every(k => found.has(k)) ? [b('See the major star', () => { box.close(); stars.open('major'); })] : []))); go('told'); h.focus({ preventScroll: true }); tell.scrollTop = 0; paint(); }

/* ---------- the river: thousands of motes that run along the endless line, gather at its center, and go out from it ---------- */
const river = (() => { try {
  const c = el('canvas'), gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false }); if (!gl) return null; const few = matchMedia('(pointer: coarse)').matches, N = few ? 9000 : 20000, film = window.Glow?.(gl, few);
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `uniform vec2 res;uniform vec3 at;uniform float t,yaw,trace,k,o,heat,far,px,dim,num,hush;uniform vec3 hues[7];out vec3 c;
float h(float i,float n){uint x=uint(i)*747796405u+uint(n*10.)*2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;x=(x>>22u)^x;x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return float(((x>>22u)^x)>>8u)/16777216.;}
void main(){float i=float(gl_VertexID),u=i/num,a,r1=h(i,1.),r2=h(i,2.),r3=h(i,3.);int w=int(mod(i,7.));vec3 own=hues[w],warm=vec3(1.,.95,.86);vec2 q;float l=1.,s=1.;
if(o<0.){
 if(r1<.86){ /* the line itself: a bright core with loose strands winding round it */
  float lane=h(i,4.),speed=.05+.09*lane;a=1.5708+6.2832*fract(h(i,5.)+t*speed);float S=sin(a),C=cos(a),d=1.+S*S,x=C/d*1.06,y=S*C/d*1.15,z=.42*sin(2.*a);
  float strand=floor(r3*3.),loose=pow(r2,2.5),wide=.05+.022*sin(a*3.+t*.4)+.10*loose*(h(i,8.)-.3),turn=2.0944*strand+a*6.+t*.45+(h(i,9.)-.5)*(.5+5.*loose);if(h(i,10.)<.22)wide=.006*h(i,11.);vec3 v=vec3(x,y,z)+vec3(cos(turn)*.6,sin(turn),sin(turn*.7))*wide;
  float X=v.x*cos(yaw)-v.z*sin(yaw),Z=v.x*sin(yaw)+v.z*cos(yaw),m=2.6/(2.6+Z);float fall=pow(k,.6+r3);float spin=(1.-k)*(1.5+2.*r2);vec2 e=vec2(X*m,v.y*m)*fall;q=at.xy+vec2(e.x*cos(spin)-e.y*sin(spin),-e.x*sin(spin)-e.y*cos(spin))*at.z;
  float drawn=mod(a-1.5708,6.2832)/6.2832;l=smoothstep(trace+.001,trace-.06,drawn)*(1.05-.7*loose)*(.5+.8*pow(max(0.,.5+.5*sin(a*2.-t*.8+strand*2.1)),3.))*(.8+.55*heat);s=(.8+1.1*pow(h(i,12.),4.))*m;float j=fract(a/6.2832+t*.012+strand/21.)*7.;int j0=int(j);own=mix(hues[j0],hues[j0==6?0:j0+1],smoothstep(.2,.8,fract(j)));c=mix(own,warm,wide<.01?.85:.12);
 }else{ /* what comes out of the center while it waits: more with every light that is lit */
  float life=fract(r2+t*(.035+.05*r3));a=6.2832*h(i,6.)+.5*life+.3*sin(t*.2+r2*6.);q=at.xy+vec2(cos(a),sin(a))*at.z*(.05+1.5*life)*k;l=sin(life*3.1416)*(.12+.75*heat)*step(h(i,7.),.25+.75*heat)*k*trace;s=.7+.8*r3;c=mix(own,warm,.25);}
}else{ /* and then it goes out: seven waves, each a shell of light, without an end */
  float wave=floor(r1*7.),life=o*.19-wave*.095-r2*.05;if(r3>.55)life=o*(.07+.06*h(i,8.))-r2*.6;float run=life;life=fract(max(life,0.));float petal=.5+.5*cos(6.*(6.2832*h(i,6.)));
  a=6.2832*h(i,6.)+.22*life;float R=far*life*(r3>.55?.5+.6*h(i,4.):1.-.07*pow(h(i,4.),2.)+.035*petal);q=at.xy+vec2(cos(a),sin(a))*(6.+R);l=1.9*step(0.,run)*smoothstep(0.,.06,life)*pow(max(0.,1.-life),.9)*(r3>.55?.7:1.)*dim;s=1.+1.8*life*h(i,9.)+.6*h(i,3.5);c=mix(r3>.55?own:hues[int(wave)],warm,.18+.5*exp(-life*9.));l*=1.-.93*hush*(1.-smoothstep(.85,1.5,length((q-at.xy)/vec2(min(res.x*.5,330.),res.y*.42))));}      /* the words get a quiet place */
gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);gl_PointSize=max(1.5,s*px*2.6);c*=l*(gl_PointSize>1.6?1.:.8);}`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'in vec3 c;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);o=vec4(c*exp(-d*3.2)*smoothstep(1.,.5,d)*.62,1.);}')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = n => gl.getUniformLocation(p, n), at = Object.fromEntries(['res', 'at', 't', 'yaw', 'trace', 'k', 'o', 'heat', 'far', 'px', 'dim', 'num', 'hush', 'hues'].map(n => [n, u(n)])), vao = gl.createVertexArray(); let d = 1, lost = false; c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; c.remove(); });
  return { c, get on() { return !lost; }, draw(v) { const w = Math.round(W * d), h = Math.round(H * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } if (film) film.begin(w, h); gl.viewport(0, 0, w, h); gl.clearColor(4 / 255, 2 / 255, 8 / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
    gl.uniform2f(at.res, W, H); gl.uniform3fv(at.at, v.at); gl.uniform3fv(at.hues, v.hues); for (const n of ['t', 'yaw', 'trace', 'k', 'o', 'heat', 'far', 'dim', 'hush']) gl.uniform1f(at[n], v[n]); gl.uniform1f(at.num, N); gl.uniform1f(at.px, d * Math.max(.8, Math.min(1.25, Math.min(W, H) / 700))); gl.drawArrays(gl.POINTS, 0, N); if (film) film.end(.7); }, fit() { d = Math.min(devicePixelRatio || 1, few ? 1.5 : 2); } };
} catch (e) { console.warn('center', e); return null; } })();
if (river) { box.prepend(river.c); river.c.setAttribute('aria-hidden', 'true'); river.c.className = 'river'; cv.classList.add('over'); }
const rgb = {}, three = h => rgb[h] ||= (() => { const q = el('canvas').getContext('2d', { willReadFrequently: true }); q.fillStyle = h; q.fillRect(0, 0, 1, 1); return [...q.getImageData(0, 0, 1, 1).data].slice(0, 3).map(n => (n / 255) ** 1.3); })();

/* ---------- drawing: seven lights on one endless line, and what comes from its center ---------- */
const ease = k => (k = Math.max(0, Math.min(1, k))) * k * (3 - 2 * k), rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const glows = {}, glow = c => glows[c] ||= (() => { const n = el('canvas'); n.width = n.height = 128; const q = n.getContext('2d'), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.07, '#fff'); r.addColorStop(.18, c); r.addColorStop(.5, `color-mix(in srgb,${c} 22%,transparent)`); r.addColorStop(1, 'transparent'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return n; })();
function tick() {
  cancelAnimationFrame(raf); if (!box.open) return; raf = requestAnimationFrame(tick); const now = performance.now(), dt = Math.min(.05, (now - last) / 1000), t = now / 1000, e = (now - at0) / 1000, calm = still(); last = now;
  /* while it asks, the line takes the room the words leave: under them, or beside them on a phone held sideways */
  const wet0 = river?.on, asks = phase === 'ask' || phase === 'come', flat = H < 520 && W > H * 1.2, end = nudge.offsetTop + nudge.offsetHeight + panel.offsetTop + 18, room = flat ? H - 90 : H - end - 26, go3 = [asks && flat ? W * .75 : W / 2, asks ? (flat ? H * .56 : end + room / 2) : H / 2, asks ? Math.min(W * (flat ? .2 : .4), room * (wet0 ? .84 : .98), 430) : Math.min(W * .4, H * .42, 430)];
  spot = spot ? spot.map((v, i) => v + (go3[i] - v) * (1 - Math.exp(-dt * 2.5))) : go3; const [cx, cyNow, A] = spot, T = calm ? 0 : t;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const wet = river?.on; if (wet) g.clearRect(0, 0, W, H); else { g.fillStyle = '#040208'; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const inK = phase === 'draw' ? ease(e / DRAW) : phase === 'out' || phase === 'told' ? 1 : 0, came = phase === 'come' ? e : 99, o = phase === 'out' ? e : phase === 'told' ? OUT + e : -1, yaw = .5 * Math.sin(T * .22), ca = Math.cos(yaw), sa = Math.sin(yaw);
  heat += ((phase === 'ask' ? lit / 7 : phase === 'draw' ? 1 : 0) - heat) * (1 - Math.exp(-dt * 1.5));
  /* a point of the endless line, slowly turning in space */
  const P = (a, k = 1) => { const s = Math.sin(a), c = Math.cos(a), q = 1 + s * s, x = c / q * 1.06, y = s * c / q * 1.15, z = .42 * Math.sin(2 * a), X = x * ca - z * sa, Z = x * sa + z * ca, m = 2.6 / (2.6 + Z); return [cx + X * m * A * k, cyNow - y * m * A * k, m]; };
  if (wet) river.draw({ at: spot, t: T + (calm ? 9 : 0), yaw, trace: Math.min(1.1, Math.max(0, came - 1.6) / 2.4 * 1.1), k: 1 - inK, o: calm && o >= 0 ? 30 : o, heat, far: Math.hypot(W, H) * .62, dim: phase === 'told' ? 1 - .5 * ease(e / 2) : 1, hush: phase === 'told' ? ease(e / 1.5) : 0, hues: hues.flatMap(three) });
  /* rays from the center: few at first, more with every light that is lit */
  if (inK < 1 && !wet) { const n = 90; for (let i = 0; i < n; i++) { const a = rnd(i) * TAU, r = (rnd(i, 2) + T * (.05 + .07 * rnd(i, 3))) % 1, d = (.04 + r * 1.5) * A * (1 - inK), al = Math.sin(r * Math.PI) * (.1 + .5 * heat) * (1 - inK) * Math.min(1, came / 3); if (i / n > .25 + .75 * heat) continue; g.globalAlpha = al; g.strokeStyle = hues[i % 7]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + Math.cos(a) * d, cyNow + Math.sin(a) * d); g.lineTo(cx + Math.cos(a) * (d + 14 + 40 * r), cyNow + Math.sin(a) * (d + 14 + 40 * r)); g.stroke(); } }
  const trace = Math.min(1, Math.max(0, came - 1.6) / 2.4), k = 1 - inK;
  if (k > .01 && !wet) for (const [w, al, col] of [[9, .1, '#d9b8ff'], [1.5, .75, '#fff6e6']]) { g.globalAlpha = al * (phase === 'draw' ? k : 1); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); const n = Math.round(160 * trace); for (let i = 0; i <= n; i++) { const p = P(Math.PI / 2 + i / 160 * TAU, k); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } if (n) g.stroke(); }
  /* the seven leave the spine, one after another, and join the line */
  if (k > .01) hues.forEach((h, i) => { const f = ease((came - .3 - i * .28) / 2), q = P(T * .2 + i / 7 * TAU + inK * 5, k), sx = cx, sy = H * (.88 - .76 * i / 6), on = i < lit, x = sx + (q[0] - sx) * f, y = sy + (q[1] - sy) * f, r = (on ? 34 : 22) * (.8 + .2 * q[2]) * (.6 + .4 * k); g.globalAlpha = (on ? 1 : .55) * Math.min(1, came / .6 + .1) * (.35 + .65 * k); g.drawImage(glow(h), x - r, y - r, 2 * r, 2 * r);
    if (on) { g.globalAlpha = .28 * k; g.strokeStyle = h; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx, cyNow); g.lineTo(x, y); g.stroke(); } });
  if (sent) { const q = (now - sent.t) / 1600; if (q > 1) sent = null; else { g.globalAlpha = .4 * Math.sin(q * Math.PI); g.strokeStyle = '#fff6e6'; g.lineWidth = 1.4; g.beginPath(); g.arc(cx, cyNow, 20 + A * .9 * (1 - q), 0, TAU); g.stroke(); } }      // an answer goes in
  { const r = phase === 'come' ? 26 * trace : inK < 1 ? 30 + 26 * heat + 20 * inK : o < 0 ? 16 : 16 + (wet ? 34 : 90) * ease(o / 2.5); g.globalAlpha = phase === 'told' ? .95 - .8 * ease(e / 1.5) : .95; g.drawImage(glow('#ffe6b8'), cx - r, cyNow - r, 2 * r, 2 * r); }
  if (phase === 'draw' && e > DRAW) { const q = Math.min(1, (e - DRAW) / HUSH); g.globalAlpha = .5 * Math.sin(q * Math.PI); g.strokeStyle = '#fff6e6'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cyNow, 24 * (1 - q) + 6, 0, TAU); g.stroke(); }
  /* and then it goes out, and keeps going */
  if (o >= 0) { const far = Math.hypot(W, H) * .62, dim = phase === 'told' ? .45 : 1, L = o; hues.forEach((h, i) => { for (const loop of [0, 7]) { const q = (L - i * .5 - loop) / 5.5; if (calm ? loop : q <= 0) continue; const u = calm ? (i + 1) / 8 : q % 1.28; if (u > 1) continue; g.strokeStyle = h; for (const [w, al] of wet ? [[1, .22]] : [[26, .07], [7, .16], [1.6, .7]]) { g.globalAlpha = al * dim * Math.min(1, u * 6) * (1 - u) ** .8; g.lineWidth = w * (1 + u); g.beginPath(); g.arc(cx, cyNow, 20 + far * u, 0, TAU); g.stroke(); } } });
    for (let i = 0; i < 260 && !wet; i++) { const q = (L * (.1 + .1 * rnd(i, 3)) - rnd(i, 2) * .5); if (q <= 0 && !calm) continue; const u = calm ? rnd(i, 2) : q % 1, a = rnd(i) * TAU + .25 * u, d = far * u * (.6 + .5 * rnd(i, 4)); g.globalAlpha = .8 * dim * Math.sin(u * Math.PI); g.fillStyle = i % 3 ? hues[i % 7] : '#fff6e6'; g.beginPath(); g.arc(cx + Math.cos(a) * d, cyNow + Math.sin(a) * d, .8 + 1.6 * u, 0, TAU); g.fill(); }
    const s = Math.min(W, H) * (H < 520 ? .14 : .17) * ease(o / 3), B = T * .3, cb = Math.cos(B), sb = Math.sin(B), pt = ([x, y, z]) => { [x, z] = [x * cb - z * sb, x * sb + z * cb]; [y, z] = [y * .92 - z * .39, y * .39 + z * .92]; const m = 3 / (3 + z); return [cx + x * m * s, cyNow - y * m * s]; };
    for (const [w, al, c] of [[8, .12, '#ffe6b8'], [1.5, .85, '#fff6e6']]) { g.globalAlpha = al * (phase === 'told' ? 1 - .8 * ease(e / 1.5) : 1) * ease(o / 2.5); g.strokeStyle = c; g.lineWidth = w; for (const r of [1, 1 / 3, 1 / 9]) { g.beginPath(); for (const [p, q] of SHAPE[3]) { g.moveTo(...pt(p.map(n => n * r))); g.lineTo(...pt(q.map(n => n * r))); } g.stroke(); } }
    if (phase === 'out') { g.globalCompositeOperation = 'source-over'; g.shadowColor = '#040208'; g.shadowBlur = 14; g.textAlign = 'center'; g.textBaseline = 'middle'; WORDS.forEach(([w], i) => { const u = calm ? .5 : (o - .8 - i * .25) / 4.6; if (u <= 0 || u >= 1) return; const a = -Math.PI / 2 + i / 7 * TAU, d = .66 + .34 * u; g.globalAlpha = Math.sin(u * Math.PI) * .95; g.fillStyle = '#fff6e6'; g.font = `${Math.round(Math.min(34, W * .055, H * .06))}px Marcellus,serif`; g.fillText(w, cx + Math.cos(a) * Math.min(W * .37, H * .62) * d, cyNow + Math.sin(a) * H * .4 * d, W); g.fillText(w, cx + Math.cos(a) * Math.min(W * .37, H * .62) * d, cyNow + Math.sin(a) * H * .4 * d); }); g.shadowBlur = 0; g.shadowColor = 'transparent'; } }
}
let spot = null; addEventListener('resize', () => { if (box.open) { fit(); spot = null; } });
box.addEventListener('close', () => { if (box.open) return; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; spot = null; });

/* ---------- on the page: once it is ready, the major star asks it ---------- */
const major = document.getElementById('major');
function paint() { if (!major) return; const r = ready(), d = found.has(DONE); major.classList.toggle('asks', r); major.classList.toggle('radiates', d); document.documentElement.classList.toggle('radiant', d); if (r) { major.setAttribute('aria-label', d ? 'The center of infinity. Open it again' : 'The last question is ready'); major.lastChild.textContent = d ? 'Radiant' : 'The last question'; } }
major?.addEventListener('click', e => { if (ready()) { e.stopImmediatePropagation(); open(); } }, true);
stars._.painted = paint; document.addEventListener('inner:changed', paint); paint();
window.center = { open, ready, judge, done: () => found.has(DONE), count: () => ids.filter(inner.full).length };
})();
