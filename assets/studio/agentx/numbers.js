// Numbers agent page: Monday screen builder, sample emails, source map. Every count is made up.
const K = ['sales', 'items', 'back', 'new', 'book', 'rev'];
const L = { sales: 'Sales', items: 'Top items', back: 'Came back', new: 'New customers', book: 'Bookings', rev: 'New reviews' };
const S = { sales: 'Shopify', items: 'Shopify', back: 'Google Sheets', new: 'website forms', book: 'Google Calendar', rev: 'Google Business Profile' };
const R = {
  sales: 'The count of orders for each day of the week.', items: 'Which items sold and how many of each.',
  back: 'Your customer list, to count people who bought before.', new: 'New sign-ups and enquiries sent through your site.',
  book: 'The bookings on your calendar for each day.', rev: 'How many new reviews arrived in the week.'
};
const B = {
  bike: { n: 'A made-up bike shop', o: 'Dana K.', na: 'book', why: 'The workshop diary is on paper, so there is nothing to read.',
    look: 'Saturday carried the week with 52 of the 214 sales. Sunday had 19.',
    d: { sales: [[22, 27, 25, 31, 38, 52, 19], 198], items: [['Inner tubes', 31], ['Brake pads', 18], ['Chain lube', 12]], back: [[6, 8, 7, 9, 11, 14, 5], 61], new: [[2, 3, 1, 4, 3, 6, 2], 15], rev: [[0, 1, 0, 0, 1, 1, 0], 3] } },
  studio: { n: 'A made-up yoga studio', o: 'Priya S.', na: 'rev', why: 'The studio has not claimed its profile yet, so there is nothing to read.',
    look: 'Sales are down on last week and bookings are up. Both counts sit on your screen by day.',
    d: { sales: [[9, 7, 8, 6, 10, 14, 5], 66], items: [['Ten class pass', 24], ['Drop-in class', 21], ['Mat hire', 14]], back: [[18, 16, 17, 15, 19, 22, 11], 117], new: [[3, 2, 2, 1, 4, 5, 1], 12], book: [[24, 21, 23, 19, 26, 31, 14], 149] } },
  cafe: { n: 'A made-up cafe', o: 'Marco T.', na: 'back', why: 'The till does not record who paid, so nobody can be counted as coming back.',
    look: 'Saturday had the most sales of the week with 164. Monday to Thursday each stayed under 105.',
    d: { sales: [[96, 88, 102, 97, 121, 164, 143], 742], items: [['Flat white', 212], ['Cheese toastie', 97], ['Banana bread', 64]], new: [[1, 0, 2, 1, 1, 3, 0], 9], book: [[4, 3, 5, 4, 9, 14, 11], 51], rev: [[1, 0, 1, 0, 2, 3, 1], 5] } }
};
const sum = (a) => a.reduce((x, y) => x + y, 0);
const dir = (t, l) => (t - l > l * 0.05 ? 1 : l - t > l * 0.05 ? -1 : 0);
const WORD = { 1: 'Up on last week', 0: 'About the same as last week', '-1': 'Down on last week' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(on(b))));

function chart(a, bars) {
  const m = Math.max(...a, 1);
  if (bars) return '<svg class="ax-numbers-sp" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">' + a.map((v, i) => { const h = Math.max(2, v / m * 28); return `<rect x="${i * 14.6 + 1}" y="${30 - h}" width="10.4" height="${h}"${v === m ? ' class="ax-numbers-top"' : ''}/>`; }).join('') + '</svg>';
  const lo = Math.min(...a), p = a.map((v, i) => `${(i * 100 / 6).toFixed(1)},${(27 - (v - lo) / (m - lo || 1) * 24).toFixed(1)}`).join(' ');
  return `<svg class="ax-numbers-sp" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,30 ${p} 100,30"/><polyline points="${p}" vector-effect="non-scaling-stroke"/></svg>`;
}
// one line of the report: [label, text, missing]
function line(b, k, long) {
  const d = b.d[k];
  if (k === b.na) return [L[k], long ? 'Not available. ' + b.why : 'Not available. Nothing to read in ' + S[k] + '.', 1];
  if (k === 'items') return ['Top item', `${d[0][0]}, ${d[0][1]} sold.`, 0];
  const t = sum(d[0]); return [L[k], `${t}. ${WORD[dir(t, d[1])]} (${d[1]}).`, 0];
}
function tile(b, k, on) {
  const h = `<span class="ax-numbers-tl">${L[k]}</span>`, d = b.d[k];
  if (!on) return `<div class="ax-numbers-tile ax-numbers-off" data-k="${k}">${h}<span class="ax-numbers-td">Off. Not on your screen.</span></div>`;
  if (k === b.na) return `<div class="ax-numbers-tile ax-numbers-na" data-k="${k}">${h}<b class="ax-numbers-tx">Not available</b><span class="ax-numbers-td">Nothing to read in ${S[k]}</span></div>`;
  if (k === 'items') return `<div class="ax-numbers-tile" data-k="${k}">${h}<ul class="ax-numbers-bars">${d.map((x) => `<li><span>${x[0]}</span><b>${x[1]}</b><i style="transform:scaleX(${(x[1] / d[0][1]).toFixed(2)})"></i></li>`).join('')}</ul><small class="ax-numbers-from">${S[k]}</small></div>`;
  const t = sum(d[0]), w = dir(t, d[1]);
  return `<div class="ax-numbers-tile" data-k="${k}">${h}<b class="ax-numbers-tn">${t}</b><span class="ax-numbers-td"><i class="ax-numbers-d${w + 1}"></i>${WORD[w]} (${d[1]})</span>${chart(d[0], t < 40)}<small class="ax-numbers-from">${S[k]}</small></div>`;
}

