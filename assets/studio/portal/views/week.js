// Coach portal: Week and Month. The week is a grid from 5 AM to midnight. Under 700px it shows one day at a time
// with a strip of seven day buttons and a sideways swipe between days; from 700px it shows all seven.
// Touch never acts on touch down and never takes over scrolling: a tap on empty space opens the Add block sheet,
// a tap on a block opens its Change or Remove sheet, and painting needs a press and hold first (then drag).
// A mouse still paints by dragging straight away. Every change can be undone from the toast.
// Sleep is drawn from the profile. Month shows a ring per day: homework done.
// A coach sees the same screen for the client they picked, read only; so does a client whose coaching has ended.
import * as D from '../derive.js';
import { $, $$, esc, fmtT } from '../util.js';
import { KIND, BLOCK, PAINT } from './icons.js';
import { openSheet } from '../modal.js';
import { HOLD_MS, moved, swipeDay, clampDay, snap30, paintSpan, spanError } from '../gesture.js';

const START = 5 * 60, END = 24 * 60;

export function mount(root, ctx) {
  root.innerHTML = `
    <div class="pt-wk-top">
      <h2 class="pt-h1" data-wk-h>My week</h2>
      <span class="pt-seg pt-wk-seg" role="group" aria-label="Show">
        <button type="button" data-range="week" aria-pressed="true">Week</button>
        <button type="button" data-range="month" aria-pressed="false">Month</button>
      </span>
    </div>
    <div data-week-pane>
      <div class="pt-card pt-paint">
        <p class="pt-muted" data-paint-how></p>
        <div class="pt-chips" data-kinds role="group" aria-label="Kind of block"></div>
        <button type="button" class="pt-btn pt-ghost pt-wk-add" data-wk-add>Add a block</button>
      </div>
      <div class="pt-wk-strip" data-wk-strip role="group" aria-label="Day"></div>
      <p class="pt-wk-line num" data-wk-line></p>
      <div class="pt-card pt-wk-card">
        <div class="pt-wk" data-wk></div>
      </div>
      <p class="sr" role="status" data-wk-say></p>
    </div>
    <div data-month-pane hidden>
      <div class="pt-card" style="padding:16px">
        <div class="pt-sec-h" style="margin-top:0"><h3 class="pt-h2" data-month-name></h3><span class="pt-muted" style="font-size:13px">Each ring is that day's homework</span></div>
        <div class="pt-mhead" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
        <div class="pt-month" data-month></div>
      </div>
    </div>`;
  const q = (s) => $(s, root);
  const S = () => ctx.S;
  const wk = q('[data-wk]');
  const narrow = matchMedia('(max-width: 699.98px)');
  const locked = () => ctx.readOnly || ctx.frozen;
  // One hour is 44px tall at every width, so an hour block is close to a full touch target.
  const hh = 44, px = hh / 60;

  q('[data-kinds]').innerHTML = PAINT.map((k) => `<button type="button" class="pt-chip pt-chip-k" style="--c:${BLOCK[k].c}" data-paint="${k}" aria-pressed="${k === ctx.ui.paint}"><span class="pt-chip-ic">${BLOCK[k].ic}</span>${BLOCK[k].name}</button>`).join('');
  q('[data-kinds]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-paint]'); if (!b) return;
    ctx.ui.paint = b.dataset.paint; ctx.haptic('tap');
    $$('[data-paint]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  $$('[data-range]', root).forEach((b) => b.addEventListener('click', () => { ctx.ui.range = b.dataset.range; ctx.haptic('tap'); draw(); }));
  const redrawOnWidth = () => { if (ctx.view === 'week' && ctx.S.ready && ctx.ui.range === 'week') drawWeek(); };
  if (narrow.addEventListener) narrow.addEventListener('change', redrawOnWidth); else narrow.addListener?.(redrawOnWidth);

  // A block's start and end in minutes. An end at or before the start means it runs past midnight.
  const span = (b) => { const s = D.toMin(b.start_time); let e = D.toMin(b.end_time); if (e <= s) e += 1440; return [s, e]; };
  const nameOf = (b) => (BLOCK[b.kind] || BLOCK.busy).name;
  const dayOfBlock = (b) => b.weekday ?? D.weekday(b.on_date);
  function nightSegs() {
    const p = S().profile; if (!p.sleep_at || !p.wake_at) return [];
    const s = D.toMin(p.sleep_at), w = D.toMin(p.wake_at), segs = [];
    if (s > w) { if (w > START) segs.push([START, w, 'Asleep']); segs.push([Math.max(s, START), END, 'Bedtime']); } else segs.push([Math.max(s, START), Math.min(w, END), 'Asleep']);
    return segs.filter(([a, b]) => b > a);
  }
  const say = (msg) => { q('[data-wk-say]').textContent = msg; };

  function draw() {
    const p = S().profile, ro = ctx.readOnly;
    q('[data-wk-h]').textContent = ro ? `${p.display_name}'s week` : 'My week';
    q('[data-paint-how]').innerHTML = ro ? `What ${esc(p.display_name)} has blocked out. Only they can change it.`
      : ctx.frozen ? 'What you had blocked out. It stays here for you to look back on.'
      : 'Tap an hour to block it out, or press and hold, then drag. Tap a block to change it. Sleep hours come from <b>Me</b>.';
    q('[data-kinds]').hidden = locked(); q('[data-wk-add]').hidden = locked();
    $$('[data-range]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.range === ctx.ui.range)));
    q('[data-week-pane]').hidden = ctx.ui.range !== 'week'; q('[data-month-pane]').hidden = ctx.ui.range !== 'month';
    if (ctx.ui.range === 'month') drawMonth(); else drawWeek();
  }
  function drawWeek() {
    const t = ctx.today, mon = D.monday(t), wdT = D.weekday(t), nights = nightSegs(), ro = locked();
    if (ctx.ui.day == null) ctx.ui.day = wdT;
    const sel = ctx.ui.day;
    const H = (END - START) * px;
    const dots = (due) => `<span class="pt-hd">${due.slice(0, 5).map((a) => `<i style="--k:${(KIND[a.kind] || KIND.habit).c}" title="${esc(a.title)}"></i>`).join('')}</span>`;
    // The strip of seven day buttons (phones). Today is marked; the dots are that day's homework.
    q('[data-wk-strip]').innerHTML = D.DAY.map((name, i) => { const d = D.addDays(mon, i), due = D.dueOn(S().assignments, d);
      return `<button type="button" class="pt-wk-day ${i === wdT ? 'pt-today' : ''}" data-wk-day="${i}" aria-pressed="${i === sel}" aria-label="${D.parseDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}${i === wdT ? ', today' : ''}, ${due.length} thing${due.length === 1 ? '' : 's'}"><span>${name[0]}</span><b>${D.parseDate(d).getDate()}</b>${dots(due)}</button>`; }).join('');
    const selDate = D.addDays(mon, sel), selDue = D.dueOn(S().assignments, selDate).length;
    q('[data-wk-line]').textContent = `${D.parseDate(selDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}${sel === wdT ? ' \u00b7 today' : ''} \u00b7 ${selDue} thing${selDue === 1 ? '' : 's'}`;

    let html = '<div class="pt-wk-corner"></div>';
    for (let i = 0; i < 7; i++) {
      const d = D.addDays(mon, i), due = D.dueOn(S().assignments, d);
      html += `<div class="pt-wk-h ${i === wdT ? 'pt-today' : ''}">${D.DAY[i]}<b>${D.parseDate(d).getDate()}</b>${dots(due)}</div>`;
    }
    html += `<div class="pt-hours" style="height:${H}px" aria-hidden="true">${Array.from({ length: (END - START) / 60 }, (_, i) => (i ? `<span style="top:${i * hh}px">${fmtT(START + i * 60).replace(' ', '')}</span>` : '')).join('')}</div>`;
    const mine = S().blocks.filter((b) => b.kind !== 'sleep');
    for (let i = 0; i < 7; i++) {
      const d = D.addDays(mon, i);
      html += `<div class="pt-col ${i === wdT ? 'pt-today' : ''} ${i === sel ? 'pt-sel' : ''} ${ro ? 'pt-ro-col' : ''}" style="--hh:${hh}px;height:${H}px" data-col="${i}">`;
      nights.forEach(([a, b, label]) => { html += `<div class="pt-night" style="top:${(a - START) * px}px;height:${(b - a) * px}px"><span>${label}</span></div>`; });
      mine.filter((b) => b.weekday === i || b.on_date === d).forEach((b) => {
        const [bs, be] = span(b), s = Math.max(bs, START), e = Math.min(be, END); if (e <= s) return;
        const h = Math.max(22, (e - s) * px), label = `${b.note ? b.note + ', ' : ''}${nameOf(b)}, ${D.DAY[i]} ${fmtT(bs)} to ${fmtT(be)}`;
        // A block under 44px tall keeps its true size and grows its hit area instead (.pt-short::after).
        // Under 44px: the short name on one line. From 44px: the name and the time (in seven columns the time needs 88px).
        const K = BLOCK[b.kind] || BLOCK.busy, size = h < 44 ? 'pt-short' : h < 88 ? 'pt-mid' : '';
        html += `<button type="button" class="pt-blk ${size}" style="--bc:${K.c};top:${(s - START) * px}px;height:${h}px" data-blk="${b.id}" ${ro ? 'disabled' : ''} aria-label="${esc(label)}${ro ? '' : '. Change or remove.'}"><span class="pt-blk-t">${h < 44 ? K.short || K.name : b.note ? esc(b.note) : K.name}</span>${h < 44 ? '' : `<small>${fmtT(bs)} to ${fmtT(be)}</small>`}</button>`;
      });
      if (!mine.length && !ro && i === sel) html += `<div class="pt-wk-hint" style="top:${(9 * 60 - START) * px}px;height:${60 * px}px">Tap any hour to block it out</div>`;
      if (i === wdT) { const n = new Date(), m = n.getHours() * 60 + n.getMinutes(); if (m > START && m < END) html += `<div class="pt-now" style="top:${(m - START) * px}px"></div>`; }
      html += '</div>';
    }
    wk.innerHTML = html;
  }
  function drawMonth() {
    const t = ctx.today, C = 2 * Math.PI * 15;
    q('[data-month-name]').textContent = D.parseDate(t).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    q('[data-month]').innerHTML = D.monthDays(S().assignments, S().logs, t).map((d) => `<div class="pt-mday ${d.out ? 'pt-out' : ''} ${d.today ? 'pt-today' : ''}" role="img" aria-label="${D.parseDate(d.date).toDateString()}: ${d.done} of ${d.due} done">
      <svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15" stroke="var(--surface-2)"/><circle cx="17" cy="17" r="15" stroke="${d.p === 1 ? 'var(--k-habit)' : 'var(--signal)'}" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - d.p)}"/></svg>${D.parseDate(d.date).getDate()}</div>`).join('');
  }

  /* ---------- One day at a time (phones) ---------- */
  function showDay(i, dir = 0) {
    if (i === ctx.ui.day) return;
    ctx.ui.day = i; ctx.haptic('tick'); drawWeek();
    if (dir && !ctx.calm) { const card = q('.pt-wk-card'); card.classList.remove('pt-slide-l', 'pt-slide-r'); void card.offsetWidth; card.classList.add(dir > 0 ? 'pt-slide-l' : 'pt-slide-r'); }
    say(q('[data-wk-line]').textContent);
  }
  q('[data-wk-strip]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wk-day]'); if (!b) return;
    const i = Number(b.dataset.wkDay); showDay(i, Math.sign(i - ctx.ui.day));
    q(`[data-wk-day="${i}"]`)?.focus({ preventScroll: true });
  });

  /* ---------- Adding and removing ---------- */
  const where = (b) => `${D.DAY[dayOfBlock(b)]} ${fmtT(D.toMin(b.start_time))}`;
  const fieldsOf = (b) => ({ kind: b.kind, weekday: b.weekday, on_date: b.on_date, start_time: b.start_time, end_time: b.end_time, note: b.note });
  // Add a block: on screen at once, then saved. Returns a function that takes it away again (the toast's Undo).
  function add(fields) {
    const tmp = { id: 'tmp-' + Date.now() + Math.random().toString(36).slice(2, 6), client_id: null, on_date: null, weekday: null, note: null, ...fields };
    S().blocks.push(tmp); if (ctx.view === 'week' && ctx.ui.range === 'week') drawWeek();
    const cache = S();
    const saved = ctx.attempt(() => ctx.data.addBlock(fields), () => { const i = cache.blocks.indexOf(tmp); if (i >= 0) cache.blocks.splice(i, 1); })
      .then((r) => { if (r.ok && r.value) { const i = cache.blocks.indexOf(tmp); if (i >= 0) { cache.blocks[i] = r.value; if (ctx.view === 'week' && ctx.ui.range === 'week') drawWeek(); } return r.value; } return null; });
    return () => saved.then((row) => { if (row) remove(row, true); });
  }
  function remove(b, quiet) {
    const cache = S(), i = cache.blocks.findIndex((x) => x.id === b.id); if (i < 0) return;
    cache.blocks.splice(i, 1); if (ctx.view === 'week') drawWeek();
    ctx.attempt(() => ctx.data.removeBlock(b.id), () => { cache.blocks.splice(Math.min(i, cache.blocks.length), 0, b); });
    if (!quiet) ctx.toast(`Removed ${nameOf(b).toLowerCase()}, ${where(b)}`, () => add(fieldsOf(b)));
  }
  const told = (f) => `${BLOCK[f.kind].name}: ${D.DAY[f.weekday ?? D.weekday(f.on_date)]} ${fmtT(D.toMin(f.start_time))} to ${fmtT(D.toMin(f.end_time))}`;

  /* ---------- The block sheet: the tap and keyboard way to add, change or remove ---------- */
  const hhmm = (m) => D.toTime(m).slice(0, 5);
  function blockSheet({ block = null, weekday = ctx.ui.day ?? D.weekday(ctx.today), start = 9 * 60, end = 10 * 60, opener }) {
    const day = block ? dayOfBlock(block) : weekday;
    let kind = block ? block.kind : ctx.ui.paint;
    if (!PAINT.includes(kind)) kind = 'busy';
    const s0 = block ? String(block.start_time).slice(0, 5) : hhmm(start), e0 = block ? String(block.end_time).slice(0, 5) : hhmm(end % 1440);
    const dlg = openSheet(ctx.root, { title: block ? 'Change this block' : 'Add a block', opener, cls: 'pt-bs', body: `
      <form data-bs novalidate>
        <div class="pt-chips" role="group" aria-label="Kind">${PAINT.map((k) => `<button type="button" class="pt-chip pt-chip-k" style="--c:${BLOCK[k].c}" data-bs-kind="${k}" aria-pressed="${k === kind}"><span class="pt-chip-ic">${BLOCK[k].ic}</span>${BLOCK[k].name}</button>`).join('')}</div>
        <label class="pt-f">Day <select class="pt-in" data-bs-day>${D.DAY.map((n, i) => `<option value="${i}" ${i === day ? 'selected' : ''}>${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}</option>`).join('')}</select></label>
        <div class="pt-grid2">
          <label class="pt-f">Start <input class="pt-in" type="time" step="1800" value="${s0}" required data-bs-start></label>
          <label class="pt-f">End <input class="pt-in" type="time" step="1800" value="${e0}" required data-bs-end></label>
        </div>
        <p class="pt-sheet-err" role="alert" data-bs-err></p>
        <div class="pt-sheet-btns">${block ? '<button type="button" class="pt-btn pt-ghost" data-bs-remove>Remove</button>' : ''}<button type="submit" class="pt-btn pt-sig" data-bs-save>${block ? 'Save' : 'Add'}</button></div>
      </form>` });
    dlg.addEventListener('click', (e) => {
      const k = e.target.closest('[data-bs-kind]');
      if (k) { kind = k.dataset.bsKind; ctx.haptic('tap'); $$('[data-bs-kind]', dlg).forEach((x) => x.setAttribute('aria-pressed', String(x === k))); return; }
      if (e.target.closest('[data-bs-remove]') && block) { dlg.close(); ctx.haptic('tap'); remove(block); say(`Removed ${nameOf(block)}, ${where(block)}`); }
    });
    $('[data-bs]', dlg).addEventListener('submit', (e) => {
      e.preventDefault();
      const st = $('[data-bs-start]', dlg).value, en = $('[data-bs-end]', dlg).value, err = spanError(st, en);
      if (err) { $('[data-bs-err]', dlg).textContent = err; ctx.haptic('warn'); $('[data-bs-end]', dlg).focus(); return; }
      const wd = Number($('[data-bs-day]', dlg).value);
      // A block made for one date stays on that date unless its day was changed.
      const keepDate = block && block.on_date && wd === day;
      const fields = { kind, weekday: keepDate ? null : wd, on_date: keepDate ? block.on_date : null, start_time: st, end_time: en, note: block ? block.note : null };
      dlg.close(); ctx.ui.paint = kind; $$('[data-paint]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.paint === kind)));
      ctx.haptic('done');
      if (block) {
        // The contract has add and remove only, so a change is the new block added and the old one removed.
        const old = fieldsOf(block), undoNew = add(fields); remove(block, true);
        ctx.toast(`Changed to ${told(fields)}`, () => { undoNew(); add(old); });
        say(`Changed to ${told(fields)}`);
      } else {
        ctx.toast(told(fields), add(fields)); say(`Added ${told(fields)}`);
        if (narrow.matches && wd !== ctx.ui.day) showDay(wd);
      }
    });
    return dlg;
  }
  q('[data-wk-add]').addEventListener('click', (e) => { if (!locked()) blockSheet({ opener: e.currentTarget }); });

  /* ---------- Pointers: mouse paints at once; touch waits for a hold and never blocks a scroll ---------- */
  let g = null, quietUntil = 0, lastType = 'mouse';
  const minAt = (col, y) => { const r = col.getBoundingClientRect(); return snap30(START + (y - r.top) / px, START, END); };
  function ghost() {
    const [a, b] = paintSpan(g.a, g.b, END), el = g.ghost;
    el.style.top = (g.a - START) * px + 'px'; el.style.height = (Math.max(g.a + 30, g.b) - g.a) * px + 'px';
    el.innerHTML = `<span class="pt-blk-t">${BLOCK[ctx.ui.paint].name}</span><small>${fmtT(a)} to ${fmtT(b)}</small>`;
  }
  function startPaint(col, y, armed) {
    const m = Math.min(END - 30, minAt(col, y));
    g.paint = true; g.a = m; g.b = m + 30; g.ghost = document.createElement('div');
    g.ghost.className = 'pt-blk pt-ghost' + (armed ? ' pt-armed' : ''); g.ghost.style.setProperty('--bc', BLOCK[ctx.ui.paint].c);
    col.appendChild(g.ghost); ghost();
    try { col.setPointerCapture(g.id); } catch { /* a synthetic pointer */ }
  }
  function endGesture() { if (!g) return; clearTimeout(g.timer); g.ghost?.remove(); wk.classList.remove('pt-arming'); g = null; }

  wk.addEventListener('pointerdown', (e) => {
    lastType = e.pointerType || 'mouse';
    if (locked() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const col = e.target.closest('[data-col]'); if (!col) return;
    const onBlock = !!e.target.closest('[data-blk]');
    endGesture();
    if (e.pointerType === 'mouse') {
      if (onBlock) return;
      e.preventDefault();
      g = { id: e.pointerId, col, mouse: true }; startPaint(col, e.clientY, false);
      return;
    }
    // Touch and pen: nothing happens on touch down. A hold of HOLD_MS without moving arms painting;
    // moving first means a scroll (the browser takes it and cancels us) or a sideways swipe to another day.
    g = { id: e.pointerId, col, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, onBlock, timer: 0 };
    if (!onBlock) g.timer = setTimeout(() => {
      if (!g || g.paint || g.gone) return;
      startPaint(g.col, g.y0, true); g.armed = true; wk.classList.add('pt-arming');
      ctx.haptic('select'); say(`${BLOCK[ctx.ui.paint].name}, from ${fmtT(g.a)}. Drag down, then let go.`);
    }, HOLD_MS);
  });
  wk.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.id) return;
    if (g.paint) { g.b = Math.max(g.a + 30, minAt(g.col, e.clientY)); ghost(); return; }
    g.x = e.clientX; g.y = e.clientY;
    if (moved(g.x - g.x0, g.y - g.y0)) { clearTimeout(g.timer); g.gone = true; }
  });
  wk.addEventListener('pointercancel', endGesture);
  // Once armed, the page must not scroll under the finger; before that, never stand in the way.
  wk.addEventListener('touchmove', (e) => { if (g && g.armed && e.cancelable) e.preventDefault(); }, { passive: false });
  wk.addEventListener('contextmenu', (e) => { if (g || lastType !== 'mouse') e.preventDefault(); });
  wk.addEventListener('pointerup', (e) => {
    if (!g || e.pointerId !== g.id) return;
    const cur = g; clearTimeout(cur.timer);
    if (cur.paint) {
      const [s, en] = paintSpan(cur.a, cur.b, END);
      const fields = { kind: ctx.ui.paint, weekday: Number(cur.col.dataset.col), on_date: null, start_time: D.toTime(s), end_time: D.toTime(en), note: null };
      endGesture(); quietUntil = performance.now() + 500; ctx.haptic('done');
      ctx.toast(told(fields), add(fields)); say(`Added ${told(fields)}`);
      return;
    }
    g = null;
    if (cur.gone && narrow.matches) {
      const step = swipeDay(cur.x - cur.x0, cur.y - cur.y0), to = clampDay(ctx.ui.day, step);
      if (step) { quietUntil = performance.now() + 400; if (to !== ctx.ui.day) showDay(to, step); }
    }
  });
  // A plain tap (or Enter on a block): the sheets. A mouse click on empty space already made its hour above.
  wk.addEventListener('click', (e) => {
    if (locked() || performance.now() < quietUntil) return;
    const el = e.target.closest('[data-blk]');
    if (el) {
      const b = S().blocks.find((x) => String(x.id) === el.dataset.blk);
      if (!b || String(b.id).startsWith('tmp-')) return; // still saving
      ctx.haptic('tap');
      blockSheet({ block: b, opener: () => q(`[data-blk="${b.id}"]`) || q('[data-wk-add]') });
      return;
    }
    const col = e.target.closest('[data-col]'); if (!col || lastType === 'mouse') return;
    const m = Math.min(END - 60, Math.floor(minAt(col, e.clientY - 15 * px) / 30) * 30);
    ctx.haptic('tap');
    blockSheet({ weekday: Number(col.dataset.col), start: Math.max(START, m), end: Math.max(START, m) + 60, opener: () => q('[data-wk-add]') });
  });

  return { draw };
}
