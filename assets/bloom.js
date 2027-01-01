/* The passage between a chakra on the path and its leaderboard: the Flower of Life drawn inside itself, endlessly, opening from one point.
   bloom.out({x, y, hue}) covers the page and resolves when it is covered. The next page opens out of the same figure by itself.
   Nothing here runs when motion is paused or reduced: links then work as plain links. */
(() => {
const KEY = 'bloom', root = document.documentElement;
const FRAG = `#version 300 es
precision highp float;uniform vec2 res,at;uniform vec3 hue;uniform float t,clock,inward;out vec4 o;
float flower(vec2 p){float d=9.;vec2 b=vec2(1.,0.),c=vec2(.5,.8660254);float v=p.y/c.y,u=p.x-.5*v;vec2 g=floor(vec2(u,v));
for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 q=(g.x+float(i))*b+(g.y+float(j))*c;d=min(d,abs(length(p-q)-1.));}return d;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){vec2 p=(gl_FragCoord.xy-at)/min(res.x,res.y);float far=length(max(at,res-at))/min(res.x,res.y),r=length(p),a=atan(p.y,p.x);
float e=t*t*(3.-2.*t),edge=e*(far+.35),petal=.5+.5*cos(a*12.+clock*.6),open=edge*(.9+.1*petal);
float veil=inward>.5?smoothstep(open-.02,open+.3*e+.02,r):1.-smoothstep(open-.3*e-.02,open,r);
float lines=0.;for(int i=0;i<4;i++){float z=fract(float(i)/4.+clock*.16),s=exp2(1.5-z*4.),w=sin(3.14159*z);vec2 q=rot(float(i)*.5236+clock*.05)*p/s;
float d=flower(q)*s*min(res.x,res.y);lines+=w*(exp(-d*d*.55)*.75+exp(-d*.16)*.13);}
float ring=exp(-pow(abs((r-open)*26.),2.))+.5*exp(-pow(abs((r-open*.72)*34.),2.)),rays=pow(max(0.,.5+.5*cos(a*12.-clock*.4)),9.)*exp(-r*2.2)*.5;
float heart=exp(-r*r*mix(60.,7.,e))*(inward>.5?1.-e:1.);vec3 warm=mix(hue,vec3(1.,.97,.9),.45);
vec3 c=(hue*.10+vec3(.035,.022,.055))*veil+(mix(hue,warm,.4)*lines*(.35+.9*exp(-r*1.5))+hue*rays)*veil+warm*(ring*(1.-.6*e)+heart*.9)*(inward>.5?1.-e:1.);
float fade=inward>.5?1.-smoothstep(.72,1.,t):1.;o=vec4(c*fade,veil*fade);}`;
let live = null;
function start(x, y, hue, inward, ms) {
  const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:90;pointer-events:none'; c.setAttribute('aria-hidden', 'true');
  const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return Promise.resolve();
  const k = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.3 : 1); c.width = innerWidth * k; c.height = innerHeight * k;
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('bloom:', gl.getProgramInfoLog(p)); return Promise.resolve(); }
  const u = n => gl.getUniformLocation(p, n), ut = u('t'), uc = u('clock'); gl.useProgram(p); gl.viewport(0, 0, c.width, c.height);
  gl.uniform2f(u('res'), c.width, c.height); gl.uniform2f(u('at'), x * k, c.height - y * k); gl.uniform3fv(u('hue'), hue); gl.uniform1f(u('inward'), +inward);
  document.body.append(c); live?.remove(); live = c; let t = 0, last = 0;
  return new Promise(done => { const step = now => { const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t = Math.min(1, t + dt * 1000 / ms);
    gl.uniform1f(ut, t); gl.uniform1f(uc, (inward ? 1.2 : 0) + t * ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); root.classList.remove('bloom-in');
    if (t < 1) return requestAnimationFrame(step); if (inward) { c.remove(); live = null; } done(); }; requestAnimationFrame(step); });
}
window.bloom = { out: ({ x, y, hue }) => { try { sessionStorage.setItem(KEY, JSON.stringify({ hue, when: Date.now() })); } catch {} return start(x, y, hue, false, 1150); } };
addEventListener('pageshow', e => { if (e.persisted) { live?.remove(); live = null; } });
let from = null; try { from = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch {}
if (from && Date.now() - from.when < 15000) start(innerWidth / 2, innerHeight / 2, from.hue, true, 1500).then(() => root.classList.remove('bloom-in')); else root.classList.remove('bloom-in');
})();
