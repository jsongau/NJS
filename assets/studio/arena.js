// The hero arena (2026-12-25): a jointed fighter the visitor directs. Three ways to train (boxing, kickboxing,
// yoga), each with its own moves. Built like a small game: poses are lists of joint angles, a move is a short
// list of poses with timings, and one loop blends between them, swings the bag on a spring and draws the hits.
// Twelve reps fill the pips and open the booking card, because the 12-pack is twelve sessions.
// The stance is drawn in the page by the builder (partials/fitness/art/art-arena.html); this file must keep the
// same segment lengths and joint offsets as the generator that drew it.
import { track } from './track.js';
import { haptic } from './haptics.js';

const FLOOR = 344, HX = 206, LEN = { torso: 62, ua: 30, fa: 28, th: 46, sh: 46 }, BAG = { x: 356, y: 26, face: 316 };
// A pose: [torso, head, lead upper arm, lead forearm, rear upper arm, rear forearm, lead thigh, lead shin,
// rear thigh, rear shin, lead foot, rear foot, step forward, lift]. Limb angles: 0 points down, plus is forward.
const P = {
  box: [8, 0, 42, 152, 22, 165, 24, -4, -20, -46, 0, 18, 0, 0],
  jab0: [4, -2, 30, 160, 22, 165, 20, -6, -22, -46, 0, 18, -5, 0], jab: [14, 2, 94, 90, 26, 168, 30, -2, -24, -50, 0, 26, 14, 0],
  cross0: [0, -2, 44, 150, 2, 148, 22, -4, -16, -42, 0, 14, -6, 0], cross: [25, 4, 28, 166, 97, 93, 34, 2, -32, -60, 0, 38, 20, 0, .4],
  hook0: [2, 0, 10, 112, 22, 165, 24, -4, -20, -46, 0, 18, -4, 0], hook: [20, 2, 88, 128, 24, 168, 30, 0, -26, -52, 0, 28, 26, 0, .3],
  upper0: [18, 8, 40, 150, -10, 92, 38, -24, -6, -54, 0, 32, 4, 0], upper: [-2, -8, 36, 158, 66, 168, 20, -2, -22, -44, 0, 20, 44, 8],
  kick: [4, 0, 40, 155, 20, 165, 20, -4, -18, -40, 0, 14, -8, 0],
  // Kicks are built the way they are thrown: step, chamber and pivot, turn the hip over, land, follow through, recoil.
  // The fifteenth number is how far the hips have turned (0 square to the bag, 1 fully turned over).
  teep0: [-4, 0, 48, 150, 26, 160, 118, 8, -6, -14, 30, 6, -8, 0, .1], teep: [-22, -4, 58, 136, 4, 146, 98, 94, -4, -8, -62, 10, 6, 2, .25], teep2: [-25, -4, 60, 134, 2, 144, 99, 97, -4, -8, -66, 10, 12, 2, .25],
  round0: [8, 0, 50, 150, 30, 150, 28, -2, -24, -48, 0, 22, 4, 0, .1], round1: [-10, -2, 66, 138, -6, 80, 8, 2, 78, -30, 14, 30, 2, 3, .55],
  round: [-30, -6, 74, 120, -50, -30, 2, 2, 100, 92, 16, -30, 10, 4, 1], round2: [-33, -6, 76, 116, -58, -42, 0, 2, 108, 104, 16, -36, 14, 4, 1],
  knee0: [12, 0, 84, 84, 76, 80, 22, -2, -30, -64, 0, 40, 14, 0, .1], knee: [-12, 6, 78, 50, 70, 46, 2, 2, 118, -18, 14, 40, 62, 6, .4],
  low0: [6, 0, 52, 148, 28, 150, 30, -2, -26, -50, 0, 24, 8, 0, .1], low1: [-4, 0, 62, 140, -4, 84, 10, 2, 50, -36, 12, 28, 8, 2, .5],
  low: [-16, -2, 68, 126, -40, -16, 4, 2, 66, 60, 14, -18, 22, 2, .95], low2: [-18, -2, 70, 122, -46, -26, 2, 2, 72, 70, 14, -22, 26, 2, 1],
  sit: [0, 0, 22, 64, 16, 62, 84, -82, 76, -88, 0, 0, -6, 0],
  stand: [0, 0, 6, 8, -4, 4, 3, 1, -3, -2, 0, 0, 0, 0],
  tree: [0, 0, 177, 184, 183, 177, 62, -148, 0, 0, 82, 0, 0, 0],
  warrior: [0, 0, 90, 90, -90, -90, 58, 0, -48, -48, 0, -22, 6, 0],
};
// A move: [pose, milliseconds, 'hit'?] steps. The step marked hit lands the strike. `with` is the joint that lands.
const MOVES = {
  jab: { name: 'Jab', with: 'lw', power: 5, steps: [['jab0', 90], ['jab', 70, 'hit'], ['jab', 60], ['box', 200]] },
  cross: { name: 'Cross', with: 'rw', power: 8, steps: [['cross0', 120], ['cross', 80, 'hit'], ['cross', 80], ['box', 240]] },
  hook: { name: 'Hook', with: 'lw', power: 7, steps: [['hook0', 130], ['hook', 80, 'hit'], ['hook', 70], ['box', 240]] },
  upper: { name: 'Uppercut', with: 'rw', power: 9, steps: [['upper0', 170], ['upper', 90, 'hit'], ['upper', 90], ['box', 280]] },
  teep: { name: 'Teep', with: 'la', power: 8, steps: [['teep0', 170], ['teep', 85, 'hit'], ['teep2', 90], ['teep0', 130], ['kick', 220]] },
  round: { name: 'Round kick', with: 'ra', power: 11, steps: [['round0', 110], ['round1', 150], ['round', 85, 'hit'], ['round2', 100], ['round1', 150], ['kick', 240]] },
  knee: { name: 'Knee', with: 'rk', power: 10, steps: [['knee0', 170], ['knee', 95, 'hit'], ['knee', 110], ['kick', 280]] },
  low: { name: 'Low kick', with: 'ra', power: 7, steps: [['low0', 100], ['low1', 130], ['low', 80, 'hit'], ['low2', 90], ['low1', 130], ['kick', 230]] },
  sit: { name: 'Meditate', hold: 'sit', steps: [['sit', 900]] },
  tree: { name: 'Tree', hold: 'tree', steps: [['stand', 500], ['tree', 900]] },
  warrior: { name: 'Warrior', hold: 'warrior', steps: [['stand', 500], ['warrior', 900]] },
};
const MODES = {
  boxing: { rest: 'box', order: ['jab', 'cross', 'hook', 'cross', 'jab', 'jab', 'cross', 'upper'], tip: 'Pick a punch, or tap the bag', focus: 'boxing' },
  kickboxing: { rest: 'kick', order: ['teep', 'round', 'knee', 'low', 'teep', 'round'], tip: 'Pick a strike, or tap the bag', focus: 'kickboxing' },
  yoga: { rest: 'sit', order: ['tree', 'warrior', 'sit'], tip: 'Pick a shape. Breathe with the ring', focus: 'mobility' },
};
for (const k in P) while (P[k].length < 15) P[k].push(0);
const rad = (a) => a * Math.PI / 180, dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))];
const rot = (x, y, a) => [x * Math.cos(rad(a)) - y * Math.sin(rad(a)), x * Math.sin(rad(a)) + y * Math.cos(rad(a))];
const ease = (k) => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, snap = (k) => 1 - Math.pow(1 - k, 3);

