// NJS Athletes: the roster deck, an athlete's page, and the sponsor sheet. The sheet is the only part that sends
// anything: a sponsorship request through lead-intake, the same way the booking forms do. Events carry no names.
import { track } from './track.js';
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
    const real = (x) => /^\d+$/.test(x.dataset.athCard);
    $('[data-ath-count]', sel).textContent = c.dataset.athCard === 'open' ? 'Your spot' : c.dataset.athCard === 'gift' ? 'Sponsor a spot' : (list.filter(real).indexOf(c) + 1) + ' of ' + list.filter(real).length;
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
  if (shuf) shuf.addEventListener('click', () => {
    const pool = live().filter((c) => c !== on && /^\d+$/.test(c.dataset.athCard)); if (!pool.length) return;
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

// The sponsor sheet. A button with data-ath-sponsor opens it for an athlete, a guest instructor, or (mode "gift")
// someone the sponsor names. It sends a request; Jay replies with a payment link. Nothing is charged here.
const sheet = $('[data-ath-sp]');
if (sheet) {
  const ENDPOINT = 'https://cedunmyttprzgslthuyk.supabase.co/functions/v1/lead-intake';
  const form = $('[data-ath-sp-form]', sheet); const done = $('[data-ath-sp-done]', sheet); const err = $('[data-ath-sp-err]', sheet);
  const their = $('[data-ath-sp-their]', sheet); const tiers = $('[data-ath-sp-tiers]', sheet); const focus = $('[data-ath-sp-focus]', sheet);
  let ctx = { mode: 'gift', who: '' };
  const sync = () => { const t = form.elements.tier && [...form.querySelectorAll('[name=tier]')].find((r) => r.checked); focus.hidden = !(ctx.mode !== 'athlete' || (t && t.value === 'session')); };
  const open = (mode, who, wants, tier) => {
    ctx = { mode, who: who || '' }; form.hidden = false; done.hidden = true; err.textContent = '';
    their.hidden = mode !== 'gift'; tiers.hidden = mode !== 'athlete';
    $('[data-ath-sp-h]', sheet).textContent = mode === 'gift' ? 'Who are you putting on my roster?' : mode === 'instructor' ? 'Buy ' + who + ' a session' : 'Sponsor ' + who;
    $('[data-ath-sp-lede]', sheet).textContent = mode === 'gift' ? 'You sponsor their first private session with me. I reach out to them, we train, and their page begins.' : mode === 'instructor' ? 'You sponsor a private session with me for ' + who + '. I coach it, film it and post it on their page.' : 'Pick what you want to back. ' + who.split(' ')[0] + ' sends your reward after the session.';
    if (wants) { const o = [...form.elements.focus.options].find((x) => x.text.toLowerCase() === wants.toLowerCase()); if (o) form.elements.focus.value = o.text; }
    if (tier) { const r = [...form.querySelectorAll('[name=tier]')].find((x) => x.value === tier); if (r) r.checked = true; }
    sync(); if (!sheet.open) sheet.showModal(); track('sponsor_click', { detail: mode });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ath-sponsor]'); if (!b) return;
    e.preventDefault(); open(b.dataset.mode || 'gift', b.dataset.who, b.dataset.wants, b.dataset.tier);
  });
  form.addEventListener('change', sync);
  form.addEventListener('input', () => { err.textContent = ''; });
  $$('[data-ath-sp-close]', sheet).forEach((b) => b.addEventListener('click', () => sheet.close()));
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = new FormData(form);
    const name = String(d.get('name') || '').trim(); const email = String(d.get('email') || '').trim(); const whom = ctx.mode === 'gift' ? String(d.get('their') || '').trim() : ctx.who;
    if (ctx.mode === 'gift' && !whom) { err.textContent = 'Add their name so I know who you are sponsoring.'; form.elements.their.focus(); return; }
    if (!name) { err.textContent = 'Add your name.'; form.elements.name.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'Add an email I can send the payment link to.'; form.elements.email.focus(); return; }
    const tier = ctx.mode === 'athlete' ? form.querySelector('[name=tier]:checked') : null;
    const what = tier ? tier.dataset.label : 'A private session';
    const note = String(d.get('note') || '').trim();
    const message = '[Sponsorship request from the roster. For: ' + whom + ' (' + (ctx.mode === 'gift' ? 'someone they know, not on the roster yet' : ctx.mode) + '). What: ' + what + '.' + (focus.hidden ? '' : ' Session focus: ' + d.get('focus') + '.') + ' Show sponsor name on the page: ' + (d.get('anon') ? 'no' : 'yes') + '. Reply with a payment link; nothing was charged.]' + (note ? ' Note for them: ' + note : '');
    const send = $('[data-ath-sp-send]', sheet); send.disabled = true; const label = send.firstChild.textContent; send.firstChild.textContent = 'Sending';
    let ok = false, status = 0;
    try { const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ door: 'sponsor', name, email, phone: null, location: null, city: null, company_website: String(d.get('company_website') || ''), message, page: location.pathname, referrer: document.referrer || null, meta: {} }) }); status = r.status; ok = r.ok; } catch (x) { /* offline or blocked */ }
    send.disabled = false; send.firstChild.textContent = label;
    if (!ok) { err.textContent = status === 429 ? 'That is a few requests in a row. Give it ten minutes and send it again.' : 'That did not send. Check your connection and try again.'; return; }
    track('lead_sent', { business_type: 'sponsor', detail: 'roster:' + ctx.mode });
    $('[data-ath-sp-thanks]', sheet).textContent = 'You are in ' + (whom.split(' ')[0] || 'their') + "'s corner."; form.hidden = true; done.hidden = false; form.reset(); $('[data-ath-sp-thanks]', sheet).focus();
  });
  if (location.hash === '#sponsor' && $('[data-ath-card="gift"]')) { const c = $('[data-ath-card="gift"]'); requestAnimationFrame(() => c.scrollIntoView({ block: 'center', inline: 'center' })); }
}
