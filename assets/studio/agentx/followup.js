// Follow-up agent: the rhythm rig, the three sample messages and the skip checks. Nothing here sends anything.
export function mount(root, { calm } = {}) {
  const qa = (s, r = root) => [...r.querySelectorAll(s)];
  const q = (s, r = root) => r.querySelector(s);
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(on(b))));
  if (calm || matchMedia('(prefers-reduced-motion: reduce)').matches) qa('section').forEach((s) => s.classList.add('ax-followup-calm'));

  /* 1. Set the rhythm */
  const rig = q('.ax-followup-rig');
  if (rig) {
    const DEF = { lead: 1, quiet: 14, cap: 2, qh: 1 };
    const s = { ...DEF };
    const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const QH = [[9, 7], [8, 8], [6, 9]];
    const LEAD = ['Two hours before her visit.', 'One day before her visit.', 'Two days before her visit.'];
    const when = (d) => 'Week ' + (1 + Math.floor(d / 7)) + ', ' + DAY[d % 7] + ' ';
    const cells = qa('.ax-followup-cal li:not(.ax-followup-wk)', rig);
    const rows = qa('.ax-followup-log li', rig);
    const range = q('input[type="range"]', rig);
    const set = (li, t, note, off) => {
      const [a, , c] = li.children; a.textContent = t; c.textContent = note;
      off ? li.setAttribute('data-off', '1') : li.removeAttribute('data-off');
    };
    const draw = () => {
      const [qs, qe] = QH[s.qh];
      let rd = 2 - s.lead; let rt = '9:30 am'; let moved = false;
      if (!s.lead) { if (qe > 7) { rd = 1; rt = (qs - 1) + ':00 pm'; moved = true; } else rt = '7:30 am'; }
      const n0 = 2 + s.quiet;
      cells.forEach((c, i) => {
        let k = i > 2 && i < n0 ? 'q' : '';
        if (i === 2) k = rd === 2 ? 'rv' : 'v'; else if (i === rd) k = 'r';
        const j = (i - n0) / 7;
        if (j >= 0 && j < 3 && j % 1 === 0) k = (j < s.cap ? 'n' : 'x') + (j + 1);
        if (c.dataset.k !== k) k ? c.dataset.k = k : c.removeAttribute('data-k');
      });
      set(rows[0], when(rd) + rt, moved ? 'Sent the evening before. 7:30 am is in quiet hours.' : LEAD[s.lead]);
      for (let j = 0; j < 3; j++) {
        const on = j < s.cap;
        set(rows[j + 1], when(n0 + 7 * j) + '10:00 am', !on ? 'Not sent. Your cap is ' + s.cap + '.' : j ? 'A week after the last nudge. Still no booking.' : s.quiet + ' days with no visit and no booking.', !on);
      }
      q('.ax-followup-n', rig).textContent = 1 + s.cap;
      q('.ax-followup-mix', rig).textContent = '1 reminder and ' + s.cap + (s.cap > 1 ? ' nudges.' : ' nudge.');
      q('.ax-followup-qo', rig).textContent = s.quiet + ' days';
      range.value = s.quiet;
      press(qa('button[data-v]', rig), (b) => s[b.dataset.k] === +b.dataset.v);
    };
    rig.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      if (b.dataset.k === 'reset') Object.assign(s, DEF); else s[b.dataset.k] = +b.dataset.v;
      draw();
    });
    range.addEventListener('input', () => { s.quiet = +range.value; draw(); });
    draw();
  }

  /* 2. The three messages */
  const lab = q('.ax-followup-lab');
  if (lab) {
    // name, business, service, visit time, missed time, open time, second open time
    const B = [
      ['Jo', 'salon', 'cut', 'tomorrow at 4:00 pm', 'today at 4:00 pm', 'Thursday 4:00 pm', 'Friday 11:30 am'],
      ['Priya', 'Pilates studio', 'reformer class', 'tomorrow at 7:00 am', 'this morning at 7:00 am', 'Saturday 9:00 am', 'Monday 7:00 am'],
      ['Dan', 'dental clinic', 'cleaning', 'Monday at 9:30 am', 'today at 9:30 am', 'Tuesday 9:30 am', 'Thursday 2:00 pm']
    ];
    const END = ' Reply STOP to end these texts.';
    const st = { kind: 0, biz: 0, rep: '' };
    const th = q('.ax-followup-th', lab); const rec = q('.ax-followup-rec', lab);
    const li = (c, t) => { const e = document.createElement('li'); e.className = 'ax-followup-' + c; e.textContent = t; return e; };
    const draw = () => {
      const [n, biz, svc, t1, t2, a, b] = B[st.biz]; const k = st.kind; const r = st.rep;
      const first = [
        'Hi ' + n + ', a reminder of your ' + svc + ' ' + t1 + '. Reply YES to confirm, or tell me if you need to move it.',
        'Hi ' + n + ', we missed you ' + t2 + '. I have ' + a + ' or ' + b + ' open. Want one?',
        'Hi ' + n + ', it has been a while since your last ' + svc + '. ' + a + ' is open. Want it?'
      ][k] + END;
      const said = { y: k === 1 ? 'Yes, ' + a + ' please' : 'Yes', m: k ? 'Not right now' : 'Can I move it?', s: 'Stop' }[r];
      const back = {
        y: k ? 'Booked for ' + a + '. I will remind you before.' : 'Thanks ' + n + ', you are confirmed. See you then.',
        m: k ? 'No problem, ' + n + '. We are here when you want to come in.' : 'No problem. I have ' + a + ' or ' + b + ' open. Which works?',
        s: 'Done. You will not hear from us again.'
      }[r];
      const out = {
        y: k ? ['New visit booked from your open times', 'One reminder before the new visit', 'One line: ' + n + ' rebooked', 'Back to being a regular']
          : ['Visit marked confirmed', 'Nothing more before the visit', 'None needed', 'Still a regular'],
        m: k ? ['Unchanged', 'Emptied. No second note this time', 'Logged on the contact', 'Can be messaged later, inside your limits']
          : ['Unchanged until ' + n + ' picks a time', 'Two open times offered. Nothing else', 'One line if the time changes', 'Still a regular'],
        s: ['Unchanged. The agent cancels nothing', 'Emptied for good', 'One line: ' + n + ' asked to stop', 'Do not message. Only ' + n + ' can undo it']
      }[r];
      th.replaceChildren(li('in', first), ...(r ? [li('me', said), li('in', back)] : []));
      qa('dd', rec).forEach((d, i) => { d.textContent = out ? out[i] : 'Waiting for a reply'; });
      r ? rec.removeAttribute('data-wait') : rec.setAttribute('data-wait', '1');
      r === 's' ? rec.setAttribute('data-stop', '1') : rec.removeAttribute('data-stop');
      q('.ax-followup-from', lab).textContent = 'Your ' + biz;
      q('.ax-followup-made', lab).textContent = 'A made-up ' + biz + '. Text message.';
      q('[data-rep="m"]', lab).textContent = k ? 'Not now' : 'Move it';
      press(qa('[data-kind]', lab), (x) => +x.dataset.kind === k);
      press(qa('[data-biz]', lab), (x) => +x.dataset.biz === st.biz);
      press(qa('.ax-followup-rep button', lab), (x) => x.dataset.rep === r);
    };
    lab.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('rep' in d) st.rep = d.rep; else { if ('kind' in d) st.kind = +d.kind; else if ('biz' in d) st.biz = +d.biz; else return; st.rep = ''; }
      draw();
    });
  }

  /* 3. Who it skips */
  const gate = q('.ax-followup-gate');
  if (gate) {
    // which check stops the message (-1: none), verdict, reason
    const P = [
      [0, 'skip', 'Lena asked to stop. She is off the list for good unless she asks you to start again.'],
      [1, 'skip', 'Omar already has a visit on Friday. No nudge. He gets his reminder before it.'],
      [2, 'skip', 'Ines has had every nudge you allow. She stays on your quiet list for you to see.'],
      [3, 'skip', 'Wren heard from you two days ago. The agent looks again once a week has passed.'],
      [4, 'wait', 'It is 9:40 pm. Cal\'s nudge is held and goes out after 8:00 am.'],
      [-1, 'send', 'Theo clears all five. One nudge goes out at 10:00 am and lands in the log.']
    ];
    let cur = 0; let on = true;
    const sw = q('.ax-followup-sw', gate); const ver = q('.ax-followup-ver', gate);
    const draw = () => {
      const [stop, v, why] = P[cur];
      qa('.ax-followup-qs li', gate).forEach((li, i) => {
        const hit = on && i === stop; const ok = on && (stop < 0 || i < stop);
        li.style.setProperty('--i', i);
        hit || ok ? li.dataset.s = hit ? 'no' : 'ok' : li.removeAttribute('data-s');
        li.lastElementChild.textContent = hit ? 'Yes. ' + (v === 'wait' ? 'Held' : 'Stops here') : ok ? 'No. Clear' : 'Not reached';
      });
      ver.dataset.v = on ? v : 'skip';
      ver.firstElementChild.textContent = on ? v[0].toUpperCase() + v.slice(1) : 'Skip';
      ver.lastElementChild.textContent = on ? why : 'The agent is switched off. Nothing goes out to anyone until you turn it back on.';
      sw.setAttribute('aria-checked', String(on)); sw.lastElementChild.textContent = on ? 'On' : 'Off';
      sw.setAttribute('aria-label', on ? 'Agent on' : 'Agent off');
      press(qa('[data-p]', gate), (b) => +b.dataset.p === cur);
    };
    gate.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b === sw) on = !on; else cur = +b.dataset.p;
      draw();
    });
  }
}
