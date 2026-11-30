// Follow-up agent page, deep set: the day queue, the relay, the fit check. Nothing here is stored or sent.
export function mount(root, { calm } = {}) {
  const q = (s, r = root) => r.querySelector(s);
  const qa = (s, r = root) => [...r.querySelectorAll(s)];
  const show = (els, i) => els.forEach((e, n) => (n === i ? e.setAttribute('data-on', '') : e.removeAttribute('data-on')));
  if (calm) qa('.sec').forEach((s) => s.classList.add('axd-followup-calm'));

  // 1. A day with it. Each row: [from moment, column, kind, status].
  const day = q('.axd-followup-board');
  if (day) {
    const T = [['7:30 am', 7.5], ['8:00 am', 8], ['10:00 am', 10], ['11:40 am', 11.67], ['2:15 pm', 14.25], ['4:30 pm', 16.5], ['6:30 pm', 18.5], ['9:40 pm', 21.67]];
    const R = [
      [[0, 0, 'p', 'Reminder set for 8:00 am'], [1, 1, 's', 'Reminder sent at 8:00 am'], [3, 2, 'r', 'Asked to move. Two times offered'], [7, 2, 'r', 'Picked Friday 11:30 am. Answer held']],
      [[0, 0, 'p', 'Reminder set for 8:00 am'], [1, 1, 's', 'Reminder sent at 8:00 am'], [2, 3, 'd', 'Replied Yes. Visit confirmed']],
      [[0, 0, 'p', 'Nudge set for 10:00 am'], [2, 1, 's', 'Nudge sent at 10:00 am'], [3, 3, 'd', 'Said yes. Booked Thursday 4:00 pm']],
      [[0, 0, 'p', 'Nudge set for 10:00 am'], [2, 1, 's', 'Nudge sent at 10:00 am'], [4, 3, 't', 'Replied Stop. Off the list for good']],
      [[0, 0, 'x', 'Skipped. Already booked for Friday']],
      [[0, 0, 'x', 'Skipped. Has had 2 nudges, the cap']],
      [[0, 0, 'h', 'Not on the list. Reminded yesterday'], [5, 2, 'a', 'No-show. Asked about a fee']]
    ];
    const rows = qa('.axd-followup-q li', day);
    const panes = qa('.axd-followup-now dl', day);
    const [back, next] = qa('[data-day]', day);
    const zone = q('.axd-followup-zone', day);
    let at = 0;
    const draw = () => {
      const [t, h] = T[at];
      const quiet = h < 8 || h >= 20;
      q('.axd-followup-time', day).textContent = t;
      zone.textContent = quiet ? 'Quiet hours' : 'Sending hours';
      quiet ? zone.setAttribute('data-q', '1') : zone.removeAttribute('data-q');
      q('.axd-followup-pin', day).style.setProperty('--x', (h / 24 * 100).toFixed(2));
      show(panes, at);
      rows.forEach((li, i) => {
        const s = R[i].filter((x) => x[0] <= at).pop();
        li.dataset.c = s[1];
        li.dataset.k = s[2];
        q('span', li).textContent = s[3];
      });
      back.disabled = !at;
      next.textContent = at === 7 ? 'Back to 7:30 am' : 'Later: ' + T[at + 1][0];
    };
    back.addEventListener('click', () => { at = Math.max(0, at - 1); draw(); });
    next.addEventListener('click', () => { at = at === 7 ? 0 : at + 1; draw(); });
    draw();
  }

  // 2. Working with the others.
  const rel = q('.axd-followup-relay');
  if (rel) {
    const LANE = [0, 1, 2, 3, 2];
    const dots = qa('[data-s]', rel);
    const rails = qa('.axd-followup-map > i', rel);
    const cards = qa('article', rel);
    const [back, next] = qa('[data-rel]', rel);
    let at = 0;
    const draw = () => {
      dots.forEach((d, i) => {
        d.setAttribute('aria-pressed', String(i === at));
        i < at ? d.setAttribute('data-past', '') : d.removeAttribute('data-past');
      });
      show(rails, LANE[at]);
      show(cards, at);
      back.disabled = !at;
      next.textContent = at === 4 ? 'Start again' : 'Next step';
    };
    dots.forEach((d, i) => d.addEventListener('click', () => { at = i; draw(); }));
    back.addEventListener('click', () => { at = Math.max(0, at - 1); draw(); });
    next.addEventListener('click', () => { at = at === 4 ? 0 : at + 1; draw(); });
    draw();
  }

  // 3. Is it right for you. Answers live in this array only.
  const fit = q('.axd-followup-ask');
  if (fit) {
    const items = qa('li', fit);
    const outs = qa('.axd-followup-ver > div', fit);
    const cnt = q('.axd-followup-cnt', fit);
    const a = items.map(() => null);
    const draw = () => {
      items.forEach((li, i) => qa('button', li).forEach((b, n) => b.setAttribute('aria-pressed', String(a[i] === !n))));
      const n = a.filter((x) => x !== null).length;
      cnt.textContent = n ? n + ' of 5 answered.' : 'Answer all five.';
      // Order matters: the first missing basic decides the verdict.
      const v = n < 5 ? 0 : !a[0] ? 4 : !a[1] ? 5 : !a[2] ? 6 : !a[3] ? 3 : a[4] ? 2 : 1;
      show(outs, v);
    };
    items.forEach((li, i) => qa('button', li).forEach((b, n) => b.addEventListener('click', () => { a[i] = !n; draw(); })));
    q('.axd-followup-clear', fit).addEventListener('click', () => { a.fill(null); draw(); });
    draw();
  }
}
