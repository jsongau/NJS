// NJS Fitness pages (2026-11-09, v3): the Thursday calendar, the start bar and the booking request.
// The calendar shows Jay's Thursday at Brea: a class at 6 PM (the 6 AM class ended 2026-12-26), booked hours from his current
// clients, everything else open. Until live availability ships (wave F3), the open hours are a
// request: Jay confirms each one by email. The request goes to lead-intake as a "train" lead.
import { $, $$ } from './util.js';
import { track } from './track.js';
import { haptic } from './haptics.js';
import { GYMS, PARTS, gymMode, daySched, slotMinutes, fmtHour, slotValue } from './places.js';

const ENDPOINT = 'https://cedunmyttprzgslthuyk.supabase.co/functions/v1/lead-intake';
const HOURS = GYMS.brea.hours;
const CLASS = new Set(Object.keys(GYMS.brea.blocks).map(Number));
const BOOKED = GYMS.brea.booked;
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ERR = {
  name: 'Add your name so I know who to write back to.',
  email: 'That email doesn\'t look right. Check it and try again.',
  other: 'That didn\'t send. Try again, or email natejmsong@gmail.com.',
  rate: 'A few too many tries. Give it a few minutes.',
  net: 'No connection. Check your signal and try again.',
};

const fmt = (h) => (h % 12 || 12) + ':00 ' + (h < 12 ? 'AM' : 'PM');
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const openHours = (d, now) => HOURS.filter((h) => !CLASS.has(h) && !BOOKED.has(h) && !(iso(d) === iso(now) && h <= now.getHours())).length;
// Restart a one-shot CSS animation: drop the class, force a style pass, add it again.
const replay = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };
const label = (d, h) => 'Thu ' + MON[d.getMonth()] + ' ' + d.getDate() + ' · ' + fmt(h);

// The next four Thursdays, counted from today in the visitor's clock. A Thursday whose hours have
// all passed is skipped.
function thursdays(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  while (d.getDay() !== 4 || (iso(d) === iso(now) && now.getHours() >= HOURS[HOURS.length - 1])) d.setDate(d.getDate() + 1);
  const out = [];
  for (let i = 0; i < 4; i++) { out.push(new Date(d)); d.setDate(d.getDate() + 7); }
  return out;
}

// The gyms with a set schedule, in the order the calendar shows them.
const CAL_LOCS = ['brea', 'rsm', 'corona', 'home'];
// Your residence in the home calendar (Jay, 2026-12-26): every day, always by request. It is not a gym, so it stays out of GYMS (and off the map).
const CAL_HOME = { region: 'Your residence', slug: 'in-home', short: 'Every day' };
// The days the calendar offers for a gym, from tomorrow: the booking step takes no same-day requests, so a
// time picked here always exists there. A gym open every day has seven open days; 9Round has four (the tiles
// still show all seven, with the others greyed).
function gymDays(loc, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const want = GYMS[loc].days.length === 7 ? 7 : 4;
  const out = [];
  for (let i = 0; i < 60 && out.length < want; i++, d.setDate(d.getDate() + 1)) {
    if (gymMode(loc, d.getDay())) out.push(new Date(d));
  }
  return out;
}
const isPast = (d, h, now) => iso(d) === iso(now) && h <= now.getHours() + now.getMinutes() / 60;
function gymOpen(loc, d, now) {
  const p = daySched(loc, d.getDay());
  return p.hours.filter((h) => p.open.has(h) && !p.booked.has(h) && !isPast(d, h, now)).length;
}

// The calendar on the Fitness home: pick a gym, a day and an open time, then carry it to the booking step.
function mountCalendar(form) {
  const cal = $('[data-nf-cal]');
  if (!cal) return;
  const locs = $('[data-nf-locs]', cal), days = $('[data-nf-days]', cal), slots = $('[data-nf-slots]', cal), pick = $('[data-nf-pick]', cal), go = $('[data-nf-go]', cal);
  const bar = $('[data-nf-bar]'), barGo = $('[data-nf-bar-go]'), badge = $('[data-nf-when]', cal);
  const now = new Date();
  const G = (k) => (k === 'home' ? CAL_HOME : GYMS[k]);
  const daysOf = (k) => (k === 'home' ? Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1 + i)) : gymDays(k, now));
  const modeOf = (k, dow) => (k === 'home' ? 'parts' : gymMode(k, dow));
  let loc = 'brea', list = daysOf(loc), day = 0, hour = null;
  const mode = () => (list[day] ? modeOf(loc, list[day].getDay()) : null);

  // Always the next seven days, in the same seven tiles (Jay, 2026-12-26): a day this gym does not take is greyed, not dropped, so the
  // row keeps its shape when the gym changes. data-i is still the index into the gym's own list of open days.
  const drawDays = () => {
    const week = Array.from({ length: 7 }, (_, k) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1 + k));
    days.innerHTML = week.map((x) => { const i = list.findIndex((y) => iso(y) === iso(x)), top = '<small>' + DOW[x.getDay()] + '</small><b>' + x.getDate() + '</b><small>' + MON[x.getMonth()] + '</small>';
      return i < 0 ? '<button type="button" class="nf-day nf-day-off" disabled aria-label="' + DOW[x.getDay()] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ', I am not at this gym that day">' + top + '<small class="nf-day-n">Not here</small></button>'
        : '<button type="button" class="nf-day" aria-pressed="' + (i === day) + '" data-i="' + i + '">' + top + '<small class="nf-day-n">' + (modeOf(loc, x.getDay()) === 'sched' ? gymOpen(loc, x, now) + ' available' : 'By request') + '</small></button>'; }).join('');
    days.dataset.n = 7;
  };

  const drawSlots = () => {
    const d = list[day];
    if (!d) { slots.innerHTML = '<li class="nf-fine" style="grid-column:1/-1">No set hours in the next weeks. <a href="/fitness/book?loc=' + G(loc).slug + '">Send a request</a> and I promptly reach out with my availability.</li>'; return; }
    if (mode() === 'parts') {
      // No set hours this day: the visitor asks for a part of the day and Jay replies with a time.
      slots.innerHTML = PARTS.map(([k, t]) => '<li class="nf-slot-p"><button type="button" class="nf-slot" data-part="' + k + '" aria-pressed="' + (k === hour) + '"><span><b>' + k + '</b>' + t + '</span><em>By Request</em></button></li>').join('');
      return;
    }
    const p = daySched(loc, d.getDay());
    const starts = Object.keys(p.blocks).map(Number);
    const inside = (h) => starts.some((s0) => h > s0 && h < s0 + p.blocks[s0][2]);
    slots.innerHTML = p.hours.filter((h) => !inside(h)).map((h) => {
      const blk = p.blocks[h];
      if (blk) return '<li' + (blk[2] > 1 ? ' class="nf-slot-w"' : '') + '><button type="button" class="nf-slot is-class" disabled>' + (blk[2] > 1 ? fmtHour(h).replace(':00', '') + ' to ' + fmtHour(h + blk[2]).replace(':00', '') : fmtHour(h)) + '<em>Group Class</em></button></li>';
      const booked = p.booked.has(h), past = isPast(d, h, now), off = booked || past || !p.open.has(h);
      return '<li><button type="button" class="nf-slot" data-h="' + h + '" aria-pressed="' + (h === hour) + '"' + (off ? ' disabled' : '') + '>' + fmtHour(h) + '<em>' + (booked ? 'Reserved' : past ? 'Past' : off ? 'Held' : 'Available') + '</em></button></li>';
    }).join('');
  };
  const render = () => {
    const base = '/fitness/book?loc=' + G(loc).slug;
    if (hour === null) {
      pick.innerHTML = '<b>' + (mode() === 'parts' ? 'Select Your Preferred Time Window' : 'Select an available time') + '</b>Times are Pacific.';
      go.setAttribute('href', form ? '#book' : base);
      return;
    }
    const d = list[day], part = typeof hour === 'string';
    const when = DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate() + ' · ' + (part ? hour.toLowerCase() : fmtHour(hour));
    const href = form ? '#book' : base + (part ? '&day=' + iso(d) + '&part=' + hour.toLowerCase() : '&slot=' + slotValue(iso(d), hour)) + '#book';
    pick.innerHTML = '<b>' + when + '</b>' + G(loc).region.split(' · ')[0] + ' · ' + (part ? 'I reach out with my availability' : slotMinutes(loc) + ' minutes');
    go.setAttribute('href', href);
    if (bar) { bar.innerHTML = '<b>' + when + '</b>' + (form ? 'Finish your request below' : 'Tap Start to request it'); barGo.setAttribute('href', href); }
    if (form && loc === 'brea' && !part) setSlot(form, slotValue(iso(d), hour), when);
  };
  const setLoc = (next) => {
    loc = next; list = daysOf(loc); day = 0; hour = null;
    if (locs) $$('button', locs).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.loc === loc)));
    if (badge) badge.textContent = G(loc).short;
    days.setAttribute('aria-label', loc === 'home' ? 'Choose a day at your residence' : 'Choose a day in ' + G(loc).region.split(' · ')[0]);
    drawDays(); drawSlots(); render();
  };
  if (locs) locs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-loc]');
    if (!b || !CAL_LOCS.includes(b.dataset.loc) || b.dataset.loc === loc) return;
    track('fit_tab', { detail: 'cal_' + b.dataset.loc });
    setLoc(b.dataset.loc);
  });
  days.addEventListener('click', (e) => {
    const b = e.target.closest('.nf-day');
    if (!b) return;
    day = +b.dataset.i;
    hour = null;
    $$('.nf-day', days).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    drawSlots();
    render();
  });
  slots.addEventListener('click', (e) => {
    const b = e.target.closest('.nf-slot');
    if (!b || b.disabled) return;
    hour = b.dataset.part || +b.dataset.h;
    $$('.nf-slot', slots).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    track('fit_tab', { detail: 'slot_' + String(hour).toLowerCase() });
    render();
  });
  setLoc('brea');
}

function setSlot(form, value, text) {
  form.dataset.slot = value;
  const box = $('[data-nf-slotpick]', form);
  if (box) box.innerHTML = '<span><b>' + text + '</b> · Brea. Change it in the calendar above.</span>';
  const brea = form.querySelector('input[name="location"][value="brea"]');
  if (brea) { brea.checked = true; brea.dispatchEvent(new Event('change', { bubbles: true })); }
}

function mountForm(form) {
  const q = new URLSearchParams(location.search);
  const pack = q.get('pack');
  // Where: a link can preselect the place, and the price line under the choices follows the pick.
  const loc = q.get('loc') && form.querySelector('input[name="location"][value="' + CSS.escape(q.get('loc')) + '"]');
  if (loc) loc.checked = true;
  const line = $('[data-nf-priceline]', form);
  const price = () => { const c = form.querySelector('input[name="location"]:checked'); if (line && c && c.dataset.price) line.textContent = c.dataset.price; };
  form.addEventListener('change', (e) => { if (e.target.name === 'location') price(); });
  price();
  (q.get('focus') || '').split(',').slice(0, 2).forEach((id) => {
    const f = id && form.querySelector('input[name="focus"][value="' + CSS.escape(id) + '"]');
    if (f) f.checked = true;
  });
  form.dataset.entry = q.get('slot') ? 'calendar' : pack ? 'pack' : 'form';

  form.addEventListener('focusin', () => { if (!form.dataset.started) { form.dataset.started = '1'; track('book_step', { detail: 'start' }); } });
  form.addEventListener('change', (e) => { if (e.target.name === 'location') track('fit_region', { detail: e.target.value }); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const d = Object.fromEntries(fd);
    const msg = $('#nf-msg');
    msg.className = 'nf-msg wide';
    if (!d.name || !d.name.trim()) { msg.textContent = ERR.name; form.elements.name.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((d.email || '').trim())) { msg.textContent = ERR.email; form.elements.email.focus(); return; }
    const location_ = d.location === 'in-home' ? 'in-home' : d.location;
    const body = {
      door: 'train', name: d.name.trim(), email: d.email.trim(), phone: (d.phone || '').trim() || null,
      location: location_ || null, city: (d.city || '').trim() || null,
      message: (d.note || '').trim() || null,
      meta: {
        pack: d.pack, focus: fd.getAll('focus'), times: fd.getAll('times'),
        slot: d.location === 'brea' ? form.dataset.slot : undefined,
        first: d.first === '1' || undefined, entry: form.dataset.entry,
      },
      page: location.pathname, referrer: document.referrer || null,
      consent_marketing: d.consent_marketing === 'on', company_website: d.company_website || '',
    };
    const btn = $('#nf-send');
    btn.disabled = true; btn.textContent = 'Sending';
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) {
        track('lead_sent', { business_type: 'train', detail: d.pack + ':' + fd.getAll('focus').join('+') });
        form.reset();
        delete form.dataset.slot;
        msg.classList.add('ok');
        msg.textContent = 'Got it, ' + body.name.split(/\s+/)[0] + '. Your request is pending; look for an email from me with your time and price. If it doesn\'t show up, check spam.';
      } else {
        let code = ''; try { code = (await r.json()).error || ''; } catch (_) { /* no body */ }
        msg.textContent = r.status === 429 ? ERR.rate : code === 'invalid_email' ? ERR.email : code === 'name_required' ? ERR.name : ERR.other;
      }
    } catch (_) { msg.textContent = ERR.net; }
    btn.disabled = false; btn.textContent = 'Send my request';
  });
}


