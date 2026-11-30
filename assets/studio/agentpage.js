// A client agent's own page (/agents/<id>): the portrait comes alive, the worked example plays once when it
// scrolls into view, and the main button adds the agent to the visitor's plan on the way to the builder.
import { $, $$ } from './util.js';
import { agentPicks } from './picks.js';
import { haptic } from './haptics.js';

// The live chat function sits beside lead-intake in the same Supabase project.
const CHAT_URL = 'https://cedunmyttprzgslthuyk.supabase.co/functions/v1/agent-chat';

export function mountAgentPage(store) {
  const port = $('[data-ap-port]'); if (!port) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let art = null; let playing = false; let timers = [];
  const im = $('img.agp-img', port);
  if (im) fetch(im.getAttribute('src')).then((r) => (r.ok ? r.text() : '')).then((svg) => {
    if (!svg || !im.isConnected) return; const box = document.createElement('div'); box.innerHTML = svg; const el = box.querySelector('svg.agp');
    if (el) { el.setAttribute('aria-hidden', 'true'); im.replaceWith(el); art = el; restArt(); }
    stillFaces(svg);
  }).catch(() => {});
  // The portrait's idle loop costs main-thread time on every frame. It plays while the hero is on screen, rests
  // after three loops, and wakes on a hover, a tap or the worked example; off screen it is always paused.
  let seen = true; let idle = 0;
  const loopMs = () => { let m = 0; try { art.getAnimations({ subtree: true }).forEach((a) => { const t = a.effect && a.effect.getTiming(); if (t && t.iterations === Infinity) m = Math.max(m, +t.duration || 0); }); } catch (e) { /* older browsers */ } return Math.min(Math.max(m, 2000), 8000); };
  const paint = () => { if (art) art.classList.toggle('ap-rest', calm || !seen || (!idle && !playing && !art.classList.contains('go'))); };
  const wake = () => { if (!art) return; clearTimeout(idle); idle = setTimeout(() => { idle = 0; paint(); }, loopMs() * 3); paint(); };
  function restArt() {
    wake();
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); else paint(); }).observe(port);
  }
  port.addEventListener('pointerdown', wake); port.addEventListener('pointerenter', wake);
  const act = (on) => { if (art) { art.classList.toggle('go', on); if (on) wake(); else paint(); } };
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
  mountFeel();
  mountMenuFollow(calm);
  // This agent's own widgets, if it has any: a small module per agent, loaded only on its page.
  const ax = $('[data-ax][data-ax-js]');
  if (ax) import('./agentx/' + ax.dataset.ax + '.js').then((m) => m.mount && m.mount(ax, { calm })).catch(() => {});
  const axd = $('[data-axd][data-axd-js]');
  if (axd) import('./agentx/' + axd.dataset.axd + '.deep.js').then((m) => m.mount && m.mount(axd, { calm })).catch(() => {});

  // The worked example. Every step is in the page already; the script only reveals them in order.
  const demo = $('[data-ap-demo]'); if (!demo) return;
  const steps = $$('.ap-step', demo); const card = $('[data-ap-card]', demo); const ping = $('[data-ap-ping]', demo); const btn = $('[data-ap-play]', demo);
  const GAP = [500, 1500, 1300, 1700, 1300];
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
  fab.addEventListener('click', () => { haptic('tap'); open(panel.hidden); });
  mountFabDodge(box, panel);
  $('[data-ac-close]', box).addEventListener('click', () => open(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) open(false); });
  qs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    b.disabled = true; haptic('tap'); say('ac-u', b.textContent);
    const wait = say('ac-a ac-wait', ''); wait.innerHTML = '<i></i><i></i><i></i>';
    setTimeout(() => { wait.className = 'ac-m ac-a'; wait.textContent = b.dataset.a; log.scrollTop = log.scrollHeight; turns.push({ role: 'user', content: b.textContent }, { role: 'assistant', content: b.dataset.a }); }, calm ? 0 : 650);
  });

  // Live answers. The panel asks the function once whether a model is switched on. Until it is, the text
  // box stays hidden and the header keeps saying these are written answers. What a visitor types goes to
  // the function for one reply and is not stored there or here.
  const form = $('[data-ac-form]', box); const agent = ((document.body.dataset.page || '').match(/^agent-(.+)$/) || [])[1];
  const turns = []; let asked = false; let busy = false;
  const call = (body) => fetch(CHAT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ agent, ...body }) }).then((r) => r.json());
  fab.addEventListener('click', () => {
    if (asked || !form || !agent) return; asked = true;
    call({ ping: true }).then((r) => {
      if (!r || !r.live) return;
      form.hidden = false; box.classList.add('ac-live');
      $('[data-ac-note]', box).textContent = 'Live AI answers. They can be wrong, so Nathan confirms anything that matters.';
      $('.ac-fab-t small', box).textContent = 'Ask anything';
    }).catch(() => {});
  });
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault(); const input = form.elements.q; const q = input.value.trim().slice(0, 400);
    if (!q || busy) return;
    busy = true; input.value = ''; form.querySelector('button').disabled = true;
    say('ac-u', q); turns.push({ role: 'user', content: q });
    const wait = say('ac-a ac-wait', ''); wait.innerHTML = '<i></i><i></i><i></i>';
    const done = (text, keep) => {
      wait.className = 'ac-m ac-a'; wait.textContent = text; log.scrollTop = log.scrollHeight;
      if (keep) turns.push({ role: 'assistant', content: text }); else turns.pop();
      busy = false; form.querySelector('button').disabled = false;
    };
    call({ messages: turns.slice(-6) }).then((r) => {
      if (r && r.reply) return done(r.reply, true);
      if (r && r.capped) { form.hidden = true; return done(r.capped === 'visitor' ? 'That is my limit for today. The questions below still work, or tell Nathan about your business and he will answer himself.' : 'I have answered a lot of people today and need a rest. The questions below still work.', false); }
      done('I could not answer that one just now. Try a question below, or ask Nathan.', false);
    }).catch(() => done('I could not answer that one just now. Try a question below, or ask Nathan.', false));
  });
}

