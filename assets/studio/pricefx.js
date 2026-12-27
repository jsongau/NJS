// Price at checkout (2026-12-24). No price shows on the booking page until the last step. There, this builds
// the "Your price" card from the picked place button in nf-booker.html: what is in the pack, the pack price,
// and a crossed-out comparison ONLY where the button carries one (data-px-was). A comparison must be a price
// Jay really charges: today that is the in-home pack against twelve single sessions. Never invent one.
// A gym member can switch the card to a pricing inquiry; booker.js sends it and saves the consent sentence.
import { track } from './track.js';
import { haptic } from './haptics.js';

export function mountPriceFx() {
  const bk = document.querySelector('[data-booker]'), px = bk && bk.querySelector('[data-px]'); if (!px) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => px.querySelector(s);
  const mem = $('[data-px-mem]'), ok = $('[data-px-ok]');
  // A link from the member door on the fitness home arrives with ?member=1: the box starts ticked (paint() unticks it away from a gym).
  if (new URLSearchParams(location.search).get('member') === '1' && mem) mem.checked = true;
  let shown = '', counted = '';
  // The manager special is a request, never a discount shown here: it only writes the code MANAGER into the promo fields, and the
  // gym's fitness manager decides what applies. A code the visitor typed themselves is left alone.
  const mgr = $('[data-px-mgr-box]'), codes = () => [...bk.querySelectorAll('[data-bk-promo]')];
  const setCode = (on) => codes().forEach((i) => { if (on ? !i.value.trim() : i.value.trim().toUpperCase() === 'MANAGER') i.value = on ? 'MANAGER' : ''; });
  mgr.addEventListener('change', () => { haptic('select'); setCode(mgr.checked); $('[data-px-mgr-t]').textContent = mgr.checked ? 'Code MANAGER added. The gym\'s fitness manager confirms what applies.' : 'Adds the code MANAGER to your request. The gym\'s fitness manager confirms what applies.'; });
  const money = (t) => { const n = Number(String(t).replace(/[^0-9.]/g, '')); return /^\$[\d,]+$/.test(t) && n ? n : null; };
  // The price counts up once per reveal, so it lands as an event and not as a label.
  const count = (el, text) => { const n = money(text); if (calm || n === null || counted === text) { el.textContent = text; return; } counted = text;
    const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = '$' + Math.round(n * e).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(step); else haptic('done'); }; requestAnimationFrame(step); };
  const paint = () => {
    const step = bk.querySelector('.bk-steps [aria-current="step"]'), on = !!step && step.dataset.go === '2';
    const loc = bk.querySelector('.locs .loc[aria-pressed="true"]'); if (!loc) return;
    const one = !!bk.querySelector('[data-bk-offer="1"][aria-pressed="true"]');
    const d = loc.dataset, gym = d.pxGym === '1' && !one, total = (one ? d.oneTotal : d.total) || 'By email';
    if (!gym && mem.checked) mem.checked = false;
    const member = gym && mem.checked;
    bk.dataset.pxMember = member ? '1' : '0';
    $('[data-px-memrow]').hidden = !gym; $('[data-px-mgr]').hidden = !gym || member; if ((!gym || member) && mgr.checked) { mgr.checked = false; setCode(false); }
    $('[data-px-price]').hidden = member; $('[data-px-ask]').hidden = !member;
    // booker.js names the send button when the step changes; a member switching mid-step renames it here.
    if (on && bk.dataset.sent !== '1') for (const nx of bk.querySelectorAll('#next, #sum-next')) { if (nx.disabled) continue; if (member) nx.textContent = 'Ask for member pricing'; else if (nx.textContent === 'Ask for member pricing') nx.textContent = 'Send my request'; }
    const key = d.loc + '|' + (one ? 1 : 12) + '|' + (member ? 'm' : 'p');
    if (!on) { px.classList.remove('px-go'); shown = ''; return; }
    if (key === shown) return; shown = key;
    $('[data-px-place]').textContent = '· ' + loc.querySelector('b').textContent;
    const lines = one ? [['One private session at your residence', '']] : [[d.pxN || '12 private sessions', ''], d.pxInc ? [d.pxInc, member ? 'You have it' : 'Included'] : null].filter(Boolean);
    $('[data-px-lines]').innerHTML = lines.map(([a, b], i) => '<li style="--i:' + i + '"><span>' + a + '</span>' + (b ? '<em>' + b + '</em>' : '') + '</li>').join('');
    const was = !one && !member && d.pxWas;
    $('[data-px-was]').hidden = !was; $('[data-px-keep]').hidden = !was; $('[data-px-off]').hidden = !was;
    if (was) { $('[data-px-why]').textContent = d.pxWasWhy; $('[data-px-wasv]').textContent = d.pxWas; $('[data-px-keep]').textContent = 'You keep ' + d.pxKeep; $('[data-px-off]').textContent = d.pxOff + ' less'; }
    $('[data-px-label]').textContent = one ? 'One session' : 'The 12-pack';
    // A gym pack is set up by the gym's own team, so the figure is an estimate they confirm; everything else is paid to Jay.
    $('[data-px-est]').hidden = !gym;
    $('[data-px-fine]').innerHTML = gym ? 'This is an estimate. The gym\'s team confirms your price with you and helps set up a trial.' : 'You pay me directly once your time is set.';
    px.classList.remove('px-go'); void px.offsetWidth; px.classList.add('px-go');
    if (!member) { counted = ''; count($('[data-px-now]'), total); track('book_step', { detail: 'price_reveal' }); }
  };
  mem.addEventListener('change', () => { haptic('select'); if (mem.checked) track('book_step', { detail: 'member_optout' }); else ok.checked = false; paint(); });
  ok.addEventListener('change', () => haptic('tap'));
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; paint(); }); })
    .observe(bk, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current'] });
  paint();
}
