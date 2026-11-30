// Store agent page: order simulator, sample gallery, guardrails. Everything is scripted and made up.
const $ = (r, s) => r.querySelector(s);
const $$ = (r, s) => [...r.querySelectorAll(s)];
const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
const show = (stack, i) => stack && [...stack.children].forEach((c, k) => c.classList.toggle('ax-store-on', k === i));

const ORDERS = [
  { n: '1038, Mina T. Two cedar candles', s: 'Packed, not shipped', u: 'Packed Tue 9:14 am', t: 'None yet', e: 'Not set' },
  { n: '1041, Theo B. One fig candle', s: 'Shipped', u: 'With the carrier Wed 2:40 pm', t: 'Link on file', e: 'Friday' },
  { n: '1044, Ines P. Three linen candles', s: 'Shipped, delayed', u: 'Carrier reported a delay Thu', t: 'Link on file', e: 'No new date' },
  { n: '1029, Sam O. One cedar candle', s: 'Delivered', u: 'Left at front door Mon 11:02 am', t: 'Link on file', e: 'Delivered Monday' },
];
const ASKS = ['Where is my order?', 'Can I change the address?', 'I want a refund.'];
const HAND = [
  'Nothing sent to the owner. The order data had the answer.',
  'Sent to the owner: address change request, with the order attached.',
  'Sent to the owner: refund request, with the order attached.',
  'Sent to the owner: delayed order with no new date.',
];
const OWNER = ' I sent your request to the owner with the order attached. A person will reply.';
const REFUND = 'I cannot issue a refund myself.' + OWNER;
// [reply, lines of the order it read, hand-over line]
const REPLY = [
  [['Hi Mina. Your order is packed and has not shipped yet. It was packed Tuesday at 9:14 am. The order has no tracking link or delivery date yet, so I will not guess one.', 'sute', 0],
    ['Hi Mina. Your order has not shipped yet. I cannot change an address myself.' + OWNER, 'ns', 1],
    ['Hi Mina. ' + REFUND, 'n', 2]],
  [['Hi Theo. Your order shipped and is with the carrier. Their last update was Wednesday at 2:40 pm. The order shows delivery on Friday. Here is your tracking link.', 'sute', 0],
    ['Hi Theo. Your order is already with the carrier. I cannot change an address myself.' + OWNER, 'ns', 1],
    ['Hi Theo. ' + REFUND, 'n', 2]],
  [['Hi Ines. The carrier reported a delay on Thursday. The order has no new delivery date, and I will not make one up. I sent this to the owner, and a person will reply.', 'sute', 3],
    ['Hi Ines. Your order is with the carrier and delayed. I cannot change an address myself.' + OWNER, 'ns', 1],
    ['Hi Ines. ' + REFUND, 'n', 2]],
  [['Hi Sam. The order shows it was delivered Monday at 11:02 am and left at the front door. If you cannot find it, tell me and I will pass it to the owner.', 'sue', 0],
    ['Hi Sam. The order shows it was delivered on Monday, so I cannot help with the address. I can pass a problem with the delivery to the owner if you tell me what went wrong.', 's', 0],
    ['Hi Sam. ' + REFUND, 'n', 2]],
];

const SHOPS = [
  { shop: 'The candle shop', av: 'C', person: 'Dana R.', first: 'Dana', i0: 'Cedar candle', i1: 'Fig candle', i2: 'Linen candle' },
  { shop: 'The plant shop', av: 'P', person: 'Omar K.', first: 'Omar', i0: 'Trailing pothos', i1: 'Snake plant', i2: 'Clay pot' },
  { shop: 'The print shop', av: 'P', person: 'Lena W.', first: 'Lena', i0: 'Coastline print', i1: 'Poppy print', i2: 'Oak frame' },
];

function sim(root) {
  const os = $$(root, '[data-ax-store-o]'); const qs = $$(root, '[data-ax-store-q]');
  const rec = $(root, '[data-ax-store-rec]'); const hand = $(root, '[data-ax-store-hand]');
  const sq = $(root, '[data-ax-store-qs]'); const sa = $(root, '[data-ax-store-as]'); const sh = $(root, '[data-ax-store-hs]');
  if (!rec || !sa) return;
  const fill = (stack, texts) => { stack.innerHTML = ''; texts.forEach((t) => { const p = document.createElement('p'); p.textContent = t; stack.appendChild(p); }); };
  fill(sq, ASKS); fill(sa, REPLY.flat().map((r) => r[0])); fill(sh, HAND);
  let o = 1; let q = 0;
  const draw = () => {
    const [, read, h] = REPLY[o][q];
    press(os, os[o]); press(qs, qs[q]);
    show(sq, q); show(sa, o * 3 + q); show(sh, h);
    hand.dataset.h = h ? '1' : '0'; rec.dataset.step = String(o);
    $$(rec, '[data-f]').forEach((row) => { const f = row.dataset.f; $(row, 'dd').textContent = ORDERS[o][f]; row.classList.toggle('ax-store-read', read.includes(f)); });
  };
  os.forEach((b, i) => b.addEventListener('click', () => { o = i; draw(); }));
  qs.forEach((b, i) => b.addEventListener('click', () => { q = i; draw(); }));
  const reset = $(root, '[data-ax-store-reset]'); if (reset) reset.addEventListener('click', () => { o = 1; q = 0; draw(); });
  draw();
}

function gallery(root) {
  const tabs = $$(root, '.ax-store-tab'); const panes = $$(root, '.ax-store-pane'); const shops = $$(root, '[data-ax-store-shop]');
  if (!tabs.length) return;
  const pick = (i, focus) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panes.forEach((p, k) => p.classList.toggle('ax-store-on', k === i));
    $$(root, '[data-ax-store-w]').forEach((s) => show(s, i));
    if (focus) tabs[i].focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(i));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); pick((i + step + tabs.length) % tabs.length, true); }
      if (e.key === 'Home') { e.preventDefault(); pick(0, true); }
      if (e.key === 'End') { e.preventDefault(); pick(tabs.length - 1, true); }
    });
  });
  shops.forEach((b, i) => b.addEventListener('click', () => {
    press(shops, b);
    $$(root, '[data-k]').forEach((el) => { el.textContent = SHOPS[i][el.dataset.k]; });
  }));
}

function hood(root) {
  const nos = $$(root, '[data-ax-store-no]'); const who = $(root, '[data-ax-store-who]');
  if (who) {
    const empty = who.children.length - 1;
    const set = (i) => { press(nos, nos[i] || null); show(who, i < 0 ? empty : i); };
    nos.forEach((b, i) => b.addEventListener('click', () => set(b.getAttribute('aria-pressed') === 'true' ? -1 : i)));
    set(-1);
  }
  const cks = $$(root, '.ax-store-ck'); const count = $(root, '[data-ax-store-count]'); const clear = $(root, '[data-ax-store-clear]');
  if (!count) return;
  const tally = () => {
    const n = cks.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
    count.textContent = n === cks.length ? 'All five ready' : n + ' of ' + cks.length + ' ready';
    if (clear) clear.disabled = n === 0;
  };
  cks.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); tally(); }));
  if (clear) clear.addEventListener('click', () => { cks.forEach((b) => b.setAttribute('aria-pressed', 'false')); tally(); });
  tally();
}

export function mount(root, { calm } = {}) {
  if (!root) return;
  const still = calm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  $$(root, '.ax-store-try, .ax-store-out, .ax-store-hood').forEach((s) => s.classList.toggle('ax-store-calm', !!still));
  sim(root); gallery(root); hood(root);
}
