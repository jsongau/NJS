// Coach portal: boot, the sign-in gate, role routing, the nav, the toast with undo, the offline line and its queue,
// loading and load-failure states, and the day-complete card. The one module /fitness/portal loads. Screens live in
// views/ and each exports mount(root, ctx); they read rows only from ctx.S (the render cache filled from the data
// adapter) and write through ctx (setLog, attempt), never to their own copies.
//
// Writes are optimistic: the screen changes first, then the adapter is called. When it throws a PortalError the
// change is undone and the error's own sentence is shown in the toast. The one exception is a check-off made while
// offline: it stays on screen, waits in a queue on this device and is sent when the connection is back.
// Nothing here or in views/ calls the site's event tracker: what a client does in the portal is not an event.
import { createData } from './data.js';
import { haptic } from '../haptics.js';
import { ANIMALS, avatar } from './avatars.js';
import * as D from './derive.js';
import { $, $$, esc } from './util.js';
import { openModal } from './modal.js';
import { queuePut, queueHas, toastSide } from './gesture.js';
import { IC } from './views/icons.js';
import * as todayView from './views/today.js';
import * as weekView from './views/week.js';
import * as progressView from './views/progress.js';
import * as sendView from './views/send.js';
import * as meView from './views/me.js';
import * as coachView from './views/coach.js';
import * as focusView from './views/focus.js';

const root = document.getElementById('pt-root');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAV = {
  client: [['today', 'Today'], ['week', 'Week'], ['progress', 'Progress'], ['send', 'Send'], ['me', 'Me']],
  coach: [['coach', 'Clients'], ['week', 'Week'], ['progress', 'Progress'], ['send', 'Uploads'], ['me', 'Profile']],
};
const MODULES = { today: todayView, week: weekView, progress: progressView, send: sendView, me: meView, coach: coachView };
const freshUi = () => ({ range: 'week', paint: 'busy', day: null, upFor: null, heroF: null, seen: new Set(), cele: {}, sound: true, urls: new Map(), drafts: {},
  replies: {}, cheered: new Set(), hwKey: null, hwOrder: [], nudged: false, askFocus: false });

const ctx = {
  root, calm, haptic, data: null, demo: false, session: null, role: 'client',
  clientId: undefined,      // the client a coach is looking at; a client leaves it out
  clients: [],              // the coach's roster (listClients)
  inbox: null,              // the coach's unanswered uploads
  view: null, today: D.iso(new Date()),
  cache: {},                // rows from the adapter, per client. Dropped on sign-in, sign-out and role change
  ui: freshUi(),
  views: {},
  queue: [],                // check-offs made offline, waiting to be sent
};
// The rows for whoever is on screen: { profile, assignments, logs (Map), blocks, checkin, sessions, messages, submissions }.
Object.defineProperty(ctx, 'S', { get() { const k = ctx.clientId || 'me'; return ctx.cache[k] || (ctx.cache[k] = {}); } });
Object.defineProperty(ctx, 'readOnly', { get() { return ctx.role === 'coach'; } });
// A client whose coaching has ended or is paused sees everything and can change nothing.
Object.defineProperty(ctx, 'frozen', { get() { return ctx.role === 'client' && ['ended', 'paused'].includes(ctx.cache.me?.profile?.status); } });

