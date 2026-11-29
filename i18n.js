/* Thai <-> English. Source pages are Thai; English is applied in the browser from window.FF_EN (see i18n-en.js).
   Default follows the device language (Thai device = Thai, anything else = English); the switch overrides and is remembered. */
(() => {
  const KEY = 'ff_lang', TH = /[฀-๿]/;
  const store = { get() { try { return localStorage.getItem(KEY); } catch (_) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (_) {} } };
  const dev = ((navigator.languages && navigator.languages[0]) || navigator.language || 'th').toLowerCase();
  const q = new URLSearchParams(location.search).get('lang');
  let lang = q === 'en' || q === 'th' ? q : (store.get() === 'en' || store.get() === 'th' ? store.get() : (dev.startsWith('th') ? 'th' : 'en'));
  const DICT = () => window.FF_EN || {};
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const MON = { 'ธ.ค.': 'Dec' };
  const num = (s) => s;
  /* strings built by scripts, with numbers or names inside */
  const PAT = [
    [/^บันทึกจองวันที่ (\d+)$/, (m) => `Save booking for Dec ${m[1]}`],
    [/^(\d+) ธ\.ค\.( \(ไม่ว่าง\))?$/, (m) => `Dec ${m[1]}${m[2] ? ' (unavailable)' : ''}`],
    [/^อยากเข้าวันที่ (\d+) ธ\.ค\.$/, (m) => `wants to stay on Dec ${m[1]}`],
    [/^มาจากจุด (.+?) · (.+?)(?: · อยากเข้าวันที่ (\d+) ธ\.ค\.)?$/, (m, t) => `From: ${t(m[1])} · ${t(m[2])}${m[3] ? ` · wants Dec ${m[3]}` : ''}`],
    [/^จากจุด (.+?) · (.+)$/, (m, t) => `From: ${t(m[1])} · ${t(m[2])}`],
    [/^คืนที่จองแล้ว (\d+) · ปิดห้อง (\d+) · ว่าง (\d+)$/, (m) => `Booked nights ${m[1]} · Closed ${m[2]} · Free ${m[3]}`],
    [/^วันที่ (\d+) (จองแล้ว|ปิดห้อง|ว่าง)$/, (m, t) => `Dec ${m[1]}: ${t(m[2])}`],
    [/^วันที่ (\d+): (\d+) คน$/, (m) => `Day ${m[1]}: ${m[2]} visitors`],
    [/^ธันวาคม 2569$/, () => 'December 2026'],
    [/^(\d+) นาที (\d+) วิ$/, (m) => `${m[1]} min ${m[2]} s`],
    [/^(\d+) วิ$/, (m) => `${m[1]} s`],
    [/^LINE: มีข้อความสอบถามใหม่จาก (.+)$/, (m, t) => `LINE: new inquiry from ${t(m[1])}`],
    [/^ส่วนที่ (\d+) จาก (\d+)$/, (m) => `Part ${m[1]} of ${m[2]}`],
    [/^มีข้อความสอบถามใหม่จาก (.+?): “(.+)” \(จุด (.+)\)$/, (m, t) => `New inquiry from ${t(m[1])}: “${t(m[2])}” (spot: ${t(m[3])})`],
    [/^ในงานจริง ปุ่มนี้เปิดแชต LINE ของคุณ พร้อมข้อความ “สนใจ(.+) ขอสอบถามหน่อยค่ะ”$/, (m, t) => `In a real project, this button opens your LINE chat with the message “I'm interested in ${t(m[1])}, may I ask a question?”`],
    [/^(.+)จากจุดนี้$/, (m, t) => `${t(m[1])} (from this spot)`],
    [/^ส่งไปยัง (.+)$/, (m, t) => `Send to ${t(m[1])}`],
  ];
  const trStr = (raw) => {
    const k = norm(raw); if (!k || !TH.test(k)) return null;
    const d = DICT(); if (d[k] != null) return d[k];
    const t = (x) => { const r = trStr(x); return r == null ? x : r; };
    for (const [re, fn] of PAT) { const m = k.match(re); if (m) return fn(m, t); }
    if (k.includes(' · ')) { const parts = k.split(' · '), out = parts.map((p) => trStr(p)); if (out.some((x) => x != null)) return parts.map((p, i) => (out[i] == null ? p : out[i])).join(' · '); }
    return null;
  };
  const origText = new WeakMap(), origAttr = new WeakMap(), ATTRS = ['alt', 'title', 'aria-label', 'placeholder', 'content'];
  const skip = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return !e || e.closest('[data-i18n-skip],script,style,noscript') !== null; };
  let busy = false;
  const doText = (n) => {
    if (skip(n)) return;
    if (lang === 'en') { const cur = n.nodeValue; if (!TH.test(cur)) return; const r = trStr(cur); if (r != null) { origText.set(n, cur); n.nodeValue = cur.match(/^\s*/)[0] + r + cur.match(/\s*$/)[0]; } }
    else if (origText.has(n)) { n.nodeValue = origText.get(n); origText.delete(n); }
  };
  const doAttrs = (el) => {
    if (skip(el)) return; let m = origAttr.get(el);
    const isMeta = el.tagName === 'META';
    for (const a of ATTRS) {
      if (a === 'content' && !(isMeta && /description|og:/.test((el.getAttribute('name') || '') + (el.getAttribute('property') || '')))) continue;
      if (!el.hasAttribute(a)) continue; const v = el.getAttribute(a);
      if (lang === 'en') { if (!TH.test(v)) continue; const r = trStr(v); if (r != null) { m = m || {}; m[a] = v; el.setAttribute(a, r); } }
      else if (m && m[a] != null) { el.setAttribute(a, m[a]); delete m[a]; }
    }
    if (m) origAttr.set(el, m);
    if (el.matches && el.matches('input[type=text],input:not([type]),textarea')) {
      const o = el.dataset.i18nV;
      if (lang === 'en') { if (o == null && TH.test(el.value)) { const r = trStr(el.value); if (r != null) { el.dataset.i18nV = el.value; el.dataset.i18nE = r; el.value = r; } } }
      else if (o != null && el.value === el.dataset.i18nE) { el.value = o; delete el.dataset.i18nV; delete el.dataset.i18nE; }
    }
  };
  const walk = (root) => {
    busy = true;
    try {
      if (root.nodeType === 3) doText(root);
      else if (root.nodeType === 1) {
        doAttrs(root);
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
        let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
      }
    } finally { busy = false; }
  };
  const doTitle = () => { if (lang === 'en') { if (!document.documentElement.dataset.i18nT) document.documentElement.dataset.i18nT = document.title; const r = trStr(document.documentElement.dataset.i18nT); if (r) document.title = r; } else if (document.documentElement.dataset.i18nT) document.title = document.documentElement.dataset.i18nT; };
  const apply = () => { document.documentElement.lang = lang; doTitle(); walk(document.documentElement); setBtn(); };
  const mo = new MutationObserver((ms) => {
    if (busy) return; busy = true;
    try { for (const m of ms) { if (m.type === 'characterData') doText(m.target); else if (m.type === 'attributes') doAttrs(m.target); else m.addedNodes.forEach((n) => { if (n.nodeType === 3) doText(n); else if (n.nodeType === 1) { busy = false; walk(n); busy = true; } }); } } finally { busy = false; }
  });
  /* switch button */
  const css = document.createElement('style');
  css.textContent = '.ff-lang{font:inherit;font-weight:600;font-size:.85rem;min-height:44px;min-width:56px;padding:0 .85rem;border-radius:99px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;margin-left:.5rem;opacity:.9}.ff-lang:hover{opacity:1;background:rgba(127,127,127,.18)}';
  document.head.appendChild(css);
  const btns = [];
  const setBtn = () => btns.forEach((b) => { b.textContent = lang === 'en' ? 'ไทย' : 'EN'; b.setAttribute('aria-label', lang === 'en' ? 'เปลี่ยนเป็นภาษาไทย' : 'Switch to English'); });
  const frames = () => [...document.querySelectorAll('iframe')];
  const setLang = (l, persist) => { lang = l; if (persist) store.set(l); apply(); frames().forEach((f) => { try { f.contentWindow.postMessage({ ffLang: l }, location.origin); } catch (_) {} }); };
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.ffLang && e.data.ffLang !== lang) setLang(e.data.ffLang, false); });
  const mount = () => {
    if (document.documentElement.classList.contains('embed')) return;
    const host = document.querySelector('.nav__in') || document.querySelector('header.nav') || document.querySelector('.pbar');
    if (!host) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ff-lang'; b.style.cssText = 'position:fixed;top:12px;right:12px;z-index:50;background:#fff;color:#222'; b.setAttribute('data-i18n-skip', ''); b.setAttribute('translate', 'no'); b.addEventListener('click', () => setLang(lang === 'en' ? 'th' : 'en', true)); document.body.appendChild(b); btns.push(b); return; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ff-lang'; b.setAttribute('data-i18n-skip', ''); b.setAttribute('translate', 'no');
    b.addEventListener('click', () => setLang(lang === 'en' ? 'th' : 'en', true));
    const cta = host.querySelector('.btn'); if (host.classList.contains('pbar')) host.appendChild(b); else if (cta) cta.after(b); else host.appendChild(b);
    btns.push(b);
  };
  window.FF_LANG = { get: () => lang, set: (l) => setLang(l, true), t: (s) => (lang === 'en' ? (trStr(s) || s) : s) };
  const boot = () => { mount(); apply(); mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
