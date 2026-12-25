// Coach portal: focus mode. The client does the homework here instead of only ticking it: a round timer
// (3-minute rounds, 30 seconds of rest) or a plain timer for minutes and seconds, and a tap counter for reps and
// sets. A small animated figure shows the move, a bell marks each change (it can be switched off, and it never
// plays over nothing: only after a tap), and finishing logs the homework as done.
// It is a real <dialog>: focus stays inside it, Esc and the Back button close it, and focus goes back to the Start
// button that opened it. Where the browser can, the card's circle grows into the big ring (a view transition);
// with reduced motion, or without support, it simply appears.
// Haptics answer a finger only: a round that ends on the clock rings the bell and changes the screen, no buzz.
import { $, mmss, TIMED } from '../util.js';
import { openModal } from '../modal.js';

const C = 653.5; // the ring's circumference

// The figures are rigs: head and torso hold still as one piece and each limb is its own path (Mary, 2026-11-13).
function demoFig(a, calm) {
  const t = String(a.title || '').toLowerCase();
  const ez = (n) => `calcMode="spline" keyTimes="${Array.from({ length: n }, (_, i) => (i / (n - 1)).toFixed(3)).join(';')}" keySplines="${Array(n - 1).fill('.4 0 .2 1').join(';')}"`;
  const an = (attr, vals, dur, extra) => (calm ? '' : `<animate attributeName="${attr}" dur="${dur}s" repeatCount="indefinite" values="${vals}" ${extra}/>`);
  const wrap = (inner) => `<svg viewBox="0 0 160 92" fill="none" stroke="#F6EFE6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 88H150" stroke="#3B3F47" stroke-width="3"/>${inner}</svg>`;
  if (/push/.test(t)) return wrap(`<path d="M50 42L140 78">${an('d', 'M50 42L140 78;M50 64L140 78;M50 42L140 78', 2.4, ez(3))}</path>
    <path d="M50 42L50 60L50 82" stroke="#FF8A6B">${an('d', 'M50 42L50 60L50 82;M50 64L70 60L50 82;M50 42L50 60L50 82', 2.4, ez(3))}</path>
    <circle cx="37" cy="33" r="9" fill="#F6EFE6" stroke="none">${an('cy', '33;57;33', 2.4, ez(3))}</circle>`);
  const kc = 'keyTimes="0;.5;.62;.8;1"', kj = 'keyTimes="0;.12;.3;1"';
  if (/shadow|box|jab|punch/.test(t)) return wrap(`<path d="M72 58L58 84M72 58L90 84"/><path d="M70 30L72 58"/><circle cx="70" cy="17" r="9" fill="#F6EFE6" stroke="none"/>
    <path d="M70 34L82 44L78 31" stroke="#A9A39B">${an('d', 'M70 34L82 44L78 31;M70 34L82 44L78 31;M70 34L92 35L114 34;M70 34L82 44L78 31;M70 34L82 44L78 31', 1.8, kc)}</path>
    <circle cx="78" cy="31" r="6.5" fill="#B8432C" stroke="none">${an('cx', '78;78;116;78;78', 1.8, kc)}${an('cy', '31;31;34;31;31', 1.8, kc)}</circle>
    <path d="M70 34L86 42L86 28">${an('d', 'M70 34L86 42L86 28;M70 34L94 33L118 32;M70 34L86 42L86 28;M70 34L86 42L86 28', 1.8, kj)}</path>
    <circle cx="86" cy="28" r="6.5" fill="#FF8A6B" stroke="none">${an('cx', '86;120;86;86', 1.8, kj)}${an('cy', '28;32;28;28', 1.8, kj)}</circle>`);
  if (/hip|squat|flow|mobil|stretch/.test(t)) return wrap(`<path d="M80 50L80 68L80 86">${an('d', 'M80 50L80 68L80 86;M64 70L94 66L82 86;M80 50L80 68L80 86', 3.2, ez(3))}</path>
    <path d="M80 24L80 50">${an('d', 'M80 24L80 50;M76 42L64 70;M80 24L80 50', 3.2, ez(3))}</path>
    <path d="M80 28L86 48" stroke="#C9B8FF">${an('d', 'M80 28L86 48;M76 45L102 48;M80 28L86 48', 3.2, ez(3))}</path>
    <circle cx="80" cy="13" r="9" fill="#F6EFE6" stroke="none">${an('cy', '13;31;13', 3.2, ez(3))}${an('cx', '80;78;80', 3.2, ez(3))}</circle>`);
  return '';
}

