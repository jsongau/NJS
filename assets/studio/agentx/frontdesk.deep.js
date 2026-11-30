// Front-desk agent, deep set: the shared day, the relay and the fit check.
// Nothing here is stored or sent. Every state swap happens inside a reserved grid cell.

const $ = (el, s) => el.querySelector(s);
const $$ = (el, s) => [...el.querySelectorAll(s)];
const on = (el, yes) => el.toggleAttribute('data-on', yes);

// The strip draws the night short: midnight to 7 am is a tenth, 7 am to 6 pm is three quarters.
const KNOTS = [[0, 0], [420, 10], [1080, 85], [1440, 100]];
function toPos(t) {
  for (let i = 1; i < KNOTS.length; i++) {
    const [t0, p0] = KNOTS[i - 1]; const [t1, p1] = KNOTS[i];
    if (t <= t1) return p0 + ((t - t0) / (t1 - t0)) * (p1 - p0);
  }
  return 100;
}
function toTime(p) {
  for (let i = 1; i < KNOTS.length; i++) {
    const [t0, p0] = KNOTS[i - 1]; const [t1, p1] = KNOTS[i];
    if (p <= p1) return t0 + ((p - p0) / (p1 - p0)) * (t1 - t0);
  }
  return 1440;
}
function clock(t) {
  const m = Math.min(1435, Math.round(t / 5) * 5);
  const h = Math.floor(m / 60); const mm = String(m % 60).padStart(2, '0');
  return (h % 12 || 12) + ':' + mm + (h < 12 ? ' am' : ' pm');
}

function mountDay(sec) {
  const range = $(sec, '[data-range]'); const lanes = $(sec, '.axd-frontdesk-lanes');
  const clk = $(sec, '[data-clock]'); const say = $(sec, '[data-say]');
  const panes = $$(sec, '.axd-frontdesk-panes article').map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to, at: +el.dataset.at }));
  const steps = $$(sec, '[data-step]');
  let cur = -1;
  const show = (t) => {
    const m = Math.min(1435, Math.round(t / 5) * 5);
    let i = panes.findIndex((p) => m >= p.from && m < p.to); if (i < 0) i = panes.length - 1;
    lanes.style.setProperty('--p', toPos(m).toFixed(2));
    clk.textContent = clock(m);
    const title = $(panes[i].el, 'h3').textContent;
    range.setAttribute('aria-valuetext', clock(m) + ', ' + title);
    if (i !== cur) {
      cur = i; panes.forEach((p, n) => on(p.el, n === i));
      say.textContent = title + '. ' + $(panes[i].el, 'header span').textContent + '.';
      steps[0].setAttribute('aria-disabled', String(i === 0));
      steps[1].setAttribute('aria-disabled', String(i === panes.length - 1));
    }
  };
  range.addEventListener('input', () => show(toTime(range.value / 10)));
  steps.forEach((b) => b.addEventListener('click', () => {
    const n = cur + +b.dataset.step; if (n < 0 || n >= panes.length) return;
    range.value = Math.round(toPos(panes[n].at) * 10); show(panes[n].at);
  }));
  show(toTime(range.value / 10));
}

function mountRelay(sec) {
  const rl = $(sec, '.axd-frontdesk-rl'); const stops = $$(sec, '.axd-frontdesk-stops li');
  const acts = $$(sec, '.axd-frontdesk-acts > div'); const rows = $$(sec, '.axd-frontdesk-file dl div');
  const [back, next] = $$(sec, '[data-go]'); const count = $(sec, '[data-count]'); const modes = $$(sec, '[data-solo]');
  const alts = $$(sec, '[data-alt]'); alts.forEach((d) => { d.dataset.full = d.textContent; });
  const last = stops.length - 1; let step = 0; let solo = false;
  const draw = () => {
    rl.classList.toggle('axd-frontdesk-solo', solo);
    stops.forEach((li, n) => { on(li, n === step); $(li, 'button').setAttribute('aria-pressed', String(n === step)); });
    const alt = solo && acts.some((a) => a.dataset.k === step + 's');
    acts.forEach((a) => on(a, a.dataset.k === step + (alt ? 's' : '')));
    rows.forEach((r, n) => on(r, n <= step));
    alts.forEach((d) => { d.textContent = solo ? d.dataset.alt : d.dataset.full; });
    count.textContent = 'Step ' + (step + 1) + ' of ' + stops.length;
    back.setAttribute('aria-disabled', String(step === 0));
    next.textContent = step === last ? 'Restart' : 'Next';
    modes.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.solo === '1') === solo)));
  };
  stops.forEach((li, n) => $(li, 'button').addEventListener('click', () => { step = n; draw(); }));
  back.addEventListener('click', () => { if (step > 0) { step--; draw(); } });
  next.addEventListener('click', () => { step = step === last ? 0 : step + 1; draw(); });
  modes.forEach((b) => b.addEventListener('click', () => { solo = b.dataset.solo === '1'; draw(); }));
  draw();
}

// The first failing check wins, so "not yet" outranks "good later".
function verdict(a) {
  if (a.adv) return 'adv';
  if (!a.write) return 'write';
  if (!a.rep) return 'rep';
  if (a.lead) return 'lead';
  if (!a.cal) return 'cal';
  return 'first';
}

function mountFit(sec) {
  const qs = $$(sec, '[data-q]'); const out = $(sec, '.axd-frontdesk-out');
  const cards = $$(sec, '[data-v]'); const left = $(sec, '[data-left]'); const ans = {};
  const draw = () => {
    const done = qs.filter((q) => q.dataset.q in ans).length;
    qs.forEach((q) => $$(q, 'button').forEach((b) => b.setAttribute('aria-pressed', String(ans[q.dataset.q] === (b.dataset.a === '1')))));
    const v = done === qs.length ? verdict(ans) : 'none';
    cards.forEach((c) => { on(c, c.dataset.v === v); if (c.dataset.v === v) out.dataset.lv = c.dataset.lv || '0'; });
    left.textContent = done ? done + ' of ' + qs.length + ' answered. The verdict shows after the last one.' : 'Answer all five and the verdict shows here.';
  };
  qs.forEach((q) => $$(q, 'button').forEach((b) => b.addEventListener('click', () => { ans[q.dataset.q] = b.dataset.a === '1'; draw(); })));
  $(sec, '[data-clear]').addEventListener('click', () => { Object.keys(ans).forEach((k) => delete ans[k]); draw(); });
  const boxes = $$(sec, '.axd-frontdesk-hand input'); const ready = $(sec, '[data-ready]');
  boxes.forEach((b) => b.addEventListener('change', () => { ready.textContent = boxes.filter((x) => x.checked).length + ' of ' + boxes.length + ' ready'; }));
  draw();
}

export function mount(root) {
  // No timers and no autoplay, so the calm flag has nothing to switch off: fades follow the site's motion tokens.
  root.classList.add('axd-frontdesk-js');
  const day = $(root, '.axd-frontdesk-day'); if (day) mountDay(day);
  const relay = $(root, '.axd-frontdesk-relay'); if (relay) mountRelay(relay);
  const fit = $(root, '.axd-frontdesk-fit'); if (fit) mountFit(fit);
}
