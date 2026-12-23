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
  paint();
}
