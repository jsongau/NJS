// A client agent's own page (/agents/<id>): the portrait comes alive, the worked example plays once when it
// scrolls into view, and the main button adds the agent to the visitor's plan on the way to the builder.
import { $, $$ } from './util.js';
import { agentPicks } from './picks.js';

export function mountAgentPage(store) {
  const port = $('[data-ap-port]'); if (!port) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let art = null;
  const im = $('img.agp-img', port);
  if (im) fetch(im.getAttribute('src')).then((r) => (r.ok ? r.text() : '')).then((svg) => {
    if (!svg || !im.isConnected) return; const box = document.createElement('div'); box.innerHTML = svg; const el = box.querySelector('svg.agp');
    if (el) { el.setAttribute('aria-hidden', 'true'); im.replaceWith(el); art = el; }
  }).catch(() => {});
  const act = (on) => { if (art) art.classList.toggle('go', on); };
  port.addEventListener('pointerenter', () => act(true)); port.addEventListener('pointerleave', () => { if (!playing) act(false); });

  // The button adds this agent to the plan (if it is not there yet), then the link carries the plan to /build.
  const add = $('[data-ap-add]');
  if (add) {
    const picks = agentPicks(store); const id = add.dataset.apAdd;
    const paint = () => { add.textContent = picks.has(id) ? 'In your plan. Build it' : 'Add it and build my plan'; };
    add.addEventListener('click', () => { if (!picks.has(id)) picks.toggle(id); });
    picks.subscribe(paint); paint();
  }

  mountAgentChat(calm);
  // This agent's own widgets, if it has any: a small module per agent, loaded only on its page.
  const ax = $('[data-ax][data-ax-js]');
  if (ax) import('./agentx/' + ax.dataset.ax + '.js').then((m) => m.mount && m.mount(ax, { calm })).catch(() => {});

  // The worked example. Every step is in the page already; the script only reveals them in order.
  const demo = $('[data-ap-demo]'); if (!demo) return;
  const steps = $$('.ap-step', demo); const card = $('[data-ap-card]', demo); const ping = $('[data-ap-ping]', demo); const btn = $('[data-ap-play]', demo);
  const GAP = [500, 1500, 1300, 1700, 1300];
  let playing = false; let timers = [];
  const show = (k) => {
    steps.forEach((s, i) => s.classList.toggle('on', i <= k));
    const cur = steps[Math.max(k, 0)];
    card.classList.toggle('on', k >= 0); card.style.setProperty('--c', k >= 0 ? cur.dataset.stage : 0);
    $$('.ap-col', demo).forEach((c) => c.classList.toggle('on', k >= 0 && c.dataset.col === cur.dataset.stage));
    ping.classList.toggle('on', k >= steps.length - 1);
  };
  const stop = () => { timers.forEach(clearTimeout); timers = []; playing = false; act(false); btn.textContent = 'Play it again'; };
  const play = () => {
    stop(); if (calm) { show(steps.length - 1); return; }
    playing = true; act(true); btn.textContent = 'Playing'; show(-1);
    let at = 0;
    steps.forEach((_, k) => { at += GAP[k] || 1400; timers.push(setTimeout(() => show(k), at)); });
    timers.push(setTimeout(stop, at + 1600));
  };
  demo.classList.add('ap-js'); show(-1);
  btn.addEventListener('click', play);
  if (calm || !('IntersectionObserver' in window)) { show(steps.length - 1); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); play(); } }, { threshold: 0.35 });
  io.observe(demo);
}

// The floater: a small panel where the visitor asks this agent the usual questions. The answers are written in
// the page (scripted, and labelled as such). A live model can replace `answer` later without changing the panel.
function mountAgentChat(calm) {
  const box = $('[data-ac]'); if (!box) return;
  const fab = $('[data-ac-open]', box); const panel = $('.ac-panel', box); const log = $('[data-ac-log]', box); const qs = $('[data-ac-qs]', box);
  const open = (on) => {
    panel.hidden = !on; box.classList.toggle('open', on); fab.setAttribute('aria-expanded', String(on));
    if (on) $('[data-ac-close]', box).focus({ preventScroll: true }); else fab.focus({ preventScroll: true });
  };
  const say = (cls, text) => { const p = document.createElement('p'); p.className = 'ac-m ' + cls; p.textContent = text; log.appendChild(p); log.scrollTop = log.scrollHeight; return p; };
  fab.addEventListener('click', () => open(panel.hidden));
  $('[data-ac-close]', box).addEventListener('click', () => open(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) open(false); });
  qs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    b.disabled = true; say('ac-u', b.textContent);
    const wait = say('ac-a ac-wait', ''); wait.innerHTML = '<i></i><i></i><i></i>';
    setTimeout(() => { wait.className = 'ac-m ac-a'; wait.textContent = b.dataset.a; log.scrollTop = log.scrollHeight; }, calm ? 0 : 650);
  });
}
