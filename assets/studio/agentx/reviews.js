import { haptic } from '../haptics.js';
const P = 'ax-reviews-';
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
const press = (btns, on) => btns.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

const FOLK = [['Maya R.', 2, 3], ['Ken O.', 0, 1], ['Iris V.', 1, 4], ['Sam T.', 2, 5, 1], ['Bea L.', 0, 3], ['Raj P.', 2, 2], ['Noor A.', 1, 3], ['Eli G.', 2, 1], ['Zoe H.', 0, 6], ['Finn D.', 1, 3]];
const MOUTH = ['M8 16.5q4-3.5 8 0', 'M8.5 15.5h7', 'M8 14.5q4 3.5 8 0'];

function tryIt(root, calm) {
  const sec = $(root, '.' + P + 'try'); if (!sec) return;
  const def = { biz: 'cafe', mom: 'two', ch: 'text' }; let s = { ...def }; let ran = false; let timers = [];
  const dots = $(sec, '[data-dots]'); const sum = $(sec, '[data-sum]'); const idle = sum.textContent;
  dots.innerHTML = FOLK.map(([n, m]) => `<li><span class="${P}dot"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="10" r="1.3"/><circle cx="15" cy="10" r="1.3"/><path d="${MOUTH[m]}"/></svg></span><b>${n}</b><small>Waiting</small></li>`).join('');
  const lis = $$(dots, 'li');
  const status = ([, , v, stop]) => stop ? ['Said stop', 'skip'] : s.mom === 'third' && v < 3 ? ['Visit ' + v, 'wait'] : ['Asked', 'on'];
  const paint = () => {
    const b = $(sec, `[data-v="${s.biz}"]`).dataset; const m = $(sec, `[data-v="${s.mom}"]`).dataset; const fill = (t) => t.replace('{t}', b.t);
    const body = `Hi Maya, ${b.o} ${m.mw}. If you have a minute, would you tell us how it went? Good or bad, we read every one.`;
    $$(sec, '[data-body]').forEach((e) => { e.textContent = body; });
    $$(sec, '[data-at]').forEach((e) => { e.textContent = m.mat; });
    $(sec, '[data-sub]').textContent = `How was your visit ${m.mw}?`;
    $(sec, '[data-cap]').textContent = `A made-up ${b.v === 'repair' ? 'repair shop' : b.v}. The ask as Maya R. would see it.`;
    $(sec, '[data-pro]').textContent = fill(m.mpro); $(sec, '[data-con]').textContent = fill(m.mcon);
    $$(sec, '[data-pane]').forEach((p) => p.classList.toggle(P + 'on', p.dataset.pane === s.ch));
    $$(sec, '[data-g]').forEach((g) => press($$(g, 'button'), $(g, `[data-v="${s[g.dataset.g]}"]`)));
  };
  const clear = () => { timers.forEach(clearTimeout); timers = []; lis.forEach((li) => { li.className = ''; $(li, 'small').textContent = 'Waiting'; }); };
  const run = (e) => {
    clear(); ran = true; let n = 0;
    FOLK.forEach((f, i) => {
      const [t, c] = status(f); if (c === 'on') n += 1;
      const set = () => { lis[i].className = P + c; $(lis[i], 'small').textContent = t; };
      if (calm) set(); else timers.push(setTimeout(set, 90 * i + 60));
    });
    if (!calm && e) timers.push(setTimeout(() => haptic('done'), 90 * FOLK.length + 80));
    const by = s.ch === 'text' ? 'text' : 'email';
    sum.textContent = `${n} of 10 reached the moment. All ${n} got the same ${by}, whatever mood they left in. ` + (s.mom === 'third' ? 'The rest are asked after their own third visit. ' : '') + 'Sam T. asked not to be messaged, so he is skipped.';
  };
  $$(sec, '[data-g] button').forEach((b) => b.addEventListener('click', () => { s[b.parentNode.dataset.g] = b.dataset.v; paint(); if (ran) run(); }));
  $(sec, '[data-run]').addEventListener('click', run);
  $(sec, '[data-reset]').addEventListener('click', () => { s = { ...def }; ran = false; clear(); sum.textContent = idle; paint(); });
}