/* ---------- Toast with undo ---------- */
// Six seconds, and the clock stops while it is touched or focused. Hidden means really hidden (no Tab stop, no
// taps). It sits above the tab bar unless that would cover the control just pressed; then it moves to the top.
const toastEl = $('[data-toast]', root), toastBtn = $('[data-toast-b]', root);
let toastT, undoFn, pressed = null, toastHold = false;
const TOAST_MS = 6000;
root.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-toast]')) pressed = e.target.closest('button, a, input, select, textarea, label') || e.target; }, true);
root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('[data-toast]')) pressed = e.target; }, true);
const hideToast = () => { clearTimeout(toastT); toastHold = false; toastEl.classList.remove('pt-on'); toastBtn.hidden = true; undoFn = null; };
const armToast = () => { clearTimeout(toastT); if (!toastHold) toastT = setTimeout(hideToast, TOAST_MS); };
ctx.toast = (msg, undo) => {
  $('[data-toast-t]', root).textContent = msg;
  toastBtn.hidden = !undo; undoFn = undo || null;
  // Decide where it goes before it shows (it rests 20px lower while hidden), so it never flashes over the control.
  toastEl.classList.remove('pt-up');
  const box = (el, dy = 0) => { const r = el.getBoundingClientRect(); return { top: r.top - dy, bottom: r.bottom - dy, left: r.left, right: r.right }; };
  const shown = toastEl.classList.contains('pt-on');
  if (pressed && pressed.isConnected && pressed.getClientRects().length && toastSide(box(toastEl, shown ? 0 : 20), box(pressed)) === 'top') toastEl.classList.add('pt-up');
  toastEl.classList.add('pt-on');
  armToast();
};
ctx.clearToast = hideToast;
toastBtn.addEventListener('click', () => { const fn = undoFn; hideToast(); fn?.(); });
// A mouse moving over it, a finger held on it, or keyboard focus inside it.
// The hold is never open-ended: twenty seconds at most, in case a "leave" never arrives.
let holdT;
const holdToast = (on) => { toastHold = on; clearTimeout(holdT); if (on) { clearTimeout(toastT); holdT = setTimeout(() => holdToast(false), 20000); } else if (toastEl.classList.contains('pt-on')) armToast(); };
// A mouse counts once it moves over the toast: a pointer that was already resting where the toast appeared has
// not asked for anything (and a tap leaves exactly such a resting pointer behind).
toastEl.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !toastHold) holdToast(true); });
toastEl.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') holdToast(false); });
toastEl.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') holdToast(true); });
['pointerup', 'pointercancel'].forEach((t) => toastEl.addEventListener(t, (e) => { if (e.pointerType !== 'mouse') holdToast(false); }));
toastEl.addEventListener('focusin', () => holdToast(true));
toastEl.addEventListener('focusout', () => holdToast(false));

/* ---------- Loading and writing ---------- */
const say = (e) => (e && e.name === 'PortalError' && e.message ? e.message : 'That did not work. Please try again.');
ctx.load = (force) => {
  const S = ctx.S, id = ctx.clientId;
  if (S.ready && !force) return Promise.resolve(S);
  if (S.loading) return S.loading;
  const t = ctx.today = D.iso(new Date()), d = ctx.data;
  S.loading = Promise.all([d.getProfile(id), d.listAssignments(id), d.listLogs({ from: D.addDays(t, -400), to: D.addDays(t, 1) }, id), d.listBlocks(id),
    d.getCheckin(t, id), d.listSessions(id), d.listMessages(id), d.listSubmissions(id)])
    .then(([profile, assignments, logs, blocks, checkin, sessions, messages, submissions]) => {
      Object.assign(S, { profile, assignments, logs: D.indexLogs(logs), blocks, checkin: checkin || { feel: null, sore: {} }, sessions, messages, submissions, ready: true });
      // Check-offs still waiting to be sent are newer than what the server knows.
      if (!id) for (const e of ctx.queue) { const k = D.logKey(e.assignment_id, e.on_date); S.logs.set(k, { assignment_id: e.assignment_id, on_date: e.on_date, done: false, value: null, note: null, ...S.logs.get(k), ...e.entry }); }
      return S;
    })
    .finally(() => { S.loading = null; });
  return S.loading;
};
// Run one adapter call. On a thrown error: undo the optimistic change, say why, and redraw. Resolves to { ok, value }.
ctx.attempt = async (call, rollback, { quiet = false } = {}) => {
  try { return { ok: true, value: await call() }; } catch (e) {
    try { rollback?.(); } catch { /* the rollback must never hide the message */ }
    if (!quiet) { ctx.toast(say(e)); haptic('warn'); }
    if (e?.code === 'auth') leave(); else ctx.redraw();
    return { ok: false, error: e };
  }
};

