// Coach portal: boot, the sign-in gate, role routing, the nav, the toast with undo, the offline banner and the
// day-complete card. The one module /fitness/portal loads. Screens live in views/ and each exports
// mount(root, ctx); they read rows only from ctx.S (the render cache filled from the data adapter) and write
// through ctx (setLog, attempt), never to their own copies.
//
// Writes are optimistic: the screen changes first, then the adapter is called. When it throws a PortalError the
// change is undone and the error's own sentence is shown in the toast.
// Nothing here or in views/ calls the site's event tracker: what a client does in the portal is not an event.
import { createData } from './data.js';
import { haptic } from '../haptics.js';
import { ANIMALS, avatar } from './avatars.js';
import * as D from './derive.js';
import { $, $$, esc } from './util.js';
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

const ctx = {
  root, calm, haptic, data: null, demo: false, session: null, role: 'client',
  clientId: undefined,      // the client a coach is looking at; a client leaves it out
  clients: [],              // the coach's roster (listClients)
  inbox: null,              // the coach's unanswered uploads
  view: null, today: D.iso(new Date()),
  cache: {},                // rows from the adapter, per client. Dropped on sign-in, sign-out and role change
  ui: { range: 'week', paint: 'busy', upFor: null, heroF: null, seen: new Set(), cele: {}, sound: true, urls: new Map(), drafts: {} },
  views: {},
};
// The rows for whoever is on screen: { profile, assignments, logs (Map), blocks, checkin, sessions, messages, submissions }.
Object.defineProperty(ctx, 'S', { get() { const k = ctx.clientId || 'me'; return ctx.cache[k] || (ctx.cache[k] = {}); } });
Object.defineProperty(ctx, 'readOnly', { get() { return ctx.role === 'coach'; } });

/* ---------- Toast with undo ---------- */
let toastT, undoFn;
ctx.toast = (msg, undo) => {
  $('[data-toast-t]', root).textContent = msg;
  $('[data-toast-b]', root).hidden = !undo; undoFn = undo || null;
  $('[data-toast]', root).classList.add('pt-on');
  clearTimeout(toastT); toastT = setTimeout(() => $('[data-toast]', root).classList.remove('pt-on'), 4200);
};
$('[data-toast-b]', root).addEventListener('click', () => { const fn = undoFn; undoFn = null; $('[data-toast]', root).classList.remove('pt-on'); fn?.(); });

/* ---------- Loading and writing ---------- */
const say = (e) => (e && e.name === 'PortalError' && e.message ? e.message : 'That did not work. Please try again.');
ctx.load = (force) => {
  const S = ctx.S, id = ctx.clientId;
  if (S.ready && !force) return Promise.resolve(S);
  if (S.loading) return S.loading;
  const t = ctx.today = D.iso(new Date()), d = ctx.data;
  S.loading = Promise.all([d.getProfile(id), d.listAssignments(id), d.listLogs({ from: D.addDays(t, -400), to: D.addDays(t, 1) }, id), d.listBlocks(id),
    d.getCheckin(t, id), d.listSessions(id), d.listMessages(id), d.listSubmissions(id)])
    .then(([profile, assignments, logs, blocks, checkin, sessions, messages, submissions]) => Object.assign(S, {
      profile, assignments, logs: D.indexLogs(logs), blocks, checkin: checkin || { feel: null, sore: {} }, sessions, messages, submissions, ready: true }))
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
// One day's log for one homework, optimistic. `patch` is any of { done, value, note }.
ctx.setLog = (a, patch, date = ctx.today) => {
  const S = ctx.S, key = D.logKey(a.id, date), before = S.logs.get(key);
  const next = { assignment_id: a.id, on_date: date, done: false, value: a.target_value ?? null, note: null, ...before, ...patch };
  S.logs.set(key, next);
  return ctx.attempt(() => ctx.data.setLog(a.id, date, { done: next.done, value: next.value, note: next.note }),
    () => { if (S.logs.get(key) === next) { if (before) S.logs.set(key, before); else S.logs.delete(key); } })
    .then((r) => { if (r.ok && r.value && S.logs.get(key) === next) S.logs.set(key, r.value); return r; });
};
ctx.logOf = (a, date = ctx.today) => ctx.S.logs.get(D.logKey(a.id, date));
ctx.redraw = () => { if (ctx.view && ctx.S.ready) ctx.views[ctx.view]?.draw(); };

/* ---------- Navigation ---------- */
ctx.unseen = () => { const me = ctx.cache.me; return !!me?.submissions?.some((s) => s.feedback && !s.feedback_seen_at && !ctx.ui.seen.has(s.id)); };
ctx.drawNav = () => {
  const dot = ctx.role === 'client' && ctx.unseen();
  const html = NAV[ctx.role === 'coach' ? 'coach' : 'client'].map(([v, t]) => `<button type="button" class="pt-tab" data-go="${v}" ${ctx.view === v ? 'aria-current="page"' : ''}>${IC[v]}<span>${t}</span>${v === 'today' && dot ? '<i class="pt-dot" role="img" aria-label="new feedback"></i>' : ''}</button>`).join('');
  $$('[data-nav]', root).forEach((n) => { n.innerHTML = html; });
};
ctx.go = async (v, { scroll = true } = {}) => {
  ctx.view = v;
  $$('.pt-view', root).forEach((s) => s.classList.toggle('pt-on', s.dataset.view === v && ctx.S.ready));
  ctx.drawNav();
  if (scroll) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  $('[data-load]', root).hidden = !!ctx.S.ready;
  try { await ctx.load(); } catch (e) { ctx.toast(say(e)); if (e?.code === 'auth') leave(); return; }
  if (ctx.view !== v) return;
  $('[data-load]', root).hidden = true;
  $$('.pt-view', root).forEach((s) => s.classList.toggle('pt-on', s.dataset.view === v));
  ctx.views[v].draw();
  ctx.drawNav();
};
root.addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) { haptic('tap'); ctx.go(t.dataset.go); } });