const FEED = {
  cafe: ['cafe', [
    ['Leo M.', 5, '8:05 am', 'Best flat white on the street and they remember my order.', 'Thanks, Leo. We will have it ready for you next time.'],
    ['Dana K.', 2, '12:41 pm', 'Waited a long time for a takeaway coffee and it was lukewarm.', 'Hi Dana, I am sorry about the wait and the cold coffee. That is not how we want it to go. I would like to put it right. Would you reply here or ask for me next time you are in?'],
    ['Aisha B.', 4, '2:20 pm', 'Lovely staff. It gets crowded at lunch so come early.', 'Thanks, Aisha. Fair point about lunch. Mornings are the quiet time.'],
    ['Tom W.', 1, '5:47 pm', 'My order was wrong twice and nobody said sorry.', 'Hi Tom, I am sorry we got your order wrong twice and that nobody apologised. That is on us. Could you reply here so I can hear what happened and put it right?']]],
  salon: ['salon', [
    ['Nina P.', 5, '10:15 am', 'Exactly the cut I asked for. I walked out feeling great.', 'Thanks, Nina. So glad you love it. See you next time.'],
    ['Jo H.', 4, '1:02 pm', 'Good cut and easy to book. Parking is tight.', 'Thanks, Jo. The side street is usually easier after lunch.'],
    ['Carla D.', 2, '4:36 pm', 'The colour came out darker than we agreed and I felt rushed at the end.', 'Hi Carla, I am sorry the colour is not what we agreed and that you felt rushed. I would like to fix it. Could you reply here or call the salon and ask for me?'],
    ['Remy L.', 3, '6:10 pm', 'Fine haircut but my appointment started late.', 'Hi Remy, thank you for telling us. I am sorry we kept you waiting. I will look at how that day was booked.']]],
  repair: ['repair shop', [
    ['Ben A.', 5, '9:30 am', 'Fixed my brakes the same day and showed me what was worn.', 'Thanks, Ben. Ride safe and come by if anything feels off.'],
    ['Mira S.', 1, '11:52 am', 'The gears started slipping again two days after I picked it up.', 'Hi Mira, I am sorry the gears are slipping again. Please bring the bike back in and ask for me. I would like to look at it myself.'],
    ['Owen F.', 4, '3:14 pm', 'Honest about what did not need doing. Took a day longer than I was told.', 'Thanks, Owen. Sorry about the extra day. We will be clearer on timing.'],
    ['Lu C.', 2, '5:05 pm', 'Nobody called when it was ready. I found out by walking past.', 'Hi Lu, I am sorry nobody called you. You should have heard from us the moment it was done. I am checking how that was missed.']]]
};
const stars = (n) => `<span class="${P}st" role="img" aria-label="${n} of 5 stars"><b>${'★'.repeat(n)}</b>${'★'.repeat(5 - n)}</span>`;

function feed(root, still) {
  const sec = $(root, '.' + P + 'feed'); if (!sec) return;
  const list = $(sec, '[data-list]'); const state = $(sec, '[data-state]'); const flow = $(sec, '.' + P + 'flow');
  const wait = state.textContent; let rows = [];
  const setState = (t, k) => { state.textContent = t; flow.dataset.k = k || ''; };
  const pick = (i) => {
    const [name, n, time, text, draft] = rows[i]; const low = n <= 3;
    press($$(list, 'button'), $$(list, 'button')[i]);
    $(sec, '[data-when]').textContent = `${time}, the minute it arrived`;
    $(sec, '[data-alert]').classList.toggle(P + 'calm', !low);
    $(sec, '[data-al-t]').textContent = `${low ? 'Low review' : 'New review'}. ${n} of 5 stars from ${name}`;
    $(sec, '[data-al-b]').textContent = text; $(sec, '[data-dr]').textContent = draft;
    setState(wait);
  };
  const show = (k) => {
    const [label, r] = FEED[k]; rows = r;
    press($$(sec, '[data-biz]'), $(sec, `[data-biz="${k}"]`));
    $(sec, '[data-lbl]').textContent = `A made-up ${label}. Four reviews in one day.`;
    list.innerHTML = r.map(([name, n, time, text], i) => `<li style="--i:${i}"><button type="button" aria-pressed="false"${n <= 3 ? ` class="${P}low"` : ''}><span class="${P}rh"><b>${name}</b>${stars(n)}</span><span class="${P}rt">${text}</span><small>${time}${n <= 3 ? ' · Low' : ''}</small></button></li>`).join('');
    $$(list, 'button').forEach((b, i) => b.addEventListener('click', () => { pick(i); if (innerWidth < 861) flow.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); }));
    pick(r.findIndex((x) => x[1] <= 3));
  };
  $$(sec, '[data-biz]').forEach((b) => b.addEventListener('click', () => show(b.dataset.biz)));
  $(sec, '[data-ok]').addEventListener('click', () => setState('Posted in this demo, under your name, after your OK.', 'ok'));
  $(sec, '[data-call]').addEventListener('click', () => setState('Held. The draft stays private while you call.', 'hold'));
  show('cafe');
}

function guard(root) {
  const sec = $(root, '.' + P + 'guard'); if (!sec) return;
  $$(sec, '.' + P + 'card').forEach((card) => {
    const btn = $(card, 'button'); const q = $(card, '.' + P + 'q'); const a = $(card, '.' + P + 'a');
    const set = (open) => {
      card.classList.toggle(P + 'open', open); btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Back to the question' : 'Ask it';
      a.setAttribute('aria-hidden', String(!open)); q.setAttribute('aria-hidden', String(open));
    };
    set(false); btn.addEventListener('click', () => set(!card.classList.contains(P + 'open')));
  });
  const sw = $(sec, '[data-sw]'); const log = $(sec, '.' + P + 'log');
  sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on)); $(sw, '[data-sw-l]').textContent = on ? 'Agent is on' : 'Agent is off';
    log.classList.toggle(P + 'paused', !on);
  });
}

export function mount(root, { calm } = {}) {
  const still = !!calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$(root, 'section').forEach((x) => x.classList.add(P + 'js'));
  tryIt(root, still); feed(root, still); guard(root);
}