// Focus picker: two focus areas for the first twelve weeks; more would dilute the training (Jay, 2026-11-27).
// Picking a third drops the oldest. The choice rides along to
// /fitness/book as ?focus=a,b. Cards reveal as they scroll in; icons animate only while visible.
const FOCUS_MAX = 2;
function mountFocus() {
  const list = $('[data-nf-focus]');
  if (!list) return;
  const sum = $('[data-nf-fsum]'), go = $('[data-nf-fgo]'), fbar = $('[data-nf-fbar]'), bar = $('[data-nf-bar]'), barGo = $('[data-nf-bar-go]');
  const picked = [];
  const name = (id) => $('.nf-fbtn[data-focus="' + id + '"] b', list).textContent;
  // The small wheel in the plan bar: each pick fills its pillar, and the line names one still open.
  const dots = $$('[data-nf-mini] circle');
  const NEXT = ['mobility', 'engine', 'strength', 'control', 'skill'];
  const wheel = (ids) => {
    const full = new Set(), part = new Set();
    ids.forEach((id) => ($('.nf-fbtn[data-focus="' + id + '"]', list).dataset.p || '').split(' ').forEach((p, i) => p && (i ? part : full).add(p)));
    dots.forEach((d) => { d.classList.toggle('on', full.has(d.dataset.pl)); d.classList.toggle('half', !full.has(d.dataset.pl) && part.has(d.dataset.pl)); });
    if (!dots.length || !full.size) return '';
    const label = (p) => (p === 'engine' ? 'Conditioning' : dots.find((d) => d.dataset.pl === p).dataset.name);
    const open = NEXT.find((p) => !full.has(p) && !part.has(p));
    return 'Builds ' + [...full].map(label).join(' and ').toLowerCase() + '.' + (open ? ' Add ' + label(open).toLowerCase() + ' later to round it out.' : '');
  };
  const render = () => {
    $$('.nf-fbtn', list).forEach((b) => b.setAttribute('aria-pressed', String(picked.includes(b.dataset.focus))));
    const href = '/fitness/book?pack=12' + (picked.length ? '&focus=' + picked.join(',') : '');
    go.setAttribute('href', href);
    if (fbar) fbar.dataset.n = picked.length;
    if (!picked.length) { wheel(picked); sum.innerHTML = '<b><em class="nf-fn">0/2</em>Your Training Priorities</b>Select the two areas you would most like to develop.'; return; }
    const text = picked.map(name).join(' + ');
    sum.innerHTML = '<b><em class="nf-fn">' + picked.length + '/2</em>' + text + '</b>' + (wheel(picked) || 'Your program is built around ' + (picked.length === 1 ? 'this' : 'these') + '.');
    if (bar) { bar.innerHTML = '<b>' + text + '</b>Your training priorities'; barGo.setAttribute('href', href); }
  };
  // Three goals lead; the bar opens the other six under itself. A picked goal stays in view when the rest fold away.
  const more = $('[data-nf-fmore]', list);
  if (more) {
    more.closest('li').hidden = false; list.dataset.more = '0';
    more.addEventListener('click', () => { const open = list.dataset.more !== '1'; list.dataset.more = open ? '1' : '0'; more.setAttribute('aria-expanded', String(open)); haptic('tap'); });
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.nf-fbtn');
    if (!b) return;
    const id = b.dataset.focus, i = picked.indexOf(id);
    if (i >= 0) picked.splice(i, 1);
    else { picked.push(id); if (picked.length > FOCUS_MAX) { const out = picked.shift(), ob = $('.nf-fbtn[data-focus="' + out + '"]', list); if (ob) replay(ob, 'fz-swap'); } replay(b, 'burst'); track('goal_picked', { detail: id }); }
    render();
    // Two goals complete the pair: one highlight runs across the plan bar. A third pick replaces the oldest, and that card shows it.
    if (fbar && i < 0 && picked.length === FOCUS_MAX) replay(fbar, 'fz-ready');
  });
  // A soft light follows the pointer across each card.
  list.addEventListener('pointermove', (e) => {
    const b = e.target.closest('.nf-fbtn');
    if (!b || e.pointerType === 'touch') return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  reveal($$('.nf-fc', list));
  list.dataset.ready = '1';
}

// Reveal once (.in), and run icon motion only while on screen (.live).
function reveal(els) {
  if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in', 'live')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) en.target.classList.add('in');
    en.target.classList.toggle('live', en.isIntersecting);
  }), { threshold: 0.15 });
  els.forEach((el) => io.observe(el));
}

// Stance switch: Orthodox, Southpaw, Switch. Tabs with arrow keys; the figure and text sit in fixed frames.
function mountStance() {
  $$('[data-nf-stance]').forEach((box) => {
    const tabs = $$('[role="tab"]', box);
    const show = (t, focus) => {
      tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
      box.dataset.st = t.dataset.st;
      if (focus) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { show(t); track('fit_tab', { detail: 'stance_' + t.dataset.st }); });
      t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); show(tabs[(i + d + tabs.length) % tabs.length], true); } });
    });
  });
  reveal($$('.nf-tile'));
}

// Video embeds load the YouTube player only when tapped (privacy-enhanced domain).
function mountVideos() {
  $$('[data-nf-video]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.nfVideo;
    if (!/^[\w-]{11}$/.test(id)) return;
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
    f.title = b.getAttribute('aria-label') || 'Video';
    f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    b.replaceWith(f);
    track('fit_tab', { detail: 'video_' + id });
  }));
}

// Hero: hit the bag. Each tap throws a jab or a cross and lights one of twelve pips, two a week for
// six weeks, so the visitor counts out the 12-pack with their own hand. The idle loop yields while
// they play and comes back after seven quiet seconds. Everything moves inside a fixed frame.
function mountCombo() {
  const fig = $('[data-nf-combo]');
  if (!fig) return;
  const tap = $('[data-nf-combo-tap]', fig), pill = $('[data-nf-combo-pill]', fig), call = $('[data-nf-combo-call]', fig), live = $('[data-nf-combo-live]', fig);
  const pips = $$('[data-nf-combo-pips] rect', fig);
  const cta = $('.nf-hero .nf-btn.nf-ink');
  let n = 0, idle = 0, tracked = false;
  tap.addEventListener('click', () => {
    if (n >= 12) { n = 0; fig.classList.remove('done'); pips.forEach((p) => p.classList.remove('on', 'pop')); }
    n++;
    const cross = n % 2 === 0;
    fig.classList.add('used');
    fig.classList.remove('pa', 'pb');
    replay(fig, cross ? 'pb' : 'pa');
    pips[n - 1].classList.add('on');
    replay(pips[n - 1], 'pop');
    call.textContent = n === 12 ? '12 of 12' : cross ? 'Cross' : 'Jab';
    replay(call, 'go');
    pill.innerHTML = n === 12 ? 'That\'s the 12-pack' : '<b>' + n + '</b>/12 · week ' + Math.ceil(n / 2);
    if (n === 12) {
      fig.classList.add('done');
      if (cta) replay(cta, 'nf-wake');
      live.textContent = 'Twelve punches. That is the 12-pack: two sessions a week for six weeks.';
      track('fit_tab', { detail: 'hero_12' });
    } else if (!tracked) { tracked = true; track('fit_tab', { detail: 'hero_combo' }); }
    clearTimeout(idle);
    idle = setTimeout(() => fig.classList.remove('used', 'pa', 'pb'), 7000);
  });
}

// The hero line counts the open hours on the next Thursday from the same data as the calendar.
function mountOpen() {
  const el = $('[data-nf-open] span');
  if (!el) return;
  const now = new Date(), d = thursdays(now)[0], n = openHours(d, now);
  if (n) el.innerHTML = '<b>' + n + ' open hour' + (n === 1 ? '' : 's') + '</b> · Thu ' + MON[d.getMonth()] + ' ' + d.getDate() + ' in Brea';
}

// A press ripple that starts where the button was touched.
function mountRipple() {
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('.nf-btn');
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--rx', (e.clientX - r.left) + 'px');
    b.style.setProperty('--ry', (e.clientY - r.top) + 'px');
    replay(b, 'rip');
  });
}

// Focus pages: the wheel names a pillar when you point at it, and the ladder marks where you are.
function mountPath() {
  $$('[data-nf-wheel]').forEach((fig) => {
    const cap = $('[data-nf-whcap]', fig), base = cap.textContent;
    const show = (e) => { const n = e.target.closest('[data-wh-line]'); if (n) cap.textContent = n.dataset.whLine; };
    fig.addEventListener('pointerover', show);
    fig.addEventListener('focusin', show);
    fig.addEventListener('pointerleave', () => { cap.textContent = base; });
    fig.addEventListener('focusout', () => { cap.textContent = base; });
    fig.addEventListener('click', (e) => { if (e.target.closest('a')) track('fit_tab', { detail: 'wheel' }); });
  });
  $$('[data-nf-ladder]').forEach((list) => {
    const msg = $('[data-nf-lvmsg]'), items = $$('li', list);
    list.addEventListener('click', (e) => {
      const b = e.target.closest('.nf-lv');
      if (!b) return;
      const n = +b.dataset.lv;
      items.forEach((li, i) => { li.classList.toggle('done', i < n); $('.nf-lv', li).setAttribute('aria-pressed', String(i === n - 1)); });
      msg.textContent = n === 1 ? 'Starting fresh? Your first 12-pack is built to reach level 1.' : 'Already at level ' + n + '? Say so in the note when you book, and we start from there.';
      track('fit_tab', { detail: 'level_' + n });
    });
    reveal(items);
    list.dataset.ready = '1';
  });
  reveal($$('.nf-hc'));
  reveal($$('.nf-pathc'));
  // Gear links: count which item was opened (no personal data, same event as other fitness taps).
  document.addEventListener('click', (e) => { const g = e.target.closest && e.target.closest('[data-nf-gear]'); if (g) track('fit_tab', { detail: 'gear_' + g.dataset.nfGear }); });
}

// 12-pack stage: the dark panel shows the place whose card is hovered, focused or tapped, in that
// gym's map colour. The panes are stacked in one grid cell, so the panel never changes height.
function mountPackStage() {
  document.querySelectorAll('[data-pk]').forEach((root) => {
    const stage = root.querySelector('.pk-stage'), cards = [...root.querySelectorAll('[data-pk-card]')], panes = [...root.querySelectorAll('[data-pk-pane]')];
    const show = (id) => {
      cards.forEach((c) => { const on = c.dataset.pkCard === id; c.classList.toggle('pk-on', on); c.querySelector('.pk-pick').setAttribute('aria-pressed', String(on)); if (on) stage.style.setProperty('--pk-c', c.dataset.hg); });
      panes.forEach((p) => p.classList.toggle('pk-on', p.dataset.pkPane === id));
    };
    cards.forEach((c) => {
      const id = c.dataset.pkCard;
      c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(id); });
      c.addEventListener('focusin', () => show(id));
      c.addEventListener('click', (e) => { if (!e.target.closest('a')) show(id); });
    });
  });
}

// 12-pack pace: once or twice a week. Swaps the card copy and pips, and carries ?pace= into every
// booking link in the packs section so the booking page opens with the same choice.
function mountPace() {
  const box = document.querySelector('.nf-pace'); if (!box) return;
  const sec = box.closest('section');
  const set = (v) => {
    box.dataset.pace = v;
    sec.querySelectorAll('.nf-pips').forEach((e) => { e.dataset.pace = v; });
    sec.querySelectorAll('[data-pace-p]').forEach((e) => { e.hidden = e.dataset.paceP !== v; });
    const tag = sec.querySelector('[data-pace-tag]'); if (tag) tag.textContent = v === '1' ? 'Twelve weeks' : 'Six weeks';
    sec.querySelectorAll('a[href*="/fitness/book"]').forEach((a) => { const u = new URL(a.getAttribute('href'), location.origin); u.searchParams.set('pace', v); a.setAttribute('href', u.pathname + u.search + u.hash); });
  };
  box.addEventListener('change', (e) => { if (e.target.name !== 'nf-pace') return; set(e.target.value); track('fit_tab', { detail: 'pace_' + e.target.value + 'x' }); });
}

// Gym guides: region filter. Rows below the buttons hide; nothing above the click moves.
function mountRank() {
  $$('[data-nf-rk]').forEach((box) => {
    const btns = $$('[data-rk-f]', box);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rk-f]'); if (!b) return;
      const v = b.dataset.rkF;
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $$('[data-region]', box).forEach((r) => { r.hidden = v !== 'all' && r.dataset.region !== v; });
      track('fit_tab', { detail: 'guide_' + v.toLowerCase() });
    });
  });
}

// Near me: a filter tree, a distance sort and a map. The position is used here and nowhere else:
// it is never sent, stored or tracked. Leaflet loads only when the map is first shown.
const LEAFLET = '/assets/vendor/leaflet/leaflet';
let leafletReady;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletReady) leafletReady = new Promise((resolve, reject) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LEAFLET + '.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = LEAFLET + '.js'; js.onload = () => resolve(window.L); js.onerror = reject; document.head.appendChild(js);
  });
  return leafletReady;
}
// A rough Southern California coastline, drawn under the street tiles so the map still reads if tiles are slow.
const COAST = [[34.6, -120.6], [34.45, -120.45], [34.4, -119.7], [34.27, -119.3], [34.1, -119.1], [34.03, -118.78], [34.01, -118.5], [33.85, -118.4], [33.74, -118.41], [33.71, -118.28], [33.75, -118.19], [33.72, -118.08], [33.65, -118.0], [33.6, -117.9], [33.54, -117.78], [33.46, -117.7], [33.42, -117.61], [33.2, -117.39], [32.9, -117.26], [32.7, -117.25], [32.53, -117.12]];
const REGION_BOX = { LA: [[33.7, -118.7], [34.3, -117.75]], OC: [[33.4, -118.1], [33.95, -117.5]], IE: [[33.45, -117.75], [34.2, -116.85]] };
const RINGS = [2, 5, 10];
const PLACE_NAMES = [['Los Angeles', 34.06, -118.25], ['Orange County', 33.72, -117.83], ['Inland Empire', 33.98, -117.4], ['San Fernando Valley', 34.22, -118.47], ['Temecula Valley', 33.5, -117.1], ['Pacific Ocean', 33.55, -118.35]];