function lab(root, calm) {
  const box = $(root, '[data-axn-lab]'); if (!box) return;
  const grid = $(box, '[data-axn-grid]'), note = $(box, '[data-axn-note]'), lines = $(box, '[data-axn-lines]');
  const bizB = $$(box, '[data-axn-biz]'), keyB = $$(box, '[data-axn-key]');
  let biz = 'bike', on = new Set(K);
  function draw(fresh) {
    const b = B[biz], ks = K.filter((k) => on.has(k)), miss = on.has(b.na);
    grid.innerHTML = K.map((k) => tile(b, k, on.has(k))).join('');
    if (fresh && !calm) { const t = $(grid, `[data-k="${fresh}"]`); if (t) t.classList.add('ax-numbers-in'); }
    $(box, '[data-axn-name]').textContent = b.n; $(box, '[data-axn-to]').textContent = b.o;
    $(box, '[data-axn-subj]').textContent = ks.length ? `Your Monday report: ${ks.length} ${ks.length > 1 ? 'lines' : 'line'}${miss ? ', 1 not available' : ''}` : 'No email this week';
    lines.innerHTML = ks.length ? ks.map((k) => { const l = line(b, k); return `<li${l[2] ? ' class="ax-numbers-mna"' : ''}>${l[0]}: ${l[1][0].toLowerCase() === 'n' && l[2] ? 'not' + l[1].slice(3) : l[1]}</li>`; }).join('')
      : '<li class="ax-numbers-none">Nothing is picked. An empty report is not sent. Turn a number on above.</li>';
    note.innerHTML = !ks.length ? '<b>Your screen is empty.</b> Turn on at least one number, or reset the screen.'
      : miss ? `<b>${L[b.na]} is not available.</b> It would have to come from ${S[b.na]}. ${b.why} The agent leaves the number out and says so.`
        : `<b>${L[b.na]} is off.</b> This business has nothing to read for it in ${S[b.na]}. Turn it back on to see how the agent reports a number it cannot find.`;
    press(bizB, (x) => x.dataset.axnBiz === biz); press(keyB, (x) => on.has(x.dataset.axnKey));
  }
  function reserve() { // tallest email first, so toggles never move the page
    const keep = [biz, on]; lines.style.minHeight = ''; let h = 0;
    Object.keys(B).forEach((id) => { biz = id; on = new Set(K); draw(); h = Math.max(h, lines.offsetHeight); });
    [biz, on] = keep; lines.style.minHeight = h + 'px'; draw();
  }
  bizB.forEach((x) => x.addEventListener('click', () => { biz = x.dataset.axnBiz; draw(); }));
  keyB.forEach((x) => x.addEventListener('click', () => { const k = x.dataset.axnKey; on.has(k) ? on.delete(k) : on.add(k); draw(on.has(k) && k); }));
  $(box, '[data-axn-reset]').addEventListener('click', () => { biz = 'bike'; on = new Set(K); draw(); });
  reserve(); let w = box.offsetWidth;
  if (window.ResizeObserver) new ResizeObserver(() => { if (box.offsetWidth !== w) { w = box.offsetWidth; reserve(); } }).observe(box);
}

