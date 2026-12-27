// Booking page, luxe pass (2026-12-22). booker.js owns the booking; this only reads the page and decorates it:
// which of the three rooms (day, place, time) is answered, which one is next, the three pills beside Continue,
// and the seal on the booking panel. It changes no booking state and sends nothing.
import { haptic } from './haptics.js';

export function mountBookFx() {
  const bk = document.querySelector('[data-booker]'); if (!bk || !bk.querySelector('.bx-room')) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rooms = { day: bk.querySelector('[data-bx="day"]'), place: bk.querySelector('[data-bx="place"]'), time: bk.querySelector('[data-bx="time"]') };
  const need = bk.querySelector('[data-bx-need]');
  const picked = { day: () => !!bk.querySelector('#dates [aria-pressed="true"]'), place: () => !!bk.querySelector('.locs .loc[aria-pressed="true"]'), time: () => !!bk.querySelector('#rows [aria-pressed="true"], #tiles [aria-pressed="true"]') };
  const was = {}; let first = true;
  const paint = () => {
    let next = null, all = true;
    for (const k of ['day', 'place', 'time']) {
      const ok = picked[k](); rooms[k].classList.toggle('bx-done', ok);
      need.querySelector('[data-need="' + k + '"]').classList.toggle('on', ok);
      if (!ok && !next) next = k; all = all && ok;
      if (!first && ok && !was[k]) haptic('select');
      was[k] = ok;
    }
    for (const k in rooms) rooms[k].classList.toggle('bx-next', k === next);
    if (all && !bk.classList.contains('bx-ready') && !first) haptic('done');
    bk.classList.toggle('bx-ready', all);
    const step = bk.querySelector('.bk-steps [aria-current="step"]'); bk.dataset.bxStep = step ? step.dataset.go : '0';
    first = false;
  };
  // A pill jumps to its room, so "what is missing" is one tap away.
  need.addEventListener('click', (e) => { const li = e.target.closest('[data-need]'); if (!li) return; haptic('tap'); rooms[li.dataset.need].scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); });
  // The panel's values slide in when they change.
  const dds = [...bk.querySelectorAll('.sum dd, .sum #s-total')]; const text = new Map(dds.map((d) => [d, d.textContent]));
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; paint();
    dds.forEach((d) => { if (text.get(d) !== d.textContent) { text.set(d, d.textContent); d.classList.remove('bx-new'); void d.offsetWidth; d.classList.add('bx-new'); } }); }); })
    .observe(bk, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current'] });
  // The guide light (2026-12-27): a small ember that flies to whatever comes next, the way a game points at the next door.
  // It reads the page and never changes the booking. Decorative, so it is hidden from assistive tech: the progress rail
  // already says what is next in words.
  const g = document.createElement('div'); g.className = 'gd'; g.setAttribute('aria-hidden', 'true'); g.hidden = true;
  g.innerHTML = '<i class="gd-orb"><u></u><u></u><u></u><svg viewBox="0 0 56 48" fill="none"><defs><linearGradient id="gd-w" x1="6" y1="4" x2="30" y2="26" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE3B0"/><stop offset=".55" stop-color="#FF8A6B"/><stop offset="1" stop-color="#B4472A"/></linearGradient></defs><path class="gd-w2" d="M27 23C25 12 19 5 9 2c5 5 8 11 9 18z" fill="url(#gd-w)" opacity=".55"/><path class="gd-w1" d="M29 23C30 12 26 5 18 1c3 6 4 12 3 20z" fill="url(#gd-w)"/><path d="M14 30l-11 2 9 2-7 6 12-5z" fill="#121416"/><path d="M15 31c2-7 10-11 18-9 5 1 7 5 6 8-6 5-16 6-24 1z" fill="#121416"/><path d="M38 26l15 9-14-4z" fill="#121416"/><path d="M21 30c3-3 8-4 12-3" stroke="#FFD9A0" stroke-width="1.400" stroke-linecap="round"/></svg></i><span class="gd-say"></span>';
  document.body.appendChild(g);
  const say = g.querySelector('.gd-say'), q0 = new URLSearchParams(location.search);
  const touched = { day: false, place: !!q0.get('loc') }; let last = null, moved = false;
  const stepNow = () => [...bk.querySelectorAll('.bk-steps button')].findIndex((b) => b.hasAttribute('aria-current'));
  const goal = () => {
    if (bk.dataset.sent === '1') return null;
    const step = stepNow(), nd = bk.dataset.need || '', next = bk.querySelector('#next');
    if (step === 0) {
      if (!nd) return [next, 'You are set. Continue'];
      if (!touched.day && !touched.place) return [rooms.day && rooms.day.querySelector('.sub-h'), 'Start here: pick your day'];
      if (!touched.place) return [rooms.place && rooms.place.querySelector('.sub-h'), 'Now pick your place'];
      if (nd === 'zip') return [bk.querySelector('#bk-where .where-h'), 'Tell me where to meet you'];
      return [rooms.time && rooms.time.querySelector('.sub-h'), 'Now pick your time'];
    }
    if (step === 1) return [next, 'Pick a focus if you like, then continue'];
    const nm = bk.querySelector('#bk-name'), em = bk.querySelector('#bk-email');
    if (nm && !nm.value.trim()) return [nm, 'Your name'];
    if (em && !em.value.trim()) return [em, 'Your email'];
    return [next, 'Send it to me'];
  };
  const fly = (scroll) => {
    const t = goal(); const el = t && t[0];
    if (!el || !el.getClientRects().length || ['fixed', 'sticky'].includes(getComputedStyle(el.closest('.nav') || el).position)) { g.hidden = true; last = null; return; }
    const r = el.getBoundingClientRect(); g.hidden = false; say.textContent = t[1];
    // It perches above its target's top left corner and never sits on the words.
    g.style.translate = Math.round(r.left + scrollX - 6) + 'px ' + Math.round(r.top + scrollY - 56) + 'px';
    if (el !== last) { last = el; g.classList.remove('gd-land'); void g.offsetWidth; g.classList.add('gd-land');
      if (scroll && moved && (r.top > innerHeight - 140 || r.top < 90)) el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
  };
  let gq = 0; const later = (scroll) => { clearTimeout(gq); gq = setTimeout(() => fly(scroll), 80); };
  document.addEventListener('click', (e) => { const t = e.target; if (!t.closest) return;
    if (t.closest('#dates .date, button.bkc-d, .bkw-plate, [data-bkw-sug] button')) { touched.day = true; moved = true; }
    if (t.closest('.locs .loc, [data-bh-loc], [data-pin], [data-sq="where"]')) { touched.place = true; moved = true; }
    later(true); }, true);
  bk.addEventListener('change', (e) => { if (e.target.matches('[data-sq="where"]')) touched.place = true; if (e.target.matches('[data-sq="day"]')) touched.day = true; later(true); });
  bk.addEventListener('input', () => later(false)); addEventListener('resize', () => later(false));
  if (window.ResizeObserver) new ResizeObserver(() => later(false)).observe(bk);
  setTimeout(() => fly(false), 700);
  // The progress dock (2026-12-27): the step tabs and the five part bar, folded into one small bar that stays under the
  // header while the booking is on screen. It mirrors the bar booker.js keeps (hidden on wide screens) and a tap presses
  // that bar's own button, so it holds no state of its own.
  const src = bk.querySelector('[data-bkp]');
  if (src) {
    const dock = document.createElement('nav'); dock.className = 'bkd'; dock.setAttribute('aria-label', 'Your booking progress'); dock.hidden = true;
    document.body.appendChild(dock);
    const TICK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.500 6.300l2.300 2.300 4.700-5.200"/></svg>';
    const place = () => { const on = matchMedia('(min-width: 961px)').matches && bk.getBoundingClientRect().top < innerHeight * .72 && bk.getBoundingClientRect().bottom > 220 && bk.dataset.sent !== '1';
      dock.hidden = !on; if (!on) return; const col = (rooms.day && rooms.day.getClientRects().length ? rooms.day : bk.querySelector('.nav') || bk).getBoundingClientRect();
      dock.style.left = Math.round(col.left + col.width / 2) + 'px'; dock.style.maxWidth = Math.round(col.width) + 'px'; };
    const sync = () => { const btns = [...src.querySelectorAll('[data-bkp-go]')]; if (!btns.length) return;
      const n = src.querySelector('[data-bkp-n]'), nx = src.querySelector('[data-bkp-next]');
      const html = btns.map((b, i) => '<button type="button" data-bkd="' + i + '" class="' + (b.classList.contains('is-done') ? 'is-done' : '') + (b.classList.contains('is-next') ? ' is-next' : '') + '"' + (b.disabled ? ' disabled' : '') + '><i>' + TICK + '</i><span>' + b.textContent.trim() + '</span></button>').join('') +
        '<p><b>' + (n ? n.textContent : '') + '</b><span>' + (nx ? nx.textContent : '') + '</span></p>';
      if (dock.dataset.h !== html) { dock.dataset.h = html; dock.innerHTML = html; } place(); };
    dock.addEventListener('click', (e) => { const b = e.target.closest('[data-bkd]'); if (!b) return; const t = src.querySelectorAll('[data-bkp-go]')[+b.dataset.bkd]; if (t) t.click(); });
    new MutationObserver(sync).observe(src, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'disabled'] });
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); sync();
  }
  paint();
}
