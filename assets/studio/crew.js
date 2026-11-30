// The crew page: Goldsmith portraits on each card, then "Your agents": pick the agents to build
// for your business. Each pick adds its features to the same saved plan the builder uses, and the
// button carries that plan to /build, where it's sent or (once deposits open) paid.
import { $, $$, esc, weeksText, plural } from './util.js';
import { CREW_ART, CLIENT_AGENTS, AGENT_FACES, AGENT_GROUPS } from './crewart.js';
import { agentPicks } from './picks.js';
import { haptic } from './haptics.js';

export function mountCrew(store) {
  $$('.mate [data-art]').forEach((el) => { const a = CREW_ART[el.dataset.art]; if (a) { el.innerHTML = a; el.classList.add('has-art'); el.style.background = 'none'; } });
  $$('.mate').forEach((m) => { if (!m.hasAttribute('tabindex')) m.tabIndex = 0; });

  const grid = $('#agents-grid');
  if (!grid) return;
  const { actions } = store;
  // A card is one big button, and a link cannot sit inside a button. So an agent that has its own page gets a
  // wrapper: the button, then a link laid over the bottom of the card.
  const cell = (a, card) => (a.page ? '<div class="ag-cell">' + card + '<a class="ag-more" href="' + a.page + '">See what the ' + esc(a.name) + ' does</a></div>' : card);
  const card = (a) => cell(a, '<button type="button" class="ag" data-ag="' + a.id + '" aria-pressed="false">' +
    '<span class="ag-top"><span class="ag-face">' + AGENT_FACES[a.id] + '</span><span class="ag-st"><span class="ag-st-t">Add</span></span></span>' +
    '<b>' + esc(a.name) + '</b><span class="ag-do">' + esc(a.does) + '</span><span class="ag-ex">Example. ' + esc(a.example) + '</span></button>');
  grid.classList.add('ag-grouped');
  grid.innerHTML = AGENT_GROUPS.map(([g, label]) => '<h3 class="ag-grp">' + esc(label) + '</h3>' + CLIENT_AGENTS.filter((a) => a.group === g).map(card).join('')).join('') +
    '<a class="ag ag-own" href="/build?call=1" data-carry><span class="ag-top"><span class="ag-face">' + AGENT_FACES.yours + '</span></span><b>Your agent here</b><span class="ag-do">Tell me the task you repeat every week. I scope an agent for it on the call.</span><span class="ag-ex">Custom, built for your project.</span></a>';

  // Portraits: the cards start as images. Once the grid is near, each image is swapped for the inline drawing
  // (same box, so nothing shifts) and it acts out its job while the card is hovered, focused or tapped.
  // Only portraits on screen move: off-screen ones pause (.agp-off), and on phones at most two run at once, the
  // two most in view (one live portrait holds about 43 fps on a slow phone, three drop it to 3).
  const seen = new Map();
  const narrow = matchMedia('(max-width: 859px)');
  const settle = () => {
    const live = [...seen].filter(([, r]) => r > 0).sort((x, y) => y[1] - x[1]).slice(0, narrow.matches ? 2 : Infinity).map(([el]) => el);
    seen.forEach((r, el) => el.classList.toggle('agp-off', !live.includes(el) && !el.classList.contains('go')));
  };
  const pio = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { es.forEach((e) => seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0)); settle(); }, { threshold: [0, .25, .5, .75, 1] }) : null;
  const watch = (el) => { if (!pio) return; el.classList.add('agp-off'); seen.set(el, 0); pio.observe(el); };
  const inline = () => grid.querySelectorAll('.ag-face img.agp-img').forEach((im) => {
    fetch(im.getAttribute('src')).then((r) => (r.ok ? r.text() : '')).then((svg) => {
      if (!svg || !im.isConnected) return; const box = document.createElement('div'); box.innerHTML = svg; const el = box.querySelector('svg.agp');
      if (el) { el.setAttribute('aria-hidden', 'true'); im.replaceWith(el); watch(el); }
    }).catch(() => {});
  });
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); inline(); } }, { rootMargin: '300px' }); io.observe(grid); } else inline();
  const act = (e, on) => { const c = e.target.closest && e.target.closest('.ag'); const s = c && c.querySelector('svg.agp'); if (s) { s.classList.toggle('go', on); if (on) s.classList.remove('agp-off'); else settle(); } };
  grid.addEventListener('pointerover', (e) => act(e, true)); grid.addEventListener('pointerout', (e) => { const c = e.target.closest('.ag'); if (c && !c.contains(e.relatedTarget)) act(e, false); });
  grid.addEventListener('focusin', (e) => act(e, true)); grid.addEventListener('focusout', (e) => act(e, false));

  const picks = agentPicks(store);
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('button.ag');
    if (b) { picks.toggle(b.dataset.ag); haptic('select'); }
  });

  const go = $('#agents-go');
  if (go) go.addEventListener('click', (e) => {
    e.preventDefault();
    const { quote: q } = store.get();
    if (q.tier && q.tier.id === 'run') actions.setCarePlan('run');
    location.href = '/build' + (location.hash || '') ;
  });

  function paint({ quote: q }) {
    const n = picks.size;
    $$('button.ag', grid).forEach((b) => {
      const on = picks.has(b.dataset.ag);
      b.setAttribute('aria-pressed', on);
      b.classList.toggle('on', on);
      $('.ag-st-t', b).textContent = on ? 'In your plan' : 'Add';
    });
    const line = $('#agents-line');
    if (line) line.textContent = n ? plural(n, 'agent', 'agents') + ' picked. ' + (q.tier ? "That's a " + q.tier.label + ' build, about ' + weeksText(q.weeks) + ' weeks after the audit.' : '') : 'Pick the agents you want. They go straight into your plan.';
    if (go) go.textContent = n ? 'Build my plan with ' + plural(n, 'agent', 'agents') : 'Build my plan';
  }
  store.subscribe(paint);
  picks.subscribe(() => paint(store.get()));
}
