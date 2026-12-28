// NJS Fitness booking: pick a day, the day opens the places, pick a time, then the 12-pack focus and
// details. One pack only. Sends a request to lead-intake; Jay or the gym's team confirms and takes payment. Place prices
// live on the place buttons in nf-booker.html (data-price, data-total), never in this script.
// Day rules (places.js): Brea and Club Studio Corona take bookings every day, with set hours on Thursday
// (Brea) and Tuesday and Saturday (Corona) and a part of the day by request otherwise. 9Round is Mon, Tue,
// Wed and Fri only. Private in person is every day but Thursday; online is every day (Jay, 2026-12-26: it is live video, so any day works). Markup: partials/fitness/nf-booker.html. Styles: booker.css (scoped to .bk).
import { track } from './track.js';
import { haptic } from './haptics.js';
import { GYMS, PARTS, gymMode } from './places.js';

const ENDPOINT = 'https://cedunmyttprzgslthuyk.supabase.co/functions/v1/lead-intake';
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function mountBooker() {
  const root = document.querySelector('[data-booker]');
  if (!root) return;
  // Gym schedules live in places.js: set hours on some days, a part of the day by request on the others.
  const PLACES = { rsm: GYMS.rsm, brea: GYMS.brea, corona: GYMS.corona };
  // A place's schedule for one weekday: its byDay entry, when it has one, over its usual hours.
  const place = (loc, dow) => Object.assign({}, PLACES[loc], (PLACES[loc].byDay || {})[dow]);
  PLACES.home = { name: 'Private, in person', days: [0, 1, 2, 3, 5, 6], parts: true, note: 'Your home, your garage gym or a park near you. Pick a day and a part of the day, and I promptly reach out with my availability. A travel fee may apply.' };
  PLACES.online = { name: 'Online', days: [0, 1, 2, 3, 4, 5, 6], parts: true, note: 'Pick a day and a part of the day. I promptly reach out with my availability and a video link.' };
  const FOCUS = ['Muscle Building', 'Body Composition', 'Yoga', 'Boxing', 'Kickboxing', 'Conditioning', 'Mobility', 'Steel Clubs & Maces', 'Core Strength', 'Other'];
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const fmt = (h) => (Math.floor(h) % 12 || 12) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
  const st = { pace: '1', city: null, loc: 'brea', date: 0, hour: null, at: null, pack: '12', one: false, focus: [], step: 0 };
  const DAYS_PL = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  const SOON = { 4: 'Not on Thursdays', 0: 'Weekdays only', 6: 'Weekdays only' };
  const avail = (loc, dow) => (GYMS[loc] ? gymMode(loc, dow) : PLACES[loc].days.includes(dow) ? 'parts' : null);
  // 9Round runs in 30-minute chunks: every 9Round slot is a half hour. Other places book by the hour.
  const slotLen = (p) => (p.gym ? 0.5 : 1);
  const isParts = () => avail(st.loc, dates[st.date].getDay()) === 'parts';
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  let dates = [], span = 56;   // eight weeks, so the month calendar has somewhere to go
  function buildDates() {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1); dates = [];
    while (dates.length < span) { dates.push(new Date(d)); d.setDate(d.getDate() + 1); }
    const tag = (w) => { const n = Object.keys(PLACES).filter((k) => avail(k, w)).length; return n === Object.keys(PLACES).length ? 'All places' : n + ' places'; };
    $('#dates').innerHTML = dates.map((x, i) => '<button type="button" class="date' + (x.getDay() === 4 ? ' thu' : '') + '" data-i="' + i + '" aria-pressed="' + (i === st.date) + '"><b><span>' + DOW[x.getDay()] + '</span> ' + MON[x.getMonth()] + ' ' + x.getDate() + '</b><small>' + tag(x.getDay()) + '</small></button>').join('');
  }
  function setLocs() {
    const w = dates[st.date].getDay();
    $$('.locs button.loc').forEach((b) => {
      const ok = !!avail(b.dataset.loc, w);
      b.disabled = !ok; b.classList.toggle('na', !ok);
      const small = b.querySelector('[data-s]');
      small.textContent = !ok ? (SOON[w] || 'Not this day') : b.dataset.loc === 'corona' ? (avail('corona', w) === 'sched' ? 'Set hours' : 'Request a time') : b.dataset.loc === 'brea' ? (w === 4 ? 'Thursday schedule' : 'Request a time') : b.dataset.loc === 'rsm' ? 'Half-hour sessions' : b.dataset.loc === 'home' ? 'In-home training' : 'Live video';
    });
    if (!avail(st.loc, w)) { const first = $$('.locs button.loc').find((b) => !b.disabled); st.loc = first.dataset.loc; }
    $$('.locs button.loc').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.loc === st.loc)));
    const NICK = { brea: 'Brea', rsm: '9Round', corona: 'Corona', online: 'online', home: 'your residence' };
    const on = ['brea', 'rsm', 'corona', 'online', 'home'].filter((k) => avail(k, w)).map((k) => NICK[k]);
    $('#day-avail').textContent = on.length === 5 ? 'Every place is open' : DAYS_PL[w] + ': ' + on.slice(0, -1).join(', ') + ' or ' + on[on.length - 1];
  }
  const PART_H = { Morning: [5, 11], Midday: [11, 15], Evening: [15, 21] };
  const fmt15 = (h) => (Math.floor(h) % 12 || 12) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
  const atNow = () => (typeof st.hour === 'string' && st.at && st.at.part === st.hour ? st.at.t : null);
  function buildDay() {
    const x = dates[st.date], p = place(st.loc, x.getDay());
    $('#dayname').innerHTML = '<span class="nw">' + DOW[x.getDay()] + ', ' + MON[x.getMonth()] + ' ' + x.getDate() + ' ·</span> <span class="nw">' + p.name + '</span>';
    $('#daynote').textContent = isParts() ? (GYMS[st.loc] ? 'I\'m at ' + p.name + ' by request on ' + DAYS_PL[x.getDay()] + '. Pick a part of the day and I promptly reach out with my availability.' : p.note) : p.note;
    if (isParts()) {
      // By request (2026-12-26): one short row. Pick the part of the day, then, if they want, a start time in 15 minute steps.
      const on = typeof st.hour === 'string' ? st.hour : null, at = atNow(), R = on && PART_H[on];
      const pick = '<label class="pp-at' + (on ? '' : ' is-off') + '"><span>' + (on ? 'Preferred start' : 'Then pick a start time') + '</span><select data-at aria-label="Preferred start time"' + (on ? '' : ' disabled') + '><option value="">' + (on ? 'Any time in the ' + on.toLowerCase() : 'Pick a part of the day first') + '</option>' + (R ? Array.from({ length: (R[1] - R[0]) * 4 }, (_, i) => fmt15(R[0] + i / 4)).map((v) => '<option' + (v === at ? ' selected' : '') + '>' + v + '</option>').join('') : '') + '</select><small>Every 15 minutes. I promptly reach out with my availability.</small></label>';
      $('#rows').innerHTML = '<li class="pp"><div class="pp-seg">' + PARTS.map(([k, t]) => '<button type="button" class="pp-b bk-open" data-part="' + k + '" aria-pressed="' + (st.hour === k) + '"><b>' + k + '</b><small>' + t + '</small></button>').join('') + '</div>' + pick + '</li>';
      $('#tiles').innerHTML = PARTS.map(([k, t]) => '<button type="button" class="tile bk-open" data-part="' + k + '" aria-pressed="' + (st.hour === k) + '"><b>' + k + '</b><small>' + t + '</small></button>').join('') + '<div class="pp-m">' + pick + '</div>';
      return;
    }
    $('#tiles').innerHTML = p.hours.filter((h) => !Object.values(p.blocks).some((b, i) => { const s0 = +Object.keys(p.blocks)[i]; return h > s0 && h < s0 + b[2]; })).map((h) => {
      const b = p.blocks[h];
      if (b) return '<div class="tile class' + (b[2] > 1 ? ' bk-wide' : '') + '"><b>' + (b[2] > 1 ? fmt(h).replace(':00', '') + ' to ' + fmt(h + b[2]).replace(':00', '') : fmt(h)) + '</b><small>' + (b[3] || 'My class') + '</small></div>';
      if (p.booked.has(h)) return '<div class="tile booked"><b>' + fmt(h) + '</b><small>Booked</small></div>';
      if (p.open.has(h)) return '<button type="button" class="tile bk-open' + (p.gym ? ' gym' : '') + '" data-h="' + h + '" aria-pressed="' + (h === st.hour) + '"' + (p.gym ? ' aria-haspopup="dialog"' : '') + '><b>' + fmt(h) + '</b><small>' + (p.gym ? '9Round · ' + (slotLen(p) < 1 ? '30' : '60') + ' min' : 'Open') + '</small></button>';
      return '<div class="tile bk-off"><b>' + fmt(h) + '</b><small>Not available</small></div>';
    }).join('');
    let skip = 0; const out = [];
    p.hours.forEach((h) => {
      if (skip) { skip--; return; }
      const b = p.blocks[h];
      let cell;
      if (b) { cell = '<div class="blk class" style="min-height:' + (b[2] * 44 - 8) + 'px">' + b[1] + '<em>Class</em></div>'; skip = b[2] - 1; }
      else if (p.booked.has(h)) cell = '<div class="blk booked">' + fmt(h) + '<em>Booked</em></div>';
      else if (p.open.has(h)) cell = '<button type="button" class="blk bk-open' + (p.gym ? ' gym' : '') + '" data-h="' + h + '" aria-pressed="' + (h === st.hour) + '"' + (p.gym ? ' aria-haspopup="dialog"' : '') + '>' + fmt(h) + ' to ' + fmt(h + slotLen(p)) + '<em>' + (p.gym ? '9Round · ' + (slotLen(p) < 1 ? '30' : '60') + ' min' : 'Open') + '</em></button>';
      else cell = '<div class="blk bk-off">Not available</div>';
      out.push('<li class="row"' + (b ? ' style="min-height:' + b[2] * 44 + 'px"' : '') + '><time>' + fmt(h) + '</time><div class="cell">' + cell + '</div></li>');
    });
    $('#rows').innerHTML = out.join('');
  }
  function summary() {
    wheelSync();
    const p = PLACES[st.loc], x = dates[st.date];
    const set = (id, v, empty) => { const e = $(id); e.textContent = v || empty; e.classList.toggle('bk-empty', !v); };
    set('#s-where', st.loc === 'home' && st.city ? 'Private · ' + st.city : p.name, 'Choose a gym');
    set('#s-when', st.hour !== null ? DOW[x.getDay()] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ', ' + (typeof st.hour === 'string' ? st.hour.toLowerCase() : fmt(st.hour)) : '', 'Choose a time');
    const placeBtn = $('.locs button[data-loc="' + st.loc + '"]');
    // One in-home session (?pack=1) is its own offer; picking a gym turns the request back into the 12-pack.
    const one = st.one && st.loc === 'home';
    st.pack = one ? '1' : '12';
    const once = st.pace === '1';
    const packName = one ? 'One in-home session' : 'The 12-pack · ' + (once ? 'once a week' : 'twice a week');
    root.dataset.one = one ? '1' : '';
    $('#bk-pace').hidden = one;
    $('#bk-pace').dataset.pace = st.pace;
    $('#bk-pace-p').textContent = once ? 'One session a week for twelve weeks. A steady pace that fits a full schedule.' : 'Two sessions a week for six weeks. Two set days a week, and going stops being a decision.';
    set('#s-pack', packName, '');
    set('#s-focus', st.focus.join(' + '), 'Optional');
    { const tt = (placeBtn && (one ? placeBtn.dataset.oneTotal : placeBtn.dataset.total)) || 'By email'; const est = !!GYMS[st.loc] && !one && /^\$/.test(tt), was = $('#s-total').textContent, now = (est ? 'about ' : '') + tt; if (was !== now) { $('#s-total').textContent = ''; if (est) { const sm = document.createElement('small'); sm.textContent = 'about '; $('#s-total').append(sm); } $('#s-total').append(tt); } }
    $('#bk-price').textContent = (placeBtn && (one ? placeBtn.dataset.onePrice : placeBtn.dataset.price)) || '';
    // Who closes (Jay, 2026-12-26): a 12-pack at a gym is set up by the gym's own team; one session, in-home and online are paid to Jay.
    const gymClose = !!GYMS[st.loc] && !one; root.dataset.pay = gymClose ? 'gym' : 'me';
    $('#s-title').textContent = one ? 'One in-home session' : 'The 12-pack';
    $$('[data-bk-offer]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.bkOffer === '1') === one)));
    $('#held').textContent = st.hour === null ? '' : typeof st.hour === 'string' ? 'Requested: ' + DOW[x.getDay()] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ', ' + st.hour.toLowerCase() + ', ' + p.name + '. I reply with an exact time.' : 'Requested: ' + DOW[x.getDay()] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ' at ' + fmt(st.hour) + ' in ' + p.name + '. I promptly reach out to confirm.';
    $('#bk-where').hidden = st.loc !== 'home';
    const need = st.step !== 0 ? '' : st.loc === 'home' && !st.city && st.pack === '1' ? 'zip' : st.hour === null ? 'time' : ''; root.dataset.need = need;
    $('#next').disabled = st.step === 2 && root.dataset.sent === '1'; $('#next').classList.toggle('is-wait', !!need);
    const phone = matchMedia('(max-width:760px)').matches;
    $('#next').textContent = st.step === 2 ? (root.dataset.sent === '1' ? 'Sent' : root.dataset.pxMember === '1' ? 'Ask for member pricing' : phone ? 'Send request' : 'Send my request') : st.step === 0 ? (need === 'zip' ? 'Add your ZIP or city' : need === 'time' ? 'Pick a time' : phone ? 'Next: your focus' : 'Continue to your focus') : (phone ? 'Next: your details' : 'Continue to your details');
    $('#back').textContent = phone ? '‹' : 'Back';
    $('#next').className = 'bk-btn ' + (st.step === 2 ? 'coral' : 'ink') + (need ? ' is-wait' : '');
    $('#back').hidden = st.step === 0;
    // The booking panel carries the same button, so the next step is always in reach while it follows the page.
    const sn = $('#sum-next');
    if (sn) { sn.disabled = $('#next').disabled; sn.textContent = need || st.step === 2 ? $('#next').textContent : 'Continue'; sn.classList.toggle('is-wait', !!need); }
    $('#navnote').textContent = st.step === 0 ? (need === 'zip' ? 'I need your ZIP or city to come to you.' : need === 'time' ? 'Pick a day, a place and a time.' : 'Next: your focus.') : st.step === 1 ? 'Next: your details.' : root.dataset.pay === 'gym' ? 'The gym\'s team contacts you.' : 'I reach out promptly.';
    if ($('#sum-note')) $('#sum-note').textContent = $('#navnote').textContent;
    $$('.bk-steps button').forEach((b, i) => { b.toggleAttribute('aria-current', false); if (i === st.step) b.setAttribute('aria-current', 'step'); b.classList.toggle('bk-done', i < st.step); b.disabled = i > 0 && st.hour === null; });
    $$('.pane').forEach((p, i) => p.classList.toggle('bk-on', i === st.step));
    const when = st.hour === null ? '' : DOW[x.getDay()] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ' · ' + (typeof st.hour === 'string' ? st.hour : fmt(st.hour));
    $('#barline').innerHTML = st.hour === null ? (st.loc === 'home' && !st.city ? '<b>Add your ZIP</b> or city' : '<b>Pick a time</b> to start') : '<b>' + DOW[x.getDay()] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + '</b><span>' + (typeof st.hour === 'string' ? st.hour : fmt(st.hour)) + ' · ' + (st.loc === 'home' ? (st.city || 'Add your ZIP') : { brea: 'Brea', rsm: '9Round RSM', corona: 'Corona', online: 'Online' }[st.loc] || p.name) + ' · ' + '12-pack' + (st.step && st.focus.length ? ' · ' + st.focus.join(' + ') : '') + '</span>';
    $('#review').innerHTML = st.hour === null ? '' : '<dl><div><dt>When</dt><dd>' + when + '</dd></div><div><dt>Where</dt><dd>' + (st.loc === 'home' ? 'Private, in person · ' + (st.city || '') : p.name) + '</dd></div><div><dt>Session</dt><dd>' + (one ? 'One in-home session' : 'The 12-pack') + '</dd></div><div><dt>Focus</dt><dd>' + (st.focus.join(' + ') || 'We pick together') + '</dd></div></dl><button type="button" class="linkish" data-edit>Change</button>';
    root.dataset.step = st.step;
    $$('[data-pin]').forEach((a) => a.classList.toggle('bk-on', a.dataset.pin === st.loc));
    sideSync(); progSync(); heroSync();
  }
  // One way to change step: move, scroll the panel top into view if it is above the screen, and put focus
  // on the new step's heading so a screen reader and the keyboard start there (no scroll from the focus).
  const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function goStep(n) {
    if (n === st.step) return;
    st.step = n; summary();
    const panel = $('.bk-panel');
    if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start', behavior: calmNow() ? 'auto' : 'smooth' });
    const pane = $$('.pane')[n], h = pane && pane.querySelector('h2, .sub-h');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-edit]')) { haptic('tap'); goStep(0); } });
  $('.area svg').addEventListener('click', (e) => { const a = e.target.closest('[data-pin]'); if (!a) return; e.preventDefault(); haptic('tap'); { let i = st.date; while (!avail(a.dataset.pin, dates[i].getDay())) i = (i + 1) % dates.length; if (i !== st.date) { st.date = i; buildDates(); setLocs(); } } st.loc = a.dataset.pin; st.hour = null; setLocs(); $$('.locs button.loc').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.loc === st.loc))); buildDay(); summary(); if (a.dataset.city) setCity(a.dataset.city, a.dataset.city); const land = a.dataset.pin === 'home' ? $('#bk-where') : $('.cal'); land.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  $('.locs').addEventListener('click', (e) => { const b = e.target.closest('button.loc'); if (!b) return; haptic('tap'); st.loc = b.dataset.loc; st.hour = null; $$('.locs button.loc').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); buildDay(); summary(); lead('time'); });
  // Leading the visitor on (2026-12-26): picking a place brings the times into view and pulses them; the progress rail under the
  // step tabs says how much is done and what is next, and each part of it jumps there. Nothing here changes what is booked.
  function lead(name) {
    if (sideQuiet) return;
    const room = $('[data-bx="' + name + '"]'); if (!room) return;
    const r = room.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight) room.scrollIntoView({ block: r.height > innerHeight - 120 ? 'start' : 'center', behavior: calmNow() ? 'auto' : 'smooth' });
    room.classList.remove('bx-nudge'); void room.offsetWidth; room.classList.add('bx-nudge'); setTimeout(() => room.classList.remove('bx-nudge'), 1600);
  }
  // Quick picks in the booking panel (2026-12-26): the Where, Day and First session rows are also native menus, so a visitor can
  // finish step 1 without scrolling. Each menu presses the same button the page has; it holds no state of its own.
  const SQN = { brea: 'UFC Gym Brea', rsm: '9Round RSM', corona: 'Club Studio Corona', online: 'Online, live video', home: 'In-home, your residence' };
  function sideSync() {
    const w = $('[data-sq="where"]'), d = $('[data-sq="day"]'), t = $('[data-sq="time"]'); if (!w || !d || !t || !dates.length) return;
    const x = dates[st.date], dow = x.getDay(), opt = (v, label, o) => '<option value="' + v + '"' + (o && o.sel ? ' selected' : '') + (o && o.off ? ' disabled' : '') + '>' + label + '</option>';
    w.innerHTML = Object.keys(SQN).filter((k) => PLACES[k]).map((k) => opt(k, SQN[k] + (avail(k, dow) ? '' : ' (not on ' + DOW[dow] + ')'), { sel: k === st.loc, off: !avail(k, dow) })).join('');
    d.innerHTML = dates.map((y, i) => opt(i, DOW[y.getDay()] + ', ' + MON[y.getMonth()] + ' ' + y.getDate() + (avail(st.loc, y.getDay()) ? '' : ' (other places)'), { sel: i === st.date })).join('');
    $('#s-day').textContent = DOW[dow] + ' ' + MON[x.getMonth()] + ' ' + x.getDate();
    // Focus is a menu too: picking a goal ticks the same box step 2 has (two at most; a third replaces the oldest), picking it again unticks it.
    const fq = $('[data-sq="focus"]'); if (fq) fq.innerHTML = opt('', st.focus.length === 2 ? 'Change your two goals' : st.focus.length ? 'Add a second goal' : 'Optional: pick up to two', { sel: true, off: true }) + FOCUS.map((f) => opt(f, (st.focus.includes(f) ? '\u2713 ' : '') + f + (st.focus.includes(f) ? ' (tap to remove)' : ''))).join('');
    const at = atNow(); if (at) { $('#s-when').textContent = DOW[dow] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ', about ' + at; $('#held').textContent = 'Requested: ' + DOW[dow] + ' ' + MON[x.getMonth()] + ' ' + x.getDate() + ', about ' + at + ', ' + PLACES[st.loc].name + '. I promptly reach out with my availability.'; }
    const src = $$('#rows button[data-h], #rows button[data-part]'), list = src.length ? src : $$('#tiles button[data-h], #tiles button[data-part]');
    t.innerHTML = opt('', list.length ? 'Choose a time' : 'No set times this day', { sel: st.hour === null, off: true }) + list.map((b) => { const v = b.dataset.part ? 'p:' + b.dataset.part : 'h:' + b.dataset.h; return opt(v, b.dataset.part ? b.dataset.part + ' (by request)' : fmt(+b.dataset.h), { sel: st.hour !== null && (b.dataset.part ? st.hour === b.dataset.part : +b.dataset.h === st.hour) }); }).join('');
  }
  root.addEventListener('change', (e) => { const q = e.target.closest('[data-at]'); if (!q || typeof st.hour !== 'string') return; haptic('select'); st.at = q.value ? { part: st.hour, t: q.value } : null; buildDay(); summary(); });
  root.addEventListener('change', (e) => { const q = e.target.closest('[data-sq]'); if (!q) return; const v = q.value, k = q.dataset.sq;
    if (k === 'focus') { const box = $$('#chips input').find((i) => i.value === v); if (box) box.click(); else sideSync(); return; }
    const b = k === 'where' ? $('.locs button[data-loc="' + v + '"]') : k === 'day' ? $('#dates .date[data-i="' + v + '"]') : (v.startsWith('p:') ? ($('#rows button[data-part="' + v.slice(2) + '"]') || $('#tiles button[data-part="' + v.slice(2) + '"]')) : ($('#rows button[data-h="' + v.slice(2) + '"]') || $('#tiles button[data-h="' + v.slice(2) + '"]')));
    if (b && !b.disabled) { sideQuiet = true; b.click(); sideQuiet = false; } else sideSync(); });
  let sideQuiet = false;
  const PROG = [['day', 'Day', 0, 'Pick a day'], ['place', 'Place', 0, 'Pick a place'], ['time', 'Time', 0, 'Pick a time'], ['focus', 'Focus', 1, 'Pick your focus'], ['you', 'Details', 2, 'Add your name and email']];
  let progWas = -1;
  function progSync() {
    const bar = $('[data-bkp]'); if (!bar || !dates.length) return;
    const sent = root.dataset.sent === '1', nm = $('#bk-name'), em = $('#bk-email');
    const done = { day: true, place: !!st.loc && !(st.loc === 'home' && !st.city && st.pack === '1'), time: st.hour !== null, focus: st.focus.length > 0 || (st.hour !== null && st.step > 1), you: sent || (st.hour !== null && !!(nm && nm.value.trim()) && !!(em && EMAIL.test(em.value.trim()))) };
    const n = PROG.filter((x) => done[x[0]]).length, next = PROG.find((x) => !done[x[0]]);
    if (!bar.firstChild) bar.innerHTML = '<div class="bkp-top"><b data-bkp-n></b><span data-bkp-next></span></div><div class="bkp-rail" role="group" aria-label="Your progress">' + PROG.map((x, i) => '<button type="button" data-bkp-go="' + i + '"><i></i><span>' + x[1] + '</span></button>').join('') + '</div>';
    $('[data-bkp-n]').textContent = sent ? 'Request sent' : n + ' of 5 done';
    $('[data-bkp-next]').textContent = sent ? 'I reach out promptly.' : next ? 'Next: ' + (next[0] === 'place' && st.loc === 'home' ? 'Add your ZIP or city' : next[3]).toLowerCase() : 'Ready: send your request';
    $$('[data-bkp-go]').forEach((b, i) => { const k = PROG[i][0]; b.classList.toggle('is-done', !!done[k]); b.classList.toggle('is-next', !sent && !!next && next[0] === k); b.disabled = PROG[i][2] > 0 && st.hour === null; });
    if (progWas > -1 && n > progWas) { bar.classList.remove('bkp-tick'); void bar.offsetWidth; bar.classList.add('bkp-tick'); }
    if (progWas > -1 && done.time && !bar.dataset.t) { ['#next', '#sum-next'].forEach((q) => { const b = $(q); if (b) { b.classList.remove('bk-ready'); void b.offsetWidth; b.classList.add('bk-ready'); } }); }
    bar.dataset.t = done.time ? '1' : ''; progWas = n; const sm = $('[data-bkp-mini]'); if (sm) sm.style.setProperty('--p', n / 5);
  }
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-bkp-go]'); if (!b) return; const x = PROG[+b.dataset.bkpGo]; haptic('tap'); goStep(x[2]); if (x[2] === 0) lead(x[0]); });
  root.addEventListener('input', (e) => { if (e.target.id === 'bk-name' || e.target.id === 'bk-email') progSync(); });
  // The place buttons in the page header (2026-12-26): a tap picks that place, moves to its next open day if today's day is not
  // one, and brings the times into view. They mirror st.loc; they hold no state of their own.
  const bh = document.querySelector('[data-bh]');
  function heroSync() { if (bh) [...bh.querySelectorAll('[data-bh-loc]')].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bhLoc === st.loc))); }
  if (bh) bh.addEventListener('click', (e) => { const b = e.target.closest('[data-bh-loc]'); if (!b || !PLACES[b.dataset.bhLoc]) return; haptic('select');
    const loc = b.dataset.bhLoc; let i = st.date, n = 0; while (!avail(loc, dates[i].getDay()) && n++ < dates.length) i = (i + 1) % dates.length;
    st.date = i; st.loc = loc; st.hour = null; goStep(0); buildDates(); setLocs(); $$('.locs button.loc').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.loc === loc))); buildDay(); summary();
    lead(loc === 'home' && !st.city && st.pack === '1' ? 'place' : 'time'); });
  // The week plate in the page header (2026-12-26): seven segments, one per weekday. A tap picks the next such day; hover or focus
  // previews it in the hub. The dots and the lit place names come from the same avail() the strip uses.
  const bkw = document.querySelector('[data-bkw]'), WK = ['brea', 'rsm', 'corona', 'home', 'online'], LONGD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let bkwTurn = null, bkwTour = 0, bkwSug = [];
  function wheelShow(w, live, label) {
    if (!bkw) return; const i = dates.findIndex((x) => x.getDay() === w), x = dates[i], on = WK.filter((k) => avail(k, w));
    bkw.querySelector('[data-bkw-k]').textContent = label || (live ? 'First session' : 'Next ' + LONGD[w]);
    bkw.querySelector('[data-bkw-day]').textContent = DOW[w]; bkw.querySelector('[data-bkw-date]').textContent = x ? MON[x.getMonth()] + ' ' + x.getDate() : '';
    bkw.querySelector('[data-bkw-n]').textContent = on.length === WK.length ? 'Open at all ' + WK.length : 'Open at ' + on.length + ' of ' + WK.length;
    [...bkw.querySelectorAll('[data-bkw-key] li')].forEach((li) => li.classList.toggle('is-off', !on.includes(li.dataset.k)));
  }
  // Three suggestions, worked out from the schedule: the soonest day, the first day every place takes bookings, the first Saturday.
  function wheelSuggest() {
    const box = document.querySelector('[data-bkw-sug]'); if (!box) return;
    const all = dates.findIndex((x) => WK.every((k) => avail(k, x.getDay()))), sat = dates.findIndex((x) => x.getDay() === 6);
    bkwSug = [['Soonest', 0], all > 0 ? ['Every place open', all] : null, sat > 0 && sat !== all ? ['Weekend', sat] : null].filter(Boolean);
    box.innerHTML = bkwSug.map(([t, i], n) => '<button type="button" data-bkw-go="' + i + '" data-n="' + n + '" aria-pressed="' + (i === st.date) + '"><small>' + t + '</small><b>' + DOW[dates[i].getDay()] + ' ' + MON[dates[i].getMonth()] + ' ' + dates[i].getDate() + '</b></button>').join('');
  }
  function wheelSync() {
    if (!bkw || !dates.length) return; const w = dates[st.date].getDay();
    [...bkw.querySelectorAll('.bkw-seg')].forEach((g) => { const d = +g.dataset.bkwD, sel = d === w; g.setAttribute('aria-pressed', sel);
      [...g.querySelectorAll('.bkw-dot')].forEach((c) => c.classList.toggle('is-off', !avail(c.dataset.k, d)));
      // The plate turns the short way round, so the picked day comes to rest under the marker.
      if (sel) { const to = +g.dataset.mid; if (bkwTurn === null) bkwTurn = to; else bkwTurn += ((to - bkwTurn) % 360 + 540) % 360 - 180; bkw.style.setProperty('--turn', (-bkwTurn) + 'deg'); } });
    if (!bkwSug.length) wheelSuggest(); [...document.querySelectorAll('[data-bkw-go]')].forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.bkwGo === st.date)));
    bkw.classList.add('is-live'); wheelShow(w, true);
  }
  if (bkw) {
    const quiet = () => { if (bkwTour) { clearInterval(bkwTour); bkwTour = 0; } [...document.querySelectorAll('[data-bkw-go].is-hint')].forEach((b) => b.classList.remove('is-hint')); };
    const go = (i) => { if (i < 0) return; quiet(); haptic('select'); st.date = i; st.hour = null; buildDates(); setLocs(); buildDay(); summary();
      const c = $('#dates .date[aria-pressed="true"]'); if (c) c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.offsetLeft - 8; };
    const pick = (g) => go(dates.findIndex((x) => x.getDay() === +g.dataset.bkwD));
    bkw.addEventListener('click', (e) => { const g = e.target.closest('.bkw-seg'); if (g) return pick(g); const b = e.target.closest('[data-bkw-go]'); if (b) go(+b.dataset.bkwGo); });
    bkw.addEventListener('keydown', (e) => { const g = e.target.closest('.bkw-seg'); if (!g) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const all = [...bkw.querySelectorAll('.bkw-seg')], n = all[(all.indexOf(g) + (e.key === 'ArrowRight' ? 1 : 6)) % 7]; n.focus(); } });
    const peek = (e) => { quiet(); const g = e.target.closest('.bkw-seg'), b = e.target.closest('[data-bkw-go]'); if (g) wheelShow(+g.dataset.bkwD, +g.dataset.bkwD === dates[st.date].getDay()); else if (b) wheelShow(dates[+b.dataset.bkwGo].getDay(), false, b.querySelector('small').textContent); };
    bkw.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') peek(e); });
    bkw.addEventListener('focusin', peek);
    const sugBox = document.querySelector('[data-bkw-sug]');
    if (sugBox) { sugBox.addEventListener('click', (e) => { const b = e.target.closest('[data-bkw-go]'); if (b) go(+b.dataset.bkwGo); }); sugBox.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') peek(e); }); sugBox.addEventListener('focusin', peek); sugBox.addEventListener('pointerleave', () => wheelShow(dates[st.date].getDay(), true)); }
    const back = () => wheelShow(dates[st.date].getDay(), true);
    bkw.addEventListener('pointerleave', back); bkw.addEventListener('focusout', back);
    // Until the visitor touches it, the hub walks through the suggestions, one every few seconds. It only previews: nothing is picked.
    if (!calmNow()) { let n = 0; setTimeout(() => { if (bkwTour === -1) return; bkwTour = setInterval(() => { if (!bkwSug.length || document.hidden) return; const sg = bkwSug[n++ % bkwSug.length], b = document.querySelector('[data-bkw-go="' + sg[1] + '"]');
      [...document.querySelectorAll('[data-bkw-go].is-hint')].forEach((x) => x.classList.remove('is-hint')); if (b) b.classList.add('is-hint'); wheelShow(dates[sg[1]].getDay(), sg[1] === st.date, sg[0]); }, 3200); }, 2400); }
  }
  // The month calendar (2026-12-26): the same days as the strip, laid out as a month. Each day carries a dot per place open
  // that weekday, in that place's map colour; the column on the right counts the pack's weeks from the day picked.
  (() => {
    const dlg = $('[data-bkc]'), open = $('[data-bkc-open]'); if (!dlg || !open || !dlg.showModal) { if (open) open.hidden = true; return; }
    const grid = $('[data-bkc-grid]', dlg), title = $('[data-bkc-m]', dlg), prev = $('[data-bkc-prev]', dlg), next = $('[data-bkc-next]', dlg);
    const DOT = { brea: '#FF8A6B', rsm: '#2FB3A3', corona: '#8E6FE0', home: '#F2B544', online: '#4F7BF0' }, LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const key = (d) => d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
    let view = null;
    const draw = () => {
      const idx = new Map(dates.map((d, i) => [key(d), i])), sel = dates[st.date], first = dates[0], last = dates[dates.length - 1];
      const y = view.getFullYear(), m = view.getMonth(); title.textContent = LONG[m] + ' ' + y;
      prev.disabled = y * 12 + m <= first.getFullYear() * 12 + first.getMonth(); next.disabled = y * 12 + m >= last.getFullYear() * 12 + last.getMonth();
      const d = new Date(y, m, 1); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const selMon = new Date(sel); selMon.setDate(selMon.getDate() - ((selMon.getDay() + 6) % 7)); selMon.setHours(0, 0, 0, 0);
      let out = '';
      for (let r = 0; r < 6; r++) {
        const rowStart = new Date(d); let cells = '', any = false;
        for (let c = 0; c < 7; c++) {
          const i = idx.get(key(d)), inMonth = d.getMonth() === m; if (inMonth) any = true;
          if (i === undefined) cells += '<span class="bkc-d bkc-off' + (inMonth ? '' : ' bkc-out') + '">' + d.getDate() + '</span>';
          else { const w = d.getDay(), on = Object.keys(DOT).filter((k) => PLACES[k] && avail(k, w));
            cells += '<button type="button" class="bkc-d' + (inMonth ? '' : ' bkc-out') + '" data-i="' + i + '" aria-pressed="' + (i === st.date) + '" aria-label="' + DOW[w] + ' ' + MON[d.getMonth()] + ' ' + d.getDate() + ', ' + on.length + ' places"><b>' + d.getDate() + '</b><i>' + on.map((k) => '<u style="background:' + DOT[k] + '"></u>').join('') + '</i></button>'; }
          d.setDate(d.getDate() + 1);
        }
        if (!any && r > 3) { out += '<div class="bkc-row bkc-pad" aria-hidden="true"><span class="bkc-d">&nbsp;</span></div>'; continue; }
        const wk = Math.round((rowStart - selMon) / 6048e5) + 1;
        out += '<div class="bkc-row' + (wk === 1 ? ' bkc-now' : '') + '">' + cells + '<span class="bkc-wk">' + (st.one ? (wk === 1 ? '<b>Your session</b><small>one visit</small>' : '') : wk >= 1 && wk <= 12 ? '<b>Week ' + wk + '</b><small>' + (wk === 1 ? 'first session' : 'of twelve') + '</small>' : '') + '</span></div>';
      }
      grid.innerHTML = out;
    };
    open.addEventListener('click', () => { haptic('tap'); const x = dates[st.date]; view = new Date(x.getFullYear(), x.getMonth(), 1); draw(); dlg.showModal(); });
    prev.addEventListener('click', () => { view.setMonth(view.getMonth() - 1); draw(); haptic('tick'); });
    next.addEventListener('click', () => { view.setMonth(view.getMonth() + 1); draw(); haptic('tick'); });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.closest('[data-bkc-x]')) { dlg.close(); return; }
      const b = e.target.closest('button.bkc-d'); if (!b) return;
      haptic('select'); st.date = +b.dataset.i; st.hour = null; buildDates(); setLocs(); buildDay(); summary(); draw();
      setTimeout(() => { dlg.close(); const c = $('#dates .date[aria-pressed="true"]'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); }, 260);
    });
  })();
  $('#dates').addEventListener('click', (e) => { const b = e.target.closest('.date'); if (!b) return; haptic('tap'); st.date = +b.dataset.i; st.hour = null; buildDates(); setLocs(); buildDay(); summary(); const c = $('#dates .date[aria-pressed="true"]'), sp = c && c.parentNode; if (c && (c.offsetLeft - sp.offsetLeft < sp.scrollLeft || c.offsetLeft - sp.offsetLeft + c.offsetWidth > sp.scrollLeft + sp.clientWidth)) sp.scrollLeft = c.offsetLeft - sp.offsetLeft - 8; });
  let opener = null;
  function slotClick(e) {
    const b = e.target.closest('button.bk-open'); if (!b) return;
    haptic('tap'); st.hour = b.dataset.part || +b.dataset.h; buildDay(); summary();
  }
  $('#rows').addEventListener('click', slotClick);
  $('#tiles').addEventListener('click', slotClick);

  const SOCAL = "Central OC|Costa Mesa|92626,92627,92628;Central OC|Fountain Valley|92708,92728;Central OC|Garden Grove|92840,92841,92842,92843,92844,92845,92846;Central OC|Huntington Beach|92605,92615,92646,92647,92648,92649;Central OC|Newport Beach|92657,92658,92659,92660,92661,92662,92663;Central OC|Orange|92856,92857,92859,92862,92863,92864,92865,92866,92867,92868,92869;Central OC|Santa Ana|92701,92702,92703,92704,92705,92706,92707,92711,92712,92735,92799;Central OC|Tustin|92780,92781,92782;Central OC|Westminster|92683,92684,92685;East LA|Alhambra|91801,91802,91803,91804,91841,91896,91899;East LA|Arcadia|91006,91007,91066,91077;East LA|Artesia|90701,90702;East LA|Azusa|91702;East LA|Baldwin Park|91706;East LA|Bell|90201;East LA|Bell Gardens|90201,90202;East LA|Bellflower|90706,90707;East LA|Bradbury|91010;East LA|Cerritos|90623,90701,90703;East LA|City of Industry|90601,91744,91745,91746,91748;East LA|Claremont|91711;East LA|Commerce|90022,90023,90040,90091;East LA|Compton|90220,90221,90222,90223,90224;East LA|Covina|91722,91723,91724;East LA|Cudahy|90201;East LA|Diamond Bar|91765,91789;East LA|Downey|90239,90240,90241,90242;East LA|Duarte|91009,91010;East LA|El Monte|91731,91732,91734,91735;East LA|Glendora|91740,91741;East LA|Hacienda Heights|91745;East LA|Hawaiian Gardens|90716;East LA|Huntington Park|90255;East LA|Irwindale|91706;East LA|La Canada Flintridge|91011,91012;East LA|La Habra Heights|90631;East LA|La Mirada|90637,90638,90639;East LA|La Puente|91744,91746;East LA|La Verne|91750;East LA|Lakewood|90711,90712,90713,90714,90715;East LA|Long Beach|90801,90802,90803,90804,90805,90806,90807,90808,90809,90810,90813,90814,90815,90822,90831,90832,90833,90834,90835,90840,90842,90844,90845,90846,90847,90848,90853,90888,90899;East LA|Lynwood|90262;East LA|Maywood|90270;East LA|Monrovia|91016,91017;East LA|Montebello|90640;East LA|Monterey Park|91754,91755,91756;East LA|Norwalk|90650,90651,90652,90659;East LA|Paramount|90723;East LA|Pasadena|91050,91051,91101,91102,91103,91104,91105,91106,91107,91109,91110,91114,91115,91116,91117,91121,91123,91124,91125,91126,91129,91131,91175,91182,91184,91185,91186,91187,91188,91189,91191;East LA|Pico Rivera|90660,90661,90662,90665;East LA|Pomona|91766,91767,91768,91769,91797,91799;East LA|Rosemead|91770,91771,91772;East LA|Rowland Heights|91748;East LA|San Dimas|91773;East LA|San Gabriel|91775,91776,91778;East LA|San Marino|91108,91118;East LA|Santa Fe Springs|90670,90671;East LA|Sierra Madre|91024,91025;East LA|Signal Hill|90804,90806,90807;East LA|South El Monte|91733;East LA|South Gate|90280;East LA|South Pasadena|91030,91031;East LA|Temple City|91780;East LA|Vernon|90058;East LA|Walnut|91788,91789,91795;East LA|West Covina|91790,91791,91792,91793;East LA|Whittier|90601,90602,90603,90604,90605,90606,90607,90608,90609,90610,90612;Inland Empire|Banning|92220;Inland Empire|Beaumont|92223;Inland Empire|Calimesa|92320;Inland Empire|Canyon Lake|92587;Inland Empire|Chino|91708,91710;Inland Empire|Chino Hills|91709;Inland Empire|Colton|92324;Inland Empire|Corona|91719,92877,92878,92879,92880,92881,92882,92883;Inland Empire|Eastvale|91752,92880;Inland Empire|Fontana|92334,92335,92336,92337;Inland Empire|Grand Terrace|92313,92324;Inland Empire|Hemet|92543,92544,92545,92546;Inland Empire|Highland|92346;Inland Empire|Jurupa Valley|91752,92509,92519;Inland Empire|Lake Elsinore|92530,92531,92532;Inland Empire|Loma Linda|92350,92354,92357;Inland Empire|Menifee|92584;Inland Empire|Montclair|91763;Inland Empire|Moreno Valley|92551,92552,92553,92554,92555,92556,92557;Inland Empire|Murrieta|92562,92563,92564;Inland Empire|Norco|92860;Inland Empire|Ontario|91758,91761,91762,91764,91798;Inland Empire|Perris|92570,92571,92572,92599;Inland Empire|Rancho Cucamonga|91701,91729,91730,91737,91739;Inland Empire|Redlands|92373,92374,92375;Inland Empire|Rialto|92376,92377;Inland Empire|Riverside|92501,92502,92503,92504,92505,92506,92507,92508,92509,92513,92514,92515,92516,92517,92519,92521,92522;Inland Empire|San Bernardino|92401,92402,92403,92404,92405,92406,92407,92408,92410,92411,92412,92413,92414,92415,92418,92420,92423,92424,92427;Inland Empire|San Jacinto|92581,92582,92583;Inland Empire|Temecula|92589,92590,92591,92592,92593;Inland Empire|Upland|91784,91785,91786;Inland Empire|Wildomar|92595;Inland Empire|Yucaipa|92399;North OC|Anaheim|92801,92802,92803,92804,92805,92806,92807,92808,92809,92812,92814,92815,92816,92817,92821,92823,92825,92850,92899;North OC|Anaheim Hills|92807,92808;North OC|Brea|92821,92822,92823;North OC|Buena Park|90620,90621;North OC|Cypress|90630;North OC|Fullerton|92831,92832,92833,92834,92835,92836,92837,92838;North OC|La Habra|90631,90632,90633;North OC|La Palma|90623;North OC|Los Alamitos|90720;North OC|Placentia|92870;North OC|Seal Beach|90740;North OC|Stanton|90680;North OC|Villa Park|92861;North OC|Yorba Linda|92885,92886,92887;South OC|Aliso Viejo|92656;South OC|Coto de Caza|92679;South OC|Dana Point|92624,92629;South OC|Foothill Ranch|92610;South OC|Irvine|92602,92603,92604,92606,92612,92614,92616,92618,92619,92620,92623,92697,92709,92710;South OC|Laguna Beach|92651,92652;South OC|Laguna Hills|92653;South OC|Laguna Niguel|92607,92651,92677;South OC|Laguna Woods|92637;South OC|Lake Forest|92630;South OC|Mission Viejo|92675,92690,92691,92692;South OC|Rancho Santa Margarita|92688;South OC|San Clemente|92672,92673,92674;South OC|San Juan Capistrano|92675".split(';').map((r) => { const [area, name, z] = r.split('|'); return { area, name, zips: z ? z.split(',') : [] }; });
  const AREAS = ['North OC', 'Central OC', 'South OC', 'East LA', 'Inland Empire'];
  const IDX = [];
  SOCAL.forEach((c) => { IDX.push({ k: 'city', city: c.name, area: c.area, text: c.name }); c.zips.forEach((z) => IDX.push({ k: 'zip', city: c.name, area: c.area, text: z })); });
  IDX.sort((x, y) => x.text.localeCompare(y.text));
  let hits = [], act = -1;
  const esc = (t) => t.replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  function setCity(name, shown) {
    const c = SOCAL.find((x) => x.name === name);
    st.city = c ? c.name : null;
    if (shown !== undefined) $('#q').value = shown;
    $('#qx').hidden = !$('#q').value;
    $('#zipmsg').innerHTML = c ? '<b>' + c.name + ', ' + c.area + '.</b> I train clients there.' : '';
    $('#zipmsg').className = 'zipmsg' + (c ? ' bk-ok' : '');
    summary();
  }
  function closeSug() { $('#sug').hidden = true; $('#q').setAttribute('aria-expanded', 'false'); $('#q').removeAttribute('aria-activedescendant'); act = -1; }
  function paintSug() {
    $('#sug').innerHTML = hits.map((h, i) => '<li role="option" id="sg' + i + '" aria-selected="' + (i === act) + '" data-i="' + i + '"><b>' + esc(h.text) + '</b><span>' + (h.k === 'zip' ? esc(h.city) + ' · ' : '') + esc(h.area) + '</span></li>').join('');
    if (act > -1) { $('#q').setAttribute('aria-activedescendant', 'sg' + act); $('#sg' + act).scrollIntoView({ block: 'nearest' }); } else $('#q').removeAttribute('aria-activedescendant');
  }
  function pick(h) { haptic('tap'); setCity(h.city, h.k === 'zip' ? h.text + ' · ' + h.city : h.city); closeSug(); }
  $('#q').addEventListener('input', (e) => {
    const v = e.target.value.trim(), low = v.toLowerCase();
    $('#qx').hidden = !v;
    if (st.city) { st.city = null; $('#zipmsg').textContent = ''; summary(); }
    if (!v) { closeSug(); return; }
    if (/^\d+$/.test(v)) hits = IDX.filter((h) => h.k === 'zip' && h.text.startsWith(v)).slice(0, 8);
    else hits = [...IDX.filter((h) => h.k === 'city' && h.text.toLowerCase().startsWith(low)), ...IDX.filter((h) => h.k === 'city' && !h.text.toLowerCase().startsWith(low) && h.text.toLowerCase().includes(low))].slice(0, 8);
    act = hits.length ? 0 : -1;
    if (!hits.length) {
      closeSug();
      if (/^\d{5}$/.test(v)) { $('#zipmsg').className = 'zipmsg out'; $('#zipmsg').innerHTML = '<b>' + v + ' is outside my usual area.</b> Send the request anyway and I\'ll tell you if I can get there, or pick Online.'; st.city = 'ZIP ' + v; summary(); }
      else $('#zipmsg').innerHTML = /^\d/.test(v) ? '' : 'No match in my area yet. Try your ZIP code.';
      return;
    }
    if (hits.length === 1 && hits[0].k === 'zip' && v.length === 5) { pick(hits[0]); return; }
    paintSug(); $('#sug').hidden = false; $('#q').setAttribute('aria-expanded', 'true');
  });
  $('#q').addEventListener('keydown', (e) => {
    if ($('#sug').hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); act = (act + 1) % hits.length; paintSug(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); act = (act - 1 + hits.length) % hits.length; paintSug(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (act > -1) pick(hits[act]); }
    else if (e.key === 'Escape') closeSug();
  });
  $('#sug').addEventListener('pointerdown', (e) => { const li = e.target.closest('li'); if (!li) return; e.preventDefault(); pick(hits[+li.dataset.i]); });
  $('#q').addEventListener('blur', () => setTimeout(closeSug, 120));
  $('#qx').addEventListener('click', () => { setCity(null, ''); closeSug(); $('#q').focus(); });
  $('#chips').innerHTML = FOCUS.map((f) => '<label><input type="checkbox" value="' + f + '"><span>' + f + '</span></label>').join('');
  $('#chips').addEventListener('change', (e) => { haptic('tap'); const v = e.target.value; if (e.target.checked) { st.focus.push(v); if (st.focus.length > 2) { const old = st.focus.shift(); $$('#chips input').find((i) => i.value === old).checked = false; } } else st.focus = st.focus.filter((x) => x !== v); summary(); });
  if ($('#sum-next')) $('#sum-next').addEventListener('click', () => $('#next').click());
  // The offer switch in the panel: the 12-pack, or one session at the visitor's place (which means in-home).
  $$('[data-bk-offer]').forEach((b) => b.addEventListener('click', () => {
    haptic('tap'); st.one = b.dataset.bkOffer === '1';
    if (st.one && st.loc !== 'home') { const home = $('.locs button[data-loc="home"]'); if (home && !home.disabled) home.click(); else { const i = dates.findIndex((x) => avail('home', x.getDay())); if (i > -1) { st.date = i; st.loc = 'home'; st.hour = null; buildDates(); setLocs(); buildDay(); } } }
    summary();
  }));
  $('#next').addEventListener('click', () => { const nd = root.dataset.need; if (nd) { haptic('warn'); const el = nd === 'zip' ? $('#q') : $('#rows'); const box = nd === 'zip' ? $('#bk-where') : el; if (box) { box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); box.classList.remove('bk-need'); void box.offsetWidth; box.classList.add('bk-need'); } if (nd === 'zip' && el) el.focus({ preventScroll: true }); return; } if (st.step === 2) { send(); return; } if (st.step < 2) { track('book_step', { detail: 'step' + (st.step + 2) }); haptic('select'); goStep(st.step + 1); } });
  $('#back').addEventListener('click', () => { if (st.step > 0) { haptic('tap'); goStep(st.step - 1); } });
  $('.bk-steps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled || +b.dataset.go === st.step) return; haptic('tap'); goStep(+b.dataset.go); });

  // The details form: the Enter key names what it does (next, then send), each required field has its own
  // error line inside its label (reserved height, so nothing moves when one appears), and Enter on a "next"
  // field moves on instead of sending a half-filled request.
  const FIELDS = [['bk-name', 'next'], ['bk-email', 'next'], ['bk-phone', 'next'], ['bk-note', 'send']];
  FIELDS.forEach(([id, ekh]) => {
    const f = $('#' + id); f.setAttribute('enterkeyhint', ekh);
    if (id === 'bk-name') { f.setAttribute('autocapitalize', 'words'); f.setAttribute('spellcheck', 'false'); }
    if (id === 'bk-name' || id === 'bk-email') {
      const e = document.createElement('span'); e.className = 'bk-err'; e.id = id + '-e'; e.setAttribute('aria-hidden', 'true');
      f.after(e); f.setAttribute('aria-describedby', e.id); f.setAttribute('aria-required', 'true');
    }
  });
  const sayErr = (f, m) => { const e = $('#' + f.id + '-e'); if (e) e.textContent = m; if (m) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); };
  const nameOk = () => !!$('#bk-name').value.trim(), emailOk = () => EMAIL.test($('#bk-email').value.trim());
  $('#bk-name').addEventListener('input', () => { if ($('#bk-name').hasAttribute('aria-invalid') && nameOk()) sayErr($('#bk-name'), ''); });
  $('#bk-email').addEventListener('input', () => { if ($('#bk-email').hasAttribute('aria-invalid') && emailOk()) sayErr($('#bk-email'), ''); });
  $('.bk-form').addEventListener('keydown', (e) => {
    const t = e.target; if (e.key !== 'Enter' || !t.matches('input') || e.isComposing) return;
    const i = FIELDS.findIndex(([id]) => id === t.id); if (i < 0) return;
    e.preventDefault();
    if (FIELDS[i][1] === 'next') $('#' + FIELDS[i + 1][0]).focus(); else $('#next').click();
  });
  buildDates(); setLocs(); buildDay(); summary();
  matchMedia('(max-width:760px)').addEventListener('change', summary);

  // URL entry: ?focus=muscle,boxing (and ?slot= from the home calendar) from the CTAs on every fitness page.
  const q = new URLSearchParams(location.search);
  { const pc = (q.get('promo') || '').toUpperCase(); if (/^[A-Z0-9]{3,16}$/.test(pc)) $$('[data-bk-promo]').forEach((i) => { i.value = pc; }); }
  const codeNow = () => { const v = ($$('[data-bk-promo]').map((i) => i.value.trim().toUpperCase()).find(Boolean)) || ''; return /^[A-Z0-9]{3,16}$/.test(v) ? v : ''; };
  const luxSync = () => { const sum = $('.sum'); if (!sum) return; const c = codeNow(); sum.dataset.lux = st.pack === '1' ? 'silver' : ''; const d = $('.bk-promo'), t = $('[data-promo-t]'); if (d && c) d.open = true; if (d) d.classList.toggle('has-code', !!c); if (t) t.textContent = c ? 'Code ' + c + ' added. I apply it when I confirm your time.' : 'I apply it when I confirm your time.'; };
  $$('[data-bk-promo]').forEach((i) => { i.addEventListener('change', () => { const v = i.value.trim().toUpperCase(); $$('[data-bk-promo]').forEach((o) => { if (o !== i) o.value = v; }); luxSync(); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } }); });
  root.addEventListener('change', () => setTimeout(luxSync, 0)); root.addEventListener('click', () => setTimeout(luxSync, 0)); setTimeout(luxSync, 900);
  if (q.get('pace') === '2') { st.pace = '2'; $('#bk-pace input[value="2"]').checked = true; }
  $('#bk-pace').addEventListener('change', (e) => { haptic('tap'); st.pace = e.target.value; track('fit_tab', { detail: 'pace_' + st.pace + 'x' }); summary(); });
  // A time picked in the calendar on the Fitness home (?loc=corona&slot=2026-11-24T16, half hours as
  // T07:30) is picked on arrival. No loc means Brea. The date strip grows to reach a slot further out.
  const want = { brea: 'brea', 'rancho-santa-margarita': 'rsm', corona: 'corona', 'in-home': 'home', online: 'online' }[q.get('loc')];
  const slot = /^(\d{4})-(\d{2})-(\d{2})T(\d{2})(?::(\d{2}))?$/.exec(q.get('slot') || '');
  if (slot) {
    const loc = want && PLACES[want].member ? want : 'brea';
    const day = new Date(+slot[1], +slot[2] - 1, +slot[3]), h = +slot[4] + (slot[5] ? +slot[5] / 60 : 0);
    const ahead = Math.round((day - new Date(new Date().setHours(0, 0, 0, 0))) / 864e5);
    if (ahead > 14 && ahead <= 35) { span = ahead; buildDates(); }
    const i = dates.findIndex((x) => x.getTime() === day.getTime());
    if (i > -1 && avail(loc, day.getDay()) === 'sched' && place(loc, day.getDay()).open.has(h)) { st.date = i; st.loc = loc; st.hour = h; buildDates(); setLocs(); buildDay(); }
  }
  // A place from a "Book in..." link (?loc=corona): pick it, on the first day that place takes bookings.
  // A part of a day picked in the home calendar (?loc=brea&day=2026-11-28&part=morning) is picked on arrival.
  const pday = /^(\d{4})-(\d{2})-(\d{2})$/.exec(q.get('day') || '');
  const ppart = PARTS.map((x) => x[0]).find((k) => k.toLowerCase() === (q.get('part') || '').toLowerCase());
  let partSet = false;
  if (want && pday && ppart && !slot) {
    const day = new Date(+pday[1], +pday[2] - 1, +pday[3]);
    const i = dates.findIndex((x) => x.getTime() === day.getTime());
    if (i > -1 && avail(want, day.getDay()) === 'parts') { st.date = i; st.loc = want; st.hour = ppart; partSet = true; buildDates(); setLocs(); buildDay(); }
  }
  if (want && !slot && !partSet) {
    // ?dow=6 asks for a weekday too (the Club Studio weekend card lands on a Saturday).
    const dow = /^[0-6]$/.test(q.get('dow') || '') ? +q.get('dow') : null;
    let i = dates.findIndex((x) => avail(want, x.getDay()) && (dow === null || x.getDay() === dow));
    if (i < 0) i = dates.findIndex((x) => avail(want, x.getDay()));
    if (i > -1) { st.date = i; st.loc = want; st.hour = null; buildDates(); setLocs(); buildDay(); }
  }
  // A weekday with no place (the if-then plan on the fitness home): open on the next such day and leave the place to pick.
  if (!want && !slot && !partSet && /^[0-6]$/.test(q.get('dow') || '')) { const i = dates.findIndex((x) => x.getDay() === +q.get('dow')); if (i > -1) { st.date = i; st.hour = null; buildDates(); buildDay(); } }
  if (q.get('pack') === '1') { st.one = true; const k = document.querySelector('.nf-bk-k'); if (k) k.textContent = 'One session · in-home training'; }
  const SLUG = { muscle: 'Muscle Building', 'fat-loss': 'Body Composition', yoga: 'Yoga', boxing: 'Boxing', kickboxing: 'Kickboxing', conditioning: 'Conditioning', mobility: 'Mobility', clubs: 'Steel Clubs & Maces', core: 'Core Strength', shoulders: 'Steel Clubs & Maces' };
  // lead-intake does not list these two yet, so they are also written into the note.
  const EXTRA = ['Steel Clubs & Maces', 'Core Strength', 'Yoga', 'Other'];
  (q.get('focus') || '').split(',').slice(0, 2).forEach((id) => { const f = SLUG[id]; const box = f && $$('#chips input').find((i) => i.value === f); if (box) { box.checked = true; st.focus.push(f); } });
  summary();

  async function post(body) {
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: location.pathname, referrer: document.referrer || null, ...body }) });
      if (r.ok) return { ok: true };
      let code = ''; try { code = (await r.json()).error || ''; } catch (_) { /* no body */ }
      return { ok: false, msg: r.status === 429 ? 'Too many requests from here. Try again in a few minutes.' : code === 'invalid_email' ? 'That email doesn\'t look right.' : 'Something went wrong on my side. Try again in a minute.' };
    } catch (_) { return { ok: false, msg: 'No connection. Check your signal and try again.' }; }
  }
  async function send() {
    const name = $('#bk-name').value.trim(), email = $('#bk-email').value.trim(), msg = $('#bk-msg');
    msg.className = 'bk-msg'; msg.textContent = '';
    if (root.dataset.sent === '1') return;
    sayErr($('#bk-name'), name ? '' : 'Add your name.');
    sayErr($('#bk-email'), EMAIL.test(email) ? '' : 'Add an email I can reply to.');
    const bad = !name ? $('#bk-name') : !EMAIL.test(email) ? $('#bk-email') : null;
    if (bad) { haptic('warn'); bad.focus(); return; }
    // Member pricing (pricefx.js sets data-px-member): the price is not shown, the request is an inquiry,
    // and it cannot be sent until the contact box is ticked. The consent sentence is saved with the request.
    const member = root.dataset.pxMember === '1', okBox = root.querySelector('[data-px-ok]');
    if (member && !okBox.checked) { haptic('warn'); msg.textContent = 'Tick the box so I can reply with your member pricing.'; okBox.focus(); return; }
    const gymClose = root.dataset.pay === 'gym';
    const note = ((q.get('friend') === '1' ? '[Friend of Nathan] ' : '') + (q.get('back') === '1' ? '[Trained with Nathan before] ' : '') + (gymClose && !member ? '[Gym follow-up agreed: Nathan may share this request with the gym\'s team; the gym or Nathan may contact me.] ' : '') + (atNow() ? '[Preferred start: ' + atNow() + '] ' : '') + (member ? '[Member pricing inquiry. Agreed: Nathan or the gym\'s fitness manager may contact me about this request.] ' : '') + (st.focus.some((f) => EXTRA.includes(f)) ? '[Focus: ' + st.focus.filter((f) => EXTRA.includes(f)).join(', ') + '] ' : '') + $('#bk-note').value.trim()).trim();
    const x = dates[st.date], day = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
    const hour = typeof st.hour === 'number' ? day + 'T' + String(Math.floor(st.hour)).padStart(2, '0') + (st.hour % 1 ? ':30' : '') : undefined;
    const part = typeof st.hour === 'string' ? day + ':' + st.hour.toLowerCase() : undefined;
    const city = SOCAL.find((c) => c.name === st.city);
    const ai = root.querySelector('input[name="ai"]:checked');
    const body = {
      door: 'train', name, email, phone: $('#bk-phone').value.trim() || null, message: note || null,
      location: { brea: 'brea', rsm: 'rancho-santa-margarita', corona: 'corona', home: 'in-home', online: 'online' }[st.loc],
      city: st.loc === 'home' ? st.city : null, company_website: $('#bk-hp').value,
      meta: { entry: 'booker', pack: st.pack === '1' ? 'one-session' : '12-pack', pace: st.pack === '1' ? undefined : st.pace + 'x', promo: ((v) => /^[A-Z0-9]{3,16}$/.test(v) ? v : undefined)(($$('[data-bk-promo]').map((i) => i.value.trim().toUpperCase()).find(Boolean)) || ''), slot: hour, part,
        focus: st.focus.map((f) => Object.keys(SLUG).find((k) => SLUG[k] === f)).filter(Boolean), area: city ? city.area : undefined,
        first: $('#bk-first').checked || undefined, ai: ai ? ai.value : undefined, member: member || undefined },
    };
    $('#next').disabled = true; $('#next').textContent = 'Sending';
    const r = await post(body);
    if (r.ok) {
      track('lead_sent', { business_type: 'train', detail: body.meta.pack + ':' + body.location });
      msg.classList.add('bk-ok');
      msg.textContent = gymClose && !member ? 'Thank you, ' + name.split(/\s+/)[0] + '. Your request is in. A dedicated member of the gym\'s team will contact you shortly and help set up a trial. If you don\'t hear back, check spam.' : 'Got it, ' + name.split(/\s+/)[0] + '. Your ' + (member ? 'pricing inquiry' : st.pack === '1' ? 'session request' : '12-pack request') + ' is in. Look for an email from me to confirm your time. If it doesn\'t show up, check spam.';
      root.dataset.sent = '1'; summary();
      haptic('done');
      msg.setAttribute('tabindex', '-1'); msg.focus({ preventScroll: true });
      msg.scrollIntoView({ block: 'center', behavior: calmNow() ? 'auto' : 'smooth' });
    } else { haptic('warn'); msg.textContent = r.msg; summary(); }
  }
}