// A bottom sheet on a phone closes with a downward swipe from its handle, like a native sheet. Only the CSS
// translate property moves (never layout), it follows the finger, and it snaps back unless pulled far or fast.
function swipeClose(sheetEl, grip, onClose, ok = () => true) {
  let y0 = 0, t0 = 0, dy = 0, id = null;
  const end = (e) => {
    if (id === null || (e && e.pointerId !== id)) return; id = null;
    const fast = dy > 30 && dy / Math.max(1, Date.now() - t0) > 0.5;
    sheetEl.classList.remove('nf-dragging');
    if (dy > sheetEl.offsetHeight * 0.3 || fast) { haptic('tick'); onClose(); }
    sheetEl.style.translate = '';
  };
  sheetEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.target.closest(grip) || e.target.closest('button, a, input, select') || !ok()) return;
    id = e.pointerId; y0 = e.clientY; t0 = Date.now(); dy = 0; sheetEl.classList.add('nf-dragging');
    try { sheetEl.setPointerCapture(id); } catch (err) { /* fine */ }
  });
  sheetEl.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; dy = Math.max(0, e.clientY - y0); sheetEl.style.translate = '0 ' + dy + 'px'; });
  sheetEl.addEventListener('pointerup', end); sheetEl.addEventListener('pointercancel', end);
}