/* ---------- Day complete: once per day ---------- */
const cele = document.createElement('dialog');
cele.className = 'pt-cele'; cele.setAttribute('aria-labelledby', 'pt-cele-h');
cele.innerHTML = `<div class="pt-card pt-cele-card"><span data-cele-av></span><p class="pt-kick">Day complete</p><h2 class="pt-h2" id="pt-cele-h">Everything done today</h2>
  <p class="pt-muted"><b class="num" data-cele-n style="color:var(--ink)"></b>-day streak. Nathan can see it.</p><button type="button" class="pt-btn pt-sig" data-cele-ok>Nice</button></div>`;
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
  if (ctx.role !== 'client') return;
  const S = ctx.S, t = ctx.today, due = D.dueOn(S.assignments, t);
  if (!due.length || celeSeen(t) || !due.every((a) => ctx.logOf(a)?.done)) return;
  ctx.ui.cele[t] = true;
  if (!ctx.demo) { try { localStorage.setItem(celeKey(t), '1'); } catch { /* private mode: once per visit instead */ } }
  haptic('done');
  setTimeout(() => {
    if (cele.open || $('dialog[open]', root)) return;
    $('[data-cele-av]', cele).innerHTML = avatar(S.profile.avatar, 'go');
    $('[data-cele-n]', cele).textContent = D.streak(S.assignments, S.logs, t);
    cele.showModal(); $('[data-cele-ok]', cele).focus(); ctx.confetti(60, cele);
  }, 900);
};

