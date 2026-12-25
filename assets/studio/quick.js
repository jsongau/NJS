// Quick request on the fitness home (2026-12-25): a sheet with a focus, a place, a name and an email. It sends an
// ordinary fitness lead through lead-intake with no day or time, and says so in the message, so Jay replies to set
// one. The buttons that open it are real links to the full booking page; this only steps in when script runs.
import { track } from './track.js';
import { haptic } from './haptics.js';

const ENDPOINT = 'https://cedunmyttprzgslthuyk.supabase.co/functions/v1/lead-intake';
// What the arena and the labs call a focus, mapped to the names lead-intake accepts.
const FOCUS = { boxing: 'boxing', kickboxing: 'kickboxing', mobility: 'mobility', 'mobility-and-yoga': 'mobility', yoga: 'mobility', muscle: 'muscle', conditioning: 'conditioning', pilates: 'pilates', 'reformer-pilates': 'pilates' };
const NAME = { boxing: 'Boxing', kickboxing: 'Kickboxing', mobility: 'Yoga', muscle: 'Strength', conditioning: 'Cardio', pilates: 'Pilates' };

export function mountQuick() {
  const dlg = document.querySelector('[data-qk]'); if (!dlg || typeof dlg.showModal !== 'function') return;
  const $ = (s) => dlg.querySelector(s), $$ = (s) => [...dlg.querySelectorAll(s)];
  const form = $('[data-qk-form]'), pass = $('[data-qk-pass]'), err = $('[data-qk-err]'), send = $('[data-qk-send]'), full = $('[data-qk-full]');
  const focusB = $$('[data-qk-focus] [data-v]'), whereB = $$('[data-qk-where] [data-v]');
  const pick = (list, v) => list.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  const picked = (list) => (list.find((b) => b.getAttribute('aria-pressed') === 'true') || {}).dataset;
  const showAll = () => { $$('[data-qk-more]').forEach((b) => { b.hidden = false; }); const m = $('[data-qk-all]'); if (m) m.hidden = true; };
  const open = (href) => { const u = new URL(href, location.href), f = FOCUS[u.searchParams.get('focus') || '']; form.hidden = false; pass.hidden = true; err.textContent = '';
    if (f) { pick(focusB, f); const b = focusB.find((x) => x.dataset.v === f); if (b && b.hidden) showAll(); } full.href = u.pathname + u.search;
    dlg.showModal(); track('book_step', { detail: 'quick_open' }); haptic('select'); };
  const close = () => { if (dlg.open) dlg.close(); };
  // Openers: the hero's booking button and the arena's booking link. Modified clicks keep the browser's own behaviour.
  document.addEventListener('click', (e) => { const a = e.target.closest('.nf-hero .nf-ctas a[href^="/fitness/book"], [data-ar-book]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(a.getAttribute('href')); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-qk-x]')) { close(); return; }
    const f = e.target.closest('[data-qk-focus] [data-v]'), w = e.target.closest('[data-qk-where] [data-v]');
    if (f) { pick(focusB, f.getAttribute('aria-pressed') === 'true' ? '' : f.dataset.v); haptic('tick'); } else if (w) { pick(whereB, w.dataset.v); haptic('tick'); } else if (e.target.closest('[data-qk-all]')) showAll(); });
  form.addEventListener('submit', async (e) => { e.preventDefault(); err.textContent = '';
    const d = new FormData(form), name = String(d.get('name') || '').trim(), email = String(d.get('email') || '').trim(), phone = String(d.get('phone') || '').trim();
    if (!name) { err.textContent = 'Add your name so I know who to reply to.'; form.elements.name.focus(); haptic('warn'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'That email looks off. Check it so my reply reaches you.'; form.elements.email.focus(); haptic('warn'); return; }
    const fo = picked(focusB), wh = picked(whereB) || whereB[0].dataset;
    const body = { door: 'train', name, email, phone: phone || null, location: wh.v, city: null, company_website: String(d.get('company_website') || ''),
      message: '[Quick request from the fitness home. No day or time picked yet: reply to set one.]', page: location.pathname, referrer: document.referrer || null,
      meta: { entry: 'hero_card', pack: '12-pack', focus: fo ? [fo.v] : undefined } };
    send.disabled = true; const label = send.firstChild.textContent; send.firstChild.textContent = 'Sending';
    let ok = false, status = 0; try { const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); status = r.status; ok = r.ok; } catch (x) { /* offline or blocked */ }
    send.disabled = false; send.firstChild.textContent = label;
    if (!ok) { err.textContent = status === 429 ? 'That is a few requests in a row. Give it ten minutes, or use the full booking page.' : 'That did not send. Check your connection and try again, or use the full booking page.'; haptic('warn'); return; }
    track('lead_sent', { business_type: 'train', detail: '12-pack:' + wh.v }); track('book_step', { detail: 'quick_sent' }); haptic('done');
    $('[data-qk-what]').textContent = 'Sent: ' + (fo ? NAME[fo.v] + ', ' : '') + wh.n; form.hidden = true; pass.hidden = false; form.reset(); $('[data-qk-done]').focus(); });
  // The barcode strip on the pass is decoration, built once.
  const bc = $('.qk-bc'); if (bc) bc.innerHTML = Array.from({ length: 34 }, (_, i) => '<i style="width:' + (i % 5 === 0 ? 1 : i % 3 === 0 ? 4 : 2) + 'px"></i>').join('');
}
