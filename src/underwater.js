/* The first act of the story: under the river.
   A seed rests in the dark mud; its roots spread like glowing threads; a stem grows up through the water,
   past reeds, koi, drifting motes and shafts of moonlight, to the surface, where the bud breaks into the
   garden above (garden.js takes over there). Everything here is drawn with small custom shaders. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function makeUnder({ time, SMALL, RM, pxU, glowTex }) {
  const scene = new THREE.Scene();
  const C = (h) => new THREE.Color(h);
  const BED = -26;
  let sd = 31;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
  const R = (a, b) => a + (b - a) * rnd();
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  const fogDeep = C('#061521'), fogNear = C('#0F3442');
  const fogC = { value: fogDeep.clone() }, fogD = { value: .052 };
  scene.fog = new THREE.FogExp2(fogC.value, fogD.value);
  const nearS = { value: 0 }, wake = { value: 0 }, roots = { value: 0 }, growY = { value: BED }, seedPos = new THREE.Vector3(0, BED + .34, 0);
  const U = { time, fogC, fogD };
  const FOG = `uniform vec3 fogC; uniform float fogD;
    vec3 uFog(vec3 c, float d){ float f = 1. - exp(-fogD*fogD*d*d); return mix(c, fogC, clamp(f,0.,1.)); }`;
  const OUT = `
#include <colorspace_fragment>
`;

  scene.add(new THREE.HemisphereLight(0x6FA9B8, 0x081218, 1.3));
  const sun = new THREE.DirectionalLight(0xA7D8DE, .9); sun.position.set(-4, 20, 3); scene.add(sun);

  /* ---------- the water all around: deep below, lighter towards the surface ---------- */
  const back = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ...U, nearS, cDown: { value: C('#01060C') }, cUp0: { value: C('#16404F') }, cUp1: { value: C('#4E8E9C') }, cSh: { value: C('#7FC2C9') } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 fogC, cDown, cUp0, cUp1, cSh; uniform float nearS, time; varying vec3 vD;
      void main(){ vec3 d = normalize(vD);
        vec3 c = mix(fogC, cDown, smoothstep(0., -.7, d.y));
        c = mix(c, mix(cUp0, cUp1, nearS), smoothstep(.05, .95, d.y) * (.55 + .45 * nearS));
        float a = atan(d.x, d.z);
        float sh = pow(.5 + .5 * sin(a * 9. + time * .15) * sin(a * 5. - time * .11 + 1.), 3.) * smoothstep(.15, .85, d.y);
        c += cSh * sh * (.07 + .12 * nearS);
        gl_FragColor = vec4(c, 1.); ${OUT} }`
  }));
  back.renderOrder = 999;
  scene.add(back);

  /* ---------- the surface, seen from below: a bright window of sky, mirror-dark around it ---------- */
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false,
    uniforms: { ...U, nearS, cWin: { value: C('#9EC9D2') }, cSky: { value: C('#D9D3F2') }, cOut: { value: C('#0E2E3A') } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 cWin, cSky, cOut; uniform float nearS, time; varying vec3 vW; ${FOG}
      void main(){
        vec3 V = normalize(vW - cameraPosition);
        vec2 p = vW.xz;
        float a = sin(p.x*1.3 + time*.8 + sin(p.y*.6)) * sin(p.y*.9 - time*.6);
        float b = sin(p.x*3.1 - p.y*2.2 + time*1.5) * sin(p.y*2.7 + p.x*1.3 - time*1.2);
        float ct = V.y + a * .035 + b * .02;
        float win = smoothstep(.60, .70, ct);
        vec3 inside = mix(cWin, cSky, pow(max(ct, 0.), 8.) * .8) * (.85 + .25 * b);
        vec3 c = mix(cOut * (1. + .4 * a), inside, win);
        c += cSky * exp(-abs(ct - .66) * 55.) * .5;
        c = uFog(c, length(vW - cameraPosition) * (.42 - .2 * nearS));
        gl_FragColor = vec4(c, 1.); ${OUT} }`
  }));
  surf.rotation.x = Math.PI / 2;
  scene.add(surf);

  // keep tall things out of the camera's way (it circles the stem at a radius of about 5.6 to 8.2)
  const nearCam = (x, z, m) => {
    for (let o = .4; o < 2.6; o += .08) for (const r of [5.6, 6.9, 8.2]) if (Math.hypot(x - Math.sin(o) * r, z - Math.cos(o) * r) < m) return true;
    return false;
  };

  /* ---------- the riverbed: soft mud, slow dunes, caustics, a pool of light round the seed ---------- */
  const bedH = (x, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    let h = .9 * Math.sin(x * .13 + z * .07) * Math.sin(z * .11 - x * .05) + .35 * Math.sin(x * .41 + 1.3) * Math.sin(z * .37);
    h += 9 * Math.pow(sm(22, 85, r), 1.3) * (.6 + .4 * Math.sin(a * 3 + 1));
    h *= sm(.6, 3.2, r) * .85 + .15;
    return BED + h - .35 * (1 - sm(0, 1.6, r));
  };
  {
    const n = SMALL ? 110 : 150;
    const g = new THREE.PlaneGeometry(200, 200, n, n); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, v = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, bedH(x, z));
      v[i] = .5 + .5 * Math.sin(x * .9 + Math.sin(z * .7) * 2) * Math.sin(z * .6 - x * .3);
    }
    g.setAttribute('vv', new THREE.BufferAttribute(v, 1));
    g.computeVertexNormals();
    const bed = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, wake, roots, seed: { value: seedPos }, mudA: { value: C('#141E24') }, mudB: { value: C('#26302F') }, caus: { value: C('#8FD3D2') }, gold: { value: C('#F2C877') } },
      vertexShader: `attribute float vv; varying float vV; varying vec3 vW; varying vec3 vN;
        void main(){ vV = vv; vN = normal; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 mudA, mudB, caus, gold, seed; uniform float time, wake, roots; varying float vV; varying vec3 vW; varying vec3 vN; ${FOG}
        float cs(vec2 p, float t){ vec2 q = p;
          for (int k = 0; k < 3; k++) q += .55 * vec2(sin(q.y * 1.7 + t), sin(q.x * 1.5 - t * .9));
          float v = sin(q.x * 2.1) * sin(q.y * 2.1); return pow(1. - abs(v), 10.); }
        void main(){
          vec3 base = mix(mudA, mudB, vV) * (.55 + .45 * max(vN.y, 0.));
          float d = length(vW.xz - seed.xz);
          float k = (cs(vW.xz * .34, time * .4) * .7 + cs(vW.xz * .6 + 3., time * .55) * .3) * (exp(-d * .16) * .9 + .1);
          vec3 c = base * .8 + caus * k * .34;
          c += gold * (exp(-d * d * .35) * (.2 + .38 * wake) + exp(-d * .45) * .07 * roots);
          c = uFog(c, length(vW - cameraPosition));
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    }));
    scene.add(bed);
  }

  /* ---------- stones ---------- */
  {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = .78 + .35 * Math.abs(Math.sin(p.getX(i) * 3.1 + p.getY(i) * 1.7 + p.getZ(i) * 2.3)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .62, p.getZ(i) * f); }
    g.computeVertexNormals();
    const n = 20, m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: C('#33414A'), flatShading: true }), n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const a = i < 7 ? -1.6 + (i - 3) * .45 + R(-.15, .15) : R(0, 6.28), r = i < 7 ? R(1.4, 2.6) : R(9, 30), x = Math.cos(a) * r, z = Math.sin(a) * r, s = i < 7 ? R(.2, .42) : R(.6, 2.4);
      M.compose(new THREE.Vector3(x, bedH(x, z) + s * .15, z), q.setFromEuler(e.set(R(-.3, .3), R(0, 6), R(-.3, .3))), new THREE.Vector3(s, s, s));
      m.setMatrixAt(i, M);
    }
    scene.add(m);
  }

  /* ---------- the seed ---------- */
  const seedMat = new THREE.ShaderMaterial({
    // small screens show the seed large, where its dark shell reads as brown: give them a little more gold in it
    uniforms: { ...U, wake, gold: { value: C('#F6CF7E') }, shell: { value: C('#3A2E22') }, lift: { value: matchMedia('(pointer: coarse), (max-width: 760px)').matches ? .23 : .1 } },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 gold, shell; uniform float time, wake, lift; varying vec3 vN; varying vec3 vP; varying vec3 vW;
      void main(){
        float fr = pow(1. - abs(vN.z), 2.);
        float crack = smoothstep(.12, .0, abs(sin(atan(vP.z, vP.x) * 3. + vP.y * 7.))) * smoothstep(-.3, .25, vP.y);
        float pulse = .75 + .25 * sin(time * 1.6);
        vec3 c = mix(shell * (.7 + .7 * vN.y) + gold * lift, gold * 1.5, crack * (.4 + .6 * wake) * pulse);
        c += gold * fr * (.6 + .5 * wake) * pulse;
        gl_FragColor = vec4(c, 1.); ${OUT} }`
  });
  const seedM = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 24), seedMat);
  seedM.scale.set(1, .82, 1);
  seedM.position.copy(seedPos);
  scene.add(seedM);
  const glows = [];
  function glow(color, size, pos) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    s.scale.setScalar(size); s.position.copy(pos); scene.add(s); glows.push(s); return s;
  }
  const g1 = glow(C('#F6C46E'), 4.2, seedPos), g2 = glow(C('#FFF0C8'), 1.3, seedPos);

  /* ---------- roots: gold threads spreading through the mud, with pulses running along them ---------- */
  {
    const geos = [];
    const addRoot = (from, ang, len, r0, depth, delay) => {
      const pts = [from.clone()];
      let p = from.clone(), a = ang;
      const steps = 7;
      for (let i = 1; i <= steps; i++) {
        a += R(-.45, .45);
        const st = len / steps;
        p = p.clone().add(new THREE.Vector3(Math.cos(a) * st, 0, Math.sin(a) * st));
        p.y = bedH(p.x, p.z) + .015;
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const g = new THREE.TubeGeometry(curve, 40, r0, 5, false);
      const n = g.attributes.position.count, ph = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { ph[i * 2] = delay; ph[i * 2 + 1] = rnd(); }
      g.setAttribute('rd', new THREE.BufferAttribute(ph, 2));
      geos.push(g);
      if (depth < 2) for (let k = 0; k < 2; k++) {
        const j = 2 + Math.floor(rnd() * 4);
        addRoot(pts[j], a + R(-1.1, 1.1), len * R(.4, .6), r0 * .6, depth + 1, delay + j / steps * .5);
      }
    };
    const N = SMALL ? 7 : 9;
    for (let i = 0; i < N; i++) addRoot(seedPos.clone().setY(BED + .1), i / N * 6.283 + R(-.2, .2), R(4.5, 9), .017, 0, 0);
    const g = mergeGeometries(geos.map(x => { x.deleteAttribute('normal'); return x; }));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { ...U, roots, gold: { value: C('#F2C877') }, rose: { value: C('#EDB9D0') } },
      vertexShader: `attribute vec2 rd; varying vec2 vR; varying float vU; void main(){ vR = rd; vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform vec3 gold, rose; uniform float time, roots; varying vec2 vR; varying float vU;
        void main(){
          float g = roots * 1.6 - vR.x - vU * .55;
          if (g < 0.) discard;
          float pulse = smoothstep(.06, 0., abs(fract(vU * 1.5 - time * .35 + vR.y) - .5) - .44);
          vec3 c = mix(gold, rose, vR.y * .5) * (.1 + .45 * pulse) * smoothstep(0., .08, g) * (1. - vU * .6);
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    }));
    scene.add(m);
  }

  /* ---------- the stem: grows up through the water as the story rises ---------- */
  const stemPts = [];
  for (let i = 0; i <= 12; i++) {
    const f = i / 12, y = BED + .3 + f * (-.05 - BED - .3);
    stemPts.push(new THREE.Vector3(.7 * Math.sin(f * 3.2) * f, y, .45 * Math.sin(f * 2.3 + .4) * f));
  }
  const stemCurve = new THREE.CatmullRomCurve3(stemPts);
  const stemSamples = stemCurve.getSpacedPoints(400);
  const tipAt = (y) => {
    for (let i = 1; i < stemSamples.length; i++) if (stemSamples[i].y >= y) {
      const a = stemSamples[i - 1], b = stemSamples[i], f = (y - a.y) / Math.max(1e-6, b.y - a.y);
      return a.clone().lerp(b, f);
    }
    return stemSamples[stemSamples.length - 1].clone();
  };
  {
    const m = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 260, .052, 10, false), new THREE.ShaderMaterial({
      uniforms: { ...U, growY, green: { value: C('#2F5E48') }, lit: { value: C('#8CC7A0') }, gold: { value: C('#F2C877') } },
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vN = normal; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 green, lit, gold; uniform float growY, time; varying vec3 vW; varying vec3 vN; ${FOG}
        void main(){
          if (vW.y > growY) discard;
          vec3 V = normalize(cameraPosition - vW);
          float rim = pow(1. - abs(dot(V, normalize(vN))), 2.);
          vec3 c = green * (.5 + .5 * max(vN.y, 0.)) + lit * rim * .55;
          c += gold * smoothstep(.6, 0., growY - vW.y) * .3;
          c += gold * .12 * smoothstep(.97, 1., sin(vW.y * 2.2 - time * 2.));
          c = uFog(c, length(vW - cameraPosition));
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    }));
    scene.add(m);
  }
  // the bud at the tip
  const bud = new THREE.Group();
  {
    const prof = [];
    for (let i = 0; i <= 16; i++) { const f = i / 16; prof.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(f, .8)) * .2 * (1 - f * .25) + .001, f * .62)); }
    const g = new THREE.LatheGeometry(prof, 24);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...U, pink: { value: C('#F1C4D8') }, deep: { value: C('#B56C8E') }, green: { value: C('#4F7F5A') } },
      vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 pink, deep, green; uniform float time; varying vec3 vP; varying vec3 vN; varying vec3 vW; ${FOG}
        void main(){
          float f = vP.y / .62;
          float seam = smoothstep(.15, 0., abs(sin(atan(vP.z, vP.x) * 2.5)));
          vec3 c = mix(green, mix(pink, deep, pow(f, 3.) + seam * .3), smoothstep(.05, .3, f));
          c *= .55 + .45 * max(vN.y, 0.) + .35 * pow(1. - abs(vN.z), 2.);
          c += pink * .25 * pow(1. - abs(vN.z), 3.);
          c = uFog(c, length(vW - cameraPosition));
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    }));
    bud.add(m);
  }
  scene.add(bud);
  const budGlow = glow(C('#F3BFD6'), 1.6, new THREE.Vector3());

  /* ---------- lotus pads overhead, backlit, on their own stems ---------- */
  {
    const padG = new THREE.CircleGeometry(1, 40, .22, Math.PI * 2 - .44); padG.rotateX(Math.PI / 2);
    const padM = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U, dark: { value: C('#10261C') }, vein: { value: C('#5E9A64') } },
      vertexShader: `varying vec2 vL; varying vec3 vW; void main(){ vL = position.xz; vec4 w = modelMatrix * instanceMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 dark, vein; varying vec2 vL; varying vec3 vW; ${FOG}
        void main(){
          float r = length(vL), a = atan(vL.y, vL.x);
          float v = pow(abs(sin(a * 11.)), 40.) * smoothstep(1., .1, r) + smoothstep(.12, 0., r);
          vec3 c = mix(dark, vein, .25 + .35 * (1. - r) + .5 * v);
          c += vein * .35 * smoothstep(.85, 1., r);
          c = uFog(c, length(vW - cameraPosition) * .6);
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    });
    const pads = [], stems = [];
    for (let i = 0; i < (SMALL ? 10 : 14); i++) {
      let a, r, x, z, tries = 0;
      do { a = R(0, 6.28); r = R(2.6, 26); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (nearCam(x, z, 3.8) && ++tries < 40);
      pads.push({ x, z, s: R(.7, 1.5), ry: R(0, 6.28) });
      const b = new THREE.Vector3(x + R(-1.5, 1.5), bedH(x, z) + .05, z + R(-1.5, 1.5));
      const mid = b.clone().lerp(new THREE.Vector3(x, -.1, z), .5).add(new THREE.Vector3(R(-.8, .8), 0, R(-.8, .8)));
      stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([b, mid, new THREE.Vector3(x, -.12, z)]), 24, .035, 6, false));
    }
    const pm = new THREE.InstancedMesh(padG, padM, pads.length), M = new THREE.Matrix4(), q = new THREE.Quaternion();
    pads.forEach((p, i) => pm.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, -.08, p.z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.ry), new THREE.Vector3(p.s, 1, p.s))));
    scene.add(pm);
    const sg = mergeGeometries(stems);
    scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: C('#21402F') })));
  }

  /* ---------- reeds and water plants swaying in the current ---------- */
  {
    const tall = SMALL ? 70 : 120, short = SMALL ? 14 : 24, n = tall + short;
    // tall reeds grow in a few clumps at the edges of the view, short ones in a ring behind the seed
    const clumps = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283 + R(-.3, .3), r = R(13, 34); return [Math.cos(a) * r, Math.sin(a) * r]; });
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 10).translate(0, .5, 0));
    geo.instanceCount = n;
    const ka = new Float32Array(n * 4), kb = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const isShort = i >= tall;
      let a, r, x, z, tries = 0;
      do {
        if (isShort) { a = R(-2.6, -.6); r = R(1.4, 3.6); x = Math.cos(a) * r; z = Math.sin(a) * r; }
        else { const c = clumps[i % clumps.length]; x = c[0] + R(-3.5, 3.5); z = c[1] + R(-3.5, 3.5); }
      } while (!isShort && nearCam(x, z, 4) && ++tries < 30);
      r = Math.hypot(x, z);
      const h = isShort ? R(.5, 2) : R(3, 15) * (.6 + .4 * sm(9, 30, r));
      ka.set([x, bedH(x, z) - .1, z, h], i * 4); kb.set([R(0, 6.28), isShort ? R(.06, .14) : R(.12, .34)], i * 2);
    }
    geo.setAttribute('ka', new THREE.InstancedBufferAttribute(ka, 4));
    geo.setAttribute('kb', new THREE.InstancedBufferAttribute(kb, 2));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U, dark: { value: C('#0B231C') }, lit: { value: C('#4E8E66') }, tip: { value: C('#9FD3A8') } },
      vertexShader: `attribute vec4 ka; attribute vec2 kb; uniform float time; varying float vF; varying vec3 vW;
        void main(){
          float f = position.y; vF = f;
          float w = kb.y * (1. - f * .7);
          float sway = sin(time * .55 + kb.x + f * 2.2) * f * f * ka.w * .14;
          float sway2 = cos(time * .42 + kb.x * 1.7 + f * 1.6) * f * f * ka.w * .08;
          vec3 p = vec3(ka.x + position.x * w * cos(kb.x) + sway, ka.y + f * ka.w, ka.z + position.x * w * sin(kb.x) + sway2);
          vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `uniform vec3 dark, lit, tip; varying float vF; varying vec3 vW; ${FOG}
        void main(){ vec3 c = mix(dark, lit, vF * .8) + tip * pow(vF, 6.) * .25;
          c = uFog(c, length(vW - cameraPosition)); gl_FragColor = vec4(c, 1.); ${OUT} }`
    }));
    m.frustumCulled = false;
    scene.add(m);
  }

  /* ---------- koi, circling the stem at different depths ---------- */
  {
    const body = new THREE.SphereGeometry(1, 14, 8).toNonIndexed(); body.scale(.075, .1, .36); body.deleteAttribute('uv');
    const fin = new THREE.BufferGeometry();
    fin.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.3, 0, .13, -.55, 0, -.13, -.55, 0, 0, -.3, 0, -.13, -.55, 0, .13, -.55,
      .05, 0, .1, .2, -.04, -.02, .05, 0, -.05, -.05, 0, .1, -.05, 0, -.05, -.2, -.04, -.02], 3));
    fin.computeVertexNormals();
    const fishG = mergeGeometries([body, fin]);
    const N = SMALL ? 16 : 26;
    const geo = new THREE.InstancedBufferGeometry().copy(fishG); geo.instanceCount = N;
    const fa = new Float32Array(N * 4), fb = new Float32Array(N * 4);
    const schools = [{ y: -18.5, r: 10 }, { y: -10, r: 7.5 }, { y: -4, r: 10 }];
    for (let i = 0; i < N; i++) {
      const s = schools[i % schools.length];
      fa.set([s.r + R(-2.2, 2.2), s.y + R(-1.6, 1.6), (rnd() < .5 ? 1 : -1) * R(.1, .16), R(0, 6.28)], i * 4);
      fb.set([R(.7, 1.35), rnd(), rnd() < .55 ? 1 : rnd() < .5 ? 2 : 0, R(0, 6.28)], i * 4);
    }
    geo.setAttribute('fa', new THREE.InstancedBufferAttribute(fa, 4));
    geo.setAttribute('fb', new THREE.InstancedBufferAttribute(fb, 4));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...U, white: { value: C('#F3EEE8') }, orange: { value: C('#EE8A4C') }, gold: { value: C('#F2CF8C') }, ink: { value: C('#1A1A22') } },
      vertexShader: `attribute vec4 fa; attribute vec4 fb; uniform float time; varying vec3 vL; varying vec3 vN; varying vec3 vW; varying vec4 vB;
        void main(){
          vB = fb; vL = position;
          float ang = time * fa.z + fa.w;
          float rr = fa.x + sin(time * .3 + fb.w) * .8;
          vec3 ctr = vec3(cos(ang) * rr, fa.y + sin(ang * 2. + fb.w) * .5, sin(ang) * rr);
          vec3 fw = normalize(vec3(-sin(ang), .0, cos(ang)) * sign(fa.z));
          vec3 up = vec3(0., 1., 0.), rt = normalize(cross(fw, up));
          vec3 p = position;
          float body = mix(.3, 1., smoothstep(-.36, .02, p.z)) * (1. - .35 * smoothstep(.12, .36, p.z));
          if (abs(p.x) < .09 && p.z > -.3) { p.x *= body; p.y *= body; }
          p *= fb.x;
          float tail = smoothstep(.1, -.55, position.z);
          p.x += sin(time * 7. + fb.w * 5. + position.z * 9.) * .07 * tail * fb.x;
          vec3 w = ctr + rt * p.x + up * p.y + fw * p.z;
          vN = rt * normal.x + up * normal.y + fw * normal.z; vW = w;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: `uniform vec3 white, orange, gold, ink; varying vec3 vL; varying vec3 vN; varying vec3 vW; varying vec4 vB; ${FOG}
        void main(){
          float pt = smoothstep(-.12, .12, sin(vL.z * 11. + vB.y * 9. + sin(vL.y * 40. + vB.y * 3.) * 1.4) * .6 + sin(vL.z * 23. - vL.y * 31. + vB.y * 5.) * .4 + (vB.y - .55));
          vec3 base = vB.z > 1.5 ? mix(gold, white, pt * .6) : vB.z > .5 ? mix(white, orange, pt) : mix(white, ink, pt * .8);
          vec3 N = normalize(vN);
          vec3 c = base * (.35 + .65 * max(N.y, 0.)) + white * pow(max(N.y, 0.), 12.) * .25;
          c = uFog(c, length(vW - cameraPosition));
          gl_FragColor = vec4(c, 1.); ${OUT} }`
    }));
    m.frustumCulled = false;
    scene.add(m);
  }

  /* ---------- shafts of moonlight through the water ---------- */
  const shafts = [];
  {
    const g = new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0);
    for (let i = 0; i < (SMALL ? 7 : 11); i++) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        uniforms: { ...U, ph: { value: R(0, 6.28) }, col: { value: C('#8FD0D3') }, k: { value: R(.6, 1) } },
        vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `uniform vec3 col; uniform float time, ph, k; varying vec2 vUv; varying vec3 vW; ${FOG}
          void main(){
            float e = pow(sin(vUv.x * 3.14159), 2.) * pow(vUv.y, 1.6) * smoothstep(0., .25, vUv.y);
            float fl = .6 + .4 * sin(time * .5 + ph) * sin(time * .31 + ph * 2.);
            float fog = exp(-length(vW - cameraPosition) * .035);
            gl_FragColor = vec4(col * e * fl * k * .16 * fog, 1.); ${OUT} }`
      }));
      const a = R(0, 6.28), r = R(2, 22);
      m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      m.scale.set(R(1.5, 4.5), R(18, 30), 1);
      m.rotation.order = 'YXZ'; m.rotation.z = R(-.22, .05);
      scene.add(m); shafts.push(m);
    }
  }

  /* ---------- motes drifting in the water, and bubbles ---------- */
  const camU = { value: new THREE.Vector3() };
  {
    const N = SMALL ? 350 : 650, g = new THREE.BufferGeometry(), s = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) s.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('sd', new THREE.BufferAttribute(s, 4));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { ...U, cam: camU, px: pxU, col: { value: C('#BFE3E6') } },
      vertexShader: `attribute vec4 sd; uniform float time, px; uniform vec3 cam; varying float vA;
        void main(){
          vec3 o = sd.xyz * 26. + vec3(sin(time * .1 + sd.w * 6.) * .6, -time * .05 * (.3 + sd.w), cos(time * .08 + sd.x * 6.) * .6);
          vec3 p = cam + mod(o - cam + 13., 26.) - 13.;
          p.y = min(p.y, -.2);
          vec4 mv = viewMatrix * vec4(p, 1.);
          vA = (.25 + .5 * sd.w) * smoothstep(13., 4., length(p - cam));
          gl_PointSize = px * (1.6 + sd.w * 2.4) * 6. / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 col; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(col * vA * smoothstep(.5, .0, d), 1.); ${OUT} }`
    }));
    p.frustumCulled = false; scene.add(p);
  }
  {
    const N = SMALL ? 50 : 80, g = new THREE.BufferGeometry(), s = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const fromSeed = i < N * .3, a = R(0, 6.28), r = fromSeed ? 0 : R(2, 30);
      s.set([Math.cos(a) * r, Math.sin(a) * r, rnd(), fromSeed ? 1 : 0], i * 4);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('sd', new THREE.BufferAttribute(s, 4));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { ...U, wake, px: pxU, seed: { value: seedPos }, col: { value: C('#D8F1F2') } },
      vertexShader: `attribute vec4 sd; uniform float time, px, wake; uniform vec3 seed; varying float vA;
        void main(){
          float H = sd.w > .5 ? 26. : 24., sp = .7 + sd.z * .9;
          float y = mod(time * sp + sd.z * H, H);
          vec3 b = sd.w > .5 ? seed + vec3(sin(sd.z * 40.) * .15, 0., cos(sd.z * 40.) * .15) : vec3(sd.x, -26., sd.y);
          vec3 p = b + vec3(sin(time * 2. + sd.z * 30.) * .12 * (1. + y * .05), y, cos(time * 1.7 + sd.z * 20.) * .12 * (1. + y * .05));
          p.y = min(p.y, -.15);
          vec4 mv = viewMatrix * vec4(p, 1.);
          vA = (sd.w > .5 ? wake : .6) * smoothstep(0., 1., y) * smoothstep(-.1, -1.2, p.y);
          gl_PointSize = px * (.05 + sd.z * .09) * 900. / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 col; varying float vA;
        void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); if (d > .5) discard;
          float rim = smoothstep(.5, .42, d) * smoothstep(.28, .44, d);
          float hi = smoothstep(.14, .0, length(q - vec2(-.16, -.16)));
          gl_FragColor = vec4(col * vA * (rim * .7 + hi + .06), 1.); ${OUT} }`
    }));
    p.frustumCulled = false; scene.add(p);
  }

  /* ---------- the camera: from the seed, up along the stem, to the surface ---------- */
  const subject = new THREE.Vector3(), look = new THREE.Vector3(), tip = new THREE.Vector3();
  function pose(t, camera, mouse, intro = 0) {
    // t: story clock, 0 … 2
    wake.value = sm(.3, .85, t);
    roots.value = sm(.45, 1.05, t);
    const gy = t < .8 ? BED + .3 : t < 1 ? BED + .3 + (t - .8) / .2 * 1.9 : BED + 2.2 + (t - 1) / .95 * (-.1 - BED - 2.2);
    growY.value = Math.min(-.05, gy);
    tip.copy(tipAt(growY.value));
    const showBud = sm(BED + 1.2, BED + 2.4, growY.value);
    bud.position.copy(tip).y -= .05; bud.scale.setScalar(.2 + .8 * showBud); bud.visible = showBud > .01;
    budGlow.position.copy(tip).y += .3; budGlow.material.opacity = showBud * .6;
    const pulse = .8 + .2 * Math.sin(time.value * 1.6);
    g1.material.opacity = (.3 + .35 * wake.value) * pulse * (1 - .5 * sm(1, 1.4, t)); g2.material.opacity = (.5 + .5 * wake.value) * pulse;

    // the camera's height, distance and orbit
    let cy, rad;
    if (t < .55) { cy = BED + 1.5; rad = 5.6; }
    else if (t < 1) { const f = sm(.55, 1, t); cy = BED + 1.5 + f * 1.9; rad = 5.6 + f * 2.6; }
    else { cy = Math.min(-.8, growY.value - 1.1); rad = 8.2 - sm(1.6, 1.95, t) * 2; }
    if (t > 1.9) cy = -.8 + sm(1.9, 2, t) * .6;
    const ie = intro * intro * (3 - 2 * intro);
    cy += ie * 15; rad += ie * 3;
    const o = .55 + t * .9 - ie * .9 + (RM ? 0 : Math.sin(time.value * .07) * .12);
    camera.position.set(Math.sin(o) * rad + mouse.x * .8, cy - mouse.y * .3 + (RM ? 0 : Math.sin(time.value * .4) * .05), Math.cos(o) * rad);
    if (t < 1) { look.set(0, BED + .95 + (t > .55 ? sm(.55, 1, t) * .4 : 0), 0); subject.copy(seedPos); }
    else { look.set(tip.x * .6, growY.value - .35, tip.z * .6); subject.copy(tip); }
    if (t < 1.2 && t > .9) { const f = sm(.9, 1.2, t); look.lerp(new THREE.Vector3(tip.x * .6, growY.value - .35, tip.z * .6), f); }
    look.y += ie * 4;
    camera.lookAt(look);
    // the water brightens towards the surface
    const ns = sm(-16, -.5, cy);
    nearS.value = ns;
    fogC.value.copy(fogDeep).lerp(fogNear, ns);
    fogD.value = .052 - .018 * ns;
    scene.fog.color.copy(fogC.value); scene.fog.density = fogD.value;
    camU.value.copy(camera.position);
    back.position.copy(camera.position);
    surf.position.set(camera.position.x, 0, camera.position.z);
    for (const s of shafts) s.rotation.y = Math.atan2(camera.position.x - s.position.x, camera.position.z - s.position.z);
    return subject;
  }
  return { scene, pose };
}