function mountNear() {
  const box = $('[data-nf-near]'); if (!box) return;
  const list = $('[data-nr-list]', box); const rows = $$('li', list); const status = $('[data-nr-status]', box);
  const split = $('[data-nr-split]', box); const mapEl = $('[data-nr-map]', box); const cards = $('[data-nr-cards]', box);
  const panel = $('[data-nr-panel]', box); const shade = $('[data-nr-shade]', box); const sortSel = $('[data-nr-sort]', box);
  const distIn = $('[data-nr-dist]', box); const distOut = $('[data-nr-distout]', box);
  const icons = {}; const tpl = $('[data-nr-icons]', box);
  if (tpl) $$('[data-k]', tpl.content).forEach((s) => { icons[s.dataset.k] = s.innerHTML; });
  const MILES = [null, 1, 2, 3, 4, 5, 10, 15, 20, 25, 30];
  const st = { top: 'all', kinds: new Set(), regs: new Set(), brands: new Set(), max: null, sort: 'near', at: null, from: '', map: null, L: null, you: null, sel: null, limit: 20 };
  const STEP = 20; const more = $('[data-nr-more]', box);
  // Three home gyms (where Jay coaches). Each has an avatar pin no filter hides. Picking one makes it the
  // centre: distances, rings and spokes all start from it, so the rest of the map reads as what surrounds it.
  const homesBox = $('[data-nr-homes]', box); const mine = homesBox ? $$('.nf-nr-home', homesBox) : [];
  const homeSum = homesBox && $('[data-nr-home-sum]', homesBox); const homeSum0 = homeSum ? homeSum.textContent : '';
  const minePos = (g) => [Number(g.dataset.lat), Number(g.dataset.lng)];
  const SPOKE = { strike: '#E0563A', pilates: '#1F8A7A', yoga: '#7A5AE0', run: '#2E6BE6' };
  const PILLAR = [['yoga', 'mobility'], ['pilates', 'control'], ['run', 'engine'], ['strike', 'skill']];
  const mineHtml = (g) => '<p class="nf-pop-k">Home gym · I coach here</p><p class="nf-pop-n">' + g.dataset.name + '</p><p class="nf-pop-w">' + g.dataset.city + ' · ' + g.dataset.short + '</p>' +
    '<p class="nf-pop-l"><a class="nf-pop-go" href="/fitness/book?loc=' + g.dataset.slug + '">Book here</a><button type="button" data-nr-home-pin="' + g.dataset.slug + '">Measure from here</button><a href="' + g.dataset.nav + '" target="_blank" rel="noopener">Navigate</a></p>';
  const drawHomes = () => {
    if (!mine.length) return;
    mine.forEach((g) => {
      const on = g === st.home; $('[data-nr-home]', g).setAttribute('aria-pressed', String(on)); g.classList.toggle('on', on);
      if (g.pin && g.pin.getElement()) g.pin.getElement().classList.toggle('home', on);
      const d = $('[data-nr-home-d]', g); const far = st.at && !st.home ? miles(st.at, minePos(g)) : null;
      d.textContent = on ? 'Centre of the map' : far !== null ? (far < 10 ? far.toFixed(1) : Math.round(far)) + ' miles from ' + (st.from === 'you' ? 'you' : st.from) : '';
    });
    const closest = st.at && !st.home ? mine.slice().sort((x, y) => miles(st.at, minePos(x)) - miles(st.at, minePos(y)))[0] : null;
    mine.forEach((g) => g.classList.toggle('closest', g === closest));
    if (!homeSum) return;
    if (!st.home) { homeSum.textContent = closest ? closest.dataset.name + ' is my closest gym to ' + (st.from === 'you' ? 'you' : st.from) + '. Pick it to see what sits around it.' : homeSum0; return; }
    const vis = shown(); const parts = PILLAR.map(([top, w]) => [vis.filter((r) => r.dataset.top === top).length, w]).filter(([n]) => n);
    homeSum.textContent = parts.length ? 'Around ' + st.home.dataset.name + (st.max ? ', within ' + st.max + ' miles' : '') + ': ' + parts.map(([n, w]) => n + ' for ' + w).join(', ') + '.' : 'Nothing matches around ' + st.home.dataset.name + '. Loosen a filter.';
  };
  const syncDist = () => {
    const i = Math.max(0, MILES.indexOf(st.max)); distIn.value = i;
    distOut.textContent = st.max === null ? 'any distance' : st.max + (st.max === 1 ? ' mile' : ' miles');
    const note = $('[data-nr-distnote]', box); if (note) note.textContent = st.at ? 'of ' + (st.from === 'you' ? 'you' : st.from) : 'Pick a spot first.';
    $$('[data-nr-mi]', box).forEach((bt) => bt.setAttribute('aria-pressed', String(Number(bt.dataset.nrMi) === i)));
    const ruler = $('[data-nr-ruler]', box); const bub = $('[data-nr-bub]', box);
    if (ruler) { ruler.style.setProperty('--p', String(i / (MILES.length - 1))); ruler.dataset.zone = st.max > 5 ? '2' : '1'; }
    if (bub) { const txt = st.max === null ? 'Any' : st.max + ' mi'; if (bub.textContent !== txt) { bub.textContent = txt; replay(bub, 'pop'); } }
  };
  // Drop a pin: the next click on the map becomes the spot.
  const arm = (on) => { st.dropping = on; $$('[data-nr-drop]', box).forEach((bt) => bt.setAttribute('aria-pressed', String(on))); mapEl.classList.toggle('dropping', on); };
  // Expanded map: the controls become a side column and the map takes the rest of the screen. On phones the map
  // takes the whole screen and the distance control moves in with it.
  const distBox = $('[data-nr-distbox]', box); const tilesBox = $('.nf-nr-tiles', box); const fullBar = $('[data-nr-fullbar]', box);
  const distHome = document.createComment('distance'); const tilesHome = document.createComment('tiles');
  const deck = (open) => { box.classList.toggle('mini', !open); const bt = $('[data-nr-deck]', box); if (bt) bt.setAttribute('aria-expanded', String(open)); };
  // Back folds the expanded map instead of leaving the page, as an app would.
  window.addEventListener('popstate', () => { if (box.classList.contains('full')) full(false, true); });
  const full = (on, fromBack) => {
    if (!fromBack) { try { if (on && !(history.state && history.state.nfFull)) history.pushState({ nfFull: true }, ''); else if (!on && history.state && history.state.nfFull) { history.back(); } } catch (e) { /* fine */ } }
    box.classList.toggle('full', on); document.documentElement.classList.toggle('nf-lock', on);
    // A home gym's popup pans clear of the search and the From dock on top when the map is expanded.
    mine.forEach((g) => { const pp = g.pin && g.pin.getPopup(); if (pp) pp.options.autoPanPaddingTopLeft = on ? [24, 150] : null; });
    $$('[data-nr-full]', box).forEach((bt) => { bt.setAttribute('aria-pressed', String(on)); $('span', bt).textContent = on ? 'Close' : 'Expand'; });
    if (on) { distBox.before(distHome); tilesBox.before(tilesHome); fullBar.append(tilesBox, distBox); if (!wide()) setView('map', false); }
    else { if (distHome.parentNode) distHome.replaceWith(distBox); if (tilesHome.parentNode) tilesHome.replaceWith(tilesBox); deck(true); }
    startMap().then(() => { if (st.map) {
      // Adaptive: the controls fold to one line while the visitor drags the map, and come back on a tap.
      if (!st.deckHook) { st.deckHook = true; st.map.on('dragstart', () => { if (box.classList.contains('full') && !box.classList.contains('mini')) { haptic('tick'); deck(false); } }); } st.map.invalidateSize(); if (on) st.map.scrollWheelZoom.enable(); syncMap(true); } });
  };
  const setHome = (g) => {
    st.home = g === st.home ? null : g; st.spot = st.home ? 'home' : null;
    const sel = $('[data-nr-city]', box); if (sel) sel.value = '';
    const note = $('[data-nr-distnote]', box);
    if (st.home) { st.at = minePos(g); st.from = g.dataset.name; distIn.disabled = false; if (st.max === null) { st.max = 10; distIn.value = MILES.indexOf(10); } if (note) note.textContent = 'Measured from ' + st.from + ', in a straight line.'; }
    else { st.at = null; st.from = ''; st.max = null; distIn.value = 0; distIn.disabled = false; distOut.textContent = 'Any distance'; if (note) note.textContent = 'Share your location or pick an area to use this.'; rows.forEach((r) => { r.dist = Infinity; $('.nf-nr-d b', r).textContent = r.dataset.region; $('.nf-nr-d small', r).textContent = ''; r.classList.remove('near'); }); }
  };
  const wide = () => matchMedia('(min-width: 1024px)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Haptics come from haptics.js (one helper for the site and any app shell).
  const rad = (d) => (d * Math.PI) / 180;
  const miles = (p1, p2) => {
    const dLat = rad(p2[0] - p1[0]); const dLng = rad(p2[1] - p1[1]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(p1[0])) * Math.cos(rad(p2[0])) * Math.sin(dLng / 2) ** 2;
    return 3958.8 * 2 * Math.asin(Math.sqrt(h));
  };
  const pos = (r) => [Number(r.dataset.lat), Number(r.dataset.lng)];
  const shown = () => $$('li', list).filter((r) => !r.hidden);
  const fmt = (d) => (d < 10 ? d.toFixed(1) : String(Math.round(d)));
  const nameOf = (r) => $('h3', r).textContent;
  const awayOf = (r) => (st.at && r.dist < Infinity ? fmt(r.dist) + ' miles away' : '');

  const cardHtml = (r) => {
    const more = $('.nf-rk-links a[href^="/fitness/guides/gyms/"]', r);
    const top = r.dataset.top;
    return '<p class="nf-pop-k nf-top-' + top + '"><span class="nf-kx nf-top-' + top + '" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="#kx-' + top + '"/></svg></span><b>' + $('.nf-nr-kind', r).textContent + '</b><span>' + $('.nf-nr-cat span', r).textContent + '</span></p>' + (r.dataset.pick ? '<p class="nf-pop-pick"><svg class="nf-laurel" viewBox="0 0 24 24" aria-hidden="true"><use href="#kx-laurel"/></svg>' + r.dataset.pick + '</p>' : '') + '<p class="nf-pop-n">' + nameOf(r) + '</p><p class="nf-pop-w">' + $('.nf-nr-where', r).textContent + (awayOf(r) ? ' · ' + awayOf(r) : '') + '</p>' +
      (r.dataset.addr ? '<p class="nf-pop-a"><a href="' + r.dataset.nav + '" target="_blank" rel="noopener">' + r.dataset.addr + '</a></p>' : '') +
      '<p class="nf-pop-l"><a class="nf-pop-go" href="' + r.dataset.nav + '" target="_blank" rel="noopener">Navigate</a>' + (more ? '<a href="' + more.getAttribute('href') + '">Full profile</a>' : '') + '</p>';
  };
  const drawRoute = (r) => {
    if (!st.map) return; if (st.route) { st.map.removeLayer(st.route); st.route = null; }
    if (!r || !st.at || !r.pin) return;
    st.route = st.L.polyline([st.at, pos(r)], { color: '#E0563A', weight: 3, dashArray: '6 9', className: 'nf-route', interactive: false }).addTo(st.map);
  };
  const select = (r, scroll) => {
    st.sel = r;
    rows.forEach((x) => { x.classList.toggle('on', x === r); if (x.pin && x.pin.getElement()) x.pin.getElement().classList.toggle('sel', x === r); });
    drawRoute(r);
    if (r) r.classList.remove('nf-nr-cut');
    if (scroll && r && wide()) r.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  };
  const drawRings = () => {
    if (!st.map || !st.at) return; const L = st.L;
    if (st.rings) st.map.removeLayer(st.rings); st.rings = L.layerGroup().addTo(st.map);
    (st.max ? [st.max] : RINGS).forEach((mi) => {
      L.circle(st.at, { radius: mi * 1609.34, color: st.max > 5 ? '#6B4FE0' : '#1B6FE8', weight: 1.5, opacity: 0.55, dashArray: '4 7', fill: st.max ? true : mi === RINGS[0], fillColor: '#1B6FE8', fillOpacity: 0.05, interactive: false }).addTo(st.rings);
      L.marker([st.at[0] + mi / 69.05, st.at[1]], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'nf-ringname', html: mi + ' mi', iconSize: [48, 16], iconAnchor: [24, 8] }) }).addTo(st.rings);
    });
  };
  const inView = () => {
    const out = $('[data-nr-inview]', box); if (!out || !st.map) return;
    const bb = st.map.getBounds(); out.textContent = shown().filter((r) => r.pin && bb.contains(pos(r))).length + ' on screen';
  };
  // Phones: a swipeable strip of cards under the map. Swiping moves the map; tapping a pin moves the strip.
  const fillCards = () => {
    if (!cards) return; const vis = shown().filter((r) => r.dataset.lat).slice(0, 40);
    cards.innerHTML = vis.map((r, i) => '<article class="nf-nr-card nf-top-' + r.dataset.top + '" data-i="' + i + '">' + cardHtml(r) + '</article>').join('');
    cards.rows = vis; cards.scrollLeft = 0;
  };
  const cardTo = (r) => { if (!cards || !cards.rows) return; const i = cards.rows.indexOf(r); const el = i >= 0 && cards.children[i]; if (el) { cards.lock = true; el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); setTimeout(() => { cards.lock = false; }, 600); } };
  const flyToRow = (r, openPopup) => {
    if (!st.map || !r || !r.pin) return; st.map.invalidateSize(); select(r, false);
    if (openPopup && (wide() || box.classList.contains('full'))) { openPlace(r, true); st.map.once('moveend', () => keepSeen(r)); }
    st.map.flyTo(pos(r), Math.max(st.map.getZoom(), 13), { duration: 0.8 });
  };
  // ---- The place card: what shows when a pin or a row is picked. A side card on wide screens, a sheet on phones.
  // It never covers the pin (the map slides to keep it in view), and it steps through the results in list order. ----
  const placeEl = $('[data-nr-place]', box);
  const X_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const ARROW = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d < 0 ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6') + '"/></svg>';
  const shownRows = () => $$('.nf-nr-row', box).filter((x) => !x.hidden && x.dataset.lat);
  const keepSeen = (r) => {
    if (!st.map || !r || placeEl.hidden) return; const fullOn = box.classList.contains('full'); const fb = $('[data-nr-fullbar]', box);
    const pad = wide() ? (fullOn ? { paddingTopLeft: [180, 160], paddingBottomRight: [placeEl.offsetWidth + 70, (fb ? fb.offsetHeight : 0) + 60] } : { paddingTopLeft: [50, 70], paddingBottomRight: [50, Math.min(placeEl.offsetHeight, mapEl.offsetHeight - 150) + 50] })
      : (() => { const bottom = placeEl.offsetHeight + 46; return { paddingTopLeft: [40, Math.max(70, Math.min(160, mapEl.offsetHeight - bottom - 40))], paddingBottomRight: [40, bottom] }; })();
    st.map.panInside(pos(r), Object.assign({ animate: !calm }, pad));
  };
  const openPlace = (r, flying) => {
    if (!placeEl || !r) return; const top = r.dataset.top; const list = shownRows(); const at = list.indexOf(r);
    const near = mine.map((g) => [g, miles(pos(r), minePos(g))]).sort((a, b) => a[1] - b[1])[0];
    const fromHome = st.at && st.spot === 'home' && st.home;
    const far = st.at && r.dist < Infinity ? [fmt(r.dist), (r.dist === 1 ? 'mile from ' : 'miles from ') + st.from] : near ? [fmt(near[1]), 'miles from ' + near[0].dataset.name + ', my nearest gym'] : null;
    const known = $('.nf-nr-known', r); const tags = $('.nf-nr-tags', r); const sub = $('.nf-nr-cat span', r).textContent;
    const links = $$('.nf-rk-links a:not([data-nr-nav])', r).map((a) => '<a href="' + a.getAttribute('href') + '"' + (a.target ? ' target="_blank" rel="noopener"' : '') + '>' + a.childNodes[0].textContent.trim() + '</a>').join('');
    placeEl.className = 'nf-nr-place nf-top-' + top;
    placeEl.innerHTML = '<span class="nf-pl-grab" aria-hidden="true"></span><div class="nf-pl-hero"><svg class="nf-pl-wm" viewBox="0 0 48 48" aria-hidden="true"><use href="#kx-' + top + '"/></svg><span class="nf-kx nf-top-' + top + '" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="#kx-' + top + '"/></svg></span>' +
      '<div class="nf-pl-t"><p class="nf-pl-k"><b>' + $('.nf-nr-kind', r).textContent + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</p><h3 tabindex="-1">' + nameOf(r) + '</h3><p class="nf-pl-w">' + $('.nf-nr-where', r).textContent + '</p></div>' +
      '<button type="button" class="nf-pl-x" data-nr-place-x aria-label="Close this place">' + X_SVG + '</button></div>' +
      '<div class="nf-pl-body">' + (tags && tags.innerHTML ? '<p class="nf-nr-tags">' + tags.innerHTML + '</p>' : '') +
      (far ? '<p class="nf-pl-far"><b>' + far[0] + '</b><span>' + far[1] + '<small>Straight line, not drive time</small></span></p>' : '') +
      (known ? '<p class="nf-pl-known"><span>Known for</span>' + known.textContent + '</p>' : '') +
      (r.dataset.addr ? '<p class="nf-pl-addr">' + r.dataset.addr + '</p>' : '') +
      '<p class="nf-pl-act"><a class="nf-pl-go" href="' + r.dataset.nav + '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 11.2L20.5 3.500 12.800 21l-2.100-7.700z"/></svg>Navigate<span class="sr">, opens Google Maps in a new tab</span></a>' + links + '</p>' +
      '<button type="button" class="nf-pl-from" data-nr-place-from><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8.500" stroke-dasharray="3 3.500"/></svg>Measure from here instead</button>' +
      (near && !(fromHome && st.home === near[0]) ? '<p class="nf-pl-pair" style="--hg:' + near[0].dataset.hg + '"><i></i><span>Pair it with a session. I coach <b>' + fmt(near[1]) + ' miles away</b> at ' + near[0].dataset.name + '.</span><a href="/fitness/book">Book</a></p>'
        : fromHome ? '<p class="nf-pl-pair" style="--hg:' + st.home.dataset.hg + '"><i></i><span>Pair it with a session at ' + st.home.dataset.name + '.</span><a href="/fitness/book">Book</a></p>' : '') + '</div>' +
      (list.length > 1 && at >= 0 ? '<div class="nf-pl-nav"><button type="button" data-nr-place-step="-1" aria-label="Previous place">' + ARROW(-1) + '</button><span>' + (at + 1) + ' of ' + list.length + '</span><button type="button" data-nr-place-step="1" aria-label="Next place">' + ARROW(1) + '</button></div>' : '');
    placeEl.innerHTML = placeEl.innerHTML.replace(/(\d\.\d)00\b/g, (m, a) => a);
    const was = !placeEl.hidden; if (!was) haptic('select'); placeEl.hidden = false; box.classList.add('placed'); st.place = r;
    placeEl.classList.remove('in', 'swap'); void placeEl.offsetWidth; placeEl.classList.add(was ? 'swap' : 'in');
    if (box.classList.contains('full') && wide() && window.innerWidth < 1560) deck(false);
    if (!flying) keepSeen(r);
  };
  const closePlace = (keep) => { if (!placeEl || placeEl.hidden) return; placeEl.hidden = true; box.classList.remove('placed'); st.place = null; if (!keep) select(null, false); };
  if (placeEl) swipeClose(placeEl, '.nf-pl-grab, .nf-nr.full .nf-pl-t', () => closePlace(), () => !wide());
  // Expanded: keep what was asked for clear of the search on top and the deck at the bottom.
  const deckPad = (n) => { if (!box.classList.contains('full')) return { padding: [n, n] }; const fb = $('[data-nr-fullbar]', box); return { paddingTopLeft: [n, 140], paddingBottomRight: [n, (fb ? fb.offsetHeight : 0) + 40] }; };
  const syncMap = (fit) => {
    if (!st.map) return; const L = st.L; const vis = shown().filter((r) => r.pin);
    rows.forEach((r) => { if (!r.pin) return; if (r.hidden) st.map.removeLayer(r.pin); else r.pin.addTo(st.map); });
    const near = st.at ? vis.slice().sort((x, y) => x.dist - y.dist)[0] : null;
    rows.forEach((r) => { if (r.pin && r.pin.getElement()) r.pin.getElement().classList.toggle('nearest', r === near); });
    // Spokes: from the chosen home gym out to what sits around it, coloured by what each place adds.
    if (st.spokes) { st.map.removeLayer(st.spokes); st.spokes = null; }
    if (st.home) {
      st.spokes = L.layerGroup().addTo(st.map); const reach = st.max || 10;
      vis.filter((r) => r.dist <= reach).sort((x, y) => x.dist - y.dist).slice(0, 40).forEach((r) => L.polyline([st.at, pos(r)], { color: SPOKE[r.dataset.top] || '#121416', weight: 1.6, opacity: 0.55, dashArray: '3 7', className: 'nf-spoke', interactive: false }).addTo(st.spokes));
    }
    if (st.you) st.you.setOpacity(st.spot === 'home' || st.spot === 'pin' ? 0 : 1);
    if (st.spot === 'pin' && st.at) {
      if (!st.drop) { st.drop = L.marker(st.at, { draggable: true, autoPan: true, zIndexOffset: 950, title: 'Your pin. Drag to move it.', icon: L.divIcon({ className: 'nf-droppin', html: '<span></span>', iconSize: [30, 40], iconAnchor: [15, 38] }) }).addTo(st.map);
        st.drop.on('dragend', () => { const p = st.drop.getLatLng(); track('fit_tab', { detail: 'near_pin_drag' }); located([p.lat, p.lng], 'your pin', 'pin'); }); }
      else { st.drop.setLatLng(st.at); if (!st.map.hasLayer(st.drop)) st.drop.addTo(st.map); }
    } else if (st.drop && st.map.hasLayer(st.drop)) st.map.removeLayer(st.drop);
    if (st.at) {
      if (!st.you) st.you = L.marker(st.at, { opacity: st.spot === 'home' || st.spot === 'pin' ? 0 : 1, icon: L.divIcon({ className: 'nf-you', html: '<i></i>', iconSize: [22, 22], iconAnchor: [11, 11] }), interactive: false, keyboard: false, zIndexOffset: 900 }).addTo(st.map);
      else st.you.setLatLng(st.at);
      drawRings();
    }
    inView();
    if (!fit || !vis.length) return;
    if (st.at && st.max) { st.map.flyToBounds(L.latLng(st.at).toBounds(st.max * 1609.34 * 2.15), Object.assign({ maxZoom: 14, duration: 0.8 }, deckPad(16))); return; }
    const pts = st.at ? [st.at, ...vis.slice().sort((x, y) => x.dist - y.dist).slice(0, 6).map(pos)] : vis.map(pos);
    st.map.flyToBounds(L.latLngBounds(pts), Object.assign({ maxZoom: 13, duration: 0.8 }, deckPad(40)));
  };
  const startMap = () => {
    if (st.ready) return st.ready;
    st.ready = loadLeaflet().then((L) => {
      st.L = L; const map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: false, attributionControl: true, minZoom: 8, maxZoom: 17 }).setView([33.9, -117.85], 9);
      map.attributionControl.setPrefix(false);
      if (calm) { map.flyTo = (c, z) => map.setView(c, z, { animate: false }); map.flyToBounds = (bb, opt) => map.fitBounds(bb, Object.assign({}, opt, { animate: false })); }
      L.control.zoom({ position: 'topright' }).addTo(map);
      map.createPane('base').style.zIndex = 100; map.createPane('names').style.zIndex = 110;
      L.polygon([...COAST, [32.53, -114.4], [35.6, -114.4], [35.6, -120.6]], { pane: 'base', renderer: L.svg({ pane: 'base' }), stroke: false, fillColor: '#F1EBE2', fillOpacity: 1, interactive: false }).addTo(map);
      PLACE_NAMES.forEach(([n, la, ln]) => L.marker([la, ln], { pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({ className: 'nf-mapname', html: n, iconSize: [160, 16], iconAnchor: [80, 8] }) }).addTo(map));
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(map);
      map.on('click', (e) => {
        map.scrollWheelZoom.enable();
        if (!st.dropping) { closePlace(); return; }
        arm(false); haptic('tap'); track('fit_tab', { detail: 'near_pin_drop' }); located([e.latlng.lat, e.latlng.lng], 'your pin', 'pin');
      });
      map.on('moveend zoomend', inView);
      map.on('popupclose', () => select(null, false));
      rows.forEach((r) => {
        if (!r.dataset.lat) return;
        r.pin = L.marker(pos(r), { title: nameOf(r), riseOnHover: true, icon: L.divIcon(r.dataset.mono
          ? { className: 'nf-pin nf-pin-chain nf-pin-' + r.dataset.top, html: '<span><b>' + r.dataset.mono + '</b></span><i>' + (icons[r.dataset.ic] || '') + '</i>', iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -18] }
          : { className: 'nf-pin nf-pin-' + r.dataset.top + (r.dataset.pick ? ' pick' : ''), html: '<span><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#kx-' + r.dataset.top + '"/></svg></span>', iconSize: [34, 34], iconAnchor: [17, 17], popupAnchor: [0, -16] }) });
        r.pin.bindTooltip(nameOf(r), { direction: 'top', offset: [0, -20], className: 'nf-tip' });
        r.pin.on('click', () => {
          haptic('select'); select(r, true); track('fit_tab', { detail: 'near_pin' });
          if (wide() || box.classList.contains('full')) { r.pin.closeTooltip(); openPlace(r); }
          else cardTo(r);
        });
      });
      // The three home gyms: a triangle between them, and an avatar pin with its name on each.
      if (mine.length === 3) L.polygon(mine.map(minePos), { color: '#FF8A6B', weight: 2, opacity: 0.9, dashArray: '2 8', fillColor: '#FF8A6B', fillOpacity: 0.05, interactive: false, className: 'nf-tri' }).addTo(map);
      mine.forEach((g) => {
        // The pin carries the same emblem as the card (with its own clip id, so the two never collide).
        const art = $('.nf-gx', g); const id = art ? art.dataset.gx : ''; const face = art ? art.outerHTML.split(id).join(id + '-pin') : '';
        g.pin = L.marker(minePos(g), { title: 'Home gym: ' + g.dataset.name, zIndexOffset: 800, riseOnHover: true, icon: L.divIcon({ className: 'nf-pin nf-pin-coach', html: '<i style="border-color:' + g.dataset.hg + '"></i><span>' + face + '</span><em style="--hg:' + g.dataset.hg + '">' + g.dataset.name + '</em>', iconSize: [64, 64], iconAnchor: [32, 32], popupAnchor: [0, -32] }) }).addTo(map);
        g.pin.bindPopup('<div class="nf-pop nf-pop-coach">' + mineHtml(g) + '</div>', { maxWidth: 270, minWidth: 210, autoPanPadding: [24, 70], autoPanPaddingTopLeft: box.classList.contains('full') ? [24, 150] : null });
        g.pin.on('click', () => { haptic('tap'); track('fit_tab', { detail: 'near_home_pin' }); });
      });
      st.map = map; syncMap(true);
    }).catch(() => { mapEl.innerHTML = '<p class="nf-nr-maperr">The map could not load. The list below still works.</p>'; });
    return st.ready;
  };

  const draw = (fit, keep) => {
    if (!keep) st.limit = STEP;
    if (st.at) rows.forEach((r) => {
      const has = !!r.dataset.lat; r.dist = has ? miles(st.at, pos(r)) : Infinity;
      $('.nf-nr-d b', r).textContent = has ? fmt(r.dist) : r.dataset.region;
      $('.nf-nr-d small', r).textContent = has ? 'miles' : 'no address';
      r.classList.toggle('near', has && r.dist <= 5);
    });
    let count = 0;
    rows.forEach((r) => {
      const c = r.dataset.cat.split(' ');
      const ok = (st.top === 'all' || c.includes(st.top)) && (!st.kinds.size || [...st.kinds].some((k) => c.includes(k))) &&
        (!st.regs.size || st.regs.has(r.dataset.region)) && (!st.brands.size || st.brands.has(r.dataset.brand)) && (st.max === null || !st.at || r.dist <= st.max);
      r.hidden = !ok; if (ok) count++;
    });
    const sort = st.sort === 'near' && !st.at ? 'az' : st.sort;
    const by = { near: (x, y) => x.dist - y.dist, az: (x, y) => nameOf(x).localeCompare(nameOf(y)),
      old: (x, y) => (Number(x.dataset.since) || 9999) - (Number(y.dataset.since) || 9999) || nameOf(x).localeCompare(nameOf(y)),
      score: (x, y) => (Number(y.dataset.score) || 0) - (Number(x.dataset.score) || 0) }[sort];
    // The list shows twenty at a time. Every row stays in the page (and on the map); the rest wait behind Show more.
    let seen = 0;
    [...rows].sort(by).forEach((r) => { list.appendChild(r); const cut = !r.hidden && ++seen > st.limit; r.classList.toggle('nf-nr-cut', cut); });
    if (more) { const left = count - Math.min(count, st.limit); more.hidden = left <= 0; more.textContent = 'Show ' + Math.min(STEP, left) + ' more · ' + left + ' left'; }
    drawHomes(); syncDist();
    const how = { near: 'closest to ' + st.from + ' first', az: 'A to Z', old: 'longest running first', score: 'my rating, highest first' }[sort];
    const sumEl = $('[data-nr-sum]', box);
    if (sumEl) { const w = { strike: 'striking ', pilates: 'Pilates ', yoga: 'yoga ', run: 'run and HIIT ' }[st.top] || '';
      sumEl.textContent = count + ' ' + w + (count === 1 ? 'place' : 'places') + (st.at && st.max !== null ? ' within ' + st.max + (st.max === 1 ? ' mile of ' : ' miles of ') + st.from : st.at ? ', closest to ' + st.from + ' first' : ' on the map'); }
    $$('[data-nr-spotbtn]', box).forEach((bt) => bt.setAttribute('aria-pressed', String(bt.dataset.nrSpotbtn === 'you' ? st.spot === 'you' : !!st.home && st.home.dataset.slug === bt.dataset.nrSpotbtn)));
    status.textContent = count + (count === 1 ? ' place, ' : ' places, ') + how + '.' + (st.sort === 'near' && !st.at ? ' Share your location to see the closest first.' : '') + (count === 0 ? ' Nothing matches: loosen a filter.' : '');
    const active = st.kinds.size + st.regs.size + st.brands.size + (st.max !== null ? 1 : 0);
    const badge = $('[data-nr-badge]', box); if (badge) { badge.hidden = !active; badge.textContent = String(active); }
    const done = $('[data-nr-done]', box); if (done) done.textContent = 'Show ' + count + (count === 1 ? ' place' : ' places');
    if (st.map) st.map.closePopup();
    fillCards(); syncMap(fit !== false);
  };
  const setTop = (id) => {
    st.top = id; st.kinds.clear();
    $$('[data-nr-top]', box).forEach((bt) => bt.setAttribute('aria-pressed', String(bt.dataset.nrTop === id)));
    $$('[data-nr-sub]', box).forEach((g) => { g.hidden = g.dataset.nrSub !== id; });
    $$('[data-nr-kind]', box).forEach((bt) => bt.setAttribute('aria-pressed', 'false'));
    // Run by: only the names that have places in this branch stay visible.
    $$('[data-nr-brand]', box).forEach((bt) => { const fits = id === 'all' || bt.dataset.tops.split(' ').includes(id); bt.hidden = !fits; if (!fits) { st.brands.delete(bt.dataset.nrBrand); bt.setAttribute('aria-pressed', 'false'); } });
  };
  const setView = (v, fit) => {
    split.dataset.view = v; $$('[data-nr-view]', box).forEach((bt) => bt.setAttribute('aria-pressed', String(bt.dataset.nrView === v)));
    if (v === 'map') startMap().then(() => { if (st.map) { st.map.invalidateSize(); syncMap(fit !== false); } });
  };
  const sheet = (open) => {
    panel.classList.toggle('open', open); shade.hidden = !open; document.documentElement.classList.toggle('nf-sheet', open && !wide());
    if (open && !wide()) { panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); } else { panel.removeAttribute('role'); panel.removeAttribute('aria-modal'); } $('[data-nr-sheet]', box).setAttribute('aria-expanded', String(open));
    if (open) { const f = $('button:not([hidden]), input', panel); if (f) f.focus({ preventScroll: true }); } else if (!wide()) $('[data-nr-sheet]', box).focus({ preventScroll: true });
  };
  swipeClose(panel, '.nf-nr-grab, .nf-nr-ptitle', () => sheet(false), () => !wide() && panel.classList.contains('open'));
  // On a phone the open sheet is modal: Tab and Shift+Tab stay inside it.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || wide() || !panel.classList.contains('open')) return;
    const f = $$('button, a[href], input, select, [tabindex]:not([tabindex="-1"])', panel).filter((x) => !x.disabled && x.getClientRects().length);
    if (!f.length) return; const a = f[0], z = f[f.length - 1];
    if (!panel.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  const located = (at, from, kind) => {
    st.home = null; st.spot = kind || 'you'; st.at = at; st.from = from; distIn.disabled = false; const note = $('[data-nr-distnote]', box); if (note) note.textContent = 'Measured from ' + from + ', in a straight line.';
    haptic('done'); draw();
  };

  box.addEventListener('click', (e) => {
    const hit = (sel) => e.target.closest(sel);
    const top = hit('[data-nr-top]');
    if (top) { haptic('select'); setTop(top.dataset.nrTop); track('fit_tab', { detail: 'near_' + st.top }); draw(); return; }
    const kind = hit('[data-nr-kind]');
    if (kind) { haptic('select'); const k = kind.dataset.nrKind; if (st.kinds.has(k)) st.kinds.delete(k); else st.kinds.add(k); kind.setAttribute('aria-pressed', String(st.kinds.has(k))); track('fit_tab', { detail: 'near_kind_' + k }); draw(); return; }
    const brand = hit('[data-nr-brand]');
    if (brand) { haptic('select'); const k = brand.dataset.nrBrand; if (st.brands.has(k)) st.brands.delete(k); else st.brands.add(k); brand.setAttribute('aria-pressed', String(st.brands.has(k))); track('fit_tab', { detail: 'near_brand_' + k }); draw(); return; }
    const reg = hit('[data-nr-reg]');
    if (reg) { haptic('select'); const k = reg.dataset.nrReg; if (st.regs.has(k)) st.regs.delete(k); else st.regs.add(k); reg.setAttribute('aria-pressed', String(st.regs.has(k))); draw(); return; }
    if (hit('[data-nr-clear]')) { haptic('tap'); st.kinds.clear(); st.regs.clear(); st.brands.clear(); st.max = null; distIn.value = 0; $$('[data-nr-kind], [data-nr-reg], [data-nr-brand]', box).forEach((bt) => bt.setAttribute('aria-pressed', 'false')); draw(); return; }
    if (hit('[data-nr-sheet]')) { haptic('tap'); sheet(!panel.classList.contains('open')); return; }
    if (hit('[data-nr-done]') || hit('[data-nr-shade]')) { sheet(false); return; }
    const view = hit('[data-nr-view]');
    if (view) { haptic('tap'); setView(view.dataset.nrView); if (!wide()) split.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); return; }
    if (hit('[data-nr-more]')) { haptic('tap'); st.limit += STEP; track('fit_tab', { detail: 'near_more' }); draw(false, true); return; }
    const mi = hit('[data-nr-mi]');
    if (mi) { distIn.value = mi.dataset.nrMi; distIn.dispatchEvent(new Event('input')); return; }
    if (hit('[data-nr-deck]')) { haptic('tick'); deck(box.classList.contains('mini')); return; }
    if (hit('[data-nr-full]')) { haptic('tap'); full(!box.classList.contains('full')); track('fit_tab', { detail: 'near_expand' }); return; }
    if (hit('[data-nr-drop]')) {
      haptic('tap'); const on = !st.dropping; if (on && !wide()) { setView('map', false); split.scrollIntoView({ block: 'start' }); }
      startMap().then(() => { arm(on); if (on) status.textContent = 'Now click the map where you want to measure from.'; });
      return;
    }
    const tryIt = hit('[data-nr-try]');
    if (tryIt) {
      haptic('select'); const g = mine.find((x) => x.dataset.slug === tryIt.dataset.slug); if (!g) return;
      if (st.home !== g) setHome(g); setTop(tryIt.dataset.top); st.max = MILES[Number(tryIt.dataset.mi)];
      track('fit_tab', { detail: 'near_try_' + g.dataset.slug }); draw();
      if (wide() || split.dataset.view === 'map') startMap(); else list.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
      return;
    }
    const homePin = hit('[data-nr-home-pin]');
    if (homePin) { haptic('select'); const g = mine.find((x) => x.dataset.slug === homePin.dataset.nrHomePin); if (g) { if (st.home !== g) setHome(g); st.map.closePopup(); draw(); } return; }
    const home = hit('[data-nr-home]');
    if (home) {
      haptic('select'); const g = home.closest('.nf-nr-home'); setHome(g); track('fit_tab', { detail: 'near_home_' + g.dataset.slug }); draw();
      // Phones start the map only on the Map tab, when it has a size; starting it hidden breaks its maths.
      if (st.home && (wide() || split.dataset.view === 'map')) startMap().then(() => { if (st.map && wide()) st.map.once('moveend', () => g.pin && g.pin.openPopup()); });
      return;
    }
    if (hit('[data-nr-place-x]')) { haptic('tick'); closePlace(); return; }
    const stepBt = hit('[data-nr-place-step]');
    if (stepBt && st.place) { haptic('tick'); const list = shownRows(); const n = list[(list.indexOf(st.place) + Number(stepBt.dataset.nrPlaceStep) + list.length) % list.length]; if (n) { flyToRow(n, true); track('fit_tab', { detail: 'near_place_step' }); } return; }
    if (hit('[data-nr-place-from]') && st.place) { haptic('select'); const r = st.place; closePlace(); track('fit_tab', { detail: 'near_from_place' }); located(pos(r), nameOf(r), 'addr'); return; }
    const show = hit('[data-nr-show]');
    if (show) {
      haptic('select'); const r = show.closest('li'); if (!wide()) { setView('map', false); mapEl.scrollIntoView({ block: 'center' }); }
      startMap().then(() => { flyToRow(r, true); if (!wide()) cardTo(r); }); return;
    }
    const fly = hit('[data-nr-fly]');
    if (fly) {
      haptic('tap'); const to = fly.dataset.nrFly;
      startMap().then(() => {
        if (!st.map) return; const L = st.L; const vis = shown().filter((r) => r.pin);
        if (to === 'me') { if (st.at) st.map.flyTo(st.at, 12, { duration: 0.8 }); else status.textContent = 'Tap Use my location or pick an area first, then Me brings the map back to you.'; }
        else if (to === 'all') { if (vis.length) st.map.flyToBounds(L.latLngBounds(vis.map(pos)), { padding: [40, 40], duration: 0.9 }); }
        else if (to === 'lucky') { const pool = st.at ? vis.slice().sort((x, y) => x.dist - y.dist).slice(0, 12) : vis; const r = pool[Math.floor(Math.random() * pool.length)]; if (r) { haptic('select'); flyToRow(r, true); cardTo(r); } }
        else if (REGION_BOX[to]) st.map.flyToBounds(L.latLngBounds(REGION_BOX[to]), { duration: 0.9 });
        track('fit_tab', { detail: 'near_fly_' + to.toLowerCase() });
      });
      return;
    }
    if (hit('[data-nr-geo]')) {
      if (!navigator.geolocation) { status.textContent = 'This browser cannot share a location. Pick an area instead.'; return; }
      status.textContent = 'Finding you…';
      navigator.geolocation.getCurrentPosition((p) => {
        const sel = $('[data-nr-city]', box); if (sel) sel.value = '';
        track('fit_tab', { detail: 'near_located' }); located([p.coords.latitude, p.coords.longitude], 'you');
      }, () => { status.textContent = 'I could not get your location. Pick an area instead, or allow location for this site and try again.'; },
      { maximumAge: 300000, timeout: 12000 });
    }
  });
  const city = $('[data-nr-city]', box);
  const pickCity = () => { if (!city.value) return; track('fit_tab', { detail: 'near_area' }); located(city.value.split(',').map(Number), city.options[city.selectedIndex].textContent); };
  if (city) city.addEventListener('change', pickCity);
  sortSel.addEventListener('change', () => { st.sort = sortSel.value; haptic('select'); track('fit_tab', { detail: 'near_sort_' + st.sort }); draw(false); });
  distIn.addEventListener('input', () => {
    const was = st.max; st.max = MILES[Number(distIn.value)];
    // A light tick per stop; a firmer one when the scale turns from single miles to fives.
    if (was !== st.max) haptic((was === null ? 0 : was) <= 5 !== (st.max === null ? 0 : st.max) <= 5 ? 'select' : 'tick');
    draw();
    if (!st.at && st.max !== null) status.textContent = 'Pick a spot first: one of my gyms, your location, an address or a pin. Then the distance applies.';
  });
  const addr = $('[data-nr-addr]', box);
  if (addr) addr.addEventListener('submit', (e) => {
    e.preventDefault(); const q = addr.elements.q.value.trim(); if (!q) return;
    status.textContent = 'Looking that up…'; track('fit_tab', { detail: 'near_address' });
    // OpenStreetMap's search, limited to Southern California. Only the typed text is sent.
    fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&viewbox=-119.6,35.0,-116.2,33.0&bounded=1&q=' + encodeURIComponent(q))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((hits) => { const h = hits && hits[0]; if (!h) { status.textContent = 'I could not find that in Southern California. Try a city, or drop a pin on the map.'; return; }
        const sel = $('[data-nr-city]', box); if (sel) sel.value = ''; located([Number(h.lat), Number(h.lon)], q.length > 28 ? q.slice(0, 27) + '…' : q, 'addr'); })
      .catch(() => { status.textContent = 'The address search did not answer. Pick an area or drop a pin on the map instead.'; });
  });
  // ---- Smart search: one box that reads a kind, a distance, a spot, a chain or a place name. Nothing typed here is
  // put in an event; only an address the visitor chooses to look up goes to OpenStreetMap's search. ----
  const qIn = $('[data-nr-q]', box); const sug = $('[data-nr-sug]', box); const qx = $('[data-nr-qx]', box);
  if (qIn && sug) {
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const KW = [['yoga', ['hot yoga', 'yoga', 'vinyasa']], ['pilates', ['reformer pilates', 'pilates', 'reformer', 'lagree']], ['strike', ['muay thai', 'kickboxing', 'boxing', 'fight gym', 'striking', 'mma']], ['run', ['running', 'intervals', 'interval', 'treadmill', 'hiit', 'run', 'cardio']]];
    const TOPN = { yoga: 'Yoga', pilates: 'Pilates', strike: 'Striking', run: 'Run and HIIT' };
    const BRAND = { corepower: ['corepower yoga', 'corepower', 'core power'], yogasix: ['yogasix', 'yoga six'], ufc: ['ufc gym', 'ufc'], '9round': ['9round', '9 round', 'nine round'], rumble: ['rumble boxing', 'rumble'], orangetheory: ['orangetheory', 'orange theory'], stride: ['stride fitness', 'stride'] };
    const BRANDN = { corepower: 'CorePower Yoga', yogasix: 'YogaSix', ufc: 'UFC Gym', '9round': '9Round', rumble: 'Rumble', orangetheory: 'Orangetheory', stride: 'Stride' };
    const areas = city ? [...city.options].filter((o) => o.value).map((o) => ({ name: o.textContent, key: norm(o.textContent), value: o.value })) : [];
    const homesQ = mine.map((g) => ({ g, keys: [norm(g.dataset.name), norm(g.dataset.city)].concat(g.dataset.slug === 'rancho-santa-margarita' ? ['rsm'] : []) }));
    const STOP = new Set(['near', 'nearby', 'from', 'within', 'of', 'next', 'to', 'by', 'in', 'around', 'at', 'a', 'an', 'the', 'studio', 'studios', 'gym', 'gyms', 'place', 'places', 'class', 'classes', 'miles', 'mile', 'mi', 'close', 'closest', 'nearest', 'find', 'show', 'for', 'and', 'after', 'my']);
    const jewel = (top) => '<span class="nf-kx nf-top-' + top + '" aria-hidden="true"><svg viewBox="0 0 48 48"><use href="#kx-' + top + '"/></svg></span>';
    const ICO = { read: '<path d="M5 12l5 5 9-10"/>', spot: '<path d="M12 21s-6-5.6-6-10.500a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>', addr: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', tip: '<path d="M12 3l2.4 5.6 6 .6-4.5 4 1.3 5.900L12 16l-5.2 3.1 1.3-5.9-4.5-4 6-.600z"/>' };
    const ico = (k) => '<span class="nf-nr-sug-i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICO[k] + '</svg></span>';
    const parse = (q) => {
      let s = ' ' + norm(q) + ' '; const p = {};
      const take = (words) => { for (const w of words) { const i = s.indexOf(' ' + w + ' '); if (i >= 0) { s = s.slice(0, i) + ' ' + s.slice(i + w.length + 1); return w; } } return null; };
      for (const h of homesQ) if (take([h.keys[0]])) { p.home = h.g; break; }
      for (const id of Object.keys(BRAND)) if ($('[data-nr-brand="' + id + '"]', box) && take(BRAND[id])) { p.brand = id; break; }
      for (const [top, words] of KW) if (take(words)) { p.top = top; break; }
      const m = s.match(/ (\d{1,2}) ?(?:mi|mile|miles) /) || s.match(/ within (\d{1,2}) /);
      if (m) { const n = Number(m[1]); p.max = MILES.filter((x) => x !== null).reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); s = s.replace(m[0], ' '); }
      if (!p.home) for (const h of homesQ) if (take(h.keys.slice(1))) { p.home = h.g; break; }
      if (!p.home) for (const a of areas) if (take([a.key])) { p.area = a; break; }
      if (!p.home && !p.area && take(['near me', 'my location', 'around me', 'me'])) p.me = true;
      if (p.brand && !p.top) { const b = $('[data-nr-brand="' + p.brand + '"]', box); const tops = b ? b.dataset.tops.split(' ') : []; if (tops.length === 1) p.top = tops[0]; }
      p.rest = s.split(' ').filter((w) => w && !STOP.has(w)).join(' ');
      p.any = !!(p.top || p.brand || p.max || p.home || p.area || p.me);
      return p;
    };
    const say = (p) => [p.brand ? BRANDN[p.brand] : p.top ? TOPN[p.top] : 'Every kind', p.max ? 'within ' + p.max + (p.max === 1 ? ' mile' : ' miles') : null, (p.max ? 'of ' : 'near ') + (p.home ? p.home.dataset.name : p.area ? p.area.name : p.me ? 'you' : st.at && p.max ? st.from : '')].map((x) => (x === 'of ' || x === 'near ' ? null : x)).filter(Boolean).join(' ');
    const run = (p) => {
      if (p.top || p.brand) setTop(p.top || 'all');
      if (p.brand) { const b = $('[data-nr-brand="' + p.brand + '"]', box); if (b && !b.hidden) { st.brands.clear(); $$('[data-nr-brand]', box).forEach((x) => x.setAttribute('aria-pressed', 'false')); st.brands.add(p.brand); b.setAttribute('aria-pressed', 'true'); } }
      if (p.home) { if (st.home !== p.home) setHome(p.home); } else if (p.area) { city.value = p.area.value; located(p.area.value.split(',').map(Number), p.area.name, 'area'); } else if (p.me) { const geo = $('[data-nr-geo]', box); if (geo) geo.click(); }
      if (p.max) { st.max = p.max; distIn.value = MILES.indexOf(p.max); }
      haptic('select'); track('fit_tab', { detail: 'near_search' }); draw(); startMap();
      if (p.max && !st.at && !p.me) status.textContent = 'Pick a spot to measure from: one of my gyms, an area, your location or a pin.';
    };
    let items = []; let act = -1;
    const close = () => { sug.hidden = true; qIn.setAttribute('aria-expanded', 'false'); qIn.removeAttribute('aria-activedescendant'); act = -1; };
    const paint = () => {
      sug.innerHTML = items.map((it, i) => (it.head ? '<p class="nf-nr-sug-h">' + it.head + '</p>' : '') + '<button type="button" role="option" id="nr-o-' + i + '" data-nr-opt="' + i + '" aria-selected="' + (i === act) + '"' + (it.cls ? ' class="' + it.cls + '"' : '') + '>' + it.icon + '<span><b>' + it.t + '</b>' + (it.s ? '<small>' + it.s + '</small>' : '') + '</span>' + (it.go ? '<em>' + it.go + '</em>' : '') + '</button>').join('');
      sug.hidden = !items.length; qIn.setAttribute('aria-expanded', String(!!items.length));
      if (act >= 0) qIn.setAttribute('aria-activedescendant', 'nr-o-' + act); else qIn.removeAttribute('aria-activedescendant');
    };
    const esc2 = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const build = () => {
      const q = qIn.value.trim(); qx.hidden = !q; items = []; act = -1;
      if (!q) {
        [['Yoga 4 miles from Brea', 'yoga'], ['Pilates near RSM', 'pilates'], ['Intervals within 10 miles of Corona', 'run'], ['Boxing near me', 'strike']].forEach(([t, top], i) => items.push({ head: i ? '' : 'Try typing', icon: jewel(top), t, s: '', go: 'Try', fn: () => { qIn.value = t; run(parse(t)); close(); qx.hidden = false; } }));
        return paint();
      }
      const p = parse(q);
      if (p.any) { items.push({ head: 'I read that as', cls: 'read', icon: p.top ? jewel(p.top) : ico('read'), t: esc2(say(p)), s: p.max && !p.home && !p.area && !p.me && !st.at ? 'Add a spot: Brea, RSM, Corona, a city or “near me”' : '', go: 'Show', fn: () => { run(p); close(); qIn.blur(); } }); act = 0; }
      const rest = p.rest;
      if (rest.length >= 2) {
        // A place by name: every word typed (kind words included, so "ra yoga" finds Ra Yoga) starts a word in the name.
        const words = norm(q).split(' ').filter((w) => !STOP.has(w) && !/^\d+$/.test(w));
        const hits = rows.filter((r) => { const n = norm(nameOf(r)).split(' '); return words.every((w) => n.some((x) => x.startsWith(w))); }).slice(0, 4);
        const nameFirst = hits.length && !p.max && !p.home && !p.area && !p.me && !p.brand;
        hits.forEach((r, i) => items.push({ head: i ? '' : 'Places', icon: jewel(r.dataset.top), t: esc2(nameOf(r)), s: esc2((r.dataset.addr || '').split(',').slice(-2, -1)[0] || r.dataset.region).trim(), go: 'Go', fn: () => { close(); qIn.blur(); r.hidden = false; startMap().then(() => flyToRow(r, true)); } }));
        const sp = homesQ.filter((h) => !p.home && h.keys.some((k) => k.startsWith(rest))).map((h) => ({ t: h.g.dataset.name, s: 'My home gym in ' + h.g.dataset.city, p2: { home: h.g } }))
          .concat(areas.filter((a) => !p.area && a.key.startsWith(rest) && !homesQ.some((h) => h.keys.includes(a.key))).map((a) => ({ t: a.name, s: 'Area', p2: { area: a } }))).slice(0, 2);
        sp.forEach((x, i) => items.push({ head: i ? '' : 'Measure from', icon: ico('spot'), t: esc2(x.t), s: x.s, go: 'Set', fn: () => { run(Object.assign({}, p, x.p2, { rest: '' })); close(); qIn.blur(); } }));
        if (rest.length >= 4 && addr) items.push({ head: 'Somewhere else', icon: ico('addr'), t: 'Look up “' + esc2(rest) + '” as an address', s: 'Searches OpenStreetMap for this text only', go: 'Find', fn: () => { if (p.any) run(Object.assign({}, p, { home: null, area: null, me: false })); addr.elements.q.value = rest; close(); qIn.blur(); startMap(); addr.requestSubmit(); } });
        if (act < 0 && items.length) act = 0;
        if (nameFirst && p.any) { const read = items.shift(); const at = items.findIndex((x, i) => i >= hits.length); items.splice(at < 0 ? items.length : at, 0, read); read.head = 'Or every one'; items[0].head = 'Places'; act = 0; }
      }
      if (!items.length) items.push({ head: 'No match yet', icon: ico('tip'), t: 'Type a kind, a distance or a place', s: 'For example: hot yoga 5 miles from Irvine', go: '', fn: () => {} });
      paint();
    };
    qIn.addEventListener('input', build); qIn.addEventListener('focus', build);
    qIn.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== qIn) close(); }, 120));
    sug.addEventListener('pointerdown', (e) => e.preventDefault());
    sug.addEventListener('click', (e) => { const o = e.target.closest('[data-nr-opt]'); if (o) { e.stopPropagation(); haptic('tap'); items[Number(o.dataset.nrOpt)].fn(); } });
    qx.addEventListener('click', (e) => { e.stopPropagation(); qIn.value = ''; qIn.focus(); build(); });
    qIn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (sug.hidden) return build(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; paint(); const o = $('#nr-o-' + act, sug); if (o) o.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); if (sug.hidden) build(); const it = items[act >= 0 ? act : 0]; if (it) it.fn(); }
      else if (e.key === 'Escape' && !sug.hidden) { e.stopPropagation(); close(); }
    });
  }
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (panel.classList.contains('open')) sheet(false); else if (st.dropping) arm(false); else if (placeEl && !placeEl.hidden) closePlace(); else if (box.classList.contains('full')) full(false); });
  // Desktop: the filters open as a card over the page, and a click anywhere else closes it.
  document.addEventListener('click', (e) => { if (wide() && panel.classList.contains('open') && !e.target.closest('[data-nr-panel], [data-nr-sheet]')) sheet(false); });
  rows.forEach((r) => {
    r.addEventListener('mouseenter', () => { if (r.pin && r.pin.getElement()) r.pin.getElement().classList.add('hot'); });
    r.addEventListener('mouseleave', () => { if (r.pin && r.pin.getElement()) r.pin.getElement().classList.remove('hot'); });
  });
  if (cards) {
    let timer; cards.addEventListener('scroll', () => {
      if (cards.lock) return; clearTimeout(timer);
      timer = setTimeout(() => {
        const mid = cards.scrollLeft + cards.clientWidth / 2; let best = null; let gap = Infinity;
        [...cards.children].forEach((el) => { const g = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid); if (g < gap) { gap = g; best = el; } });
        const r = best && cards.rows[Number(best.dataset.i)]; if (r && r !== st.sel) { haptic('tick'); flyToRow(r, false); }
      }, 140);
    }, { passive: true });
  }
  // Links from the guides and profiles can open the map already filtered: ?show=strike&kind=boxing, ?area=Brea, ?focus=slug
  const qs = new URLSearchParams(location.search);
  if ($('[data-nr-top="' + qs.get('show') + '"]', box)) setTop(qs.get('show'));
  const k0 = qs.get('kind') && $('[data-nr-sub="' + st.top + '"] [data-nr-kind="' + qs.get('kind') + '"]', box); if (k0) { st.kinds.add(qs.get('kind')); k0.setAttribute('aria-pressed', 'true'); }
  const b0 = qs.get('brand') && $('[data-nr-brand="' + qs.get('brand') + '"]:not([hidden])', box); if (b0) { st.brands.add(qs.get('brand')); b0.setAttribute('aria-pressed', 'true'); }
  const a0 = qs.get('area') && city && [...city.options].find((o) => o.textContent.toLowerCase() === qs.get('area').toLowerCase());
  if (a0) { city.value = a0.value; st.at = a0.value.split(',').map(Number); st.from = a0.textContent; distIn.disabled = false; }
  draw(false);
  const f0 = qs.get('focus') && rows.find((r) => r.dataset.slug === qs.get('focus'));
  if (f0) { if (!wide()) setView('map', false); startMap().then(() => { flyToRow(f0, true); cardTo(f0); }); }
  // Desktop shows list and map side by side, so the map starts when it scrolls near. Phones start it on the Map tab.
  if (wide() && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) { io.disconnect(); startMap(); } }, { rootMargin: '300px' });
    io.observe(mapEl);
  }
}

