// Store agent page, deep set: a day on the belt, the relay with other agents, the fit check.
// Everything is scripted and made up. Nothing the visitor taps is stored or sent.
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
const show = (stack, i) => [...stack.children].forEach((c, k) => c.classList.toggle('axd-store-on', k === i));

// A row of buttons, a stack of panes, and Earlier / Later. `after(i)` paints anything extra.
function stepper(box, picks, after) {
  const stack = $(box, '.axd-store-stack');
  const prev = $(box, '[data-axd-store-prev]');
  const next = $(box, '[data-axd-store-next]');
  const count = $(box, '[data-axd-store-count]');
  const last = picks.length - 1;
  let at = 0;
  const go = (i) => {
    at = Math.max(0, Math.min(last, i));
    picks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === at)));
    show(stack, at);
    prev.disabled = at === 0;
    next.disabled = at === last;
    count.textContent = (at + 1) + ' of ' + picks.length;
    if (after) after(at);
  };
  picks.forEach((b, k) => b.addEventListener('click', () => go(k)));
  prev.addEventListener('click', () => go(at - 1));
  next.addEventListener('click', () => go(at + 1));
  go(0);
}

function mountDay(box) {
  const lamp = $(box, '.axd-store-lamp');
  stepper(box, $$(box, '.axd-store-box'), (i) => lamp.style.setProperty('--i', i));
}

function mountRelay(box) {
  const nodes = $$(box, '.axd-store-node');
  const lanes = $$(box, '.axd-store-lane');
  stepper(box, nodes, (i) => {
    nodes.forEach((n, k) => n.classList.toggle('axd-store-done', k < i));
    lanes.forEach((l) => l.classList.toggle('axd-store-live', l.contains(nodes[i])));
  });
}

// Verdict panes in the markup: 0 none, 1 good first, 2 later (quiet), 3 later (pages), 4 no Shopify, 5 wants refunds done.
function mountFit(box) {
  const rows = $$(box, '.axd-store-quiz li');
  const stack = $(box, '.axd-store-verdict .axd-store-stack');
  const card = $(box, '.axd-store-verdict');
  const left = $(box, '[data-axd-store-left]');
  const ans = rows.map(() => null);
  const paint = () => {
    const done = ans.filter((a) => a !== null).length;
    left.textContent = done + ' of ' + ans.length + ' answered';
    let v = 0;
    if (ans[0] === 0) v = 4; // no Shopify store settles it at once
    else if (done === ans.length) {
      if (ans[4] === 0) v = 5;
      else if (ans[1] === 0 && ans[2] === 0) v = 2;
      else if (ans[3] === 0) v = 3;
      else v = 1;
    }
    show(stack, v);
    card.dataset.v = ['none', 'good', 'later', 'later', 'no', 'no'][v];
  };
  rows.forEach((row, q) => {
    const btns = $$(row, 'button');
    btns.forEach((b) => b.addEventListener('click', () => {
      ans[q] = Number(b.dataset.v);
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paint();
    }));
  });
  $(box, '[data-axd-store-again]').addEventListener('click', () => {
    ans.fill(null);
    $$(box, '.axd-store-quiz li button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    paint();
  });
  paint();
}

export function mount(root, { calm } = {}) {
  if (!root) return;
  const still = calm || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  [['[data-axd-store-day]', mountDay], ['[data-axd-store-relay]', mountRelay], ['[data-axd-store-fit]', mountFit]].forEach(([sel, fn]) => {
    const box = $(root, sel);
    if (!box) return;
    if (still) box.classList.add('axd-store-calm');
    fn(box);
  });
}
