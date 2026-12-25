// Coach portal: Today. The hero scene (sky by the hour, the animal walking its trail as homework gets done),
// Nathan's feedback and high fives, the homework list, and the widgets (days in a row, week, sleep, water, next
// session, the counted habit, feel check-in, soreness, badges). Everything is drawn from ctx.S.
//
// Rules this screen keeps (Mary): a tap never moves the layout, so the list keeps its order for the whole visit,
// every card has the same frame whether it is next, open or done, and a widget is changed in place (the node a
// finger or the keyboard is on is never rebuilt).
// Three shortcuts sit on top of the plain taps, never instead of them: swipe a card right to complete it, press and
// hold a check circle for the quick log (the "Log details" button opens the same sheet), and tap the ring for the
// day summary.
import { avatar } from '../avatars.js';
import * as D from '../derive.js';
import { $, $$, esc, fmtT, cap, subTitle, isVideo, TIMED, COUNTED } from '../util.js';
import { IC, KIND, FEELS, feelFace, SORE, SORE_C, SORE_L, bodyFig, medal, MEDAL, HAND, REST_ART, CLOUD_OFF, MORE } from './icons.js';
import { openSheet } from '../modal.js';
import { QUICK_MS, moved, cardSwipe } from '../gesture.js';

const RING = 194.8, BIG = 2 * Math.PI * 52;

