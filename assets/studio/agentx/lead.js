// Lead agent page: the reply builder, the CRM sample tabs and the rules tester. Made-up data only.
const BIZ = {
  studio: { n: 'Dana K.', k: 'a beginner class', q: 'Do you have a beginner class?', a: 'Beginners are welcome and you only need comfy clothes.', s: 'Beginners welcome.', t: ['Wed 6:30 pm', 'Sat 10:00 am'] },
  salon: { n: 'Priya S.', k: 'a cut and colour', q: 'Can I book a cut and colour?', a: 'A first visit starts with a short chat about what you want.', s: 'We start with a short chat.', t: ['Fri 2:00 pm', 'Tue 11:00 am'] },
  clinic: { n: 'Tom B.', k: 'a first visit', q: 'How do I book a first visit?', a: 'Please bring your ID and any referral you have.', s: 'Bring ID and any referral.', t: ['Mon 9:30 am', 'Wed 4:00 pm'] },
  shop: { n: 'Lena M.', k: 'a bike service', q: 'Can you service my bike this week?', a: 'A service starts with a quick check so we can tell you what it needs.', s: 'We start with a quick check.', t: ['Tue 10:00 am', 'Thu 3:00 pm'] },
};
const SRC = { form: 'Website form', ad: 'Meta ad', call: 'Missed call' };
const TPL = {
  warm: 'Hi {n}, thanks for asking about {k}. {a} {1} or {2} are open. Which works for you?',
  brisk: 'Hi {n}, got your note on {k}. {s} {1} or {2}?',
  callwarm: 'Hi, this is the {b}. Sorry we missed your call. What can we help with? If it is a booking, {1} or {2} are open.',
  callbrisk: 'This is the {b}. We missed your call. What do you need? Open: {1} or {2}.',
};
const START = { b: 'studio', s: 'form', t: 'warm', w: 'day' };
const ASK = [
  ['ok', 'a0', 'It matches rule 1, Colour corrections. The agent sends your words and nothing else.', 'Yes. We start with a short chat so we can plan it.', 'Nothing to do. The message is in the log.'],
  ['ok', 'a1', 'It matches rule 1, Parking. Same words every time, whoever asks.', 'There is parking behind the salon.', 'Nothing to do. The message is in the log.'],
  ['ok', 'cal', 'Times are never typed by the agent. It reads rule 2 and offers what your calendar shows as free.', 'Friday 2:00 pm is open. Does that work?', 'Nothing to do. The message is in the log.'],
  ['hand', 'hand', 'Nothing on the page covers pets. The agent does not guess. It sends your hand-over line.', 'That one needs a person. Someone from the salon will reply to you.', 'Priya S. asked: Can I bring my dog? Answer her, or add it to rule 1.'],
  ['hand', 'hand', 'No approved answer mentions money off. The agent never makes up a price or a promise.', 'That one needs a person. Someone from the salon will reply to you.', 'Priya S. asked about a discount. The thread is yours.'],
  ['stop', 'stop', 'A stop word from rule 5. The agent sends nothing more to this person.', 'No further messages.', 'Priya S. asked to stop. Marked do not message.'],
];
const VERD = { ok: 'Answered from your list', hand: 'Handed to you', stop: 'Stopped for good', none: 'Pick a question above' };
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export function mount(root, { calm } = {}) {
  if (!root) return;
  const still = !!calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => [...el.querySelectorAll(sel)];
  const replay = (el, cls) => { if (still || !el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

  // 1. The reply builder
  const tryEl = $('.ax-lead-try');
  if (tryEl) {
    if (still) tryEl.classList.add('ax-lead-calm');
    const st = { ...START };
    const o = (k) => $('[data-o="' + k + '"]', tryEl);
    const btns = $$('[data-k]', tryEl);
    const phone = $('.ax-lead-phone', tryEl);
    const draw = (anim) => {
      const d = BIZ[st.b]; const call = st.s === 'call'; const night = st.w === 'night';
      const first = d.n.split(' ')[0];
      const fill = { n: ['f', first], k: ['f', d.k], a: ['a', d.a], s: ['a', d.s], 1: ['c', d.t[0]], 2: ['c', d.t[1]], b: ['', st.b] };
      o('bub').innerHTML = esc(TPL[(call ? 'call' : '') + st.t]).replace(/\{(\w)\}/g, (m, k) => (fill[k][0] ? '<span class="ax-lead-' + fill[k][0] + '">' + esc(fill[k][1]) + '</span>' : esc(fill[k][1])));
      o('made').textContent = 'A made-up ' + st.b + '. Nothing here is sent.';
      o('src').textContent = SRC[st.s];
      o('in').innerHTML = call ? '<b>Number ending 0142.</b> No message left, so there is no name and no question to use.'
        : st.s === 'ad' ? '<b>' + esc(d.n) + '</b> filled in the lead form. Interested in: ' + esc(d.k) + '.'
          : '<b>' + esc(d.n) + '</b> wrote: ' + esc(d.q);
      o('stamp').textContent = night ? 'Held. Sends Wed 8:00 am, after quiet hours' : 'Sent Tue 2:10 pm, as it arrived';
      phone.classList.toggle('ax-lead-hold', night);
      o('who').textContent = call ? 'Number ending 0142' : d.n;
      o('tag').textContent = SRC[st.s];
      o('stage').textContent = night ? 'New. Reply queued.' : 'Replied';
      o('next').textContent = night ? 'Send at 8:00 am. One nudge on Friday if quiet.' : 'One nudge on Thursday if quiet';
      btns.forEach((b) => b.setAttribute('aria-pressed', String(st[b.dataset.k] === b.dataset.v)));
      if (anim) replay(phone, 'ax-lead-pop');
    };
    btns.forEach((b) => b.addEventListener('click', () => { if (st[b.dataset.k] === b.dataset.v) return; st[b.dataset.k] = b.dataset.v; draw(true); }));
    const rs = $('[data-reset="try"]', tryEl);
    if (rs) rs.addEventListener('click', () => { Object.assign(st, START); draw(true); });
    draw(false);
  }

  // 2. CRM samples: all four panes share one grid cell, so the section never changes height
  const crm = $('.ax-lead-crm');
  if (crm) {
    const tabs = $$('[data-tab]', crm); const panes = $$('.ax-lead-pane', crm);
    const box = $('.ax-lead-panes', crm);
    const show = (i) => {
      panes.forEach((p, n) => { p.hidden = false; p.classList.toggle('ax-lead-on', n === i); p.inert = n !== i; p.setAttribute('aria-hidden', String(n !== i)); });
      press(tabs, tabs[i]);
    };
    show(0);
    box.classList.add('ax-lead-live');
    if (still) box.classList.add('ax-lead-calm');
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault(); const n = (i + step + tabs.length) % tabs.length; tabs[n].focus(); show(n);
      });
    });
  }

  // 3. Rules tester
  const rules = $('.ax-lead-rules');
  if (rules) {
    if (still) rules.classList.add('ax-lead-calm');
    const chips = $$('[data-q]', rules); const res = $('.ax-lead-res', rules);
    const o = (k) => $('[data-o="' + k + '"]', rules);
    const lines = $$('[data-r]', rules);
    const ask = (i, anim) => {
      const a = i < 0 ? ['none', '', 'Tap any question. You will see the line of the page the agent used and what each side gets.', 'Waiting for a question', 'Waiting for a question'] : ASK[i];
      res.dataset.kind = a[0];
      o('v').textContent = VERD[a[0]]; o('y').textContent = a[2]; o('c').textContent = a[3]; o('u').textContent = a[4];
      lines.forEach((l) => l.classList.toggle('ax-lead-hit', l.dataset.r === a[1]));
      press(chips, chips[i]);
      if (anim) replay(res, 'ax-lead-flash');
    };
    chips.forEach((c, i) => c.addEventListener('click', () => ask(i, true)));
    const rs = $('[data-reset="rules"]', rules);
    if (rs) rs.addEventListener('click', () => ask(-1, true));
    ask(0, false);
  }
}
