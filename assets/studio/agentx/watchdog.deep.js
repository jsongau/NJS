// Watchdog page, deep set: the week of nights, the log relay, the fit check. All scripted and made up.
// Nothing here is stored or sent.
const P = 'axd-watchdog-';

export function mount(root, { calm } = {}) {
  const $ = (s, r = root) => r.querySelector('.' + P + s);
  const $$ = (s, r = root) => [...r.querySelectorAll('.' + P + s)];
  const on = (el, yes) => el.classList.toggle(P + 'on', yes);
  const ready = (el) => { el.classList.add(P + 'js'); if (calm) el.classList.add(P + 'calm'); };

  // 1. Seven nights
  const box = $('box');
  if (box) {
    ready(box);
    const wins = $$('win', box), nights = $$('night', box);
    const ans = $('ans', box), fix = $('fixst', box), asks = [...box.querySelectorAll('[data-d]')];
    let cur = 0, wed = 'wait';
    const pick = (i) => {
      cur = (i + wins.length) % wins.length;
      wins.forEach((w, n) => w.setAttribute('aria-pressed', n === cur ? 'true' : 'false'));
      nights.forEach((a) => on(a, +a.dataset.n === cur && (!a.dataset.v || a.dataset.v === wed)));
    };
    const decide = (d) => {
      const ok = d === 'ok';
      wed = ok ? 'ok' : 'wait';
      asks.forEach((b) => b.setAttribute('aria-pressed', b.dataset.d === d ? 'true' : 'false'));
      ans.textContent = ok
        ? 'Approved by Dana. Now the answer changes. See Wednesday.'
        : 'Left for now. Nothing has changed. See Wednesday.';
      fix.textContent = ok ? 'Approved by Dana' : 'Left for now by Dana';
      wins[2].dataset.k = ok ? 'quiet' : 'wait';
      wins[2].lastElementChild.textContent = ok ? 'Quiet' : 'Waits';
    };
    wins.forEach((w, i) => {
      w.addEventListener('click', () => pick(i));
      w.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault(); pick(cur + d); wins[cur].focus();
      });
    });
    asks.forEach((b) => b.addEventListener('click', () => decide(b.dataset.d)));
    box.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => pick(cur + +b.dataset.go)));
    pick(0);
  }

  // 2. The log relay
  const relay = $('relay');
  if (relay) {
    ready(relay);
    const lanes = $$('lane', relay), say = $('say', relay), prev = $('prev', relay), next = $('next', relay);
    const SAY = [
      'Monday at a made-up pottery studio. Three agents each did their part for Mina T.',
      'At 2:00 am the Watchdog reads the Lead agent\'s log.',
      'Next, the Front-desk agent\'s log. The parking answer is the approved one.',
      'Then the Follow-up agent\'s log. Its parking line is an old one.',
      'One note at 7:00 am. The Watchdog writes to Dana only. She decides whether to message Mina T.'
    ];
    const NEXT = ['Read the first log', 'Read the next log', 'Read the last log', 'Write the note', 'Start again'];
    let step = 0;
    const draw = () => {
      lanes.forEach((l, i) => {
        const done = i < step, now = i === step - 1;
        l.classList.toggle(P + 'done', done);
        l.classList.toggle(P + 'now', now);
        const st = $('stamp', l);
        st.textContent = done ? st.dataset.t : (i === 3 ? 'Not written yet' : 'Not read yet');
      });
      say.textContent = SAY[step];
      next.textContent = NEXT[step];
      prev.disabled = step === 0;
    };
    next.addEventListener('click', () => { step = step === 4 ? 0 : step + 1; draw(); });
    prev.addEventListener('click', () => { if (step) { step -= 1; draw(); } });
    draw();
  }

  // 3. The fit check
  const quiz = $('quiz');
  if (quiz) {
    ready(quiz);
    const qs = [...quiz.querySelectorAll('.' + P + 'qs li')], outs = $$('v', quiz), cnt = $('cnt', quiz);
    const a = qs.map(() => null);
    const verdict = () => {
      const n = a.filter((x) => x !== null).length;
      if (a[0] === false) return 'none';
      if (n < qs.length) { cnt.textContent = n ? n + ' of 5 answered' : 'Answer all five'; return 'wait'; }
      if (!a[4]) return 'unread';
      if (!a[1]) return 'one';
      if (!a[2] && a[3]) return 'calm';
      return 'good';
    };
    const draw = () => {
      qs.forEach((li, i) => li.querySelectorAll('button').forEach((b, j) =>
        b.setAttribute('aria-pressed', a[i] === (j === 0) ? 'true' : 'false')));
      const v = verdict();
      outs.forEach((o) => on(o, o.dataset.v === v));
    };
    qs.forEach((li, i) => li.querySelectorAll('button').forEach((b, j) =>
      b.addEventListener('click', () => { a[i] = j === 0; draw(); })));
    $('reset', quiz).addEventListener('click', () => { a.fill(null); draw(); });
    draw();
  }

  const hand = $('hand');
  if (hand) {
    const ticks = [...hand.querySelectorAll('button')], tally = $('tally', hand);
    ticks.forEach((b) => b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      const n = ticks.filter((t) => t.getAttribute('aria-pressed') === 'true').length;
      tally.textContent = n === 0 ? 'Nothing ticked yet.'
        : n === ticks.length ? 'All five. That is everything the setup needs from you.'
        : n + ' of 5 ticked. The rest can wait until we talk.';
    }));
  }
}
