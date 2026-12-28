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
  const shy = () => { if (!card.hidden) return; box.classList.remove('shy'); const r = (btn.querySelector('.ask-disc') || btn).getBoundingClientRect(); if (!r.width) return;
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
  // Fitness shows plain questions and answers (details), so there is no talk to run.
  if (!log) { card.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) { haptic('tick'); d.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } })); return; }
  const say = (cls, text) => { const p = document.createElement('p'); p.className = 'ask-m ' + cls; p.textContent = text; log.appendChild(p); log.scrollTop = log.scrollHeight; return p; };
  const pause = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  const typed = async (text) => { const w = say('ask-a ask-wait', ''); w.innerHTML = '<i></i><i></i><i></i>'; await pause(Math.min(1100, 380 + text.length * 9)); w.className = 'ask-m ask-a'; w.textContent = text; log.scrollTop = log.scrollHeight; };
  // The guided talk. Picks are kept only in this object, for this visit; nothing is stored or sent.
  let flow = null, vars = {}, run = 0; try { flow = JSON.parse(box.querySelector('[data-ask-flow]').textContent); } catch (e) { /* the questions below still work */ }
  const fill = (t) => t.replace(/\{(\w+)\}/g, (m, k) => (vars[k] === undefined ? '' : vars[k]));
  const go = async (id, fresh) => { const node = flow && flow[id]; if (!node) return; const me = ++run;
    if (fresh) { vars = {}; log.textContent = ''; }
    for (const line of node.say) { const t = fill(line).trim(); if (!t) continue; await typed(t); if (me !== run) return; }
    const set = document.createElement('div'); set.className = 'ask-ch'; set.setAttribute('role', 'group');
    (node.opts || []).forEach(([label, next, keep]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { haptic('tick'); Object.assign(vars, keep || {}); set.remove(); say('ask-u', label); go(next); }); set.appendChild(b); });
    (node.acts || []).forEach(([label, kind, target], n) => { const href = fill(target); let el;
      if (kind === 'go') { el = document.createElement('button'); el.type = 'button'; el.className = 'ask-quiet'; el.addEventListener('click', () => { haptic('tick'); go(href, href === 'start'); }); }
      else if (kind === 'call') { el = document.createElement('button'); el.type = 'button'; el.dataset.call = 'ask'; el.dataset.askShut = ''; }
      else { el = document.createElement('a'); el.href = href; if (kind === 'quick') el.dataset.qkOpen = ''; el.dataset.askShut = ''; }
      if (n === 0) el.classList.add('ask-main'); el.append(label); set.appendChild(el); });
    log.appendChild(set); log.scrollTop = log.scrollHeight;
    if (id === 'plan' && box.dataset.ask === 'fit') track('fit_tab', { detail: 'ask_plan' }); };
  let started = false; box.querySelector('[data-ask-btn]').addEventListener('click', () => { if (!started && flow) { started = true; go('start', true); } });
  const re = box.querySelector('[data-ask-restart]'); if (re) re.addEventListener('click', () => { haptic('tick'); go('start', true); });
  qs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; b.disabled = true; haptic('tick'); say('ask-u', b.textContent); typed(b.dataset.a); });
}
