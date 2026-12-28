// Quick request on the fitness home (2026-12-25): a sheet with a focus, a place, a name and an email. It sends an
// ordinary fitness lead through lead-intake with no day or time, and says so in the message, so Jay replies to set
// one. The buttons that open it are real links to the full booking page; this only steps in when script runs.
import { track } from './track.js';
import { haptic } from './haptics.js';

const ENDPOINT = 'https://cedunmyttprzgslthuyk.supabase.co/functions/v1/lead-intake';
// What the arena and the labs call a focus, mapped to the names lead-intake accepts.
// The goals are the same seven, with the same names, as the focus picker on the page (PICKS in build-pages.mjs).
const FOCUS = { muscle: 'muscle', 'muscle-building': 'muscle', 'fat-loss': 'fat-loss', shoulders: 'clubs', 'shoulder-strength': 'clubs', boxing: 'boxing', kickboxing: 'kickboxing', 'muay-thai': 'muay-thai', conditioning: 'conditioning', mobility: 'mobility', clubs: 'clubs', 'clubs-and-maces': 'clubs', core: 'core', 'mobility-and-yoga': 'mobility', yoga: 'yoga', 'yoga-and-pilates': 'yoga', pilates: 'pilates', 'reformer-pilates': 'pilates' };

export function mountQuick() {
  const dlg = document.querySelector('[data-qk]'); if (!dlg || typeof dlg.showModal !== 'function') return;
  const $ = (s) => dlg.querySelector(s), $$ = (s) => [...dlg.querySelectorAll(s)];
  const form = $('[data-qk-form]'), pass = $('[data-qk-pass]'), err = $('[data-qk-err]'), send = $('[data-qk-send]'), full = $('[data-qk-full]');
  const focusB = $$('[data-qk-focus] [data-v]'), whereB = $$('[data-qk-where] [data-v]');
  const pick = (list, v) => list.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  const only = (list, btn) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  const picked = (list) => (list.find((b) => b.getAttribute('aria-pressed') === 'true') || {}).dataset;
  const goals = () => focusB.filter((b) => b.getAttribute('aria-pressed') === 'true');
  // The second way out: the full booking page with what is picked here already filled in. Los Angeles is not open to
  // book yet, so there the button says so and does nothing. The place link jumps to that place on the page.
  const see = $('[data-qk-see]'), fullT = $('[data-qk-full-t]');
  const sync = () => { const wh = picked(whereB) || whereB[0].dataset, loc = wh.v || wh.book || '', fo = goals().map((b) => b.dataset.v);
    full.href = '/fitness/book?pack=12' + (loc ? '&loc=' + loc : '') + (fo.length ? '&focus=' + fo.join(',') : '');
    full.setAttribute('aria-disabled', 'false'); fullT.textContent = wh.area ? 'Pick a time in North OC for now' : 'Pick my day and time now';
    see.style.visibility = wh.see ? '' : 'hidden'; if (wh.see) see.href = '#' + wh.see;
    // Member pricing only makes sense at one of the three gyms.
    const gym = ['brea', 'rancho-santa-margarita', 'corona'].includes(wh.v); memL.classList.toggle('off', !gym); memB.disabled = !gym; if (!gym) memB.checked = false;
    send.firstChild.textContent = memB.checked ? 'Inquire About Member Pricing' : 'Send my request'; };
  let invite = false;
  const memL = $('[data-qk-mem]'), memB = memL.querySelector('input'); memB.addEventListener('change', () => { haptic('tick'); sync(); });
  const open = (href) => { const u = new URL(href, location.href), fs = (u.searchParams.get('focus') || '').split(',').map((x) => FOCUS[x]).filter(Boolean).slice(0, 2), lc = u.searchParams.get('loc'); invite = u.searchParams.get('invite') === '1'; form.hidden = false; pass.hidden = true; err.textContent = '';
    focusB.forEach((b) => b.setAttribute('aria-pressed', String(fs.includes(b.dataset.v)))); const wb = lc && whereB.find((b) => (b.dataset.v || b.dataset.book) === lc); if (wb) only(whereB, wb); sync();
    dlg.showModal(); track('book_step', { detail: 'quick_open' }); haptic('select'); };
  const close = () => { if (dlg.open) dlg.close(); };
  // Openers: the hero's booking button and the arena's booking link. Modified clicks keep the browser's own behaviour.
  document.addEventListener('click', (e) => { const a = e.target.closest('.nf-hero .nf-ctas a[href^="/fitness/book"], [data-ar-book], [data-qk-open]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(a.getAttribute('href')); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-qk-x]')) { close(); return; }
    if (e.target.closest('[data-qk-see]')) { close(); return; }
    if (e.target.closest('[data-qk-full]')) { if (full.getAttribute('aria-disabled') === 'true') { e.preventDefault(); haptic('warn'); } else track('book_step', { detail: 'quick_to_book' }); return; }
    const f = e.target.closest('[data-qk-focus] [data-v]'), w = e.target.closest('[data-qk-where] [data-v]');
    if (f) { const on = f.getAttribute('aria-pressed') === 'true'; if (!on && goals().length >= 2) goals()[0].setAttribute('aria-pressed', 'false'); f.setAttribute('aria-pressed', String(!on)); haptic('tick'); sync(); } else if (w) { only(whereB, w); haptic('tick'); sync(); } });
  form.addEventListener('submit', async (e) => { e.preventDefault(); err.textContent = '';
    const d = new FormData(form), name = String(d.get('name') || '').trim(), email = String(d.get('email') || '').trim(), phone = String(d.get('phone') || '').trim();
    if (!name) { err.textContent = 'Add your name so I know who to reply to.'; form.elements.name.focus(); haptic('warn'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'That email looks off. Check it so my reply reaches you.'; form.elements.email.focus(); haptic('warn'); return; }
    const fo = goals().map((b) => b.dataset), wh = picked(whereB) || whereB[0].dataset;
    // Two places have no location value the database accepts (a place they choose, and LA before it opens): they go as
    // no location, with the place written into the message, so the request still lands.
    const more = fo.filter((x) => x.x).map((x) => x.n);
    const where = (wh.own ? ' Place: their residence (in-home training).' : wh.area ? ' Place: Los Angeles, which is coming soon. North OC is the closest gym for now, or in-home at their residence.' : '') + (more.length ? ' Focus also: ' + more.join(', ') + '.' : '') + (invite ? ' Asked for a client portal invite.' : '');
    const member = memB.checked && !memB.disabled;
    const body = { door: 'train', name, email, phone: phone || null, location: wh.v || null, city: null, company_website: String(d.get('company_website') || ''),
      message: (member ? '[Member pricing inquiry. Agreed: Nathan or the gym\'s fitness manager may contact me about this request.] ' : '') + '[Quick request from the fitness home. No day or time picked yet: reply to set one.' + where + ']', page: location.pathname, referrer: document.referrer || null,
      meta: { entry: 'hero_card', pack: '12-pack', focus: fo.some((x) => !x.x) ? fo.filter((x) => !x.x).map((x) => x.v) : undefined, area: wh.area || undefined, member: member || undefined } };
    send.disabled = true; const label = send.firstChild.textContent; send.firstChild.textContent = 'Sending';
    let ok = false, status = 0; try { const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); status = r.status; ok = r.ok; } catch (x) { /* offline or blocked */ }
    send.disabled = false; send.firstChild.textContent = label; sync();
    if (!ok) { err.textContent = status === 429 ? 'That is a few requests in a row. Give it ten minutes, or use the full booking page.' : 'That did not send. Check your connection and try again, or use the full booking page.'; haptic('warn'); return; }
    track('lead_sent', { business_type: 'train', detail: '12-pack:' + (wh.v || (wh.own ? 'own-place' : 'la')) }); track('book_step', { detail: 'quick_sent' }); haptic('done');
    $('[data-qk-what]').textContent = 'Sent: ' + (fo.length ? fo.map((x) => x.n).join(' and ') + ', ' : '') + wh.n; form.hidden = true; pass.hidden = false; form.reset(); $('[data-qk-done]').focus(); });
  // The barcode strip on the pass is decoration, built once.
  const bc = $('.qk-bc'); if (bc) bc.innerHTML = Array.from({ length: 34 }, (_, i) => '<i style="width:' + (i % 5 === 0 ? 1 : i % 3 === 0 ? 4 : 2) + 'px"></i>').join('');
}
