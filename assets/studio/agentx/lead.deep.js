// Lead agent page: the deep set. Nothing here is stored or sent.
const NS = 'http://www.w3.org/2000/svg';
const QUIET = [540, 1200]; // minutes after Tuesday noon: 9:00 pm to 8:00 am

export function mount(root, { calm } = {}) {
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const mark = (list, i) => list.forEach((el, k) => el.classList.toggle('axd-lead-cur', k === i));

  // 1. A day with it: a 24-hour dial, noon at the top.
  const box = $('.axd-lead-box');
  if (box) {
    const ms = $$('.axd-lead-moments > li', box);
    const ts = ms.map((m) => +m.dataset.t);
    const range = $('[data-range]', box);
    const hand = $('[data-hand]', box);
    const dial = $('[data-dial]', box);
    const [back, next] = [$('[data-go="-1"]', box), $('[data-go="1"]', box)];
    const out = (k) => $('[data-o="' + k + '"]', box);
    const dots = ts.map((t) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', 100); c.setAttribute('cy', 24); c.setAttribute('r', 4);
      c.style.transform = 'rotate(' + t / 4 + 'deg)';
      $('[data-dots]', box).append(c);
      return c;
    });
    const clock = (t) => {
      const m = (720 + t) % 1440, h = Math.floor(m / 60);
      return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
    };
    let now = 0;
    const at = () => ts.reduce((a, x, k) => (x <= now ? k : a), 0);
    const set = (t, sweep) => {
      now = Math.max(0, Math.min(1435, Math.round(t / 5) * 5));
      const i = at(), quiet = now >= QUIET[0] && now < QUIET[1], day = now < 720 ? 'Tuesday' : 'Wednesday';
      box.classList.toggle('axd-lead-sweep', !!sweep && !calm);
      box.classList.toggle('axd-lead-night', quiet);
      hand.style.transform = 'rotate(' + now / 4 + 'deg)';
      range.value = now;
      range.setAttribute('aria-valuetext', clock(now) + ' ' + day + (quiet ? ', texts wait' : ', texts go out'));
      out('time').textContent = clock(now);
      out('day').textContent = day;
      out('mode').textContent = quiet ? 'Texts wait' : 'Texts go out';
      out('n').textContent = 'Moment ' + (i + 1) + ' of ' + ts.length;
      mark(ms, i);
      dots.forEach((d, k) => d.classList.toggle('axd-lead-done', k <= i));
      back.setAttribute('aria-disabled', String(now === 0));
      next.setAttribute('aria-disabled', String(i === ts.length - 1));
    };
    box.classList.add('axd-lead-on');
    range.addEventListener('input', () => set(+range.value));
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) {
        const i = at(), go = +b.dataset.go;
        if (!go) set(0, true);
        else if (go > 0) { if (i < ts.length - 1) set(ts[i + 1], true); }
        else set(now > ts[i] ? ts[i] : ts[Math.max(0, i - 1)], true);
        return;
      }
      if (!e.target.closest('[data-dial]')) return;
      const r = dial.getBoundingClientRect();
      const deg = Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI;
      set(((deg + 360) % 360) * 4, true);
    });
    set(0);
  }

  // 2. Working with the others: one case walked across four lanes.
  const rl = $('.axd-lead-rbox');
  if (rl) {
    const legs = $$('.axd-lead-legs > li', rl);
    const lane = legs.map((l) => +l.dataset.l), n = legs.length;
    const names = $$('.axd-lead-names li', rl), nums = $$('[data-s]', rl);
    const grid = $('[data-grid]', rl), tok = $('[data-tok]', rl), band = $('[data-band]', rl), nxt = $('[data-next]', rl);
    const x = (i) => (i + .5) / n * 100, y = (i) => (lane[i] + .5) / names.length * 100;
    const lines = [], nodes = [];
    legs.forEach((_, i) => {
      if (i) {
        const l = document.createElementNS(NS, 'line');
        [['x1', i - .5], ['y1', lane[i - 1] + .5], ['x2', i + .5], ['y2', lane[i] + .5]].forEach(([k, v]) => l.setAttribute(k, v));
        $('svg', grid).append(l); lines.push(l);
      }
      const d = document.createElement('span');
      d.className = 'axd-lead-node'; d.style.left = x(i) + '%'; d.style.top = y(i) + '%';
      grid.insertBefore(d, tok); nodes.push(d);
    });
    let cur = 0;
    const go = (i) => {
      cur = i;
      mark(legs, i);
      names.forEach((el, k) => el.classList.toggle('axd-lead-cur', k === lane[i]));
      nums.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      nodes.forEach((d, k) => d.classList.toggle('axd-lead-done', k <= i));
      lines.forEach((l, k) => l.classList.toggle('axd-lead-done', k < i));
      tok.style.transform = 'translate(' + x(i) + '%,' + y(i) + '%)';
      band.style.transform = 'translateY(' + lane[i] * 100 + '%)';
      nxt.textContent = i === n - 1 ? 'Start the case again' : 'Next hand-off';
    };
    rl.classList.add('axd-lead-on');
    if (calm) tok.style.transition = band.style.transition = 'none';
    nums.forEach((b) => b.addEventListener('click', () => go(+b.dataset.s)));
    nxt.addEventListener('click', () => go((cur + 1) % n));
    go(0);
  }

  // 3. Is it right for you: five answers, one of three verdicts.
  const fit = $('.axd-lead-fbox');
  if (fit) {
    const btns = $$('[data-q]', fit), panes = $$('[data-v]', fit), verdict = $('.axd-lead-verdict', fit);
    const total = btns.length / 2, LV = { door: 0, words: 0, regulars: 1, cal: 1, fast: 1, go: 2 };
    let ans = {};
    const read = () => {
      const left = total - Object.keys(ans).length;
      let v = 'none';
      if (!left) {
        v = ans[0] === 'n' ? 'door' : ans[2] === 'n' ? 'words' : ans[4] === 'y' ? 'regulars'
          : ans[3] === 'n' ? 'cal' : ans[1] === 'n' ? 'fast' : 'go';
      }
      btns.forEach((b) => b.setAttribute('aria-pressed', String(ans[b.dataset.q] === b.dataset.a)));
      mark(panes, panes.findIndex((p) => p.dataset.v === v));
      verdict.dataset.lv = v in LV ? LV[v] : -1;
      $('[data-o="left"]', fit).textContent = left === total ? 'Answer all five and the verdict shows here.'
        : left + (left === 1 ? ' question' : ' questions') + ' to go. Nothing is saved.';
    };
    fit.classList.add('axd-lead-on');
    btns.forEach((b) => b.addEventListener('click', () => { ans[b.dataset.q] = b.dataset.a; read(); }));
    $('[data-clear]', fit).addEventListener('click', () => { ans = {}; read(); });
    read();
  }
}
