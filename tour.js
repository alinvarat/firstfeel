(() => {
  if (self !== top) { document.documentElement.classList.add('embed'); const b = document.createElement('base'); b.target = '_top'; document.head.appendChild(b); }
  const CFG = window.FF_CONFIG || {};
  const qs = new URLSearchParams(location.search);
  const debug = qs.has('ffdebug');
  /* A/B: "tour" = 360 walk-through, "photo" = same text over still photos (control) */
  const variant = 'tour';
  document.documentElement.dataset.variant = variant;
  /* measurement: sends only when CFG.stats is set (Plausible custom events); nothing is collected otherwise */
  if (CFG.stats) { const sc = document.createElement('script'); sc.defer = true; sc.src = 'https://plausible.io/js/script.manual.js'; sc.dataset.domain = CFG.stats; document.head.appendChild(sc); window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); }; window.plausible('pageview', { props: { variant } }); }
  const track = (name, props = {}) => { const p = Object.assign({ variant }, props); if (debug) console.log('[ff]', name, p); if (CFG.stats && window.plausible) window.plausible(name, { props: p }); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-price]').forEach((el) => { const v = (window.FF_PRICES || {})[el.dataset.price]; if (v) el.textContent = v; });
  const chs = [...document.querySelectorAll('.ch')];
  let ctx = null, master = null, nodes = null, birdsOn = true, ambNow = 'garden';
  const PROF = { garden: { f: 700, g: 0.5, d: 0.25, r: 0.08, b: true }, water: { f: 1500, g: 0.4, d: 0.35, r: 0.35, b: false }, room: { f: 260, g: 0.22, d: 0.04, r: 0.05, b: false }, sea: { f: 520, g: 0.6, d: 0.5, r: 0.12, b: false } };
  const applyAmb = (name) => { ambNow = PROF[name] ? name : 'garden'; if (!ctx || !nodes) return; const p = PROF[ambNow], t = ctx.currentTime; nodes.lp.frequency.setTargetAtTime(p.f, t, 0.8); nodes.g.gain.setTargetAtTime(p.g, t, 0.8); nodes.lg.gain.setTargetAtTime(p.d, t, 0.8); nodes.lfo.frequency.setTargetAtTime(p.r, t, 0.8); birdsOn = p.b; };

  const stage = document.querySelector('.stage');
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (_) {} } };
  const src = (ch) => ch.dataset.src || 'assets/pano/' + ch.dataset.scene + '.jpg';

  /* rail + where label */
  const rail = document.querySelector('.rail');
  chs.forEach((c, i) => { const li = document.createElement('li'); li.innerHTML = `<a href="#${c.id}" aria-label="ส่วนที่ ${i + 1} ${c.dataset.name}"></a>`; rail.appendChild(li); });
  const dots = [...rail.querySelectorAll('a')];
  dots.forEach((d, i) => d.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: i * (chs[0].offsetHeight || innerHeight), behavior: reduce ? 'auto' : 'smooth' }); }));
  /* chips on the cover jump to the matching place; no match = the last (contact) chapter */
  document.querySelectorAll('.chips .chip').forEach((el) => {
    const t = el.textContent.trim(); let i = chs.findIndex((c) => (c.dataset.name || '').trim() === t); if (i < 0) i = chs.length - 1;
    const b = document.createElement('button'); b.type = 'button'; b.className = el.className + ' chip--go'; b.innerHTML = el.innerHTML;
    b.addEventListener('click', () => scrollTo({ top: i * (chs[0].offsetHeight || innerHeight), behavior: reduce ? 'auto' : 'smooth' }));
    el.replaceWith(b);
  });
  const whereN = document.getElementById('where-n'), whereName = document.getElementById('where-name');
  let here = -1, sceneAt = -1, sceneFrom = 0, deepest = -1;
  const setHere = (i) => {
    if (i === here) return; here = i;
    chs.forEach((c, j) => c.classList.toggle('is-here', j === i));
    dots.forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
    whereN.textContent = `ส่วนที่ ${i + 1} จาก ${chs.length}`; whereName.textContent = chs[i].dataset.name;
    const now = performance.now(); if (sceneAt >= 0 && sceneFrom) track('Scene time', { scene: chs[sceneAt].id, seconds: String(Math.min(600, Math.round((now - sceneFrom) / 1000))) });
    applyAmb(chs[i].dataset.ambience); sceneAt = i; sceneFrom = now; if (i > deepest) { deepest = i; track('Scene reached', { scene: chs[i].id, depth: String(i + 1) }); }
  };
  addEventListener('pagehide', () => { if (sceneAt >= 0) track('Scene time', { scene: chs[sceneAt].id, seconds: String(Math.min(600, Math.round((performance.now() - sceneFrom) / 1000))) }); });
  setHere(0);

  /* scroll position in chapters (float) */
  const pos = () => { const h = chs[0].offsetHeight || innerHeight; return Math.max(0, Math.min(chs.length - 1, scrollY / h)); };
  addEventListener('scroll', () => setHere(Math.round(pos())), { passive: true });

  /* fallback without WebGL: each chapter carries its own photo */
  const flat = () => { chs.forEach((c) => { c.style.background = `linear-gradient(to top, var(--veil-1) 0%, var(--veil-1) 18%, var(--veil-2) 62%), linear-gradient(to bottom, var(--veil-top), var(--veil-2) 18%), url("${src(c)}") ${((+c.dataset.yaw || 180) / 360 * 100).toFixed(1)}% 50% / auto 210% no-repeat`; c.style.backgroundSize = 'auto, auto, auto 210%'; }); stage.style.backgroundImage = 'none'; };

  /* hint fades after first drag or scroll */
  const hint = document.querySelector('.hint');
  const hideHint = () => hint && hint.classList.add('is-gone');
  if (variant === 'photo') hideHint();
  setTimeout(hideHint, 6000); addEventListener('scroll', hideHint, { once: true, passive: true });

  /* opening iris */
  if (!reduce && !location.hash && !store.get('ff3-intro')) {
    const intro = document.createElement('div'); intro.className = 'intro'; intro.setAttribute('aria-hidden', 'true');
    intro.innerHTML = '<b>First Feel</b>'; document.body.appendChild(intro);
    const open = () => { intro.classList.add('is-open'); setTimeout(() => intro.remove(), 1100); };
    const t = setTimeout(open, 1000); intro.addEventListener('click', () => { clearTimeout(t); open(); });
    store.set('ff3-intro', '1');
  }

  /* WebGL 360 walk-through */
  const T = window.THREE;
  let renderer = null;
  if (T && variant === 'tour') { try { renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (_) { renderer = null; } }
  if (!renderer) { flat(); }
  else {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;
    stage.appendChild(renderer.domElement);
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(75, 1, 0.1, 200);
    const mk = (r) => { const g = new T.SphereGeometry(r, 64, 40); g.scale(-1, 1, 1); const m = new T.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false }); const mesh = new T.Mesh(g, m); scene.add(mesh); return mesh; };
    const A = mk(60), B = mk(55); B.renderOrder = 1;
    const loader = new T.TextureLoader(); const tex = {}; const pending = {};
    const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);
    const want = (i) => {
      if (i < 0 || i >= chs.length) return null;
      const k = chs[i].dataset.scene;
      if (tex[k]) return tex[k];
      if (!pending[k]) { pending[k] = true; loader.load(src(chs[i]), (t) => { t.anisotropy = aniso; if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; tex[k] = t; if (i === 0) stage.classList.add('is-gl'); }, undefined, () => { if (i === 0) flat(); }); }
      return null;
    };
    want(0); want(1);
    const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    size(); addEventListener('resize', size);

    /* drag offsets with inertia */
    let uy = 0, up = 0, vy = 0, vp = 0, drag = false, px = 0, py = 0, idle = 9;
    const canStart = (e) => !e.target.closest('a,button,input,select,textarea,summary,details,.pk,.vs,.faq,form');
    addEventListener('pointerdown', (e) => { if (!canStart(e)) return; drag = true; px = e.clientX; py = e.clientY; vy = vp = 0; idle = 0; hideHint(); });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      const k = cam.fov / innerHeight, dx = (e.clientX - px) * k, dy = (e.clientY - py) * k; px = e.clientX; py = e.clientY;
      const tilt = e.pointerType === 'mouse' ? dy : 0;
      uy -= dx; up += tilt; vy = -dx; vp = tilt;
    });
    const end = () => { drag = false; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
    addEventListener('keydown', (e) => { if (e.target.closest('input,select,textarea')) return; if (e.key === 'ArrowLeft') { uy -= 10; idle = 0; } if (e.key === 'ArrowRight') { uy += 10; idle = 0; } });

    const flash = document.querySelector('.flash');
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const lerpAng = (a, b, t) => { let d = ((b - a + 540) % 360) - 180; return a + d * t; };
    let lastR = 0, last = performance.now(), clock = 0, lastK = -1, lastF = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
      if (!document.hidden) {
        const f = pos(), k = Math.min(chs.length - 1, Math.floor(f)), t = f - k;
        const moving = Math.abs(f - lastF) > 0.0005; lastF = f;
        if (k !== lastK) { lastK = k; want(k + 1); want(k + 2); }
        const ta = want(k), tb = want(k + 1);
        if (ta && A.material.map !== ta) { A.material.map = ta; A.material.needsUpdate = true; }
        if (tb && B.material.map !== tb) { B.material.map = tb; B.material.needsUpdate = true; }
        const blend = tb ? ss(0.15, 0.85, t) : 0;
        A.material.opacity = ta ? 1 : 0; B.material.opacity = blend; B.visible = blend > 0.001;
        flash.style.opacity = '0';
        if (!drag) { uy += vy; up += vp; vy *= 0.92; vp *= 0.92; idle += dt; }
        if (moving) { uy *= 0.9; }
        if (idle > 1.5) up += (0 - up) * Math.min(1, dt * 1.5);
        up = Math.max(-55, Math.min(55, up));
        const y0 = +chs[k].dataset.yaw, y1 = chs[k + 1] ? +chs[k + 1].dataset.yaw : y0;
        const sway = reduce ? 0 : 7 * Math.sin(clock * 0.12);
        const yaw = lerpAng(y0, y1, ss(0.2, 0.8, t)) + uy + sway;
        const pitch = -3 + up;
        cam.fov = (innerWidth < innerHeight ? 80 : 70) - (reduce ? 0 : 8 * Math.sin(Math.PI * t));
        cam.updateProjectionMatrix();
        const ph = T.MathUtils.degToRad(90 - pitch), th = T.MathUtils.degToRad(yaw);
        cam.lookAt(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
        if (now - lastR > 33) { lastR = now; renderer.render(scene, cam); }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* owner contacts from FF_CONFIG; chat buttons go straight to LINE once set */
  const ids = { line: ['LINE', CFG.line], messenger: ['Messenger', CFG.messenger], email: ['อีเมล', CFG.email && 'mailto:' + CFG.email] };
  document.querySelectorAll('[data-id]').forEach((el) => { const [label, url] = ids[el.dataset.id] || []; if (!url) return; const a = document.createElement('a'); a.href = url; a.textContent = label + ': ' + (el.dataset.id === 'email' ? CFG.email : 'กดเพื่อทัก'); a.dataset.chat = el.dataset.id; if (el.dataset.id !== 'email') { a.target = '_blank'; a.rel = 'noopener'; } el.replaceChildren(a); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return;
    if (a.dataset.chat) track('Chat click', { channel: a.dataset.chat === 'c3' ? 'line' : a.dataset.chat, scene: here >= 0 ? chs[here].id : '' });
    else if ((a.getAttribute('href') || '').indexOf('contact.html') >= 0) track('Demo CTA', { scene: here >= 0 ? chs[here].id : '' }); });

  /* ambient sound, synthesized; the bed follows the kind of place on screen: garden, water, room, sea */
  const startSound = () => {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let l = 0; for (let i = 0; i < len; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; }
    const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const g = ctx.createGain(); g.gain.value = 0.5; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 0.25;
    lfo.connect(lg).connect(g.gain); n.connect(lp).connect(g).connect(master); n.start(); lfo.start(); nodes = { lp, g, lfo, lg }; applyAmb(ambNow);
    const chirp = () => { if (!birdsOn) { setTimeout(chirp, 2500); return; } const t = ctx.currentTime, c = 2 + Math.floor(Math.random() * 3), b = 2600 + Math.random() * 1600;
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

  /* lead form -> message to copy */
  const form = document.getElementById('lead');
  if (form) {
    const out = document.getElementById('lead-out'), txt = document.getElementById('lead-text'), err = document.getElementById('lead-err'), ok = document.getElementById('lead-copied');
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const v = (n) => form.elements[n].value.trim();
      if (!v('name')) { err.hidden = false; form.elements.name.focus(); return; } err.hidden = true;
      const lines = ['สวัสดีครับ สนใจขอเดโม First Feel', 'สถานที่: ' + v('name'), 'ประเภท: ' + v('type')];
      if (v('area')) lines.push('จังหวัด: ' + v('area')); if (v('link')) lines.push('ลิงก์: ' + v('link'));
      txt.textContent = lines.join('\n'); out.hidden = false; ok.textContent = ''; track('Lead message', { type: v('type') });
    });
    document.getElementById('lead-copy').addEventListener('click', () => {
      const sel = () => { const r = document.createRange(); r.selectNodeContents(txt); const w = getSelection(); w.removeAllRanges(); w.addRange(r); ok.textContent = 'เลือกข้อความไว้แล้ว กดคัดลอกเองได้'; };
      try { navigator.clipboard.writeText(txt.textContent).then(() => { ok.textContent = 'คัดลอกแล้ว'; track('Lead copied'); }, sel); } catch (_) { sel(); }
    });
  }

  /* mobile menu */
  const mb = document.querySelector('.nav__menu'), mn = document.getElementById('menu');
  if (mb && mn) {
    const set = (o) => { mn.hidden = !o; mb.setAttribute('aria-expanded', String(o)); };
    mb.addEventListener('click', () => set(mn.hidden));
    mn.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }
})();