/* ---------- Check-offs made offline wait here and are sent when the connection is back ---------- */
const queueKeyName = () => 'njs-portal-queue:' + (ctx.session?.user?.id || '');
const keepQueue = () => { if (ctx.demo) return; try { if (ctx.queue.length) localStorage.setItem(queueKeyName(), JSON.stringify(ctx.queue)); else localStorage.removeItem(queueKeyName()); } catch { /* private mode: the queue lasts for the visit */ } };
const readQueue = () => { if (ctx.demo) return []; try { const q = JSON.parse(localStorage.getItem(queueKeyName()) || '[]'); return Array.isArray(q) ? q.filter((e) => e && e.assignment_id != null && e.on_date && e.entry) : []; } catch { return []; } };
ctx.isQueued = (assignmentId, date = ctx.today) => queueHas(ctx.queue.map((e) => ({ ...e, assignment_id: String(e.assignment_id) })), String(assignmentId), date);
let flushing = false;
async function flushQueue() {
  if (flushing || !ctx.queue.length || navigator.onLine === false || !ctx.session || ctx.role !== 'client') return 0;
  flushing = true; let sent = 0;
  try {
    while (ctx.queue.length) {
      const e = ctx.queue[0];
      try { const row = await ctx.data.setLog(e.assignment_id, e.on_date, e.entry); const k = D.logKey(e.assignment_id, e.on_date); if (row && ctx.cache.me?.logs) ctx.cache.me.logs.set(k, row); sent++; }
      catch (err) { if (err?.code === 'offline') break; /* refused for another reason: let it go rather than block the rest */ }
      ctx.queue = ctx.queue.slice(1); keepQueue();
    }
  } finally { flushing = false; }
  if (ctx.view === 'today') ctx.views.today.marks?.();
  return sent;
}
// One day's log for one homework, optimistic. `patch` is any of { done, value, note }.
ctx.setLog = (a, patch, date = ctx.today) => {
  const S = ctx.S, key = D.logKey(a.id, date), before = S.logs.get(key);
  const next = { assignment_id: a.id, on_date: date, done: false, value: a.target_value ?? null, note: null, ...before, ...patch };
  S.logs.set(key, next);
  const entry = { done: next.done, value: next.value, note: next.note };
  const park = () => { ctx.queue = queuePut(ctx.queue, { assignment_id: a.id, on_date: date, entry }); keepQueue(); if (ctx.view === 'today') ctx.views.today.marks?.(); };
  // Offline, as the client: keep it on screen and in the queue. Nothing is undone and nothing is lost.
  if (ctx.role === 'client' && (navigator.onLine === false || ctx.isQueued(a.id, date))) { park(); if (navigator.onLine !== false) flushQueue(); return Promise.resolve({ ok: true, queued: true }); }
  return ctx.data.setLog(a.id, date, entry).then((value) => { if (value && S.logs.get(key) === next) S.logs.set(key, value); return { ok: true, value }; }, (e) => {
    if (e?.code === 'offline' && ctx.role === 'client') { park(); return { ok: true, queued: true }; }
    if (S.logs.get(key) === next) { if (before) S.logs.set(key, before); else S.logs.delete(key); }
    ctx.toast(say(e)); haptic('warn');
    if (e?.code === 'auth') leave(); else ctx.redraw();
    return { ok: false, error: e };
  });
};
ctx.logOf = (a, date = ctx.today) => ctx.S.logs.get(D.logKey(a.id, date));
ctx.redraw = () => { if (ctx.view && ctx.S.ready) ctx.views[ctx.view]?.draw(); };
// Focus mode finished one: log it, keep the list where it is, say so.
ctx.logFocus = (a, value, byTap) => {
  ctx.setLog(a, { done: true, value });
  if (ctx.view === 'today') ctx.views.today.draw();
  ctx.toast(`Logged ${a.title}, +10 XP`); if (byTap) haptic('done'); ctx.maybeCelebrate();
};

