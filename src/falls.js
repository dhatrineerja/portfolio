/* The last two acts: the waterfall and the temple.
   The river runs on through a garden to the edge of a cliff and pours over it. The lotus and a few paper
   lanterns go over with the water, fall into a misty canyon pool, and float out through a torii gate into a
   temple pond, where lotuses open around ours, in a wave of gold glitter, as the sun rises behind a pagoda.
   One scene with its own sky, light and mirror. The lip of the fall is at z = 0, y = TOP; downstream is +z.
   The camera rides one smooth spline from the river to the sunrise. */
import * as THREE from 'three';

export function makeFalls({ time, SMALL, RM, pxU, glowTex }) {
  const scene = new THREE.Scene();
  const C = (h) => new THREE.Color(h);
  let sd = 77;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  const R = (a, b) => a + (b - a) * rnd();
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const OUT = `\n#include <colorspace_fragment>\n`;
  const TOP = 22, LIP_W = 3.6, POND_END = 120, TZ = 78, PZ = 131;
  const REST = new THREE.Vector3(0, 0, 95);
  const storyT = { value: 3 };

  /* ---------- light, fog, the turn from night to dawn ---------- */
  const dawn = { value: 0 };
  const sunDir = new THREE.Vector3(.2, -.06, 1).normalize(), moonDir = new THREE.Vector3(-.42, .36, .83).normalize();
  const Ld = { value: moonDir.clone() }, Lc = { value: C('#9FA9E8') };
  const hTop = { value: C('#3B4378') }, hBot = { value: C('#12131F') };
  const fogC = { value: C('#141331') }, fogD = { value: .06 };
  const L = { time, dawn, Ld, Lc, hTop, hBot, fogC, fogD };
  const fogNight = C('#151735'), fogDawn = C('#9C8298'), fogRiver = C('#141331');
  scene.fog = new THREE.FogExp2(fogC.value.clone(), .02);
  const hemi = new THREE.HemisphereLight(0x5A64A8, 0x12131F, 1.2); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xB9C3FF, 1.3); scene.add(key, key.target);

  const NOISE = `
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
    float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }`;
  const LIGHT = `uniform vec3 Ld, Lc, hTop, hBot, fogC; uniform float fogD, dawn, time;
    vec3 aFog(vec3 c, float d){ float f = 1. - exp(-fogD*fogD*d*d); return mix(c, fogC, clamp(f,0.,1.)); }
    vec3 lit(vec3 alb, vec3 n){ return alb * (Lc * max(dot(n, Ld), 0.) * .9 + mix(hBot, hTop, n.y * .5 + .5)); }`;
  const VW = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

  /* ---------- sky: stars and moon, then a sunrise with lit clouds ---------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time, dawn, sunDir: { value: sunDir }, moonDir: { value: moonDir } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 sunDir, moonDir; uniform float time, dawn; varying vec3 vD; ${NOISE}
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      void main(){
        vec3 d = normalize(vD); float y = d.y;
        float toSun = pow(max(dot(normalize(d.xz + 1e-4), normalize(sunDir.xz)), 0.), 3.);
        vec3 nTop = vec3(.012,.014,.04), nMid = vec3(.045,.05,.13), nHor = vec3(.14,.11,.24);
        vec3 dTop = vec3(.2,.26,.52), dMid = vec3(.62,.5,.68), dHor = mix(vec3(.78,.6,.7), vec3(1.,.72,.5), toSun);
        vec3 top = mix(nTop, dTop, dawn), mid = mix(nMid, dMid, dawn), hor = mix(nHor, dHor, dawn);
        vec3 c = mix(hor, mid, smoothstep(-.02, .2, y)); c = mix(c, top, smoothstep(.18, .7, y));
        float sd = max(dot(d, sunDir), 0.);
        c += vec3(1.,.74,.52) * (pow(sd, 12.) * .16 + pow(sd, 120.) * .3) * dawn;
        c = mix(c, vec3(1.,.9,.74), smoothstep(.9994, .9997, sd) * dawn);
        vec3 p = d * 260.; vec3 id = floor(p); vec3 f = fract(p) - .5; float hh = h3(id);
        c += vec3(.95) * step(.987, hh) * smoothstep(.25, .0, length(f)) * (.55 + .45 * sin(time * (1.3 + hh * 3.) + hh * 60.)) * smoothstep(.04, .3, y) * (1. - dawn);
        float m = max(dot(d, moonDir), 0.);
        c = mix(c, vec3(1., .97, .9) * (.85 + .15 * n2(d.xy * 900.)), smoothstep(.99955, .99972, m) * (1. - dawn * .85));
        c += vec3(.8, .82, 1.) * (pow(m, 50.) * .12 + pow(m, 7.) * .05) * (1. - dawn);
        // long thin clouds over the horizon: dark against the moon, pink and gold at sunrise
        float az = atan(d.x, d.z);
        float cl = fbm(vec2(az * 4., y * 22.) + vec2(time * .004, 0.)) * smoothstep(.0, .07, y) * smoothstep(.36, .12, y);
        cl = smoothstep(.42, .75, cl);
        vec3 cn = vec3(.07,.07,.15) + vec3(.25,.26,.4) * pow(m, 8.);
        vec3 cd = mix(vec3(.55,.42,.58), vec3(1.,.66,.52), toSun) * (.7 + .5 * pow(sd, 4.));
        c = mix(c, mix(cn, cd, dawn), cl * .8);
        gl_FragColor = vec4(c, 1.); ${OUT} }`
  }));
  sky.renderOrder = 999;
  scene.add(sky);

  /* ---------- the land ---------- */
  const noise = (x, z) => .6 * Math.sin(x * .35 + z * .2) * Math.sin(z * .3 - x * .15) + .3 * Math.sin(x * 1.1 + 1.7) * Math.sin(z * .9 - .4) + .15 * Math.sin(x * 2.3 - z * 1.7);
  const halfW = (z) => 11 + 11 * sm(44, 78, z);
  const wallH = (z) => 24 * (1 - sm(34, 72, z)) + 2;
  const cliffZ = (x) => Math.abs(x) < LIP_W + 1 ? 0 : .7 * Math.sin(x * .4) + .4 * Math.sin(x * 1.3 + 1);
  const terrace = (f) => f + .07 * Math.sin(f * Math.PI * 7);
  function H(x, z) {
    const ax = Math.abs(x), n = noise(x, z);
    const topH = ax < LIP_W ? TOP - .75 : TOP + .4 * sm(LIP_W, 6.5, ax) + .5 * n * sm(6, 12, ax) + 4 * sm(26, 50, ax);
    const hw = halfW(z), wh = wallH(z), steep = 1 - sm(40, 74, z);
    let low = -1.6 + (wh + 1.6) * terrace(sm(hw, hw + 3 + 6 * (1 - steep), ax)) + n * (.4 + 1.8 * sm(hw, hw + 4, ax) * steep);
    low += 3 * sm(24, 60, ax) * (1 - steep);
    if (z > POND_END - 3) low = Math.max(low, -1.6 + 2.6 * sm(POND_END - 3, POND_END + 1, z));
    low += 9 * sm(142, 175, z) * (1 + .3 * n);
    const cz = cliffZ(x);
    return z < cz - 1.4 ? topH : z > cz ? low : topH + (low - topH) * sm(cz - 1.4, cz, z);
  }
  const groundAt = (x, z) => Math.max(0, H(x, z));
  {
    const g = new THREE.PlaneGeometry(170, 270, SMALL ? 130 : 200, SMALL ? 200 : 320);
    g.rotateX(-Math.PI / 2); g.translate(0, 0, 62);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, H(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: L,
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${LIGHT} ${NOISE} varying vec3 vW; varying vec3 vN;
        void main(){
          vec3 n = normalize(vN);
          float big = fbm(vW.xz * .08 + vW.y * .05), fine = n2(vW.xz * 1.7 + vW.y);
          vec3 rock = mix(vec3(.2,.19,.26), vec3(.38,.35,.44), big);
          float band = sin(vW.y * 2.4 + fbm(vW.xz * .2) * 4.);
          rock *= .78 + .22 * smoothstep(-.3, .7, band);
          rock *= .82 + .18 * n2(vec2((vW.x + vW.z) * 2.2, vW.y * .25));
          float wet = exp(-length(vec2(vW.x * .16, (vW.z - 2.) * .28)));
          rock *= 1. - .5 * wet;
          vec3 grass = mix(vec3(.08,.16,.11), vec3(.17,.27,.16), fine * .6 + big * .4);
          float flat = smoothstep(.62, .86, n.y);
          vec3 alb = mix(rock, grass, flat);
          alb = mix(alb, vec3(.07,.07,.09), smoothstep(.5, -.2, vW.y) * (1. - step(20., vW.y)));
          vec3 c = lit(alb, n);
          vec3 V = normalize(cameraPosition - vW);
          c += Lc * pow(max(dot(reflect(-Ld, n), V), 0.), 24.) * wet * .5;
          gl_FragColor = vec4(aFog(c, length(vW - cameraPosition)), 1.); ${OUT} }`
    })));
  }
  // far ridges for depth, lost in the dawn haze
  for (const [z, h, k] of [[168, 26, .25], [190, 40, .5], [212, 52, .75]]) {
    const N = 160, pos = new Float32Array((N + 1) * 6);
    for (let i = 0; i <= N; i++) {
      const x = -260 + i * 520 / N, top = h * (.55 + .3 * Math.sin(x * .021 + z) + .15 * Math.sin(x * .07 + z * 2)) + 1.6 * Math.sin(x * .2 + k * 9);
      const zz = z - Math.abs(x) * .25;
      pos.set([x, -4, zz, x, top, zz], i * 6);
    }
    const idx = [];
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { dawn, k: { value: k }, fogC }, fog: false,
      vertexShader: VW,
      fragmentShader: `uniform float dawn, k; uniform vec3 fogC; varying vec3 vW;
        void main(){
          vec3 night = mix(vec3(.035,.04,.09), vec3(.09,.09,.18), k), day = mix(vec3(.3,.24,.36), vec3(.72,.55,.62), k);
          vec3 c = mix(mix(night, day, dawn), fogC, smoothstep(14., -2., vW.y) * .55);
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    })));
  }

  /* ---------- the river above the fall, speeding up towards the edge ---------- */
  {
    const g = new THREE.PlaneGeometry(LIP_W * 2 + .6, 80, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, TOP - .3, -40);
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: L,
      vertexShader: VW,
      fragmentShader: `${LIGHT} ${NOISE} varying vec3 vW;
        void main(){
          float sp = 1. + 3. * smoothstep(-14., 0., vW.z);
          float fl = fbm(vec2(vW.x * 1.4, vW.z * .35 - time * sp * .9));
          vec3 N = normalize(vec3((fl - .5) * .35, 1., (n2(vec2(vW.x * 2., vW.z * .5 - time * sp)) - .5) * .35));
          vec3 V = normalize(cameraPosition - vW), Rf = reflect(-V, N);
          float fres = .3 + .6 * pow(1. - max(V.y, 0.), 3.);
          vec3 skyc = mix(mix(vec3(.03,.035,.09), vec3(.12,.11,.22), smoothstep(.4, 0., Rf.y)), mix(vec3(.4,.4,.6), vec3(.95,.72,.62), smoothstep(.4, 0., Rf.y)), dawn);
          vec3 c = mix(vec3(.015,.02,.045), skyc, fres);
          float glit = smoothstep(.88, 1., n2(vW.xz * vec2(5., 2.) + vec2(0., -time * sp * 2.)));
          c += Lc * (pow(max(dot(Rf, Ld), 0.), 120.) * 1.2 + pow(max(dot(Rf, Ld), 0.), 30.) * glit * .35);
          c += vec3(.5,.55,.7) * smoothstep(.62, .8, fl) * smoothstep(-20., 0., vW.z) * .35;
          float edge = smoothstep(${(LIP_W - .9).toFixed(2)}, ${(LIP_W + .3).toFixed(2)}, abs(vW.x));
          c = mix(c, vec3(.45,.48,.6), edge * .25 * fl);
          c += vec3(.6,.65,.8) * smoothstep(-1.2, 0., vW.z) * (.08 + .22 * fl);
          gl_FragColor = vec4(aFog(c, length(vW - cameraPosition)), 1.); ${OUT} }`
    })));
  }

  /* ---------- the waterfall: three sheets; streaks stretch as the water speeds up ---------- */
  const arc = (y, k = .64) => .25 + k * Math.sqrt(Math.max(0, TOP - .3 - y));
  for (const [k, wk, a0, seed] of [[.5, .96, .5, 0], [.64, 1, .72, 3.7], [.78, 1.06, .38, 7.3]]) {
    const g = new THREE.PlaneGeometry(1, 1, 10, 90);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const v = uv.getY(i), y = -.4 + v * (TOP - .3 + .4), u = uv.getX(i) - .5;
      p.setXYZ(i, u * (LIP_W * 2 + .4) * wk * (1 + (1 - v) * .1), y, arc(y, k) + (1 - v) * Math.cos(u * 3) * .3);
    }
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { ...L, a0: { value: a0 }, seed: { value: seed } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${LIGHT} ${NOISE} uniform float a0, seed; varying vec2 vUv; varying vec3 vW;
        void main(){
          float fall = sqrt(1. - vUv.y);
          vec2 q = vec2(vUv.x * 34. + seed, fall * 9. - time * 1.5);
          float s = fbm(q * vec2(1., .5)) * .65 + n2(q * vec2(2.6, 1.3) + seed) * .35;
          float streak = smoothstep(.38, .82, s);
          vec3 water = mix(vec3(.5,.58,.76), vec3(.92,.8,.78), dawn) * (Lc * .35 + mix(hBot, hTop, .8) * 1.3);
          vec3 c = mix(water * .4, water * 1.05 + .08, streak);
          // sparkle where the light catches the falling water
          c += Lc * smoothstep(.93, 1., n2(q * vec2(3., 2.) + time)) * .35;
          float lip = smoothstep(.93, 1., vUv.y), base = smoothstep(.16, 0., vUv.y);
          c = mix(c, water * 1.05 + .06, max(lip * .45, base * .8));
          float side = smoothstep(0., .08 + .05 * n2(vec2(vUv.y * 20., seed)), vUv.x) * smoothstep(1., .92 - .05 * n2(vec2(vUv.y * 17., seed + 1.)), vUv.x);
          float a = (a0 * (.35 + .65 * streak) + lip * .3 + base * .4) * side;
          a *= mix(1., .3, smoothstep(${(TOP - 3).toFixed(1)}, ${(TOP + 2).toFixed(1)}, cameraPosition.y) * smoothstep(.5, 1., vUv.y));
          gl_FragColor = vec4(aFog(min(c, vec3(.95)), length(vW - cameraPosition) * .8), clamp(a, 0., 1.)); ${OUT} }`
    })));
  }
  // droplets peeling off the sheet
  {
    const N = SMALL ? 260 : 520, g = new THREE.BufferGeometry(), s = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) s.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('sd', new THREE.BufferAttribute(s, 4));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time, px: pxU },
      vertexShader: `attribute vec4 sd; uniform float time, px; varying float vA;
        void main(){
          float a = fract(time * (.28 + sd.w * .2) + sd.y);
          float y = ${(TOP - .3).toFixed(1)} * (1. - a * a);
          float x = (sd.x - .5) * ${(LIP_W * 2.2).toFixed(1)};
          float z = .25 + (.6 + sd.z * .3) * sqrt(max(0., ${(TOP - .3).toFixed(1)} - y)) + sd.z * a * 1.4;
          vA = .22 * smoothstep(0., .1, a) * (1. - a);
          vec4 mv = viewMatrix * vec4(x, y, z, 1.);
          gl_PointSize = px * (2. + sd.z * 3.) * 30. / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(vec3(.8,.86,1.) * vA * smoothstep(.5, .0, d), 1.); ${OUT} }`
    }));
    pts.frustumCulled = false; pts.layers.set(1); scene.add(pts);
  }
  // mist: soft, not glowing
  const mistTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const px = 64 + (rnd() - .5) * 56, py = 64 + (rnd() - .5) * 56, r = 18 + rnd() * 26;
      const gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const mists = [], mistCol = new THREE.Color();
  const mist = (o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, fog: false, opacity: 0 })); s.layers.set(1); scene.add(s); mists.push(Object.assign({ s, ph: rnd() }, o)); };
  for (let i = 0; i < (SMALL ? 10 : 18); i++) mist({ x: R(-7, 7), z: R(1.5, 8), v: R(.05, .09), sc: R(7, 13), base: true });
  for (let i = 0; i < (SMALL ? 5 : 9); i++) mist({ x: R(-22, 22), z: R(98, 128), v: R(.01, .02), sc: R(18, 30), base: false });

  /* ---------- the pool and the pond: one mirror, foam under the fall, the sun's glittering path ---------- */
  const mirrorRT = new THREE.WebGLRenderTarget(256, 256);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: mirrorRT.texture }, textureMatrix: { value: new THREE.Matrix4() }, ...L,
      lotusP: { value: new THREE.Vector3() }, splash: { value: 0 } },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vUv = textureMatrix * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 lotusP; uniform float splash; varying vec4 vUv; varying vec3 vW; ${LIGHT} ${NOISE}
      void main(){
        vec2 p = vW.xz;
        vec2 fp = vec2(p.x * .5, p.y - 3.2); float fr = length(fp), fall = exp(-fr * .42);
        float a = sin(p.x*1.1 + time*.9 + sin(p.y*.5)) * sin(p.y*.8 - time*.6);
        float b = sin(p.x*2.3 - p.y*1.6 + time*1.4) * .5 + sin(p.x*.7 + p.y*1.9 - time*1.1) * .5;
        float lr = length(p - lotusP.xz);
        float ring = sin(lr * 5. - time * 2.2) * exp(-lr * .45) * smoothstep(0., .6, lr);
        float k = 1. + fall * 5.;
        vec4 uv = vUv; uv.xy += (vec2(a, b) * .006 * k + ring * .012) * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(vec3(a * .07 * k + ring * .2, 1., b * .07 * k));
        float fres = .12 + .85 * pow(1. - max(dot(V, N), 0.), 3.);
        vec3 deep = mix(vec3(.01,.014,.04), vec3(.12,.1,.16), dawn);
        vec3 c = mix(deep, refl, fres);
        vec3 Rf = reflect(-V, N);
        // glitter: tiny glints dancing on the water, brightest in the path of the moon or the sun
        float g1 = smoothstep(.8, 1., n2(p * 5. + vec2(time * .7, -time * .5)));
        float g2 = smoothstep(.85, 1., n2(p * 9. - vec2(time * .4, time * .9) + 3.1));
        float path = pow(max(dot(Rf, Ld), 0.), 8.);
        c += Lc * (pow(max(dot(Rf, Ld), 0.), 180.) * 1.3 + path * (g1 + g2) * (.9 + .6 * dawn));
        float ang = atan(fp.x, fp.y);
        float foam = fall * smoothstep(.45, .9, fbm(vec2(ang * 7., fr * 1.3 - time * .9)) + fall * .25) * .8;
        foam += splash * exp(-lr * 1.2) * smoothstep(.4, .9, n2(p * 4. + time));
        vec3 fc = mix(vec3(.55,.6,.72), vec3(.85,.76,.74), dawn) * (.6 + .4 * Lc.b);
        c = mix(c, fc, clamp(foam, 0., .7));
        gl_FragColor = vec4(aFog(c, length(vW - cameraPosition)), 1.); ${OUT} }`
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(150, 140), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, 56);
  scene.add(water);
  const mcam = new THREE.PerspectiveCamera(), clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .05)];
  const rotM = new THREE.Matrix4(), mLook = new THREE.Vector3(), texM = waterMat.uniforms.textureMatrix.value;
  function renderMirror(renderer, camera) {
    const cp = camera.position;
    if (cp.y > TOP - 4 && cp.z < -8) return;          // up on the river the pool is out of sight
    rotM.extractRotation(camera.matrixWorld);
    mLook.set(0, 0, -1).applyMatrix4(rotM).add(cp);
    mcam.position.set(cp.x, -cp.y, cp.z);
    mcam.up.set(0, 1, 0).applyMatrix4(rotM); mcam.up.y = -mcam.up.y;
    mcam.lookAt(mLook.x, -mLook.y, mLook.z);
    mcam.updateMatrixWorld();
    mcam.projectionMatrix.copy(camera.projectionMatrix);
    mcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    water.visible = false;
    renderer.clippingPlanes = clip;
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mcam);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];
    water.visible = true;
  }
  function setSize(w, h) { mirrorRT.setSize(Math.round(w * .4), Math.round(h * .4)); }

  /* ---------- glows ---------- */
  const glows = [];
  function glow(col, size, x, y, z) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.scale.setScalar(size); s.position.set(x, y, z); s.layers.set(1); scene.add(s); glows.push(s); return s;
  }

  /* ---------- paper lanterns that ride the river over the edge with the lotus ---------- */
  const paperM = new THREE.MeshBasicMaterial({ color: C('#E7A762') }), capM = new THREE.MeshLambertMaterial({ color: C('#6B4A34'), emissive: C('#2A140A') });
  const riders = [];
  {
    const body = new THREE.CylinderGeometry(.2, .2, .32, 10), cap = new THREE.CylinderGeometry(.13, .22, .06, 10);
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(body, paperM); b.position.y = .2; g.add(b);
      const c1 = new THREE.Mesh(cap, capM); c1.position.y = .38; g.add(c1);
      const c2 = new THREE.Mesh(cap, capM); c2.position.y = .03; g.add(c2);
      scene.add(g);
      riders.push({ g, gl: glow(C('#FFB466'), 2.2, 0, 0, 0), lead: .02 + i * .022, side: i % 2 ? 1 : -1, w: R(.6, 1.4), ph: R(0, 6.28),
        rest: new THREE.Vector3(R(-9, 9), 0, REST.z + R(-6, 10)) });
    }
  }

  /* ---------- the temple: shore platform and steps; the models come later ---------- */
  const stone = new THREE.MeshLambertMaterial({ color: C('#5E5B70') });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  add(new THREE.BoxGeometry(20, 1.6, 18), stone, 0, .4, PZ);
  add(new THREE.BoxGeometry(22, .5, 20), stone, 0, -.2, PZ);
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(7, .32, 1), stone, 0, 1.05 - i * .32, PZ - 9.4 - i * .85);
  const toroAt = [[-5.2, PZ - 11, 0], [5.2, PZ - 11, 0], [-8, TZ + 1.5, 1], [8, TZ + 1.5, 1]];
  for (let z = 52; z < 114; z += 10) for (const s of [-1, 1]) toroAt.push([s * (halfW(z) + 1.4), z + (s > 0 ? 4 : 0), 0]);

  /* ---------- the lotus pond: pads everywhere, flowers that open around ours ---------- */
  const lotusList = [];
  {
    const padG = new THREE.CircleGeometry(.5, 24, .25, Math.PI * 2 - .5); padG.rotateX(-Math.PI / 2);
    const pads = [];
    const ok = (x, z) => Math.abs(x) > 1.8 && !(Math.abs(z - TZ) < 1.6 && Math.abs(Math.abs(x) - 4.4) < 1.4);
    for (let i = 0; i < (SMALL ? 200 : 380); i++) {
      const near = rnd() < .55, z = near ? REST.z + R(-14, 14) : R(56, POND_END - 2), hw = halfW(z) - 1.2;
      const x = near ? R(-13, 13) : R(-hw, hw);
      if (!ok(x, z) || Math.abs(x) > hw) continue;
      pads.push({ x, z, s: R(.7, 1.7), ry: R(0, 6.28) });
      if (rnd() < .24) lotusList.push({ x: x + R(-.3, .3), z: z + R(-.3, .3), ry: R(0, 6.28), s: R(.85, 1.25) });
    }
    const m = new THREE.InstancedMesh(padG, new THREE.MeshLambertMaterial({ color: C('#2F5A43'), side: THREE.DoubleSide }), pads.length);
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    pads.forEach((p, i) => m.setMatrixAt(i, M4.compose(new THREE.Vector3(p.x, .02, p.z), q.setFromAxisAngle(up, p.ry), new THREE.Vector3(p.s, 1, p.s))));
    m.layers.set(1);
    scene.add(m);
    // they open in a wave that spreads out from our lotus, as the sun comes up
    for (const l of lotusList) l.b = 4.5 + Math.min(.32, Math.hypot(l.x - REST.x, l.z - REST.z) / 46) + R(0, .04);
  }
  let field = [], lastBloom = -1;

  /* ---------- gold glitter: a puff of it from every flower as it opens, and a ring round ours ---------- */
  {
    const per = SMALL ? 8 : 14, ring = SMALL ? 70 : 130, N = lotusList.length * per + ring;
    const g = new THREE.BufferGeometry(), base = new Float32Array(N * 3), s = new Float32Array(N * 4);
    let j = 0;
    for (const l of lotusList) for (let k = 0; k < per; k++, j++) { base.set([l.x, .35, l.z], j * 3); s.set([rnd(), rnd(), rnd(), l.b + .04], j * 4); }
    for (let k = 0; k < ring; k++, j++) { base.set([REST.x, .4, REST.z], j * 3); s.set([rnd(), rnd(), rnd(), -4.72 - rnd() * .1], j * 4); }
    g.setAttribute('position', new THREE.BufferAttribute(base, 3));
    g.setAttribute('sd', new THREE.BufferAttribute(s, 4));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time, px: pxU, st: storyT, gold: { value: C('#FFD58A') }, rose: { value: C('#FFC2DA') } },
      vertexShader: `attribute vec4 sd; uniform float time, px, st; varying float vA; varying float vK;
        void main(){
          vec3 p = position;
          float tw = .55 + .45 * sin(time * (3. + sd.x * 5.) + sd.y * 40.);
          if (sd.w > 0.) {
            // a puff rising from a flower as it opens, then a slow drift of a few motes
            float a = clamp((st - sd.w) / .2, 0., 1.);
            float an = sd.x * 6.283, r = .2 + sd.y * 1.1 * sqrt(a);
            p += vec3(cos(an) * r, a * (1.2 + sd.z * 2.2) + sin(time * .8 + sd.x * 9.) * .15 * a, sin(an) * r);
            vA = step(.001, a) * (1. - a) * (1. - a) * 1.6 + step(.999, a) * step(.75, sd.z) * .35 * tw;
            if (a >= .999) p += vec3(sin(time * .3 + sd.x * 20.), .5 + .4 * sin(time * .5 + sd.y * 9.), cos(time * .25 + sd.z * 7.)) * .9;
          } else {
            // a slow ring of light round our lotus once it has opened
            float on = smoothstep(-sd.w, -sd.w + .2, st);
            float an = sd.x * 6.283 + time * (.15 + sd.y * .1);
            float r = 1.6 + sd.z * 1.4;
            p += vec3(cos(an) * r, .2 + sd.y * 1.8 + sin(time + sd.x * 30.) * .2, sin(an) * r);
            vA = on * .7 * tw;
          }
          vA *= tw; vK = sd.z;
          vec4 mv = viewMatrix * vec4(p, 1.);
          gl_PointSize = px * (1.6 + sd.y * 1.8) * 34. / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 gold, rose; varying float vA; varying float vK;
        void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); if (d > .5 || vA < .01) discard;
          // a little four-point star
          float star = max(smoothstep(.06, 0., abs(q.x)) * smoothstep(.5, 0., abs(q.y)), smoothstep(.06, 0., abs(q.y)) * smoothstep(.5, 0., abs(q.x)));
          float core = smoothstep(.18, 0., d);
          gl_FragColor = vec4(mix(gold, rose, vK * .5) * vA * (core + star * .8), 1.); ${OUT} }`
    }));
    pts.frustumCulled = false; pts.layers.set(1); scene.add(pts);
  }

  /* ---------- birds crossing the sunrise ---------- */
  const birds = [];
  let birdMesh;
  {
    const g = new THREE.BufferGeometry();
    const P = [0, 0, .35, 0, 0, -.35, 0, .02, 0, 0, 0, .12, -1, 0, -.1, 0, 0, -.18, 0, 0, .12, 1, 0, -.1, 0, 0, -.18];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('w', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, 1, 0, 0, 1, 0]), 1));
    const N = SMALL ? 9 : 15;
    const ph = new Float32Array(N); for (let i = 0; i < N; i++) ph[i] = R(0, 6.28);
    g.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 1));
    birdMesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, uniforms: { time, op: { value: 0 } },
      vertexShader: `attribute float w; attribute float ph; uniform float time; void main(){
          vec3 p = position; float f = sin(time * 7. + ph); p.y += f * w * .55; p.x *= 1. - .25 * w * abs(f);
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float op; void main(){ gl_FragColor = vec4(.13,.09,.14, op); }`
    }), N);
    birdMesh.frustumCulled = false; birdMesh.layers.set(1); birdMesh.visible = false;
    for (let i = 0; i < N; i++) birds.push({ o: new THREE.Vector3(R(-6, 6) + (i % 2 ? i : -i) * .5, R(-2, 2.5), -i * R(.8, 1.4)), s: R(.55, .8) });
    scene.add(birdMesh);
  }

  /* ---------- fireflies, and petals by the temple ---------- */
  function drift(N, col, box, size, fall) {
    const g = new THREE.BufferGeometry(), s = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) s.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('sd', new THREE.BufferAttribute(s, 4));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time, px: pxU, dawn, col: { value: col }, lo: { value: new THREE.Vector3(box[0], box[1], box[2]) }, hi: { value: new THREE.Vector3(box[3], box[4], box[5]) } },
      vertexShader: `attribute vec4 sd; uniform float time, px, dawn; uniform vec3 lo, hi; varying float vA;
        void main(){
          vec3 p = mix(lo, hi, sd.xyz);
          ${fall ? 'p.y = lo.y + mod(sd.y * (hi.y - lo.y) - time * (.45 + sd.w * .35), hi.y - lo.y); p.x += sin(time * .8 + sd.w * 9.) * 1.2; p.z += cos(time * .6 + sd.x * 7.) * .8;' : 'p += vec3(sin(time * .4 + sd.w * 7.), sin(time * .6 + sd.x * 9.) * .6, cos(time * .35 + sd.y * 8.)) * 1.5;'}
          vA = ${fall ? '.5 * (.4 + .6 * dawn)' : '(1. - dawn) * pow(.5 + .5 * sin(time * (1.4 + sd.w * 2.) + sd.x * 50.), 3.)'};
          vec4 mv = viewMatrix * vec4(p, 1.);
          gl_PointSize = px * ${size.toFixed(1)} / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 col; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(col * vA * (smoothstep(.5, .0, d) * .6 + smoothstep(.15, .0, d)), 1.); ${OUT} }`
    }));
    p.frustumCulled = false; p.layers.set(1); scene.add(p);
  }
  drift(SMALL ? 70 : 140, C('#FFD98A'), [-10, .5, 8, 10, 8, 70], 40, false);
  drift(SMALL ? 50 : 90, C('#FFD98A'), [-6, TOP + .3, -60, 6, TOP + 4, -4], 40, false);
  drift(SMALL ? 120 : 240, C('#F2BED3'), [-24, 0, 74, 24, 13, 136], 24, true);

  /* ---------- the garden's models, once they have loaded ---------- */
  function addModels(M, place) {
    const P = (m, list, layer = 0) => m && list.length && place(m, list, false, layer, scene);
    const top = [];
    for (let z = -78; z < -4; z += R(5, 8)) for (const s of [-1, 1]) { const x = s * R(7.5, 13); top.push({ x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.85, 1.25) }); }
    for (let i = 0; i < 16; i++) { const x = (rnd() < .5 ? -1 : 1) * R(12, 30), z = R(-80, -6); top.push({ x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(1, 1.5) }); }
    const pond = [];
    for (let i = 0; i < (SMALL ? 18 : 32); i++) {
      const z = R(60, 150), side = rnd() < .5 ? -1 : 1, x = side * (halfW(Math.min(z, POND_END)) + R(4, 16));
      if (z > POND_END - 4 && Math.abs(x) < 14) continue;
      pond.push({ x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.9, 1.4) });
    }
    for (let i = 0; i < 10; i++) { const z = R(4, 40), side = rnd() < .5 ? -1 : 1, x = side * R(14, 22); pond.push({ x, y: H(x, z) - .2, z, ry: R(0, 6.28), s: R(1, 1.3) }); }
    P(M.cherry, top.concat(pond));
    if (M.willow) P(M.willow, Array.from({ length: 5 }, () => { const s = rnd() < .5 ? -1 : 1, x = s * R(6.5, 8.5), z = R(-75, -30); return { x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.9, 1.1), tz: -s * .05 }; }));
    if (M.bush) P(M.bush, Array.from({ length: 60 }, () => { const z = R(-75, 115), s = rnd() < .5 ? -1 : 1, x = z < 0 ? s * R(4.2, 9) : s * (halfW(z) + R(.4, 3)); return { x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.8, 1.5) }; }), 1);
    if (M.bushflower) P(M.bushflower, Array.from({ length: 30 }, () => { const z = R(-75, -6), s = rnd() < .5 ? -1 : 1, x = s * R(4.4, 8); return { x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.8, 1.3) }; }), 1);
    if (M.rock) P(M.rock, Array.from({ length: 26 }, () => { const a = R(0, Math.PI), r = R(6, 11); let x = Math.cos(a) * r * 1.3; const z = 2 + Math.sin(a) * r * .8; if (Math.abs(x) < 4) x = Math.sign(x || 1) * R(4, 6); return { x, y: -.45, z, ry: R(0, 6.28), s: R(.9, 1.7), tx: R(-.2, .2) }; }));
    if (M.rocks) P(M.rocks, Array.from({ length: 30 }, () => { const z = R(4, 60), s = rnd() < .5 ? -1 : 1, x = s * (halfW(z) - R(-.5, 1)); return { x, y: -.25, z, ry: R(0, 6.28), s: R(1, 2) }; }));
    if (M.lilylotus && lotusList.length) {
      field = M.lilylotus.parts.map(p => { const im = new THREE.InstancedMesh(p.g, p.m, lotusList.length); im.layers.set(1); im.frustumCulled = false; scene.add(im); return im; });
      lastBloom = -1;
    }
  }
  // the temple's own models: torii, pagoda, stone lanterns, bamboo
  let haveTorii = false;
  function addTemple(T, place) {
    const P = (m, list) => m && list.length && place(m, list, false, 0, scene);
    if (T.torii) {
      const s = T.torii.size;
      P(T.torii, [{ x: 0, y: -.8, z: TZ, ry: s.z > s.x ? Math.PI / 2 : 0, s: 1 }]);
      haveTorii = true;
    }
    if (T.pagoda) { P(T.pagoda, [{ x: 0, y: 1.2, z: PZ + 1, ry: Math.PI / 4, s: 1 }]); glow(C('#FFB061'), 6, 0, 2.8, PZ - 3.6); }
    if (T.toro) {
      const ys = toroAt.map(([x, z, inWater]) => inWater ? -.4 : groundAt(x, z) - .05);
      P(T.toro, toroAt.map(([x, z], i) => ({ x, y: ys[i], z, ry: R(0, 6.28), s: 1 })));
      toroAt.forEach(([x, z], i) => glow(C('#FFB061'), 3, x, ys[i] + T.toro.size.y * .72, z));
    }
    if (T.bamboo) {
      const b = [];
      for (let i = 0; i < (SMALL ? 26 : 46); i++) { const z = R(40, 118), s = rnd() < .5 ? -1 : 1, x = s * (halfW(z) + R(2.5, 9)); b.push({ x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.8, 1.3) }); }
      for (let i = 0; i < 14; i++) { const s = rnd() < .5 ? -1 : 1, x = s * R(11, 16), z = PZ + R(-4, 12); b.push({ x, y: H(x, z) - .1, z, ry: R(0, 6.28), s: R(.9, 1.3) }); }
      P(T.bamboo, b);
    }
    if (!haveTorii) fallbackTorii();
  }
  function fallbackTorii() {
    const lac = new THREE.MeshLambertMaterial({ color: C('#B23A2E') }), dark = new THREE.MeshLambertMaterial({ color: C('#231C26') });
    for (const x of [-4.4, 4.4]) add(new THREE.CylinderGeometry(.42, .5, 10, 14), lac, x, 3.8, TZ);
    add(new THREE.BoxGeometry(13.5, .6, 1.1), dark, 0, 9.1, TZ);
    add(new THREE.BoxGeometry(13, .5, .9), lac, 0, 8.55, TZ);
    add(new THREE.BoxGeometry(11, .45, .55), lac, 0, 7.0, TZ);
    haveTorii = true;
  }

  /* ---------- where the lotus is, at any moment of the story ---------- */
  function lotusAt(t, out) {
    if (t < 3.22) { const f = Math.max(0, (t - 3) / .22); return out.set(Math.sin(f * 5) * .4, TOP - .3, -42 + 42 * Math.pow(f, 1.35)); }
    if (t < 3.4) { const f = (t - 3.22) / .18, y = (TOP - .3) * (1 - f * f); return out.set(.3 * f, y, arc(y) + .7); }
    const f = sm(3.4, 4.55, t), z0 = arc(0) + .7;
    return out.set(Math.sin(f * 8) * 1.1 * (1 - f) + .3 * (1 - f), 0, z0 + f * (REST.z - z0));
  }

  /* ---------- the camera: one spline, keyed to the story ---------- */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const at = (t, dx, dy, dz) => lotusAt(t, new THREE.Vector3()).add(V(dx, dy, dz));
  const KEYS = [
    [3.00, at(3.00, 0, 2.3, -9.5), at(3.00, 0, .85, 5)],        // matches the river: just behind the lotus
    [3.12, at(3.12, .6, 2.4, -8.5), at(3.12, 0, .1, 9)],
    [3.19, V(1.6, TOP + 3.2, -14.5), V(0, TOP - 5.5, 16)],      // the river ends in the sky; the canyon opens below
    [3.25, V(2.6, TOP + 2.2, -5.5), V(0, TOP - 5, 30)],         // at the edge: the canyon, and far off the pagoda
    [3.32, V(8.5, TOP - 5, 5.5), V(0, 8, 2.5)],                 // out into the air beside the fall
    [3.40, V(7.5, 3, 12.5), V(0, 1.4, 3.6)],                    // the splash
    [3.58, V(2.8, 2.3, 19.5), V(0, 4.2, 1.5)],                  // the lotus in front of the falling water
    [3.78, at(3.78, 8.5, 2.4, 3), at(3.78, 0, .8, 0)],          // round its side
    [3.98, at(3.98, 1.5, 2.5, -10.5), V(0, 3, 80)],             // behind it: the torii ahead
    [4.25, at(4.25, .4, 2.3, -10.5), V(0, 3.8, 108)],           // through the gate
    [4.55, V(-1.6, 2.3, 85), V(.5, 1.6, 110)],
    [5.00, V(-2.2, 2.9, 83.5), V(1, 1.2, 128)]                    // rise for the sunrise
  ];
  const camC = new THREE.CatmullRomCurve3(KEYS.map(k => k[1]), false, 'centripetal');
  const lookC = new THREE.CatmullRomCurve3(KEYS.map(k => k[2]), false, 'centripetal');
  function keyU(t) {
    const n = KEYS.length;
    if (t <= KEYS[0][0]) return 0;
    for (let i = 0; i < n - 1; i++) if (t < KEYS[i + 1][0]) return (i + (t - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0])) / (n - 1);
    return 1;
  }

  /* ---------- each frame ---------- */
  const look = new THREE.Vector3(), cam = new THREE.Vector3(), lotus = new THREE.Vector3(), tmp = new THREE.Vector3();
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), E = new THREE.Euler();
  const lcN = C('#9FA9E8'), lcD = C('#FFB07A'), htN = C('#353D70'), htD = C('#A88AA6'), hbN = C('#101120'), hbD = C('#4B3A48');
  const mistN = C('#7A83A8'), mistD = C('#E8C6C2');
  function pose(t, camera, mouse) {
    const T = time.value;
    storyT.value = t;
    lotusAt(t, lotus);
    if (!RM) lotus.x += Math.sin(T * .3) * .12;
    const u = keyU(t);
    camC.getPoint(u, cam); lookC.getPoint(u, look);
    look.lerp(tmp.copy(lotus).setY(lotus.y + .4), sm(3.25, 3.3, t) * (1 - sm(3.38, 3.46, t)) * .85);
    camera.position.set(cam.x + mouse.x * 1.1, cam.y - mouse.y * .4, cam.z);
    camera.lookAt(look);

    // night turns to dawn, and the sun comes up
    const dk = sm(3.95, 4.8, t);
    dawn.value = dk;
    sunDir.set(.2, -.06 + .2 * sm(4.15, 5, t), 1).normalize();
    Ld.value.copy(moonDir).lerp(sunDir, dk);
    Ld.value.y = Math.max(Ld.value.y, .08); Ld.value.normalize();
    Lc.value.copy(lcN).lerp(lcD, dk).multiplyScalar(.85 + .15 * dk);
    hTop.value.copy(htN).lerp(htD, dk); hBot.value.copy(hbN).lerp(hbD, dk);
    // out of the river's mist at the start, a clear dawn haze at the end
    const clear = sm(3.0, 3.13, t);
    fogC.value.copy(fogRiver).lerp(fogNight, clear).lerp(fogDawn, dk);
    fogD.value = .07 * (1 - clear) + (.01 - .004 * dk) * clear;
    scene.fog.color.copy(fogC.value); scene.fog.density = fogD.value;
    hemi.color.copy(hTop.value); hemi.groundColor.copy(hBot.value); hemi.intensity = 1.1 + .5 * dk;
    key.color.copy(Lc.value); key.intensity = 1.2 + .6 * dk;
    key.position.copy(cam).addScaledVector(Ld.value, 60); key.target.position.copy(cam); key.target.updateMatrixWorld();
    sky.position.copy(camera.position);

    waterMat.uniforms.lotusP.value.copy(lotus);
    waterMat.uniforms.splash.value = Math.max(0, 1 - Math.abs(t - 3.42) / .06);

    // the lanterns ride ahead of the lotus, tumble over the edge, then spread out over the pond
    for (const r of riders) {
      lotusAt(Math.min(t + r.lead, 4.7), tmp);
      const spread = sm(3.45, 4.6, t + r.lead);
      tmp.x += r.side * r.w * (tmp.y > TOP - 1 ? 1 : .6) * (1 - spread);
      tmp.lerp(r.rest, spread * spread);
      const bob = RM ? 0 : Math.sin(T * 1.3 + r.ph) * .03;
      r.g.position.set(tmp.x, tmp.y + bob, tmp.z); r.g.rotation.y = T * .2 + r.ph;
      r.g.rotation.z = tmp.y > .2 && tmp.y < TOP - 1 ? Math.sin(T * 3 + r.ph) * .6 : 0;
      r.gl.position.set(tmp.x, tmp.y + .2 + bob, tmp.z);
    }

    // mist: rising from the pool, lying on the pond at dawn
    mistCol.copy(mistN).lerp(mistD, dk);
    for (const m of mists) {
      const a = (T * m.v + m.ph) % 1;
      if (m.base) {
        m.s.position.set(m.x + Math.sin(T * .2 + m.ph * 6) * 1.2, .5 + a * 9, m.z + a * 3);
        m.s.scale.setScalar(m.sc * (.6 + a * .9));
        m.s.material.opacity = .32 * Math.sin(a * Math.PI) * (1 - dk * .3) * sm(m.sc * .5, m.sc * 1.6, m.s.position.distanceTo(camera.position));
      } else {
        m.s.position.set(m.x + Math.sin(T * .05 + m.ph * 6) * 4, 1.2, m.z);
        m.s.scale.set(m.sc, m.sc * .35, 1);
        m.s.material.opacity = .4 * dk;
      }
      m.s.material.color.copy(mistCol);
    }
    for (const g of glows) g.material.opacity = 1 - dk * .45;

    // the lotus field opens in a wave from ours
    if (field.length && Math.abs(t - lastBloom) > .002) {
      lastBloom = t;
      lotusList.forEach((l, i) => {
        const o = sm(l.b, l.b + .16, t);
        Q.setFromEuler(E.set(0, l.ry + o * .4, 0));
        M4.compose(tmp.set(l.x, .04, l.z), Q, S3.set(1, .25 + .75 * o, 1).multiplyScalar(l.s * (.3 + .7 * o)));
        for (const im of field) im.setMatrixAt(i, M4);
      });
      for (const im of field) im.instanceMatrix.needsUpdate = true;
    }

    // birds cross the sunrise
    const bk = sm(4.62, 4.8, t);
    birdMesh.material.uniforms.op.value = bk * .9;
    birdMesh.visible = bk > 0;
    if (bk > 0) {
      const f = ((T * .035) % 1.4) - .2;
      birds.forEach((b, i) => {
        tmp.set(-46 + f * 92 + b.o.z * 2.2, 25 + b.o.y + Math.sin(T * .4 + i) * .4 + f * 4, 140 + b.o.x * 1.5);
        Q.setFromEuler(E.set(0, Math.PI / 2 + .15, 0));
        birdMesh.setMatrixAt(i, M4.compose(tmp, Q, S3.setScalar(b.s)));
      });
      birdMesh.instanceMatrix.needsUpdate = true;
    }
    return lotus;
  }
  return { scene, pose, renderMirror, setSize, addModels, addTemple, lotus };
}
