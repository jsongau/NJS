// Coach portal: Me. The animal, the name Nathan uses, sleep and wake times (they shade the week), time zone and
// the daily reminder time. Every change saves by itself: the screen first, then the adapter, undone if it fails.
// A coach sees the same card for the client they picked, read only.
import { ANIMALS, avatar } from '../avatars.js';
import * as D from '../derive.js';
import { $, $$, esc } from '../util.js';

const ZONES = ['America/Los_Angeles', 'America/Denver', 'America/Phoenix', 'America/Chicago', 'America/New_York', 'America/Anchorage', 'Pacific/Honolulu'];
const ZONE_NAME = { 'America/Los_Angeles': 'Pacific time (Los Angeles)', 'America/Denver': 'Mountain time (Denver)', 'America/Phoenix': 'Arizona (Phoenix)', 'America/Chicago': 'Central time (Chicago)', 'America/New_York': 'Eastern time (New York)', 'America/Anchorage': 'Alaska (Anchorage)', 'Pacific/Honolulu': 'Hawaii (Honolulu)' };
const hhmm = (t) => (t ? String(t).slice(0, 5) : '');

export function mount(root, ctx) {
  root.innerHTML = `
    <div class="pt-card pt-me-hero">
      <span data-me-big></span>
      <h2 class="pt-h1" style="font-size:24px" data-me-name></h2>
      <span class="pt-muted" style="font-size:13px">Coached by Nathan since <span data-since></span></span>
    </div>
    <p class="pt-ro" data-ro hidden></p>
    <div class="pt-card pt-panel" style="margin-bottom:16px">
      <h3 class="pt-h2">Your animal</h3>
      <p class="pt-muted" style="margin:0 0 12px;font-size:14px">I see it next to your name.</p>
      <div class="pt-avs" data-avs></div>
    </div>
    <div class="pt-card pt-panel" style="display:grid;gap:14px">
      <h3 class="pt-h2">About you</h3>
      <label class="pt-f">What should I call you? <input class="pt-in" maxlength="60" autocomplete="given-name" data-in-name></label>
      <p class="pt-sleep-sum" data-sleep-sum></p>
      <svg class="pt-sleep-art" viewBox="0 0 320 44" aria-hidden="true" data-sleep-art></svg>
      <div class="pt-sleep-lbl" aria-hidden="true"><span>12 PM</span><span>12 AM</span><span>12 PM</span></div>
      <div class="pt-grid2">
        <label class="pt-f">I go to sleep around <input class="pt-in" type="time" data-in-sleep></label>
        <label class="pt-f">I wake up around <input class="pt-in" type="time" data-in-wake></label>
      </div>
      <label class="pt-f">Time zone
        <select class="pt-in" data-in-tz></select>
      </label>
      <label class="pt-f">Email me today's homework at <input class="pt-in" type="time" data-in-remind></label>
      <p class="pt-muted" style="margin:-6px 0 0;font-size:13px">One email a day, at this time, once reminders are switched on. Leave it empty for none.</p>
      <div class="pt-saved" role="status" data-saved>Saved</div>
    </div>
    <div class="pt-me-links"><a href="/fitness">NJS Fitness</a><button type="button" class="pt-btn pt-ghost" data-history hidden>Download my history</button><button type="button" class="pt-btn pt-ghost" data-out>Sign out</button></div>`;
  const q = (s) => $(s, root);
  const P = () => ctx.S.profile;

  function sleepArt() {
    const p = P(), art = q('[data-sleep-art]');
    if (!p.sleep_at || !p.wake_at) { art.innerHTML = '<rect x="10" y="26" width="300" height="12" rx="6" fill="var(--surface-2)"/>'; q('[data-sleep-sum]').textContent = 'Add both times to see your night.'; return; }
    const s = D.toMin(p.sleep_at), w = D.toMin(p.wake_at), X = (m) => 10 + (((m - 720 + 1440) % 1440) / 1440) * 300;
    const x1 = X(s), x2 = X(w), hrs = ((w - s + 1440) % 1440) / 60;
    art.innerHTML = `<rect x="10" y="26" width="300" height="12" rx="6" fill="var(--surface-2)"/>
      <rect x="${x1}" y="26" width="${Math.max(6, x2 - x1)}" height="12" rx="6" fill="#2B2F4A"/>
      <g transform="translate(${x1 - 8} 4)"><path d="M10 2a8 8 0 1 0 6 13A9 9 0 0 1 10 2z" fill="#4B4F70"/></g>
      <g transform="translate(${x2 - 8} 4)"><circle cx="8" cy="9" r="4.5" fill="#F0A93B"/><path d="M8 0v2.5M8 15.5V18M0 9h2.5M13.5 9H16M2.3 3.3l1.8 1.8M11.9 12.9l1.8 1.8M2.3 14.7l1.8-1.8M11.9 5.1l1.8-1.8" stroke="#F0A93B" stroke-width="1.4" stroke-linecap="round"/></g>
`;
    q('[data-sleep-sum]').textContent = `${hrs.toFixed(hrs % 1 ? 1 : 0)} h of sleep`;
  }
  function draw() {
    const p = P(), ro = ctx.readOnly || ctx.frozen;
    q('[data-history]').hidden = !ctx.frozen;
    q('[data-me-big]').innerHTML = avatar(p.avatar);
    q('[data-me-name]').textContent = p.display_name;
    q('[data-since]').textContent = p.started_on ? D.parseDate(p.started_on).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : 'the start';
    q('[data-ro]').hidden = !ro; q('[data-ro]').textContent = ctx.frozen ? 'Your coaching has wrapped up, so this page is for looking back. Everything is yours to keep.' : ro ? `This is ${p.display_name}'s profile. Only they can change it.` : '';
    q('[data-avs]').innerHTML = Object.entries(ANIMALS).map(([id, a]) => `<button type="button" class="pt-av-pick" data-av="${id}" aria-pressed="${id === p.avatar}" ${ro ? 'disabled' : ''}>${avatar(id)}${esc(a.name)}</button>`).join('');
    const tz = q('[data-in-tz]'), zones = ZONES.includes(p.tz) || !p.tz ? ZONES : [p.tz, ...ZONES];
    tz.innerHTML = zones.map((z) => `<option value="${esc(z)}" ${z === p.tz ? 'selected' : ''}>${esc(ZONE_NAME[z] || z)}</option>`).join('');
    // Never overwrite a box someone is typing in.
    const set = (sel, v) => { const el = q(sel); if (document.activeElement !== el) el.value = v; el.disabled = ro; };
    set('[data-in-name]', p.display_name); set('[data-in-sleep]', hhmm(p.sleep_at)); set('[data-in-wake]', hhmm(p.wake_at)); set('[data-in-remind]', hhmm(p.remind_at));
    tz.disabled = ro; q('[data-out]').hidden = false;
    sleepArt();
  }

  let savedT;
  const saved = () => { const s = q('[data-saved]'); s.textContent = 'Saved'; s.classList.add('pt-on'); clearTimeout(savedT); savedT = setTimeout(() => s.classList.remove('pt-on'), 1600); };
  // Optimistic: the profile on screen changes now; the adapter is told after a short pause so typing a name is one call.
  const timers = {};
  function save(patch, wait = 0) {
    if (ctx.readOnly || ctx.frozen) return;
    const p = P(), before = Object.fromEntries(Object.keys(patch).map((k) => [k, p[k]]));
    Object.assign(p, patch);
    const key = Object.keys(patch).join(), first = timers[key]?.before || before;
    clearTimeout(timers[key]?.t);
    timers[key] = { before: first, t: setTimeout(async () => {
      delete timers[key];
      const r = await ctx.attempt(() => ctx.data.updateProfile(patch), () => Object.assign(p, first));
      if (r.ok) saved();
    }, wait) };
  }
  q('[data-avs]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-av]'); if (!b || ctx.readOnly || ctx.frozen) return;
    save({ avatar: b.dataset.av }); ctx.haptic('select'); ctx.ui.heroF = null;
    $$('[data-av]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    q('[data-me-big]').innerHTML = avatar(b.dataset.av, 'go');
  });
  q('[data-in-name]').addEventListener('input', (e) => { const v = e.target.value.trim(); if (!v) return; save({ display_name: v }, 500); q('[data-me-name]').textContent = v; });
  q('[data-in-name]').addEventListener('blur', (e) => { if (!e.target.value.trim()) e.target.value = P().display_name; });
  [['[data-in-sleep]', 'sleep_at'], ['[data-in-wake]', 'wake_at']].forEach(([s, k]) => q(s).addEventListener('input', (e) => { if (e.target.value) { save({ [k]: e.target.value }, 300); sleepArt(); } }));
  q('[data-in-remind]').addEventListener('input', (e) => save({ remind_at: e.target.value || null }, 300));
  q('[data-in-tz]').addEventListener('change', (e) => save({ tz: e.target.value }));
  q('[data-out]').addEventListener('click', () => ctx.signOut());
  // Everything logged, as a file that opens in any spreadsheet. Built on this device from the rows already here.
  q('[data-history]').addEventListener('click', () => {
    const s = ctx.S, cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`, name = new Map(s.assignments.map((a) => [a.id, a.title]));
    const rows = [...s.logs.values()].sort((a, b) => a.on_date.localeCompare(b.on_date)).map((l) => [l.on_date, name.get(l.assignment_id) || 'Homework', l.done ? 'done' : 'not done', l.value ?? '', l.note ?? ''].map(cell).join(','));
    const url = URL.createObjectURL(new Blob([['Date,Homework,State,Amount,Note', ...rows].join('\n')], { type: 'text/csv' })), a = document.createElement('a');
    a.href = url; a.download = 'my-coaching-history.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    ctx.toast('Saved to your downloads.');
  });

  return { draw };
}