/* ---------- Navigation, with a skeleton while rows load and a way out when they do not ---------- */
const loadEl = $('[data-load]', root), failEl = $('[data-fail]', root);
let skelT, slowT;
function loading(on, view) {
  clearTimeout(skelT); clearTimeout(slowT);
  if (!on) { loadEl.hidden = true; loadEl.classList.remove('pt-skel-on'); return; }
  failEl.hidden = true; loadEl.hidden = false; loadEl.classList.remove('pt-skel-on');
  // Shapes only if it takes longer than 300ms, so a fast load never flashes; after 10 seconds, offer Try again.
  skelT = setTimeout(() => loadEl.classList.add('pt-skel-on'), 300);
  slowT = setTimeout(() => { if (!ctx.S.ready && ctx.view === view) failed(view); }, 10000);
}
function failed(view) {
  loading(false);
  $$('.pt-view', root).forEach((s) => s.classList.remove('pt-on'));
  $('[data-fail-av]', failEl).innerHTML = avatar(ctx.cache.me?.profile?.avatar || 'otter');
  failEl.hidden = false; failEl.dataset.view = view;
}
$('[data-fail-retry]', root).addEventListener('click', () => { haptic('tap'); failEl.hidden = true; ctx.S.loading = null; ctx.go(failEl.dataset.view || ctx.view || 'today'); });
ctx.unseen = () => { const me = ctx.cache.me; return !!me?.submissions?.some((s) => s.feedback && !s.feedback_seen_at && !ctx.ui.seen.has(s.id)); };
ctx.drawNav = () => {
  const dot = ctx.role === 'client' && ctx.unseen();
  const html = NAV[ctx.role === 'coach' ? 'coach' : 'client'].map(([v, t]) => `<button type="button" class="pt-tab" data-go="${v}" ${ctx.view === v ? 'aria-current="page"' : ''}>${IC[v]}<span>${t}</span>${v === 'today' && dot ? '<i class="pt-dot" aria-hidden="true"></i><span class="sr">, new feedback</span>' : ''}</button>`).join('');
  // Keep the keyboard's place: the tab that was pressed is the tab that has focus after the redraw.
  const had = document.activeElement?.closest?.('[data-nav]') ? document.activeElement.dataset.go : null, where = had && document.activeElement.closest('[data-nav]');
  $$('[data-nav]', root).forEach((n) => { n.innerHTML = html; });
  if (had && where) $(`[data-go="${had}"]`, where)?.focus({ preventScroll: true });
};
ctx.go = async (v, { scroll = true } = {}) => {
  ctx.view = v;
  $$('.pt-view', root).forEach((s) => s.classList.toggle('pt-on', s.dataset.view === v && ctx.S.ready));
  ctx.drawNav();
  if (scroll) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  if (ctx.S.ready) loading(false); else loading(true, v);
  try { await ctx.load(); } catch (e) { if (e?.code === 'auth') { loading(false); ctx.toast(say(e)); leave(); } else if (ctx.view === v) failed(v); return; }
  if (ctx.view !== v) return;
  loading(false); failEl.hidden = true;
  $$('.pt-view', root).forEach((s) => s.classList.toggle('pt-on', s.dataset.view === v));
  root.classList.toggle('pt-frozen', ctx.frozen);
  ctx.views[v].draw();
  ctx.drawNav();
};
root.addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) { haptic('tap'); ctx.go(t.dataset.go); } });

/* ---------- Day complete: once per day ---------- */
const cele = document.createElement('dialog');
cele.className = 'pt-cele'; cele.setAttribute('aria-labelledby', 'pt-cele-h');
cele.innerHTML = `<div class="pt-card pt-cele-card"><span data-cele-av></span><p class="pt-kick">Day complete</p><h2 class="pt-h2" id="pt-cele-h">That's everything for today</h2>
  <p class="pt-muted">Day <b class="num" data-cele-n style="color:var(--ink)"></b> in a row. I can see it from here.</p><button type="button" class="pt-btn pt-sig" data-cele-ok>Done</button></div>`;
