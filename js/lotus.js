/* The 3D lotus: "Lotus Flower Blooming Animation" by Alexander Ruletik (after "Lotus Flower" by Aamir Shah),
   CC BY 4.0, shown through the Sketchfab Viewer API. garden.js floats it on the river; this file loads it,
   blooms it (bud → open) on request, and reacts to a tap with a bounce, a burst of pollen and a new bloom.
   Exposes window.Flower3D.bloom(). */
(function () {
  const wrap = document.getElementById('lotus');
  if (!wrap || !window.Sketchfab) return;
  const UID = '771bfb8b865d47ba96b1ebb333029cfd';
  const frame = wrap.querySelector('iframe');
  let api = null, pending = false;

  // the bloom follows the story: scrub(f) holds the flower at f (0 bud → 1 open); a tap plays it through
  let DUR = 3.23, want = 0, shownF = -1, playingUntil = 0;
  function bloom() {
    if (!api) { pending = true; return; }
    api.seekTo(0); api.play(); playingUntil = performance.now() + DUR / .7 * 1000 + 600;
  }
  function scrub(f) { want = Math.min(1, Math.max(0, f)); }
  setInterval(() => {
    if (!api || performance.now() < playingUntil) return;
    if (playingUntil) { playingUntil = 0; api.pause(); shownF = -1; }
    if (Math.abs(want - shownF) < .006) return;
    shownF = want;
    api.seekTo(Math.min(DUR - .02, want * DUR));
  }, 90);
  window.Flower3D = { bloom, scrub };

  // a three-quarter view, a little closer than the model's own camera
  function angle() {
    api.getCameraLookAt((err, c) => {
      if (err || !c) return;
      const P = c.position, Tg = c.target;
      const d = [P[0] - Tg[0], P[1] - Tg[1], P[2] - Tg[2]];
      const len = Math.hypot(d[0], d[1], d[2]) || 1;
      const up = d.map(v => v / len);
      let h = Math.abs(up[0]) < .9 ? [0, up[2], -up[1]] : [-up[2], 0, up[0]];
      const hl = Math.hypot(h[0], h[1], h[2]) || 1; h = h.map(v => v / hl);
      const el = 34 * Math.PI / 180, r = len * .82;
      api.setCameraLookAt([0, 1, 2].map(i => Tg[i] + r * (Math.sin(el) * up[i] + Math.cos(el) * h[i])), Tg, 0);
    });
  }

  function burst() {
    wrap.classList.remove('tap'); void wrap.offsetWidth; wrap.classList.add('tap');
    for (let i = 0; i < 30; i++) {
      const p = document.createElement('i');
      p.className = 'pollen';
      const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 200;
      p.style.setProperty('--x', Math.cos(a) * r + 'px');
      p.style.setProperty('--y', (Math.sin(a) * r * .6 - 60 - Math.random() * 90) + 'px');
      p.style.setProperty('--s', (.6 + Math.random()).toFixed(2));
      p.style.animationDelay = (Math.random() * .12).toFixed(2) + 's';
      wrap.appendChild(p);
      setTimeout(() => p.remove(), 1800);
    }
  }

  new Sketchfab(frame).init(UID, {
    autostart: 1, preload: 1, transparent: 1, camera: 0, autospin: .12, scrollwheel: 0, dnt: 1,
    ui_hint: 0, ui_infos: 0, ui_controls: 0, ui_stop: 0, ui_watermark: 0, ui_watermark_link: 0,
    ui_annotations: 0, annotations_visible: 0, ui_loading: 0, ui_help: 0, ui_settings: 0,
    ui_vr: 0, ui_ar: 0, ui_fullscreen: 0, ui_inspector: 0, ui_animations: 0,
    success(a) {
      a.start();
      a.addEventListener('viewerready', () => {
        api = a;
        api.pause(); api.seekTo(0);
        api.setCycleMode('one'); api.setSpeed(.7);
        api.getAnimations((err, list) => { if (!err && list && list[0] && list[0][2] > 0) DUR = list[0][2]; });
        angle();
        api.addEventListener('click', info => { if (info && info.instanceID) { burst(); bloom(); } }, { pick: 'fast' });
        wrap.classList.add('ready');
        pending = false;
      });
    },
    error() { wrap.remove(); }
  });
})();
