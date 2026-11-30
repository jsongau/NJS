// Review agent, deep set. Nothing here is stored or sent: no fetch, no storage, no events.
const ON = 'axd-reviews-on';
const $ = (el, s) => el.querySelector(s);
const $$ = (el, s) => [...el.querySelectorAll(s)];

// Hours on the clock to a point on the arc: 6 am left, noon top, 6 pm right, midnight below.
function at(t) {
  const a = Math.PI * (t - 6) / 12;
  const s = Math.sin(a);
  return [200 - 170 * Math.cos(a), 130 - (s >= 0 ? 100 : 80) * s];
}

function show(list, i) {
  list.forEach((el, n) => el.classList.toggle(ON, n === i));
}

function day(sec, calm) {
  const moms = $$(sec, '.axd-reviews-mom');
  const pins = $$(sec, '.axd-reviews-pins circle');
  const orb = $(sec, '[data-orb]');
  const sun = $(sec, '[data-sun]');
  const moon = $(sec, '[data-moon]');
  const range = $(sec, '[data-range]');
  const prev = $(sec, '[data-prev]');
  const next = $(sec, '[data-next]');
  const times = moms.map((m) => +m.dataset.t);
  let cur = 0;
  let pos = times[0];
  let raf = 0;

  const place = (t) => {
    const [x, y] = at(t);
    orb.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    const up = y <= 130;
    sun.style.opacity = up ? 1 : 0;
    moon.style.opacity = up ? 0 : 1;
  };

  const go = (i) => {
    i = Math.max(0, Math.min(moms.length - 1, i));
    cur = i;
    show(moms, i);
    pins.forEach((p, n) => p.classList.toggle('axd-reviews-done', n <= i));
    range.value = i;
    range.setAttribute('aria-valuetext', $(moms[i], 'b').textContent);
    prev.disabled = i === 0;
    next.disabled = i === moms.length - 1;
    cancelAnimationFrame(raf);
    const from = pos;
    const to = times[i];
    if (calm || from === to) { pos = to; place(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 520);
      const e = 1 - Math.pow(1 - k, 3);
      pos = from + (to - from) * e;
      place(pos);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  range.addEventListener('input', () => go(+range.value));
  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  go(0);
}

function team(sec) {
  const steps = $$(sec, '.axd-reviews-st');
  const cells = $$(sec, '.axd-reviews-trk [data-s]');
  const back = $(sec, '[data-back]');
  const fwd = $(sec, '[data-fwd]');
  const count = $(sec, '[data-count]');
  let cur = 0;

  const go = (i) => {
    cur = i;
    show(steps, i);
    cells.forEach((c) => {
      const s = +c.dataset.s - 1;
      c.classList.toggle('axd-reviews-was', s < i);
      c.classList.toggle('axd-reviews-now', s === i);
      c.classList.toggle('axd-reviews-next', s > i);
    });
    back.disabled = i === 0;
    fwd.textContent = i === steps.length - 1 ? 'Start again' : 'Next step';
    count.textContent = `Step ${i + 1} of ${steps.length}`;
  };

  back.addEventListener('click', () => go(Math.max(0, cur - 1)));
  fwd.addEventListener('click', () => go(cur === steps.length - 1 ? 0 : cur + 1));
  go(0);
}

function fit(sec) {
  const qs = $$(sec, '.axd-reviews-qs li');
  const vs = $$(sec, '.axd-reviews-v');
  const left = $(sec, '[data-left]');
  const clear = $(sec, '[data-clear]');
  const ans = {};
  // The answer that blocks, in the order the verdict checks them.
  const BAD = [['rec', 'n'], ['con', 'n'], ['gbp', 'n'], ['miss', 'y'], ['read', 'n']];

  const verdict = () => {
    const done = qs.filter((q) => ans[q.dataset.q]).length;
    let v = 'none';
    if (done === qs.length) {
      const hit = BAD.find(([q, a]) => ans[q] === a);
      v = hit ? hit[0] : 'good';
    }
    const n = qs.length - done;
    left.textContent = n === qs.length ? 'Answer all five to see where it lands.' : `${n} more to answer.`;
    show(vs, vs.findIndex((el) => el.dataset.v === v));
    clear.disabled = done === 0;
  };

  qs.forEach((q) => {
    // The answer buttons are built here: without script there is nothing for them to do.
    const box = document.createElement('span');
    box.innerHTML = '<button type="button" aria-pressed="false" data-a="y">Yes</button><button type="button" aria-pressed="false" data-a="n">No</button>';
    q.appendChild(box);
    const btns = $$(q, 'button');
    btns.forEach((b) => b.addEventListener('click', () => {
      ans[q.dataset.q] = b.dataset.a;
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      verdict();
    }));
  });
  clear.addEventListener('click', () => {
    Object.keys(ans).forEach((k) => delete ans[k]);
    $$(sec, '.axd-reviews-qs button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    verdict();
  });
  verdict();
}

export function mount(root, { calm } = {}) {
  const quiet = calm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const run = (sel, fn) => {
    const sec = $(root, sel);
    if (!sec) return;
    sec.classList.add('axd-reviews-js');
    fn(sec, quiet);
  };
  run('.axd-reviews-day', day);
  run('.axd-reviews-team', team);
  run('.axd-reviews-fit', fit);
}