// The one-session card: a code typed here travels to the booking page, where the price is shown.
function mountOnce() {
  const box = $('[data-once]');
  if (!box) return;
  const go = $('[data-once-go]', box), goT = $('[data-once-go-t]', box);
  const codeB = $('[data-once-codeb]', box), codeBox = $('#once-code', box), code = $('[data-once-code]', box), codeT = $('[data-once-code-t]', box);
  const base = go.getAttribute('href');
  codeB.addEventListener('click', () => {
    codeBox.hidden = false;
    codeB.setAttribute('aria-expanded', 'true');
    code.focus();
    track('fit_tab', { detail: 'once_code_open' });
  });
  code.addEventListener('input', () => {
    const v = code.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    code.value = v;
    const ok = /^[A-Z0-9]{3,16}$/.test(v);
    go.setAttribute('href', ok ? base + '&promo=' + v : base);
    code.parentElement.classList.toggle('ok', ok);
    goT.textContent = ok ? 'Book with my code' : 'Book a session';
    codeT.textContent = ok ? 'Code ' + v + ' travels with your request. I apply it when I confirm.' : 'It travels with your request. I apply it when I confirm.';
  });
}

export function mountFitness() {
  mountOnce();
  mountPace();
  mountPackStage();
  if (document.body.dataset.mode !== 'fitness') return;
  const form = $('#nf-form');
  if (form) mountForm(form);
  mountCalendar(form);
  mountVideos();
  mountFocus();
  mountStance();
  mountCombo();
  mountOpen();
  mountRipple();
  reveal($$('.nf-art'));
  reveal($$('.nf-pairc'));
  mountPath();
  mountRank();
  mountNear();
  // Focus page mark: a click stamps the tile and sends out a ring.
  $$('[data-nf-fart]').forEach((f) => f.addEventListener('click', () => replay(f, 'hit')));
}