function samples(root) {
  const box = $(root, '[data-axn-samples]'); if (!box) return;
  const stack = $(box, '[data-axn-stack]'), MK = K.filter((k) => k !== 'new'); let biz = 'bike', view = 'rich';
  stack.innerHTML = Object.keys(B).map((id) => {
    const b = B[id], ls = MK.map((k) => [...line(b, k, 1), S[k]]), first = b.o.split(' ')[0];
    const subj = `Sales ${['down', 'level', 'up'][dir(sum(b.d.sales[0]), b.d.sales[1]) + 1]} and 1 line not available`;
    const hi = `Morning ${first}. Here is last week, read from your own tools.`, end = 'Nothing above was estimated. The same lines sit on your screen with each day beside them.';
    return `<article class="ax-numbers-em" data-p="${id}-rich"><header class="ax-numbers-eh"><span class="ax-numbers-av" aria-hidden="true">N</span><div><b>Numbers agent</b><small>to ${b.o} · Monday, 6:05 am</small></div><span class="ax-numbers-tag">${b.n}</span></header><h3>${subj}</h3><p>${hi}</p><ul class="ax-numbers-el">${ls.map((l) => `<li${l[2] ? ' class="ax-numbers-ena"' : ''}><b>${l[0]}</b><span>${l[1]}</span><i>${cap(l[3])}</i></li>`).join('')}</ul><div class="ax-numbers-look"><span>One thing to look at</span><p>${b.look}</p></div><p class="ax-numbers-sign">${end}</p></article>`
      + `<article class="ax-numbers-em ax-numbers-txt" data-p="${id}-text"><span class="ax-numbers-tag">${b.n}</span><pre>From: Numbers agent\nTo: ${b.o}\nSubject: ${subj}\n\n${hi}\n\n${ls.map((l) => `${l[0]}: ${l[1]} [${cap(l[3])}]`).join('\n')}\n\nOne thing to look at:\n${b.look}\n\n${end}</pre></article>`;
  }).join('');
  const show = () => {
    $$(stack, '[data-p]').forEach((p) => p.classList.toggle('ax-numbers-hide', p.dataset.p !== biz + '-' + view));
    press($$(box, '[data-axn-tab]'), (x) => x.dataset.axnTab === biz); press($$(box, '[data-axn-view]'), (x) => x.dataset.axnView === view);
  };
  $$(box, '[data-axn-tab]').forEach((x) => x.addEventListener('click', () => { biz = x.dataset.axnTab; show(); }));
  $$(box, '[data-axn-view]').forEach((x) => x.addEventListener('click', () => { view = x.dataset.axnView; show(); }));
  show();
}

function sources(root) {
  const map = $(root, '[data-axn-map]'); if (!map) return;
  const svg = $(map, 'svg'), info = $(root, '[data-axn-info]'), home = info.innerHTML, nodes = $$(map, '.ax-numbers-node'); let hot = [];
  const src = (s) => $(map, `[data-s="${s}"]`);
  function wires() {
    const r = map.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    svg.innerHTML = K.map((k) => {
      const a = $(map, `[data-t="${k}"]`).getBoundingClientRect(), b = src(S[k]).getBoundingClientRect();
      const x1 = a.right - r.left, y1 = a.top + a.height / 2 - r.top, x2 = b.left - r.left, y2 = b.top + b.height / 2 - r.top, m = (x1 + x2) / 2;
      return `<path class="${hot.includes(k) ? 'ax-numbers-live' : ''}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="3"/><circle cx="${x2}" cy="${y2}" r="3"/>`;
    }).join('');
  }
  function pick(t, s) {
    hot = t ? [t] : s ? K.filter((k) => S[k] === s) : []; const tool = t ? S[t] : s;
    map.classList.toggle('ax-numbers-picked', hot.length > 0);
    nodes.forEach((n) => { const is = n.dataset.t ? hot.includes(n.dataset.t) : n.dataset.s === tool; n.classList.toggle('ax-numbers-hot', is); n.setAttribute('aria-pressed', String(is && (n.dataset.t === t || n.dataset.s === s))); });
    info.innerHTML = !hot.length ? home : `<h3>${t ? 'Read from ' + cap(tool) : cap(tool) + ' feeds ' + hot.length + (hot.length > 1 ? ' numbers' : ' number')}</h3><dl>${hot.map((k) => `<dt>${L[k]}</dt><dd>${R[k]}</dd>`).join('')}<dt>If it cannot be read</dt><dd>The line says not available. Nothing is filled in.</dd></dl>`;
    wires();
  }
  nodes.forEach((n) => {
    n.addEventListener('click', () => pick(n.dataset.t, n.dataset.s));
    n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(n.dataset.t, n.dataset.s); });
  });
  $(root, '[data-axn-clear]').addEventListener('click', () => pick());
  wires(); if (window.ResizeObserver) new ResizeObserver(wires).observe(map);
}

export function mount(root, { calm } = {}) {
  if (!root) return;
  calm = calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  lab(root, calm); samples(root); sources(root);
}
