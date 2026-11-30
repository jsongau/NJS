// Watchdog page widgets: the nightly check, the morning note tabs, the drift picker. Everything is scripted and made up.
import { haptic } from '../haptics.js';
const P = 'ax-watchdog-';
const ST = { wait: 'Waiting', read: 'Reading', clear: 'All clear', flag: 'One thing to look at' };

export function mount(root, { calm } = {}) {
  const still = !!calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (s, r = root) => r.querySelector('.' + P + s);
  const $$ = (s, r = root) => [...r.querySelectorAll('.' + P + s)];
  const on = (el, yes) => el.classList.toggle(P + 'on', yes);

  // 1. Run last night's check
  const box = $('box');
  if (box) {
    const rows = $$('row', box), beam = $('beam', box), run = $('run', box), msg = $('msg', box), idle = $('idle', box);
    const finds = $$('f', box), openB = $('open', box), ok = $('ok', box), no = $('no', box), back = $('back', box);
    const again = $('again', box), res = $('res', box), you = $('you', box);
    let night = -1, cur = null, timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const state = (s) => { box.dataset.state = s; };
    const show = (el) => [idle, ...finds].forEach((p) => on(p, p === el));
    const setRow = (r, s) => { r.dataset.s = s; $('st', r).textContent = ST[s]; };
    const say = (t) => { res.textContent = t; };
    const focus = (el) => { try { el.focus({ preventScroll: true }); } catch (e) { /* older browsers */ } };

    const finish = () => {
      const a = +cur.dataset.agent;
      rows.forEach((r, i) => setRow(r, i === a ? 'flag' : 'clear'));
      run.disabled = false; run.textContent = 'Run another night';
      if (!still) haptic('done');
      if (a < 0) {
        state('quiet'); show(cur); back.disabled = true;
        say('A quiet night. Nothing was found and nothing was changed.');
      } else {
        state('ready');
        msg.textContent = 'Check finished. Three agents are all clear. The ' + rows[a].querySelector('b').textContent + ' has one thing to look at.';
        say('Waiting for you. Nothing has changed.');
      }
    };
    const start = () => {
      timers.forEach(clearTimeout); timers = [];
      night += 1; cur = finds[night % finds.length];
      rows.forEach((r) => setRow(r, 'wait'));
      show(idle); state('scan'); you.textContent = 'Nothing yet';
      run.disabled = true; run.textContent = 'Checking';
      msg.textContent = 'Reading what each agent said and did yesterday.';
      say('Nothing has changed.');
      if (still) { finish(); return; }
      const a = +cur.dataset.agent, step = 950;
      rows.forEach((r, i) => {
        later(() => { beam.style.transform = 'translateY(' + r.offsetTop + 'px)'; setRow(r, 'read'); }, i * step);
        later(() => setRow(r, i === a ? 'flag' : 'clear'), i * step + step - 120);
      });
      later(finish, rows.length * step);
    };

    box.classList.add(P + 'js');
    rows.forEach((r) => setRow(r, 'wait'));
    show(idle); state('idle');
    run.addEventListener('click', start);
    again.addEventListener('click', () => { start(); focus(run); });
    openB.addEventListener('click', () => { show(cur); state('open'); focus(cur.querySelector('h3')); });
    ok.addEventListener('click', () => {
      state('done'); back.disabled = false; you.textContent = 'One fix, approved';
      say(cur.dataset.ok + ' The old wording stays in the log.'); focus(back);
    });
    no.addEventListener('click', () => {
      state('done'); back.disabled = true; you.textContent = 'Nothing';
      say('Not now. Nothing changed. It stays in your note until you decide.'); focus(again);
    });
    back.addEventListener('click', () => {
      back.disabled = true; you.textContent = 'Nothing. Fix put back';
      say('Put back. The old wording is live again. Both steps are in the log.'); focus(again);
    });
  }

  // 2 and 3. A row of pressed buttons that swaps stacked panes in one grid cell.
  const tabs = (btns, panes, after) => btns.forEach((b, i) => b.addEventListener('click', () => {
    btns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
    panes.forEach((p, j) => on(p, i === j));
    if (after) after(b);
  }));
  const tb = $('tabs');
  if (tb) tabs([...tb.querySelectorAll('button')], $$('note'));
  const db = $('dbtns');
  if (db) {
    const srcs = [...root.querySelectorAll('.' + P + 'srcs li')];
    tabs([...db.querySelectorAll('button')], $$('ex'), (b) => {
      const hit = b.dataset.src.split(' ');
      srcs.forEach((li) => li.classList.toggle(P + 'hit', hit.includes(li.dataset.k)));
    });
  }
}
