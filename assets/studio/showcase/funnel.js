// Funnel and page design canvas (showcase). A demo: nothing typed leaves the page or is stored.
import { haptic } from '/assets/studio/haptics.js';

// [name, tool, sample headline, sample button]
const K = {
  ad: ['Meta ad', 'Meta ads', 'Your first class is on us', 'Learn more'],
  page: ['Landing page', 'Website', 'Try a class this week for free', 'Pick a time'],
  form: ['Form', 'Website form', 'Tell us a little about you', 'Send'],
  thanks: ['Thank-you page', 'Website', 'You are in. Check your texts.', 'Add to calendar'],
  msg: ['Follow-up message', 'GoHighLevel', 'Thanks for signing up. Want to pick a time?', 'Pick a time'],
  book: ['Booking', 'Google Calendar', 'Choose a time that suits you', 'Book this time'],
};
const PAL = { chalk: '#F6F7F4 #121416 #C6F432 #121416', night: '#121416 #F3F1EA #C6F432 #121416', coral: '#FAF6F2 #121416 #FF8A6B #121416',
  ocean: '#EAF2F8 #0F2233 #1F6FB2 #FFFFFF', plum: '#F7F2FB #24152F #6B3FD6 #FFFFFF' };
const SANS = 'var(--sans)';
const FONT = { clean: [SANS, SANS], serif: ["Georgia, 'Times New Roman', serif", SANS],
  round: ["ui-rounded, 'Arial Rounded MT Bold', system-ui", 'ui-rounded, system-ui'],
  mono: [SANS, 'var(--mono)'] };
const NUM = 'No One Two Three Four Five Six Seven Eight Nine Ten'.split(' ');
const P = {
  ad: 'M4 10v4h3l6 4V6l-6 4H4zM17 9a4 4 0 0 1 0 6', page: 'M4 5h16v14H4zM4 9h16', form: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5',
  thanks: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6', msg: 'M4 5h16v11H9l-5 4z', book: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', del: 'M6 6l12 12M18 6 6 18', split: 'M12 21v-7M12 14 6 5M12 14l6-9',
};
const ic = (k) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${P[k]}"/></svg>`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const dis = (el, off) => el.setAttribute('aria-disabled', String(!!off)), off = (el) => el.getAttribute('aria-disabled') === 'true';
const low = (k) => K[k][0].replace(/^(?!Meta)./, (c) => c.toLowerCase());
let n = 0;
const d = (k, o) => ({ lay: 'stack', f: 'clean', p: 'chalk', h: K[k][2], b: K[k][3], ...o });
const SAMPLE = () => [
  ['ad', d('ad', { p: 'night' })],
  ['page', d('page'), d('page', { lay: 'split', p: 'ocean', f: 'serif', h: 'New here? Your first class is free' })],
  ['form', d('form', { lay: 'card' })], ['thanks', d('thanks', { p: 'coral', f: 'round' })], ['msg', d('msg')], ['book', d('book', { lay: 'split' })],
].map(([k, ...v]) => ({ k, v, id: 's' + (++n) }));

function screen(k, x) {
  const c = PAL[x.p].split(' '), f = FONT[x.f];
  const H = `<div class="sc-funnel-eh" data-ed="h" aria-label="Headline">${esc(x.h)}</div>`;
  const B = `<div class="sc-funnel-eb" data-ed="b" aria-label="Button text">${esc(x.b)}</div>`;
  const pic = '<div class="sc-funnel-pic"></div>';
  const mid = k === 'form' ? '<i class="sc-funnel-fld"></i><i class="sc-funnel-fld"></i>'
    : k === 'book' ? '<div class="sc-funnel-slots">' + ['Mon 9:00', 'Mon 5:30', 'Tue 7:00', 'Wed 6:00'].map((t) => `<i>${t}</i>`).join('') + '</div>' : '';
  const txt = (k === 'thanks' ? `<span class="sc-funnel-ok">${ic('thanks')}</span>${H}` : H + '<i class="sc-funnel-ln"></i><i class="sc-funnel-ln s"></i>' + mid) + B;
  const lay = k === 'ad' || k === 'msg' ? k : x.lay;
  const body = lay === 'ad' ? `<div class="sc-funnel-feed"><div class="sc-funnel-who"><i></i><span>Sponsored</span></div>${pic}${H}${B}</div>`
    : lay === 'msg' ? `<div class="sc-funnel-chat"><span class="sc-funnel-from">Text message</span><div class="sc-funnel-bub">${H}</div><div class="sc-funnel-bub">${B}</div></div>`
    : lay === 'split' ? `${pic}<div class="sc-funnel-pad">${txt}</div>`
    : lay === 'card' ? `<div class="sc-funnel-pad"><div class="sc-funnel-crd">${txt}</div></div>`
    : `<div class="sc-funnel-pad c">${txt}${mid ? '' : pic}</div>`;
  return `<div class="sc-funnel-scr" data-lay="${lay}" style="--sb:${c[0]};--si:${c[1]};--sa:${c[2]};--so:${c[3]};--fh:${f[0]};--fb:${f[1]}"><div class="sc-funnel-sbar">9:41</div>${body}</div>`;
}

