(() => {
  const CFG = window.FF_CONFIG || {};
  const debug = new URLSearchParams(location.search).has('ffdebug');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* measurement: only when CFG.stats is set (Plausible custom events); nothing is collected otherwise */
  if (CFG.stats) { const sc = document.createElement('script'); sc.defer = true; sc.src = 'https://plausible.io/js/script.manual.js'; sc.dataset.domain = CFG.stats; document.head.appendChild(sc); }
  const track = (name, props = {}) => { if (debug) console.log('[ff]', name, props); if (CFG.stats && window.plausible) window.plausible(name, { props }); };

  /* hero 360 viewer */
  const frame = document.querySelector('[data-viewer]');
  const hint = document.querySelector('.viewer__hint');
  const hideHint = () => hint && hint.classList.add('is-gone');
  const chips = [...document.querySelectorAll('.scenes button')];
  const T = window.THREE;
  let renderer = null;
  if (frame && T) { try { renderer = new T.WebGLRenderer({ antialias: false }); } catch (_) { renderer = null; } }
  if (renderer) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
    const flat = frame.querySelector('.viewer__flat');
    frame.insertBefore(renderer.domElement, flat);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(72, 1, 0.1, 100);
    const g = new T.SphereGeometry(50, 64, 40); g.scale(-1, 1, 1);
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial()); scene.add(mesh);
    const loader = new T.TextureLoader(), tex = {};
    let yaw = 205, pitch = 0, vy = 0, vp = 0, drag = false, px = 0, py = 0, idle = 0, current = chips[0];
    let buildHots = () => {};
    const show = (btn) => {
      const k = btn.dataset.scene;
      const apply = (t) => { mesh.material.map = t; mesh.material.needsUpdate = true; frame.classList.add('is-gl'); yaw = +btn.dataset.yaw; pitch = 0; };
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === btn))); current = btn; buildHots(k);
      if (tex[k]) { apply(tex[k]); return; }
      loader.load('assets/pano/' + k + '.jpg', (t) => { if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; tex[k] = t; if (current === btn) apply(t); }, undefined, () => {});
    };

    /* hotspots: arrows inside the picture that walk to the other places (yaw = degrees across the panorama, 0 to 360) */
    const LABEL = { lythwood_terrace: 'ระเบียงสวน', pool: 'สระว่ายน้ำ', wooden_lounge: 'เลานจ์ไม้', sundowner_overlook: 'จุดชมพระอาทิตย์ตก' };
    const HOTS = {
      lythwood_terrace: [{ to: 'wooden_lounge', yaw: 200, pitch: 2 }, { to: 'pool', yaw: 262, pitch: -12 }, { to: 'sundowner_overlook', yaw: 110, pitch: -8 }],
      pool: [{ to: 'lythwood_terrace', yaw: 318, pitch: -4 }, { to: 'sundowner_overlook', yaw: 245, pitch: -4 }, { to: 'wooden_lounge', yaw: 70, pitch: -4 }],
      wooden_lounge: [{ to: 'lythwood_terrace', yaw: 300, pitch: -4 }, { to: 'pool', yaw: 100, pitch: -4 }],
      sundowner_overlook: [{ to: 'lythwood_terrace', yaw: 288, pitch: -6 }, { to: 'pool', yaw: 60, pitch: -4 }]
    };
    const hotsEl = frame.querySelector('.hots'); let hotBtns = [];
    const arrow = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    buildHots = (key) => {
      hotsEl.textContent = ''; hotBtns = [];
      (HOTS[key] || []).forEach((h) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'hot'; b.innerHTML = arrow + '<span>' + LABEL[h.to] + '</span>';
        b.setAttribute('aria-label', 'ไปที่ ' + LABEL[h.to]);
        b.addEventListener('click', (e) => { e.stopPropagation(); const target = chips.find((c) => c.dataset.scene === h.to); if (target) { swap(target); track('Hotspot', { from: key, to: h.to }); } });
        hotsEl.appendChild(b); hotBtns.push({ el: b, yaw: h.yaw, pitch: h.pitch });
      });
    };
    const swap = (btn) => { frame.classList.add('is-swap'); setTimeout(() => { show(btn); frame.classList.remove('is-swap'); }, reduce ? 0 : 220); };
    const proj = new T.Vector3();
    const placeHots = () => {
      const w = frame.clientWidth, h = frame.clientHeight, fwd = new T.Vector3(); cam.getWorldDirection(fwd);
      hotBtns.forEach((o) => {
        const p = T.MathUtils.degToRad(o.pitch), t = T.MathUtils.degToRad(o.yaw);
        proj.set(Math.cos(p) * Math.cos(t), Math.sin(p), Math.cos(p) * Math.sin(t));
        const front = proj.dot(fwd) > 0.15; proj.project(cam);
        const x = (proj.x + 1) / 2 * w, y = (1 - proj.y) / 2 * h;
        const ok = front && x > 40 && x < w - 40 && y > 30 && y < h - 30;
        o.el.hidden = !ok; if (ok) o.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      });
    };
    chips.forEach((b) => b.addEventListener('click', () => { swap(b); track('Scene', { scene: b.dataset.scene }); }));
    show(chips[0]);
    const size = () => { const w = frame.clientWidth, h = frame.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    size(); new ResizeObserver(size).observe(frame);
    frame.addEventListener('pointerdown', (e) => { if (e.target.closest('.hot,.viewer__sound')) return; drag = true; px = e.clientX; py = e.clientY; vy = vp = 0; idle = 0; hideHint(); try { frame.setPointerCapture(e.pointerId); } catch (_) {} });
    frame.addEventListener('pointermove', (e) => { if (!drag) return; const k = cam.fov / frame.clientHeight, dx = (e.clientX - px) * k, dy = (e.clientY - py) * k; px = e.clientX; py = e.clientY; yaw -= dx; vy = -dx; if (e.pointerType === 'mouse') { pitch += dy; vp = dy; } });
    const end = () => { drag = false; }; frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
    frame.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { yaw -= 10; hideHint(); } if (e.key === 'ArrowRight') { yaw += 10; hideHint(); } });
    let last = performance.now(), visible = true;
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(frame);
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (visible && !document.hidden) {
        if (!drag) { yaw += vy; pitch += vp; vy *= 0.92; vp *= 0.92; idle += dt; if (!reduce && idle > 2) yaw += dt * 4; }
        if (idle > 1.5) pitch += (0 - pitch) * Math.min(1, dt * 1.5);
        pitch = Math.max(-50, Math.min(50, pitch));
        const ph = T.MathUtils.degToRad(90 - pitch), th = T.MathUtils.degToRad(yaw);
        cam.lookAt(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
        renderer.render(scene, cam); placeHots();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    setTimeout(hideHint, 8000);
  } else if (frame) {
    /* no WebGL: still photo, chips swap the image */
    const flat = frame.querySelector('.viewer__flat');
    chips.forEach((b) => b.addEventListener('click', () => { flat.src = 'assets/pano/' + b.dataset.scene + '.jpg'; chips.forEach((c) => c.setAttribute('aria-pressed', String(c === b))); }));
    if (hint) hint.remove();
  }

  /* owner contacts from FF_CONFIG */
  const ids = { line: ['LINE', CFG.line], email: ['อีเมล', CFG.email && 'mailto:' + CFG.email] };
  document.querySelectorAll('[data-id]').forEach((el) => { const [label, url] = ids[el.dataset.id] || []; if (!url) return; const a = document.createElement('a'); a.href = url; a.textContent = el.dataset.id === 'email' ? CFG.email : 'กดเพื่อทัก @494dekfl'; a.dataset.chat = el.dataset.id; if (el.dataset.id === 'line') { a.target = '_blank'; a.rel = 'noopener'; } el.textContent = label + ': '; el.appendChild(a); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; if (a.dataset.chat) track('Chat click', { channel: a.dataset.chat }); else if ((a.getAttribute('href') || '').indexOf('contact.html#demo') >= 0) track('Demo CTA'); });

  /* ambient sound, synthesized: wind + birds */
  let ctx = null, master = null;
  const startSound = () => {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let l = 0; for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; }
    const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = ctx.createGain(); g.gain.value = 0.5; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 0.25;
    lfo.connect(lg).connect(g.gain); n.connect(lp).connect(g).connect(master); n.start(); lfo.start();
    const chirp = () => { const t = ctx.currentTime, c = 2 + Math.floor(Math.random() * 3), b = 2600 + Math.random() * 1600;
      for (let i = 0; i < c; i++) { const o = ctx.createOscillator(), e = ctx.createGain(), s = t + i * 0.13; o.frequency.setValueAtTime(b, s); o.frequency.exponentialRampToValueAtTime(b * 1.35, s + 0.07); e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(0.05, s + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, s + 0.1); o.connect(e).connect(master); o.start(s); o.stop(s + 0.12); }
      setTimeout(chirp, 2500 + Math.random() * 5000); };
    chirp(); return true;
  };
  document.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (on && !ctx && !startSound()) return;
    if (on) { ctx.resume(); master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.6); } else { master.gain.setTargetAtTime(0, ctx.currentTime, 0.3); }
    if (on) track('Sound on'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'ปิดเสียงบรรยากาศ' : 'เปิดเสียงบรรยากาศ');
  }));

  /* lead form -> message to copy or send on LINE */
  const form = document.getElementById('lead');
  if (form) {
    const out = document.getElementById('lead-out'), txt = document.getElementById('lead-text'), err = document.getElementById('lead-err'), ok = document.getElementById('lead-copied'), lineBtn = document.getElementById('lead-line');
    if (CFG.line) { lineBtn.href = CFG.line; lineBtn.target = '_blank'; lineBtn.rel = 'noopener'; lineBtn.hidden = false; }
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const v = (n) => form.elements[n].value.trim();
      if (!v('name')) { err.hidden = false; form.elements.name.focus(); return; } err.hidden = true;
      const lines = ['สวัสดีครับ สนใจขอตัวอย่างงาน First Feel', 'สถานที่: ' + v('name'), 'ประเภท: ' + v('type')];
      if (v('area')) lines.push('จังหวัด: ' + v('area')); if (v('link')) lines.push('ลิงก์: ' + v('link'));
      txt.textContent = lines.join('\n'); out.hidden = false; ok.textContent = ''; track('Lead message', { type: v('type') });
    });
    document.getElementById('lead-copy').addEventListener('click', () => {
      const sel = () => { const r = document.createRange(); r.selectNodeContents(txt); const w = getSelection(); w.removeAllRanges(); w.addRange(r); ok.textContent = 'เลือกข้อความไว้แล้ว กดคัดลอกเองได้'; };
      try { navigator.clipboard.writeText(txt.textContent).then(() => { ok.textContent = 'คัดลอกแล้ว'; track('Lead copied'); }, sel); } catch (_) { sel(); }
    });
  }
})();

