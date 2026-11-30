// Showcase: client portal builder for a made-up business. State lives only in memory: nothing is stored or sent.
import { haptic } from '../haptics.js';

const P = 'sc-portal-';
const ICON = {
  welcome: 'M3 11l9-7 9 7v9H3z M9 20v-6h6v6',
  bookings: 'M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5',
  invoices: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6',
  messages: 'M4 5h16v11H9l-5 4z',
  files: 'M6 3h8l4 4v14H6z M14 3v4h4',
  course: 'M3 7l9-4 9 4-9 4z M7 9v5c0 2 10 2 10 0V9',
  progress: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2'
};
const START = () => ({ biz: 'yoga', order: Object.keys(ICON), on: ['welcome', 'bookings', 'invoices', 'messages', 'course'], theme: 'clean', color: 0 });
const DEV = { phone: [360, 740, 10, 10], desk: [1100, 700, 6, 28] };

const svg = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[id]}"/></svg>`;
let BLOCKS = {}, BIZ = {}, COLORS = []; // read from the markup on mount

function onInk(hex) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  return (1.05 / (L + 0.05)) >= ((L + 0.05) / 0.05) ? '#fff' : '#15171A';
}

function card(id, b) {
  const t = `<div class="${P}ct">${svg(id)}${BLOCKS[id]}</div>`;
  const li = (a, m, x, z = '') => `<div class="${P}li">${a}<span>${m}<small>${x}</small></span>${z}</div>`;
  if (id === 'welcome') return `<div class="${P}card ${P}w"><p class="${P}hi">Welcome back, ${b.who}</p><p class="${P}mu">Your next visit is ${b.s[0][0]} at ${b.s[0][1]}.</p><span class="${P}cta">${b.go}</span></div>`;
  if (id === 'bookings') return `<div class="${P}card">${t}${b.s.map((s) => li(`<span class="${P}day">${s[0]}</span>`, s[2], s[1], `<span class="${P}pill">Change</span>`)).join('')}</div>`;
  if (id === 'invoices') return `<div class="${P}card">${t}${[['3', 'Dec 1', 'Due Dec 12', ''], ['2', 'Nov 1', 'Paid', P + 'ok']].map((v) => li(`<span class="${P}ico">INV</span>`, 'Invoice 014' + v[0], 'Sent ' + v[1], `<span class="${P}pill ${v[3]}">${v[2]}</span>`)).join('')}</div>`;
  if (id === 'messages') return `<div class="${P}card">${t}<p class="${P}msg"><small>${b.n}</small>${b.m[0]}</p><p class="${P}msg ${P}me"><small>You</small>${b.m[1]}</p></div>`;
  if (id === 'files') return `<div class="${P}card">${t}${b.f.map((f) => li(`<span class="${P}ico">PDF</span>`, f, 'Shared with you')).join('')}</div>`;
  if (id === 'course') return `<div class="${P}card">${t}<b>${b.c}</b><div class="${P}track"><i></i></div>${b.l.map((l, i) => `<div class="${P}mod${i < 2 ? ' ' + P + 'dn' : ''}"><i></i>${l}</div>`).join('')}<p class="${P}mu">Lesson 3 of 8</p></div>`;
  return `<div class="${P}card">${t}<p class="${P}mu">${b.p}, last six weeks</p><div class="${P}bars">${[2, 3, 2, 4, 3, 4].map((h, i) => `<span><i style="height:${h * 18}px"></i>W${i + 1}</span>`).join('')}</div></div>`;
}

