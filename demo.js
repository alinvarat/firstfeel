(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n) => n.toLocaleString('th-TH');

  /* ---------- works: style showcase ---------- */
  const show = $('[data-wshow]');
  if (show) {
    const tabs = $$('[role=tab]', show), panels = $$('.wpanel', show);
    const load = (p) => { const f = $('iframe', p); if (f && !f.src) f.src = f.dataset.src; };
    const pick = (s, focus) => {
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.style === s)));
      panels.forEach((p) => { p.hidden = p.dataset.style !== s; if (!p.hidden) load(p); });
      if (focus) { const t = tabs.find((x) => x.dataset.style === s); t && t.scrollIntoView({ block: 'nearest', inline: 'center' }); }
      try { history.replaceState(null, '', '#' + s); } catch (_) {}
    };
    tabs.forEach((t) => t.addEventListener('click', () => pick(t.dataset.style, true)));
    $$('.wmode button', show).forEach((b) => b.addEventListener('click', () => {
      $$('.wmode button', show).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      show.dataset.mode = b.dataset.mode;
    }));
    let kind = 'photo';
    const setKind = (k) => {
      kind = k; $$('.wkind button', show).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.kind === k)));
      $$('.wpanel', show).forEach((p) => { const f = $('iframe', p), u = k === 'tour' ? f.dataset.tour : f.dataset.photo; f.dataset.src = u; if (f.src) f.src = u; const a = $('[data-full]', p); if (a) a.href = u; });
    };
    $$('.wkind button', show).forEach((b) => b.addEventListener('click', () => setKind(b.dataset.kind)));
    const h = location.hash.slice(1);
    const hit = tabs.some((t) => t.dataset.style === h);
    pick(hit ? h : tabs[0].dataset.style);
    if (hit) setTimeout(() => { const s = document.getElementById('show'); s && s.scrollIntoView(); }, 50);
  }

  /* ---------- backend: working demo ---------- */
  const app = $('[data-app]');
  if (!app) return;
  const toast = $('#toast');
  let tt; const say = (m) => { toast.textContent = m; toast.hidden = false; clearTimeout(tt); tt = setTimeout(() => (toast.hidden = true), 2600); };
  $$('.app__tabs [role=tab]', app).forEach((t) => t.addEventListener('click', () => {
    $$('.app__tabs [role=tab]', app).forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    $$('.app__pane', app).forEach((p) => (p.hidden = p.dataset.pane !== t.dataset.tab));
  }));

  /* inbox */
  const IS_TRY = !!$('#cust');
  const MSG = IS_TRY ? [] : [
    { id: 1, who: 'คุณมะลิ', from: 'สระว่ายน้ำ', t: '10 นาทีที่แล้ว', text: 'ดูสระว่ายน้ำแล้วชอบมาก เสาร์หน้าว่างไหมคะ', d: 12, st: 'new' },
    { id: 2, who: 'คุณเอก', from: 'ห้องพักริมสวน', t: '1 ชั่วโมงที่แล้ว', text: 'อยากดูห้องที่ติดสวน ราคาเท่าไหร่ครับ', d: 14, st: 'new' },
    { id: 3, who: 'คุณนิดา', from: 'ระเบียงสวน', t: 'เมื่อเช้า', text: 'จัดงานเลี้ยง 80 ท่านได้ไหมคะ', d: 22, st: 'new' },
    { id: 4, who: 'คุณบอย', from: 'สระว่ายน้ำ', t: 'เมื่อวาน', text: 'เด็กเล็กลงสระได้ไหมครับ', d: 8, st: 'done' },
  ];
  let cur = IS_TRY ? 0 : 1;
  const ibL = $('#ib-list'), ibV = $('#ib-view'), ibC = $('#ib-count');
  const drawIb = () => {
    ibC.textContent = MSG.filter((m) => m.st === 'new').length;
    ibL.innerHTML = MSG.map((m) => `<li><button type="button" data-id="${m.id}" aria-current="${m.id === cur}"><b>${m.who}</b>${m.st === 'new' ? '<i class="dot" aria-label="ใหม่"></i>' : ''}<span>${m.text}</span><small>จากจุด ${m.from} · ${m.t}</small></button></li>`).join('');
    const m = MSG.find((x) => x.id === cur);
    if (!m) { ibV.innerHTML = '<p class="ib__empty">ยังไม่มีข้อความ<br>กลับไปขั้นที่ 1 แล้วลองส่งข้อความจากฝั่งลูกค้า</p>'; return; }
    ibV.innerHTML = `<h4>${m.who}</h4><p class="ib__q">${m.text}</p><p class="ib__meta">มาจากจุด ${m.from} · ${m.t}${m.d ? ' · อยากเข้าวันที่ ' + m.d + ' ธ.ค.' : ''}</p>
      <div class="actions"><button class="btn btn--primary" type="button" data-a="line">ส่งเข้า LINE ฉัน</button><button class="btn btn--ghost" type="button" data-a="visit">บันทึกจองวันที่ ${m.d || 12}</button><button class="btn btn--ghost" type="button" data-a="done">${m.st === 'done' ? 'ตอบแล้ว ✓' : 'ทำเครื่องหมายว่าตอบแล้ว'}</button></div>
      <div class="line" id="line-pv" hidden><b>LINE · First Feel</b><p>มีข้อความสอบถามใหม่จาก ${m.who}: “${m.text}” (จุด ${m.from})</p></div>`;
  };
  ibL.addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) { cur = +b.dataset.id; drawIb(); } });
  ibV.addEventListener('click', (e) => {
    const a = e.target.closest('button[data-a]'); if (!a) return; const m = MSG.find((x) => x.id === cur);
    if (a.dataset.a === 'done') { m.st = m.st === 'done' ? 'new' : 'done'; drawIb(); }
    if (a.dataset.a === 'line') { $('#line-pv').hidden = false; say('ส่งเข้า LINE แล้ว (ตัวอย่าง)'); }
    if (a.dataset.a === 'visit') { calSet('r1', m.d || 12, 'b'); say('บันทึกจองลงปฏิทินแล้ว'); document.dispatchEvent(new CustomEvent('ff-booked', { detail: m.d || 12 })); }
  });
  drawIb();

  /* stats */
  const rng = (n, seed) => { let x = seed; return Array.from({ length: n }, () => { x = (x * 9301 + 49297) % 233280; return 40 + Math.round((x / 233280) * 70); }); };
  const SPOTS = [['สระว่ายน้ำ', 92, '1 นาที 42 วิ'], ['ห้องพักริมสวน', 71, '1 นาที 18 วิ'], ['ระเบียงสวน', 48, '52 วิ'], ['จุดชมพระอาทิตย์ตก', 33, '33 วิ']];
  let rNow = 14; const X = { open: 0, chat: 0, msg: 0 };
  const drawSt = (r) => { rNow = r;
    const v = rng(r, 11 + r), tot0 = v.reduce((a, b) => a + b, 0), m = Math.max(...v); const tot = tot0;
    $('#st-kpis').innerHTML = [['คนเปิดดู', fmt(tot + X.open)], ['กดแชต', fmt(Math.round(tot * 0.069) + X.chat)], ['ข้อความสอบถามใหม่', fmt((IS_TRY ? 0 : Math.round(tot * 0.007)) + X.msg)], ['นัดเข้าชม (คุณบันทึก)', fmt(Math.round(tot * 0.011))]].map(([a, b]) => `<div class="kpi"><span>${a}</span><b>${b}</b></div>`).join('');
    $('#st-bars').innerHTML = v.map((x, i) => `<i style="--v:${Math.round((x / m) * 100)}" title="วันที่ ${i + 1}: ${x} คน"></i>`).join('');
    $('#st-rank').innerHTML = SPOTS.map(([n, w, t]) => `<li><span>${n}</span><i style="--v:${w}"></i><b>${t}</b></li>`).join('');
  };
  $$('.seg button[data-r]', app).forEach((b) => b.addEventListener('click', () => { $$('.seg button[data-r]', app).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); drawSt(+b.dataset.r); }));
  drawSt(14);
  setInterval(() => { const l = $('#st-live'); if (l && !document.hidden) l.textContent = Math.max(1, +l.textContent + (Math.random() > 0.5 ? 1 : -1)); }, 3500);

  /* calendar (Dec 2026 starts Tuesday; 31 days) */
  const ROOMS = [['r1', 'ห้องริมสวน'], ['r2', 'ห้องสระ'], ['r3', 'ห้องครอบครัว']];
  const state = { r1: { 5: 'b', 6: 'b', 19: 'b', 20: 'b', 21: 'b', 27: 'x' }, r2: { 12: 'b', 13: 'b', 26: 'b' }, r3: { 3: 'x', 24: 'b', 25: 'b', 31: 'b' } };
  let room = 'r1';
  const LBL = { b: 'จองแล้ว', x: 'ปิดห้อง' };
  const calSet = (r, d, s) => { state[r][d] = s; if (room === r) drawCal(); };
  const drawCal = () => {
    $('#cal-rooms').innerHTML = ROOMS.map(([k, n]) => `<button type="button" data-r="${k}" aria-pressed="${k === room}">${n}</button>`).join('');
    const head = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map((d) => `<b>${d}</b>`).join('');
    let cells = '<span></span>'.repeat(2);
    for (let d = 1; d <= 31; d++) { const s = state[room][d] || ''; cells += `<button type="button" data-d="${d}" data-s="${s}" aria-label="วันที่ ${d} ${LBL[s] || 'ว่าง'}">${d}<small>${LBL[s] || ''}</small></button>`; }
    $('#cal-grid').innerHTML = '<p class="cal__m">ธันวาคม 2569</p><div class="cal__g">' + head + cells + '</div>';
    const n = Object.values(state[room]); $('#cal-sum').textContent = `คืนที่จองแล้ว ${n.filter((x) => x === 'b').length} · ปิดห้อง ${n.filter((x) => x === 'x').length} · ว่าง ${31 - n.length}`;
  };
  $('#cal-rooms').addEventListener('click', (e) => { const b = e.target.closest('button[data-r]'); if (b) { room = b.dataset.r; drawCal(); } });
  $('#cal-grid').addEventListener('click', (e) => { const b = e.target.closest('button[data-d]'); if (!b) return; const d = +b.dataset.d, s = state[room][d]; if (!s) state[room][d] = 'b'; else if (s === 'b') state[room][d] = 'x'; else delete state[room][d]; drawCal(); });
  drawCal();

  /* edit page */
  const COLS = [['#d98a3d', 'ส้มอุ่น'], ['#2f8f83', 'เขียวน้ำ'], ['#c0507a', 'ชมพู'], ['#4a68b8', 'น้ำเงิน'], ['#6b8f3a', 'เขียวใบไม้']];
  const ed = { h: $('#ed-h'), p: $('#ed-p'), b: $('#ed-b') }, pv = $('#ed-pv');
  $('#ed-c').innerHTML = COLS.map(([c, n], i) => `<button type="button" class="sw" style="background:${c}" aria-label="${n}" aria-pressed="${i === 0}" data-c="${c}"></button>`).join('');
  const drawEd = () => { $('#pv-h').textContent = ed.h.value; $('#pv-p').textContent = ed.p.value; $('#pv-b').textContent = ed.b.value; };
  Object.values(ed).forEach((i) => i.addEventListener('input', drawEd));
  $('#ed-c').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b) return; $$('#ed-c button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); pv.style.setProperty('--pc', b.dataset.c); });
  pv.style.setProperty('--pc', COLS[0][0]); drawEd();

  /* quotation */
  const Q = [{ n: 'ห้องพักริมสวน (2 คืน)', q: 2, p: 1800 }, { n: 'อาหารเช้า', q: 4, p: 150 }, { n: 'รับส่งสนามบิน', q: 1, p: 600 }];
  const drawQ = () => {
    $('#qt-f').innerHTML = Q.map((r, i) => `<div class="qrow"><input aria-label="รายการ" value="${r.n}" data-i="${i}" data-k="n"><input aria-label="จำนวน" type="number" min="0" value="${r.q}" data-i="${i}" data-k="q"><input aria-label="ราคาต่อหน่วย" type="number" min="0" value="${r.p}" data-i="${i}" data-k="p"></div>`).join('') + '<button type="button" class="btn btn--ghost" id="qt-add">เพิ่มรายการ</button>';
    paper();
  };
  const paper = () => {
    const tot = Q.reduce((a, r) => a + r.q * r.p, 0);
    $('#qt-paper').innerHTML = `<h4>ใบเสนอราคา</h4><p class="qp__sub">ที่พักตัวอย่าง · เลขที่ QT-0001 (ตัวอย่าง)</p><table><tbody>${Q.map((r) => `<tr><td>${r.n || '—'}</td><td>${r.q} × ${fmt(r.p)}</td><td>${fmt(r.q * r.p)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">รวม</td><td>${fmt(tot)} บาท</td></tr></tfoot></table>`;
  };
  $('#qt-f').addEventListener('input', (e) => { const t = e.target; if (!t.dataset.k) return; Q[+t.dataset.i][t.dataset.k] = t.dataset.k === 'n' ? t.value : Math.max(0, +t.value || 0); paper(); });
  $('#qt-f').addEventListener('click', (e) => { if (e.target.id === 'qt-add') { Q.push({ n: 'รายการใหม่', q: 1, p: 0 }); drawQ(); } });
  drawQ();
  /* ---------- ลองใช้: 3 ขั้น ---------- */
  const cust = $('#cust');
  if (cust) {
    const owner = $('#owner'), note = $('#trynote'), steps = $$('#stepper li');
    const NOTES = {
      1: 'ขั้นที่ 1 · เป็นลูกค้า: ลูกค้าเปิดลิงก์ดูสถานที่ในกรอบ (ลากดูรอบตัวได้) แล้วถามวันว่างจากฟอร์มด้านล่าง ใส่ข้อความไว้ให้แล้ว กดส่งได้เลย',
      2: 'ขั้นที่ 2 · เป็นเจ้าของ: ข้อความเข้ากล่องของคุณแล้ว และเด้งเข้า LINE ทันที ลองกดปุ่ม “บันทึกจอง” ด้านล่างข้อความ',
      3: 'ขั้นที่ 3 · เจ้าของบันทึกจองแล้ว: วันนั้นขึ้นในปฏิทินห้อง ลองกดแท็บ “ตัวเลข” จะเห็นคนเปิดดูและข้อความเพิ่มขึ้น หรือกด “เริ่มใหม่” เพื่อลองอีกรอบ',
    };
    const go = (n) => {
      steps.forEach((li) => { const k = +li.dataset.s; li.dataset.state = k < n ? 'done' : k === n ? 'now' : 'next'; li.setAttribute('aria-current', k === n ? 'step' : 'false'); });
      cust.hidden = n !== 1; owner.hidden = n === 1; note.textContent = NOTES[n];
      $('#try-restart').hidden = n === 1;
      if (n === 2) $('[data-tab=inbox]').click();
      if (n === 3) $('[data-tab=cal]').click();
      note.scrollIntoView({ block: 'nearest' });
    };
    steps.forEach((li) => li.addEventListener('click', () => { const k = +li.dataset.s; if (k === 1 || MSG.length) go(k); }));
    $('#try-restart').addEventListener('click', () => location.reload());
    let nid = 100; const f = $('#cust-form'), out = $('#cust-out'), dsel = $('#c-date');
    X.open = 1; drawSt(rNow);
    const fr = $('iframe', cust); if (fr) fr.addEventListener('load', () => { X.open += 1; drawSt(rNow); });
    dsel.innerHTML = Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}"${state.r1[d] ? ' disabled' : ''}${d === 15 ? ' selected' : ''}>${d} ธ.ค.${state.r1[d] ? ' (ไม่ว่าง)' : ''}</option>`).join('');
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const n = $('#c-name').value.trim(), t = $('#c-text').value.trim();
      if (!n || !t) { out.textContent = 'ใส่ชื่อและข้อความก่อนนะครับ'; out.dataset.k = 'err'; return; }
      MSG.unshift({ id: nid++, who: n, from: $('#c-spot').value, t: 'เมื่อกี้', text: t, d: +dsel.value, st: 'new' }); cur = MSG[0].id; X.chat += 1; X.msg += 1; drawIb(); drawSt(rNow);
      go(2); $('#line-pv').hidden = false; say('LINE: มีข้อความสอบถามใหม่จาก ' + n);
    });
    document.addEventListener('ff-booked', () => go(3));
    go(1);
  }
})();
