// Numbers agent page, deep set. Nothing here is stored or sent.
const N = 'Nothing.';
const QUIET = 'No message. The screen is there if she opens it.';
// d: the agent is doing, w: it is waiting for, o: the owner sees. A pair is [new tab, on paper].
const WEEK = [
  { day: 'Monday', t: '11:30 pm', at: 97.9, st: 'Reading',
    d: "Reads Monday's sales and top items from Shopify, and who came back from the customer list in Google Sheets. It reads and changes nothing.",
    w: 'Nothing. All four counts were where it expected them.',
    o: 'Nothing tonight. No message goes out on a quiet night.' },
  { day: 'Tuesday', t: '11:30 pm', at: 97.9, st: 'Reading',
    d: "Reads Tuesday's counts after closing, then checks each total against its source. All four match.",
    w: N, o: 'No message. If Rosa opens the screen, two days are on it.' },
  { day: 'Wednesday', t: '11:30 pm', at: 97.9, st: 'Stopped to ask', ask: 1,
    d: 'Three counts read fine. Class sign-ups cannot be read: the sheet has no rows for this week. It leaves the line empty and does not fill it in.',
    w: 'Rosa. One question is in her inbox.',
    o: 'One email: "I could not read class sign-ups tonight. Where does that number live now?"' },
  { day: 'Thursday', t: '8:10 am', at: 34, st: 'Owner answers', ask: 1,
    d: ['Rosa says the list moved to a new tab. The agent notes it in the log and will read that tab tonight. Still read only.',
      'Rosa says the list is on paper now. The agent notes it in the log. Paper is not something it can read.'],
    w: ["Tonight's run, to read the new tab.", 'Nothing. The line stays marked not available.'],
    o: ['A short note back: "Found it. I will read that tab from tonight."',
      'A short note back: "Understood. That line will say not available."'] },
  { day: 'Friday', t: '11:30 pm', at: 97.9, st: 'Reading',
    d: ["Reads Friday's counts. Class sign-ups for the whole week are in the new tab, so the line is filled from its source.",
      "Reads Friday's sales, top items and returning customers. Class sign-ups stay empty. It does not work one out from the other counts."],
    w: N, o: QUIET },
  { day: 'Saturday', t: '11:30 pm', at: 97.9, st: 'Reading',
    d: "Reads Saturday's counts after closing. While the shop was open it did nothing at all.",
    w: N, o: QUIET },
  { day: 'Sunday', t: '11:45 pm', at: 99, st: 'Checking',
    d: 'The week closes. It checks all seven days against their sources and puts last week beside each count.',
    w: 'Monday morning.', o: 'Nothing yet.' },
  { day: 'Monday', t: '6:05 am', at: 25.2, st: 'Email sent', sent: 1,
    d: 'Sends the Monday email and updates the screen. Then the next week starts.',
    w: N,
    o: ['Sales: 96. Up on last week (88). Top item: pothos cuttings, 14 sold. Came back: 31. About the same as last week (30). Class sign-ups: 9.',
      'Sales: 96. Up on last week (88). Top item: pothos cuttings, 14 sold. Came back: 31. About the same as last week (30). Class sign-ups: not available. The list is on paper.'] }
];

const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
const press = (b, on) => b.setAttribute('aria-pressed', on ? 'true' : 'false');