root.appendChild(cele);
cele.addEventListener('click', (e) => { if (e.target === cele || e.target.closest('[data-cele-ok]')) cele.close(); });
const celeKey = (t) => 'njs-portal-cele:' + (ctx.session?.user?.id || '') + ':' + t;
const celeSeen = (t) => { if (ctx.ui.cele[t]) return true; if (ctx.demo) return false; try { return localStorage.getItem(celeKey(t)) === '1'; } catch { return false; } };
ctx.confetti = (n = 60, host = root) => {
  if (calm) return;
  const box = document.createElement('div'); box.className = 'pt-confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#FF8A6B', '#FFB34D', '#12957F', '#7A5AF8', '#3E9FD6'];
  box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % 5]};animation-delay:${Math.random() * .5}s;animation-duration:${1.6 + Math.random() * 1.4}s;--r:${Math.random() * 720 - 360}deg;--x:${Math.random() * 120 - 60}px"></i>`).join('');
  host.appendChild(box); setTimeout(() => box.remove(), 3600);
};
ctx.maybeCelebrate = () => {
  if (ctx.role !== 'client' || ctx.frozen) return;
  const S = ctx.S, t = ctx.today, due = D.dueOn(S.assignments, t);
  if (!due.length || celeSeen(t) || !due.every((a) => ctx.logOf(a)?.done)) return;
  ctx.ui.cele[t] = true;
  if (!ctx.demo) { try { localStorage.setItem(celeKey(t), '1'); } catch { /* private mode: once per visit instead */ } }
  const opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
  setTimeout(() => {
    if (cele.open || $('dialog[open]', root)) return;
    ctx.clearToast();   // the "logged" toast does not sit under the card
    $('[data-cele-av]', cele).innerHTML = avatar(S.profile.avatar, 'go');
    $('[data-cele-n]', cele).textContent = D.streak(S.assignments, S.logs, t);
    // Focus goes back to what was pressed last (the check circle, or the Start button after focus mode).
    openModal(cele, { opener: () => (opener && opener.isConnected ? opener : pressed && pressed.isConnected ? pressed : $('.pt-view.pt-on [data-check]', root)) });
    $('[data-cele-ok]', cele).focus(); ctx.confetti(60, cele);
  }, 900);
};

