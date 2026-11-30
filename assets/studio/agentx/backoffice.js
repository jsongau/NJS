// Back-office agent page: the three sections that live only on /agents/backoffice.
const P = 'ax-backoffice-';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const JOBS = ['the weekly roster', 'the stock count', 'invoice reminders', 'the waitlist check'];

export function mount(root, { calm } = {}) {
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add(P + 'calm');
  const press = (list, el) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === el)));

  /* 1. Try it */
  const tryS = $('.' + P + 'try');
  if (tryS) {
    const st = { job: 0, day: 0, time: 1, on: true };
    const jobs = $$('[data-job]', tryS), days = $$('[data-day]', tryS), sel = $('select', tryS);
    const sw = $('.' + P + 'sw', tryS), wk = $('.' + P + 'wk', tryS), run = $('.' + P + 'run', tryS);
    const mini = $('.' + P + 'mini', tryS), panes = $$('[data-pane]', tryS);
    let lines = [];
    const draw = (note) => {
      const o = sel.options[st.time];
      const when = DAYS[st.day] + ' ' + o.text;
      run.style.transform = 'translate(' + st.day * 100 + '%,' + Number(o.value) * 100 + '%)';
      wk.classList.toggle(P + 'off', !st.on);
      panes.forEach((p, i) => p.classList.toggle(P + 'on', i === st.job));
      sw.setAttribute('aria-checked', String(st.on));
      sw.setAttribute('aria-label', st.on ? 'The agent is switched on' : 'The agent is switched off');
      if (note) lines.push(note);
      lines = lines.slice(-1);
      const last = st.on ? [when, 'Next run: ' + JOBS[st.job]] : ['Off', 'Paused by you. No runs until you switch it on.'];
      mini.innerHTML = lines.concat([last]).map((l, i, a) =>
        '<li' + (i === a.length - 1 ? ' class="' + P + 'now"' : '') + '><time>' + l[0] + '</time><span>' + l[1] + '</span></li>').join('');
    };
    jobs.forEach((b, i) => b.addEventListener('click', () => { st.job = i; press(jobs, b); draw(); }));
    days.forEach((b, i) => b.addEventListener('click', () => { st.day = i; press(days, b); draw(); }));
    sel.addEventListener('change', () => { st.time = sel.selectedIndex; draw(); });
    sw.addEventListener('click', () => {
      st.on = !st.on;
      draw(st.on ? ['Switch', 'Turned on by you. The schedule is back.'] : ['Switch', 'Turned off by you. Stopped at once.']);
    });
    $('.' + P + 'reset', tryS).addEventListener('click', () => {
      Object.assign(st, { job: 0, day: 0, time: 1, on: true }); lines = [];
      sel.selectedIndex = 1; press(jobs, jobs[0]); press(days, days[0]); draw();
    });
    draw();
  }

  /* 2. The log */
  const logS = $('.' + P + 'logs');
  if (logS) {
    const tabs = $$('[role="tab"]', logS), logs = $$('.' + P + 'log', logS), chips = $$('[data-f]', logS);
    const count = $('.' + P + 'count', logS);
    let tab = 0, f = 'all';
    const draw = () => {
      tabs.forEach((t, i) => { t.setAttribute('aria-selected', String(i === tab)); t.tabIndex = i === tab ? 0 : -1; });
      logs.forEach((l, i) => l.classList.toggle(P + 'on', i === tab));
      const rows = $$('li', logs[tab]);
      let n = 0;
      rows.forEach((r) => { const hit = f === 'all' || r.dataset.k === f; n += hit; r.classList.toggle(P + 'dim', !hit); });
      logs.forEach((l, i) => { if (i !== tab) $$('li', l).forEach((r) => r.classList.remove(P + 'dim')); });
      count.textContent = n ? n + ' of ' + rows.length + ' lines' : 'No lines of that kind here';
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { tab = i; draw(); });
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault(); tab = (tab + d + tabs.length) % tabs.length; draw(); tabs[tab].focus();
      });
    });
    chips.forEach((c) => c.addEventListener('click', () => { f = c.dataset.f; press(chips, c); draw(); }));
    draw();
  }

  /* 3. The fence */
  const gS = $('.' + P + 'guard');
  if (gS) {
    gS.classList.add(P + 'js');
    const reqs = $$('[data-r]', gS), why = $('.' + P + 'why', gS);
    const first = why.innerHTML;
    const say = (b) => {
      const li = $('[data-t="' + b.dataset.r + '"]', gS);
      const inside = !!li.closest('.' + P + 'in');
      b.setAttribute('aria-pressed', 'true');
      b.dataset.side = inside ? 'in' : 'out';
      li.classList.add(P + 'land');
      $$('.' + P + 'hot', gS).forEach((x) => x.classList.remove(P + 'hot'));
      li.classList.add(P + 'hot');
      const left = reqs.filter((r) => r.getAttribute('aria-pressed') !== 'true').length;
      why.innerHTML = '<b>' + (inside ? 'Inside. It does it.' : 'Outside. It asks you.') + '</b><p>' + li.dataset.w +
        (left ? '' : ' That is all six. Anything new lands outside until you write it into the steps.') + '</p>';
    };
    reqs.forEach((b) => b.addEventListener('click', () => say(b)));
    $('.' + P + 'clear', gS).addEventListener('click', () => {
      reqs.forEach((b) => { b.setAttribute('aria-pressed', 'false'); delete b.dataset.side; });
      $$('[data-t]', gS).forEach((li) => li.classList.remove(P + 'land', P + 'hot'));
      why.innerHTML = first;
    });
  }
}