// One feel for every widget on the nine pages, whoever built it. A tap on a widget control gets the haptic its
// meaning asks for, picked here so the modules stay simple and an app shell swaps it in one place (haptics.js):
//   tick    a slider stop, a previous or next step
//   tap     a tab, a chip, a segment, a toggle, any other button
//   select  a verdict that appears or changes, or a group marked data-haptic="select" (a filter that changes the view)
//   done    a finished run (called by the module itself when its timers end)
// A group can name its own kind with data-haptic on any ancestor (the site-wide attribute read by haptics.js).
const STEP = /^data-(?:[a-z]+-)*(?:prev|next|go|step|fwd|back|nx|rel|rprev|rnext|day)$/;
function hxKind(b) {
  const own = b.closest('[data-haptic]'); if (own) return own.dataset.haptic;
  if (b.getAttribute('role') === 'tab' || b.hasAttribute('aria-selected') || b.hasAttribute('aria-pressed') || b.hasAttribute('aria-checked')) return 'tap';
  if ([...b.attributes].some((a) => STEP.test(a.name))) return 'tick';
  return 'tap';
}
function mountFeel() {
  const zones = '.ax, .axd';
  // A verdict is read before the click lands (capture) and after the module has answered it (bubble).
  // Its signature is the text of its visible headline, digits masked so a "2 of 5 answered" count is not a verdict
  // (fades are ignored: visibility flips at once, opacity does not).
  const vsig = (v) => [...v.querySelectorAll('b, h3, [class$="-lvl"], [class$="-vt"]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent.replace(/\d+/g, '#').trim()).join('|');
  // Read in the capture phase, before the module answers: a module may rebuild the button it was given.
  let pend = null;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button'); pend = null;
    if (!b || !b.closest(zones) || b.disabled) return;
    const s = b.closest('section'); const vs = s ? [...s.querySelectorAll('[data-hx-verdict]')] : [];
    pend = { kind: hxKind(b), vs, was: vs.map(vsig) };
  }, true);
  document.addEventListener('click', () => {
    if (!pend) return; const { kind, vs, was } = pend; pend = null;
    haptic(vs.some((v, i) => vsig(v) !== was[i]) ? 'select' : kind);
  });
  // Sliders tick once per stop, not once per pixel. Ticked boxes inside a label tap.
  const last = new WeakMap();
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t.closest || !t.closest(zones)) return;
    if (t.type === 'range') { if (last.get(t) !== t.value) { last.set(t, t.value); haptic('tick'); } }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t.closest || !t.closest(zones)) return;
    if (t.type === 'checkbox' || t.type === 'radio') haptic('tap');
    else if (t.tagName === 'SELECT') haptic('tap');
  });
}