// Forward kinematics: angles in, joint positions out. The lowest point of the body is put on the floor, so a
// crouch, a kick and a seated pose all stand on the ground without a height being written into any pose.
function solve(p) {
  const [t, , lU, lF, rU, rF, lT, lS, rT, rS, , , dx, air] = p, turn = p[14] || 0;
  const at = (hy) => { const hip = [HX + dx, hy], J = { hip }; const n = rot(0, -LEN.torso, t); J.neck = [hip[0] + n[0], hip[1] + n[1]];
    for (const [k, sx, U, F] of [['l', 7, lU, lF], ['r', -5, rU, rF]]) { const o = rot(sx * (1 - .8 * turn), -54, t), s = [hip[0] + o[0], hip[1] + o[1]], e = [s[0] + LEN.ua * dir(U)[0], s[1] + LEN.ua * dir(U)[1]]; J[k + 's'] = s; J[k + 'e'] = e; J[k + 'w'] = [e[0] + LEN.fa * dir(F)[0], e[1] + LEN.fa * dir(F)[1]]; }
    for (const [k, ox, T, S] of [['l', 5, lT, lS], ['r', -5, rT, rS]]) { const h = [hip[0] + ox * (1 - 2 * turn), hip[1]], kn = [h[0] + LEN.th * dir(T)[0], h[1] + LEN.th * dir(T)[1]]; J[k + 'h'] = h; J[k + 'k'] = kn; J[k + 'a'] = [kn[0] + LEN.sh * dir(S)[0], kn[1] + LEN.sh * dir(S)[1]]; }
    return J; };
  const j = at(0), low = Math.max(j.la[1] + 7, j.ra[1] + 7, j.lk[1] + 9, j.rk[1] + 9, 15);
  return at(FLOOR - low - air);
}

