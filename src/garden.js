/* The life of the lotus: the stage of the whole site. It starts under the water (underwater.js), then
   surfaces into this moonlit river garden, and ends with the seeds rising into a lotus of stars.
   A three.js scene the camera glides through as the page scrolls (window.STORY.p, 0 → 1). The real 3D
   lotus (Sketchfab viewer, js/lotus.js) is laid over the canvas every frame, floating on the water just
   ahead of the camera, on whichever side of the screen the text leaves free (window.STORY.want).
   Models (js/garden-models.js): Quaternius (CC0); konta johanna, Hugo Gibson, Poly by Google (CC BY 3.0). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeUnder } from './underwater.js';
import { makeFalls } from './falls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

(function () {
  const canvas = document.getElementById('scene');
  const wrap = document.getElementById('lotus');
  const root = document.documentElement;
  if (!canvas) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the lighter build: phones, tablets and anything with little memory or few cores
  const SMALL = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer: coarse)').matches ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  const STORY = window.STORY || (window.STORY = { p: 0, want: .5, close: 1 });

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { root.classList.add('no-webgl'); return; }
  root.classList.add('webgl');

  // graphics built into the processor: start a step lighter
  const LITE = (() => {
    try {
      const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
      return /intel|uhd|iris|radeon\(tm\) graphics|vega|swiftshader|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    } catch (e) { return false; }
  })();
  let PR = Math.min(devicePixelRatio || 1, SMALL ? 1.25 : LITE ? 1 : 1.75), quality = 0;   // quality: 0 full, 1 no glow, 2 also a coarser mirror
  renderer.setPixelRatio(PR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !SMALL;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  /* ---------- palette: night ---------- */
  const C = (h) => new THREE.Color(h);
  const PAL = {
    skyTop: C('#04050D'), skyMid: C('#0E1030'), horizon: C('#2E2450'), warm: C('#B4707A'), moon: C('#FFF6E4'),
    fog: C('#141331'),
    grassA: C('#123029'), grassB: C('#2A4A40'), grassC: C('#7C9E92'),
    bank: C('#3B3956'), mud: C('#0E1124'),
    deep: C('#070B1E'), shallow: C('#18224A'),
    petal: C('#F4D8E6'), lantern: C('#FFBE73'), gold: C('#F2CF8C')
  };
  const moonDir = new THREE.Vector3(-.38, .32, -.87).normalize();

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(PAL.fog, SMALL ? .02 : .019);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 105);
  camera.layers.enable(1);           // layer 1: drawn, but left out of the river's reflection

  /* ---------- the river ---------- */
  const rx = (z) => 7 * Math.sin(z * .03) + 2.6 * Math.sin(z * .083 + 1.1);
  const rw = (z) => 4.6 + .9 * Math.sin(z * .047 + .4);
  const RX_GLSL = `float rx(float z){ return 7.*sin(z*.03) + 2.6*sin(z*.083+1.1); }
    float rw(float z){ return 4.6 + .9*sin(z*.047+.4); }`;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const bankD = (x, z) => Math.abs(x - rx(z)) - rw(z);
  function hgt(x, z) {
    const d = bankD(x, z);
    if (d < 0) return .1 - 1.2 * sm(0, 2.4, -d);
    let h = .1 + .42 * sm(0, 2.6, d);
    h += .3 * Math.sin(x * .21 + z * .13) * Math.sin(z * .17 - x * .07) * sm(3, 10, d);
    h += Math.pow(sm(16, 75, d), 1.5) * 10 * (.75 + .25 * Math.sin(z * .045 + x * .03));
    return h;
  }
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const R = (a, b) => a + (b - a) * rnd();
  const Z0 = 24, Z1 = -330, ZC = (Z0 + Z1) / 2, DEPTH = Z0 - Z1, WIDTH = 300;
  const SMAX = 120;                  // how far down the river the whole page travels

  /* ---------- lights: moonlight ---------- */
  scene.add(new THREE.HemisphereLight(0x6B74B8, 0x161A2A, 1.35));
  const moonLight = new THREE.DirectionalLight(0xC9D2FF, 2.1);
  moonLight.castShadow = !SMALL;
  moonLight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonLight.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 160 });
  moonLight.shadow.camera.layers.enable(1);
  moonLight.shadow.bias = -.0006; moonLight.shadow.normalBias = .04;
  scene.add(moonLight, moonLight.target);

  const time = { value: 0 };
  const fogU = { fogColor: { value: PAL.fog }, fogDensity: { value: scene.fog.density } };
  const FOG_GLSL = `uniform vec3 fogColor; uniform float fogDensity;
    vec3 addFog(vec3 c, float d){ float f = 1. - exp(-fogDensity*fogDensity*d*d); return mix(c, fogColor, clamp(f,0.,1.)); }`;
  const pxU = { value: PR };

  /* ---------- sky: stars, moon, a warm band low on the horizon ---------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: PAL.skyTop }, mid: { value: PAL.skyMid }, hor: { value: PAL.horizon }, warm: { value: PAL.warm }, moon: { value: PAL.moon }, moonDir: { value: moonDir }, time },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 top, mid, hor, warm, moon, moonDir; uniform float time; varying vec3 vDir;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir); float y = d.y;
        vec3 c = mix(hor, mid, smoothstep(-.02,.2,y)); c = mix(c, top, smoothstep(.15,.7,y));
        c += warm * .38 * exp(-abs(y - .015) * 22.);
        // stars, two sizes, twinkling
        for (int k = 0; k < 2; k++) {
          float sc = k == 0 ? 260. : 120.;
          vec3 p = d * sc; vec3 id = floor(p); vec3 f = fract(p) - .5;
          float hh = h3(id + float(k) * 17.);
          float st = step(k == 0 ? .986 : .997, hh) * smoothstep(.22, .0, length(f));
          st *= .55 + .45 * sin(time * (1.5 + hh * 3.) + hh * 80.);
          c += vec3(.92,.95,1.) * st * smoothstep(.04, .3, y) * (k == 0 ? .9 : 1.6);
        }
        // the moon and its halo
        float m = dot(d, moonDir);
        float disc = smoothstep(.99955, .99975, m);
        if (disc > 0.) { float mare = n2((d.xy - moonDir.xy) * 900.) * .25 + n2((d.xy - moonDir.xy) * 2200.) * .12;
          c = mix(c, moon * (1. - mare), disc); }
        c += moon * (pow(max(m,0.), 900.) * .5 + pow(max(m,0.), 40.) * .16 + pow(max(m,0.), 6.) * .05);
        // thin clouds, lit from the moon side
        vec2 q = d.xz / max(y, .05) * .8 + vec2(time * .006, 0.);
        float cl = n2(q * 1.2) * .6 + n2(q * 2.7) * .3 + n2(q * 6.) * .1;
        float cm = smoothstep(.58, .9, cl) * smoothstep(.03, .2, y) * smoothstep(.6, .25, y);
        c = mix(c, mix(hor * 1.4, vec3(.75,.72,.9), pow(max(m,0.), 3.)), cm * .45);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = 999;   // drawn after the opaque scene: hidden sky pixels are skipped by the depth test
  scene.add(sky);

  /* ---------- ground ---------- */
  {
    const g = new THREE.PlaneGeometry(WIDTH, DEPTH, SMALL ? 120 : 170, SMALL ? 200 : 280);
    g.rotateX(-Math.PI / 2); g.translate(0, 0, ZC);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = hgt(x, z), d = bankD(x, z);
      pos.setY(i, y);
      const v = .5 + .5 * Math.sin(x * .37 + z * .21) * Math.sin(z * .29 - x * .11);
      if (d < -.2) c.copy(PAL.mud).lerp(PAL.bank, sm(-1.5, -.2, d) * .5);
      else if (d < .9) c.copy(PAL.bank).lerp(PAL.grassA, sm(.2, .9, d) * .7);
      else c.copy(PAL.grassA).lerp(PAL.grassB, v);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    ground.receiveShadow = true;
    scene.add(ground);
  }

  /* ---------- water: mirror + moon glitter ---------- */
  const mirrorRT = new THREE.WebGLRenderTarget(256, 256);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: mirrorRT.texture }, textureMatrix: { value: new THREE.Matrix4() }, time,
      deep: { value: PAL.deep }, shallow: { value: PAL.shallow }, moonDir: { value: moonDir }, moon: { value: PAL.moon }, ...fogU },
    vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vUv = textureMatrix * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec3 deep, shallow, moonDir, moon; ${FOG_GLSL}
      varying vec4 vUv; varying vec3 vW;
      void main(){
        vec2 p = vW.xz;
        float a = sin(p.x*1.1 + time*.9 + sin(p.y*.5)) * sin(p.y*.8 - time*.6);
        float b = sin(p.x*2.3 - p.y*1.6 + time*1.4) * .5 + sin(p.x*.7 + p.y*1.9 - time*1.1) * .5;
        float c3 = sin(p.x*6.1 + p.y*4.3 - time*2.3) * sin(p.y*5.7 - p.x*2.1 + time*1.7);
        vec4 uv = vUv; uv.xy += vec2(a, b) * .006 * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(vec3((a + c3*.6) * .09, 1., (b + c3*.5) * .09));
        float fres = .45 + .5 * pow(1. - max(dot(V, N), 0.), 3.);
        vec3 c = mix(mix(deep, shallow, .4 + .3*a), refl * 1.08, fres);
        vec3 Rf = reflect(-V, N);
        float gl = pow(max(dot(Rf, moonDir), 0.), 300.) * 1.6 + pow(max(dot(Rf, moonDir), 0.), 40.) * .06;
        c += moon * gl;
        c = addFog(c, length(vW - cameraPosition));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, DEPTH), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, ZC);
  scene.add(water);
  const mcam = new THREE.PerspectiveCamera();
  const clipUnder = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .03)];
  const rotM = new THREE.Matrix4(), mLook = new THREE.Vector3(), texM = waterMat.uniforms.textureMatrix.value;
  function renderMirror() {
    const cp = camera.position;
    rotM.extractRotation(camera.matrixWorld);
    mLook.set(0, 0, -1).applyMatrix4(rotM).add(cp);
    mcam.position.set(cp.x, -cp.y, cp.z);
    mcam.up.set(0, 1, 0).applyMatrix4(rotM); mcam.up.y = -mcam.up.y;
    mcam.lookAt(mLook.x, -mLook.y, mLook.z);
    mcam.near = camera.near; mcam.far = camera.far;
    mcam.updateMatrixWorld();
    mcam.projectionMatrix.copy(camera.projectionMatrix);
    mcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    water.visible = false;
    renderer.clippingPlanes = clipUnder;
    renderer.setRenderTarget(mirrorRT); renderer.clear(); renderer.render(scene, mcam);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = [];
    water.visible = true;
  }

  /* ---------- grass, with glowing tips here and there ---------- */
  {
    const N = SMALL ? 12000 : (navigator.hardwareConcurrency <= 4 ? 22000 : 34000);
    const blade = new THREE.BufferGeometry();
    const P = [], H = [], idx = [], seg = 4;
    for (let i = 0; i <= seg; i++) {
      const y = i / seg, w = .5 * (1 - y * .92);
      P.push(-w, y, 0, w, y, 0); H.push(y, y);
      if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    blade.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    blade.setAttribute('h', new THREE.Float32BufferAttribute(H, 1));
    blade.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { time, a: { value: PAL.grassA }, b: { value: PAL.grassC }, ...fogU },
      vertexShader: `attribute vec4 offset; attribute vec3 isc; attribute float h; uniform float time;
        varying float vH; varying float vF; varying float vD; varying float vT;
        void main(){
          vec3 p = position; p.x *= isc.x; p.y *= isc.y;
          float c = cos(offset.w), s = sin(offset.w);
          p = vec3(c*p.x, p.y, s*p.x);
          float w = sin(time*1.2 + offset.x*.31 + offset.z*.23) * .5 + .5;
          float bend = h*h*(.18 + .22*w) * isc.y;
          p.x += bend * .7; p.z -= bend * .35;
          vH = h; vF = isc.z; vT = time + offset.x * 3.1;
          vec4 mv = viewMatrix * vec4(p + offset.xyz, 1.);
          vD = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 a, b; ${FOG_GLSL} varying float vH; varying float vF; varying float vD; varying float vT;
        void main(){
          vec3 c = mix(a*.6, b, vH*vH);
          if (vF > .5 && vH > .8) {
            vec3 g = vF < 1.5 ? vec3(1.,.62,.82) : (vF < 2.5 ? vec3(1.,.84,.55) : vec3(.62,.78,1.));
            c = g * (1.1 + .5 * sin(vT * 1.7));
          }
          c = addFog(c, vD);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`
    });
    const CH = 16, zTop = Z0 - 4, zBot = -270, chunks = Math.ceil((zTop - zBot) / CH), per = Math.round(N / chunks);
    for (let c = 0; c < chunks; c++) {
      const za = zTop - c * CH, zb = za - CH;
      const geo = new THREE.InstancedBufferGeometry().copy(blade);
      geo.instanceCount = per;
      const off = new Float32Array(per * 4), sc = new Float32Array(per * 3);
      let minX = 1e9, maxX = -1e9;
      for (let n = 0; n < per; n++) {
        const z = R(zb, za), side = rnd() < .5 ? -1 : 1, d = Math.pow(rnd(), 1.7) * 22 + .25;
        const x = rx(z) + side * (rw(z) + d);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        off.set([x, hgt(x, z) - .03, z, R(0, Math.PI)], n * 4);
        const flower = rnd() < .05 ? 1 + Math.floor(rnd() * 3) : 0;
        sc.set([R(.06, .11), R(.35, .8) * (1.15 - sm(8, 22, d) * .35), flower], n * 3);
      }
      geo.setAttribute('offset', new THREE.InstancedBufferAttribute(off, 4));
      geo.setAttribute('isc', new THREE.InstancedBufferAttribute(sc, 3));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((minX + maxX) / 2, 1, (za + zb) / 2), Math.hypot((maxX - minX) / 2, CH / 2) + 2);
      const grass = new THREE.Mesh(geo, mat);
      grass.layers.set(1);
      scene.add(grass);
    }
  }

  /* ---------- soft glow sprites (lanterns, lamps, fireflies' bigger cousins) ---------- */
  const glowTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(255,255,255,.55)');
    gr.addColorStop(.45, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  // every glow is one point in a shared pool: one draw call per layer instead of one per glow
  const glowPools = [0, 1].map(layer => {
    const MAX = 256, g = new THREE.BufferGeometry();
    const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('gc', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    g.setDrawRange(0, 0);
    const uH = { value: 800 };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { map: { value: glowTex }, uH },
      vertexShader: `attribute vec4 gc; attribute float gs; uniform float uH; varying vec4 vC;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vC = gc;
          gl_PointSize = gs * projectionMatrix[1][1] * .5 * uH / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC;
        void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb * t.rgb, t.a * vC.a);
        #include <colorspace_fragment>
        }`
    }));
    g.setAttribute('gs', new THREE.BufferAttribute(new Float32Array(MAX), 1).setUsage(THREE.DynamicDrawUsage));
    pts.frustumCulled = false; pts.layers.set(layer);
    pts.onBeforeRender = (r) => { const rt = r.getRenderTarget(); uH.value = rt ? rt.height : r.domElement.height; };
    scene.add(pts);
    return { pts, list: [], MAX };
  });
  function glow(color, size, layer = 0) {
    const h = { position: new THREE.Vector3(), color, size, opacity: 1 };
    const P = glowPools[layer]; if (P.list.length < P.MAX) P.list.push(h);
    return h;
  }
  function flushGlows() {
    for (const P of glowPools) {
      const g = P.pts.geometry, a = g.attributes.position.array, c = g.attributes.gc.array, sz = g.attributes.gs.array;
      P.list.forEach((h, i) => {
        a[i * 3] = h.position.x; a[i * 3 + 1] = h.position.y; a[i * 3 + 2] = h.position.z;
        c[i * 4] = h.color.r; c[i * 4 + 1] = h.color.g; c[i * 4 + 2] = h.color.b; c[i * 4 + 3] = h.opacity;
        sz[i] = h.size;
      });
      g.setDrawRange(0, P.list.length);
      g.attributes.position.needsUpdate = g.attributes.gc.needsUpdate = g.attributes.gs.needsUpdate = true;
    }
  }

  /* ---------- paper lanterns drifting down the river ---------- */
  const lanterns = [];
  {
    const body = new THREE.CylinderGeometry(.15, .12, .26, 12, 1, true);
    const cap = new THREE.CylinderGeometry(.155, .155, .025, 12);
    const bodyM = new THREE.MeshBasicMaterial({ color: C('#FFC98A'), side: THREE.DoubleSide });
    const capM = new THREE.MeshLambertMaterial({ color: C('#3A2A2A') });
    const n = SMALL ? 9 : 14;
    var lanternBody = new THREE.InstancedMesh(body, bodyM, n), lanternCap = new THREE.InstancedMesh(cap, capM, n * 2);
    for (const m of [lanternBody, lanternCap]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); }
    for (let i = 0; i < n; i++) {
      const s = R(.85, 1.2);
      lanterns.push({ u: R(-.75, .75), z: R(-125, 15), v: R(.25, .5), ph: R(0, 6.3), s,
        a: glow(C('#FFB466'), 1.5 * s), b: glow(C('#FF9A4D'), .5 * s) });
    }
  }
  // sky lanterns rising far off
  const skyLanterns = [];
  for (let i = 0; i < (SMALL ? 9 : 16); i++) {
    const s = glow(C('#FFB061'), R(.9, 1.6), 1);
    skyLanterns.push({ s, side: rnd() < .5 ? -1 : 1, d: R(22, 60), dz: R(-30, -100), y: R(0, 30), v: R(.35, .8), ph: R(0, 6.3) });
  }

  /* ---------- fireflies ---------- */
  const center = { value: new THREE.Vector3() };
  {
    const N = SMALL ? 120 : 240;
    const g = new THREE.BufferGeometry();
    const sd = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) sd.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time, center, px: pxU },
      vertexShader: `attribute vec4 sd; uniform float time; uniform vec3 center; uniform float px; varying float vA; varying float vK;
        ${RX_GLSL}
        void main(){
          float t = time * (.15 + sd.w * .2);
          float z = center.z + mod(sd.y * 90. - center.z + 45., 90.) - 45. + sin(t * 2. + sd.x * 30.) * 1.5;
          float side = sd.x < .5 ? -1. : 1.;
          float d = sd.z * 9. - 1.5;
          vec3 p = vec3(rx(z) + side * (rw(z) + d) + sin(t * 3.1 + sd.y * 40.) * .8, .35 + fract(sd.w * 7.) * 2.2 + sin(t * 2.3 + sd.z * 20.) * .4, z);
          vA = pow(.5 + .5 * sin(time * (1.3 + sd.w * 2.) + sd.x * 60.), 3.);
          vK = sd.z;
          vec4 mv = viewMatrix * vec4(p, 1.);
          gl_PointSize = px * 34. / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; varying float vK; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        vec3 c = mix(vec3(1.,.86,.48), vec3(.78,1.,.62), vK);
        gl_FragColor = vec4(c, vA * (smoothstep(.5, .0, d) * .55 + smoothstep(.12, .0, d)));
        #include <colorspace_fragment>
      }`
    }));
    pts.frustumCulled = false;
    scene.add(pts);
  }

  /* ---------- petals: falling, and floating ---------- */
  function petals(count, floating) {
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(.12, .085));
    geo.instanceCount = count;
    const sd = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) sd.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    geo.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 4));
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      uniforms: { time, center, col: { value: PAL.petal }, ...fogU },
      vertexShader: `attribute vec4 sd; uniform float time; uniform vec3 center; varying vec2 vUv; varying float vD; varying float vS;
        ${RX_GLSL}
        mat3 rot(vec3 a){ vec3 s=sin(a), c=cos(a);
          return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z-c.x*s.z, s.x*s.y*s.z+c.x*c.z, s.x*c.y, c.x*s.y*c.z+s.x*s.z, c.x*s.y*s.z-s.x*c.z, c.x*c.y); }
        void main(){
          vUv = uv; vS = sd.w;
          float t = time * (.6 + sd.w*.5);
          vec3 w, p;
          ${floating ? `
          float z = center.z + mod(sd.y*80. - t*.35 + 40. - center.z, 80.) - 40.;
          w = vec3(rx(z) + (sd.x - .5) * 1.7 * rw(z), .025, z);
          p = rot(vec3(1.5708, sd.x*6.28 + t*.15, 0.)) * position * (.8 + sd.z * .6);` : `
          vec3 box = vec3(36., 14., 46.);
          vec3 raw = sd.xyz * box + vec3(t*.9 + sin(t*.8 + sd.x*20.)*.8, -t*.75, sin(t*.6 + sd.y*30.)*.6);
          w = center + mod(raw - center + box*.5, box) - box*.5; w.y += 3.;
          p = rot(vec3(t*1.7 + sd.x*9., t*1.3 + sd.y*7., t*.9)) * position * (1. + sd.z*.6);`}
          vec4 mv = viewMatrix * vec4(w + p, 1.);
          vD = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `uniform vec3 col; ${FOG_GLSL} varying vec2 vUv; varying float vD; varying float vS;
        void main(){
          vec2 d = vUv*2.-1.;
          float e = d.x*d.x + d.y*d.y*1.4 + max(0., d.x)*.35;
          if (e > 1.) discard;
          vec3 c = mix(col, vec3(1.,.95,.97), vS*.5) * (${floating ? '.28 + .12 * vS' : '.55 + .25 * vS'}) * (1. - e*.12);
          c = addFog(c, vD);
          gl_FragColor = vec4(c, .9);
          #include <colorspace_fragment>
        }`
    }));
    m.frustumCulled = false; m.layers.set(1);
    scene.add(m);
  }
  if (!RM) petals(SMALL ? 80 : 170, false);
  petals(SMALL ? 70 : 140, true);

  /* ---------- the lotus's light on the water ---------- */
  const lotusPos = new THREE.Vector3();
  const ripple = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time, tint: { value: PAL.gold }, rose: { value: C('#F2A9C8') } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float time; uniform vec3 tint, rose; varying vec2 vUv;
      void main(){
        float r = length(vUv - .5) * 2.;
        float a = 0.;
        for (int i = 0; i < 3; i++) { float k = fract(time*.18 + float(i)/3.); float rr = .2 + k*.8; a += smoothstep(.02, 0., abs(r - rr)) * (1. - k) * .3; }
        float pool = smoothstep(.55, 0., r) * .16;
        vec3 c = tint * a + rose * pool;
        gl_FragColor = vec4(c, 1.) * smoothstep(1., .75, r);
        #include <colorspace_fragment>
      }`
  }));
  ripple.rotation.x = -Math.PI / 2; ripple.renderOrder = 2; ripple.layers.set(1);
  scene.add(ripple);

  /* ---------- fountain jets ---------- */
  function jets(at, top, scale) {
    const N = SMALL ? 260 : 620;
    const g = new THREE.BufferGeometry(), sd = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) sd.set([rnd() * 6.283, rnd(), rnd(), rnd() < .3 ? 1 : 0], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('sd', new THREE.BufferAttribute(sd, 4));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time, origin: { value: new THREE.Vector3(at.x, top, at.z) }, sc: { value: scale }, px: pxU },
      vertexShader: `attribute vec4 sd; uniform float time; uniform vec3 origin; uniform float sc; uniform float px; varying float vA;
        void main(){
          float T = 1.25, t = fract(time/T + sd.z) * T;
          vec3 v = sd.w > .5 ? vec3(cos(sd.x)*.08, 3.1 + sd.y*.6, sin(sd.x)*.08) : vec3(cos(sd.x)*(.55+sd.y*.35), 1.9 + sd.y*.5, sin(sd.x)*(.55+sd.y*.35));
          vec3 p = origin + (v*t + vec3(0., -4.4*t*t, 0.)) * sc;
          vA = smoothstep(0., .08, t) * (1. - smoothstep(T*.7, T, t));
          vec4 mv = viewMatrix * vec4(p, 1.);
          gl_PointSize = px * sc * 24. / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(vec3(1.,.9,.7), vA * smoothstep(.5, .05, d) * .6);
        #include <colorspace_fragment>
      }`
    }));
    pts.frustumCulled = false;
    scene.add(pts);
  }

  /* ---------- models ---------- */
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
  function floatify(g) {
    g = g.clone();
    for (const k of Object.keys(g.attributes)) {
      const a = g.attributes[k];
      if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.normalized) continue;
      const is = a.itemSize, arr = new Float32Array(a.count * is), get = ['getX', 'getY', 'getZ', 'getW'];
      for (let i = 0; i < a.count; i++) for (let j = 0; j < is; j++) arr[i * is + j] = a[get[j]](i);
      g.setAttribute(k, new THREE.BufferAttribute(arr, is));
    }
    return g;
  }
  function prep(root, height, tune) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const s = height > 0 ? height / size.y : -height / Math.max(size.x, size.z);
    const norm = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
    const parts = [];
    root.traverse(o => {
      if (!o.isMesh) return;
      const g = floatify(o.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(norm, o.matrixWorld));
      const o0 = o.material;
      const m = new THREE.MeshLambertMaterial({ color: o0.color ? o0.color.clone() : 0xffffff, map: o0.map || null,
        vertexColors: !!o0.vertexColors, transparent: o0.transparent, opacity: o0.opacity, alphaTest: o0.alphaTest, side: o0.side });
      if (tune) tune(m);
      parts.push({ g, m });
    });
    return { parts, size: size.multiplyScalar(s) };
  }
  function place(model, list, shadow = true, layer = 0, target = scene) {
    const groups = new Map();
    for (const t of list) { const k = Math.floor(t.z / 20); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
    for (const g of groups.values()) for (const p of model.parts) {
      const im = new THREE.InstancedMesh(p.g, p.m, g.length);
      g.forEach((t, i) => {
        tmpQ.setFromEuler(tmpE.set(t.tx || 0, t.ry || 0, t.tz || 0));
        im.setMatrixAt(i, tmpM.compose(tmpP.set(t.x, t.y, t.z), tmpQ, tmpS.setScalar(t.s || 1)));
      });
      im.castShadow = shadow && !SMALL; im.receiveShadow = true;
      im.computeBoundingSphere();
      im.layers.set(layer);
      target.add(im);
    }
  }
  const tint = (col, amt, glowAmt) => (m) => { if (m.color) m.color.lerp(C(col), amt); if (glowAmt) m.emissive = C(col).multiplyScalar(glowAmt); };

  const FOUNTAINS = [{ z: -21, side: 1 }, { z: -112, side: -1 }, { z: -196, side: 1 }];
  const BRIDGE_Z = -150;
  const clear = [];
  const onBank = (z, side, d) => { const x = rx(z) + side * (rw(z) + d); return { x, y: hgt(x, z), z }; };
  FOUNTAINS.forEach(f => { const p = onBank(f.z, f.side, 3.6); f.p = p; clear.push({ x: p.x, z: p.z, r: 5 }); });
  const free = (x, z) => clear.every(c => (x - c.x) ** 2 + (z - c.z) ** 2 > c.r * c.r) && Math.abs(z - BRIDGE_Z) > 4.5;
  function scatter(n, zA, zB, dA, dB, fn) {
    const out = []; let guard = 0;
    while (out.length < n && guard++ < n * 20) {
      const z = R(zB, zA), side = rnd() < .5 ? -1 : 1, d = R(dA, dB);
      const p = onBank(z, side, d);
      if (!free(p.x, p.z)) continue;
      out.push(Object.assign(p, { ry: R(0, 6.283), side, d }, fn ? fn(p) : {}));
    }
    return out;
  }
  const lampPost = new THREE.CylinderGeometry(.04, .05, 1, 8);
  const lampM = new THREE.MeshLambertMaterial({ color: C('#2B2838') });
  const bulb = new THREE.SphereGeometry(.07, 12, 8);
  const bulbM = new THREE.MeshBasicMaterial({ color: C('#FFE2B0') });
  const lamps = [];
  function lamp(x, y, z, h = 1) {
    lamps.push({ x, y, z, h });
    glow(C('#FFC27A'), 1.6).position.set(x, y + h + .05, z);
  }
  function flushLamps() {
    const post = new THREE.InstancedMesh(lampPost, lampM, lamps.length), b = new THREE.InstancedMesh(bulb, bulbM, lamps.length);
    const m = new THREE.Matrix4();
    lamps.forEach((L, i) => {
      post.setMatrixAt(i, m.makeScale(1, L.h, 1).setPosition(L.x, L.y + L.h / 2, L.z));
      b.setMatrixAt(i, m.makeTranslation(L.x, L.y + L.h + .05, L.z));
    });
    scene.add(post, b);
  }

  function build(G) {
    seed = 99;
    const M = {};
    const get = (k, h, tune) => G[k] && (M[k] = prep(G[k].scene, h, tune));
    get('cherry', 6.4, tint('#F6DCEA', .6, .06));
    get('willow', 5.6, tint('#5D7C6C', .45));
    get('bushflower', 1.3);
    get('bush', 1.1, tint('#3F5E50', .4));
    get('flowers', .5);
    get('tulips', .7, tint('#F0B6CF', .2));
    get('lilylotus', -1.1, tint('#F6E3EC', .15));
    get('rock', .9, tint('#7F7B98', .45));
    get('rocks', .5, tint('#7F7B98', .45));
    get('fountain', 3.4, tint('#EDE8F4', .75));
    get('bridge', 3, tint('#EDE8F4', .8));

    if (M.cherry) {
      const t = [];
      for (const side of [-1, 1]) for (let z = Z0; z > -290; z -= R(7, 11)) {
        const p = onBank(z, side, R(3.2, 6));
        if (free(p.x, p.z)) t.push(Object.assign(p, { ry: R(0, 6.28), s: R(.85, 1.2) }));
      }
      place(M.cherry, t);
      place(M.cherry, scatter(SMALL ? 40 : 70, Z0, -300, 9, 26, () => ({ s: R(.8, 1.3) })), true, 1);
      place(M.cherry, scatter(SMALL ? 20 : 34, Z0, -310, 28, 60, () => ({ s: R(1.1, 1.6) })), false, 1);
    }
    if (M.willow) place(M.willow, scatter(18, -30, -290, 1.2, 2.4, (p) => ({ s: R(.9, 1.2), tz: -p.side * .08 })));
    if (M.bushflower) place(M.bushflower, scatter(SMALL ? 40 : 70, Z0, -280, .7, 3.4, () => ({ s: R(.7, 1.3) })));
    if (M.bush) place(M.bush, scatter(SMALL ? 50 : 100, Z0, -280, 1, 8, () => ({ s: R(.7, 1.4) })), true, 1);
    if (M.flowers) place(M.flowers, scatter(SMALL ? 50 : 90, Z0, -270, .5, 7, () => ({ s: R(.8, 1.5) })), false, 1);
    if (M.tulips) place(M.tulips, scatter(SMALL ? 40 : 70, Z0, -270, .5, 5, () => ({ s: R(.8, 1.3) })), false, 1);
    if (M.rock) place(M.rock, scatter(40, Z0, -280, -.5, .3, (p) => ({ y: p.y - .45, s: R(.5, 1.1), tx: R(-.2, .2) })));
    if (M.rocks) place(M.rocks, scatter(50, Z0, -280, -.3, .5, (p) => ({ y: p.y - .2, s: R(.7, 1.3) })));
    // lily pads hug the edges, a few carrying small lotuses
    const pads = [], lotuses = [];
    for (let k = 0; k < (SMALL ? 26 : 46); k++) {
      const z = R(Z0, -280), side = rnd() < .5 ? -1 : 1, d = R(-2.3, -.6);
      for (let j = 0; j < 7; j++) {
        const zz = z + R(-1.4, 1.4), x = rx(zz) + side * (rw(zz) + d + R(-.6, .6));
        if (Math.abs(x - rx(zz)) > rw(zz) - .3) continue;
        (rnd() < .14 ? lotuses : pads).push({ x, y: .02, z: zz, ry: R(0, 6.28), s: R(.7, 1.3) });
      }
    }
    const pg = new THREE.CircleGeometry(.5, 28, .25, Math.PI * 2 - .5); pg.rotateX(-Math.PI / 2);
    place({ parts: [{ g: pg, m: new THREE.MeshLambertMaterial({ color: C('#3F6450'), side: THREE.DoubleSide }) }] }, pads.map(p => Object.assign({}, p, { y: .015, s: p.s * 1.1 })), false);
    if (M.lilylotus) place(M.lilylotus, lotuses, false);
    // fountains on stone terraces, ringed by little lamps
    if (M.fountain) {
      const terr = new THREE.MeshLambertMaterial({ color: C('#6D6888') });
      FOUNTAINS.forEach(f => {
        const p = f.p, y = p.y;
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.5, .5, 48), terr);
        disc.position.set(p.x, y - .1, p.z); disc.receiveShadow = true; scene.add(disc);
        place(M.fountain, [{ x: p.x, y: y + .15, z: p.z, ry: 0, s: 1 }]);
        jets({ x: p.x, z: p.z }, y + .15 + M.fountain.size.y * .97, .75);
        glow(C('#9FC4FF'), 3.2).position.set(p.x, y + 1.2, p.z);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .3; lamp(p.x + Math.cos(a) * 3.1, y + .15, p.z + Math.sin(a) * 3.1, .9); }
      });
    }
    // the arched bridge, with a lamp at each end
    if (M.bridge) {
      const b = M.bridge, z = BRIDGE_Z, x = rx(z), span = (rw(z) + 3) * 2;
      const longX = b.size.x >= b.size.z, len = longX ? b.size.x : b.size.z, s = span / len;
      const slope = Math.atan2(rx(z - 1) - rx(z + 1), 2);
      place(b, [{ x, y: -.05, z, ry: (longX ? 0 : Math.PI / 2) - slope, s }]);
      for (const side of [-1, 1]) for (const dz of [-1.4, 1.4]) { const p = onBank(z + dz, side, 2.6); lamp(p.x, p.y, p.z, 1.4); }
    }
    // lamps along the banks
    for (let z = Z0 - 8; z > -280; z -= R(14, 22)) {
      const side = rnd() < .5 ? -1 : 1, p = onBank(z, side, .9);
      if (free(p.x, p.z)) lamp(p.x, p.y, p.z, R(.8, 1.2));
    }
    flushLamps();
    falls.addModels(M, place);
    renderer.shadowMap.needsUpdate = true;
    loadTemple(warmUp);
  }

  // draw every scene once, very small, while the loading screen is up: otherwise each one would freeze the
  // page for a moment the first time it is scrolled to
  async function warmUp() {
    const pause = () => new Promise(r => setTimeout(r, 0));
    const rt = new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType });
    try {
      for (const v of [2.1, 2.35, 2.6, 2.85, 3.1, 3.35, 3.6, 3.9, 4.15, 4.4, 4.7, 5]) {
        if (tS > .4) break;                      // already on the move: do not get in the way
        resize();
        const was = tS; tS = v; frame(0, v); camera.updateMatrixWorld();
        const sc = isFalls ? falls.scene : scene;
        if (isFalls) falls.renderMirror(renderer, camera); else renderMirror();
        renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, camera); renderer.setRenderTarget(null);
        tS = was; frame(0, was);
        await pause();
      }
    } catch (e) { console.warn('warm-up skipped', e); renderer.setRenderTarget(null); }
    rt.dispose();
    window.Flower3D && window.Flower3D.scrub && window.Flower3D.scrub(0);
    acc = frames = 0;
    root.classList.add('garden-ready');
    window.dispatchEvent(new Event('gardenready'));
  }

  function loadTemple(ready) {
    const go = () => {
      const src = window.TEMPLE_MODELS; if (!src) { falls.addTemple({}, place); return ready(); }
      const loader = new GLTFLoader(), G = {}, keys = Object.keys(src); let left = keys.length;
      const done = () => {
        const T = {};
        if (G.torii) T.torii = prep(G.torii.scene, 10.5);
        if (G.pagoda) T.pagoda = prep(G.pagoda.scene, 17, (m) => { m.emissive = C('#2A1410'); });
        if (G.toro) T.toro = prep(G.toro.scene, 2.7, tint('#8A8698', .55));
        if (G.bamboo) T.bamboo = prep(G.bamboo.scene, 8, tint('#4F7A52', .3));
        falls.addTemple(T, place);
        ready();
      };
      keys.forEach(k => {
        const s = atob(src[k]), u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        loader.parse(u.buffer, '', (g) => { G[k] = g; if (!--left) done(); }, () => { if (!--left) done(); });
      });
    };
    const sc = document.createElement('script');
    sc.src = 'js/temple-models.js'; sc.async = true; sc.onload = go; sc.onerror = () => { falls.addTemple({}, place); ready(); };
    document.head.appendChild(sc);
  }
  function loadModels() {
    const go = () => {
      const src = window.GARDEN_MODELS; if (!src) return build({});
      const loader = new GLTFLoader(), G = {};
      const keys = Object.keys(src); let left = keys.length;
      keys.forEach(k => {
        const s = atob(src[k]), u = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
        loader.parse(u.buffer, '', (g) => { G[k] = g; if (!--left) build(G); }, () => { if (!--left) build(G); });
      });
    };
    if (window.GARDEN_MODELS) return go();
    const sc = document.createElement('script');
    sc.src = 'js/garden-models.js'; sc.async = true; sc.onload = go; sc.onerror = () => build({});
    document.head.appendChild(sc);
  }

  /* ---------- the world under the river ---------- */
  const under = makeUnder({ time, SMALL, RM, pxU, glowTex });
  /* ---------- the waterfall and the temple ---------- */
  const falls = makeFalls({ time, SMALL, RM, pxU, glowTex });

  /* ---------- a soft cinematic glow on everything bright ---------- */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: SMALL ? 0 : LITE ? 2 : 4 }));
  const renderPass = new RenderPass(under.scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .5, .5, .74);
  // a stray NaN pixel would be smeared into a black block by the blur: clear them first
  const clean = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        if (any(isnan(c)) || any(isinf(c))) c = vec4(0., 0., 0., 1.);
        gl_FragColor = vec4(clamp(c.rgb, 0., 8.), 1.); }`
  });
  composer.addPass(renderPass); composer.addPass(clean); composer.addPass(bloom); composer.addPass(new OutputPass());

  /* ---------- the camera follows the story ---------- */
  const st = { s: 0, a: 4.3, h: 1.05 };
  let kc = 0, moonZ = NaN, moonX = NaN, W = 0, Hh = 0, tS = 0, isUnder = true, isFalls = false;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });
  const flashEl = document.getElementById('flash');
  let introAt = 0;
  addEventListener('storystart', () => { introAt = performance.now(); });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === W && h === Hh)) return;
    W = w; Hh = h;
    // big screens: never draw more than about 1.8 million pixels a frame
    const pr = Math.min(PR, Math.sqrt((LITE ? 1.2e6 : 1.8e6) / (w * h)));
    renderer.setPixelRatio(pr); pxU.value = pr;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    const mk = quality > 1 ? .55 : 1;
    mirrorRT.setSize(Math.round(w * pr * .42 * mk), Math.round(h * pr * .42 * mk));
    falls.setSize(w * pr * mk, h * pr * mk);
  }

  const look = new THREE.Vector3(), v3 = new THREE.Vector3();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _sc = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  let lastTr = '', lastVis = '';
  // slide the frame sideways (view offset) so the subject sits where the text leaves room
  function offset() {
    kc = Math.min(.45, Math.max(-.45, kc));
    // a wider frustum of which we draw one side: the aspect is the full one, so nothing is stretched
    let full = W;
    if (kc > .002) { full = W * (1 + 2 * kc); camera.setViewOffset(full, Hh, 0, 0, W, Hh); }
    else if (kc < -.002) { full = W * (1 - 2 * kc); camera.setViewOffset(full, Hh, full - W, 0, W, Hh); }
    else camera.clearViewOffset();
    camera.far = isFalls ? 260 : 105;
    camera.aspect = full / Hh; camera.updateProjectionMatrix();
  }
  function steer(p, dt, hold) {
    v3.copy(p).project(camera);
    const err = (STORY.want ?? .5) - (v3.x * .5 + .5);
    const r = RM ? 1 : Math.min(1, dt * 2.4);
    kc += (err * (1 - hold) - kc * hold * .5) * r;
  }
  let parked = false;
  function park(on) {
    if (!wrap || parked === on || (on && !wrap.classList.contains('ready'))) return;
    parked = on; wrap.style.translate = on ? '-300vw 0' : '';
  }
  function setVis(v) { park(v < .01); const s = v.toFixed(2); if (s !== lastVis && wrap) { wrap.style.setProperty('--vis', s); wrap.style.visibility = v < .01 ? 'hidden' : ''; lastVis = s; } }

  function frame(dt, at) {
    const T = at ?? STORY.t ?? STORY.p * 5;
    const k = RM ? 1 : 1 - Math.exp(-dt * 2.2);
    tS += (T - tS) * k;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 3);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 3);
    const t = time.value;
    // a wash of light where the stem breaks the surface
    const fl = tS < 2.5 ? (tS < 2 ? sm(1.86, 2, tS) : 1 - sm(2, 2.2, tS)) : (tS < 3 ? sm(2.9, 3, tS) : 1 - sm(3, 3.07, tS)) * .6;
    if (flashEl) { flashEl.style.opacity = (fl * .88).toFixed(3); flashEl.classList.toggle('mist', tS > 2.5); }
    isUnder = tS < 2; isFalls = tS >= 3;
    if (isUnder) {
      const intro = RM ? 0 : introAt ? 1 - sm(0, 1, (performance.now() - introAt) / 5200) : 1;
      const subj = under.pose(tS, camera, mouse, intro);
      offset(); steer(subj, dt, 0);
      setVis(0);
      return;
    }
    if (isFalls) {
      const L = falls.pose(tS, camera, mouse);
      offset(); steer(v3.copy(L).setY(L.y + .42), dt, 0);
      placeLotus(L.x, L.y + .42, L.z, t, 1 + .45 * sm(4.4, 5, tS));
      return;
    }

    // above the water: the surface close-up, then the drift down the river
    const close = 1 - sm(2.02, 2.5, tS);
    scene.fog.density = fogU.fogDensity.value = (SMALL ? .02 : .019) + .055 * sm(2.82, 3, tS);
    const asp = Hh / (W || 1), aCover = asp > 1 ? 4.3 * asp : Math.max(4.3, 2.5 * asp);
    st.s = Math.min(1, Math.max(0, (tS - 2.02) / (3 - 2.02))) * SMAX;
    st.a = aCover + (9.5 - aCover) * (1 - close);
    st.h = 1.05 + (2.3 - 1.05) * (1 - close);
    const z = -st.s;
    camera.position.set(rx(z) + mouse.x * 1.1 + (RM ? 0 : Math.sin(t * .35) * .12), st.h + (RM ? 0 : Math.sin(t * .5) * .04) - mouse.y * .4, z);
    const lz = z - st.a, lx = rx(lz) + (RM ? 0 : Math.sin(t * .3) * .3);
    lotusPos.set(lx, 0, lz);
    const az = lz - 5;
    look.set(rx(az) * .35 + lx * .65, .55 + st.h * .12 + close * .75, az);
    camera.lookAt(look);
    const dbg = window.__gardenCam; if (dbg) { camera.position.fromArray(dbg.p); camera.lookAt(v3.fromArray(dbg.t)); }
    offset();
    ripple.position.set(lx, .03, lz);
    center.value.set(camera.position.x, 0, z - 14);
    sky.position.copy(camera.position);
    // moonlight follows in steps; shadows are redrawn only after a step
    const mz = Math.round((z - 20) / 3) * 3, mx = Math.round(rx(mz) / 3) * 3;
    if (mz !== moonZ || mx !== moonX) {
      moonZ = mz; moonX = mx;
      moonLight.target.position.set(mx, 0, mz);
      moonLight.position.set(mx, 0, mz).addScaledVector(moonDir, 70);
      moonLight.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true;
    }
    // lanterns drift down the river with the current
    for (const L of lanterns) {
      if (!RM) L.z -= L.v * dt;
      if (L.z < z - 110) L.z += 125; else if (L.z > z + 15) L.z -= 125;
      const lx = rx(L.z) + L.u * rw(L.z), ly = .02 + Math.sin(t * 1.3 + L.ph) * .025, i = lanterns.indexOf(L);
      _q.setFromAxisAngle(_up, t * .2 + L.ph); _sc.setScalar(L.s);
      _p.set(lx, ly + .16 * L.s, L.z); lanternBody.setMatrixAt(i, _m.compose(_p, _q, _sc));
      _p.y = ly + .3 * L.s; lanternCap.setMatrixAt(i * 2, _m.compose(_p, _q, _sc));
      _p.y = ly + .03 * L.s; lanternCap.setMatrixAt(i * 2 + 1, _m.compose(_p, _q, _sc));
      L.a.position.set(lx, ly + .18 * L.s, L.z); L.b.position.set(lx, ly + .16 * L.s, L.z);
    }
    lanternBody.instanceMatrix.needsUpdate = lanternCap.instanceMatrix.needsUpdate = true;
    for (const S of skyLanterns) {
      if (!RM) S.y += S.v * dt;
      if (S.y > 34) S.y = 0;
      const sz = z + S.dz;
      S.s.position.set(rx(sz) + S.side * S.d + Math.sin(t * .4 + S.ph) * .6, 1 + S.y, sz);
      S.s.opacity = Math.min(1, S.y / 3) * (1 - Math.max(0, S.y - 26) / 8);
    }
    flushGlows();
    // the 3D lotus, laid on the water; it opens as the story goes on
    steer(v3.set(lx, .42, lz), dt, 0);
    placeLotus(lx, .42, lz, t);
  }
  function placeLotus(lx, ly, lz, t, big = 1) {
    if (wrap) {
      v3.set(lx, ly, lz).project(camera);
      const front = v3.z < 1 ? 1 : 0;
      const x = (v3.x * .5 + .5) * W, y = (-v3.y * .5 + .5) * Hh;
      const dist = camera.position.distanceTo(v3.set(lx, ly, lz));
      const pxPerUnit = Hh / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const s = 1.9 * big * pxPerUnit / 448;   // the lotus box is 560px; it renders fewer pixels and is scaled up
      const bob = RM ? 0 : Math.sin(t * 1.3) * 2.5;
      const tr = `translate3d(${(x - 280).toFixed(1)}px,${(y - 280 + bob).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
      if (tr !== lastTr) { wrap.style.transform = tr; lastTr = tr; }
      setVis(sm(2, 2.16, tS) * front);
      window.Flower3D && window.Flower3D.scrub && window.Flower3D.scrub(sm(2.12, 4.6, tS));
    }
  }

  // keep it smooth: if frames run slow, lower the resolution a step
  let last = performance.now(), acc = 0, frames = 0, lastDraw = 0, rested = false, odd = false, mirrored = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (document.hidden || window.__gardenPause) return;
    // while the lotus viewer loads, draw the garden less often (under the water it is cheap)
    if (wrap && !wrap.classList.contains('ready') && now < 40000 && now - lastDraw < 30) return;
    // a page of text covers the scene: let it come to rest, then stop drawing until it shows again
    if ((STORY.dim || 0) > .97) {
      rested = true;
      if (Math.abs((STORY.t ?? 0) - tS) < .004 || now - lastDraw < 90) return;
    }
    // measure the frames drawn at full rate; step quality down while it stays slow
    const gap = now - lastDraw;
    lastDraw = now;
    if (rested || gap > 700 || !root.classList.contains('garden-ready')) { acc = 0; frames = 0; rested = false; }
    else { acc += gap / 1000; frames++; }
    if (acc > 1.5) {
      const fps = frames / acc; acc = 0; frames = 0;
      const floor = fps < 30 ? .75 : 1;
      if (fps < 42 && PR > floor) { PR = Math.max(floor, PR - .25); renderer.setPixelRatio(PR); pxU.value = PR; W = 0; }
      else if (fps < 22 && quality < 2) { quality++; W = 0; if (quality === 2 && PR > .7) { PR = .7; renderer.setPixelRatio(PR); pxU.value = PR; } }
    }
    resize();
    if (!RM) time.value += dt;
    frame(dt);
    // the glow is costly on the busy river: it fades out there and back in for the sky
    const riverK = sm(2.15, 2.45, tS) * (1 - sm(2.9, 3, tS));
    bloom.strength = .5 * (1 - riverK) * (1 - .55 * sm(4.1, 4.8, tS)); bloom.enabled = bloom.strength > .01 && quality < 1 && !window.__noBloom;
    renderPass.scene = isUnder ? under.scene : isFalls ? falls.scene : scene;
    // the reflection costs as much as the scene itself: on lighter graphics it is redrawn every other frame
    const kind = isUnder ? 0 : isFalls ? 2 : 1;
    if (!(LITE || SMALL || quality) || kind !== mirrored || (odd = !odd)) {
      if (isFalls) falls.renderMirror(renderer, camera);
      else if (!isUnder) renderMirror();
    }
    mirrored = kind;
    composer.render(dt);
  }
  window.__garden = { scene, camera, renderer, st, STORY, under, falls, composer, bloom, get quality() { return quality; }, SMALL };
  resize();
  requestAnimationFrame(loop);
  loadModels();
})();
