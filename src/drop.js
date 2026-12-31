/* One raindrop, one shot. Scroll is time. The drop always shows the place it is about to reach, upside down, the way real drops do. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const END = 20;

/* ---------- places, in the order the drop meets them ----------
   from/to: beats it is on screen. in: how it arrives (drop = we fall into the drop, focus = the lens racks, dip = the surface passes over us, rise = we come back up through it) */
const PLACES = [
  { n: 'sky', to: 2.9, tint: [.36, .5, .78], sat: .2, gam: 1.85, gain: 1.12 },
  { n: 'city', in: 'drop', a: 2.1, b: 2.9, tint: [.96, 1, 1.1], sat: 1, gam: .96, gain: 1.15 },
  { n: 'glass', in: 'focus', a: 4.75, b: 5.4, tint: [1, 1, 1], sat: 1, gam: 1.1, gain: .8 },
  { n: 'splash', in: 'drop', a: 8.3, b: 9, tint: [.4, .62, 1], sat: .25, gam: 1.9, gain: .95 },
  { n: 'deep', in: 'dip', a: 9.7, b: 10.3, tint: [1, 1.05, 1], sat: .85, gam: .92, gain: 1.05 },
  { n: 'pond', in: 'rise', a: 14.35, b: 15.15, tint: [1.04, 1.01, .97], sat: 1.04, gam: .97, gain: 1.08 },
  { n: 'lily', in: 'drop', a: 16.95, b: 17.9, tint: [1, 1, 1], sat: 1, gam: 1.06, gain: .95 }
];
const LIT = (t) => mix(.51, .88, ease(6.35, 7.2, t));
const POND = (t) => clamp((t - 14.6) / 2.1);     // the drops gather on the leaf

