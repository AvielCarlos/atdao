/* Small sculptures made of light, one for each site at the front of a star's points. Each is an original form: it shows what the word is about,
   and only echoes the site in its color and outline. It is nobody's logo. Every part is a surface with a pose that moves over time.
   Add one: give it a hue and a list of parts, under the site's name as src/stars.json has it. A site with no form keeps its own logo, made of light. */
(() => {
const TAU = Math.PI * 2, { sin, cos, PI, abs, sign, pow, max, min } = Math;
const surf = (nu, nv, f) => { const P = [], N = [], I = [], e = 1e-3, sub = (a, b) => a.map((x, i) => x - b[i]);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, U = min(max(u, e), 1 - e), V = min(max(v, e), 1 - e), a = sub(f(U + e, V), f(U - e, V)), b = sub(f(U, V + e), f(U, V - e)), n = [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], l = Math.hypot(...n) || 1; P.push(...f(u, v)); N.push(...n.map(x => x / l)); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } return { P, N, I }; };
const tube = (n, r, f, k = 10) => surf(n, k, (u, v) => { const e = 1e-3, c = f(u), a = f(u - e), b = f(u + e), t = b.map((x, i) => x - a[i]), l = Math.hypot(...t) || 1, T = t.map(x => x / l), h = abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0], X = [T[1]*h[2] - T[2]*h[1], T[2]*h[0] - T[0]*h[2], T[0]*h[1] - T[1]*h[0]], m = Math.hypot(...X), x = X.map(q => q / m), y = [T[1]*x[2] - T[2]*x[1], T[2]*x[0] - T[0]*x[2], T[0]*x[1] - T[1]*x[0]], R = typeof r === 'function' ? r(u) : r; return c.map((q, i) => q + R * (cos(v * TAU) * x[i] + sin(v * TAU) * y[i])); });
const ball = (k = 1) => surf(28, 36, (u, v) => { const p = (a, q) => sign(a) * pow(abs(a), q), t = (u - .5) * PI, a = v * TAU; return [p(cos(t), k) * p(cos(a), k), p(sin(t), k), p(cos(t), k) * p(sin(a), k)]; });
const turned = pts => surf(40, 48, (u, v) => { const x = u * (pts.length - 1), i = min(pts.length - 2, Math.floor(x)), k = x - i, g = j => pts[max(0, min(pts.length - 1, j))], h = (a, b, c, d) => b + .5 * k * (c - a + k * (2*a - 5*b + 4*c - d + k * (3*(b - c) + d - a))), r = h(g(i-1)[0], g(i)[0], g(i+1)[0], g(i+2)[0]), y = h(g(i-1)[1], g(i)[1], g(i+1)[1], g(i+2)[1]); return [r * cos(v * TAU), y, r * sin(v * TAU)]; });
const ring = (r, w) => tube(72, w, u => [r * cos(u * TAU), 0, r * sin(u * TAU)], 8);
/* poses: 4 by 4, column by column */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; };
const at = (x, y, z, s = 1, sy = s, sz = s) => [s,0,0,0, 0,sy,0,0, 0,0,sz,0, x,y,z,1], rx = a => [1,0,0,0, 0,cos(a),sin(a),0, 0,-sin(a),cos(a),0, 0,0,0,1], ry = a => [cos(a),0,-sin(a),0, 0,1,0,0, sin(a),0,cos(a),0, 0,0,0,1], rz = a => [cos(a),sin(a),0,0, -sin(a),cos(a),0,0, 0,0,1,0, 0,0,0,1], pose = (...m) => m.reduce(mul);
const wave = (t, k = 0) => .5 + .5 * sin(t + k), WARM = [1, .95, .85];
const BALL = ball(), BLOCK = ball(.22);
const FORMS = {
  /* peace: a warm round stone that breathes on still water, and each breath leaves a ring */
  Headspace: { hue: [1, .5, .13], tilt: .34, parts: [
    { mesh: surf(30, 40, (u, v) => { const t = (u - .5) * PI, a = v * TAU, r = 1 + .035 * sin(3 * a + 1) * cos(t); return [r * cos(t) * cos(a), .93 * sin(t), r * cos(t) * sin(a)]; }), pose: t => { const b = .6 + .05 * sin(t * .9); return at(0, .12 + .04 * sin(t * .9), 0, b); } },
    ...[0, 1, 2].map(i => ({ mesh: ring(1, .016), soft: t => { const q = (t * .14 + i / 3) % 1; return sin(q * PI) * .9; }, hue: [1, .78, .5], pose: t => { const q = (t * .14 + i / 3) % 1; return at(0, -.5, 0, .5 + .62 * q); } })) ] },
  /* pleasure: a song that opens like a flower. Three rounds of sound, one inside the other */
  Spotify: { hue: [.16, .92, .42], tilt: .5, turn: .25, parts: [
    { mesh: BALL, hue: WARM, pose: t => at(0, -.34, 0, .15 * (1 + .14 * pow(wave(t * 3), 3))) },
    ...[0, 1, 2].flatMap(r => Array.from({ length: 5 }, (_, i) => ({ mesh: tube(26, u => .05 * sin(PI * min(.97, max(.03, u))) + .016, u => { const a = (u - .5) * 1.5, R = .34 + .24 * r; return [R * sin(a) * .8, -.3 + .1 * r + .2 * cos(a * 2) * (1 + .5 * r), R * cos(a)]; }), light: t => .75 + .5 * pow(wave(t * 3, -r * .9), 3), pose: t => pose(ry(i * TAU / 5 + r * .63), at(0, 0, 0, 1 + .07 * pow(wave(t * 3, -r * .9), 3))) }))) ] },
  /* freedom: a written page that folds itself into a bird and leaves */
  Substack: { hue: [1, .42, .1], tilt: .8, sway: .5, parts: [
    ...[1, -1].flatMap(s => [
      { mesh: surf(14, 10, (u, v) => [s * (.05 + .98 * u), .2 * sin(u * PI) * .9, (v - .5) * (.74 - .5 * u) - .26 * u * u]), pose: t => pose(at(0, .05 * sin(t * 2.4 + 2), 0), rz(s * (.34 + .36 * sin(t * 2.4)))) },
      ...[0, 1, 2].map(i => ({ mesh: tube(16, .012, u => { const q = .12 + u * (.62 - .12 * i); return [s * (.05 + .98 * q), .2 * sin(q * PI) * .9 + .03, (i - 1) * .17 * (1 - .5 * q) - .26 * q * q]; }, 6), hue: WARM, light: () => 1.3, pose: t => pose(at(0, .05 * sin(t * 2.4 + 2), 0), rz(s * (.34 + .36 * sin(t * 2.4)))) })) ]),
    { mesh: surf(18, 14, (u, v) => { const r = .1 * pow(sin(PI * min(.995, max(.005, u))), .7), a = v * TAU; return [r * cos(a), r * .9 * sin(a) + .1 * u * u, .62 - 1.25 * u].map((x, i) => i === 2 ? -x : x); }), pose: t => at(0, .05 * sin(t * 2.4 + 2), 0) } ] },
  /* movement: a three-sided blade that never stops running its own track */
  Garmin: { hue: [.12, .62, 1], tilt: .42, sway: .5, parts: (() => { const path = u => { const a = u * TAU; return [.84 * cos(a), .24 * sin(2 * a), .84 * sin(a)]; }, D = surf(3, 1, () => [0, 0, 0]);
      const tip = [0, 0, .42], A = [-.3, -.06, -.26], B = [.3, -.06, -.26], C = [0, .2, -.2], tri = (a, b, c) => { const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]], l = Math.hypot(...n); return { P: [...a, ...b, ...c], N: [n, n, n].flat().map(x => x / l) }; }, T = [tri(tip, A, C), tri(tip, C, B), tri(A, B, C), tri(tip, B, A)], blade = { P: T.flatMap(x => x.P), N: T.flatMap(x => x.N), I: [...Array(12).keys()] };
      const run = (t, k) => { const u = t * .17 - k, p = path(u), q = path(u + .01), d = q.map((x, i) => x - p[i]), l = Math.hypot(...d), z = d.map(x => x / l), x0 = [z[2], 0, -z[0]], m = Math.hypot(...x0), x = x0.map(n => n / m), y = [z[1]*x[2] - z[2]*x[1], z[2]*x[0] - z[0]*x[2], z[0]*x[1] - z[1]*x[0]]; return [...x, 0, ...y, 0, ...z, 0, ...p, 1]; };
      return [{ mesh: tube(120, .018, path, 8), light: () => .8, pose: () => at(0, 0, 0) }, { mesh: blade, light: () => 1.15, pose: t => mul(run(t, 0), at(0, .06, 0, 1.3)) }, ...[1, 2, 3, 4, 5].map(k => ({ mesh: blade, soft: () => .5 - .08 * k, pose: t => mul(run(t, k * .05), at(0, .06, 0, 1.1 - .15 * k)) })), { mesh: BALL, hue: WARM, pose: t => at(0, .05 * sin(t * 2), 0, .12) }]; })() },
  /* nourishment: a full red bowl, still steaming, set down for you */
  'Food Network': { hue: [1, .16, .2], tilt: .42, turn: .12, parts: [
    { mesh: turned([[.02, -.62], [.24, -.62], [.27, -.55], [.5, -.42], [.76, -.12], [.84, .14], [.8, .15], [.7, -.1], [.42, -.34], [.02, -.4]]), pose: () => at(0, 0, 0) },
    ...Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = .63 * Math.sqrt((i + .4) / 15); return { mesh: BALL, hue: [[1, .78, .3], [1, .93, .7], [.55, .9, .4], [1, .5, .3]][i % 4], pose: t => at(r * cos(a), .1 - .22 * r * r + .012 * sin(t * 1.4 + i) + .06, r * sin(a), .145 + .02 * (i % 3)) }; }),
    ...[0, 1, 2].map(i => ({ mesh: tube(40, u => .03 * sin(PI * min(.98, max(.02, u))) + .004, u => [.1 * sin(u * 7 + i * 2), u * .7, .1 * cos(u * 5 + i * 2)]), hue: [1, .86, .76], soft: t => .2 + .45 * wave(t * .9, i * 2), pose: t => pose(at((i - 1) * .26, .26 + .05 * sin(t * .6 + i), .05 * (i - 1)), ry(t * .5 + i)) })) ] },
  /* play: a square of toy blocks that hops apart, lets the small one through, and clicks back together */
  Roblox: { hue: [.8, .88, 1], tilt: .3, sway: .7, parts: (() => { const hop = t => pow(max(0, sin(t * 1.15)), 2), base = t => pose(rz(.26), ry(.1 * sin(t)));
      return [...[-1, 0, 1].flatMap(x => [-1, 0, 1].filter(y => x || y).map(y => ({ mesh: BLOCK, hue: (x + y + 2) % 2 ? [.34, .62, 1] : [.9, .94, 1], pose: t => { const h = hop(t - .12 * abs(x + y)), g = .45 * (1 + .09 * h); return pose(base(t), at(x * g, y * g, .16 * h * (x * y ? 1 : -1)), rz(h * .5 * (x * y || 1)), at(0, 0, 0, .215)); } }))), { mesh: BLOCK, hue: [1, .8, .3], light: () => 1.2, pose: t => pose(base(t), at(0, 0, .6 * sin(t * 1.15)), rx(t * 1.15), ry(t * .8), at(0, 0, 0, .17)) }]; })() } };