export function mount(root, { calm } = {}) {
  const app = root && (root.matches('[data-sc-portal]') ? root : root.querySelector('[data-sc-portal]'));
  if (!app || app.dataset.scMounted) return;
  app.dataset.scMounted = '1';
  const still = () => calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => app.querySelector(s);
  const $$ = (s) => [...app.querySelectorAll(s)];
  const list = $('[data-list]'), screen = $('[data-screen]'), frame = $('[data-frame]'), clip = $('[data-clip]');
  const stage = $('[data-stage]'), live = $('[data-live]'), undoBtn = $('[data-undo]'), save = $('[data-save]');
  const count = $('[data-count]'), cname = $('[data-cname]');
  let st = START(), past = [], dev = 'phone', saveT = 0;
  const say = (t) => { live.textContent = ''; requestAnimationFrame(() => { live.textContent = t; }); };
  const snap = () => JSON.stringify(st);

  BIZ = JSON.parse($('[data-biz-json]').textContent);
  COLORS = $$('[name="sc-portal-color"]').map((i) => [i.getAttribute('aria-label'), i.nextElementSibling.style.getPropertyValue('--c')]);
  const rows = {};
  $$('.' + P + 'row').forEach((li) => { rows[li.dataset.id] = li; BLOCKS[li.dataset.id] = li.querySelector('b').textContent; });

  // FLIP: a row starts where it was and glides to its new place.
  const slide = (r, was) => {
    const d = was - r.offsetTop; if (!d || still()) return;
    r.style.transition = 'none'; r.style.transform = `translateY(${d}px)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { r.style.transition = 'transform var(--t-move) var(--ease-out)'; r.style.transform = ''; }));
  };
  function placeRows(skip) {
    const was = {};
    st.order.forEach((id) => { was[id] = rows[id].offsetTop; });
    if (!skip) st.order.forEach((id) => list.appendChild(rows[id]));
    st.order.forEach((id, i) => {
      rows[id].querySelector('[data-up]').disabled = !i;
      rows[id].querySelector('[data-dn]').disabled = i === st.order.length - 1;
      if (id !== skip) slide(rows[id], was[id]);
    });
  }

  function paint() {
    const b = BIZ[st.biz], on = st.order.filter((id) => st.on.includes(id)), [, hex] = COLORS[st.color];
    Object.keys(rows).forEach((id) => rows[id].querySelector('.' + P + 'tog').setAttribute('aria-pressed', String(st.on.includes(id))));
    $$('[data-r]').forEach((li) => li.classList.toggle(P + 'off', !st.on.includes(li.dataset.r)));
    count.textContent = on.length === 1 ? '1 block' : on.length + ' blocks';
    cname.textContent = COLORS[st.color][0];
    app.querySelector(`[name="sc-portal-biz"][value="${st.biz}"]`).checked = true;
    app.querySelector(`[name="sc-portal-theme"][value="${st.theme}"]`).checked = true;
    app.querySelector(`[name="sc-portal-color"][value="${st.color}"]`).checked = true;
    undoBtn.disabled = !past.length;
    screen.dataset.theme = st.theme; screen.dataset.dev = dev;
    screen.style.setProperty('--pa', hex); screen.style.setProperty('--po', onInk(hex));
    const links = [['welcome', 'Home'], ...on.filter((id) => id !== 'welcome').map((id) => [id, BLOCKS[id]])], ln = (l) => l.map(([id, n]) => `<span>${svg(id)}${n}</span>`).join('');
    const y = screen.scrollTop;
    screen.innerHTML = `<div class="${P}top"><span class="${P}logo">${b.n[0]}</span><span class="${P}bn">${b.n}</span><span class="${P}tag">Made up</span><span class="${P}av"></span></div>`
      + `<div class="${P}body"><div class="${P}side">${ln(links)}</div>`
      + `<div class="${P}main">${on.length ? on.map((id) => card(id, b)).join('') : `<div class="${P}empty"><b>This portal is empty</b><span>Turn on a block to add it here.</span></div>`}</div></div>`
      + `<div class="${P}nav">${ln(links.slice(0, 4))}</div>`;
    if (still()) screen.querySelectorAll('.' + P + 'card').forEach((c) => { c.style.animation = 'none'; });
    screen.scrollTop = y;
  }

  function changed(quiet) {
    paint();
    if (quiet) return;
    [save, count].forEach((el) => { el.classList.remove(P + 'busy'); void el.offsetWidth; el.classList.add(P + 'busy'); });
    clearTimeout(saveT); saveT = setTimeout(() => [save, count].forEach((el) => el.classList.remove(P + 'busy')), 800);
  }
  const commit = () => { past.push(snap()); if (past.length > 40) past.shift(); };

  function fit() {
    const [lw, lh, b, top] = DEV[dev];
    const W = stage.clientWidth - 24, H = stage.clientHeight - 24;
    const s = Math.max(0.1, Math.min((W - 2 * b) / lw, (H - b - top) / lh));
    clip.style.width = Math.round(lw * s) + 'px'; clip.style.height = Math.round(lh * s) + 'px';
    screen.style.width = lw + 'px'; screen.style.height = lh + 'px'; screen.style.transform = `scale(${s})`;
  }

  function move(id, by, why) {
    const i = st.order.indexOf(id), j = i + by;
    if (j < 0 || j >= st.order.length) return false;
    const other = rows[st.order[j]];
    st.order.splice(i, 1); st.order.splice(j, 0, id);
    if (why === 'drag') {
      // Move the neighbour, never the dragged row: moving it would drop its pointer capture.
      const was = other.offsetTop;
      list.insertBefore(other, by > 0 ? rows[id] : rows[id].nextSibling);
      placeRows(id); slide(other, was);
    } else placeRows();
    haptic('tick');
    return true;
  }

  list.addEventListener('click', (e) => {
    const row = e.target.closest('.' + P + 'row'); if (!row) return;
    const id = row.dataset.id, name = BLOCKS[id];
    if (e.target.closest('.' + P + 'tog')) {
      commit();
      const has = st.on.includes(id);
      st.on = has ? st.on.filter((x) => x !== id) : [...st.on, id];
      haptic('tap'); changed(); say(name + (has ? ' hidden.' : ' shown.'));
      return;
    }
    const mv = e.target.closest('[data-up], [data-dn]'); if (!mv || mv.disabled) return;
    const up = mv.hasAttribute('data-up');
    commit();
    if (move(id, up ? -1 : 1)) {
      const again = row.querySelector(up ? '[data-up]' : '[data-dn]');
      (again.disabled ? row.querySelector(up ? '[data-dn]' : '[data-up]') : again).focus();
      changed(); say(`${name} moved to ${st.order.indexOf(id) + 1} of ${st.order.length}.`);
    } else past.pop();
  });

  // Drag by the grip: mouse, pen and touch through pointer events.
  let drag = null;
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('.' + P + 'grip'); if (!grip || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault();
    const row = grip.parentElement;
    grip.setPointerCapture(e.pointerId);
    drag = { row, id: row.dataset.id, y0: e.clientY, y: e.clientY, before: snap(), moved: false, raf: 0 };
    row.classList.add(P + 'drag');
    haptic('tap');
    const loop = () => { // scroll near the screen edge
      if (!drag) return;
      if (drag.y < 70) scrollBy(0, -8); else if (drag.y > innerHeight - 70) scrollBy(0, 8);
      drag.raf = requestAnimationFrame(loop);
    };
    drag.raf = requestAnimationFrame(loop);
  });
  list.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.y = e.clientY;
    const { row, id } = drag;
    let dy = e.clientY - drag.y0;
    const mid = row.offsetTop + row.offsetHeight / 2 + dy;
    const nb = dy > 0 ? row.nextElementSibling : row.previousElementSibling;
    if (nb && (dy > 0 ? mid > nb.offsetTop + nb.offsetHeight / 2 : mid < nb.offsetTop + nb.offsetHeight / 2)) {
      const top = row.offsetTop;
      if (move(id, dy > 0 ? 1 : -1, 'drag')) { drag.moved = true; drag.y0 += row.offsetTop - top; dy = e.clientY - drag.y0; changed(true); }
    }
    row.style.transform = `translateY(${dy}px)`;
  });
  const drop = () => {
    if (!drag) return;
    const { row, id, moved, before } = drag;
    cancelAnimationFrame(drag.raf); drag = null;
    row.classList.remove(P + 'drag');
    row.style.transition = still() ? 'none' : 'transform var(--t-quick) var(--ease-out)'; row.style.transform = '';
    if (moved) { past.push(before); changed(); say(`${BLOCKS[id]} moved to ${st.order.indexOf(id) + 1} of ${st.order.length}.`); }
  };
  list.addEventListener('pointerup', drop);
  list.addEventListener('pointercancel', drop);
  list.addEventListener('lostpointercapture', drop);

  app.addEventListener('change', (e) => {
    const t = e.target, k = t.name && t.name.replace('sc-portal-', '');
    if (!['biz', 'theme', 'color'].includes(k)) return;
    commit();
    st[k] = k === 'color' ? +t.value : t.value;
    haptic('select'); changed();
    say(k === 'biz' ? BIZ[st.biz].n + ', a made-up business.' : k === 'theme' ? t.value[0].toUpperCase() + t.value.slice(1) + ' theme.' : COLORS[st.color][0] + '.');
  });

  function undo() {
    if (!past.length) return;
    st = JSON.parse(past.pop()); placeRows(); haptic('tap'); changed(); say('Undone.');
  }
  undoBtn.addEventListener('click', undo);
  $('[data-reset]').addEventListener('click', () => {
    if (snap() === JSON.stringify(START())) return say('Already at the start.');
    commit(); st = START(); placeRows(); haptic('tap'); changed(); say('Back to the start. Undo brings your version back.');
  });
  app.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); undo(); }
  });

  // Phone or desktop preview: the frame fades, swaps and fits; the stage keeps its size.
  const devBtns = $$('[data-dev]').filter((b) => b.tagName === 'BUTTON');
  function setDev(d, user) {
    if (d === dev) return;
    devBtns.forEach((b) => { const on = b.dataset.dev === d; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    const go = () => { dev = d; frame.dataset.dev = d; fit(); paint(); frame.classList.remove(P + 'swap'); };
    if (still()) go(); else { frame.classList.add(P + 'swap'); setTimeout(go, 160); }
    if (user) { haptic('select'); say(d === 'desk' ? 'Desktop preview.' : 'Phone preview.'); }
  }
  devBtns.forEach((b, i) => {
    b.tabIndex = i ? -1 : 0;
    b.addEventListener('click', () => setDev(b.dataset.dev, true));
    b.addEventListener('keydown', (e) => {
      if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return;
      e.preventDefault(); const n = devBtns[(i + 1) % 2]; n.focus(); setDev(n.dataset.dev, true);
    });
  });

  // Tabs on narrow screens; both panes show side by side on wide ones.
  const tabs = $$('[role="tab"]'), panes = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  const narrow = matchMedia('(max-width: 899px)');
  let tab = 0;
  function setTab(i, user) {
    tab = i;
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
    panes.forEach((p, n) => { p.hidden = narrow.matches && n !== i; });
    if (user) haptic('tap');
    if (i === 1 || !narrow.matches) fit();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setTab(i, true));
    t.addEventListener('keydown', (e) => {
      if (!/Arrow(Left|Right)|Home|End/.test(e.key)) return;
      e.preventDefault(); const n = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : (i + 1) % 2; tabs[n].focus(); setTab(n, true);
    });
  });
  const sync = () => { panes.forEach((p) => (narrow.matches ? p.setAttribute('role', 'tabpanel') : p.removeAttribute('role'))); setTab(tab); };
  narrow.addEventListener('change', sync);
  new ResizeObserver(() => fit()).observe(stage);

  placeRows(); sync(); paint(); fit();
}