/* ---- page behaviours: sticky story, tabs, subnav highlight, reveal ---- */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = (cb, opt) => ('IntersectionObserver' in window ? new IntersectionObserver(cb, opt) : null);
  /* story: panel follows the step in the middle of the screen */
  const steps = [...document.querySelectorAll('.step')], slides = [...document.querySelectorAll('.slide')];
  if (steps.length) {
    const on = (i) => { steps.forEach((s, j) => s.classList.toggle('is-on', j === i)); slides.forEach((s, j) => s.classList.toggle('is-on', j === i)); };
    on(0);
    const o = io((en) => en.forEach((e) => { if (e.isIntersecting) on(+e.target.dataset.i); }), { rootMargin: '-45% 0px -45% 0px' });
    if (o) steps.forEach((s) => o.observe(s)); else steps.forEach((s) => s.classList.add('is-on'));
  }
  /* tabs: all panels stay readable without scripting */
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role=tab]')], panels = [...box.querySelectorAll('[role=tabpanel]')];
    const sel = (i) => { tabs.forEach((t, j) => t.setAttribute('aria-selected', String(j === i))); panels.forEach((p, j) => { if (j === i) p.removeAttribute('hidden-tab'); else p.setAttribute('hidden-tab', ''); }); };
    tabs.forEach((t, i) => { t.addEventListener('click', () => sel(i)); t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { sel((i + 1) % tabs.length); tabs[(i + 1) % tabs.length].focus(); } if (e.key === 'ArrowLeft') { sel((i + tabs.length - 1) % tabs.length); tabs[(i + tabs.length - 1) % tabs.length].focus(); } }); });
    sel(0);
  });
  /* subnav highlight */
  const links = [...document.querySelectorAll('.subnav__links a')];
  if (links.length) {
    const map = new Map(links.map((a) => [document.querySelector(a.getAttribute('href')), a]));
    const o = io((en) => en.forEach((e) => { const a = map.get(e.target); if (a && e.isIntersecting) { links.forEach((l) => l.classList.toggle('is-on', l === a)); } }), { rootMargin: '-40% 0px -55% 0px' });
    if (o) map.forEach((_, sec) => sec && o.observe(sec));
  }
  /* reveal */
  if (!reduce) {
    const els = document.querySelectorAll('.statement p, .bento .t, .numeral .container > *, .truth__cols > div, .next article, .cards > *, .foot__grid > div');
    const o = io((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    if (o) els.forEach((el) => { el.classList.add('rv'); o.observe(el); });
  }
})();
