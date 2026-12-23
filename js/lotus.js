/* 3D lotus on the cover: "Lotus Flower Blooming Animation" by Alexander Ruletik (after "Lotus Flower"
   by Aamir Shah), CC BY 4.0, shown through the Sketchfab Viewer API.
   It blooms once from a bud each time the cover is shown, then turns slowly. Drag to spin it,
   hover to lift it, tap it to make it bounce, release pollen and bloom again.
   Exposes window.Flower3D.bloom() for main.js. */
(function () {
  const wrap = document.getElementById('lotus');
  if (!wrap || !window.Sketchfab) return;
  const UID = '771bfb8b865d47ba96b1ebb333029cfd';
  const SPEED = .7;              // 3.2 s clip → about 4.6 s on screen
  const frame = wrap.querySelector('iframe');
  let api = null, pending = false;

  function bloom() {
    if (!api) { pending = true; return; }
    api.seekTo(0); api.play();
  }
  window.Flower3D = { bloom };

  // tilt the camera from the model's top-down view to a three-quarter view, a little closer
  function angle() {
    api.getCameraLookAt((err, c) => {
      if (err || !c) return;
      const P = c.position, Tg = c.target;
      const d = [P[0] - Tg[0], P[1] - Tg[1], P[2] - Tg[2]];
      const len = Math.hypot(d[0], d[1], d[2]) || 1;
      const up = d.map(v => v / len);
      // any direction perpendicular to "up" serves as the horizontal
      let h = Math.abs(up[0]) < .9 ? [0, up[2], -up[1]] : [-up[2], 0, up[0]];
      const hl = Math.hypot(h[0], h[1], h[2]) || 1; h = h.map(v => v / hl);
      const el = 38 * Math.PI / 180, r = len * .82;
      const eye = [0, 1, 2].map(i => Tg[i] + r * (Math.sin(el) * up[i] + Math.cos(el) * h[i]));
      api.setCameraLookAt(eye, Tg, 0);
    });
  }

  // tap reaction outside the iframe: spring bounce + a burst of pollen
  function burst() {
    wrap.classList.remove('tap'); void wrap.offsetWidth; wrap.classList.add('tap');
    const box = wrap.getBoundingClientRect();
    for (let i = 0; i < 26; i++) {
      const p = document.createElement('i');
      p.className = 'pollen';
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * box.width * .28;
      p.style.setProperty('--x', Math.cos(a) * r + 'px');
      p.style.setProperty('--y', (Math.sin(a) * r * .6 - 40 - Math.random() * 80) + 'px');
      p.style.setProperty('--s', (.5 + Math.random()).toFixed(2));
      p.style.animationDelay = (Math.random() * .12).toFixed(2) + 's';
      wrap.appendChild(p);
      setTimeout(() => p.remove(), 1700);
    }
  }

  const client = new Sketchfab(frame);
  client.init(UID, {
    autostart: 1, preload: 1, transparent: 1, camera: 0, autospin: .12, scrollwheel: 0, dnt: 1,
    ui_hint: 0, ui_infos: 0, ui_controls: 0, ui_stop: 0, ui_watermark: 0, ui_watermark_link: 0,
    ui_annotations: 0, annotations_visible: 0, ui_loading: 0, ui_help: 0, ui_settings: 0,
    ui_vr: 0, ui_ar: 0, ui_fullscreen: 0, ui_inspector: 0, ui_animations: 0,
    success(a) {
      a.start();
      a.addEventListener('viewerready', () => {
        api = a;
        api.pause(); api.seekTo(0);
        api.setCycleMode('one'); api.setSpeed(SPEED);
        angle();
        // a click on the flower itself
        api.addEventListener('click', info => { if (info && info.instanceID) { burst(); bloom(); } }, { pick: 'fast' });
        wrap.classList.add('ready');
        if (pending || document.body.classList.contains('on-cover')) { pending = false; setTimeout(bloom, 250); }
      });
    },
    error() { wrap.remove(); }
  });
})();
