// Back-office agent page, deep set: the day dial, the relay between agents and the fit check.
// Nothing here is stored or sent.
const P = 'axd-backoffice-';
const ROWS = ['', '', 'rrrrrr', 'oooqhh', 'oooqhh', 'oooooo', 'ssssss', 'ssssss', 'ssssss'];
const MARK = { r: 'read', o: 'ok', q: '?', h: 'held', s: 'sent' };
const SPOT = [[0, 0], [1, 1], [2, 1], [3, 2], [4, 3]];

export function mount(root, { calm } = {}) {
  if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const on = (list, i) => list.forEach((el, n) => el.classList.toggle(P + 'on', n === i));
  const still = calm || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. A day with it */
  const day = $('.' + P + 'day');
  if (day) {
    const box = $('.' + P + 'box', day), mo = $$('.' + P + 'mo li', day), rg = $('input', day);
    const hand = $('.' + P + 'hand', day), now = $('.' + P + 'now', day);
    const rows = $$('.' + P + 'sheet ul li', day), logs = $$('.' + P + 'log li', day);
    const [bk, nx] = $$('[data-go]', day);
    let at = 0;
    if (still) hand.style.transition = 'none';
    const go = (i) => {
      at = Math.max(0, Math.min(mo.length - 1, i));
      const li = mo[at], m = li.dataset.m;
      on(mo, at);
      rg.value = at;
      rg.setAttribute('aria-valuetext', $('time', li).textContent + ', ' + $('b', li).textContent);
      box.dataset.m = m;
      hand.style.transform = 'rotate(' + (li.dataset.h / 24) * 360 + 'deg)';
      now.firstElementChild.textContent = $('time', li).textContent;
      now.lastElementChild.textContent = m[0].toUpperCase() + m.slice(1);
      rows.forEach((r, n) => {
        const k = ROWS[at][n] || '';
        r.dataset.s = k;
        r.lastElementChild.textContent = MARK[k] || '';
      });
      const gap = rows[3].children[2];
      gap.textContent = at > 4 ? 'Tess B.' : 'No name';
      gap.classList.toggle(P + 'gap', at < 5);
      logs.forEach((l) => l.classList.toggle(P + 'on', l.dataset.to ? at <= l.dataset.to : at >= l.dataset.from));
      bk.disabled = at === 0;
      nx.textContent = at === mo.length - 1 ? 'Again' : 'Next';
    };
    day.classList.add(P + 'js');
    rg.addEventListener('input', () => go(Number(rg.value)));
    bk.addEventListener('click', () => go(at - 1));
    nx.addEventListener('click', () => go(at === mo.length - 1 ? 0 : at + 1));
    go(0);
  }

  /* 2. Working with the others */
  const team = $('.' + P + 'team');
  if (team) {
    const panes = $$('.' + P + 'panes > div', team), dots = $$('.' + P + 'trk span', team);
    const baton = $('.' + P + 'trk i', team), [bk, nx] = $$('[data-go]', team);
    let at = 0;
    if (still) baton.style.transition = 'none';
    const go = (i) => {
      at = (i + panes.length) % panes.length;
      on(panes, at);
      on(dots, at);
      baton.style.transform = 'translate(' + SPOT[at][0] * 100 + '%,' + SPOT[at][1] * 100 + '%)';
      bk.disabled = at === 0;
      nx.textContent = at === panes.length - 1 ? 'Start again' : 'Next step';
    };
    bk.addEventListener('click', () => go(at - 1));
    nx.addEventListener('click', () => go(at + 1));
    go(0);
  }

  /* 3. Fit check */
  const fit = $('.' + P + 'fit');
  if (fit) {
    const qs = $$('.' + P + 'quiz li', fit), v = $('.' + P + 'v', fit), vp = $$('[data-v]', fit);
    const n = $('.' + P + 'n', fit), ans = qs.map(() => null);
    const verdict = () => {
      const left = ans.filter((a) => a === null).length;
      const [job, steps, judge, tool, desk] = ans;
      let key = 'go', lv = 2;
      if (left) { key = 'wait'; lv = 'x'; }
      else if (!job) { key = 'nojob'; lv = 0; }
      else if (judge) { key = 'judge'; lv = 0; }
      else if (desk) { key = 'desk'; lv = 1; }
      else if (!steps || !tool) { key = 'prep'; lv = 1; }
      n.textContent = left === qs.length ? 'Answer all five questions.' : left + ' more to answer.';
      vp.forEach((p) => p.classList.toggle(P + 'on', p.dataset.v === key));
      v.dataset.lv = lv;
    };
    qs.forEach((q, i) => {
      const [yes, no] = $$('button', q);
      const set = (a) => {
        ans[i] = a;
        yes.setAttribute('aria-pressed', String(a === true));
        no.setAttribute('aria-pressed', String(a === false));
        verdict();
      };
      yes.addEventListener('click', () => set(true));
      no.addEventListener('click', () => set(false));
      q.axdClear = () => set(null);
    });
    $('.' + P + 're', fit).addEventListener('click', () => qs.forEach((q) => q.axdClear()));

    const ticks = $$('.' + P + 'kit button', fit), cnt = $('.' + P + 'cnt', fit);
    ticks.forEach((b) => b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      const c = ticks.filter((t) => t.getAttribute('aria-pressed') === 'true').length;
      cnt.textContent = c ? c + ' of ' + ticks.length + ' ready. Bring the rest as questions.' : 'None ticked yet.';
    }));
  }
}