/* ---------- Sign in: email, a 6-digit code, then pick your animal the first time ---------- */
const gate = document.createElement('div');
gate.className = 'pt-gate'; gate.hidden = true;
gate.innerHTML = `<div class="pt-card pt-gate-card">
  <div class="pt-gate-art" data-gate-art></div>
  <form class="pt-gate-step" data-step="email" novalidate>
    <h2 class="pt-h1">Your coaching</h2>
    <p class="pt-muted">Homework, your week and form checks with Nathan. For invited clients.</p>
    <label class="pt-f">Email <input class="pt-in" type="email" name="email" autocomplete="email" inputmode="email" enterkeyhint="send" placeholder="you@example.com" data-g-email></label>
    <p class="pt-gate-err" role="alert" data-g-err="email"></p>
    <button class="pt-btn pt-sig" type="submit" data-g-send>Email me a code</button>
    <p class="pt-gate-foot pt-muted"><a href="/fitness">Back to NJS Fitness</a></p>
  </form>
  <div class="pt-gate-step" data-step="code" hidden>
    <h2 class="pt-h1">Check your email</h2>
    <p class="pt-muted">Type the 6-digit code we sent to <b data-g-to></b>.<span data-g-any hidden> In this preview any 6 digits work.</span></p>
    <div class="pt-code" data-code></div>
    <p class="pt-gate-err" role="alert" data-g-err="code"></p>
    <button class="pt-btn pt-ghost" type="button" data-g-back>Use another email</button>
  </div>
  <div class="pt-gate-step" data-step="pick" hidden>
    <h2 class="pt-h1">Pick your animal</h2>
    <p class="pt-muted">It walks your trail every day as you finish homework. You can change it later.</p>
    <div class="pt-avs" data-g-avs></div>
    <button class="pt-btn pt-sig" type="button" data-g-go>Start</button>
  </div>
  <div class="pt-gate-step" data-step="none" hidden>
    <h2 class="pt-h1">Not invited yet</h2>
    <p class="pt-muted" data-g-none>This email is signed in, but Nathan has not added it to his coaching list. Ask him for an invite, then come back.</p>
    <button class="pt-btn pt-ghost" type="button" data-g-out>Use another email</button>
  </div>
</div>`;
root.appendChild(gate);
const G = { email: '', pick: 'otter', flow: false, pending: null };
const gStep = (name) => { $$('[data-step]', gate).forEach((s) => { s.hidden = s.dataset.step !== name; }); };
const gErr = (which, msg) => { $(`[data-g-err="${which}"]`, gate).textContent = msg || ''; };
function showGate(step = 'email') {
  gate.hidden = false; gStep(step); gErr('email'); gErr('code');
  if (!$('[data-gate-art]', gate).firstChild) $('[data-gate-art]', gate).innerHTML = ['owl', 'otter', 'fox', 'tiger', 'bunny'].map((a) => avatar(a)).join('');
  $('[data-g-any]', gate).hidden = !ctx.demo;
  $$('.pt-view', root).forEach((s) => s.classList.remove('pt-on')); $('[data-load]', root).hidden = true;
  $$('[data-nav]', root).forEach((n) => { n.innerHTML = ''; });
}
$('[data-code]', gate).innerHTML = Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" maxlength="1" aria-label="Digit ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'}>`).join('');
const codeIns = () => $$('[data-code] input', gate);
$('[data-step="email"]', gate).addEventListener('submit', async (e) => {
  e.preventDefault();
  const inp = $('[data-g-email]', gate), btn = $('[data-g-send]', gate);
  // The preview has nobody to email, so an empty box stands in for the made-up client.
  const v = inp.value.trim() || (ctx.demo ? 'ana@example.com' : '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { gErr('email', 'Type the email Nathan invited.'); inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
  inp.removeAttribute('aria-invalid'); gErr('email'); btn.disabled = true;
  try {
    await ctx.data.sendCode(v);
    G.email = v; $('[data-g-to]', gate).textContent = v; codeIns().forEach((x) => { x.value = ''; }); gStep('code'); codeIns()[0].focus();
  } catch (err) { gErr('email', say(err)); }
  btn.disabled = false;
});
$('[data-g-back]', gate).addEventListener('click', () => { gStep('email'); $('[data-g-email]', gate).focus(); });
$('[data-code]', gate).addEventListener('input', async (e) => {
  const ins = codeIns(), i = ins.indexOf(e.target), v = e.target.value.replace(/\D/g, '');
  if (v.length > 1) v.split('').slice(0, 6).forEach((d, k) => { if (ins[k]) ins[k].value = d; }); else e.target.value = v;
  if (v && i < 5) ins[Math.min(5, i + v.length)].focus();
  if (!ins.every((x) => x.value) || G.flow) return;
  G.flow = true; gErr('code'); ins.forEach((x) => { x.disabled = true; });
  try {
    const session = await ctx.data.verifyCode(G.email, ins.map((x) => x.value).join(''));
    await afterCode(session);
  } catch (err) {
    gErr('code', say(err)); ins.forEach((x) => { x.disabled = false; x.value = ''; }); ins[0].focus(); haptic('warn');
  }
  ins.forEach((x) => { x.disabled = false; });
  G.flow = false;
});
$('[data-code]', gate).addEventListener('keydown', (e) => { const ins = codeIns(), i = ins.indexOf(e.target); if (e.key === 'Backspace' && !e.target.value && i > 0) ins[i - 1].focus(); });
const pickedKey = (id) => 'njs-portal-picked:' + id;
const firstRun = (id) => { if (ctx.demo) return true; try { return localStorage.getItem(pickedKey(id)) !== '1'; } catch { return false; } };
async function afterCode(session) {
  if (!session) throw new Error('no session');
  if (session.role === 'none') { ctx.session = session; gStep('none'); return; }
  if (session.role === 'client' && firstRun(session.user.id)) {
    G.pending = session;
    let have = 'otter';
    try { have = (await ctx.data.getProfile())?.avatar || 'otter'; } catch { /* the picker still works */ }
    G.pick = ANIMALS[have] ? have : 'otter';
    $('[data-g-avs]', gate).innerHTML = Object.entries(ANIMALS).map(([id, a]) => `<button type="button" class="pt-av-pick" data-gav="${id}" aria-pressed="${id === G.pick}">${avatar(id)}${esc(a.name)}</button>`).join('');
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
  const r = await ctx.attempt(() => ctx.data.updateProfile({ avatar: G.pick }), null);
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
  ctx.cache = {}; ctx.inbox = null; ctx.clients = []; ctx.clientId = undefined; ctx.ui.heroF = null; ctx.ui.upFor = null;
  gate.hidden = true;
  $$('[data-as]', root).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.as === ctx.role)));
  if (ctx.role === 'coach') {
    $('[data-load]', root).hidden = false; ctx.view = 'coach'; ctx.drawNav();
    try { ctx.clients = await ctx.data.listClients(); } catch (e) { ctx.toast(say(e)); if (e?.code === 'auth') leave(); return; }
    ctx.clientId = ctx.clients[0]?.user_id;
    listen();
    if (!ctx.clientId) { $('[data-load]', root).hidden = true; $$('.pt-view', root).forEach((s) => s.classList.toggle('pt-on', s.dataset.view === 'coach')); ctx.views.coach.draw(); return; }
    await ctx.go('coach');
  } else { listen(); await ctx.go('today'); }
}
function leave() { enteredKey = null; ctx.session = null; ctx.cache = {}; offMsg?.(); offMsg = null; $$('dialog[open]', root).forEach((d) => d.close()); showGate('email'); }
ctx.signOut = async () => { try { await ctx.data.signOut(); } catch { /* signed out here either way */ } leave(); };

