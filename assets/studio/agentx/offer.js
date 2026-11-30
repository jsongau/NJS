// Offer agent page: plan an offer week, sample tabs, guardrails. Every date is worked out from the visitor's picks.
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const CH = { p: 'Page', e: 'Email', t: 'Text' };
// Sends between launch and the last day: [days after launch, kind]
const PLAN = { 3: [], 5: [[2, 'r']], 7: [[3, 'r'], [5, 't']], 14: [[4, 'r'], [8, 'h'], [12, 't']] };
const KIND = {
  go: ['Page goes live', 'pet', 'The offer page opens with the countdown. The announcement goes out.'],
  r: ['Reminder', 'e', 'A short note. What the offer is and when it ends.'],
  h: ['Halfway reminder', 'e', 'Same offer and same end date. Nothing new is added.'],
  t: ['Ends tomorrow', 't', 'One line with the closing day and time.'],
  mv: ['Date moved notice', 'pet', 'You moved the date. The page and both messages say so and show both dates.'],
  last: ['Last-day message', 'et', 'Sent in the morning. It says the offer ends today at {t}.'],
  end: ['Closes on time', 'p', 'The page says the offer has ended. The countdown does not restart. The counts go to you.'],
};
const START = { len: 7, dow: 0, time: '20:0', ext: false };

const day = (d) => DAY[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate();
const clock = (d) => {
  const h = d.getHours(), m = d.getMinutes();
  if (h === 12 && !m) return 'noon';
  return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
};
const at = (d, add, h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, h, m || 0);
const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

function build(s) {
  const now = new Date();
  const [h, m] = s.time.split(':').map(Number);
  let end = at(now, s.len - 1, h, m);
  while (end.getDay() !== s.dow) end = at(end, 1, h, m);
  const rows = [[at(end, 1 - s.len, 9), 'go']];
  PLAN[s.len].forEach(([d, k]) => rows.push([at(end, 1 - s.len + d, 10), k]));
  const was = end;
  if (s.ext) { rows.push([at(end, 0, 9), 'mv']); end = at(end, 2, h, m); }
  rows.push([at(end, 0, 9), 'last'], [end, 'end']);
  return { rows, end, was };
}

function tryIt(sec, calm) {
  const tl = sec.querySelector('[data-ax-tl]');
  const sum = sec.querySelector('[data-ax-sum]');
  const ends = sec.querySelector('[data-ax-ends]');
  const moved = sec.querySelector('[data-ax-moved]');
  const nums = [...sec.querySelectorAll('[data-ax-n]')];
  const sw = sec.querySelector('[data-ax-ext]');
  const s = { ...START };
  let cur;

  const draw = (st, quiet) => {
    const b = build(st);
    tl.classList.toggle('ax-offer-fresh', !quiet && !calm);
    tl.innerHTML = b.rows.map(([d, k], i) => {
      const [name, ch, text] = KIND[k];
      return '<li class="ax-offer-k-' + k + (k === 'end' ? ' ax-offer-end' : '') + '" style="--i:' + i + '"><span class="ax-offer-when"><b>' + day(d) + '</b>' + clock(d) +
        '</span><i></i><span class="ax-offer-what"><b>' + name + '</b><em>' + [...ch].map((c) => '<u>' + CH[c] + '</u>').join('') +
        '</em><span>' + text.replace('{t}', clock(b.end)) + '</span></span></li>';
    }).join('');
    return b;
  };
  const tick = () => {
    let t = Math.max(0, Math.floor((cur.end - Date.now()) / 1000));
    [86400, 3600, 60, 1].forEach((u, i) => { const v = Math.floor(t / u); t -= v * u; nums[i].textContent = i ? String(v).padStart(2, '0') : v; });
  };
  const render = () => {
    cur = draw(s);
    const sends = cur.rows.length - 1;
    sum.textContent = (s.ext ? s.len + 2 + ' days now. ' : s.len + ' days. ') + sends + ' sends. Closes ' + day(cur.end) + ' at ' + clock(cur.end) + '.';
    ends.textContent = 'Ends ' + day(cur.end) + ' at ' + clock(cur.end);
    moved.classList.toggle('ax-offer-on', s.ext);
    if (s.ext) moved.innerHTML = '<b>The end date moved.</b> <span>It was ' + day(cur.was) + '. It is now ' + day(cur.end) + '.</span>';
    tick();
  };
  // Reserve the tallest plan so nothing below moves when a pick changes.
  const reserve = () => {
    tl.style.minHeight = '';
    draw({ ...s, len: 14, ext: true }, true);
    tl.style.minHeight = tl.offsetHeight + 'px';
    render();
  };
  const group = (attr) => [...sec.querySelectorAll('[' + attr + ']')];
  const sync = () => {
    [['data-ax-len', 'len'], ['data-ax-dow', 'dow'], ['data-ax-time', 'time']].forEach(([a, k]) =>
      group(a).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(a) === String(s[k])))));
    sw.setAttribute('aria-pressed', String(s.ext));
  };
  sec.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.axLen) s.len = +b.dataset.axLen;
    else if (b.dataset.axDow) s.dow = +b.dataset.axDow;
    else if (b.dataset.axTime) s.time = b.dataset.axTime;
    else if (b === sw) s.ext = !s.ext;
    else if ('axReset' in b.dataset) Object.assign(s, START);
    else return;
    sync(); render();
  });
  let w = 0, rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== w) { w = innerWidth; reserve(); } }, 150); });
  w = innerWidth;
  reserve();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);
  setInterval(tick, 1000);
}

function samples(sec) {
  const tabs = [...sec.querySelectorAll('[role="tab"]')];
  const panes = [...sec.querySelectorAll('.ax-offer-pane')];
  const sts = [...sec.querySelectorAll('[data-ax-st]')];
  const pick = (i, focus) => {
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
    panes.forEach((p, j) => p.classList.toggle('ax-offer-on', i === j));
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault(); pick(to, true);
    });
  });
  sts.forEach((b) => b.addEventListener('click', () => {
    press(sts, b);
    sec.classList.toggle('ax-offer-closed', b.dataset.axSt === '1');
  }));
}

function guard(sec) {
  const btns = [...sec.querySelectorAll('[data-ax-g]')];
  const panes = [...sec.querySelectorAll('.ax-offer-gp')];
  btns.forEach((b, i) => b.addEventListener('click', () => {
    press(btns, b);
    panes.forEach((p, j) => p.classList.toggle('ax-offer-on', i === j));
  }));
}

export function mount(root, { calm } = {}) {
  const still = !!calm || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const get = (c) => root.querySelector('.ax-offer-' + c);
  const a = get('try'), b = get('smp'), c = get('grd');
  [a, b, c].forEach((s) => s && s.classList.toggle('ax-offer-calm', still));
  if (a) tryIt(a, still);
  if (b) samples(b);
  if (c) guard(c);
}