export function mount(root, ctx) {
  const dlg = document.createElement('dialog');
  dlg.className = 'pt-focus'; dlg.setAttribute('aria-labelledby', 'pt-fo-h');
  dlg.innerHTML = `
    <div class="pt-fo-zone" data-fo-zone aria-hidden="true"><span>Tap anywhere down here</span></div>
    <button type="button" class="pt-fo-x" data-fo-x aria-label="Close">&times;</button>
    <button type="button" class="pt-fo-snd" data-fo-snd aria-pressed="true"></button>
    <span class="pt-fo-prev" data-fo-prev hidden>Preview</span>
    <div class="pt-fo-text">
      <p class="pt-kick" data-fo-k></p>
      <h2 class="pt-h2" id="pt-fo-h" data-fo-h></h2>
      <p class="pt-fo-d" data-fo-d></p>
      <div class="pt-fo-demo" data-fo-demo aria-hidden="true"></div>
    </div>
    <button type="button" class="pt-fo-ring" data-fo-tap aria-label="Count a rep">
      <svg viewBox="0 0 240 240" aria-hidden="true"><circle class="pt-bg" cx="120" cy="120" r="104"/><circle class="pt-fg" data-fo-fg cx="120" cy="120" r="104" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
      <span class="pt-fo-n" data-fo-n>0</span><span class="pt-fo-u" data-fo-u></span>
    </button>
    <div class="pt-fo-foot">
      <div class="pt-fo-btns"><button type="button" class="pt-btn pt-ghost pt-fo-minus" data-fo-minus aria-label="Take one back" disabled>\u22121</button><button type="button" class="pt-btn pt-ghost" data-fo-skip>Next round</button><button type="button" class="pt-btn pt-sig" data-fo-main>Start</button></div>
      <p class="pt-fo-hint" data-fo-hint></p>
    </div>
    <p class="sr" role="status" data-fo-say></p>`;
  root.appendChild(dlg);
  const q = (s) => $(s, dlg);
  const F = {};
  const say = (m) => { q('[data-fo-say]').textContent = m; };

  /* ---------- The bell ---------- */
  let actx;
  function beep(n) {
    if (!ctx.ui.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < n; i++) { const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * .22; o.frequency.value = n === 1 ? 660 : 880; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.12, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + .18); o.start(t0); o.stop(t0 + .2); }
    } catch { /* no sound on this device */ }
  }
  function paintSnd() {
    const b = q('[data-fo-snd]'), on = ctx.ui.sound; b.setAttribute('aria-pressed', String(on));
    b.innerHTML = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8z"/>${on ? '<path d="M13.5 7.5a3.5 3.5 0 0 1 0 5M15.5 5a7 7 0 0 1 0 10"/>' : '<path d="m13.5 8 4 4M17.5 8l-4 4"/>'}</svg>${on ? 'Bell: on' : 'Bell: off'}`;
  }
  q('[data-fo-snd]').addEventListener('click', () => { ctx.ui.sound = !ctx.ui.sound; paintSnd(); ctx.haptic('tap'); if (ctx.ui.sound) beep(1); });

  /* ---------- Open, paint, run ---------- */
  // The card's circle and title travel to the ring and the heading. Names are set only for the trip.
  const canMorph = () => typeof document.startViewTransition === 'function' && !ctx.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tag = (el, name) => { if (el) el.style.viewTransitionName = name; };
  function morph(card, change, into) {
    const circle = card && $('.pt-check', card), title = card && $('.pt-h3', card);
    if (!card || !card.isConnected || !canMorph()) { change(); return; }
    const from = into ? [circle, title] : [q('[data-fo-tap]'), q('[data-fo-h]')], to = into ? [q('[data-fo-tap]'), q('[data-fo-h]')] : [circle, title];
    tag(from[0], 'pt-fo-ring'); tag(from[1], 'pt-fo-title');
    let t;
    try { t = document.startViewTransition(() => { tag(from[0], ''); tag(from[1], ''); change(); tag(to[0], 'pt-fo-ring'); tag(to[1], 'pt-fo-title'); }); } catch { tag(from[0], ''); tag(from[1], ''); change(); return; }
    const clear = () => [...from, ...to].forEach((el) => tag(el, ''));
    t.finished.then(clear, clear);
  }
  function open(a, { opener = document.activeElement, card = null } = {}) {
    const tv = Number(a.target_value || 0);
    Object.assign(F, { a, tv, timed: TIMED.includes(a.target_unit), i: 0, run: false, count: 0, left: 0, segs: null, card, lastTap: 0 });
    if (F.timed) {
      F.segs = a.target_unit === 'rounds' ? Array.from({ length: tv * 2 - 1 }, (_, i) => (i % 2 ? { t: 'Rest', s: 30, rest: true } : { t: `Round ${i / 2 + 1} of ${tv}`, s: 180 }))
        : [{ t: `${tv} ${a.target_unit}`, s: a.target_unit === 'minutes' ? tv * 60 : tv }];
      F.left = F.segs[0].s;
    }
    q('[data-fo-h]').textContent = a.title; q('[data-fo-d]').textContent = a.detail || '';
    // The timer's button never exists on a counter, and the counter's never on a timer.
    q('[data-fo-skip]').hidden = !F.timed; q('[data-fo-minus]').hidden = F.timed; q('[data-fo-zone]').hidden = F.timed;
    q('[data-fo-skip]').textContent = a.target_unit === 'rounds' ? 'Next round' : 'Finish early';
    dlg.classList.toggle('pt-counter', !F.timed);
    q('[data-fo-demo]').innerHTML = demoFig(a, ctx.calm); q('[data-fo-prev]').hidden = !ctx.demo;
    paintSnd(); paint(); say('');
    if (dlg.open) return;
    morph(card, () => { openModal(dlg, { opener }); q('[data-fo-main]').focus(); }, true);
    try { navigator.wakeLock?.request('screen').then((w) => { F.wake = w; }).catch(() => {}); } catch { /* the screen may dim */ }
  }
  function paint() {
    const fg = q('[data-fo-fg]'), main = q('[data-fo-main]'), tap = q('[data-fo-tap]');
    if (F.timed) {
      const sg = F.segs[F.i];
      q('[data-fo-k]').textContent = sg.t; q('[data-fo-n]').textContent = mmss(F.left); q('[data-fo-u]').textContent = sg.rest ? 'breathe' : F.run ? 'go' : 'ready';
      fg.style.strokeDashoffset = C * (F.left / sg.s); fg.style.stroke = sg.rest ? '#7CC4EA' : '#FF8A6B';
      main.disabled = false; main.textContent = F.run ? 'Pause' : F.left < sg.s || F.i ? 'Resume' : 'Start';
      tap.setAttribute('aria-label', F.run ? 'Pause the timer' : 'Start the timer');
      q('[data-fo-hint]').textContent = F.a.target_unit === 'rounds' ? '3-minute rounds with 30 seconds of rest between.' : 'Tap the circle to pause.';
    } else {
      const unit = F.a.target_unit === 'reps' ? (F.count === 1 ? 'rep' : 'reps') : (F.count === 1 ? String(F.a.target_unit).replace(/s$/, '') : F.a.target_unit);
      q('[data-fo-k]').textContent = `Goal: ${F.tv} ${F.a.target_unit}`; q('[data-fo-n]').textContent = F.count; q('[data-fo-u]').textContent = F.count >= F.tv ? `That's ${F.count}` : 'tap once per rep';
      fg.style.strokeDashoffset = C * (1 - Math.min(1, F.count / (F.tv || 1))); fg.style.stroke = F.count >= F.tv ? '#3CC9A7' : '#FF8A6B';
      main.disabled = !F.count; main.textContent = F.count ? `Log ${F.count} ${unit}` : 'Log';
      q('[data-fo-minus]').disabled = !F.count;
      tap.setAttribute('aria-label', `Count a rep. ${F.count} of ${F.tv}.`);
      q('[data-fo-hint]').textContent = /push/i.test(F.a.title) ? 'Put the phone under your chest. Tap it with your nose each rep.' : 'Tap the circle, or anywhere on the lower part of the screen.';
    }
  }
  // byTap: the client pressed "Next round". A round that ends on the clock gets the bell and the screen, no haptic.
  function nextSeg(byTap) {
    if (!F.timed) return;
    const last = F.i >= F.segs.length - 1;
    if (byTap) ctx.haptic('select');
    beep(last ? 3 : 2);
    if (last) return finish(F.tv, byTap);
    F.i++; F.left = F.segs[F.i].s; F.end = Date.now() + F.left * 1000; paint(); say(F.segs[F.i].t);
  }
  function run(on) {
    F.run = on; if (on) beep(1);
    clearInterval(F.tick);
    if (on) { F.end = Date.now() + F.left * 1000; F.tick = setInterval(() => { F.left = Math.max(0, (F.end - Date.now()) / 1000); if (F.left <= 0) nextSeg(false); else paint(); }, 200); }
    paint();
  }
  function rep(n) {
    if (F.timed) return;
    F.count = Math.max(0, F.count + n);
    if (n > 0) ctx.haptic(F.count === F.tv ? 'done' : 'tick'); else ctx.haptic('tap');
    paint();
    if (n < 0) say(`${F.count} of ${F.tv}`); else if (F.count === F.tv) say(`That's ${F.count}. Goal reached.`); else if (F.count % 5 === 0) say(`${F.count} of ${F.tv}`);
  }
  function stop() { clearInterval(F.tick); F.run = false; try { F.wake?.release(); } catch { /* already released */ } F.wake = null; }
  // Every way out goes through here, so the ring can shrink back into the card it came from.
  function shut() { if (!dlg.open) return; const card = F.card && F.card.isConnected ? F.card : null; morph(card, () => dlg.close(), false); }
  function finish(value, byTap) {
    const a = F.a;
    stop(); if (dlg.open) dlg.close();
    ctx.logFocus(a, value, byTap);
  }
  dlg.addEventListener('close', stop); // Esc, Back, the close button and finishing all end here
  dlg.addEventListener('cancel', (e) => { if (canMorph() && F.card?.isConnected) { e.preventDefault(); shut(); } });
  q('[data-fo-x]').addEventListener('click', shut);
  q('[data-fo-skip]').addEventListener('click', () => nextSeg(true));
  q('[data-fo-minus]').addEventListener('click', () => rep(-1));
  q('[data-fo-main]').addEventListener('click', () => (F.timed ? run(!F.run) : finish(F.count, true)));
  q('[data-fo-tap]').addEventListener('click', () => { if (F.timed) return run(!F.run); F.lastTap = performance.now(); rep(1); });
  // The lower part of the screen counts a rep too: a nose is not precise. Buttons keep their own job, and a
  // second touch inside 120ms (chin, then nose) is one rep.
  dlg.addEventListener('click', (e) => {
    if (F.timed || !dlg.open || e.target.closest('button, a, input')) return;
    if (e.clientY < innerHeight * 0.4 || performance.now() - F.lastTap < 120) return;
    F.lastTap = performance.now(); rep(1);
  });

  ctx.openFocus = open;
  return { open };
}