window.Forms = gl => {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, `layout(location=0)in vec3 a;layout(location=1)in vec3 b;uniform mat4 VP,M;out vec3 n,w;void main(){vec4 q=M*vec4(a,1.);w=q.xyz;n=transpose(inverse(mat3(M)))*b;gl_Position=VP*q;}`));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `in vec3 n,w;uniform vec3 hue,F,R,U;uniform float a,soft,bright;out vec4 o;void main(){vec3 N=normalize(n);if(dot(N,F)>0.)N=-N;float v=max(0.,-dot(N,F)),rim=pow(1.-v,2.4);vec3 L=normalize(-F*.5-R*.55+U*.75);float d=max(0.,dot(N,L)),s=pow(max(0.,dot(reflect(F,N),L)),26.),back=max(0.,dot(N,normalize(R*.8-U*.5-F*.15)));
vec3 W=vec3(1.,.97,.9);vec3 c=hue*(.26+.4*d+.25*back+.22*v*v)+mix(hue,W,.5)*rim*1.5+W*(s*.55+.1*d);c*=bright;float k=soft*a;o=vec4(c*k,0.);o.a=min(1.,max(.72*k*step(.99,soft),max(o.r,max(o.g,o.b))));}`));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const u = Object.fromEntries(['VP', 'M', 'hue', 'F', 'R', 'U', 'a', 'soft', 'bright'].map(n => [n, gl.getUniformLocation(p, n)])), made = new Map();
  const load = m => { if (made.has(m)) return made.get(m); const vao = gl.createVertexArray(); gl.bindVertexArray(vao); for (const [i, d] of [m.P, m.N].entries()) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.I), gl.STATIC_DRAW); gl.bindVertexArray(null); const o = { vao, n: m.I.length }; made.set(m, o); return o; };
  return { has: n => !!FORMS[n], hue: n => FORMS[n].hue,
    /* draw one form at a place in the scene. open goes from 0 to 1 as it gathers out of its point of light */
    draw(name, VP, c, pos, size, open, t) { const f = FORMS[name], s = size * (.25 + .75 * open), frame = pose([...c.r, 0, ...c.u, 0, ...c.f.map(n => -n), 0, ...pos, 1], at(0, 0, 0, s), rx(f.tilt || 0), ry((f.turn ? t * f.turn : (f.sway || .35) * sin(t * .5)) + (1 - open) * 2.4));
      gl.useProgram(p); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.F, c.f); gl.uniform3fv(u.R, c.r); gl.uniform3fv(u.U, c.u); gl.uniform1f(u.a, open); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthFunc(gl.LEQUAL);
      for (const step of [0, 1, 2]) { gl.colorMask(step > 0, step > 0, step > 0, step > 0); gl.depthMask(!step); for (const q of f.parts) { if (!!q.soft !== (step === 2)) continue;      // depth first, so only the nearest surface shows; then the solid parts, then the soft ones
        const m = load(q.mesh); gl.bindVertexArray(m.vao); gl.uniformMatrix4fv(u.M, false, mul(frame, q.pose(t))); gl.uniform3fv(u.hue, q.hue || f.hue); gl.uniform1f(u.soft, q.soft ? q.soft(t) : 1); gl.uniform1f(u.bright, q.light ? q.light(t) : 1); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); } }
      gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); } }; };
})();