/* ---------- WebGL ---------- */
const canvas = $('#view'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const VS = '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }';
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 res; uniform float time,enter,cross_,dip,glass,lit,rain,speed,up; uniform int hasB;
uniform sampler2D tA,tB; uniform vec4 cA,cB; uniform vec4 gA,gB; uniform vec3 sA,sB;   // camera (pan x, pan y, zoom, roll), tint+gain, saturation+gamma
uniform vec4 drop; uniform vec4 bub[4]; uniform vec4 rip[4]; uniform vec2 beads; uniform float unit, flat_, veil; uniform vec2 aim;
#define PI 3.14159265
float h1(float n){ return fract(sin(n*127.1)*43758.5453); } vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec3 shot(sampler2D t,vec2 p,vec4 c,vec4 g,vec3 s){
  float asp=res.x/res.y, cov=max(1.,asp/s.z); p=rot(c.w)*p/c.z; vec2 u=vec2(.5+p.x/s.z/cov+c.x,.5+p.y/cov+c.y);
  u=abs(mod(u+1.,2.)-1.); vec3 k=texture(t,vec2(u.x,1.-u.y)).rgb; float l=dot(k,vec3(.3,.59,.11));
  return pow(max(mix(vec3(l),k,s.x),0.),vec3(s.y))*g.rgb*g.w; }
vec3 A(vec2 p){ return shot(tA,p,cA,gA,sA); }
vec3 B(vec2 p){ return shot(tB,p,cB,gB,sB); }
// one body of water at c, radius r. see-through picture comes from S(p')
vec4 body(vec2 p,vec2 c,float r,float seed,out vec2 q,out float rho){
  vec2 d=p-c; float a=atan(d.y,d.x); float wob=1.+.012*sin(a*2.+time*2.3+seed)+.008*sin(a*3.-time*1.7+seed*2.); q=d/(r*wob); rho=length(q); return vec4(0.); }
vec3 G(vec2 p){ return cross_>0.?B(p):A(p); }
vec3 skin(vec3 k,vec2 q,float rho,float on,float bright){
  float edge=smoothstep(.6,1.,rho); k*=mix(1.,.24,pow(edge,1.6)*on);
  k+=on*bright*vec3(.62,.75,1.)*(.30*smoothstep(.8,.97,rho)*smoothstep(1.02,.95,rho)*smoothstep(-.2,.9,q.y)+.16*smoothstep(.55,.95,rho)*smoothstep(1.,.86,rho)*smoothstep(.1,-.9,q.y));
  vec2 s=rot(.62)*(q-vec2(-.38,.5)); k+=on*bright*vec3(.95,.98,1.)*.85*smoothstep(1.,.35,length(s/vec2(.2,.075)));
  s=q-vec2(.42,-.5); k+=on*bright*vec3(.8,.9,1.)*.22*smoothstep(1.,.0,length(s/vec2(.2,.13))); return k; }
void main(){
  vec2 p=(gl_FragCoord.xy-.5*res)/res.y, p0=p; float px=1./res.y;
  for(int i=0;i<4;i++){ vec4 r=rip[i]; if(r.w>0.){ vec2 d=p-r.xy; float l=length(d*vec2(1.,r.z)), w=sin((l-r.w*.5)*55.)*exp(-abs(l-r.w*.5)*16.)*max(0.,1.-r.w*.5); p+=d/max(l,.02)*w*.012; } }
  vec3 k=A(p);
  if(cross_>0.) k=mix(k,B(p),cross_);
  if(dip>0.){ float y=mix(-.72,.72,up>.5?1.-dip:dip)+.018*sin(p.x*7.+time*1.6)+.01*sin(p.x*17.-time*2.1), d=y-p.y;       // d>0: under the surface
    if(up<.5){ if(d>-.03){ vec3 b=B(p+vec2(.012*sin(p.y*22.+time*2.),0.)*exp(-d*7.)); k=mix(k,b,smoothstep(-.002,.004,d)); k+=vec3(.45,.65,.9)*exp(-abs(d)*110.)*.55; } }
    else { k+=vec3(.5,.62,.55)*exp(-max(d,0.)*3.2)*.42*smoothstep(0.,.3,dip); if(d<.03){ float w=exp(d*9.); vec3 b=B(p+vec2(.02*sin(p.y*16.-time*3.+p.x*5.),.012*sin(p.x*13.+time*2.))*w*step(d,0.)); k=mix(k,b,smoothstep(.004,-.002,d)); k+=vec3(1.,.92,.75)*exp(-abs(d)*90.)*.6; } } }
  // wet glass: small still beads, then a field of 100 large ones
  if(glass>.001){
    vec2 g=p*30.; vec2 id=floor(g),f=fract(g)-.5,h=h2(id); vec2 d=f-(h-.5)*.6; float r=.08+.2*h2(id+7.).x*step(.45,h.x), l=length(d);
    if(l<r){ vec2 q=d/r; vec3 b=G(-q*.5+p*.3); k=mix(k,b*1.1*(1.-.7*pow(l/r,3.))+.35*smoothstep(.35,.0,length(q-vec2(-.35,.45))),glass*smoothstep(r,r-.06,l)); }
    vec2 u=(p-beads)/unit*5.; if(abs(u.x)<5.3&&abs(u.y)<5.3){ vec2 c0=floor(u);
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=c0+vec2(x,y); if(c.x<-5.||c.x>4.||c.y<-5.||c.y>4.) continue; vec2 n=c+5.; float id=n.x+n.y*10.; vec2 h=h2(n+3.1);
        float rank=mod(id*37.+11.,100.)+.5, on=smoothstep(rank/100.-.004,rank/100.+.004,lit), born=smoothstep(h.x*.6,h.x*.6+.4,glass);
        vec2 ce=c+.5+(h-.5)*.34; vec2 q=(u-ce); q.y*=.92+.1*h.y; q.x*=1.+(.55*h.x)*q.y; q+=.022*sin(q.yx*5.+h*6.); float r=(.3+.13*h.y)*born, l=length(q); if(r<.02||l>r+.03) continue; q/=r; float rho=l/r;
        vec3 b=G(-q*(.3+.3*rho*rho*rho)*vec2(1.2,.9)+vec2(.5+.16*(h.x-.5),.17+.1*(h.y-.5))); float lum=dot(b,vec3(.33)); vec3 dull=mix(vec3(lum),b,.2)*vec3(.2,.27,.42)*.5+vec3(.01,.016,.035), br=b*1.7+vec3(.92,.7,.46)*(.1+.62*smoothstep(.5,-1.,q.y+.25*q.x));
        vec3 w=skin(mix(dull,br,on),q,rho,1.,mix(.3,.95,on)); k=mix(k,w,smoothstep(1.,.93,rho)*glass); } } }
  // rain in the air: fine streaks at two depths
  if(rain>0.) for(float i=0.;i<2.;i++){ vec2 q=p0; q.x+=q.y*.05; float sc=mix(46.,90.,i); float col=floor(q.x*sc), r=h1(col+i*91.), y=q.y*(1.1-.35*i)+time*(1.5+r)*(1.+.0*speed)+r*17.; float s=step(.62,h1(col*3.7+floor(y)))*smoothstep(.5,.0,abs(fract(q.x*sc)-.5))*smoothstep(0.,.1,fract(y))*smoothstep(.42,.1,fract(y)); k+=vec3(.6,.72,.95)*s*rain*(.13-.05*i); }
  for(int i=0;i<4;i++){ vec4 b=bub[i]; if(b.w<=0.||length(p-b.xy)>b.z*1.06) continue; vec2 q; float rho; body(p,b.xy,b.z,float(i)*3.,q,rho); if(rho<1.){ vec3 w=A(p-q*b.z*.55*pow(rho,3.))*(1.12-.1*rho); float rim=pow(rho,7.); w=mix(w,A(b.xy-q*.6)*1.5+vec3(.1,.2,.38),rim*.75); w+=vec3(.5,.72,1.)*(.28*rim*(.6+.4*sin(atan(q.y,q.x)*2.+1.))); vec2 s=rot(.7)*(q-vec2(-.48,.54)); w+=.75*smoothstep(1.,.3,length(s/vec2(.17,.055))); k=mix(k,w,b.w*smoothstep(1.,1.-3.*px/b.z,rho)); } }
  // the drop
  if(drop.z>.002){ vec2 q; float rho; vec2 d=p-drop.xy; d.y/=1.+drop.w; d.x*=1.+drop.w*.6; float a=atan(d.y,d.x), wob=1.+(1.-enter)*(.012*sin(a*2.+time*2.3)+.008*sin(a*3.-time*1.7)+flat_*(.05*sin(a*2.+1.)+.035*sin(a*3.+2.4)-.1*sin(a))); q=d/(drop.z*wob); rho=length(q);
    if(rho<1.){ float e=enter*enter*(3.-2.*enter); vec2 lens=rot(PI*(1.-e))*q*(.44+.34*pow(rho,4.))+aim; vec2 to=mix(lens,p,smoothstep(.0,1.,e)); vec3 w=hasB==1?B(to):A(to); w=skin(w*mix(1.18,1.,e),q,rho,1.-e,1.); k=mix(k,w,smoothstep(1.,1.-3.*px/drop.z,rho)*veil); }
    else k*=1.-.28*veil*(1.-enter)*exp(-(rho-1.)*7.); }
  k*=1.-.22*dot(p0,p0); k+=(h1(dot(gl_FragCoord.xy,vec2(1.,57.3))+time)-.5)/255.; o=vec4(k,1.);
}`;
const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
const at = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(pr, n); }
const set = (n, ...v) => gl[`uniform${v.length}f`](at[n], ...v), setv = (n, a) => gl.uniform4fv(at[n], a);
gl.uniform1i(at.tA, 0); gl.uniform1i(at.tB, 1);

/* ---------- pictures ---------- */
const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 10, 22, 255])); return t; };
const put = (t, src) => { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = no; i.src = src; });
const again = async (job, tries = 4) => { for (let i = 1; ; i++) try { return await job(); } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, 400 * i)); } };
const still = (src) => { const s = { t: tex(), ready: null, near() { return s.ready ||= again(() => image(src)).then(i => put(s.t, i), () => { s.ready = null; }); }, show() {} }; return s; };
const clip = (src) => { const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); let last = -1; const s = { t: tex(), v, poster: () => again(() => image(src.replace('mp4', 'webp'))).then(i => { if (last < 0) put(s.t, i); }, () => {}), near() { if (!v.src) v.src = src; }, show(on) { if (on) { if (v.paused) v.play().catch(() => {}); if (v.readyState >= 2 && v.currentTime !== last) { last = v.currentTime; put(s.t, v); } } else if (!v.paused) v.pause(); } }; return s; };
let stills = null;                                     // single pictures come first, so no place is ever blank
const strip = (dir, n, blend) => { // frames driven by scroll. Files wait compressed; only those around the current moment are kept unpacked
  const file = [], bmp = new Map(), busy = new Set(), c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false }), AHEAD = 7; let shown = ''; c.width = 1280; c.height = 720;
  const open = (j) => { if (j < 0 || j >= n || !file[j] || bmp.has(j) || busy.has(j) || busy.size > 3) return; busy.add(j); createImageBitmap(file[j]).then(b => { bmp.set(j, b); }, () => {}).finally(() => busy.delete(j)); };
  const s = { t: tex(), k: 0, ready: null,
    near() { return s.ready ||= (async () => { await stills; const rank = (a) => a % 8 ? a % 4 ? a % 2 ? 3 : 2 : 1 : 0, order = [...Array(n).keys()].sort((a, b) => rank(a) - rank(b)); let i = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (i < n) { const j = order[i++]; try { file[j] = await again(async () => { const r = await fetch(`film/${dir}/${String(j + (dir === 'city' ? 1 : 0)).padStart(3, '0')}.webp`); if (!r.ok) throw r.status; return r.blob(); }); } catch (e) { /* bridged by its neighbours */ } } })); })(); },
    warm() { const w = Math.round(clamp(s.k) * (n - 1)); for (let d = 0; d <= AHEAD; d++) { open(w + d); open(w - d); } for (const [j, b] of bmp) if (Math.abs(j - w) > AHEAD + 3) { b.close(); bmp.delete(j); } },
    show(on) { if (!on) return; s.warm(); const w = clamp(s.k) * (n - 1); let a = -1, b = -1; for (const j of bmp.keys()) { if (j <= w && (a < 0 || j > a)) a = j; if (j >= w && (b < 0 || j < b)) b = j; } if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return;
      const m = a === b ? 0 : (w - a) / (b - a), one = m < .5 ? a : b, id = blend ? a + ':' + b + ':' + m.toFixed(2) : '' + one; if (id === shown) return; shown = id;
      if (!blend) return put(s.t, bmp.get(one)); x.globalAlpha = 1; x.drawImage(bmp.get(a), 0, 0, 1280, 720); if (m > .01) { x.globalAlpha = m; x.drawImage(bmp.get(b), 0, 0, 1280, 720); } put(s.t, c); } }; return s; };
const upright = innerWidth / innerHeight < .85;      // phones get their own framing of the last two places
const FILM = { sky: still('film/sky.webp'), city: strip('city', 120), glass: still('film/bokeh.webp'), splash: clip('film/splash.mp4'), deep: clip('film/deep.mp4'), pond: strip(upright ? 'pondp' : 'pond', 45), lily: clip(upright ? 'film/lilyp.mp4' : 'film/lily.mp4') };

/* ---------- size and hand ---------- */
let W, H, asp, tall;
const size = () => { W = innerWidth; H = canvas.clientHeight || innerHeight; asp = W / H; tall = asp < .85; const d = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.9e6 / (W * H))) * quality; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); gl.viewport(0, 0, canvas.width, canvas.height); };
let quality = 1; addEventListener('resize', size); size();
const hand = { x: 0, y: 0, on: 0 }, rips = []; const toP = (e) => [(e.clientX / W - .5) * asp, .5 - e.clientY / H];
addEventListener('pointermove', e => { [hand.x, hand.y] = toP(e); hand.on = 1; }); document.addEventListener('pointerleave', () => { hand.on = 0; }); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') hand.on = 0; });
addEventListener('pointerdown', e => { if (!e.target.closest('button,a,dialog')) ripple(...toP(e)); });
const ripple = (x, y) => { rips.unshift({ x, y, t: performance.now() }); rips.length = Math.min(4, rips.length); };

/* ---------- words, the way down, details ---------- */
const lines = $$('[data-in]').map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out, o: -1, title: el.classList.contains('title'), top: el.tagName === 'SECTION' }));
const say = (t) => { let read = 0, title = 0; for (const l of lines) { const o = Math.min(l.a < 0 ? 1 : ease(l.a, l.a + .25, t), l.b > END ? 1 : 1 - ease(l.b - .2, l.b, t)); if (l.top && o > .25) l.title ? title = 1 : read = 1; if (Math.abs(o - l.o) < .002) continue; l.o = o; l.el.style.opacity = o.toFixed(3); l.el.style.visibility = o > .01 ? 'visible' : 'hidden'; l.el.style.setProperty('--up', (t < l.a + .3 ? 1 - o : o - 1).toFixed(3)); } document.body.classList.toggle('reading', !!read); document.body.classList.toggle('titled', !!title); };
const beatPx = () => (document.documentElement.scrollHeight - innerHeight) / END; let trip = 0;
const travel = (beat) => { const from = scrollY, to = beat * beatPx(), ms = calm ? 0 : clamp(Math.abs(to - from) / beatPx() * 480, 900, 4200), t0 = performance.now(), id = ++trip; const go = (n) => { if (id !== trip) return; const k = ms ? clamp((n - t0) / ms) : 1, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; scrollTo({ top: mix(from, to, e), behavior: 'instant' }); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, () => { trip++; }, { passive: true });
const fall = $('#fall'), stops = $$('#fall button'); stops.forEach(b => { b.style.top = +b.dataset.go / END * 100 + '%'; }); $$('[data-go]').forEach(b => b.addEventListener('click', () => travel(+b.dataset.go))); $('#name').addEventListener('click', () => travel(0));
const facts = $('#facts'); $$('[data-facts]').forEach(b => b.addEventListener('click', () => { facts.showModal(); document.documentElement.classList.add('still'); })); facts.addEventListener('close', () => document.documentElement.classList.remove('still')); facts.addEventListener('click', e => { if (e.target === facts || e.target.closest('.shut')) facts.close(); });
const count = $('#count'), names = $$('#bubbles button');

/* ---------- the shot ---------- */
let T = 0, V = 0, then = performance.now(), lastN = -1, slow = 0, seen = 0; const lean = { x: 0, y: 0 };
const camera = (i, t) => { // each place keeps moving down past us while we fall
  const n = PLACES[i].n, z = tall ? 1.04 : 1.06, lx = -lean.x * .012, ly = -lean.y * .01;
  if (n === 'sky') return [lx + (tall ? -.1 : 0), ly + mix(.12, -.16, clamp(t / 2.9)), 1.32, 0];
  if (n === 'city') return [lx, ly, mix(1.16, 1.04, ease(2.1, 3.2, t)), 0];
  if (n === 'glass') return [lx * 2, ly * 2 + mix(0, -.03, clamp((t - 5) / 4)), 1.1, 0];
  if (n === 'splash') return [lx, ly + mix(.05, -.02, ease(8.3, 10, t)), 1.12, 0];
  if (n === 'deep') return [lx + mix(-.02, .02, clamp((t - 9.7) / 5)), ly + mix(.05, -.05, clamp((t - 9.7) / 5)), 1.18, 0];
  if (n === 'pond') return [lx * .6, ly * .6, 1.03, 0];
  const cov = Math.max(1, asp / 1.7778), z1 = mix(1.14, 1.01, ease(16.95, 19.4, t)), side = tall ? 0 : Math.max(0, 1 - asp / 1.7778) * .46;     // settle back until the whole flower is in view
  return [lx * .5 + side + (tall ? 0 : .1 * (z1 - 1.01)), ly * .5 - (1 - 1 / cov) * .42, z1, 0];
};
const HOME = () => tall ? [0, .2, .15] : [asp * .21, .02, .2], BEAD = () => { const c = Math.max(1, asp / (upright ? .5625 : 1.7778)); return tall ? [0, .165, .075] : [.363 * c, -.012 * c, .14 * c]; };     // where the drop rides while there is something to read
const shotOf = (t) => { let i = 0; PLACES.forEach((p, j) => { if (j && t >= p.a) i = j; }); return i; };
const frame = (now) => {
  requestAnimationFrame(frame); if (document.hidden) return;
  const ms = now - then, dt = Math.min(.1, ms / 1000); then = now;
  if (ms < 200) { slow = slow * .97 + (ms > 24 ? .03 : 0); if (++seen > 150 && slow > .5 && quality > .6) { quality *= .85; slow = 0; seen = 0; size(); } }     // give up a little sharpness rather than smoothness
  const want = clamp(scrollY / beatPx(), 0, END), was = T; T += (want - T) * (calm ? 1 : 1 - Math.exp(-dt * 6)); if (Math.abs(want - T) < .0004) T = want; V += ((T - was) / Math.max(dt, .004) - V) * (1 - Math.exp(-dt * 8));
  lean.x += ((hand.on ? hand.x : 0) - lean.x) * (1 - Math.exp(-dt * 3)); lean.y += ((hand.on ? hand.y : 0) - lean.y) * (1 - Math.exp(-dt * 3));
  const t = T, i = shotOf(t), P = PLACES[i], arriving = i && t < P.b, a = arriving ? i - 1 : i, b = arriving ? i : Math.min(i + 1, PLACES.length - 1), k = arriving ? clamp((t - P.a) / (P.b - P.a)) : 0;
  PLACES.forEach((p, j) => { if (Math.abs(j - i) < 2 || (j === i + 2)) FILM[p.n].near(); });
  FILM.city.k = ease(2.3, 5.2, t) * .5 + clamp((t - 2.3) / 2.9) * .5; FILM.pond.k = POND(t);
  PLACES.forEach((p, j) => FILM[p.n].show(j === a || j === b));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FILM[PLACES[a].n].t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, FILM[PLACES[b].n].t);
  for (const [q, j] of [['A', a], ['B', b]]) { const p = PLACES[j]; set('c' + q, ...camera(j, t)); set('g' + q, ...p.tint, p.gain); set('s' + q, p.sat, p.gam, (p.n === 'pond' || p.n === 'lily') && upright ? .5625 : 16 / 9); }
  // where the drop is
  const [hx, hy, hr] = i > 4 ? BEAD() : HOME(), way = arriving ? P.in : '', big = Math.hypot(asp, 1) * .62;
  let x = hx, y = hy, r = hr, stretch = clamp(V * .05, -.12, .3), flat = 0, enter = 0;
  if (t < 2.1) { const g = ease(.75, 1.6, t); r *= g; y += (1 - g) * .12; }                                          // it gathers in the cloud
  if (way === 'drop') { enter = clamp(k * 1.02); const g = ease(0, 1, k); x = mix(hx, 0, g); y = mix(hy, 0, g); r = mix(hr, big * 1.15, g * g); stretch *= 1 - g; }
  else if (i === 1) { const g = ease(2.95, 3.6, t); y = mix(.85, hy, g) + .02 * Math.sin(g * 9) * (1 - g); }          // we catch up with it
  else if (i === 5) { r = t > 16.4 ? hr : 0; }                                                   // the big drop on the leaf fills with what is next
  else if (i > 2) { r = 0; }                                                                             // it is the river now
  if (i === 2 || (i === 1 && t > 4.6)) { flat = ease(4.75, 5.1, t); const go = ease(7.95, 8.32, t); x = tall ? mix(hx, 0, 1) : hx; y = mix(hy, tall ? -.0 : .0, go); r = hr * mix(1, mix(1.25, 0, ease(5.05, 5.5, t)), flat); if (go > 0) { r = hr * go; flat = 1 - go; } }
  if (r > .01 && enter === 0 && hand.on && !touch) { const dx = hand.x - x, dy = hand.y - y, q = Math.exp(-(dx * dx + dy * dy) / .12); x += dx * q * .22; y += dy * q * .22; }                     // steer it
  if (way !== 'drop') { x += Math.sin(now / 1900) * .006; y += Math.sin(now / 1300) * .008; }
  set('veil', i === 5 ? ease(16.4, 16.85, t) : 1); set('aim', ...(i < 5 ? [0, 0] : tall ? [0, .15] : [.27 * Math.max(1, asp / 1.7778), -.03]));      // the drop looks straight at the flower
  set('drop', x, y, r, stretch); set('enter', enter); set('flat_', flat); gl.uniform1i(at.hasB, 1);
  set('cross_', way === 'focus' ? ease(0, 1, k) : 0); set('dip', way === 'dip' || way === 'rise' ? Math.max(.001, k) : 0); set('up', way === 'rise' ? 1 : 0);
  set('glass', t < 8.4 ? ease(5, 5.7, t) * (1 - ease(7.9, 8.4, t)) : 0); set('lit', LIT(t)); set('rain', calm ? 0 : t < 2.1 ? ease(.5, 1.6, t) : i === 1 ? ease(2.5, 3.2, t) : i < 3 ? 1 - ease(4.7, 5.3, t) : 0);
  set('beads', tall ? 0 : hx, tall ? .19 : 0); set('unit', tall ? Math.min(.215, asp * .43) : Math.min(.41, asp * .205));
  set('res', canvas.width, canvas.height); set('time', calm ? 0 : now / 1000 % 1000); set('speed', V);
  setv('rip', new Float32Array([0, 1, 2, 3].flatMap(j => { const q = rips[j], g = q ? (now - q.t) / 1000 : 9; return q && g < 2 && i > 1 && i < 5 ? [q.x, q.y, 2, g + .001] : [0, 0, 1, 0]; })));
  // four bubbles, one project each: the current one comes forward, the rest wait behind
  const on = ease(10, 10.5, t) * (1 - ease(14.3, 14.55, t)), focus = clamp((t - 10.35) / 1.02, 0, 3.6), B4 = [];
  names.forEach((el, j) => { const d = j - focus + .45, near = Math.exp(-5 * Math.max(0, Math.abs(d) - .32) ** 2), wait = tall ? [[-.13, .37], [.13, .4], [-.14, .02], [.13, .0]][j] : [[-.09, .33], [.33, .36], [-.02, -.36], [.36, -.33]][j];
    const s = Math.sin(now / 1500 + j * 2) * .008, bx = mix(tall ? wait[0] : hx + wait[0] * .92, hx, near), by = mix(wait[1], tall ? .2 : 0, near) + s - (1 - ease(10, 10.8, t)) * (.5 + j * .1) + ease(14.2, 14.6, t) * .4, br = mix(tall ? .055 : .075, tall ? .15 : .235, near);
    B4.push(bx, by, br, on); el.style.visibility = on > .4 ? 'visible' : 'hidden'; if (on > .4) { const px = (tall ? .3 : .47) * H; if (el.px !== px) { el.px = px; el.style.width = el.style.height = px + 'px'; el.style.fontSize = px * .125 + 'px'; } el.style.opacity = (on * (near < .5 ? mix(tall ? 0 : .8, 0, clamp(near * 3)) : clamp(near * 9 - 8))).toFixed(2); el.style.transform = `translate(${(W / 2 + bx * H - px / 2).toFixed(1)}px,${(H / 2 - by * H - px / 2).toFixed(1)}px) scale(${(br * 2 * H / px).toFixed(4)})`; } });
  setv('bub', new Float32Array(B4));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  say(t); const c = Math.round(LIT(t) * 100); if (c !== lastN) { lastN = c; count.textContent = c; }
  fall.style.setProperty('--p', (t / END).toFixed(4)); let here = 0; stops.forEach((s, j) => { if (t >= +(s.dataset.from || 0)) here = j; }); stops.forEach((s, j) => s.setAttribute('aria-current', j === here ? 'true' : 'false'));
  document.body.classList.toggle('begun', t > .5);
};
stills = Promise.all([FILM.sky.near(), FILM.glass.near(), FILM.splash.poster(), FILM.deep.poster(), FILM.lily.poster()]).catch(() => {});
FILM.sky.near().finally(() => { document.body.classList.add('ready'); requestAnimationFrame(frame); let n = 0; const next = () => { const f = [0, FILM.city, FILM.splash, FILM.deep, FILM.pond, FILM.lily][++n]; if (!f) return; Promise.resolve(f.near()).then(next, next); }; stills.then(next); });   // everything ahead of us loads in order
