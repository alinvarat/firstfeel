(() => {
  const amb = document.body.dataset.amb || 'garden';
  const PROF = { garden: { f: 700, g: 0.5, d: 0.25, r: 0.08, b: true }, water: { f: 1500, g: 0.4, d: 0.35, r: 0.35, b: false }, room: { f: 260, g: 0.22, d: 0.04, r: 0.05, b: false }, sea: { f: 520, g: 0.6, d: 0.5, r: 0.12, b: false } }[amb];
  let ctx = null, on = false, master, birdT;
  const start = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let l = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = PROF.f;
    const g = ctx.createGain(); g.gain.value = PROF.g;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = PROF.r; lg.gain.value = PROF.d; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(lp); lp.connect(g); g.connect(master); src.start();
  };
  const chirp = () => { if (!on || !PROF.b) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, f = 2400 + Math.random() * 1600;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .16);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + .2); birdT = setTimeout(chirp, 900 + Math.random() * 3200); };
  const btn = document.getElementById('snd');
  btn.addEventListener('click', async () => {
    if (!ctx) start(); if (ctx.state === 'suspended') await ctx.resume();
    on = !on; btn.setAttribute('aria-pressed', String(on)); btn.textContent = on ? 'ปิดเสียงบรรยากาศ' : 'เปิดเสียงบรรยากาศ';
    master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.4); clearTimeout(birdT); if (on) chirp();
  });
  const toast = document.getElementById('ptoast'); let tt;
  document.querySelectorAll('.ps__ask').forEach((b) => b.addEventListener('click', () => { toast.textContent = `ในงานจริง ปุ่มนี้เปิดแชต LINE ของคุณ พร้อมข้อความ “สนใจ${b.dataset.spot} ขอสอบถามหน่อยค่ะ”`; toast.hidden = false; clearTimeout(tt); tt = setTimeout(() => (toast.hidden = true), 4200); }));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .12 });
  document.querySelectorAll('.ps,.pend').forEach((s) => io.observe(s));
})();
