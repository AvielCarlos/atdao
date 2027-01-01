/* Light that behaves like light. A canvas draws into a picture that can hold more than full brightness; what is brighter than the eye can take spills softly into what is around it,
   and then everything is brought back the way film does it: bright parts turn toward white slowly and never end in a flat patch.
   Glow(gl, light) gives { begin(w, h), end(strength) }, or nothing where the device can't do it, and then the canvas simply draws as before. light: true costs less, for phones.
   After end() the program, the drawing buffer's viewport, blending and depth testing are whatever glow left them: set them again before drawing. */
/* flat: true is for a canvas that smooths its own edges and needs no depth. It draws straight into the picture and saves most of the memory. */
window.Glow = (gl, light = false, flat = false) => { try {
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const HDR = gl.RGBA16F, can = gl.getInternalformatParameter(gl.RENDERBUFFER, HDR, gl.SAMPLES) || [], most = can[0] || 0, DEPTH = light ? 4 : 5;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const prog = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'out vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'in vec2 uv;out vec4 o;' + f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return { p, u: new Proxy({}, { get: (c, n) => n in c ? c[n] : c[n] = gl.getUniformLocation(p, n) }) }; };
  /* one pixel that is not a number would spread into a black block as the light spills, so it counts as dark */
  const SAFE = 'vec3 safe(vec3 c){bvec3 n=equal(floatBitsToUint(c)&uvec3(0x7f800000u),uvec3(0x7f800000u));return any(n)?vec3(0.):c;}';
  const down = prog(SAFE + `uniform sampler2D a;uniform vec2 px;uniform float first;vec3 g(vec2 d){vec3 c=safe(texture(a,uv+d*px).rgb);return first>.5?c/(1.+.35*max(c.r,max(c.g,c.b))):c;}
void main(){vec3 c=g(vec2(0.))*.125;for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=g(vec2(i,j))*.125+g(vec2(i,j)*2.)*.03125;for(int i=-1;i<=1;i+=2)c+=(g(vec2(i*2,0.))+g(vec2(0.,i*2)))*.0625;o=vec4(c,1.);}`);
  const up = prog(`uniform sampler2D a;uniform vec2 px;uniform float k;void main(){vec3 c=texture(a,uv).rgb*4.;for(int i=-1;i<=1;i+=2){c+=(texture(a,uv+vec2(i,0.)*px).rgb+texture(a,uv+vec2(0.,i)*px).rgb)*2.;for(int j=-1;j<=1;j+=2)c+=texture(a,uv+vec2(i,j)*px).rgb;}o=vec4(c/16.*k,1.);}`);
  /* the alpha always covers the light: a Mac drops light drawn with none */
  const last = prog(SAFE + `uniform sampler2D a,b;uniform float k;float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 s=texture(a,uv);s.rgb=safe(s.rgb);vec3 c=s.rgb+texture(b,uv).rgb*k;float m=max(c.r,max(c.g,c.b));c=mix(c,vec3(m),.55*smoothstep(.9,3.2,m));c=mix(c,.62+.38*(1.-exp(-(c-.62)/.38)),step(.62,c));c+=(n(gl_FragCoord.xy)-.5)/255.*step(.002,m);o=vec4(max(c,0.),0.);o.a=min(1.,max(s.a,max(o.r,max(o.g,o.b))));}`);
  const vao = gl.createVertexArray(); let W = 0, H = 0, samples = 0, draw = null, scene = null, chain = [], col, dep;
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, HDR, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const free = () => { for (const x of [scene, ...chain]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } if (draw) { gl.deleteFramebuffer(draw); gl.deleteRenderbuffer(col); gl.deleteRenderbuffer(dep); } };
  const make = (w, h) => { free(); W = w; H = h; samples = Math.min(most, light || w * h > 2.5e6 ? 2 : 4);      // a big screen has fine pixels already, so it needs less smoothing
    scene = tex(w, h); chain = []; for (let i = 1; i <= DEPTH; i++) chain.push(tex(Math.max(1, w >> i), Math.max(1, h >> i))); if (flat) return true;
    draw = gl.createFramebuffer(); col = gl.createRenderbuffer(); dep = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, draw);
    gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, HDR, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
    gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; };
  const pass = (q, to, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  if (!make(8, 8)) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return null; } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return {
    begin(w, h) { if (w !== W || h !== H) make(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, flat ? scene.f : draw); gl.viewport(0, 0, w, h); },
    end(strength = .5) {
      if (!flat) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, draw); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); gl.bindVertexArray(vao); gl.activeTexture(gl.TEXTURE0);
      gl.useProgram(down.p); gl.uniform1i(down.u.a, 0); let from = scene; for (const [i, c] of chain.entries()) { gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform2f(down.u.px, 1 / from.w, 1 / from.h); gl.uniform1f(down.u.first, i ? 0 : 1); pass(0, c.f, c.w, c.h); from = c; }
      gl.useProgram(up.p); gl.uniform1i(up.u.a, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = DEPTH - 1; i > 0; i--) { const a = chain[i], b = chain[i - 1]; gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(up.u.px, 1 / a.w, 1 / a.h); gl.uniform1f(up.u.k, .85); pass(0, b.f, b.w, b.h); } gl.disable(gl.BLEND);
      gl.useProgram(last.p); gl.uniform1i(last.u.a, 0); gl.uniform1i(last.u.b, 1); gl.uniform1f(last.u.k, strength / 3); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, chain[0].t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.t); pass(0, null, W, H);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.depthMask(true); gl.bindVertexArray(null); } };
} catch (e) { console.warn('glow', e); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return null; } };