// Map floater: opens a card of the gyms Jay recommends; steps aside when it would sit on a link or button.
(() => {
  const box = document.querySelector('[data-mpf]');
  if (!box) return;
  const btn = box.querySelector('[data-mpf-btn]'), card = box.querySelector('.mpf-card');
  const set = (open) => { card.hidden = !open; box.classList.toggle('mpf-on', open); btn.setAttribute('aria-expanded', String(open)); if (open) box.classList.remove('mpf-shy'); };
  btn.addEventListener('click', () => { const open = card.hidden; set(open); if (open) { try { haptic('tap'); } catch (e) {} card.querySelector('.nf-two-k a')?.focus({ preventScroll: true }); } });
  box.querySelector('[data-mpf-close]').addEventListener('click', () => { set(false); btn.focus({ preventScroll: true }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { set(false); btn.focus({ preventScroll: true }); } });
  addEventListener('pointerdown', (e) => { if (!card.hidden && !box.contains(e.target)) set(false); });
  let timer = 0;
  const shy = () => {
    if (!card.hidden) return;
    box.classList.remove('mpf-shy');
    const r = btn.querySelector('.mpf-radar').getBoundingClientRect();
    const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((el) => !box.contains(el));
    if (under && under.closest('a, button, input, select, textarea, summary, label')) box.classList.add('mpf-shy');
  };
  addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(shy, 180); }, { passive: true });
  addEventListener('resize', shy);
})();

