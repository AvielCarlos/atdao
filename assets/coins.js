/* A logo as a floating coin: cream or dark face, the logo unaltered and slightly raised. Shared by podium.js and portal.js.
   const C = Coins(gl); coin = await C.dress({img, letter, light}); C.draw(coin, VP, M, eye, hue, {layers, gone}) */
window.Coins = gl => {
const TAU = Math.PI * 2, COIN = .74, THICK = .085, data = [], put = (p, n, uv) => data.push(...p, ...n, ...uv);   // a flat cylinder with soft edges; z faces us
{ const n = 64, prof = [[COIN - .05, THICK, 1], [COIN - .015, THICK - .015, .6], [COIN, THICK - .05, 0], [COIN, .05 - THICK, 0], [COIN - .015, .015 - THICK, -.6], [COIN - .05, -THICK, -1]];
  for (const s of [1, -1]) for (let i = 0; i < n; i++) for (const q of [-1, i, i + 1]) { const a = q * TAU / n, r = q < 0 ? 0 : COIN - .05, x = r * Math.cos(a), y = r * Math.sin(a); put([x, y, s * THICK], [0, 0, s], [x * s / COIN * .5 + .5, .5 - y / COIN * .5]); }
  for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) for (const [dj, di] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) { const [r, z, nz] = prof[j + dj], a = (i + di) * TAU / n, c = Math.cos(a), s = Math.sin(a), f = Math.sqrt(1 - nz * nz * .98); put([r * c, r * s, z], [c * f, s * f, nz], [-1, -1]); } }
const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return { p, u: new Proxy({}, { get: (c, n) => c[n] ??= gl.getUniformLocation(p, n) }) }; };
const vao = sets => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [d, size, parts, div] of sets) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); let at = 0;
  for (const [loc, n] of parts) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, size * 4, at * 4); if (div) gl.vertexAttribDivisor(loc, 1); at += n; } } return v; };
const DUST = `uniform float gone;uniform vec3 hue;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec3 dissolve(vec3 c,vec2 p){if(gone<=0.)return c;float k=cloud(p*15.)*.55+cloud(p*41.)*.45-gone*1.08;if(k<0.)discard;return mix(hue*1.3+.25,c,smoothstep(0.,.16,k));}`;   // turns to light as gone goes from 0 to 1
const coinP = prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;uniform mat4 VP,M;uniform vec3 eye;out vec3 N,E;out vec2 uv,q;void main(){vec4 W=M*vec4(p,1.);N=mat3(M)*n;E=eye-W.xyz;uv=t;q=p.xy;gl_Position=VP*W;}`,
`in vec3 N,E;in vec2 uv,q;uniform sampler2D face;${DUST}out vec4 o;void main(){vec3 n=normalize(N),v=normalize(E),l=normalize(v+vec3(0.,.62,0.));float f=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+v)),0.),60.),rim=pow(max(0.,1.-max(dot(n,v),0.)),2.5);
vec3 b=uv.x<0.?mix(hue,vec3(1.),.25):texture(face,uv).rgb;o=vec4(dissolve(b*(.56+.42*f)+s*.2+hue*rim*.55,q),1.);}`);
const logoP = prog(`layout(location=0)in vec2 q;uniform mat4 VP,M;uniform vec2 s;out vec2 uv,p;void main(){uv=vec2(q.x*.5+.5,.5-q.y*.5);p=q*s.x;gl_Position=VP*M*vec4(p,s.y,1.);}`,
`in vec2 uv,p;uniform sampler2D face;uniform float tint;${DUST}out vec4 o;void main(){vec4 t=texture(face,uv);if(t.a<.5)discard;o=vec4(dissolve(t.rgb/max(t.a,.01)*tint,p),1.);}`);
const coinV = vao([[data, 8, [[0, 3], [1, 3], [2, 2]]]]), quadV = vao([[[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1], 2, [[0, 2]]]]);
const texture = c => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
const board = (n = 512) => { const c = document.createElement('canvas'); c.width = c.height = n; const p = c.getContext('2d'); p.scale(n / 512, n / 512); return [c, p]; };
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
async function dress(x, n) {                                       // the coin's face, and the logo alone for the raised layers
  const img = x.img && await load(x.img), [a, p] = board(n), [b, q] = board(n);
  p.fillStyle = x.light && img ? '#1a1222' : '#fbf7f0'; p.fillRect(0, 0, 512, 512);
  if (img) { const w = img.naturalWidth, h = img.naturalHeight, s = 372 / Math.hypot(w, h); q.drawImage(img, 256 - w * s / 2, 256 - h * s / 2, w * s, h * s); }
  else { await document.fonts.load('200px Marcellus').catch(() => {}); q.fillStyle = '#2a1b38'; q.font = '270px Marcellus, serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(x.letter, 256, 272); }
  p.drawImage(b, 0, 0, 512, 512); return { face: texture(a), logo: texture(b) };
}
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) o[c*4+r] += a[i*4+r] * b[c*4+i]; return o; };
const model = (x, y, z, ry, rx) => { const c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rx), f = Math.sin(rx); return new Float32Array([c,0,-d,0, d*f,e,c*f,0, d*e,-f,c*e,0, x,y,z,1]); };
const BACK = model(0, 0, 0, Math.PI, 0);
function draw(coin, VP, M, eye, hue, { layers = 7, gone = 0 } = {}) {
  gl.useProgram(coinP.p); gl.uniformMatrix4fv(coinP.u.VP, false, VP); gl.uniformMatrix4fv(coinP.u.M, false, M); gl.uniform3fv(coinP.u.eye, eye); gl.uniform3fv(coinP.u.hue, hue); gl.uniform1f(coinP.u.gone, gone); gl.bindTexture(gl.TEXTURE_2D, coin.face); gl.bindVertexArray(coinV); gl.drawArrays(gl.TRIANGLES, 0, data.length / 8);
  if (!layers) return;
  gl.useProgram(logoP.p); gl.uniformMatrix4fv(logoP.u.VP, false, VP); gl.uniform3fv(logoP.u.hue, hue); gl.uniform1f(logoP.u.gone, gone); gl.bindTexture(gl.TEXTURE_2D, coin.logo); gl.bindVertexArray(quadV);
  for (const back of [0, 1]) { gl.uniformMatrix4fv(logoP.u.M, false, back ? mul(M, BACK) : M);
    for (let j = 1; j <= layers; j++) { gl.uniform1f(logoP.u.tint, j === layers ? 1 : .78); gl.uniform2f(logoP.u.s, COIN, THICK + j * .056 / layers); gl.drawArrays(gl.TRIANGLES, 0, 6); } }
}
return { COIN, prog, vao, texture, board, mul, model, dress, draw, quadV, drop: c => c && (gl.deleteTexture(c.face), gl.deleteTexture(c.logo)) };
};