/* ---------- Boot ---------- */
function shell() {
  // The sticky rail and the gate sit below whatever is pinned to the top (the Preview ribbon, the offline line).
  const top = $('[data-top]', root), fit = () => root.style.setProperty('--pt-top', top.offsetHeight + 'px');
  fit(); if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(top); else addEventListener('resize', fit);
  const off = $('[data-off]', root), net = () => { off.hidden = navigator.onLine !== false; };
  net(); addEventListener('online', net); addEventListener('offline', net);
}
async function boot() {
  shell();
  ctx.data = await createData();
  ctx.demo = ctx.data.mode === 'demo';
  $('[data-ribbon]', root).hidden = !ctx.demo;
  if (ctx.data.fallback) console.info('Coach portal: running the preview.', ctx.data.fallback.message || ctx.data.fallback);
  for (const [name, mod] of Object.entries(MODULES)) ctx.views[name] = mod.mount($(`[data-view="${name}"]`, root), ctx);
  focusView.mount(root, ctx);
  // The Preview ribbon's Client / Coach switch exists only on demo data.
  if (ctx.demo) $$('[data-as]', root).forEach((b) => b.addEventListener('click', () => { if (!ctx.session || ctx.session.role === 'none' || !gate.hidden) return; haptic('select'); ctx.data.demo.setRole(b.dataset.as); }));
  ctx.data.onAuthChange((s) => {
    if (G.flow || G.pending) return;                 // the gate is finishing its own sign-in
    if (!s) { if (enteredKey) leave(); return; }
    if (keyOf(s) === enteredKey) return;              // the same person again (a tab regaining focus)
    enter(s);
  });
  let session = null;
  try { session = await ctx.data.getSession(); } catch (e) { ctx.toast(say(e)); }
  if (session) await enter(session); else showGate('email');
  // Coming back to the tab: ask the adapter again, so a reply from the other side is there.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && enteredKey && ctx.S.ready && !$('dialog[open]', root)) ctx.load(true).then(ctx.redraw, () => {}); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ctx.view === 'today' && ctx.S.ready) ctx.views.today.hero?.(); }, 150); });
}
boot();