export function mount(root, ctx) {
  root.innerHTML = `
    <div class="pt-ended" data-ended hidden></div>
    <div class="pt-hero" data-hero>
      <svg class="pt-hero-art" data-hero-art viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>
      <div class="pt-hero-in">
        <div><p class="pt-hero-date num" data-date></p><h2 class="pt-h1" data-hello>Good morning</h2><p class="pt-hero-sub" data-hero-sub></p><div class="pt-xp" data-xp></div></div>
        <button type="button" class="pt-ring" data-ring><svg width="74" height="74" viewBox="0 0 74 74" aria-hidden="true"><circle class="pt-bg" cx="37" cy="37" r="31"/><circle class="pt-fg" cx="37" cy="37" r="31" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg><b data-ring-n aria-hidden="true">0/0</b></button>
        <span class="pt-ring pt-ring-av" data-ring-av hidden></span>
      </div>
    </div>
    <div class="pt-today-grid">
      <div class="pt-today-main">
        <div data-note></div>
        <div class="pt-sec-h"><h3 class="pt-h2" data-hw-h>Today's homework</h3><span class="pt-muted num" data-left></span></div>
        <div class="pt-hw-list" data-hw></div>
      </div>
      <aside class="pt-today-side" aria-labelledby="pt-glance">
        <div class="pt-sec-h"><h3 class="pt-h2" id="pt-glance">At a glance</h3></div>
        <div class="pt-widgets" data-widgets></div>
      </aside>
    </div>`;
  const q = (s) => $(s, root);
  const S = () => ctx.S;
  const due = () => D.dueOn(S().assignments, ctx.today);
  const isDone = (a) => !!ctx.logOf(a)?.done;
  const isNew = (s) => s.feedback && !s.feedback_seen_at && !ctx.ui.seen.has(s.id);
  // Nothing assigned yet and nothing ever logged: the first visit.
  const firstRun = () => !S().assignments.length && !S().logs.size;
  // A high five from Nathan that has not been answered yet.
  const cheer = () => { const hi = S().messages.filter((m) => m.kind === 'highfive'), last = hi[hi.length - 1]; return last && last.from_coach ? last : null; };

  function top() {
    const list = due(), done = list.filter(isDone).length, empty = !list.length;
    const ring = q('[data-ring]');
    ring.hidden = firstRun(); q('[data-ring-av]').hidden = !firstRun();
    if (firstRun()) q('[data-ring-av]').innerHTML = avatar(S().profile.avatar);
    ring.classList.toggle('pt-full', !empty && done === list.length);
    q('.pt-ring .pt-fg').style.strokeDashoffset = RING * (1 - (empty ? 0 : done / list.length));
    q('[data-ring-n]').textContent = empty ? 'Rest' : `${done}/${list.length}`;
    ring.setAttribute('aria-label', empty ? 'Nothing set for today. Open the day summary.' : `${done} of ${list.length} done today. Open the day summary.`);
    q('[data-left]').textContent = empty ? '' : `${done} of ${list.length} done`;
  }
  function refreshTop() { top(); widgets(true); hero(); ctx.maybeCelebrate(); }

  function draw() {
    const h = new Date().getHours(), p = S().profile;
    q('[data-hello]').textContent = firstRun() ? `Welcome, ${p.display_name}` : `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${p.display_name}`;
    q('[data-date]').textContent = D.parseDate(ctx.today).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    q('[data-hw-h]').textContent = ctx.frozen ? 'Your last week' : "Today's homework";
    ended(); top(); hero(); widgets(); note(); list();
  }

  /* ---------- Coaching ended or paused: everything stays readable, nothing can be changed ---------- */
  function ended() {
    const bar = q('[data-ended]'), st = S().profile.status;
    bar.hidden = !ctx.frozen; if (!ctx.frozen) return;
    bar.innerHTML = st === 'paused' ? '<p><b>Your coaching is paused.</b> Everything here is yours to look back on. See you soon.</p>'
      : '<p><b>Your coaching with Nathan has wrapped up.</b> Everything here is yours to keep.</p><a class="pt-btn pt-sig" href="/fitness/book">Train with Nathan again</a>';
  }

  /* ---------- Feedback and high fives ---------- */
  let seenT;
  const REPLY = [['got', 'Got it'], ['try', 'Will try'], ['ask', 'Question']];
  function note() {
    const subs = S().submissions, fresh = subs.find(isNew) || subs.find((s) => s.feedback), hi = cheer();
    const answered = hi ? false : ctx.ui.cheered && S().messages.some((m) => m.kind === 'highfive' && !m.from_coach && ctx.ui.cheered.has(m));
    let html = '';
    // The high five card stays where it is for the visit once answered, so nothing under it jumps.
    if ((hi || answered) && !ctx.frozen) html += `<div class="pt-card pt-cheer">${HAND}<div><b>High five from Nathan</b><span>For showing up this week.</span></div><button type="button" class="pt-btn" data-cheer-back ${answered ? 'disabled' : ''}>${answered ? 'Sent back' : 'High five back'}</button></div>`;
    if (fresh) {
      const picked = ctx.ui.replies[fresh.id] || (fresh.feedback_seen_at ? 'got' : null);
      html += `<div class="pt-card pt-note ${isNew(fresh) ? 'pt-new' : ''}">${avatar('fox')}<div><small>On your ${esc(subTitle(fresh, S().assignments).toLowerCase())} ${isVideo(fresh) ? 'clip' : 'photo'}</small><h3 class="pt-h3">From Nathan</h3><p>${esc(fresh.feedback)}</p>
        ${ctx.frozen ? '' : `<div class="pt-replies" role="group" aria-label="Answer Nathan" data-replies="${fresh.id}">${REPLY.map(([k, t]) => `<button type="button" class="pt-reply" data-reply="${k}" aria-pressed="${picked === k}" ${picked && picked !== k ? 'disabled' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5"/></svg>${t}</button>`).join('')}</div><p class="sr" role="status" data-reply-say>${picked ? 'You answered: ' + REPLY.find((r) => r[0] === picked)[1] : ''}</p>`}</div></div>`;
    }
    q('[data-note]').innerHTML = html;
    clearTimeout(seenT);
    // Once it has been on screen a moment, the dot on the Today tab goes; an answer is what tells Nathan.
    if (fresh && isNew(fresh)) seenT = setTimeout(() => { ctx.ui.seen.add(fresh.id); ctx.drawNav(); }, 2500);
  }
  q('[data-note]').addEventListener('click', (e) => {
    const cb = e.target.closest('[data-cheer-back]');
    if (cb) {
      const tmp = { id: 'tmp-' + Date.now(), from_coach: false, kind: 'highfive', body: 'High five', created_at: new Date().toISOString(), read_at: null };
      S().messages.push(tmp); ctx.ui.cheered.add(tmp); ctx.haptic('tap'); ctx.confetti(24);
      // In place: the card keeps its size and its place, only the button's words change.
      cb.textContent = 'Sent back'; cb.setAttribute('aria-disabled', 'true'); cb.classList.add('pt-sent'); cb.removeAttribute('data-cheer-back');
      ctx.toast('High five sent back');
      ctx.attempt(() => ctx.data.sendMessage({ body: 'High five', kind: 'highfive' }), () => { const m = S().messages, i = m.indexOf(tmp); if (i >= 0) m.splice(i, 1); ctx.ui.cheered.delete(tmp); })
        .then((r) => { if (r.ok && r.value) { const m = S().messages, i = m.indexOf(tmp); if (i >= 0) m[i] = r.value; ctx.ui.cheered.delete(tmp); ctx.ui.cheered.add(r.value); } });
      return;
    }
    const k = e.target.closest('[data-reply]');
    if (k && !k.disabled && k.getAttribute('aria-pressed') !== 'true') {
      const box = k.closest('[data-replies]'), sub = S().submissions.find((x) => String(x.id) === box.dataset.replies); if (!sub) return;
      const kind = k.dataset.reply, was = sub.feedback_seen_at;
      ctx.ui.replies[sub.id] = kind; sub.feedback_seen_at = sub.feedback_seen_at || new Date().toISOString(); ctx.ui.seen.add(sub.id); ctx.haptic('tap');
      // In place: the tapped chip fills, the other two fade, the row keeps its height and focus stays put.
      $$('[data-reply]', box).forEach((b) => { b.setAttribute('aria-pressed', String(b === k)); if (b !== k) b.disabled = true; });
      q('[data-reply-say]').textContent = 'You answered: ' + k.textContent.trim();
      k.closest('.pt-note').classList.remove('pt-new'); ctx.drawNav();
      if (!was) ctx.attempt(() => ctx.data.ackFeedback(sub.id), () => { sub.feedback_seen_at = null; delete ctx.ui.replies[sub.id]; });
      if (kind === 'try') {
        const tmp = { id: 'tmp-' + Date.now(), from_coach: false, kind: 'text', body: 'Will try.', created_at: new Date().toISOString(), read_at: null };
        S().messages.push(tmp);
        ctx.attempt(() => ctx.data.sendMessage({ body: 'Will try.' }), () => { const m = S().messages, i = m.indexOf(tmp); if (i >= 0) m.splice(i, 1); }, { quiet: true })
          .then((r) => { if (r.ok && r.value) { const m = S().messages, i = m.indexOf(tmp); if (i >= 0) m[i] = r.value; } });
      }
      if (kind === 'ask') { ctx.ui.askFocus = true; ctx.go('send'); }
    }
  });

  /* ---------- Homework ---------- */
  // The order is set once per visit (not done first) and kept: a card that gets done dims where it is.
  function ordered(items) {
    const key = ctx.today + '|' + (ctx.clientId || 'me');
    if (ctx.ui.hwKey !== key) { ctx.ui.hwKey = key; ctx.ui.hwOrder = [...items].sort((x, y) => isDone(x) - isDone(y)).map((a) => String(a.id)); }
    const pos = (id) => { let i = ctx.ui.hwOrder.indexOf(String(id)); if (i < 0) { ctx.ui.hwOrder.push(String(id)); i = ctx.ui.hwOrder.length - 1; } return i; };
    return [...items].sort((x, y) => pos(x.id) - pos(y.id));
  }
  const canRun = (a) => TIMED.includes(a.target_unit) || COUNTED.includes(a.target_unit);
  function list() {
    const items = due(), ro = ctx.frozen;
    if (!items.length) {
      q('[data-hw]').removeAttribute('aria-busy');
      q('[data-hw]').innerHTML = firstRun()
        ? `<div class="pt-card pt-empty pt-first">${avatar(S().profile.avatar)}<h4 class="pt-h3">I'm putting your first week together.</h4><p class="pt-muted">You'll see it here. Until then, tell me how you feel below, or send me a hello.</p><p class="pt-sign">Nathan</p><button type="button" class="pt-btn pt-ghost" data-go="send">Say hello</button></div>`
        : `<div class="pt-card pt-empty">${REST_ART}<h4 class="pt-h3">Nothing set for today</h4><p class="pt-muted">A rest day. Sleep well.</p></div>`;
      return;
    }
    q('[data-hw]').innerHTML = ordered(items).map((a) => {
      const L = ctx.logOf(a) || { done: false, value: a.target_value }, k = KIND[a.kind] || KIND.habit;
      const tv = a.target_value != null ? Number(a.target_value) : null;
      return `<div class="pt-hw-w" style="--k:${k.c}">
        <span class="pt-hw-under" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
        <article class="pt-card pt-hw ${L.done ? 'pt-done' : ''}" data-a="${a.id}">
        ${ro ? `<span class="pt-check pt-check-ro" data-state>${L.done ? '<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="var(--k-habit)"/><path d="M18 29 l7 7 13-15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="sr">Done</span>' : '<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25" fill="none" stroke="var(--line-ui)" stroke-width="2.5" stroke-dasharray="4 5"/></svg><span class="sr">Not done</span>'}</span>`
    : `<button type="button" class="pt-check" aria-pressed="${!!L.done}" aria-label="Mark ${esc(a.title)} done" data-check>
          <svg viewBox="0 0 56 56" aria-hidden="true"><circle class="pt-c-ring" cx="28" cy="28" r="25"/><circle class="pt-c-hold" cx="28" cy="28" r="25"/><circle class="pt-c-fill" cx="28" cy="28" r="26"/><path class="pt-c-tick" d="M18 29 l7 7 13-15"/></svg>
          <span class="pt-burst" aria-hidden="true">${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<i style="--a:${r}deg"></i>`).join('')}</span>
        </button>`}
        <div class="pt-hw-b">
          <p class="pt-eye" data-eye><span class="pt-eye-k">${k.name}</span><span class="pt-eye-n">Up next</span><span class="pt-eye-d">Done</span></p>
          <h4 class="pt-h3"><span class="pt-kx" title="${k.name}">${k.ic}</span>${esc(a.title)}</h4>
          <p class="pt-meta">${tv ? `${tv} ${a.target_unit} \u00b7 ` : ''}${D.daysText(a.days)}${a.detail ? ' \u00b7 ' + esc(a.detail) : ''}</p>
          ${ro ? '' : `<div class="pt-row">
            ${tv ? `<span class="pt-step"><button type="button" aria-label="Less" data-step="-1">\u2212</button><output data-v>${L.value ?? tv}</output><small>${a.target_unit}</small><button type="button" aria-label="More" data-step="1">+</button></span>` : ''}
            ${canRun(a) ? '<button type="button" class="pt-start" data-start><svg viewBox="0 0 14 14" fill="#fff" aria-hidden="true"><path d="M3 1.5v11l9-5.5z"/></svg>Start</button>' : ''}
            ${a.needs_upload || (a.kind === 'nutrition' && !tv) ? `<button type="button" class="pt-up-link" data-send>${IC.send.replace('<svg', '<svg width="18" height="18"')} ${a.kind === 'nutrition' ? 'Send a photo' : 'Send a clip'}</button>` : ''}
            <button type="button" class="pt-more" data-more aria-label="Log details for ${esc(a.title)}">${MORE}</button>
          </div>`}
        </div>
        <span class="pt-queued" data-queued hidden>${CLOUD_OFF}<span class="sr">Saved on this phone, not synced yet</span></span>
        </article></div>`;
    }).join('');
    marks();
    nudge();
  }
  // Which card says "Up next" (the first one not done, in place) and which carry the saved-on-this-phone mark.
  function marks() {
    let next = null;
    $$('[data-hw] .pt-hw', root).forEach((card) => {
      const done = card.classList.contains('pt-done');
      if (!done && !next && !ctx.frozen) next = card;
      card.classList.toggle('pt-next', card === next);
      const qd = $('[data-queued]', card); if (qd) qd.hidden = !ctx.isQueued(card.dataset.a);
    });
  }
  const cardOf = (a) => q(`.pt-hw[data-a="${a.id}"]`);
  const paintCard = (card, L) => { if (!card) return; $('[data-check]', card)?.setAttribute('aria-pressed', String(!!L.done)); card.classList.toggle('pt-done', !!L.done); const v = $('[data-v]', card); if (v) v.textContent = L.value ?? 0; marks(); };
  function xpPop(card) { const el = document.createElement('span'); el.className = 'pt-xp-pop num'; el.textContent = '+10 XP'; card.appendChild(el); setTimeout(() => el.remove(), 900); }
  // Check or uncheck one homework: the same path for a tap, a swipe and Undo.
  function setDone(a, done, { toast = true } = {}) {
    const card = cardOf(a), cur = ctx.logOf(a) || { done: false, value: a.target_value ?? null }, before = { done: !!cur.done, value: cur.value ?? null, note: cur.note ?? null };
    ctx.setLog(a, { done });
    paintCard(card, ctx.logOf(a));
    const btn = card && $('[data-check]', card);
    if (done && btn) { btn.classList.remove('pt-pop'); void btn.offsetWidth; btn.classList.add('pt-pop'); xpPop(card); ctx.haptic('done'); } else ctx.haptic('tap');
    refreshTop();
    if (toast) ctx.toast(done ? `Logged ${a.title}` : `Unchecked ${a.title}`, () => { ctx.setLog(a, before); paintCard(cardOf(a), ctx.logOf(a)); refreshTop(); });
  }
  const find = (card) => S().assignments.find((x) => String(x.id) === card.dataset.a);
  let quiet = 0; // a hold or a swipe just ended: the click that follows it is not a tap
  q('[data-hw]').addEventListener('click', (e) => {
    const card = e.target.closest('[data-a]'); if (!card || ctx.frozen) return;
    if (performance.now() < quiet) { e.preventDefault(); return; }
    const a = find(card); if (!a) return;
    const cur = ctx.logOf(a) || { done: false, value: a.target_value ?? null };
    if (e.target.closest('[data-check]')) { setDone(a, !cur.done); return; }
    const st = e.target.closest('[data-step]');
    if (st) {
      const value = Math.max(0, Number(cur.value ?? a.target_value ?? 0) + Number(st.dataset.step));
      // Water checks itself off when the glasses reach the target.
      const patch = a.target_unit === 'glasses' ? { value, done: value >= Number(a.target_value) } : { value };
      ctx.setLog(a, patch); ctx.haptic('tick');
      paintCard(card, ctx.logOf(a));
      if (a.target_unit === 'glasses') refreshTop(); else widgets(true);
      return;
    }
    const sb = e.target.closest('[data-start]');
    if (sb) { ctx.openFocus(a, { opener: () => $('[data-start]', cardOf(a)), card }); return; }
    if (e.target.closest('[data-send]')) { ctx.ui.upFor = a.id; ctx.go('send'); return; }
    const mb = e.target.closest('[data-more]');
    if (mb) quickLog(a, () => $('[data-more]', cardOf(a)));
  });

  /* ---------- Press and hold a check circle: the quick log ---------- */
  // The sheet opens while the finger is still down, so the click that comes with lifting it would land on whatever
  // is under the finger by then (a chip in the sheet, or the backdrop, which closes it). That one click is eaten.
  let eat = false;
  document.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { if (eat) setTimeout(() => { eat = false; }, 120); }, true));
  let hold = null;
  const dropHold = () => { if (!hold) return; clearTimeout(hold.t); hold.btn.classList.remove('pt-holding'); hold = null; };
  q('[data-hw]').addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('[data-check]'); if (!btn || ctx.frozen || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const card = btn.closest('[data-a]'), a = find(card); if (!a) return;
    dropHold();
    hold = { btn, x: e.clientX, y: e.clientY, t: setTimeout(() => {
      if (!hold) return; dropHold(); quiet = performance.now() + 700; eat = true; ctx.haptic('select');
      quickLog(a, () => $('[data-check]', cardOf(a)));
    }, QUICK_MS) };
    btn.classList.add('pt-holding');
  });
  q('[data-hw]').addEventListener('pointermove', (e) => { if (hold && moved(e.clientX - hold.x, e.clientY - hold.y)) dropHold(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => q('[data-hw]').addEventListener(t, dropHold));
  q('[data-hw]').addEventListener('contextmenu', (e) => { if (e.target.closest('[data-check]')) e.preventDefault(); });

  function quickLog(a, opener) {
    const cur = ctx.logOf(a) || { done: false, value: a.target_value ?? null, note: null };
    const tv = a.target_value != null ? Number(a.target_value) : null;
    let value = Number(cur.value ?? tv ?? 0), done = cur.done || tv == null || value >= tv;
    const dlg = openSheet(ctx.root, { title: 'Log details', opener, cls: 'pt-ql', body: `
      <form data-ql novalidate>
        <p class="pt-ql-t">${esc(a.title)}</p>
        ${tv != null ? `<div class="pt-f">How many?<div class="pt-ql-step"><button type="button" data-ql-step="-1" aria-label="One less">\u2212</button><output class="num" data-ql-v aria-live="polite">${value}</output><span class="pt-muted">of ${tv} ${esc(a.target_unit)}</span><button type="button" data-ql-step="1" aria-label="One more">+</button></div></div>` : ''}
        <div class="pt-ql-how" role="group" aria-label="How much of it">
          <button type="button" class="pt-chip" data-ql-done="1" aria-pressed="${!!done}">Did it all</button>
          <button type="button" class="pt-chip" data-ql-done="0" aria-pressed="${!done}">Did part</button>
        </div>
        <label class="pt-f">Note for Nathan <span class="pt-muted" style="font-weight:400">optional</span><textarea class="pt-in" maxlength="500" data-ql-note placeholder="Left shoulder felt tight on the last two.">${esc(cur.note || '')}</textarea></label>
        <div class="pt-sheet-btns"><button type="submit" class="pt-btn pt-sig">Save</button></div>
      </form>` });
    const how = () => $$('[data-ql-done]', dlg).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.qlDone === '1') === done)));
    dlg.addEventListener('click', (e) => {
      const st = e.target.closest('[data-ql-step]');
      if (st) { value = Math.max(0, Math.min(99999, value + Number(st.dataset.qlStep))); $('[data-ql-v]', dlg).textContent = value; ctx.haptic('tick'); if (tv != null) { done = value >= tv; how(); } return; }
      const d = e.target.closest('[data-ql-done]');
      if (d) { done = d.dataset.qlDone === '1'; ctx.haptic('tap'); how(); }
    });
    $('[data-ql]', dlg).addEventListener('submit', (e) => {
      e.preventDefault();
      const before = { done: !!cur.done, value: cur.value ?? null, note: cur.note ?? null };
      const patch = { done, note: $('[data-ql-note]', dlg).value.trim() || null, ...(tv != null ? { value } : {}) };
      dlg.close();
      ctx.setLog(a, patch); paintCard(cardOf(a), ctx.logOf(a)); ctx.haptic(done ? 'done' : 'tap'); refreshTop();
      ctx.toast(done ? `Logged ${a.title}` : `Logged part of ${a.title}`, () => { ctx.setLog(a, before); paintCard(cardOf(a), ctx.logOf(a)); refreshTop(); });
    });
  }

  /* ---------- Swipe a card right to complete it (touch and pen; the circle stays the main way) ---------- */
  let sw = null;
  const settle = (card) => { card.classList.remove('pt-drag'); card.style.transform = ''; card.parentElement.classList.remove('pt-armed'); card.parentElement.style.removeProperty('--p'); };
  q('[data-hw]').addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || ctx.frozen) return;
    const card = e.target.closest('.pt-hw'); if (!card || card.classList.contains('pt-done') || e.target.closest('.pt-step, input, textarea')) return;
    sw = { card, id: e.pointerId, x: e.clientX, y: e.clientY, w: card.offsetWidth, on: false, armed: false };
  });
  q('[data-hw]').addEventListener('pointermove', (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (!moved(dx, dy)) return;
      if (dx <= 0 || Math.abs(dy) > Math.abs(dx)) { sw = null; return; }   // up, down or left: not ours
      sw.on = true; dropHold(); try { sw.card.setPointerCapture(sw.id); } catch { /* synthetic */ }
      sw.card.classList.add('pt-drag');
    }
    const s = cardSwipe(dx, sw.w);
    if (!ctx.calm) { sw.card.style.transform = `translateX(${s.x}px)`; sw.card.parentElement.style.setProperty('--p', s.p.toFixed(3)); }
    if (s.armed !== sw.armed) { sw.armed = s.armed; sw.card.parentElement.classList.toggle('pt-armed', s.armed); ctx.haptic('tick'); }
  });
  const endSwipe = (e) => {
    if (!sw || (e.pointerId != null && e.pointerId !== sw.id)) return;
    const cur = sw; sw = null;
    if (!cur.on) return;
    quiet = performance.now() + 400; settle(cur.card);
    if (cur.armed && e.type === 'pointerup') { const a = find(cur.card); if (a && !isDone(a)) setDone(a, true); }
  };
  q('[data-hw]').addEventListener('pointerup', endSwipe);
  q('[data-hw]').addEventListener('pointercancel', endSwipe);
  // Once sideways, the page must not scroll under the finger.
  q('[data-hw]').addEventListener('touchmove', (e) => { if (sw && sw.on && e.cancelable) e.preventDefault(); }, { passive: false });
  // The first time the list shows on a touch screen, the first card leans 8px and comes back: a hint that it slides.
  function nudge() {
    if (ctx.ui.nudged || ctx.calm || ctx.frozen || !matchMedia('(pointer: coarse)').matches) return;
    const card = q('[data-hw] .pt-hw:not(.pt-done)'); if (!card) return;
    ctx.ui.nudged = true; card.classList.add('pt-nudge'); setTimeout(() => card.classList.remove('pt-nudge'), 700);
  }

  /* ---------- The day summary, from the ring ---------- */
  q('[data-ring]').addEventListener('click', (e) => {
    const s = S(), t = ctx.today, items = due(), done = items.filter(isDone).length, st = D.streak(s.assignments, s.logs, t), last = D.lastSeven(s.assignments, s.logs, t);
    const fb = s.submissions.find((x) => x.feedback), msg = [...s.messages].reverse().find((m) => m.from_coach && m.kind === 'text');
    const line = fb && (!msg || fb.feedback_at > msg.created_at) ? fb.feedback : msg ? msg.body : '';
    const words = { on: 'all done', miss: 'not all done', rest: 'rest day', '': 'still open' };
    ctx.haptic('select');
    openSheet(ctx.root, { title: 'Your day', opener: e.currentTarget, cls: 'pt-day', body: `
      <div class="pt-day-top">
        <span class="pt-day-ring ${items.length && done === items.length ? 'pt-full' : ''}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="pt-bg" cx="60" cy="60" r="52"/><circle class="pt-fg" cx="60" cy="60" r="52" stroke-dasharray="${BIG}" stroke-dashoffset="${BIG * (1 - (items.length ? done / items.length : 0))}"/></svg><b class="num">${items.length ? `${done}/${items.length}` : 'Rest'}</b></span>
        <div><p class="pt-day-big">${items.length ? `${done} of ${items.length} done today` : 'A rest day'}</p>
          <p class="pt-muted">${ctx.frozen ? `Longest run: ${D.records(s.assignments, s.logs, t).best_run} days.` : `${st} day${st === 1 ? '' : 's'} in a row. A missed day now and then doesn't reset it.`}</p></div>
      </div>
      <ul class="pt-day-strip" aria-label="The last seven days">${last.map((d) => `<li><i class="${d.state === 'on' ? 'pt-on' : d.state === 'miss' ? 'pt-miss' : d.state === 'rest' ? 'pt-rest' : ''}"></i><span aria-hidden="true">${D.DAY[D.weekday(d.date)]}</span><span class="sr">${D.parseDate(d.date).toLocaleDateString('en-US', { weekday: 'long' })}: ${words[d.state]}</span></li>`).join('')}</ul>
      ${items.length ? `<ul class="pt-day-list">${ordered(items).map((a) => `<li class="${isDone(a) ? 'pt-done' : ''}"><i aria-hidden="true"></i>${esc(a.title)}<span class="sr">${isDone(a) ? ', done' : ', not done yet'}</span></li>`).join('')}</ul>` : ''}
      ${line ? `<div class="pt-day-nathan">${avatar('fox')}<p><b>Nathan</b>${esc(line)}</p></div>` : ''}` });
  });

  /* ---------- Hero scene ---------- */
  function hero() {
    const n = new Date(), h = n.getHours() + n.getMinutes() / 60, night = h < 5.5 || h >= 20.5;
    const P = night ? { a: '#0F1430', b: '#2B2F4A', h1: '#262B4D', h2: '#1A1E3A', h3: '#12152B', ink: '#F6EFE6' }
      : h < 11 ? { a: '#FFC9B0', b: '#FFF2E6', h1: '#F6C9AE', h2: '#EBA584', h3: '#D9876A', ink: '#121416' }
      : h < 17 ? { a: '#A9DBF0', b: '#EEF8FB', h1: '#BFE3C8', h2: '#8FCBA2', h3: '#5FAE7E', ink: '#121416' }
      : { a: '#5B3F78', b: '#FF9C7A', h1: '#8E5E8F', h2: '#5E4377', h3: '#3B2F55', ink: '#FFFFFF' };
    q('[data-hero]').style.setProperty('--hero-ink', P.ink);
    let t = night ? ((h < 5.5 ? h + 24 : h) - 20.5) / 9 : (h - 5.5) / 15; t = Math.max(0, Math.min(1, t));
    const ox = 40 + t * 320, oy = 132 - Math.sin(Math.PI * t) * 100;
    const stars = night ? Array.from({ length: 22 }, (_, i) => `<circle class="pt-star" cx="${(i * 73) % 400}" cy="${8 + (i * 37) % 90}" r="${i % 3 ? .9 : 1.5}" fill="#fff" style="animation-delay:${(i % 7) * .4}s"/>`).join('') : '';
    const clouds = night ? '' : `<g class="pt-cloud" opacity=".9"><ellipse cx="40" cy="46" rx="26" ry="9" fill="#fff"/><ellipse cx="56" cy="40" rx="16" ry="10" fill="#fff"/></g><g class="pt-cloud pt-c2" opacity=".7"><ellipse cx="10" cy="74" rx="20" ry="7" fill="#fff"/><ellipse cx="22" cy="69" rx="12" ry="8" fill="#fff"/></g>
      <g class="pt-bird" fill="none" stroke="${P.h3}" stroke-width="1.6" stroke-linecap="round"><path d="M0 40 q5 -5 10 0 q5 -5 10 0"/><path d="M18 52 q4 -4 8 0 q4 -4 8 0"/></g>`;
    const orb = night ? `<circle class="pt-orb-glow" cx="${ox}" cy="${oy}" r="22" fill="#fff" opacity=".12"/><circle cx="${ox}" cy="${oy}" r="13" fill="#F6EFE6"/><circle cx="${ox + 6}" cy="${oy - 4}" r="12" fill="${P.a}"/>`
      : `<circle class="pt-orb-glow" cx="${ox}" cy="${oy}" r="28" fill="#FFE3A3" opacity=".5"/><circle cx="${ox}" cy="${oy}" r="16" fill="#FFC857"/>`;
    const art = q('[data-hero-art]'), r = art.getBoundingClientRect();
    const W = r.width && r.height ? Math.max(200, Math.round(180 * r.width / r.height)) : 400, k = W / 400;
    art.setAttribute('viewBox', `0 0 ${W} 180`);
    const list = due(), left = list.filter((a) => !isDone(a)).length, f = list.length ? (list.length - left) / list.length : 0;
    const fx = Math.round(W * .8), trail = `M${Math.max(26, Math.round(W * .1))} 166 C ${Math.round(W * .35)} 166 ${Math.round(W * .6)} 150 ${fx} 140`;
    art.innerHTML = `<defs><linearGradient id="pt-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.a}"/><stop offset="1" stop-color="${P.b}"/></linearGradient></defs>
      <rect width="${W}" height="180" fill="url(#pt-sky)"/>${stars.replace(/cx="(\d+)"/g, (m, x) => `cx="${Math.round(x * k)}"`)}${orb.replace(/cx="([\d.]+)"/g, (m, x) => `cx="${(x * k).toFixed(1)}"`)}${clouds}
      <g transform="scale(${k} 1)">
      <path d="M0 150 C 70 112 140 118 210 136 S 340 110 400 128 V180 H0z" fill="${P.h1}"/>
      <path d="M0 162 C 90 136 170 150 250 144 S 360 126 400 140 V180 H0z" fill="${P.h2}"/>
      <path d="M0 172 C 100 160 260 170 400 158 V180 H0z" fill="${P.h3}"/></g>
      <path data-trail d="${trail}" fill="none" stroke="${P.ink}" stroke-opacity=".4" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>
      <path data-trail-done d="${trail}" fill="none" stroke="#FF8A6B" stroke-width="4" stroke-linecap="round" pathLength="100" style="stroke-dasharray:0 100;transition:stroke-dasharray 900ms var(--ease)"/>
      <g><path d="M${fx + 24} 112 v30" stroke="${P.ink}" stroke-opacity=".6" stroke-width="2"/><path class="pt-flag" d="M${fx + 25} 112 h16 l-5 5 5 5 h-16z" fill="#FF8A6B"/></g>
      <g data-walker style="transition:transform 900ms var(--ease)">${avatar(S().profile.avatar).replace('<svg class="av ', '<svg x="-18" y="-38" width="36" height="36" class="av ')}</g>`;
    const tp = $('[data-trail]', art), len = tp.getTotalLength(), walker = $('[data-walker]', art), doneP = $('[data-trail-done]', art);
    const put = (v) => { const pt = tp.getPointAtLength(len * v); walker.style.transform = `translate(${pt.x}px, ${pt.y}px)`; doneP.style.strokeDasharray = `${v * 100} 100`; };
    const from = ctx.ui.heroF ?? f; put(from);
    if (from !== f && !ctx.calm) requestAnimationFrame(() => requestAnimationFrame(() => put(f))); else put(f);
    ctx.ui.heroF = f;
    q('[data-hero-sub]').textContent = ctx.frozen ? 'Everything you did is still here.' : firstRun() ? 'Your first week is on its way.' : !list.length ? 'Rest day. Let your body catch up.' : left ? `${left} for today. Start anywhere.` : 'Everything done. That is how streaks are built.';
    const lv = D.level(D.xp(S().logs, S().submissions));
    q('[data-xp]').hidden = firstRun();
    q('[data-xp]').innerHTML = `<span class="pt-xp-l">Level ${lv.level}</span><span class="pt-xp-bar"><i style="width:${lv.into / lv.per * 100}%"></i></span><span class="num">${lv.into}/${lv.per} XP</span>`;
  }

  /* ---------- Widgets: the frame is built once, then each tap changes only what it changed ---------- */
  const box = q('[data-widgets]');
  const odoCol = (dg) => `<span style="transform:translateY(-${Number(dg)}em)">${'0123456789'.split('').map((x) => `<b style="height:1em;display:block">${x}</b>`).join('')}</span>`;
  const w = (s) => $(s, box);
  function frame(has) {
    box.innerHTML = `
    ${has.history ? `<div class="pt-card pt-wg" data-wg="streak"><p class="pt-wg-t" data-st-t>Days in a row</p>
      <div style="display:flex;align-items:flex-end;gap:8px"><svg width="40" height="50" viewBox="0 0 48 60" aria-hidden="true"><defs><linearGradient id="pt-fl1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E8634A"/><stop offset="1" stop-color="#FFB34D"/></linearGradient></defs>
        <path class="pt-fl-o" d="M24 58c-12 0-20-8-20-19 0-9 6-14 9-20 1 5 4 8 7 9-1-9 3-18 10-26 0 8 4 13 9 19 4 5 5 10 5 15 0 13-8 22-20 22z" fill="url(#pt-fl1)"/>
        <path class="pt-fl-i" d="M24 56c-6 0-10-4-10-10 0-5 4-8 6-12 1 4 3 5 5 6 0-5 2-9 6-13 0 5 3 8 5 11 1 2 2 5 2 8 0 6-6 10-14 10z" fill="#FFE08A"/></svg>
        <span class="pt-wg-big"><span data-st-n>0</span><small>days</small></span></div>
      <div class="pt-dots7" role="img" data-st-dots></div>
      <p class="pt-wg-foot" data-st-foot></p></div>

    <div class="pt-card pt-wg" data-wg="week"><p class="pt-wg-t">This week</p><span class="pt-wg-big"><span data-wk-pct>0</span><small>%</small></span>
      <div class="pt-bar7" role="img" data-wk-bars>${D.DAY.map((n) => `<span><i><u></u></i><b>${n[0]}</b></span>`).join('')}</div></div>` : ''}

    <div class="pt-card pt-wg pt-dark" data-wg="sleep"><p class="pt-wg-t">Sleep</p><div data-sl></div></div>

    ${has.water ? `<div class="pt-card pt-wg" data-water><p class="pt-wg-t">Water</p>
      <div style="display:flex;gap:12px;align-items:center"><svg width="62" height="80" viewBox="0 0 62 80" aria-hidden="true"><defs><clipPath id="pt-glass"><path d="M8 6 h46 l-5 68 a4 4 0 0 1 -4 4 h-28 a4 4 0 0 1 -4 -4z"/></clipPath></defs>
        <g clip-path="url(#pt-glass)"><rect width="62" height="80" fill="#EEF6FB"/>
          <g data-wa-level style="transform:translateY(74px);transition:transform 600ms var(--ease)"><path class="pt-wave pt-w2" d="M0 4 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 V90 H0z" fill="#7CC4EA"/><path class="pt-wave" d="M0 6 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 V90 H0z" fill="#3E9FD6"/>
          <g data-wa-bub><circle class="pt-bubble" cx="22" cy="40" r="2" fill="#fff"/><circle class="pt-bubble" cx="38" cy="50" r="1.5" fill="#fff" style="animation-delay:1.2s"/></g></g></g>
        <path d="M8 6 h46 l-5 68 a4 4 0 0 1 -4 4 h-28 a4 4 0 0 1 -4 -4z" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="M14 14 l3 50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>
        <span class="pt-wg-big"><span data-wa-n aria-live="polite">0</span><small data-wa-of></small></span></div>
      ${has.frozen ? '' : '<div class="pt-wg-btns"><button type="button" data-w="-1" aria-label="One glass less">\u2212</button><button type="button" data-w="1" aria-label="One more glass">+</button></div>'}</div>` : ''}

    ${has.frozen ? '' : `<div class="pt-card pt-wg" data-wg="next"><p class="pt-wg-t">Next session</p>
      <svg width="120" height="52" viewBox="0 0 120 52" aria-hidden="true"><g class="pt-glove"><path d="M8 18 q0 -12 16 -12 h18 q14 0 14 14 v8 q0 14 -14 14 h-18 q-16 0 -16 -12z" fill="#E8634A"/><path d="M14 30 q0 6 8 6 h14" fill="none" stroke="#B8432C" stroke-width="2" stroke-linecap="round"/><rect x="2" y="16" width="10" height="20" rx="3" fill="#121416"/><path d="M30 10 q10 0 12 8" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/></g>
        <g class="pt-impact" stroke="#FFB34D" stroke-width="2.4" stroke-linecap="round"><path d="M78 26 h12 M76 14 l9 -6 M76 38 l9 6"/></g><rect x="96" y="6" width="18" height="40" rx="8" fill="#121416"/><path d="M98 14 h14 M98 38 h14" stroke="#3B3F47" stroke-width="2"/></svg>
      <div data-nx></div></div>`}

    ${has.reps ? `<div class="pt-card pt-wg" data-wg="reps"><p class="pt-wg-t" data-rp-t></p><span class="pt-odo" role="img" data-rp-odo>${odoCol(0)}${odoCol(0)}${odoCol(0)}</span>
      <svg viewBox="0 0 120 40" style="margin-top:10px" aria-hidden="true" data-rp-spark></svg>
      <p class="pt-wg-foot">Last 14 days</p></div>` : ''}

    ${has.frozen ? '' : `<div class="pt-card pt-wg pt-wide" data-wg="feel"><p class="pt-wg-t">How do you feel today?</p>
      <div class="pt-feel" role="group" aria-label="How do you feel">${FEELS.map((f) => `<button type="button" data-feel="${f[0]}" aria-pressed="false" aria-label="${f[1]}">${feelFace(f, false)}</button>`).join('')}</div>
      <p class="pt-wg-foot pt-feel-foot" data-feel-foot role="status"></p></div>

    <div class="pt-card pt-wg pt-wide" data-wg="sore"><p class="pt-wg-t">Anything sore?</p>
      <div class="pt-sore">${bodyFig({})}<div class="pt-sore-chips" role="group" aria-label="Sore spots">${SORE.map(([k, n]) => `<button type="button" class="pt-sore-chip" data-sore="${k}" aria-pressed="false"><i></i><span>${n}<small>${SORE_L[0]}</small></span></button>`).join('')}</div></div>
      <p class="pt-wg-foot" style="margin-top:10px">Tap once for a bit sore, twice for very. I plan around it.</p></div>`}

    ${has.history ? '<div class="pt-card pt-wg pt-wide" data-wg="badges"><p class="pt-wg-t">Badges</p><div class="pt-medals" data-medals></div></div>' : ''}`;
  }
  function widgets(soft) {
    const s = S(), t = ctx.today, A = s.assignments, L = s.logs, p = s.profile;
    const wa = D.waterAssignment(D.dueOn(A, t)), ra = D.repsAssignment(A);
    const has = { water: !!wa, reps: !!ra, history: !firstRun(), frozen: !!ctx.frozen }, sig = JSON.stringify(has);
    if (box.dataset.sig !== sig) { frame(has); box.dataset.sig = sig; soft = false; }

    if (has.history) {
      const st = D.streak(A, L, t), bars = D.weekBars(A, L, t), last = D.lastSeven(A, L, t);
      if (ctx.frozen) { w('[data-st-t]').textContent = 'Longest run'; w('[data-st-n]').textContent = D.records(A, L, t).best_run; w('[data-st-foot]').textContent = 'Full days in a row, at your best.'; }
      else { w('[data-st-n]').textContent = st; w('[data-st-foot]').textContent = st >= 7 ? "Rest days never break it. A missed day now and then doesn't reset it." : `${7 - st === 1 ? 'One more day makes' : `${7 - st} more days make`} a full week. A missed day now and then doesn't reset it.`; }
      const dots = last.map((d) => `<span><i class="${d.state === 'on' ? 'pt-on' : d.state === 'miss' ? 'pt-miss' : ''}"></i>${D.DAY[D.weekday(d.date)][0]}</span>`).join('');
      if (w('[data-st-dots]').dataset.k !== dots) { w('[data-st-dots]').innerHTML = dots; w('[data-st-dots]').dataset.k = dots; w('[data-st-dots]').setAttribute('aria-label', `Last 7 days: ${last.filter((d) => d.state === 'on').length} fully done`); }
      w('[data-wk-pct]').textContent = D.weekPct(A, L, t);
      w('[data-wk-bars]').setAttribute('aria-label', 'Done per day this week: ' + bars.map((b) => `${b.name} ${b.future ? 'to come' : Math.round(b.p * 100) + '%'}`).join(', '));
      $$('[data-wk-bars] > span', box).forEach((el, i) => { const b = bars[i], u = $('u', el); u.style.height = Math.round(b.p * 100) + '%'; u.classList.toggle('pt-all', b.p === 1); el.classList.toggle('pt-today', !!b.today); });
      const medals = D.badges(A, L, s.submissions, t), mk = medals.map((b) => b.name + b.on).join();
      if (w('[data-medals]').dataset.k !== mk) { w('[data-medals]').dataset.k = mk; w('[data-medals]').innerHTML = medals.map((b, i) => `<div class="pt-medal ${b.on ? '' : 'pt-locked'}">${medal(MEDAL[b.id][0], MEDAL[b.id][1], MEDAL[b.id][2], i)}${esc(b.name)}<span class="pt-muted" style="font-weight:500;${b.on ? 'visibility:hidden' : ''}">not yet</span></div>`).join(''); }
    }

    if (!soft) {
      // sleep
      let sleep = '';
      if (p.sleep_at && p.wake_at) {
        const sm = D.toMin(p.sleep_at), wm = D.toMin(p.wake_at), hrs = ((wm - sm + 1440) % 1440) / 60, now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
        let bed = sm - nowM; if (bed < 0) bed += 1440; const asleep = bed > 1440 - hrs * 60;
        sleep = `<svg viewBox="0 0 140 76" aria-hidden="true"><defs><linearGradient id="pt-sl" x1="0" x2="1"><stop offset="0" stop-color="#7A5AF8"/><stop offset="1" stop-color="#FFB34D"/></linearGradient></defs><path d="M14 70 A56 56 0 0 1 126 70" fill="none" stroke="#2F3340" stroke-width="10" stroke-linecap="round"/>
          <path d="M14 70 A56 56 0 0 1 126 70" fill="none" stroke="url(#pt-sl)" stroke-width="10" stroke-linecap="round" stroke-dasharray="176" stroke-dashoffset="${176 * (1 - Math.min(1, hrs / 9))}"/>
          <path d="M8 58 a7 7 0 1 0 8 9 a8 8 0 0 1 -8 -9z" fill="#C9C2F5"/><g><circle cx="131" cy="62" r="5" fill="#FFB34D"/><path d="M131 52v3M131 69v3M121 62h3M138 62h3" stroke="#FFB34D" stroke-width="1.6" stroke-linecap="round"/></g>
          <text x="70" y="58" text-anchor="middle" font-size="22" font-weight="600" font-family="Geist Mono, monospace" fill="#fff">${hrs.toFixed(hrs % 1 ? 1 : 0)}h</text></svg>
        <p class="pt-wg-foot">${asleep || ctx.frozen ? `Sleep window: ${fmtT(sm)} to ${fmtT(wm)}` : `Bedtime in ${Math.floor(bed / 60)}h ${String(bed % 60).padStart(2, '0')}m \u00b7 ${fmtT(sm)} to ${fmtT(wm)}`}</p>`;
      } else sleep = '<span class="pt-wg-big" style="font-size:22px">Not set</span><p class="pt-wg-foot">Add when you sleep and wake in Me.</p>';
      w('[data-sl]').innerHTML = sleep;
      // next session
      if (w('[data-nx]')) {
        const ns = s.sessions.find((x) => x.status !== 'cancelled' && new Date(x.starts_at) > new Date());
        let nextHtml = '<span class="pt-wg-big" style="font-size:22px">Not booked</span><p class="pt-wg-foot">Message me to set a time.</p>';
        if (ns) {
          const at = new Date(ns.starts_at), mins = Math.max(0, Math.round((at - new Date()) / 60000)), nd = Math.floor(mins / 1440), nh = Math.floor((mins % 1440) / 60);
          nextHtml = `<span class="pt-wg-big" style="font-size:22px">${nd ? `${nd}d ${nh}h` : `${nh}h ${mins % 60}m`}</span>
            <p class="pt-wg-foot">${at.toLocaleDateString('en-US', { weekday: 'long' })} ${fmtT(at.getHours() * 60 + at.getMinutes())} \u00b7 ${esc([ns.kind, ns.place].filter(Boolean).join(', '))}</p>`;
        }
        w('[data-nx]').innerHTML = nextHtml;
      }
    }
    // water
    if (wa) {
      const wv = Number(ctx.logOf(wa)?.value || 0), wp = Math.min(1, wv / Number(wa.target_value));
      w('[data-wa-level]').style.transform = `translateY(${74 - wp * 56}px)`; w('[data-wa-bub]').style.display = wp > 0 ? '' : 'none';
      w('[data-wa-n]').textContent = wv; w('[data-wa-of]').textContent = `/ ${Number(wa.target_value)}`;
    }
    // the counted habit
    if (ra) {
      const month = D.monthTotal(ra, L, t), spark = D.spark(ra, L, t), top14 = Math.max(15, ...spark);
      const sx = (i) => 4 + i * (112 / 13), sy = (v) => 34 - (v / top14) * 30;
      w('[data-rp-t]').textContent = `${cap(D.noun(ra.title))} this month`;
      const odo = w('[data-rp-odo]'), digits = String(month).padStart(3, '0').split('');
      if (odo.children.length !== digits.length) odo.innerHTML = digits.map(() => odoCol(0)).join('');
      [...odo.children].forEach((c, i) => { c.style.transform = `translateY(-${Number(digits[i])}em)`; }); odo.setAttribute('aria-label', String(month));
      w('[data-rp-spark]').innerHTML = `<defs><linearGradient id="pt-sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8634A" stop-opacity=".3"/><stop offset="1" stop-color="#E8634A" stop-opacity="0"/></linearGradient></defs>
        <path d="M${spark.map((v, i) => `${sx(i)} ${sy(v)}`).join(' L')} L${sx(13)} 38 L${sx(0)} 38z" fill="url(#pt-sp)"/><path d="M${spark.map((v, i) => `${sx(i)} ${sy(v)}`).join(' L')}" fill="none" stroke="#E8634A" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${sx(13)}" cy="${sy(spark[13])}" r="3.5" fill="#E8634A" stroke="#fff" stroke-width="1.5"/>`;
    }
    // feel and soreness: attributes and words only
    if (w('[data-wg="feel"]')) {
      const feel = s.checkin.feel, sore = s.checkin.sore || {};
      $$('[data-feel]', box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.feel === feel)));
      w('[data-feel-foot]').textContent = feel ? 'Got it. If today needs to be lighter, tell me.' : 'One tap. I use it to adjust your day.';
      $$('button[data-sore]', box).forEach((b) => { const v = sore[b.dataset.sore] || 0; b.setAttribute('aria-pressed', String(!!v)); $('i', b).style.background = SORE_C[v]; $('small', b).textContent = SORE_L[v]; });
      $$('g[data-sore]', box).forEach((gEl) => gEl.setAttribute('fill', SORE_C[sore[gEl.dataset.sore] || 0]));
    }
  }
  function setCheckin(patch) {
    const s = S(), before = s.checkin, next = { feel: before.feel ?? null, sore: { ...(before.sore || {}) }, ...patch };
    s.checkin = next; widgets(true);
    ctx.attempt(() => ctx.data.setCheckin(ctx.today, patch), () => { if (s.checkin === next) s.checkin = before; });
  }
  box.addEventListener('click', (e) => {
    if (ctx.frozen) return;
    const wb = e.target.closest('[data-w]');
    if (wb) {
      const a = D.waterAssignment(due()); if (!a) return;
      const cur = ctx.logOf(a) || { done: false, value: 0 }, value = Math.max(0, Math.min(20, Number(cur.value || 0) + Number(wb.dataset.w))), done = value >= Number(a.target_value);
      ctx.setLog(a, { value, done }); ctx.haptic('tick');
      paintCard(cardOf(a), ctx.logOf(a));
      if (done && !cur.done) ctx.toast('Water: done for today');
      refreshTop();
      return;
    }
    const so = e.target.closest('button[data-sore]');
    if (so) {
      const sore = { ...(S().checkin.sore || {}) }, k = so.dataset.sore; sore[k] = ((sore[k] || 0) + 1) % 3; if (!sore[k]) delete sore[k];
      ctx.haptic('tap'); setCheckin({ sore }); return;
    }
    const fb = e.target.closest('[data-feel]');
    if (fb) { ctx.haptic('tap'); setCheckin({ feel: fb.dataset.feel }); }
  });

  // The scene is drawn to the hero's real shape, so redraw whenever that shape changes (text wrapping, fonts, rotation).
  if (typeof ResizeObserver === 'function') {
    let last = '', raf = 0;
    new ResizeObserver((entries) => {
      const b = entries[0].contentRect, key = `${Math.round(b.width)}x${Math.round(b.height)}`;
      if (key === last || !b.width) return; last = key;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { try { if (ctx.S.ready) hero(); } catch { /* not on screen */ } });
    }).observe(root.querySelector('[data-hero-art]'));
  }
  return { draw, hero, marks };
}
