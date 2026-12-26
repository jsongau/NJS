// Floaters on the two homes (2026-12-25). [data-ask] is the ask floater: questions with written answers, shown as a
// chat. It is scripted and its header says so. [data-pop] is a plain card that opens from a button (the demos floater).
// Both close on Escape or a tap outside, and step aside when they would sit on a link or a button.
import { track } from './track.js';
import { haptic } from './haptics.js';

function pop(box, btn, card, onOpen) {
  const set = (open) => { card.hidden = !open; box.classList.toggle('on', open); btn.setAttribute('aria-expanded', String(open)); if (open) box.classList.remove('shy'); };
  btn.addEventListener('click', () => { const open = card.hidden; set(open); if (open) { haptic('tap'); onOpen && onOpen(); (card.querySelector('[data-ask-close], [data-pop-close]') || card).focus({ preventScroll: true }); } });
  card.addEventListener('click', (e) => { if (e.target.closest('[data-ask-close], [data-pop-close]')) { set(false); btn.focus({ preventScroll: true }); } else if (e.target.closest('[data-ask-shut], a[href]')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !card.hidden) { set(false); btn.focus({ preventScroll: true }); } });
  addEventListener('pointerdown', (e) => { if (!card.hidden && !box.contains(e.target)) set(false); });
  let timer = 0;
  const shy = () => { if (!card.hidden) return; box.classList.remove('shy'); const r = btn.querySelector('.ask-disc').getBoundingClientRect(); if (!r.width) return;
    const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((el) => !box.contains(el));
    if (under && under.closest('a, button, input, select, textarea, summary, label')) box.classList.add('shy'); };
  addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(shy, 180); }, { passive: true }); addEventListener('resize', shy);
}

export function mountAsk() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-pop]').forEach((box) => pop(box, box.querySelector('[data-pop-btn]'), box.querySelector('[role="dialog"]'), null));
  const box = document.querySelector('[data-ask]'); if (!box) return;
  const card = box.querySelector('.ask-card'), log = box.querySelector('[data-ask-log]'), qs = box.querySelector('[data-ask-qs]');
  pop(box, box.querySelector('[data-ask-btn]'), card, () => { if (box.dataset.ask === 'fit') track('fit_tab', { detail: 'ask_open' }); });
  const say = (cls, text) => { const p = document.createElement('p'); p.className = 'ask-m ' + cls; p.textContent = text; log.appendChild(p); log.scrollTop = log.scrollHeight; return p; };
  qs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; b.disabled = true; haptic('tick'); say('ask-u', b.textContent);
    const wait = say('ask-a ask-wait', ''); wait.innerHTML = '<i></i><i></i><i></i>';
    setTimeout(() => { wait.className = 'ask-m ask-a'; wait.textContent = b.dataset.a; log.scrollTop = log.scrollHeight; }, calm ? 0 : 600); });
}
