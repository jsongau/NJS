// Offer agent page, deep set: the last day, the relay, the fit check. Nothing here is stored or sent.
const ON = 'axd-offer-on';
const PAGE = {
  open: ['Open', 'Spring class sign-up week', 'Ends today at 8:00 pm', 'Sign up for a class'],
  moved: ['Open. Date moved', 'Spring class sign-up week', 'Ends Tuesday at 8:00 pm', 'Sign up for a class'],
  shut: ['Closed', 'Sign-up week has ended', 'It closed Sunday at 8:00 pm. It does not restart.', 'See regular classes'],
};

export function mount(root, { calm } = {}) {
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const press = (list, hit) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === hit)));
  const show = (list, hit) => list.forEach((p) => p.classList.toggle(ON, p === hit));
  const pad = (n) => String(n).padStart(2, '0');

  // 1. The last day
  const box = $('.axd-offer-box');
  if (box) {
    const rng = $('[data-axd-t]', box), moms = $$('.axd-offer-m', box), pv = $('[data-axd-pv]', box);
    const clock = $('[data-axd-clock]', box), nums = $$('[data-axd-n]', box), picks = $$('[data-axd-d]', box);
    const ats = [...new Set(moms.map((m) => +m.dataset.at))];
    const inn = $('.axd-offer-in', box);
    const ticks = ats.map((a) => { const i = document.createElement('i'); i.style.left = a / 14.4 + '%'; inn.appendChild(i); return i; });
    let moved = false;
    const fmt = (t) => { const h = Math.floor(t / 60); return ((h + 11) % 12 + 1) + ':' + pad(t % 60) + (h < 12 ? ' am' : ' pm'); };
    const paint = () => {
      const t = +rng.value; let cur = moms[0];
      moms.forEach((m) => { const v = m.dataset.v; if ((!v || v === (moved ? 'm' : 'k')) && +m.dataset.at <= t) cur = m; });
      show(moms, cur);
      clock.textContent = fmt(t);
      rng.setAttribute('aria-valuetext', fmt(t) + '. ' + $('h3', cur).textContent);
      ticks.forEach((i, n) => i.classList.toggle('axd-offer-past', ats[n] <= t));
      const s = moved && t >= 860 ? 'moved' : t >= 1200 ? 'shut' : 'open';
      const left = s === 'shut' ? 0 : (s === 'moved' ? 2880 : 0) + 1200 - t;
      nums[0].textContent = Math.floor(left / 1440);
      nums[1].textContent = pad(Math.floor(left % 1440 / 60));
      nums[2].textContent = pad(left % 60);
      if (pv.dataset.s !== s) {
        pv.dataset.s = s;
        ['tag', 'ph', 'end', 'fb'].forEach((k, n) => { $('[data-axd-' + k + ']', pv).textContent = PAGE[s][n]; });
      }
      box.toggleAttribute('data-moved', moved);
    };
    const jump = (dir) => {
      const t = +rng.value;
      const to = dir > 0 ? ats.find((a) => a > t) : [...ats].reverse().find((a) => a < t);
      if (to !== undefined) { rng.value = to; paint(); }
    };
    rng.addEventListener('input', paint);
    $('[data-axd-prev]', box).addEventListener('click', () => jump(-1));
    $('[data-axd-next]', box).addEventListener('click', () => jump(1));
    picks.forEach((b) => b.addEventListener('click', () => {
      moved = b.dataset.axdD === 'm'; press(picks, b);
      if (+rng.value < 860) rng.value = 860;
      paint();
    }));
    paint();
  }

  // 2. The relay
  const rel = $('.axd-offer-relay');
  if (rel) {
    const steps = $$('[data-axd-s]', rel), lanes = $$('.axd-offer-lanes li', rel), panes = $$('.axd-offer-hp', rel);
    const nx = $('[data-axd-nx]', rel), track = $('.axd-offer-track', rel);
    let at = 0;
    const go = (n) => {
      at = n; track.style.setProperty('--axd-offer-i', n);
      press(steps, steps[n]); show(lanes, lanes[n]); show(panes, panes[n]);
      nx.textContent = n === steps.length - 1 ? 'Start again' : 'Pass it on';
    };
    steps.forEach((b, n) => b.addEventListener('click', () => go(n)));
    nx.addEventListener('click', () => go((at + 1) % steps.length));
  }

  // 3. The fit check
  const quiz = $('.axd-offer-quiz');
  if (quiz) {
    const btns = $$('[data-axd-q]', quiz), outs = $$('.axd-offer-v', quiz);
    let ans = [null, null, null, null];
    const verdict = () => {
      if (ans.includes(null)) return 'wait';
      if (!ans[0]) return 'date';
      if (!ans[1]) return 'loop';
      if (!ans[2]) return 'list';
      if (!ans[3]) return 'pay';
      return 'first';
    };
    const paint = () => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(ans[+b.dataset.axdQ] === +b.dataset.a)));
      const v = verdict(); show(outs, outs.find((o) => o.dataset.v === v));
    };
    btns.forEach((b) => b.addEventListener('click', () => { ans[+b.dataset.axdQ] = +b.dataset.a; paint(); }));
    $('[data-axd-clr]', quiz).addEventListener('click', () => { ans = [null, null, null, null]; paint(); btns[0].focus({ preventScroll: true }); });
  }

  if (calm) root.querySelectorAll('.axd-offer-peb').forEach((e) => { e.style.transition = 'none'; });
}
