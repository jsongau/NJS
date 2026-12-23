// Coach portal: Today. The hero scene (sky by the hour, the animal walking its trail as homework gets done),
// Nathan's feedback and high fives, the homework list, and the widgets (streak, week, sleep, water, next session,
// the counted habit, feel check-in, soreness map, badges). Everything is drawn from ctx.S.
import { avatar } from '../avatars.js';
import * as D from '../derive.js';
import { $, $$, esc, fmtT, cap, subTitle, isVideo, TIMED, COUNTED } from '../util.js';
import { IC, KIND, FEELS, feelFace, SORE, SORE_C, SORE_L, bodyFig, medal, MEDAL, HAND, REST_ART } from './icons.js';

const RING = 194.8;

export function mount(root, ctx) {
  root.innerHTML = `
    <div class="pt-hero" data-hero>
      <svg class="pt-hero-art" data-hero-art viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true"></svg>
      <div class="pt-hero-in">
        <div><p class="pt-hero-date num" data-date></p><h2 class="pt-h1" data-hello>Good morning</h2><p class="pt-hero-sub" data-hero-sub></p><div class="pt-xp" data-xp></div></div>
        <div class="pt-ring" data-ring><svg width="74" height="74" viewBox="0 0 74 74" aria-hidden="true"><circle class="pt-bg" cx="37" cy="37" r="31"/><circle class="pt-fg" cx="37" cy="37" r="31" stroke-dasharray="${RING}" stroke-dashoffset="${RING}"/></svg><b data-ring-n>0/0</b></div>
      </div>
    </div>
    <div class="pt-today-grid">
      <div class="pt-today-main">
        <div data-note></div>
        <div class="pt-sec-h"><h3 class="pt-h2">Today's homework</h3><span class="pt-muted num" data-left></span></div>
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
  // A high five from Nathan that has not been answered yet.
  const cheer = () => { const hi = S().messages.filter((m) => m.kind === 'highfive'), last = hi[hi.length - 1]; return last && last.from_coach ? last : null; };

  function top() {
    const list = due(), done = list.filter(isDone).length;
    q('[data-ring]').classList.toggle('pt-full', !!list.length && done === list.length);
    q('.pt-ring .pt-fg').style.strokeDashoffset = RING * (1 - (list.length ? done / list.length : 0));
    q('[data-ring-n]').textContent = `${done}/${list.length}`;
    q('[data-left]').textContent = list.length - done ? `${list.length - done} left` : 'All done';
  }
  function refreshTop() { top(); widgets(true); hero(); ctx.maybeCelebrate(); }

  function draw() {
    const h = new Date().getHours(), p = S().profile;
    q('[data-hello]').textContent = `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${p.display_name}`;
    q('[data-date]').textContent = D.parseDate(ctx.today).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    top(); hero(); widgets(); note(); list();
  }

  /* ---------- Feedback and high fives ---------- */
  let seenT;
  function note() {
    const subs = S().submissions, fresh = subs.find(isNew) || subs.find((s) => s.feedback), hi = cheer();
    q('[data-note]').innerHTML = (hi ? `<div class="pt-card pt-cheer">${HAND}<div><b>Nathan sent a high five</b><span>For keeping at it this week.</span></div><button type="button" class="pt-btn" data-cheer-back>High five back</button></div>` : '')
      + (fresh ? `<div class="pt-card pt-note ${isNew(fresh) ? 'pt-new' : ''}">${avatar('fox')}<div><small>Nathan on your ${esc(subTitle(fresh, S().assignments).toLowerCase())} ${isVideo(fresh) ? 'video' : 'photo'}</small><h3 class="pt-h3">${isNew(fresh) ? 'New feedback' : 'Feedback'}</h3><p>${esc(fresh.feedback)}</p>${fresh.feedback_seen_at ? '<small class="pt-acked">You said got it.</small>' : `<button type="button" class="pt-ack" data-ack="${fresh.id}">Got it</button>`}</div></div>` : '');
    clearTimeout(seenT);
    // Once it has been on screen a moment, the dot on the Today tab goes; "Got it" is what tells Nathan.
    if (fresh && isNew(fresh)) seenT = setTimeout(() => { ctx.ui.seen.add(fresh.id); ctx.drawNav(); }, 2500);
  }
  q('[data-note]').addEventListener('click', (e) => {
    if (e.target.closest('[data-cheer-back]')) {
      const tmp = { id: 'tmp-' + Date.now(), from_coach: false, kind: 'highfive', body: 'High five', created_at: new Date().toISOString(), read_at: null };
      S().messages.push(tmp); ctx.haptic('tap'); ctx.confetti(24); note(); ctx.toast('High five sent back');
      ctx.attempt(() => ctx.data.sendMessage({ body: 'High five', kind: 'highfive' }), () => { const m = S().messages, i = m.indexOf(tmp); if (i >= 0) m.splice(i, 1); })
        .then((r) => { if (r.ok && r.value) { const m = S().messages, i = m.indexOf(tmp); if (i >= 0) m[i] = r.value; } });
      return;
    }
    const k = e.target.closest('[data-ack]');
    if (k) {
      const sub = S().submissions.find((x) => String(x.id) === k.dataset.ack); if (!sub) return;
      sub.feedback_seen_at = new Date().toISOString(); ctx.ui.seen.add(sub.id); ctx.haptic('tap'); note(); ctx.drawNav();
      ctx.attempt(() => ctx.data.ackFeedback(sub.id), () => { sub.feedback_seen_at = null; });
    }
  });

  /* ---------- Homework ---------- */
  function list() {
    const items = due();
    q('[data-hw]').innerHTML = items.length ? [...items].sort((x, y) => isDone(x) - isDone(y)).map((a) => {
      const L = ctx.logOf(a) || { done: false, value: a.target_value }, k = KIND[a.kind] || KIND.habit;
      const tv = a.target_value != null ? Number(a.target_value) : null;
      return `<article class="pt-card pt-hw ${L.done ? 'pt-done' : ''}" style="--k:${k.c}" data-a="${a.id}">
        <button type="button" class="pt-check" aria-pressed="${!!L.done}" aria-label="Mark ${esc(a.title)} done" data-check>
          <svg viewBox="0 0 56 56" aria-hidden="true"><circle class="pt-c-ring" cx="28" cy="28" r="25"/><circle class="pt-c-fill" cx="28" cy="28" r="26"/><path class="pt-c-tick" d="M18 29 l7 7 13-15"/></svg>
          <span class="pt-burst" aria-hidden="true">${[0, 45, 90, 135, 180, 225, 270, 315].map((r) => `<i style="--a:${r}deg"></i>`).join('')}</span>
        </button>
        <div>
          <h4 class="pt-h3"><span class="pt-kx" title="${k.name}">${k.ic}</span>${esc(a.title)}</h4>
          <p class="pt-meta">${tv ? `${tv} ${a.target_unit} \u00b7 ` : ''}${D.daysText(a.days)}${a.detail ? ' \u00b7 ' + esc(a.detail) : ''}</p>
          <div class="pt-row">
            ${tv ? `<span class="pt-step"><button type="button" aria-label="Less" data-step="-1">\u2212</button><output data-v>${L.value ?? tv}</output><small>${a.target_unit}</small><button type="button" aria-label="More" data-step="1">+</button></span>` : ''}
            ${TIMED.includes(a.target_unit) || COUNTED.includes(a.target_unit) ? '<button type="button" class="pt-start" data-start><svg viewBox="0 0 14 14" fill="#fff" aria-hidden="true"><path d="M3 1.5v11l9-5.5z"/></svg>Start</button>' : ''}
            ${a.needs_upload || (a.kind === 'nutrition' && !tv) ? `<button type="button" class="pt-up-link" data-send>${IC.send.replace('<svg', '<svg width="18" height="18"')} ${a.kind === 'nutrition' ? 'Send a photo' : 'Send a clip'}</button>` : ''}
          </div>
        </div>
      </article>`;
    }).join('') : `<div class="pt-card pt-empty">${REST_ART}<h4 class="pt-h3">Nothing set for today</h4><p class="pt-muted">A rest day. Sleep well.</p></div>`;
    const first = q('[data-hw] .pt-hw:not(.pt-done)');
    if (first) { first.classList.add('pt-next'); $('.pt-h3', first).insertAdjacentHTML('beforebegin', '<span class="pt-next-tag">Up next</span>'); }
  }
  const paintCard = (card, L) => { $('[data-check]', card).setAttribute('aria-pressed', String(!!L.done)); card.classList.toggle('pt-done', !!L.done); const v = $('[data-v]', card); if (v) v.textContent = L.value ?? 0; };
  function xpPop(card) { const el = document.createElement('span'); el.className = 'pt-xp-pop num'; el.textContent = '+10 XP'; card.appendChild(el); setTimeout(() => el.remove(), 900); }
  q('[data-hw]').addEventListener('click', (e) => {
    const card = e.target.closest('[data-a]'); if (!card) return;
    const a = S().assignments.find((x) => String(x.id) === card.dataset.a); if (!a) return;
    const cur = ctx.logOf(a) || { done: false, value: a.target_value ?? null };
    if (e.target.closest('[data-check]')) {
      const before = { done: !!cur.done, value: cur.value ?? null }, done = !cur.done, btn = $('[data-check]', card);
      ctx.setLog(a, { done });
      paintCard(card, ctx.logOf(a));
      if (done) { btn.classList.remove('pt-pop'); void btn.offsetWidth; btn.classList.add('pt-pop'); xpPop(card); ctx.haptic('done'); } else ctx.haptic('tap');
      refreshTop();
      ctx.toast(done ? `${a.title}: done` : `${a.title}: not done`, () => { ctx.setLog(a, before); draw(); });
      return;
    }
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
    if (e.target.closest('[data-start]')) { ctx.openFocus(a); return; }
    if (e.target.closest('[data-send]')) { ctx.ui.upFor = a.id; ctx.go('send'); }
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
    q('[data-hero-sub]').textContent = !list.length ? 'Rest day. Let your body catch up.' : left ? `${left} thing${left > 1 ? 's' : ''} left today. One at a time.` : 'Everything done. That is how streaks are built.';
    const lv = D.level(D.xp(S().logs, S().submissions));
    q('[data-xp]').innerHTML = `<span class="pt-xp-l">Level ${lv.level}</span><span class="pt-xp-bar"><i style="width:${lv.into / lv.per * 100}%"></i></span><span class="num">${lv.into}/${lv.per} XP</span>`;
  }

  /* ---------- Widgets ---------- */
  const odo = (n) => `<span class="pt-odo" role="img" aria-label="${n}">${String(n).padStart(3, '0').split('').map((dg) => `<span style="transform:translateY(-${Number(dg)}em)">${'0123456789'.split('').map((x) => `<b style="height:1em;display:block">${x}</b>`).join('')}</span>`).join('')}</span>`;
  function widgets(soft) {
    const s = S(), t = ctx.today, A = s.assignments, L = s.logs, p = s.profile;
    const st = D.streak(A, L, t), bars = D.weekBars(A, L, t), last = D.lastSeven(A, L, t);
    // sleep
    let sleep = '';
    if (p.sleep_at && p.wake_at) {
      const sm = D.toMin(p.sleep_at), wm = D.toMin(p.wake_at), hrs = ((wm - sm + 1440) % 1440) / 60, now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
      let bed = sm - nowM; if (bed < 0) bed += 1440; const asleep = bed > 1440 - hrs * 60;
      sleep = `<svg viewBox="0 0 140 76" aria-hidden="true"><defs><linearGradient id="pt-sl" x1="0" x2="1"><stop offset="0" stop-color="#7A5AF8"/><stop offset="1" stop-color="#FFB34D"/></linearGradient></defs><path d="M14 70 A56 56 0 0 1 126 70" fill="none" stroke="#2F3340" stroke-width="10" stroke-linecap="round"/>
        <path d="M14 70 A56 56 0 0 1 126 70" fill="none" stroke="url(#pt-sl)" stroke-width="10" stroke-linecap="round" stroke-dasharray="176" stroke-dashoffset="${176 * (1 - Math.min(1, hrs / 9))}"/>
        <path d="M8 58 a7 7 0 1 0 8 9 a8 8 0 0 1 -8 -9z" fill="#C9C2F5"/><g><circle cx="131" cy="62" r="5" fill="#FFB34D"/><path d="M131 52v3M131 69v3M121 62h3M138 62h3" stroke="#FFB34D" stroke-width="1.6" stroke-linecap="round"/></g>
        <text x="70" y="58" text-anchor="middle" font-size="22" font-weight="600" font-family="Geist Mono, monospace" fill="#fff">${hrs.toFixed(hrs % 1 ? 1 : 0)}h</text></svg>
      <p class="pt-wg-foot">${asleep ? 'You should be asleep' : `Bed in ${Math.floor(bed / 60)}h ${String(bed % 60).padStart(2, '0')}m`} \u00b7 ${fmtT(sm)} to ${fmtT(wm)}</p>`;
    } else sleep = '<span class="pt-wg-big" style="font-size:22px">Not set</span><p class="pt-wg-foot">Add when you sleep and wake in Me.</p>';
    // water
    const wa = D.waterAssignment(D.dueOn(A, t)), wv = wa ? Number(ctx.logOf(wa)?.value || 0) : 0, wp = wa ? Math.min(1, wv / Number(wa.target_value)) : 0, wy = 74 - wp * 56;
    // next session
    const ns = s.sessions.find((x) => x.status !== 'cancelled' && new Date(x.starts_at) > new Date());
    let nextHtml = '<span class="pt-wg-big" style="font-size:22px">Not booked</span><p class="pt-wg-foot">Message Nathan to set a time.</p>';
    if (ns) {
      const at = new Date(ns.starts_at), mins = Math.max(0, Math.round((at - new Date()) / 60000)), nd = Math.floor(mins / 1440), nh = Math.floor((mins % 1440) / 60);
      nextHtml = `<span class="pt-wg-big" style="font-size:22px">${nd ? `${nd}d ${nh}h` : `${nh}h ${mins % 60}m`}</span>
        <p class="pt-wg-foot">${at.toLocaleDateString('en-US', { weekday: 'long' })} ${fmtT(at.getHours() * 60 + at.getMinutes())} \u00b7 ${esc([ns.kind, ns.place].filter(Boolean).join(', '))}</p>`;
    }
    // the counted habit
    const ra = D.repsAssignment(A), month = D.monthTotal(ra, L, t), spark = D.spark(ra, L, t), top14 = Math.max(15, ...spark);
    const sx = (i) => 4 + i * (112 / 13), sy = (v) => 34 - (v / top14) * 30;
    const feel = s.checkin.feel, sore = s.checkin.sore || {};
    // A tap redraws the widgets: remember which button had focus so the keyboard does not lose its place.
    const box = q('[data-widgets]'), act = box.contains(document.activeElement) ? document.activeElement : null;
    const back = act && (act.dataset.w ? `[data-w="${act.dataset.w}"]` : act.dataset.feel ? `[data-feel="${act.dataset.feel}"]` : act.dataset.sore ? `button[data-sore="${act.dataset.sore}"]` : null);
    box.innerHTML = `
    <div class="pt-card pt-wg"><p class="pt-wg-t">Streak</p>
      <div style="display:flex;align-items:flex-end;gap:8px"><svg width="40" height="50" viewBox="0 0 48 60" aria-hidden="true"><defs><linearGradient id="pt-fl1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E8634A"/><stop offset="1" stop-color="#FFB34D"/></linearGradient></defs>
        <path class="pt-fl-o" d="M24 58c-12 0-20-8-20-19 0-9 6-14 9-20 1 5 4 8 7 9-1-9 3-18 10-26 0 8 4 13 9 19 4 5 5 10 5 15 0 13-8 22-20 22z" fill="url(#pt-fl1)"/>
        <path class="pt-fl-i" d="M24 56c-6 0-10-4-10-10 0-5 4-8 6-12 1 4 3 5 5 6 0-5 2-9 6-13 0 5 3 8 5 11 1 2 2 5 2 8 0 6-6 10-14 10z" fill="#FFE08A"/></svg>
        <span class="pt-wg-big">${st}<small>days</small></span></div>
      <div class="pt-dots7" role="img" aria-label="Last 7 days">${last.map((d) => `<span><i class="${d.state === 'on' ? 'pt-on' : d.state === 'miss' ? 'pt-miss' : ''}"></i>${D.DAY[D.weekday(d.date)][0]}</span>`).join('')}</div>
      <p class="pt-wg-foot">${st >= 7 ? 'Rest days never break it, and one miss a week is forgiven.' : `${7 - st} more for a week badge. One miss a week is forgiven.`}</p></div>

    <div class="pt-card pt-wg"><p class="pt-wg-t">This week</p><span class="pt-wg-big">${D.weekPct(A, L, t)}<small>%</small></span>
      <svg class="pt-bar7" viewBox="0 0 140 70" style="margin-top:8px" role="img" aria-label="Done per day this week">${bars.map((b, i) => `<rect x="${4 + i * 19.5}" y="6" width="13" height="50" rx="5" fill="var(--surface-2)"/>${b.p ? `<rect class="pt-b" x="${4 + i * 19.5}" y="${6 + 50 * (1 - b.p)}" width="13" height="${50 * b.p}" rx="5" fill="${b.p === 1 ? 'var(--k-habit)' : 'var(--signal)'}" style="animation-delay:${soft ? 0 : i * 60}ms;${soft ? 'animation:none' : ''}"/>` : ''}<text x="${10.5 + i * 19.5}" y="68" font-size="9" text-anchor="middle" font-family="Geist Mono, monospace" font-weight="${b.today ? 700 : 500}" fill="${b.today ? 'var(--signal-ink)' : 'var(--ink-3)'}">${b.name[0]}</text>`).join('')}</svg></div>

    <div class="pt-card pt-wg pt-dark"><p class="pt-wg-t">Sleep</p>${sleep}</div>

    ${wa ? `<div class="pt-card pt-wg" data-water><p class="pt-wg-t">Water</p>
      <div style="display:flex;gap:12px;align-items:center"><svg width="62" height="80" viewBox="0 0 62 80" aria-hidden="true"><defs><clipPath id="pt-glass"><path d="M8 6 h46 l-5 68 a4 4 0 0 1 -4 4 h-28 a4 4 0 0 1 -4 -4z"/></clipPath></defs>
        <g clip-path="url(#pt-glass)"><rect width="62" height="80" fill="#EEF6FB"/>
          <g style="transform:translateY(${wy}px);transition:transform 600ms var(--ease)"><path class="pt-wave pt-w2" d="M0 4 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 V90 H0z" fill="#7CC4EA"/><path class="pt-wave" d="M0 6 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 V90 H0z" fill="#3E9FD6"/>
          ${wp > 0 ? '<circle class="pt-bubble" cx="22" cy="40" r="2" fill="#fff"/><circle class="pt-bubble" cx="38" cy="50" r="1.5" fill="#fff" style="animation-delay:1.2s"/>' : ''}</g></g>
        <path d="M8 6 h46 l-5 68 a4 4 0 0 1 -4 4 h-28 a4 4 0 0 1 -4 -4z" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="M14 14 l3 50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>
        <span class="pt-wg-big">${wv}<small>/ ${Number(wa.target_value)}</small></span></div>
      <div class="pt-wg-btns"><button type="button" data-w="-1" aria-label="One glass less">\u2212</button><button type="button" data-w="1" aria-label="One more glass">+</button></div></div>` : ''}

    <div class="pt-card pt-wg"><p class="pt-wg-t">Next with Nathan</p>
      <svg width="120" height="52" viewBox="0 0 120 52" aria-hidden="true"><g class="pt-glove"><path d="M8 18 q0 -12 16 -12 h18 q14 0 14 14 v8 q0 14 -14 14 h-18 q-16 0 -16 -12z" fill="#E8634A"/><path d="M14 30 q0 6 8 6 h14" fill="none" stroke="#B8432C" stroke-width="2" stroke-linecap="round"/><rect x="2" y="16" width="10" height="20" rx="3" fill="#121416"/><path d="M30 10 q10 0 12 8" stroke="#fff" stroke-width="2" fill="none" opacity=".5" stroke-linecap="round"/></g>
        <g class="pt-impact" stroke="#FFB34D" stroke-width="2.4" stroke-linecap="round"><path d="M78 26 h12 M76 14 l9 -6 M76 38 l9 6"/></g><rect x="96" y="6" width="18" height="40" rx="8" fill="#121416"/><path d="M98 14 h14 M98 38 h14" stroke="#3B3F47" stroke-width="2"/></svg>
      ${nextHtml}</div>

    ${ra ? `<div class="pt-card pt-wg"><p class="pt-wg-t">${esc(cap(D.noun(ra.title)))} this month</p>${odo(month)}
      <svg viewBox="0 0 120 40" style="margin-top:10px" aria-hidden="true"><defs><linearGradient id="pt-sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8634A" stop-opacity=".3"/><stop offset="1" stop-color="#E8634A" stop-opacity="0"/></linearGradient></defs>
        <path d="M${spark.map((v, i) => `${sx(i)} ${sy(v)}`).join(' L')} L${sx(13)} 38 L${sx(0)} 38z" fill="url(#pt-sp)"/><path d="M${spark.map((v, i) => `${sx(i)} ${sy(v)}`).join(' L')}" fill="none" stroke="#E8634A" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${sx(13)}" cy="${sy(spark[13])}" r="3.5" fill="#E8634A" stroke="#fff" stroke-width="1.5"/></svg>
      <p class="pt-wg-foot">Last 14 days</p></div>` : ''}

    <div class="pt-card pt-wg pt-wide"><p class="pt-wg-t">How do you feel today?</p>
      <div class="pt-feel" role="group" aria-label="How do you feel">${FEELS.map((f) => `<button type="button" data-feel="${f[0]}" aria-pressed="${feel === f[0]}" aria-label="${f[1]}">${feelFace(f, feel === f[0])}</button>`).join('')}</div>
      <p class="pt-wg-foot" style="margin-top:8px;min-height:36px">${feel ? `Nathan sees \u201c${FEELS.find((f) => f[0] === feel)[1].toLowerCase()}\u201d and can lighten today if you need it.` : 'One tap. Nathan uses it to adjust your homework.'}</p></div>

    <div class="pt-card pt-wg pt-wide"><p class="pt-wg-t">Anything sore?</p>
      <div class="pt-sore">${bodyFig(sore)}<div class="pt-sore-chips">${SORE.map(([k, n]) => `<button type="button" class="pt-sore-chip" data-sore="${k}" aria-pressed="${!!sore[k]}"><i style="background:${SORE_C[sore[k] || 0]}"></i><span>${n}<small>${SORE_L[sore[k] || 0]}</small></span></button>`).join('')}</div></div>
      <p class="pt-wg-foot" style="margin-top:10px">Tap once for a bit, twice for very. Nathan plans around it.</p></div>

    <div class="pt-card pt-wg pt-wide"><p class="pt-wg-t">Badges</p><div class="pt-medals">
      ${D.badges(A, L, s.submissions, t).map((b, i) => `<div class="pt-medal ${b.on ? '' : 'pt-locked'}">${medal(MEDAL[b.id][0], MEDAL[b.id][1], MEDAL[b.id][2], i)}${esc(b.name)}<span class="pt-muted" style="font-weight:500;${b.on ? 'visibility:hidden' : ''}">locked</span></div>`).join('')}
    </div></div>`;
    if (back) $(back, box)?.focus({ preventScroll: true });
  }
  function setCheckin(patch) {
    const s = S(), before = s.checkin, next = { feel: before.feel ?? null, sore: { ...(before.sore || {}) }, ...patch };
    s.checkin = next; widgets(true);
    ctx.attempt(() => ctx.data.setCheckin(ctx.today, patch), () => { if (s.checkin === next) s.checkin = before; });
  }
  q('[data-widgets]').addEventListener('click', (e) => {
    const wb = e.target.closest('[data-w]');
    if (wb) {
      const a = D.waterAssignment(due()); if (!a) return;
      const cur = ctx.logOf(a) || { done: false, value: 0 }, value = Math.max(0, Math.min(20, Number(cur.value || 0) + Number(wb.dataset.w))), done = value >= Number(a.target_value);
      ctx.setLog(a, { value, done }); ctx.haptic('tick');
      const card = q(`[data-a="${a.id}"]`); if (card) paintCard(card, ctx.logOf(a));
      if (done && !cur.done) ctx.toast('Water: done for today');
      refreshTop();
      return;
    }
    const so = e.target.closest('[data-sore]');
    if (so) {
      const sore = { ...(S().checkin.sore || {}) }, k = so.dataset.sore; sore[k] = ((sore[k] || 0) + 1) % 3; if (!sore[k]) delete sore[k];
      ctx.haptic('tick'); setCheckin({ sore }); return;
    }
    const fb = e.target.closest('[data-feel]');
    if (fb) { ctx.haptic('select'); setCheckin({ feel: fb.dataset.feel }); }
  });

  // The scene is drawn to the hero's real shape, so redraw whenever that shape changes (text wrapping, fonts, rotation).
  if (typeof ResizeObserver === 'function') {
    let last = '', raf = 0;
    new ResizeObserver(entries => {
      const b = entries[0].contentRect, key = `${Math.round(b.width)}x${Math.round(b.height)}`;
      if (key === last || !b.width) return; last = key;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { try { hero(); } catch {} });
    }).observe(root.querySelector('[data-hero-art]'));
  }
  return { draw, hero };
}