// Weekly programming widget: what the assessment shows decides the week. It cycles on its own until the visitor
// picks; then it stays where they put it. Example data only.
(() => {
  const S = 'stroke="#121416" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const svg = (inner) => '<svg viewBox="0 0 56 56" fill="none" aria-hidden="true">' + inner + '</svg>';
  const IC = {
    me: svg('<g ' + S + '><path d="M10 40c0-7 4-11 9-11s9 4 9 11" fill="#fff"/><circle cx="19" cy="21" r="5.5" fill="#fff"/><g class="rx-a rx-jab"><path d="M33 22h7a6 6 0 0 1 6 6v5a5 5 0 0 1-5 5h-8z" fill="#FF8A6B"/><path d="M33 22v16M38 22v-3a3 3 0 0 1 6 0v4" /></g><path d="M28 30h5"/></g>'),
    interval: svg('<g ' + S + '><path d="M24 8h8M28 8v5" /><circle cx="28" cy="31" r="15" fill="#fff"/><path d="M40 17l3-3"/><path d="M15 31h5l3-6 4 11 3-7 2 2h9" stroke="#2E6BE6"/><g class="rx-a rx-spin"><path d="M28 31V20" stroke="#FFC857" stroke-width="2.6"/></g><circle cx="28" cy="31" r="2" fill="#121416"/></g>'),
    yoga: svg('<g ' + S + '><g class="rx-a rx-breathe"><path d="M28 14c5 6 5 14 0 22-5-8-5-16 0-22z" fill="#B9A7F5"/><path d="M28 36c-9-1-14-7-15-15 8 1 13 6 15 15z" fill="#fff"/><path d="M28 36c9-1 14-7 15-15-8 1-13 6-15 15z" fill="#fff"/></g><path d="M10 40c6 5 30 5 36 0"/><path d="M28 36v6"/></g>'),
    pilates: svg('<g ' + S + '><rect x="7" y="34" width="42" height="7" rx="2.5" fill="#fff"/><path d="M11 41v5M45 41v5M7 30v-9M7 21h5"/><g class="rx-a rx-slide"><rect x="18" y="27" width="18" height="7" rx="2.5" fill="#7FD3C8"/><path d="M21 27v-4h6"/></g><path d="M40 37h5M40 38.5h5" stroke="#1F8A7D"/><path d="M36 30.500c2-2 4 2 6 0s3-1 4-.5" stroke="#1F8A7D"/></g>'),
    strike: svg('<g ' + S + '><g class="rx-a rx-jab"><path d="M16 22a10 10 0 0 1 10-10h6a9 9 0 0 1 9 9v6a8 8 0 0 1-8 8H21a5 5 0 0 1-5-5z" fill="#FF8A6B"/><path d="M16 26h8a4 4 0 0 0 0-8h-3"/><path d="M21 35v6h14v-6" fill="#fff"/><path d="M24 38h8"/></g><path d="M45 16l4-2M46 24h5M45 32l4 2" stroke="#E0563A"/></g>'),
    lift: svg('<g ' + S + '><g class="rx-a rx-lift"><path d="M12 24h32"/><rect x="8" y="16" width="6" height="16" rx="2.5" fill="#D9B99B"/><rect x="42" y="16" width="6" height="16" rx="2.5" fill="#D9B99B"/><path d="M4 20v8M52 20v8"/></g><path d="M22 46v-9a6 6 0 0 1 12 0v9" fill="#fff"/><path d="M22 34l-3-8M34 34l3-8"/></g>'),
    club: svg('<g ' + S + '><path d="M28 8v3"/><g class="rx-a rx-swing"><path d="M28 11v10"/><path d="M24 21h8l3 21a7 7 0 0 1-14 0z" fill="#D9B99B"/><path d="M23.500 30h9M22.500 37h11"/></g><path d="M12 48c8-3 24-3 32 0" stroke="#8A6A45"/></g>'),
  };
  const BOOK2 = ['/fitness/book?pack=12&pace=2', 'Add this session'];
  const MAP = (k) => ['/fitness/guides/near-me?show=' + k, 'Studios near me'];
  // The owner's copy (2026-12-28, second pass): professional coaching language. Everyday goals still lead. The heading keeps room for two
  // lines, so the card does not change height when it rolls. Example weeks only: no health claims in them.
  const YOGA = ['#B9A7F5', 'yoga', 'Yoga', 'Develop mobility, balance, and body awareness.', MAP('yoga')], PIL = ['#7FD3C8', 'pilates', 'Reformer Pilates', 'Develop trunk control and stability through controlled resistance.', MAP('pilates')];
  const CORE = ['#FF8A6B', 'me', 'Core Strength Training', 'Practice bracing, loaded carries, and rotational stability.', BOOK2], INT = (why) => ['#FFC857', 'interval', 'Interval Training', why, MAP('run')], LIFT = (why) => ['#D9B99B', 'lift', 'Independent Strength Training', why, null];
  const SEE = [
    ['Weight regained after a previous loss', 'lift', [LIFT('A strength program you can sustain on your own.'), INT('A second conditioning day to support consistency.')]],
    ['Body composition progress has slowed', 'me', [['#FF8A6B', 'me', 'Full-Body Strength Training', 'Compound lifts performed in sequence.', BOOK2], INT('Short, demanding efforts with planned rest.')]],
    ['Limited mobility after prolonged sitting', 'yoga', [YOGA, PIL]],
    ['New to structured training', 'me', [['#FF8A6B', 'me', 'A Second Private Session', 'Practice the fundamentals until they feel familiar.', BOOK2], LIFT('A short program of three foundational movements.')]],
    ['Strength progress has plateaued', 'lift', [LIFT('Progressive overload with planned increases.'), ['#FF8A6B', 'me', 'Heavy Strength Session', 'Supervised top sets with attention to execution.', BOOK2]]],
    ['Restricted hip and shoulder mobility', 'yoga', [YOGA, ['#D9B99B', 'club', 'Steel Club Training', 'Loaded rotation to build control in new range.', BOOK2]]],
    ['Core stability limits your performance', 'pilates', [PIL, CORE]],
    ['Endurance declines in later rounds', 'interval', [INT('Threshold work to raise your work capacity.'), ['#FF8A6B', 'strike', 'Group Conditioning Class', 'Timed rounds that I coach.', ['/fitness#train-h', 'Where I teach']]]],
    ['Footwork loses structure under fatigue', 'strike', [['#FF8A6B', 'strike', 'Group Striking Class', 'Additional rounds on the footwork we practice.', ['/fitness#train-h', 'Where I teach']], ['#FFC857', 'me', 'Private Padwork', 'Angles and exits at a controlled pace.', BOOK2]]],
  ];
  const DAYS = ['Thursday', 'Saturday'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-rx]').forEach((root) => {
    const pick = root.querySelector('[data-rx-pick]'), now = root.querySelector('[data-rx-now]'), menu = root.querySelector('[data-rx-menu]'), list = root.querySelector('[data-rx-list]'), timer = root.querySelector('[data-rx-timer]'), slots = [...root.querySelectorAll('[data-rx-d]')];
    // It opens on a different statement each visit, so no single one reads as the default.
    let cur = Math.floor(Math.random() * SEE.length), auto = !calm, seen = false, held = false, clock = 0;
    const ic = (k, c) => '<span class="rx-ic" style="--rx-c:' + c + '">' + IC[k] + '</span>';
    menu.innerHTML = SEE.map(([t, k, rows], i) => '<li role="presentation"><button type="button" role="option" data-rx-i="' + i + '" aria-selected="false">' + ic(k, rows[0][0]) + '<span>' + t + '</span></button></li>').join('');
    const draw = (roll) => {
      const [text, , rows] = SEE[cur];
      if (roll && !calm) { now.className = 'rx-out'; setTimeout(() => { now.textContent = text; now.className = 'rx-in'; }, 240); } else now.textContent = text;
      menu.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-selected', String(i === cur)));
      slots.forEach((el, i) => { el.removeAttribute('data-rx-on'); el.style.setProperty('--rx-c', rows[i][0]); void el.offsetWidth; el.setAttribute('data-rx-on', ''); });
      list.innerHTML = '<li style="--rx-c:#FF8A6B">' + ic('me', '#FF8A6B') + '<span><span class="rx-d">Tuesday · one on one</span><b>Private Coaching With Nathan</b><small>Movement assessment, individual instruction, and progressive training based on your priorities.</small></span></li>' +
        rows.map(([c, k, name, why, link], i) => '<li style="--rx-c:' + c + '">' + ic(k, c) + '<span><span class="rx-d">' + DAYS[i] + '</span><b>' + name + '</b><small>' + why + '</small></span>' + (link ? '<a href="' + link[0] + '">' + link[1] + '</a>' : '') + '</li>').join('');
    };
    const tick = () => { clearTimeout(clock); timer.classList.remove('rx-go'); if (!auto || !seen || held || !menu.hidden) return; void timer.offsetWidth; timer.classList.add('rx-go'); clock = setTimeout(() => { cur = (cur + 1) % SEE.length; draw(true); tick(); }, 5000); };
    const open = (on) => { menu.hidden = !on; pick.setAttribute('aria-expanded', String(on)); if (on) menu.querySelector('[aria-selected="true"]').focus({ preventScroll: true }); tick(); };
    pick.addEventListener('click', () => open(menu.hidden));
    menu.addEventListener('click', (e) => { const b = e.target.closest('[data-rx-i]'); if (!b) return; cur = +b.dataset.rxI; auto = false; try { haptic('tap'); } catch (err) {} draw(true); open(false); pick.focus({ preventScroll: true }); });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { open(false); pick.focus({ preventScroll: true }); } });
    addEventListener('pointerdown', (e) => { if (!menu.hidden && !root.querySelector('.rx-see').contains(e.target)) open(false); });
    root.addEventListener('pointerenter', () => { held = true; tick(); }); root.addEventListener('pointerleave', () => { held = false; tick(); });
    root.addEventListener('focusin', () => { held = true; tick(); }); root.addEventListener('focusout', () => { held = false; tick(); });
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { seen = en[0].isIntersecting; tick(); }, { threshold: 0.4 }).observe(root); else seen = true;
    draw(false); tick();
  });
})();