function week(el) {
  let i = 0, v = 0;
  const ring = $(el, '.axd-numbers-ring'), segs = $$(el, '[data-axdn-seg]');
  const days = $$(el, '[data-axdn-d]'), vs = $$(el, '[data-axdn-v]');
  const day = $(el, '[data-axdn-day]'), time = $(el, '[data-axdn-time]'), st = $(el, '[data-axdn-st]');
  const mk = $(el, '[data-axdn-mk]'), live = $(el, '[data-axdn-live]');
  const prev = $(el, '[data-axdn-prev]'), next = $(el, '[data-axdn-next]');
  const panes = [];
  // Every text sits in one grid cell per card, so a card is always as tall as its longest text.
  $$(el, '[data-axdn-c]').forEach((box) => {
    const k = box.dataset.axdnC; box.textContent = '';
    WEEK.forEach((s, n) => [].concat(s[k]).forEach((txt, m, all) => {
      const p = document.createElement('p'); p.textContent = txt; box.appendChild(p);
      panes.push({ p, n, m: all.length > 1 ? m : -1 });
    }));
  });
  function draw(say) {
    const s = WEEK[i];
    segs.forEach((c, n) => {
      c.classList.toggle('is-done', n < i);
      c.classList.toggle('is-now', n === i);
      c.classList.toggle('is-flag', n === 2 && i >= 2);
    });
    ring.classList.toggle('is-sent', !!s.sent);
    days.forEach((b, n) => press(b, n === i));
    vs.forEach((b, n) => press(b, n === v));
    day.textContent = s.day; time.textContent = s.t; st.textContent = s.st;
    st.className = s.sent ? 'is-sent' : s.ask ? 'is-ask' : '';
    mk.style.transform = 'translateX(' + s.at + '%)';
    panes.forEach((x) => x.p.classList.toggle('is-on', x.n === i && (x.m < 0 || x.m === v)));
    prev.disabled = i === 0; next.disabled = i === WEEK.length - 1;
    if (say) live.textContent = s.day + ', ' + s.t + '. ' + [].concat(s.d)[[].concat(s.d).length > 1 ? v : 0] + ' The owner sees: ' + [].concat(s.o)[[].concat(s.o).length > 1 ? v : 0];
  }
  const go = (n) => { i = Math.max(0, Math.min(WEEK.length - 1, n)); draw(true); };
  days.forEach((b, n) => b.addEventListener('click', () => go(n)));
  vs.forEach((b, n) => b.addEventListener('click', () => { v = n; if (i < 3) i = 3; draw(true); }));
  prev.addEventListener('click', () => go(i - 1));
  next.addEventListener('click', () => go(i + 1));
  $(el, '[data-axdn-reset]').addEventListener('click', () => { v = 0; go(0); });
  draw(false);
}

function relay(el) {
  let n = 1;
  const btns = $$(el, '[data-axdn-step]'), caps = $$(el, '[data-axdn-cap]'), cells = $$(el, 'i[data-s]');
  const prev = $(el, '[data-axdn-rprev]'), next = $(el, '[data-axdn-rnext]');
  function draw() {
    btns.forEach((b) => press(b, +b.dataset.axdnStep === n));
    caps.forEach((c) => c.classList.toggle('is-on', +c.dataset.axdnCap === n));
    cells.forEach((c) => {
      const s = +c.dataset.s;
      c.classList.toggle('is-now', s === n); c.classList.toggle('is-done', s < n);
      if (s === n) $$(el, '.axd-numbers-lane').forEach((l) => l.classList.toggle('is-on', l.contains(c)));
    });
    prev.disabled = n === 1; next.disabled = n === btns.length;
  }
  const go = (x) => { n = Math.max(1, Math.min(btns.length, x)); draw(); };
  btns.forEach((b) => b.addEventListener('click', () => go(+b.dataset.axdnStep)));
  prev.addEventListener('click', () => go(n - 1));
  next.addEventListener('click', () => go(n + 1));
  draw();
}

function fit(el) {
  const ans = {};
  const rows = $$(el, '[data-axdn-q]'), outs = $$(el, '[data-axdn-vd]'), count = $(el, '[data-axdn-n]');
  function verdict() {
    if (Object.keys(ans).length < rows.length) return 'none';
    if (ans[1] === 'n') return 'tool';      // nothing to read: it never fills a gap
    if (ans[5] === 'n') return 'why';       // it reports what changed, never why
    if (ans[4] === 'y') return 'lead';      // more customers first
    if (ans[2] === 'n' || ans[3] === 'n') return 'habit';
    return 'first';
  }
  function draw() {
    rows.forEach((r) => $$(r, 'button').forEach((b) => press(b, ans[r.dataset.axdnQ] === b.dataset.a)));
    const k = Object.keys(ans).length, v = verdict();
    count.textContent = k ? k + ' of ' + rows.length + ' answered' : 'Answer all five to see it';
    outs.forEach((o) => o.classList.toggle('is-on', o.dataset.axdnVd === v));
  }
  rows.forEach((r) => $$(r, 'button').forEach((b) => b.addEventListener('click', () => { ans[r.dataset.axdnQ] = b.dataset.a; draw(); })));
  $(el, '[data-axdn-clear]').addEventListener('click', () => { Object.keys(ans).forEach((k) => delete ans[k]); draw(); });
  draw();
}

export function mount(root, { calm } = {}) {
  if (!root) return;
  const w = $(root, '[data-axdn-week]'), r = $(root, '[data-axdn-relay]'), f = $(root, '[data-axdn-fit]');
  if (calm) $$(root, '.axd-numbers-mk, .axd-numbers-ring circle, .axd-numbers-stack > *').forEach((e) => { e.style.transition = 'none'; });
  if (w) week(w);
  if (r) relay(r);
  if (f) fit(f);
}