export function mountArena() {
  const root = document.querySelector('[data-ar]'); if (!root) return;
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const part = {}; $$('[data-ar-p]').forEach((g) => { part[g.dataset.arP] = g; });
  const bag = $('[data-ar-bag]'), fx = $('[data-ar-fx]'), stage = $('[data-ar-stage]'), shadow = $('[data-ar-shadow]');
  const call = $('[data-ar-call]'), combo = $('[data-ar-combo]'), tip = $('[data-ar-tip]'), pips = $$('[data-ar-pips] i'), win = $('[data-ar-win]'), live = $('[data-ar-live]');
  const st = { mode: 'boxing', pose: P.box.slice(), from: P.box.slice(), to: P.box.slice(), t0: 0, dur: 1, queue: [], move: null, held: null, next: 0, n: 0, chain: 0, last: 0, bagA: 0, bagV: 0, freeze: 0, seen: {}, on: false, flip: false, trail: [], wasTurn: 0 };
  const fighter = $('[data-ar-fighter]');
  // Drawing order, back to front. When the hips turn over, the kicking leg comes in front of the body.
  const BACK = ['rua', 'rfa', 'rth', 'rsh', 'rft', 'torso', 'head', 'lth', 'lsh', 'lft', 'lua', 'lfa'], FRONT = ['rua', 'rfa', 'lth', 'lsh', 'lft', 'torso', 'head', 'rth', 'rsh', 'rft', 'lua', 'lfa'];
  const tf = (p, a) => 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') rotate(' + a.toFixed(1) + ')';
  const draw = (p, breath) => { const J = solve(p), [t, h, lU, lF, rU, rF, lT, lS, rT, rS, lFt, rFt] = p; const b = breath || 0, turn = p[14] || 0, c = Math.cos(turn * 2.2), fs = (c < 0 ? -1 : 1) * Math.max(.34, Math.abs(c));
    if ((turn > .5) !== st.flip) { st.flip = turn > .5; (st.flip ? FRONT : BACK).forEach((k) => fighter.appendChild(part[k])); }
    part.torso.setAttribute('transform', tf(J.hip, t) + ' scale(' + (1 - .12 * turn).toFixed(3) + ' ' + (1 + b * .012).toFixed(4) + ')'); part.head.setAttribute('transform', tf([J.neck[0], J.neck[1] - b * .8], t + h));
    part.lua.setAttribute('transform', tf(J.ls, -lU)); part.lfa.setAttribute('transform', tf(J.le, -lF)); part.rua.setAttribute('transform', tf(J.rs, -rU)); part.rfa.setAttribute('transform', tf(J.re, -rF));
    part.lth.setAttribute('transform', tf(J.lh, -lT)); part.lsh.setAttribute('transform', tf(J.lk, -lS)); part.rth.setAttribute('transform', tf(J.rh, -rT)); part.rsh.setAttribute('transform', tf(J.rk, -rS));
    part.lft.setAttribute('transform', tf(J.la, lFt) + ' scale(' + fs.toFixed(2) + ' 1)'); part.rft.setAttribute('transform', tf(J.ra, rFt));
    shadow.setAttribute('cx', J.hip[0].toFixed(1)); shadow.setAttribute('rx', (46 + (FLOOR - 100 - J.hip[1]) * -.08).toFixed(1)); return J; };
  const NS = 'http://www.w3.org/2000/svg';
  const spark = (x, y, power) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-hit'); g.setAttribute('transform', 'translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ')');
    let h = '<circle class="ar-ring" r="10"/><path class="ar-star" d="M0-22L5-6 22 0 5 6 0 22-5 6-22 0-5-6z"/>'; const n = 5 + Math.round(power / 2);
    for (let i = 0; i < n; i++) { const a = -150 + (300 / (n - 1)) * i + 180; h += '<path class="ar-ray" style="--a:' + a + 'deg;--d:' + (18 + power * 2 + (i % 3) * 6) + 'px" d="M0 0h10"/>'; }
    g.innerHTML = h; fx.appendChild(g); setTimeout(() => g.remove(), 520); };
  // The path of the fist or foot, drawn as a ribbon that fades: it shows the arc of the strike.
  const trailG = document.createElementNS(NS, 'g'); trailG.setAttribute('class', 'ar-trail'); fighter.parentNode.insertBefore(trailG, fighter);
  const segs = Array.from({ length: 14 }, () => trailG.appendChild(document.createElementNS(NS, 'line')));
  const ribbon = (now, J) => { const T = st.trail; if (st.move && st.move.with && !calm) T.push([J[st.move.with][0], J[st.move.with][1], now]); while (T.length && (now - T[0][2] > 190 || T.length > 15)) T.shift();
    segs.forEach((l, i) => { const a = T[T.length - 2 - i], b = T[T.length - 1 - i]; if (!a || Math.hypot(b[0] - a[0], b[1] - a[1]) < 3.5) { l.setAttribute('opacity', 0); return; }
      const k = 1 - (now - a[2]) / 190; l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1)); l.setAttribute('stroke-width', (3 + 13 * k).toFixed(1)); l.setAttribute('opacity', (k * .75).toFixed(2)); }); };
  // A small arc under the standing foot when it pivots.
  const pivot = (J) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-piv'); g.setAttribute('transform', 'translate(' + J.la[0].toFixed(0) + ' ' + (FLOOR + 3) + ')'); g.innerHTML = '<path d="M-20 0A20 6 0 0 0 20 0"/><path d="M14-4l7 4-8 3"/>'; fx.appendChild(g); setTimeout(() => g.remove(), 520); };
  const say = (text, cls) => { call.textContent = text; call.className = 'ar-call ar-go' + (cls ? ' ' + cls : ''); void call.offsetWidth; call.classList.add('ar-in'); };
  const count = () => { st.n++; pips.forEach((p, i) => p.classList.toggle('on', i < st.n)); if (pips[st.n - 1]) { pips[st.n - 1].classList.add('pop'); }
    if (st.n === 12) { win.hidden = false; stage.classList.add('ar-won'); haptic('done'); live.textContent = 'Twelve reps. The 12-pack is twelve sessions like this.'; track('fit_tab', { detail: 'arena_12' });
      const cta = document.querySelector('.nf-hero .nf-btn.nf-coral'); if (cta) { cta.classList.remove('nf-wake'); void cta.offsetWidth; cta.classList.add('nf-wake'); } } };
  const land = (m, J) => { const now = performance.now(); st.chain = now - st.last < 1500 ? st.chain + 1 : 1; st.last = now;
    const c = J[m.with] || J.lw, x = Math.min(c[0] + 12, BAG.face + 6), y = c[1];
    if (!calm) { spark(x, y, m.power); st.bagV -= m.power * .5; st.freeze = 40 + m.power * 3; stage.classList.remove('ar-shake'); void stage.offsetWidth; stage.classList.add('ar-shake'); }
    haptic(m.power > 8 ? 'done' : 'tap'); say(m.name + '!'); combo.querySelector('b').textContent = st.chain; combo.classList.toggle('on', st.chain > 1); combo.classList.remove('pop'); void combo.offsetWidth; combo.classList.add('pop'); count(); };
  const go = (id) => { const m = MOVES[id]; if (!m || st.n >= 12 && !win.hidden) return; if (st.move && !m.hold && st.queue.length > 1) return;
    st.move = m; st.held = m.hold || null; st.queue = m.steps.map((s) => s.slice()); tip.hidden = true; stepOn();
    if (m.hold) { say(m.name, 'ar-soft'); haptic('select'); live.textContent = m.name + '. Hold and breathe.'; setTimeout(count, 1400); }
    if (!st.seen[st.mode]) { st.seen[st.mode] = 1; track('fit_tab', { detail: 'arena_' + st.mode }); } };
  const stepOn = () => { const s = st.queue.shift(); if (!s) { st.move = null; return; } st.from = st.pose.slice(); st.to = P[s[0]]; st.dur = calm ? 1 : s[1]; st.t0 = performance.now(); st.hit = s[2] === 'hit'; };
  let last = 0;
  const frame = (now) => { const dt = Math.min(40, now - (last || now)); last = now;
    if (st.freeze > 0) { st.freeze -= dt; st.t0 += dt; } else {
      const k = Math.min(1, (now - st.t0) / st.dur), e = st.hit ? snap(k) : ease(k);
      for (let i = 0; i < 15; i++) st.pose[i] = st.from[i] + (st.to[i] - st.from[i]) * e;
      if (k >= 1) { if (st.hit) { st.hit = false; land(st.move, solve(st.pose)); } if (st.queue.length) stepOn(); else if (st.move) { st.move = null; } } }
    const yoga = st.mode === 'yoga', b = calm ? 0 : Math.sin(now / (yoga ? 1300 : 420));
    const idle = st.pose.slice(); if (!st.move && !calm) { if (yoga) { idle[2] += b * 1.2; idle[4] += b * 1.2; } else { idle[0] += b * 1.2; idle[2] += b * 2.5; idle[4] -= b * 2; idle[13] += Math.abs(Math.sin(now / 300)) * 2.2; } }
    const J = draw(idle, b); ribbon(now, J); const tn = st.pose[14] || 0; if (tn > .45 && st.wasTurn <= .45 && !calm) pivot(J); st.wasTurn = tn;
    st.bagV += (-st.bagA * .02 - st.bagV * .045) * (dt / 16); st.bagA += st.bagV * (dt / 16); if (st.bagA > 3) { st.bagA = 3; st.bagV *= -.25; } bag.setAttribute('transform', 'rotate(' + st.bagA.toFixed(2) + ' ' + BAG.x + ' ' + BAG.y + ')');
    if (st.on) requestAnimationFrame(frame); };
  const setMode = (mode) => { if (!MODES[mode] || mode === st.mode) return; st.mode = mode; st.next = 0; st.chain = 0; st.held = null; root.dataset.mode = mode; haptic('select');
    $$('[data-ar-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arMode === mode))); $$('[data-ar-set]').forEach((s) => { s.hidden = s.dataset.arSet !== mode; });
    st.move = { name: '' }; st.queue = [[MODES[mode].rest, calm ? 1 : 520]]; stepOn(); st.move = null; combo.classList.remove('on'); tip.textContent = MODES[mode].tip; tip.hidden = false;
    const book = $('[data-ar-book]'); book.href = '/fitness/book?pack=12&focus=' + MODES[mode].focus; call.className = 'ar-call'; };
  root.addEventListener('click', (e) => { const mv = e.target.closest('[data-ar-move]'), md = e.target.closest('[data-ar-mode]');
    if (mv) go(mv.dataset.arMove); else if (md) setMode(md.dataset.arMode);
    else if (e.target.closest('[data-ar-tap]')) { const o = MODES[st.mode].order; go(o[st.next++ % o.length]); }
    else if (e.target.closest('[data-ar-again]')) { st.n = 0; pips.forEach((p) => p.classList.remove('on', 'pop')); win.hidden = true; stage.classList.remove('ar-won'); } });
  // The loop only runs while the arena is on screen.
  const wake = (on) => { if (on && !st.on) { st.on = true; last = 0; requestAnimationFrame(frame); } else if (!on) st.on = false; };
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => wake(es[0].isIntersecting)).observe(stage); else wake(true);
  root.classList.add('ar-live');
}