export function mount(root, { calm } = {}) {
  if (!root || root.dataset.scFunnelOn) return;
  root.dataset.scFunnelOn = '1';
  const $ = (s) => root.querySelector(s), $$ = (s) => root.querySelectorAll(s);
  const list = $('.sc-funnel-list'), live = $('.sc-funnel-live'), panel = $('.sc-funnel-panel');
  const phone = $('.sc-funnel-phone'), sheet = $('dialog'), desk = $('.sc-funnel-side');
  const slot = $('.sc-funnel-sheet-b'), undoB = $('[data-do="undo"]');
  const still = () => calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mq = matchMedia('(max-width: 859px)');
  $$('.sc-funnel-kind i').forEach((i) => { i.innerHTML = ic(i.dataset.k); });

  const fresh = (steps = SAMPLE()) => ({ steps, sel: { id: steps[1].id, v: 0 } });
  let S = fresh();
  const hist = [];
  const snap = () => JSON.stringify(S);
  const save = () => hist.push(snap());
  const idx = (id) => S.steps.findIndex((s) => s.id === id);
  const cur = () => S.sel && S.steps.find((s) => s.id === S.sel.id);
  const say = (t) => { const c = S.steps.length; live.textContent = `${NUM[c]} step${c === 1 ? '' : 's'}. ${t}`; };

  function node(s, i, len) {
    const nm = esc(K[s.k][0]), sel = S.sel && S.sel.id === s.id, sp = s.v.length > 1, prev = S.steps[i - 1];
    const via = prev && /msg|book/.test(s.k) && !/msg|book/.test(prev.k) ? '<span class="sc-funnel-via" aria-hidden="true">Zapier</span>' : '';
    const head = `<span class="sc-funnel-ico" data-k="${s.k}">${ic(s.k)}</span><span class="sc-funnel-t"><b>${i + 1}. ${nm}</b><small>${K[s.k][1]}</small></span>`;
    const pick = (v, lab) => { const on = sel && S.sel.v === v;
      return `<button class="sc-funnel-pick${on ? ' is-on' : ''}" data-act="pick" data-v="${v}" aria-pressed="${on}">${lab}<span class="sc-funnel-hl">${esc(s.v[v].h)}</span></button>`; };
    const b = (a, label, off) => `<button class="sc-funnel-a" data-act="${a}" aria-label="${label}"${off ? ' aria-disabled="true"' : ''}>${ic(a)}</button>`;
    return `<li class="sc-funnel-node${sel ? ' is-sel' : ''}" data-id="${s.id}">${via}<div class="sc-funnel-card">`
      + (sp ? `<div class="sc-funnel-head">${head}</div><div class="sc-funnel-vers">${pick(0, '<em>Version A</em>')}${pick(1, '<em>Version B</em>')}</div>`
        : pick(0, `<span class="sc-funnel-head">${head}</span>`))
      + '<div class="sc-funnel-acts">' + b('up', `Move ${nm} up`, i === 0) + b('down', `Move ${nm} down`, i === len - 1)
      + `<button class="sc-funnel-a w" data-act="split" aria-pressed="${sp}" aria-label="${sp ? `Merge ${nm} to version A` : `A/B split ${nm}`}">${ic('split')}<span aria-hidden="true">${sp ? 'Merge' : 'A/B'}</span></button>`
      + b('del', `Remove ${nm}`) + '</div></div></li>';
  }

  function render(focus, added) {
    const old = {}, anim = !still();
    if (anim) list.querySelectorAll('[data-id]').forEach((el) => { old[el.dataset.id] = el.getBoundingClientRect().top; });
    const len = S.steps.length;
    list.innerHTML = S.steps.map((s, i) => node(s, i, len)).join('');
    $('.sc-funnel-empty').hidden = len > 0;
    dis(undoB, !hist.length);
    $$('.sc-funnel-kind').forEach((b) => dis(b, len > 9));
    if (anim) list.querySelectorAll('[data-id]').forEach((el) => {
      if (el.dataset.id === added) { el.classList.add('is-new'); return; }
      const dy = (old[el.dataset.id] ?? NaN) - el.getBoundingClientRect().top;
      if (!(Math.abs(dy) >= 1)) return;
      el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ''; el.style.transform = ''; }));
    });
    if (focus) {
      const q = `[data-id="${focus.id}"] [data-act="`;
      (list.querySelector(q + focus.act + `"][data-v="${focus.v}"], ${q + focus.act}"]:not([data-v])`) || $('.sc-funnel-kind')).focus({ preventScroll: true });
    }
    renderPanel();
  }

  function renderPanel() {
    const s = cur(), set = (nm, val) => $$(`input[name="sc-funnel-${nm}"]`).forEach((r) => { r.checked = r.value === val; });
    const t = s ? K[s.k][0] + (s.v.length > 1 ? ', version ' + 'AB'[S.sel.v] : '') : 'No step picked';
    $$('.sc-funnel-now,#sc-funnel-sheet-h').forEach((e) => { e.textContent = t; });
    $$('.sc-funnel-fs').forEach((f) => { f.disabled = !s; });
    dis($('[data-do="all"]'), !s);
    $$('[data-ver]').forEach((b) => { const i = +b.dataset.ver; b.setAttribute('aria-pressed', String(!!s && i === S.sel.v)); dis(b, !s || (i === 1 && s.v.length < 2)); });
    if (!s) { phone.innerHTML = '<div class="sc-funnel-scr is-none"><p>Pick a step to design it.</p></div>'; ['lay', 'f', 'p'].forEach((nm) => set(nm, '')); $('.sc-funnel-note').textContent = 'Three layouts for any page.'; return; }
    const x = s.v[S.sel.v], fixed = s.k === 'ad' || s.k === 'msg';
    phone.innerHTML = screen(s.k, x);
    phone.querySelectorAll('[data-ed]').forEach((el) => {
      try { el.contentEditable = 'plaintext-only'; } catch (er) { el.contentEditable = 'true'; }
      el.setAttribute('role', 'textbox'); el.tabIndex = 0;
    });
    $('[data-fs="lay"]').disabled = fixed;
    $('.sc-funnel-note').textContent = fixed ? `A ${s.k === 'ad' ? 'Meta ad' : 'text message'} keeps its own shape.`
      : s.v.length > 1 ? 'Each version keeps its own layout.' : 'Use A/B on the canvas to try a version B.';
    set('lay', fixed ? '' : x.lay); set('f', x.f); set('p', x.p);
  }

  const place = () => {
    if (mq.matches) { if (panel.parentNode !== slot) slot.appendChild(panel); return; }
    if (sheet.open) sheet.close();
    if (panel.parentNode !== desk) desk.appendChild(panel);
  };
  place();
  mq.addEventListener('change', place);

  function add(k) {
    if (S.steps.length > 9) { haptic('warn'); say('This demo holds ten steps.'); return; }
    save();
    const at = S.sel ? idx(S.sel.id) + 1 : S.steps.length, s = { k, id: 's' + (++n), v: [d(k)] };
    S.steps.splice(at, 0, s);
    S.sel = { id: s.id, v: 0 };
    render(null, s.id); haptic('tap'); say(`Added ${low(k)} as step ${at + 1}.`);
    list.querySelector(`[data-id="${s.id}"]`).scrollIntoView({ block: 'nearest' });
  }

  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id, i = idx(id), s = S.steps[i], act = b.dataset.act, nm = low(s.k);
    if (off(b)) { haptic('warn'); say(`That ${nm} is already ${act === 'up' ? 'first' : 'last'}.`); return; }
    if (act === 'pick') {
      S.sel = { id, v: +b.dataset.v }; render({ id, act, v: b.dataset.v }); haptic('tap');
      if (mq.matches && !sheet.open) { sheet.showModal(); slot.scrollTop = 0; }
      return;
    }
    save();
    if (act === 'del') {
      S.steps.splice(i, 1);
      const nx = S.steps[i] || S.steps[i - 1];
      if (S.sel && S.sel.id === id) S.sel = nx ? { id: nx.id, v: 0 } : null;
      render(nx ? { id: nx.id, act } : {}); haptic('tap'); say(`Removed ${nm}.`);
    } else if (act === 'split') {
      if (s.v.length > 1) { s.v = [s.v[0]]; S.sel = { id, v: 0 }; say(`Merged ${nm} back to version A.`); }
      else { s.v.push({ ...s.v[0], lay: s.v[0].lay === 'split' ? 'stack' : 'split' }); S.sel = { id, v: 1 }; say(`Split ${nm} into A and B. Editing B.`); }
      render({ id, act }); haptic('select');
    } else {
      const j = act === 'up' ? i - 1 : i + 1, len = S.steps.length;
      [S.steps[i], S.steps[j]] = [S.steps[j], S.steps[i]];
      render({ id, act: j === 0 ? 'down' : j === len - 1 ? 'up' : act }); haptic('tick'); say(`Moved ${nm} to step ${j + 1}.`);
    }
  });

  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]'), v = e.target.closest('[data-ver]'), b = e.target.closest('[data-do]');
    if (a) { add(a.dataset.add); return; }
    if (v) { if (off(v)) { haptic('warn'); return; } S.sel.v = +v.dataset.ver; render(); haptic('tap'); return; }
    if (!b) return;
    const what = b.dataset.do;
    if (off(b)) return;
    if (what === 'close') { sheet.close(); return; }
    if (what === 'undo') { S = JSON.parse(hist.pop()); render(); say('Undone.'); }
    else if (what === 'reset') { save(); S = fresh(); render(); say('Back to the sample funnel.'); }
    else if (what === 'clear') { save(); S = { steps: [], sel: null }; if (sheet.open) sheet.close(); render(); say('Canvas cleared.'); }
    else if (what === 'all') {
      const x = cur().v[S.sel.v]; save();
      S.steps.forEach((t) => t.v.forEach((y) => { y.f = x.f; y.p = x.p; }));
      render(); haptic('done'); say('Every step now uses this style.'); return;
    }
    haptic('tap');
  });

  root.addEventListener('change', (e) => {
    const r = e.target, s = cur(); if (!s || !r.name || !r.name.startsWith('sc-funnel-')) return;
    save(); s.v[S.sel.v][r.name.slice(10)] = r.value; render(); haptic('select');
  });

  let pre = null;
  const ed = (e) => { const s = cur(); return e.target.dataset && e.target.dataset.ed && s ? [e.target, e.target.dataset.ed, s, s.v[S.sel.v]] : null; };
  phone.addEventListener('focusin', (e) => { if (ed(e)) pre = snap(); });
  phone.addEventListener('input', (e) => {
    const m = ed(e); if (!m) return;
    const [el, key, s, x] = m, max = key === 'h' ? 60 : 22;
    let t = el.textContent.replace(/\s+/g, ' ');
    if (t.length > max) el.textContent = t = t.slice(0, max);
    x[key] = t;
    const hl = key === 'h' && list.querySelector(`[data-id="${s.id}"] [data-v="${S.sel.v}"] .sc-funnel-hl`);
    if (hl) hl.textContent = t;
  });
  phone.addEventListener('focusout', (e) => {
    const m = ed(e); if (!m) return;
    const [el, key, s, x] = m;
    if (!x[key].trim()) { x[key] = el.textContent = K[s.k][key === 'h' ? 2 : 3]; render(); }
    if (pre && pre !== snap()) { hist.push(pre); dis(undoB, false); say(`Changed the ${key === 'h' ? 'headline' : 'button text'}.`); }
    pre = null;
  });
  phone.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ed(e)) { e.preventDefault(); e.target.blur(); } });
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

  render();
}
