// NJS Athletes: the roster picker and an athlete's page. Reads the page, never sends anything.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// The roster: a deck of cards in a native scroll-snap row (a phone swipes it with no help from here), a strip of
// faces that jump to a card, discipline tiles that narrow both, and a shuffle. The script marks the centred card.
const sel = $('[data-ath-sel]');
if (sel) {
  const deck = $('[data-ath-deck]', sel); const cards = $$('[data-ath-card]', sel); const rings = $$('[data-ath-ring]', sel);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = () => cards.filter((c) => !c.hidden);
  let on = null;
  const mark = (c) => {
    if (!c || c === on) return; on = c;
    cards.forEach((x) => x.classList.toggle('is-on', x === c));
    rings.forEach((r) => (r.dataset.athRing === c.dataset.athCard ? r.setAttribute('aria-current', 'true') : r.removeAttribute('aria-current')));
    const list = live(); const at = list.indexOf(c);
    $('[data-ath-count]', sel).textContent = c.dataset.athCard === 'open' ? 'Your spot' : (at + 1) + ' of ' + list.filter((x) => x.dataset.athCard !== 'open').length;
    $$('[data-ath-go]', sel).forEach((b) => { b.disabled = +b.dataset.athGo < 0 ? at === 0 : at === list.length - 1; });
    const r = rings.find((x) => x.getAttribute('aria-current')); if (r) r.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  };
  const show = (c, jump) => { if (c) deck.scrollTo({ left: c.offsetLeft - (deck.clientWidth - c.offsetWidth) / 2, behavior: jump || calm ? 'auto' : 'smooth' }); };
  const centred = () => { const mid = deck.scrollLeft + deck.clientWidth / 2; return live().reduce((best, c) => (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(best.offsetLeft + best.offsetWidth / 2 - mid) ? c : best)); };
  let tick = 0; deck.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(() => mark(centred())); }, { passive: true });
  const step = (d) => { const list = live(); show(list[Math.max(0, Math.min(list.length - 1, list.indexOf(on) + d))]); };
  $$('[data-ath-go]', sel).forEach((b) => b.addEventListener('click', () => step(+b.dataset.athGo)));
  deck.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } });
  cards.forEach((c) => c.addEventListener('click', (e) => { if (c !== on) { e.preventDefault(); show(c); } }));
  rings.forEach((r) => r.addEventListener('click', () => show(cards.find((c) => c.dataset.athCard === r.dataset.athRing))));
  $$('[data-ath-f]', sel).forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.athF; $$('[data-ath-f]', sel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const fits = (el) => !k || !el.dataset.kinds || el.dataset.kinds.split('|').includes(k);
    cards.forEach((c) => { c.hidden = !fits(c); }); rings.forEach((r) => { r.hidden = !fits(r); });
    on = null; show(live()[0], true); mark(live()[0]);
  }));
  // Shuffle: the faces flash in turn, then the deck lands on someone new.
  const shuf = $('[data-ath-shuf]', sel);
  shuf.addEventListener('click', () => {
    const pool = live().filter((c) => c !== on && c.dataset.athCard !== 'open'); if (!pool.length) return;
    const win = pool[Math.floor(Math.random() * pool.length)];
    shuf.classList.remove('ath-spin'); void shuf.offsetWidth; shuf.classList.add('ath-spin');
    if (calm) { show(win); return; }
    const faces = rings.filter((r) => !r.hidden && r.dataset.athRing !== 'open'); let n = 0;
    const run = setInterval(() => { faces.forEach((f, i) => f.classList.toggle('ath-flash', i === n % faces.length)); n++; if (n > faces.length + 3) { clearInterval(run); faces.forEach((f) => f.classList.remove('ath-flash')); show(win); } }, 90);
  });
  deck.dataset.live = '1'; show(cards[0], true); mark(cards[0]);
}

// An athlete's page: tabs (also opened by #video and so on), videos that load only when played, share.
const tabs = $$('[data-ath-tab]');
const open = (id) => tabs.forEach((t) => { const on = t.dataset.athTab === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#ath-p-' + t.dataset.athTab).hidden = !on; });
tabs.forEach((t, i) => {
  t.addEventListener('click', () => { open(t.dataset.athTab); history.replaceState(null, '', '#' + t.dataset.athTab); });
  t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); });
});
if (tabs.some((t) => t.dataset.athTab === location.hash.slice(1))) open(location.hash.slice(1));
$$('[data-ath-yt]').forEach((b) => b.addEventListener('click', () => {
  const id = b.dataset.athYt;
  if (/^[\w-]{6,20}$/.test(id)) { const f = document.createElement('iframe'); f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0'; b.replaceChildren(f); return; }
  if ($('.ath-say', b)) return;
  const m = document.createElement('span'); m.className = 'ath-say'; m.textContent = 'The video plays right here once its YouTube link is added.'; b.append(m); setTimeout(() => m.remove(), 2600);
}));
const share = $('[data-ath-share]');
if (share) share.addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; setTimeout(() => { share.textContent = 'Share'; }, 1600); } } catch { /* closed the sheet */ }
});