/* ---------- Sign in: email, a 6-digit code, then pick your animal the first time ---------- */
// A real modal dialog: the page behind is inert. It has no Back or Esc way out, because there is nothing behind it
// to go back to; it opens again by itself if the browser closes it.
const gate = document.createElement('dialog');
gate.className = 'pt-gate'; gate.setAttribute('aria-labelledby', 'pt-gate-h');
gate.innerHTML = `<div class="pt-card pt-gate-card">
  <div class="pt-gate-art" data-gate-art></div>
  <form class="pt-gate-step" data-step="email" novalidate>
    <h2 class="pt-h1" id="pt-gate-h">Your coaching with Nathan</h2>
    <p class="pt-muted">Your homework, your week and my feedback, in one place. By invitation.</p>
    <label class="pt-f">Email <input class="pt-in" type="email" name="email" autocomplete="email" inputmode="email" enterkeyhint="send" placeholder="you@example.com" data-g-email></label>
    <p class="pt-gate-err" role="alert" data-g-err="email"></p>
    <button class="pt-btn pt-sig" type="submit" data-g-send>Email me a code</button>
    <p class="pt-gate-foot pt-muted"><a href="/fitness">Back to NJS Fitness</a></p>
  </form>
  <div class="pt-gate-step" data-step="code" hidden>
    <h2 class="pt-h1">Check your email</h2>
    <p class="pt-muted">Enter the 6-digit code I emailed to <b data-g-to></b>.<span data-g-any hidden> In this preview any 6 digits work.</span></p>
    <label class="pt-f pt-code">6-digit code <input class="pt-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" enterkeyhint="done" placeholder="000000" data-g-code></label>
    <p class="pt-gate-err" role="alert" data-g-err="code"></p>
    <button class="pt-btn pt-ghost" type="button" data-g-back>Use another email</button>
  </div>
  <div class="pt-gate-step pt-gate-pick" data-step="pick" hidden>
    <h2 class="pt-h1">Pick your animal</h2>
    <p class="pt-muted">It walks the trail with you. You can change it any time.</p>
    <div class="pt-avs" data-g-avs role="group" aria-label="Animals"></div>
    <button class="pt-btn pt-sig" type="button" data-g-go>Let's go</button>
  </div>
  <div class="pt-gate-step" data-step="none" hidden>
    <h2 class="pt-h1">Not invited yet</h2>
    <p class="pt-muted" data-g-none>This email is signed in, but Nathan has not added it to his coaching list. Ask him for an invite, then come back.</p>
    <button class="pt-btn pt-ghost" type="button" data-g-out>Use another email</button>
  </div>
</div>`;
root.appendChild(gate);
let gateWanted = false;
gate.addEventListener('cancel', (e) => e.preventDefault());
gate.addEventListener('close', () => { if (gateWanted) gate.showModal(); });
const hideGate = () => { gateWanted = false; if (gate.open) gate.close(); };
const G = { email: '', pick: 'otter', flow: false, pending: null };
const gStep = (name) => { $$('[data-step]', gate).forEach((s) => { s.hidden = s.dataset.step !== name; }); gate.dataset.at = name; };
const gErr = (which, msg) => { $(`[data-g-err="${which}"]`, gate).textContent = msg || ''; };
function showGate(step = 'email') {
  gStep(step); gErr('email'); gErr('code');
  if (!$('[data-gate-art]', gate).firstChild) $('[data-gate-art]', gate).innerHTML = ['owl', 'otter', 'fox', 'tiger', 'bunny'].map((a) => avatar(a)).join('');
  $('[data-g-any]', gate).hidden = !ctx.demo;
  $$('.pt-view', root).forEach((s) => s.classList.remove('pt-on')); loading(false); failEl.hidden = true;
  $$('[data-nav]', root).forEach((n) => { n.innerHTML = ''; });
  gateWanted = true;
  if (!gate.open) openModal(gate, { opener: null, back: false });
}
const codeIn = $('[data-g-code]', gate);
$('[data-step="email"]', gate).addEventListener('submit', async (e) => {
  e.preventDefault();
  const inp = $('[data-g-email]', gate), btn = $('[data-g-send]', gate);
  // The preview has nobody to email, so an empty box stands in for the made-up client.
  const v = inp.value.trim() || (ctx.demo ? 'ana@example.com' : '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { gErr('email', 'Type the email Nathan invited.'); inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
  inp.removeAttribute('aria-invalid'); gErr('email'); btn.disabled = true;
  try {
    await ctx.data.sendCode(v);
    G.email = v; $('[data-g-to]', gate).textContent = v; codeIn.value = ''; gStep('code'); codeIn.focus();
  } catch (err) { gErr('email', say(err)); }
  btn.disabled = false;
});
$('[data-g-back]', gate).addEventListener('click', () => { gStep('email'); $('[data-g-email]', gate).focus(); });
// One box: a paste, the keyboard's own code suggestion and typing all land in the same place.
codeIn.addEventListener('input', async () => {
  const v = codeIn.value.replace(/\D/g, '').slice(0, 6);
  if (v !== codeIn.value) codeIn.value = v;
  if (v.length < 6 || G.flow) return;
  G.flow = true; gErr('code'); codeIn.disabled = true;
  try {
    const session = await ctx.data.verifyCode(G.email, v);
    await afterCode(session);
  } catch (err) {
    codeIn.disabled = false; gErr('code', say(err)); codeIn.value = ''; codeIn.setAttribute('aria-invalid', 'true'); codeIn.focus(); haptic('warn');
  }
  codeIn.disabled = false;
  G.flow = false;
});
const pickedKey = (id) => 'njs-portal-picked:' + id;
// In the preview the avatar step shows only after the sign-in step was used, not when it opens already signed in.
let demoDirect = false;
const firstRun = (id) => { if (ctx.demo) return !demoDirect; try { return localStorage.getItem(pickedKey(id)) !== '1'; } catch { return false; } };
async function afterCode(session) {
  if (!session) throw new Error('no session');
  codeIn.removeAttribute('aria-invalid');
  if (session.role === 'none') { ctx.session = session; gStep('none'); return; }
  if (session.role === 'client' && firstRun(session.user.id)) {
    G.pending = session;
    let have = 'otter';
    try { have = (await ctx.data.getProfile())?.avatar || 'otter'; } catch { /* the picker still works */ }
    G.pick = ANIMALS[have] ? have : 'otter';
    $('[data-g-avs]', gate).innerHTML = Object.entries(ANIMALS).map(([id, a]) => `<button type="button" class="pt-av-pick" data-gav="${id}" aria-pressed="${id === G.pick}">${avatar(id)}<span>${esc(a.name)}</span></button>`).join('');
    gStep('pick'); $('[data-g-go]', gate).focus();
    return;
  }
  await enter(session);
}
$('[data-g-avs]', gate).addEventListener('click', (e) => {
  const b = e.target.closest('[data-gav]'); if (!b) return;
  G.pick = b.dataset.gav; haptic('tap');
  $$('[data-gav]', gate).forEach((x) => x.setAttribute('aria-pressed', x === b));
  const av = $('.av', b); av.classList.remove('go'); void av.getBoundingClientRect(); av.classList.add('go');
});
$('[data-g-go]', gate).addEventListener('click', async () => {
  const session = G.pending; if (!session) return;
  const btn = $('[data-g-go]', gate); btn.disabled = true;
  const r = await ctx.attempt(() => ctx.data.updateProfile({ avatar: G.pick }), null, { quiet: true });
  btn.disabled = false;
  if (!r.ok && r.error?.code === 'auth') return;
  if (!ctx.demo) { try { localStorage.setItem(pickedKey(session.user.id), '1'); } catch { /* asks again next time */ } }
  G.pending = null;
  await enter(session);
});
$('[data-g-out]', gate).addEventListener('click', () => ctx.signOut());

/* ---------- Roles ---------- */
let enteredKey = null, offMsg = null;
const keyOf = (s) => (s ? s.user.id + '|' + s.role : null);
function listen() {
  offMsg?.(); offMsg = null;
  const id = ctx.clientId, coach = ctx.role === 'coach';
  if (coach && !id) return;
  offMsg = ctx.data.onMessage(async (row) => {
    if (row && row.from_coach === coach) return; // my own message, already on screen
    const key = id || 'me';
    try { const list = await ctx.data.listMessages(id); if (ctx.cache[key]) ctx.cache[key].messages = list; } catch { return; }
    if ((ctx.clientId || 'me') === key && ['today', 'send', 'coach'].includes(ctx.view)) ctx.redraw();
    if (coach) ctx.views.coach.roster?.();
  }, id);
}
// The coach picks a client: every client screen then shows that person.
ctx.selectClient = async (id) => { ctx.clientId = id; ctx.ui.heroF = null; listen(); await ctx.go(ctx.view || 'coach', { scroll: false }); };
async function enter(session) {
  ctx.session = session; ctx.role = session.role; enteredKey = keyOf(session);
  if (session.role === 'none') { showGate('none'); return; }
  ctx.cache = {}; ctx.inbox = null; ctx.clients = []; ctx.clientId = undefined;
  // A fresh visit: the homework order, the answered cards and the picked day start over. Sound stays as it was.
  ctx.ui = { ...freshUi(), sound: ctx.ui.sound, urls: ctx.ui.urls, drafts: ctx.ui.drafts, cele: ctx.ui.cele };
  ctx.queue = session.role === 'client' ? (ctx.demo ? ctx.queue : readQueue()) : [];
  hideGate(); root.classList.remove('pt-frozen');
  $$('[data-as]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.as === ctx.role)));
  if (ctx.role === 'coach') {
    ctx.view = 'coach'; ctx.drawNav(); loading(true, 'coach');
    try { ctx.clients = await ctx.data.listClients(); } catch (e) { loading(false); ctx.toast(say(e)); if (e?.code === 'auth') leave(); return; }
    ctx.clientId = ctx.clients[0]?.user_id;
    listen();
    if (!ctx.clientId) { loading(false); $$('.pt-view', root).forEach((s) => s.classList.toggle('pt-on', s.dataset.view === 'coach')); ctx.views.coach.draw(); return; }
    await ctx.go('coach');
  } else { listen(); await ctx.go('today'); flushQueue(); }
}
function leave() { enteredKey = null; ctx.session = null; ctx.cache = {}; offMsg?.(); offMsg = null; $$('dialog[open]', root).forEach((d) => { if (d !== gate) d.close(); }); root.classList.remove('pt-frozen'); showGate('email'); $('[data-g-email]', gate).focus(); }
ctx.signOut = async () => { try { await ctx.data.signOut(); } catch { /* signed out here either way */ } leave(); };

/* ---------- Boot ---------- */
function shell() {
  // The sticky rail and the gate sit below whatever is pinned to the top (the Preview ribbon, the offline line).
  const top = $('[data-top]', root), fit = () => root.style.setProperty('--pt-top', top.offsetHeight + 'px');
  fit(); if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(top); else addEventListener('resize', fit);
  // Offline: one line under the header that says what still works. Back online: it says so for three seconds, then goes.
  const off = $('[data-off]', root); let backT;
  const net = (first) => {
    clearTimeout(backT);
    const offline = navigator.onLine === false;
    root.classList.toggle('pt-offline', offline);
    if (offline) { off.classList.remove('pt-back'); off.textContent = "You're offline. Check-offs are saved on this phone and will sync."; off.hidden = false; }
    else if (first === true || off.hidden) off.hidden = true;
    else {
      off.classList.add('pt-back'); off.textContent = 'Back online. Catching up.';
      flushQueue().then(() => { off.textContent = ctx.queue.length ? 'Back online. Still catching up.' : 'Back online. All caught up.'; backT = setTimeout(() => { off.hidden = true; off.classList.remove('pt-back'); }, 3000); });
    }
    ctx.views[ctx.view]?.net?.(offline);
  };
  net(true); addEventListener('online', net); addEventListener('offline', net);
}
async function boot() {
  ctx.data = await createData();
  ctx.demo = ctx.data.mode === 'demo';
  $('[data-ribbon]', root).hidden = !ctx.demo;
  if (ctx.data.fallback) console.info('Coach portal: running the preview.', ctx.data.fallback.message || ctx.data.fallback);
  for (const [name, mod] of Object.entries(MODULES)) ctx.views[name] = mod.mount($(`[data-view="${name}"]`, root), ctx);
  focusView.mount(root, ctx);
  shell();
  // The Preview ribbon's Client / Coach switch exists only on demo data.
  if (ctx.demo) $$('[data-as]', root).forEach((b) => b.addEventListener('click', () => { if (!ctx.session || ctx.session.role === 'none' || gate.open) return; haptic('select'); ctx.data.demo.setRole(b.dataset.as); }));
  ctx.data.onAuthChange((s) => {
    if (G.flow || G.pending) return;                 // the gate is finishing its own sign-in
    if (!s) { if (enteredKey) leave(); return; }
    if (keyOf(s) === enteredKey) return;              // the same person again (a tab regaining focus)
    enter(s);
  });
  let session = null;
  try { session = await ctx.data.getSession(); } catch (e) { ctx.toast(say(e)); }
  if (session) { demoDirect = ctx.demo; await enter(session); demoDirect = false; } else showGate('email');
  // Coming back to the tab: ask the adapter again, so a reply from the other side is there.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && enteredKey && ctx.S.ready && !$('dialog[open]', root)) ctx.load(true).then(ctx.redraw, () => {}); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ctx.view === 'today' && ctx.S.ready) ctx.views.today.hero?.(); }, 150); });
}
boot();
