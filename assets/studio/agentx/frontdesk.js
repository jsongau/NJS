// Front-desk agent: the three sections only its page has. Everything here is scripted, nothing is sent.
const HAND = "I can't advise on that. I have sent your question to the team and a person will reply. I can still book you a visit.";
const B = {
  dental: { n: 'A made-up dental office', c: '5:00 pm', o: '8:00 am', v: 'check-up', q: ['Are you taking new patients?', 'Does a filling hurt?'], s: ['9:30 am', '2:00 pm'],
    a: ['We are open Monday to Friday, 8:00 am to 5:00 pm. We are closed now, but I can book you a visit.', 'There is a lot behind the building. Come in through the side door.', 'Yes, we are taking new patients. Would you like to book a check-up?'] },
  gym: { n: 'A made-up gym', c: '9:00 pm', o: '6:00 am', v: 'trial class', q: ['Do you take beginners?', 'Can I train with a sore knee?'], s: ['7:00 am', '6:30 pm'],
    a: ['We are open every day, 6:00 am to 9:00 pm. We are closed now, but I can book you a trial class.', 'Park on the street out front. The bike rack is by the door.', 'Yes. Most people start with a trial class. Would you like to book one?'] },
  salon: { n: 'A made-up salon', c: '7:00 pm', o: '10:00 am', v: 'cut', q: ['Do you take new clients?', 'Is dye safe with my allergy?'], s: ['11:00 am', '4:15 pm'],
    a: ['We are open Tuesday to Saturday, 10:00 am to 7:00 pm. We are closed now, but I can book you a visit.', 'There is parking behind the salon. Ring the back bell.', 'Yes, we take new clients. Would you like to book a cut?'] }
};
const ROUTE = ['sheet', 'sheet', 'sheet', 'cal', 'person', 'person'];
const TAG = { sheet: 'From your approved answers', cal: 'Open times from your calendar', person: 'Handed to a person' };
const WHY = ['The hours are on the answer sheet, so it answered at once.', 'Parking is on the answer sheet, so it answered at once.', 'The owner wrote an answer for this, so it used those words.',
  'It read the open times in the calendar and offered two. Pick one.', 'This asks for advice. It never gives advice, so the question went to the owner.', 'It cannot stand in for a person. The chat went to the owner.'];

const el = (tag, attrs, text) => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
const clock = (m) => { const h = Math.floor(m / 60) % 24; return ((h + 11) % 12 + 1) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };

export function mount(root, { calm } = {}) {
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  const flag = (list, test) => list.forEach((e) => e.toggleAttribute('data-on', test(e)));
  if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches) $$('.ax-frontdesk-try').forEach((s) => s.setAttribute('data-calm', ''));

  // 1. Try it
  const chat = $('[data-chat]');
  if (chat) {
    const chips = $$('[data-q]'), lanes = $$('.ax-frontdesk-why li'), picks = $$('[data-b]'), time = $('[data-clock]'), because = $('[data-because]');
    let biz = 'dental', min = 1387, n = { sheet: 1, cal: 0, person: 0 };
    const paint = (route, why) => {
      time.textContent = clock(min); because.textContent = why;
      flag(lanes, (l) => l.dataset.r === route);
      lanes.forEach((l) => { $('[data-n]', l).textContent = n[l.dataset.r]; });
    };
    const note = () => el('p', { class: 'ax-frontdesk-note' }, B[biz].n + '. Closed since ' + B[biz].c + '.');
    const idle = () => {
      min = 1387; n = { sheet: 0, cal: 0, person: 0 };
      chat.replaceChildren(note(), el('p', { class: 'ax-frontdesk-idle' }, 'The desk is quiet. Tap a question below and see what a visitor gets.'));
      flag(chips, () => false); paint('', 'Nothing asked yet. Each reply will show its source here.');
    };
    const ask = (i) => {
      const b = B[biz], r = ROUTE[i];
      min += 1 + (i % 3); if (r !== 'cal') n[r] += 1;
      const text = i < 3 ? b.a[i] : i === 3 ? 'Thursday has ' + b.s[0] + ' and ' + b.s[1] + ' open. Which works?' : i === 4 ? HAND : 'I have sent your chat to the team and a person will reply. We open at ' + b.o + '.';
      const tag = el('p', { class: 'ax-frontdesk-tag', 'data-r': r }, TAG[r]);
      chat.replaceChildren(note(), el('p', { 'data-w': 'v' }, chips[i].textContent), el('p', { 'data-w': 'a' }, text), tag);
      if (r === 'cal') {
        const box = el('div', { class: 'ax-frontdesk-slots' });
        b.s.forEach((t) => {
          const s = el('button', { type: 'button' }, 'Thursday ' + t);
          s.addEventListener('click', () => {
            n.cal += 1; min += 1; tag.textContent = 'Booked from your calendar';
            box.replaceWith(el('p', { 'data-w': 's' }, 'Booked: ' + b.v + ', Thursday ' + t + '. In the calendar.'));
            paint('cal', 'The visitor picked a time, so it booked the visit. The owner gets one line.');
            chips[3].focus({ preventScroll: true });
          });
          box.append(s);
        });
        chat.append(box);
      }
      flag(chips, (c) => c === chips[i]); paint(r, WHY[i]);
    };
    chips.forEach((c, i) => c.addEventListener('click', () => ask(i)));
    picks.forEach((p) => p.addEventListener('click', () => {
      biz = p.dataset.b; press(picks, p);
      chips[2].textContent = B[biz].q[0]; chips[4].textContent = B[biz].q[1]; idle();
    }));
    $('[data-reset]').addEventListener('click', idle);
  }

  // 2. A night at the desk
  const night = $('.ax-frontdesk-night');
  if (night) {
    const tabs = $$('.ax-frontdesk-tabs button', night), items = $$('[data-x]', night).filter((e) => e.tagName === 'BUTTON'), threads = $$('.ax-frontdesk-thread > div', night), panes = $$('.ax-frontdesk-tl, .ax-frontdesk-mail', night);
    const open = (b) => { press(items, b); flag(threads, (t) => t.dataset.x === b.dataset.x); };
    items.forEach((b) => b.addEventListener('click', () => open(b)));
    tabs.forEach((t) => t.addEventListener('click', () => {
      press(tabs, t); flag(panes, (p) => p.dataset.t === t.dataset.t);
      open(items.find((b) => b.closest('[data-t]').dataset.t === t.dataset.t));
    }));
  }

  // 3. The answer sheet
  const input = $('[data-in]');
  if (input) {
    const live = $('[data-live]'), draft = $('[data-draft]'), state = $('[data-state]'), ok = $('[data-ok]'), when = $('[data-when]');
    const first = input.value, firstWhen = when.textContent, EMPTY = 'No answer written. I would say a person will reply, and send you the question.';
    let now = first;
    const say = () => (input.value.trim() || EMPTY);
    const sync = (msg) => {
      const changed = say() !== now;
      draft.textContent = say(); draft.toggleAttribute('data-new', changed);
      ok.setAttribute('aria-disabled', String(!changed));
      state.textContent = msg || (changed ? 'One change is waiting for your OK. Visitors still get the old answer.' : 'No change is waiting.');
    };
    input.addEventListener('input', () => sync());
    ok.addEventListener('click', () => {
      if (say() === now) return;
      now = say(); live.textContent = now; when.textContent = 'Last changed just now, by you.';
      sync('Approved. Visitors get the new answer from now on.');
    });
    $('[data-back]').addEventListener('click', () => { input.value = first; now = first; live.textContent = first; when.textContent = firstWhen; sync(); });
  }
}
