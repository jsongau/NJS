// Coach portal: Week and Month. The week is a grid from 5 AM to midnight where a client paints blocks (busy, good
// to train, travel, rest) by dragging down a day; a tap makes a one-hour block; tapping a block removes it. Both
// can be undone from the toast. Sleep is drawn from the profile. Month shows a ring per day: homework done.
// A coach sees the same screen for the client they picked, read only.
import * as D from '../derive.js';
import { $, $$, esc, fmtT } from '../util.js';
import { KIND, BLOCK, PAINT } from './icons.js';

const START = 5 * 60, END = 24 * 60, HH = 30, PX = HH / 60;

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
        <p class="pt-muted" data-paint-how>Pick a kind, then drag down a day to block it out. Tap a block to remove it. Your sleep comes from <b>Me</b>.</p>
        <div class="pt-chips" data-kinds></div>
      </div>
      <div class="pt-card" style="padding:8px 8px 12px">
        <div class="pt-wk-wrap"><div class="pt-wk" data-wk></div></div>
      </div>
    </div>
    <div data-month-pane hidden>
      <div class="pt-card" style="padding:16px">
        <div class="pt-sec-h" style="margin-top:0"><h3 class="pt-h2" data-month-name></h3><span class="pt-muted" style="font-size:13px">Ring = homework done that day</span></div>
        <div class="pt-mhead" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
        <div class="pt-month" data-month></div>
      </div>
    </div>`;
  const q = (s) => $(s, root);
  const S = () => ctx.S;
  const wk = q('[data-wk]');

  q('[data-kinds]').innerHTML = PAINT.map((k) => `<button type="button" class="pt-chip" data-paint="${k}" aria-pressed="${k === ctx.ui.paint}"><i style="background:${BLOCK[k].c}"></i>${BLOCK[k].name}</button>`).join('');
  q('[data-kinds]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-paint]'); if (!b) return;
    ctx.ui.paint = b.dataset.paint; ctx.haptic('tap');
    $$('[data-paint]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  $$('[data-range]', root).forEach((b) => b.addEventListener('click', () => { ctx.ui.range = b.dataset.range; ctx.haptic('tap'); draw(); }));

  // A block's start and end in minutes. An end at or before the start means it runs past midnight.
  const span = (b) => { const s = D.toMin(b.start_time); let e = D.toMin(b.end_time); if (e <= s) e += 1440; return [s, e]; };
  const nameOf = (b) => (BLOCK[b.kind] || BLOCK.busy).name;
  function nightSegs() {
    const p = S().profile; if (!p.sleep_at || !p.wake_at) return [];
    const s = D.toMin(p.sleep_at), w = D.toMin(p.wake_at), segs = [];
    if (s > w) { if (w > START) segs.push([START, w, 'Asleep']); segs.push([Math.max(s, START), END, 'Bedtime']); } else segs.push([Math.max(s, START), Math.min(w, END), 'Asleep']);
    return segs.filter(([a, b]) => b > a);
  }

  function draw() {
    const p = S().profile, ro = ctx.readOnly;
    q('[data-wk-h]').textContent = ro ? `${p.display_name}'s week` : 'My week';
    q('[data-paint-how]').innerHTML = ro ? `What ${esc(p.display_name)} has blocked out. Only they can change it.` : 'Pick a kind, then drag down a day to block it out. Tap a block to remove it. Your sleep comes from <b>Me</b>.';
    q('[data-kinds]').hidden = ro;
    $$('[data-range]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.range === ctx.ui.range)));
    q('[data-week-pane]').hidden = ctx.ui.range !== 'week'; q('[data-month-pane]').hidden = ctx.ui.range !== 'month';
    if (ctx.ui.range === 'month') drawMonth(); else drawWeek();
  }
  function drawWeek() {
    const t = ctx.today, mon = D.monday(t), wdT = D.weekday(t), H = (END - START) * PX, nights = nightSegs(), ro = ctx.readOnly;
    let html = '<div></div>';
    for (let i = 0; i < 7; i++) {
      const d = D.addDays(mon, i), due = D.dueOn(S().assignments, d);
      html += `<div class="pt-wk-h ${i === wdT ? 'pt-today' : ''}">${D.DAY[i]}<b>${D.parseDate(d).getDate()}</b><span class="pt-hd">${due.slice(0, 5).map((a) => `<i style="--k:${(KIND[a.kind] || KIND.habit).c}" title="${esc(a.title)}"></i>`).join('')}</span></div>`;
    }
    html += `<div class="pt-hours" style="height:${H}px" aria-hidden="true">${Array.from({ length: (END - START) / 60 }, (_, i) => (i ? `<span style="top:${i * HH}px">${fmtT(START + i * 60).replace(' ', '')}</span>` : '')).join('')}</div>`;
    for (let i = 0; i < 7; i++) {
      const d = D.addDays(mon, i);
      html += `<div class="pt-col ${i === wdT ? 'pt-today' : ''}" style="--hh:${HH}px;height:${H}px${ro ? ';cursor:default;touch-action:auto' : ''}" data-col="${i}">`;
      nights.forEach(([a, b, label]) => { html += `<div class="pt-night" style="top:${(a - START) * PX}px;height:${(b - a) * PX}px"><span>${label}</span></div>`; });
      S().blocks.filter((b) => b.kind !== 'sleep' && (b.weekday === i || b.on_date === d)).forEach((b) => {
        const [bs, be] = span(b), s = Math.max(bs, START), e = Math.min(be, END); if (e <= s) return;
        const label = `${nameOf(b)} ${fmtT(bs)} to ${fmtT(be)}`;
        html += `<button type="button" class="pt-blk ${(e - s) < 90 ? 'pt-short' : ''}" style="--bc:${(BLOCK[b.kind] || BLOCK.busy).c};top:${(s - START) * PX}px;height:${Math.max(22, (e - s) * PX - 2)}px" data-blk="${b.id}" ${ro ? 'disabled' : ''} aria-label="${ro ? label : 'Remove ' + label}">${b.note ? esc(b.note) : nameOf(b)}<small>${fmtT(bs)} to ${fmtT(be)}</small></button>`;
      });
      if (i === wdT) { const n = new Date(), m = n.getHours() * 60 + n.getMinutes(); if (m > START && m < END) html += `<div class="pt-now" style="top:${(m - START) * PX}px"></div>`; }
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

  /* ---------- Painting ---------- */
  const where = (b) => `${D.DAY[b.weekday ?? D.weekday(b.on_date)]} ${fmtT(D.toMin(b.start_time))}`;
  // Add a block: on screen at once, then saved. Returns a function that takes it away again (the toast's Undo).
  function add(fields) {
    const tmp = { id: 'tmp-' + Date.now() + Math.random().toString(36).slice(2, 6), client_id: null, on_date: null, weekday: null, note: null, ...fields };
    S().blocks.push(tmp); drawWeek();
    const cache = S();
    const saved = ctx.attempt(() => ctx.data.addBlock(fields), () => { const i = cache.blocks.indexOf(tmp); if (i >= 0) cache.blocks.splice(i, 1); })
      .then((r) => { if (r.ok && r.value) { const i = cache.blocks.indexOf(tmp); if (i >= 0) { cache.blocks[i] = r.value; if (ctx.view === 'week' && ctx.ui.range === 'week') drawWeek(); } return r.value; } return null; });
    return () => saved.then((row) => { if (row) remove(row, true); });
  }
  function remove(b, quiet) {
    const cache = S(), i = cache.blocks.findIndex((x) => x.id === b.id); if (i < 0) return;
    cache.blocks.splice(i, 1); if (ctx.view === 'week') drawWeek();
    ctx.attempt(() => ctx.data.removeBlock(b.id), () => { cache.blocks.splice(Math.min(i, cache.blocks.length), 0, b); });
    if (!quiet) ctx.toast(`Removed ${nameOf(b).toLowerCase()}, ${where(b)}`, () => add({ kind: b.kind, weekday: b.weekday, on_date: b.on_date, start_time: b.start_time, end_time: b.end_time, note: b.note }));
  }
  let drag = null;
  const minAt = (col, y) => { const r = col.getBoundingClientRect(); return Math.round((START + (y - r.top) / PX) / 30) * 30; };
  const place = () => { const g = drag.ghost; g.style.top = (drag.a - START) * PX + 'px'; g.style.height = (drag.b - drag.a) * PX + 'px'; g.innerHTML = `${BLOCK[ctx.ui.paint].name}<small>${fmtT(drag.a)} to ${fmtT(drag.b)}</small>`; };
  wk.addEventListener('click', (e) => {
    if (ctx.readOnly) return;
    const el = e.target.closest('[data-blk]'); if (!el) return;
    const b = S().blocks.find((x) => String(x.id) === el.dataset.blk);
    if (!b || String(b.id).startsWith('tmp-')) return; // still saving
    ctx.haptic('tap'); remove(b);
  });
  wk.addEventListener('pointerdown', (e) => {
    if (ctx.readOnly || e.target.closest('[data-blk]') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const col = e.target.closest('[data-col]'); if (!col) return;
    e.preventDefault(); try { col.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
    const m = Math.max(START, Math.min(END - 30, minAt(col, e.clientY)));
    drag = { col, a: m, b: m + 30, ghost: document.createElement('div') };
    drag.ghost.className = 'pt-blk pt-ghost'; drag.ghost.style.setProperty('--bc', BLOCK[ctx.ui.paint].c); col.appendChild(drag.ghost); place();
  });
  wk.addEventListener('pointermove', (e) => { if (!drag) return; drag.b = Math.max(drag.a + 30, Math.min(END, minAt(drag.col, e.clientY))); place(); });
  wk.addEventListener('pointercancel', () => { if (drag) { drag.ghost.remove(); drag = null; } });
  wk.addEventListener('pointerup', () => {
    if (!drag) return;
    const len = drag.b - drag.a, s = drag.a, e = len < 31 ? Math.min(END, drag.a + 60) : drag.b;
    const fields = { kind: ctx.ui.paint, weekday: Number(drag.col.dataset.col), start_time: D.toTime(s), end_time: D.toTime(e), note: null };
    drag = null; ctx.haptic('done');
    const undo = add(fields);
    ctx.toast(`${BLOCK[fields.kind].name}: ${D.DAY[fields.weekday]} ${fmtT(s)} to ${fmtT(e)}`, undo);
  });

  return { draw };
}
