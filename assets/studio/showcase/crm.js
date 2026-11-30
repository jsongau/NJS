// Showcase: CRM pipeline and automation. Made-up contacts only; nothing typed or moved leaves the page.
import { haptic } from '/assets/studio/haptics.js';

const K = 'sc-crm-';
const COLORS = ['#5B3FD6', '#0B7466', '#9A5B00', '#C2284A', '#2F5FC4', '#4D6B00', '#7A3AA8', '#1F6E47'];
let STAGES = [], TAGS = [], PEOPLE = [], STEPS = [];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu'];
const seed = () => PEOPLE.map(([n, src, stage, tags, note], i) => {
  const log = [[DAYS[0], 'Came in through ' + src], [DAYS[0], STEPS[0], 1]];
  for (let s = 1; s <= stage; s++) log.push([DAYS[s], STEPS[s]]);
  return { id: 'p' + i, n, src, stage, tags: [...tags].map((t) => TAGS[t]), note, log, color: COLORS[i] };
});
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ini = (n) => n.replace('.', '').split(' ').map((w) => w[0]).join('');
const on = (el, ev, fn, o) => el.addEventListener(ev, fn, o);
const MOVE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 7h11l-3-3M16 13H5l3 3"/></svg>';

export function mount(root, { calm } = {}) {
  const sec = root && (root.matches('.sc-crm') ? root : root.querySelector('.sc-crm'));
  if (!sec || sec.dataset.scCrm) return;
  sec.dataset.scCrm = '1';
  try { ({ stages: STAGES, tags: TAGS, people: PEOPLE, steps: STEPS } = JSON.parse(sec.querySelector('.sc-crm-data').textContent)); } catch (e) { return; }
  const still = !!calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (s, el = sec) => el.querySelector(s.replace(/@/g, '.' + K));
  const $$ = (s) => [...sec.querySelectorAll(s)];
  const app = $('@app'), board = $('@board'), cols = $$('.' + K + 'col'), pills = $$('[data-go]'), chips = $$('[data-tag]');
  const q = $('#sc-crm-q'), undoBtn = $('@undo'), menu = $('@menu'), toastEl = $('@toast'), dlg = $('@drawer');
  const auto = $('@auto'), rk = $('@rk'), rt = $('@rt'), stateEl = $('@state'), sw = $('@sw');
  const sel = $('@dst select'), note = $('@note textarea'), tagBox = $('@dtags');
  let people = seed(), undo = [], f = { q: '', tag: '' }, cur = 0, open = null, runT = 0, toastT = 0, menuFor = null;

  const byId = (id) => people.find((p) => p.id === id);
  const shows = (p) => (!f.tag || p.tags.includes(f.tag)) && (!f.q || p.n.toLowerCase().includes(f.q));
  const cardFor = (id) => sec.querySelector('.' + K + 'card[data-id="' + id + '"]');
  const press = (list, fn) => list.forEach((b, i) => b.setAttribute('aria-pressed', String(fn(b, i))));

  function render() {
    cols.forEach((col, s) => {
      const all = people.filter((p) => p.stage === s), vis = all.filter(shows);
      $('@list', col).innerHTML = vis.map((p) => `<li class="${K}card" data-id="${p.id}" style="--${K}a:${p.color}">` +
        `<button type="button" class="${K}open" aria-label="${esc(p.n)}, ${esc(p.tags.join(', ') || 'no tags')}. Open contact">` +
        `<span class="${K}av" aria-hidden="true">${ini(p.n)}</span><span class="${K}nm">${esc(p.n)}</span><span class="${K}sub">From ${p.src}</span>` +
        (p.tags.length ? `<span class="${K}ct">${p.tags.map((t) => '<span>' + t + '</span>').join('')}</span>` : '') +
        `</button><button type="button" class="${K}mv" aria-haspopup="menu" aria-expanded="false" aria-label="Move ${esc(p.n)} to another stage">${MOVE}</button></li>`).join('');
      $('@n', col).textContent = pills[s].lastChild.textContent = vis.length;
      col.classList.toggle(K + 'none', !vis.length);
      $('@empty', col).textContent = all.length ? 'No one in ' + STAGES[s][0] + ' matches.' : 'Nobody here yet. Drag a card here.';
    });
    undoBtn.disabled = !undo.length;
  }

  function toast(msg) {
    clearTimeout(toastT);
    toastEl.textContent = msg;
    toastEl.classList.add(K + 'on');
    toastT = setTimeout(() => toastEl.classList.remove(K + 'on'), 3400);
  }

  function setRule(s, st, word) {
    const k = 'Rule for ' + STAGES[s][0];
    if (rk.textContent !== k) {
      rk.textContent = k;
      if (still) rt.textContent = STAGES[s][1];
      else { rt.classList.add(K + 'fade'); setTimeout(() => { rt.textContent = STAGES[s][1]; rt.classList.remove(K + 'fade'); }, 160); }
    }
    stateEl.dataset.s = st; sw.textContent = word;
  }
  const stopRun = () => { clearTimeout(runT); auto.classList.remove(K + 'go', K + 'ok'); };

  function runRule(p, s) {
    stopRun();
    setRule(s, 'run', 'Running');
    void auto.offsetWidth;
    auto.classList.add(K + 'go');
    runT = setTimeout(() => {
      auto.classList.replace(K + 'go', K + 'ok');
      setRule(s, 'done', 'Done');
      const msg = STAGES[s][2].replace('{n}', p.n);
      p.log.push(['Today', msg, 1]);
      if (open === p) fillDrawer(p);
      toast(msg);
      haptic('done');
    }, still ? 300 : 1350);
  }

  function scrollToStage(i, smooth = true) {
    i = Math.max(0, Math.min(4, i));
    if (board.scrollWidth > board.clientWidth + 2) board.scrollTo({ left: cols[i].offsetLeft - cols[0].offsetLeft, behavior: smooth && !still ? 'smooth' : 'auto' });
  }

  function move(p, to, how) {
    if (p.stage === to) return;
    const idx = people.indexOf(p);
    undo.push({ p, from: p.stage, idx, len: p.log.length });
    if (undo.length > 20) undo.shift();
    people.splice(idx, 1); p.stage = to; people.push(p);
    p.log.push(['Today', 'Moved to ' + STAGES[to][0]]);
    render();
    haptic('select');
    const c = cardFor(p.id);
    if (c && !still) c.classList.add(K + 'new');
    if (c && how === 'menu') $('@open', c).focus({ preventScroll: true });
    if (how !== 'drag') scrollToStage(to);
    if (!c && (f.q || f.tag)) toast(p.n + ' moved to ' + STAGES[to][0] + '. The filter hides the card.');
    if (open === p) fillDrawer(p);
    runRule(p, to);
  }

  on(undoBtn, 'click', () => {
    const u = undo.pop();
    if (!u) return;
    const { p } = u;
    stopRun();
    people.splice(people.indexOf(p), 1); people.splice(u.idx, 0, p);
    p.stage = u.from; p.log.length = u.len;
    setRule(u.from, 'idle', 'Ready');
    render(); scrollToStage(u.from);
    if (open === p) fillDrawer(p);
    toast('Moved ' + p.n + ' back to ' + STAGES[u.from][0]);
    haptic('tap');
  });

  on($('@reset'), 'click', () => {
    stopRun(); closeMenu();
    people = seed(); undo = []; f = { q: '', tag: '' }; q.value = '';
    press(chips, (b) => !b.dataset.tag);
    setRule(2, 'idle', 'Ready');
    render(); scrollToStage(0, false);
    toast('Back to the starting pipeline');
    haptic('tap');
  });

  // Filters
  on(q, 'input', () => { f.q = q.value.trim().toLowerCase(); render(); });
  on(q, 'keydown', (e) => { if (e.key === 'Enter') q.blur(); });
  chips.forEach((b) => on(b, 'click', () => { f.tag = b.dataset.tag; press(chips, (x) => x === b); render(); haptic('select'); }));

  // Stage switcher, kept in step with the scroll position
  pills.forEach((b, i) => on(b, 'click', () => { scrollToStage(i); haptic('tap'); }));
  let raf = 0;
  on(board, 'scroll', () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const i = Math.max(0, Math.min(4, Math.round(board.scrollLeft / (cols[1].offsetLeft - cols[0].offsetLeft || 1))));
      if (i !== cur) { cur = i; press(pills, (b, j) => j === i); }
    });
  }, { passive: true });

  // Move to menu
  function closeMenu(back) {
    if (menu.hidden) return;
    menu.hidden = true;
    const c = menuFor && cardFor(menuFor.id), mv = c && $('@mv', c);
    if (mv) { mv.setAttribute('aria-expanded', 'false'); if (back) mv.focus({ preventScroll: true }); }
    menuFor = null;
  }
  function placeMenu(btn) {
    const a = app.getBoundingClientRect(), r = btn.getBoundingClientRect(), b = board.getBoundingClientRect(), mh = menu.offsetHeight, mw = menu.offsetWidth;
    if (r.right < b.left + 20 || r.left > b.right - 20) return closeMenu();
    let top = r.bottom - a.top + 4;
    if ((top + mh > a.height - 8 || r.bottom + mh + 12 > innerHeight) && r.top - mh - 12 > 0) top = Math.max(8, r.top - a.top - mh - 4);
    menu.style.top = top + 'px';
    menu.style.left = Math.max(8, Math.min(a.width - mw - 8, r.right - a.left - mw)) + 'px';
  }
  function openMenu(btn, p) {
    menuFor = p;
    menu.innerHTML = '<p aria-hidden="true">Move to</p>' + STAGES.map((s, i) => i === p.stage ? '' :
      `<button type="button" role="menuitem" data-to="${i}" style="--${K}k:var(--${K}c${i})">${s[0]}</button>`).join('');
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    placeMenu(btn);
    menu.querySelector('button').focus({ preventScroll: true });
  }
  on(menu, 'click', (e) => {
    const b = e.target.closest('[data-to]'), p = menuFor;
    if (b && p) { closeMenu(); move(p, +b.dataset.to, 'menu'); }
  });
  on(menu, 'keydown', (e) => {
    const items = [...menu.querySelectorAll('button')], i = items.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) { e.preventDefault(); items[(i + d + items.length) % items.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'Tab') closeMenu();
  });
  on(document, 'pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('.' + K + 'mv')) closeMenu(); });
  on(board, 'scroll', () => { const c = !menu.hidden && menuFor && cardFor(menuFor.id); if (c) placeMenu($('@mv', c)); }, { passive: true, capture: true });

  // Contact drawer
  function fillDrawer(p) {
    const av = $('@dav');
    av.textContent = ini(p.n); av.style.setProperty('--' + K + 'a', p.color);
    $('#sc-crm-dn').textContent = p.n;
    $('@dsrc').textContent = 'Came in through ' + p.src;
    sel.innerHTML = STAGES.map((s, i) => `<option value="${i}"${i === p.stage ? ' selected' : ''}>${s[0]}</option>`).join('');
    tagBox.innerHTML = TAGS.map((t) => `<button type="button" data-dt="${t}" aria-pressed="${p.tags.includes(t)}">${t}</button>`).join('');
    $('@tline').innerHTML = p.log.slice().reverse().map(([d, t, a]) => `<li${a ? ` class="${K}auto-ev"` : ''}><time>${d}${a ? ' · automation' : ''}</time>${esc(t)}</li>`).join('');
  }
  function openDrawer(p) {
    open = p; fillDrawer(p); note.value = p.note;
    dlg.showModal();
    haptic('tap');
  }
  on($('@x'), 'click', () => dlg.close());
  on(dlg, 'click', (e) => { if (e.target === dlg) dlg.close(); });
  on(dlg, 'close', () => { const c = open && cardFor(open.id); open = null; if (c) $('@open', c).focus({ preventScroll: true }); });
  on(sel, 'change', () => open && move(open, +sel.value, 'drawer'));
  on(tagBox, 'click', (e) => {
    const b = e.target.closest('[data-dt]');
    if (!b || !open) return;
    const t = b.dataset.dt, has = open.tags.includes(t);
    open.tags = TAGS.filter((x) => x === t ? !has : open.tags.includes(x));
    b.setAttribute('aria-pressed', String(!has));
    render(); haptic('tap');
  });
  on(note, 'input', () => { if (open) open.note = note.value; });

  // Drag: a mouse drags after a small move; touch drags after a short press and hold
  let st = null, drag = null, edgeT = 0, eat = false;
  const lit = (s) => [cols, pills].forEach((l) => l.forEach((el, i) => el.classList.toggle(K + 'over', i === s)));
  function begin() {
    const c = cardFor(st.id), r = c.getBoundingClientRect(), g = c.cloneNode(true), p = byId(st.id);
    closeMenu();
    g.classList.add(K + 'ghost'); g.removeAttribute('data-id'); g.setAttribute('aria-hidden', 'true');
    g.style.width = r.width + 'px';
    document.body.appendChild(g);
    c.classList.add(K + 'lift');
    drag = { p, c, g, dx: st.x - r.left, dy: st.y - r.top, over: p.stage };
    try { st.btn.setPointerCapture(st.pid); } catch (e) { /* fine */ }
    place(st.x, st.y);
    haptic('tick');
  }
  function place(x, y) {
    drag.g.style.transform = `translate(${x - drag.dx}px,${y - drag.dy}px)` + (still ? '' : ' rotate(2deg)');
    const el = document.elementFromPoint(x, y), t = el && el.closest('[data-stage], [data-go]');
    const s = t && sec.contains(t) ? +(t.dataset.stage ?? t.dataset.go) : null;
    if (s !== drag.over) { drag.over = s; lit(s); if (s !== null) haptic('tick'); }
    const b = board.getBoundingClientRect();
    const dir = board.scrollWidth <= board.clientWidth + 2 ? 0 : x < b.left + 30 ? -1 : x > b.right - 30 ? 1 : 0;
    if (dir && !edgeT) { const go = () => scrollToStage(cur + dir); go(); edgeT = setInterval(go, 700); }
    if (!dir && edgeT) { clearInterval(edgeT); edgeT = 0; }
  }
  function end(drop) {
    clearTimeout(st && st.t);
    if (drag) {
      const { p, over, g, c } = drag;
      clearInterval(edgeT); edgeT = 0; g.remove(); c.classList.remove(K + 'lift'); lit(-1);
      drag = null; eat = true; setTimeout(() => { eat = false; }, 60);
      if (drop && over != null && over !== p.stage) move(p, over, 'drag');
    }
    st = null;
  }
  on(board, 'pointerdown', (e) => {
    const btn = e.target.closest('.' + K + 'open');
    if (!btn || e.button > 0 || drag) return;
    st = { id: btn.parentNode.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, btn, touch: e.pointerType !== 'mouse' };
    if (st.touch) st.t = setTimeout(() => st && begin(), 320);
  });
  on(window, 'pointermove', (e) => {
    if (!st || e.pointerId !== st.pid) return;
    if (drag) return place(e.clientX, e.clientY);
    const d = Math.hypot(e.clientX - st.x, e.clientY - st.y);
    if (st.touch ? d > 8 : false) end(false); else if (!st.touch && d > 5) begin();
  });
  on(window, 'pointerup', (e) => { if (st && e.pointerId === st.pid) end(true); });
  on(window, 'pointercancel', (e) => { if (st && e.pointerId === st.pid) end(false); });
  on(window, 'keydown', (e) => { if (drag && e.key === 'Escape') end(false); });
  on(board, 'touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });
  on(board, 'contextmenu', (e) => { if (e.target.closest('.' + K + 'card')) e.preventDefault(); });

  on(board, 'click', (e) => {
    const mv = e.target.closest('.' + K + 'mv'), ob = e.target.closest('.' + K + 'open');
    if (eat) return e.preventDefault();
    const p = (mv || ob) && byId(e.target.closest('.' + K + 'card').dataset.id);
    if (!p) return;
    if (!mv) return openDrawer(p);
    if (menuFor === p) return closeMenu(true);
    closeMenu(); openMenu(mv, p); haptic('tap');
  });

  render();
}