// The "On this page" menu keeps its current link in view: on a phone it is a sideways strip of ten or more
// links, and the one that matches the section on screen glides to the middle as the page scrolls.
function mountMenuFollow(calm) {
  const nav = $('#subnav'); const strip = nav && $('.wrap', nav); if (!strip) return;
  let pending = 0;
  const follow = () => {
    pending = 0;
    const a = $('a[aria-current]', strip); if (!a || strip.scrollWidth <= strip.clientWidth + 1) return;
    const sr = strip.getBoundingClientRect(); const ar = a.getBoundingClientRect();
    const left = strip.scrollLeft + (ar.left - sr.left) - (sr.width - ar.width) / 2;
    const max = strip.scrollWidth - strip.clientWidth; const to = Math.max(0, Math.min(max, Math.round(left)));
    if (Math.abs(to - strip.scrollLeft) > 2) strip.scrollTo({ left: to, behavior: calm ? 'auto' : 'smooth' });
  };
  const ask = () => { if (!pending) pending = requestAnimationFrame(follow); };
  new MutationObserver(ask).observe(strip, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
  const edges = () => { nav.classList.toggle('ap-sn-l', strip.scrollLeft > 4); nav.classList.toggle('ap-sn-r', strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 4); };
  strip.addEventListener('scroll', edges, { passive: true }); addEventListener('resize', () => { edges(); ask(); }, { passive: true });
  strip.addEventListener('click', (e) => { if (e.target.closest('a')) haptic('tap'); });
  edges(); ask();
}

// The floater never sits on a control. On a phone it shrinks to its portrait once the hero is behind, and it
// steps aside (fades and slides down, no layout change) whenever a button, link, field or slider of the page
// is under it, then comes back when the spot is clear. It never hides while its panel is open.
function mountFabDodge(box, panel) {
  const phone = matchMedia('(max-width: 599px)');
  const CTL = 'button, a[href], input, select, textarea, label, summary, [role="tab"], [role="switch"], [tabindex="0"]';
  let raf = 0;
  const check = () => {
    raf = 0;
    if (!panel.hidden) { box.classList.remove('ac-tuck'); return; }
    box.classList.toggle('ac-mini', phone.matches && scrollY > innerHeight * 0.6);
    const r = box.getBoundingClientRect(); if (!r.width) return;
    let hit = false;
    const pad = 6;
    for (const fx of [0.04, 0.27, 0.5, 0.73, 0.96]) for (const fy of [0.08, 0.5, 0.92]) {
      if (hit) break;
      const x = r.left - pad + (r.width + pad * 2) * fx; const y = r.top - pad + (r.height + pad * 2) * fy;
      for (const el of document.elementsFromPoint(x, y)) {
        if (box.contains(el)) continue;
        const c = el.closest(CTL); if (c && c.closest('main')) { hit = true; break; }
        if (el === document.body || el.tagName === 'MAIN' || el.tagName === 'SECTION') break;
      }
    }
    box.classList.toggle('ac-tuck', hit);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(check); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask, { passive: true });
  // Widgets change under it without a scroll (a panel swaps, a sheet opens): look again after any tap.
  document.addEventListener('click', () => setTimeout(ask, 260)); phone.addEventListener && phone.addEventListener('change', ask);
  new MutationObserver(ask).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  ask();
}

// The floater shows the same portrait twice (button and panel header). As an <img> its loop would run as well,
// so both get a still copy of the drawing: the same file with its animations switched off.
function stillFaces(svg) {
  const imgs = $$('.ac-fab-f img, .ac-hd-f img'); if (!imgs.length || !window.URL || !URL.createObjectURL) return;
  const still = svg.replace(/<\/svg>\s*$/, '<style>*{animation:none!important;transition:none!important}</style></svg>');
  const url = URL.createObjectURL(new Blob([still], { type: 'image/svg+xml' }));
  imgs.forEach((i) => { i.src = url; });
}