// The hero orbit of what a week adds.
(() => {
  const ho = document.querySelector('[data-ho]');
  if (ho) {
    const cap = ho.querySelector('[data-ho-cap]'), ts = [...ho.querySelectorAll('.ho-t')];
    const close = () => { cap.hidden = true; ts.forEach((t) => t.setAttribute('aria-pressed', 'false')); ho.classList.remove('ho-hold'); };
    ts.forEach((t) => {
      t.setAttribute('aria-pressed', 'false');
      t.addEventListener('click', () => { if (t.getAttribute('aria-pressed') === 'true') return close(); try { haptic('tap'); } catch (e) {} ts.forEach((x) => x.setAttribute('aria-pressed', String(x === t))); cap.innerHTML = '<b>' + t.dataset.hoName + '</b><span>' + t.dataset.hoAdd + ' to your week.</span><a href="' + t.dataset.hoHref + '">See how I train it</a>'; cap.hidden = false; ho.classList.add('ho-hold'); });
      t.addEventListener('pointerenter', () => ho.classList.add('ho-hold')); t.addEventListener('pointerleave', () => { if (cap.hidden) ho.classList.remove('ho-hold'); });
    });
    addEventListener('pointerdown', (e) => { if (!cap.hidden && !ho.contains(e.target)) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !cap.hidden) close(); });
  }
})();


// "Why it works": the if-then plan. Picking a day and a part of the day rewrites the sentence and the booking link.
// Nothing is stored or sent; the link carries only the weekday.
(() => {
  const box = document.querySelector('[data-wy]'); if (!box) return;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const d = box.querySelector('[data-wy-d]'), p = box.querySelector('[data-wy-p]'), go = box.querySelector('[data-wy-go]');
  const press = (grp, btn) => grp.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.d !== undefined) { press(b.parentElement, b); d.textContent = DAYS[+b.dataset.d]; go.href = '/fitness/book?pack=12&dow=' + b.dataset.d; }
    else if (b.dataset.p) { press(b.parentElement, b); p.textContent = b.dataset.p; }
    try { haptic('tick'); } catch (x) {} });
})();

// The sub-menu's end cap on the fitness home: it names the next section and takes you there, and only after the
// last section does it become the booking button. Without script it stays a plain booking link.
(() => {
  const nav = document.querySelector('.sn-dock'); if (!nav) return;
  const next = nav.querySelector('[data-sn-next]'); if (!next) return;
  const k = next.querySelector('[data-sn-k]'), t = next.querySelector('[data-sn-t]');
  const links = [...nav.querySelectorAll('a')].filter((a) => a !== next && (a.getAttribute('href') || '')[0] === '#');
  const set = () => {
    const i = links.findIndex((a) => a.hasAttribute('aria-current'));
    const n = links[i + 1];
    const book = !n;
    const label = book ? 'Book a Session' : n.textContent.trim();
    if (t.textContent !== label) t.textContent = label;
    k.textContent = book ? 'Ready?' : (i < 0 ? 'Start' : 'Next');
    next.setAttribute('href', book ? '/fitness/book?pack=12' : n.getAttribute('href'));
    next.classList.toggle('is-book', book);
  };
  new MutationObserver(set).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
  set();
})();

// The 12-pack header: three steps (assess, coach, program) as tabs over one pane. When it scrolls into view it walks
// through them once; any click, key or hover on it hands control to the visitor. Without script all three panes show.
(() => {
  const root = document.querySelector('[data-pk3]'); if (!root) return;
  const tabs = [...root.querySelectorAll('[data-pk3-t]')], panes = [...root.querySelectorAll('[data-pk3-p]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = 0, mine = false;
  const show = (i, focus) => { tabs.forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; }); panes.forEach((p, n) => { if (n === i) p.removeAttribute('data-off'); else p.setAttribute('data-off', ''); }); root.style.setProperty('--pk3', String(i)); if (focus) tabs[i].focus(); };
  const stop = () => { mine = true; clearTimeout(timer); root.classList.remove('is-auto'); };
  root.classList.add('is-live'); show(0);
  tabs.forEach((t, i) => { t.addEventListener('click', () => { stop(); show(i); window.njsHaptic && window.njsHaptic('select'); });
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); stop(); show((i + d + tabs.length) % tabs.length, true); }); });
  root.addEventListener('pointerenter', () => { if (matchMedia('(hover: hover)').matches) stop(); });
  if (!('IntersectionObserver' in window)) { root.classList.add('is-in'); return; }
  new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); root.classList.add('is-in'); if (calm) return;
    root.classList.add('is-auto'); let i = 0; const step = () => { if (mine) return; i++; if (i > 2) { timer = setTimeout(() => { if (!mine) { show(0); root.classList.remove('is-auto'); } }, 3200); return; } show(i); timer = setTimeout(step, 3200); }; timer = setTimeout(step, 3400);
  }, { threshold: .6 }).observe(root);
})();

// Your coach: the frame opens up when a quarter of it has scrolled into view (once). Without IntersectionObserver, or with reduced
// motion, it is left open.
(() => {
  const cx = document.querySelector('[data-cx]');
  if (!cx || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // It closes again when it leaves the screen and opens every time it comes back (Jay, 2026-12-26). Two thresholds, so it cannot flicker
  // at the edge: open past 30% in view, closed under 8%. The bag loop restarts from its first combination with each opening.
  const art = cx.querySelector('.nf-art-coach');
  const set = (open) => { if (open === !cx.classList.contains('cx-wait')) return; cx.classList.toggle('cx-wait', !open); if (art) art.classList.toggle('live', open); };
  if (cx.getBoundingClientRect().top >= innerHeight * .75) cx.classList.add('cx-wait');
  const io = new IntersectionObserver((es) => { const r = es[es.length - 1].intersectionRatio; if (r >= .3) set(true); else if (r < .08) set(false); }, { threshold: [0, .08, .3, .6] });
  io.observe(cx);
})();

// The coach page (2026-12-27). My story: seven chapters on one stage; the rail, the arrows and the arrow keys all set the same index.
(() => {
  const st = document.querySelector('.st[data-st]'); if (!st) return;
  const panes = [...st.querySelectorAll('[data-st-pane]')], gos = [...st.querySelectorAll('[data-st-go]')];
  const prev = st.querySelector('[data-st-prev]'), next = st.querySelector('[data-st-next]'), nx = st.querySelector('[data-st-nx]');
  let at = 0; st.classList.add('st-js');
  const show = (i, focus) => { at = Math.max(0, Math.min(panes.length - 1, i));
    panes.forEach((p, k) => { p.classList.toggle('st-on', k === at); p.toggleAttribute('inert', k !== at); });
    gos.forEach((b, k) => { if (k === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.parentElement.classList.toggle('st-done', k < at); });
    prev.disabled = at === 0; const last = at === panes.length - 1; nx.textContent = last ? 'Back to the start' : 'Next: ' + gos[at + 1].querySelector('span').textContent;
    if (focus) gos[at].focus(); };
  gos.forEach((b, k) => b.addEventListener('click', () => show(k)));
  prev.addEventListener('click', () => show(at - 1)); next.addEventListener('click', () => show(at === panes.length - 1 ? 0 : at + 1));
  st.querySelector('.st-rail').addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1, true); } });
  document.querySelectorAll('[data-st-jump]').forEach((l) => l.addEventListener('click', () => show(+l.dataset.stJump)));
  show(0);
})();
// My week: mark today's column.
(() => { const cw = document.querySelector('[data-cw]'); if (!cw) return; const d = cw.querySelector('[data-cw-d="' + new Date().getDay() + '"]'); if (!d) return; d.classList.add('cw-today'); const n = d.querySelector('.cw-now'); if (n) n.hidden = false; })();
// The member question above the 12-pack: two panes in one grid cell, so the answer never moves the page.
(() => { const box = document.querySelector('[data-pkm]'); if (!box) return; box.classList.add('pkm-js'); const set = (v) => { box.dataset.pkmOn = v; box.querySelectorAll('[data-pkm-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pkmSet === v))); box.querySelectorAll('[data-pkm-pane]').forEach((p) => { const on = p.dataset.pkmPane === v; p.classList.toggle('pkm-off', !on); p.inert = !on; }); };
  // "Explore Member Pricing" in the hero opens the member side, then the link's own jump goes there.
  document.querySelectorAll('[data-pkm-open]').forEach((a) => a.addEventListener('click', () => set('yes')));
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-pkm-set]'); if (b) set(b.dataset.pkmSet); }); set('no');
  // Friend and returning client ticks travel as flags on the link (never a name), and booker.js writes them into the request.
  const m = box.querySelector('[data-pkm-m]'); if (!m) return; const stage = m.querySelector('.pk-stage'), btn = m.querySelector('[data-pkm-btn]'), flags = () => [...m.querySelectorAll('[data-pkm-flag]:checked')].map((i) => '&' + i.dataset.pkmFlag + '=1').join('');
  const href = (q) => '/fitness/book?pack=12&' + q + '&member=1' + flags();
  const paint = () => { const on = m.querySelector('[data-pkm-card].pk-on'); btn.setAttribute('href', href(on.dataset.q)); m.querySelectorAll('[data-pkm-card]').forEach((c) => c.querySelector('.pkm-go').setAttribute('href', href(c.dataset.q))); };
  // Picking a gym card works the way the 12-pack's place cards do: the panel takes that gym's colour, name and emblem.
  m.addEventListener('click', (e) => { const c = e.target.closest('[data-pkm-card]'); if (!c || e.target.closest('a')) return; m.querySelectorAll('[data-pkm-card]').forEach((x) => { const on = x === c; x.classList.toggle('pk-on', on); x.querySelector('.pk-pick').setAttribute('aria-pressed', String(on)); });
    stage.style.setProperty('--pk-c', c.dataset.hg); stage.querySelector('.pk-pane').style.setProperty('--hg', c.dataset.hg); m.querySelector('[data-pkm-k]').textContent = c.dataset.k;
    const gx = m.querySelector('[data-pkm-gx]'), src = c.querySelector('.pk-pick svg'); if (gx && src) gx.innerHTML = src.outerHTML; m.querySelector('[data-pkm-perk]').hidden = c.dataset.pkmCard !== 'brea'; paint(); });
  m.addEventListener('change', (e) => { if (e.target.matches('[data-pkm-flag]')) paint(); }); })();
// Watch: platform and topic filters. A section or video carries data-plat and data-topic; the chips only hide and show.
(() => { const bar = document.querySelector('[data-wt]'); if (!bar) return; const st = { plat: 'all', topic: '' }; const items = [...document.querySelectorAll('[data-wt-item]')], none = document.querySelector('[data-wt-none]');
  const paint = () => { let shown = 0; items.forEach((el) => { const ok = (st.plat === 'all' || el.dataset.plat === st.plat) && (!st.topic || !('topic' in el.dataset) || el.dataset.topic === st.topic); el.hidden = !ok; if (ok && el.tagName === 'FIGURE') shown++; }); if (none) none.hidden = shown > 0;
    bar.querySelectorAll('[data-wt-plat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wtPlat === st.plat))); bar.querySelectorAll('[data-wt-topic]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wtTopic === st.topic))); };
  bar.addEventListener('click', (e) => { const p = e.target.closest('[data-wt-plat]'), t = e.target.closest('[data-wt-topic]'); if (p && !p.disabled) st.plat = p.dataset.wtPlat; else if (t) st.topic = t.dataset.wtTopic; else return; paint(); }); })();

// The film strip on the fitness home: the poster opens a dialog and only then loads the video, so nothing comes from
// Instagram or YouTube until it is asked for. Closing empties the frame, which stops the sound.
(() => { const open = document.querySelector('[data-hw-open]'), dlg = document.querySelector('[data-hw-dlg]'); if (!open || !dlg || !dlg.showModal) return; const box = dlg.querySelector('[data-hw-frame]');
  open.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const f = document.createElement('iframe'); f.src = open.dataset.hwSrc; f.title = open.dataset.hwTitle; f.allowFullscreen = true; f.setAttribute('scrolling', 'no'); f.referrerPolicy = 'strict-origin-when-cross-origin'; box.replaceChildren(f); dlg.showModal(); });
  dlg.addEventListener('close', () => box.replaceChildren());
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-hw-x]')) dlg.close(); }); })();
