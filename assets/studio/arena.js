// The hero arena (2026-12-25): a jointed fighter the visitor directs. Three ways to train (boxing, kickboxing,
// yoga), each with its own moves. Built like a small game: poses are lists of joint angles, a move is a short
// list of poses with timings, and one loop blends between them, swings the bag on a spring and draws the hits.
// On the fitness home she sits in the hero as a small card running a quiet demo; a tap opens the full arena in a dialog.
// A booking link sits on the stage the whole time, and an auto play button runs the combination for you.
// The figure is a woman (Jay's call, 2026-12-25), drawn with a ponytail, a crop top and high waisted shorts.
// The stance is drawn in the page by the builder (partials/fitness/art/art-arena.html); this file must keep the
// same segment lengths and joint offsets as the generator that drew it.
import { track } from './track.js';
import { haptic } from './haptics.js';
import { SFX } from './labsfx.js';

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
  // The round kick is thrown the Thai way: no high chamber. Step out, come up on the ball of the standing foot and turn
  // the heel to the target, swing the leg through like a bat with the knee leading, land the shin, stay tall.
  round0: [6, 0, 50, 152, 26, 156, 30, -4, -28, -54, 0, 30, 8, 0, .2], round1: [-2, -2, 58, 150, -10, 110, 10, -6, 52, 2, 12, 75, 12, 4, .65],
  round: [-13, -4, 60, 152, -34, -8, 4, -6, 97, 88, 14, 2, 22, 5, 1.1], round2: [-15, -5, 62, 150, -42, -18, 2, -6, 104, 98, 14, -6, 27, 5, 1.3],
  knee0: [12, 0, 84, 84, 76, 80, 22, -2, -30, -64, 0, 40, 14, 0, .1], knee: [-12, 6, 78, 50, 70, 46, 2, 2, 118, -18, 14, 40, 62, 6, .4],
  // Switch kick: a quick hop swaps the feet, then the lead leg (now behind) is thrown as a round kick. The seventeenth
  // number is the hip turn for that side: it pivots the other foot and turns the near leg over.
  sw0: [4, 0, 44, 150, 22, 160, -6, -30, 10, -20, 20, 10, -4, 9, 0, 0, .1], sw1: [8, 0, 40, 140, 30, 150, -30, -56, 26, -2, 30, 0, 4, 0, 0, 0, .25],
  sw2: [0, -2, -12, 108, 56, 150, 50, 4, 10, -6, 75, 10, 10, 4, 0, 0, .65], sw: [-12, -4, -34, -8, 60, 152, 97, 88, 4, -6, 2, 14, 22, 5, 0, 0, 1.1],
  sw3: [-14, -5, -42, -18, 62, 150, 104, 98, 2, -6, -6, 14, 27, 5, 0, 0, 1.3],
  sit: [0, 0, 22, 64, 16, 62, 84, -82, 76, -88, 0, 0, -6, 0],
  stand: [0, 0, 6, 8, -4, 4, 3, 1, -3, -2, 0, 0, 0, 0],
  // Yoga shapes. The sixteenth number rounds the back: -1 is cat (spine to the ceiling), 1 is cow (belly drops).
  warrior3: [86, -52, 92, 94, 88, 90, 2, 0, -90, -92, 0, 78, -14, 0],
  warrior2: [0, 0, 90, 90, -90, -90, 58, 0, -48, -48, 0, -22, 6, 0],
  // Tree: the lifted foot is placed by solving for the ankle, so the sole lies on the inside of the standing thigh, toes down.
  tree: [0, 0, 177, 184, 183, 177, 63, -94, 0, 0, 90, 0, 0, 0],
  // Poses she passes through between shapes, so one flows into the next without coming back to standing.
  lunge: [6, 0, 176, 180, 180, 176, 50, 0, -44, -46, 0, -20, 6, 0], squat: [14, 0, 40, 70, 34, 70, 96, -70, 88, -76, 0, 0, -4, 0],
  sugar: [98, -62, 0, 0, -131, -108.5, 3, -2, -100, -240, 0, 30, -22, 0],
};
// A move: [pose, milliseconds, 'hit'?] steps. The step marked hit lands the strike. `with` is the joint that lands.
const MOVES = {
  jab: { name: 'Jab', with: 'lw', power: 5, steps: [['jab0', 90], ['jab', 70, 'hit'], ['jab', 60], ['box', 200]] },
  cross: { name: 'Cross', with: 'rw', power: 8, steps: [['cross0', 120], ['cross', 80, 'hit'], ['cross', 80], ['box', 240]] },
  hook: { name: 'Hook', with: 'lw', power: 7, steps: [['hook0', 130], ['hook', 80, 'hit'], ['hook', 70], ['box', 240]] },
  upper: { name: 'Uppercut', with: 'rw', power: 9, steps: [['upper0', 170], ['upper', 90, 'hit'], ['upper', 90], ['box', 280]] },
  teep: { name: 'Teep', with: 'la', power: 8, steps: [['teep0', 170], ['teep', 85, 'hit'], ['teep2', 90], ['teep0', 130], ['kick', 220]] },
  round: { name: 'Roundhouse kick', with: 'ra', shin: 1, power: 11, steps: [['round0', 120], ['round1', 120], ['round', 80, 'hit'], ['round2', 110], ['round1', 150], ['kick', 240]] },
  knee: { name: 'Knee', with: 'rk', power: 10, steps: [['knee0', 170], ['knee', 95, 'hit'], ['knee', 110], ['kick', 280]] },
  switch: { name: 'Switch kick', with: 'la', shin: 1, power: 10, steps: [['sw0', 110], ['sw1', 110], ['sw2', 110], ['sw', 80, 'hit'], ['sw3', 110], ['sw2', 140], ['sw0', 120], ['kick', 170]] },
  sit: { name: 'Meditate', hold: 'sit', steps: [['sit', 900]] },
  warrior3: { name: 'Warrior III', hold: 'warrior3', steps: [['stand', 520], ['warrior3', 1100]] },
  warrior2: { name: 'Warrior II', hold: 'warrior2', steps: [['stand', 520], ['warrior2', 1000]] },
  tree: { name: 'Tree', hold: 'tree', steps: [['stand', 520], ['tree', 1100]] },
  sugar: { name: 'Sugar cane', hold: 'sugar', steps: [['stand', 520], ['sugar', 1200]] },
};
// One coaching cue per move, shown under the stage while that move plays (jab, cross, hook, roundhouse and warrior II are the owner's words).
const CUE = {
  jab: 'Extend directly from your guard and return to your stance.',
  cross: 'Rotate through your rear hip while maintaining your balance.',
  hook: 'Generate rotation through your body rather than swinging your arm.',
  upper: 'Bend your knees and drive up through your legs and hips.',
  teep: 'Lift your knee first, then push through your hip.',
  round: 'Pivot through your supporting foot and return to your stance.',
  knee: 'Drive your hip forward and stay tall on your supporting leg.',
  switch: 'Switch your stance quickly, then turn your hip into the kick.',
  sit: 'Sit tall and let each breath slow down.',
  warrior2: 'Maintain an upright torso and controlled breathing.',
  warrior3: 'Keep your hips level and reach long through your back heel.',
  tree: 'Place your foot above the knee, never on it, and stand tall.',
  sugar: 'Stack your hips and press your lifted foot into your hand.',
};
const MODES = {
  boxing: { rest: 'box', order: ['jab', 'cross', 'hook', 'cross', 'jab', 'jab', 'cross', 'upper'], tip: 'Pick a punch, or tap the bag', focus: 'boxing' },
  kickboxing: { rest: 'kick', order: ['teep', 'round', 'knee', 'switch', 'teep', 'round'], tip: 'Pick a strike, or tap the bag', focus: 'kickboxing' },
  yoga: { rest: 'sit', order: ['warrior2', 'warrior3', 'sugar', 'tree', 'sit'], tip: 'Pick a shape. Breathe with the ring', focus: 'mobility' },
};
for (const k in MOVES) MOVES[k].id = k;
for (const k in P) while (P[k].length < 17) P[k].push(0);
// Sounds come from the labs' kit (synthesized, no files). One mute setting is shared across the site.
const SOUND = { jab: 'jab', cross: 'cross', hook: 'cross', upper: 'upper', teep: 'kick', round: 'kick', switch: 'kick', knee: 'knee' };
// How she gets from one yoga shape to the next. Most flow straight across. Tree stands on the other leg, so it passes
// through a high lunge to and from warrior 3 and sugar cane, and anything to or from sitting passes through a squat.
const ONE_LEG = { warrior3: 1, sugar: 1 };
const via = (from, to) => from === to ? [] : (from === 'sit' || to === 'sit') ? ['squat'] : ((from === 'tree' && ONE_LEG[to]) || (to === 'tree' && ONE_LEG[from])) ? ['lunge'] : [];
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
  const j = at(0), low = Math.max(j.la[1] + 7, j.ra[1] + 7, j.lk[1] + 9, j.rk[1] + 9, j.lw[1] + 9, j.rw[1] + 9, 15);
  return at(FLOOR - low - air);
}

export function mountArena() {
  const root = document.querySelector('[data-ar]'); if (!root) return;
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const part = {}; $$('[data-ar-p]').forEach((g) => { part[g.dataset.arP] = g; });
  const bag = $('[data-ar-bag]'), fx = $('[data-ar-fx]'), stage = $('[data-ar-stage]'), shadow = $('[data-ar-shadow]');
  const call = $('[data-ar-call]'), combo = $('[data-ar-combo]'), tip = $('[data-ar-tip]'), live = $('[data-ar-live]'), book = $('[data-ar-book]'), autoB = $('[data-ar-auto]');
  const st = { mode: 'boxing', pose: P.box.slice(), from: P.box.slice(), to: P.box.slice(), t0: 0, dur: 1, queue: [], move: null, held: null, next: 0, n: 0, chain: 0, last: 0, bagA: 0, bagV: 0, freeze: 0, seen: {}, on: false, flip: false, trail: [], wasTurn: 0, wasSw: 0, rIn: false, lIn: false, arch: 0, auto: false, idleAt: 0, demo: false };
  const fighter = $('[data-ar-fighter]'), spine = part.torso.querySelector('path'), tails = part.head.querySelector('.ar-tails'); // the ponytail hangs with gravity whatever the head does
  // Drawing order, back to front. When the hips turn over, the kicking leg comes in front of the body.
  const BACK = ['rua', 'rfa', 'rth', 'rsh', 'rft', 'torso', 'head', 'lth', 'lsh', 'lft', 'lua', 'lfa'], FRONT = ['rua', 'rfa', 'lth', 'lsh', 'lft', 'torso', 'head', 'rth', 'rsh', 'rft', 'lua', 'lfa'];
  // In the hero she runs a quiet demo; nothing sounds, buzzes or is counted until the visitor opens the arena.
  const sfx = (n, o) => { if (!st.demo) SFX.play(n, o); }, hap = (k) => { if (!st.demo) haptic(k); };
  const tf = (p, a) => 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') rotate(' + a.toFixed(1) + ')';
  const draw = (p, breath) => { const J = solve(p), [t, h, lU, lF, rU, rF, lT, lS, rT, rS, lFt, rFt] = p; const b = breath || 0, turn = p[14] || 0, sw = p[16] || 0, c = Math.cos(turn * 2.2), fs = (c < 0 ? -1 : 1) * Math.max(.34, Math.abs(c));
    const arch = Math.round((p[15] || 0) * 20) / 20; if (arch !== st.arch) { st.arch = arch; const a = arch * 11; const h = a / 2; spine.setAttribute('d', 'M-12 2C' + (-13 + a) + ' -12 ' + (-7 + a) + ' -24 ' + (-10 + h) + ' -34C-14 -44 -15 -52 -11 -58C-5 -63 8 -63 13 -57C19 -50 18 -42 ' + (14 + h) + ' -36C' + (9 + a) + ' -30 ' + (8 + a) + ' -18 13 2z'); }
    if ((turn > .5) !== st.flip) { st.flip = turn > .5; (st.flip ? FRONT : BACK).forEach((k) => fighter.appendChild(part[k])); }
    part.torso.setAttribute('transform', tf(J.hip, t) + ' scale(' + (1 - .12 * Math.max(turn, sw)).toFixed(3) + ' ' + (1 + b * .012).toFixed(4) + ')'); part.head.setAttribute('transform', tf([J.neck[0], J.neck[1] - b * .8], t + h)); tails.setAttribute('transform', 'rotate(' + (-(t + h) * .85).toFixed(1) + ' -6 -40)');
    part.lua.setAttribute('transform', tf(J.ls, -lU)); part.lfa.setAttribute('transform', tf(J.le, -lF)); part.rua.setAttribute('transform', tf(J.rs, -rU)); part.rfa.setAttribute('transform', tf(J.re, -rF));
    const rIn = turn > .5 ? ' scale(-1 1)' : '', lIn = sw > .5 ? ' scale(-1 1)' : '', c2 = Math.cos(sw * 2.2), fr = (c2 < 0 ? -1 : 1) * Math.max(.34, Math.abs(c2));
    if ((turn > .5) !== st.rIn) { st.rIn = turn > .5; ['rth', 'rsh'].forEach((k) => part[k].classList.toggle('ar-over', st.rIn)); } if ((sw > .5) !== st.lIn) { st.lIn = sw > .5; ['lth', 'lsh'].forEach((k) => part[k].classList.toggle('ar-over', st.lIn)); }
    part.lth.setAttribute('transform', tf(J.lh, -lT) + lIn); part.lsh.setAttribute('transform', tf(J.lk, -lS) + lIn); part.rth.setAttribute('transform', tf(J.rh, -rT) + rIn); part.rsh.setAttribute('transform', tf(J.rk, -rS) + rIn);
    part.lft.setAttribute('transform', tf(J.la, fs < 0 ? -lFt : lFt) + ' scale(' + fs.toFixed(2) + ' 1)'); part.rft.setAttribute('transform', tf(J.ra, fr < 0 ? -rFt : rFt) + (sw > .02 ? ' scale(' + fr.toFixed(2) + ' 1)' : ''));
    shadow.setAttribute('cx', J.hip[0].toFixed(1)); shadow.setAttribute('rx', (46 + (FLOOR - 100 - J.hip[1]) * -.08).toFixed(1)); return J; };
  const NS = 'http://www.w3.org/2000/svg';
  // Every strike lands with its own mark, and every yoga shape settles with its own aura.
  const STAR = (k) => '<path class="ar-star" style="--s:' + k + '" d="M0-22L5-6 22 0 5 6 0 22-5 6-22 0-5-6z"/>';
  const RAYS = (n, far, cls) => { let h = ''; for (let i = 0; i < n; i++) h += '<path class="ar-ray' + (cls || '') + '" style="--a:' + (30 + (300 / (n - 1)) * i) + 'deg;--d:' + (far + (i % 3) * 7) + 'px" d="' + (cls ? 'M0 0l10-4-3 9z' : 'M0 0h10') + '"/>'; return h; };
  const TW = (x, y, d) => '<path class="ar-tw" style="--d:' + d + 's" transform="translate(' + x + ' ' + y + ')" d="M0-7l1.800 5.200L7 0 1.800 1.800 0 7-1.800 1.800-7 0-1.800-1.800z"/>';
  const HIT = {
    jab: () => STAR(.7) + '<g class="ar-streak"><path d="M-16-9h-22M-12 0h-32M-16 9h-22"/></g>',
    cross: () => '<circle class="ar-ring" r="10"/><circle class="ar-ring ar-ring2" r="10"/>' + STAR(1.15) + RAYS(9, 34),
    hook: () => '<path class="ar-cres" d="M-4-36A38 38 0 0 1-4 36A50 44 0 0 0-4-36z"/>' + STAR(.8),
    upper: () => '<g class="ar-rise"><path d="M-12 6v-30M0 0v-44M12 6v-30"/></g>' + STAR(.9) + TW(-18, -30, .05) + TW(16, -44, .12) + TW(2, -62, .2),
    teep: () => '<ellipse class="ar-push" style="--d:0s" rx="5" ry="18"/><ellipse class="ar-push" style="--d:.07s" rx="5" ry="18"/><ellipse class="ar-push" style="--d:.14s" rx="5" ry="18"/>' + STAR(.8),
    round: () => '<path class="ar-sweep" d="M-74 36A80 80 0 0 1 4-12"/><path class="ar-sonic" style="--d:0s" d="M-20-30A34 34 0 0 0-20 30"/><path class="ar-sonic" style="--d:.06s" d="M-38-24A28 28 0 0 0-38 24"/><path class="ar-sonic" style="--d:.12s" d="M-54-18A22 22 0 0 0-54 18"/><circle class="ar-ring" r="10"/>' + STAR(1.2) + RAYS(8, 36),
    knee: () => STAR(1) + RAYS(7, 30, ' ar-shard'),
    switch: (y) => '<g transform="translate(-70 ' + (FLOOR - y) + ')"><path class="ar-swap" d="M-22-6h30l-7-6M22 4h-30l7 6"/></g><path class="ar-sweep" d="M-74 36A80 80 0 0 1 4-12"/><path class="ar-sweep ar-sweep2" d="M-60 44A70 70 0 0 1 8 2"/><circle class="ar-ring ar-ring2" r="10"/>' + STAR(1.1) + RAYS(8, 34),
  };
  const AURA = {
    sit: '<circle class="ar-om" style="--d:0s" cy="-40" r="34"/><circle class="ar-om" style="--d:.5s" cy="-40" r="34"/><circle class="ar-om" style="--d:1s" cy="-40" r="34"/>',
    warrior3: '<path class="ar-beam" d="M-150-6H176"/><path class="ar-beam ar-beam2" d="M158-18l20 12-20 12"/>' + TW(-150, -6, .3),
    warrior2: '<path class="ar-beam" d="M0-56H150"/><path class="ar-beam" d="M0-56H-150"/><path class="ar-beam ar-beam2" d="M134-68l20 12-20 12"/><path class="ar-beam ar-beam2" d="M-134-68l-20 12 20 12"/>',
    tree: (() => { const leaf = (x, y, r, d) => '<path class="ar-leaf" style="--d:' + d + 's" transform="translate(' + x + ' ' + y + ') rotate(' + r + ')" d="M0 0C4-7 13-7 16 0C13 7 4 7 0 0zM2 0h11"/>';
      return '<path class="ar-vine" d="M-30 96C-62 40-60-60-26-150"/><path class="ar-vine" style="--d:.15s" d="M30 96C62 40 60-60 26-150"/>' + leaf(-52, 40, 200, .5) + leaf(-56, -20, 215, .7) + leaf(-46, -90, 235, .9) + leaf(52, 40, -20, .6) + leaf(56, -20, -35, .8) + leaf(46, -90, -55, 1) + leaf(-20, -160, 300, 1.15) + leaf(20, -160, 240, 1.25)
        + '<path class="ar-root" d="M-6 96q-22 4-40 0M6 96q22 4 40 0M-2 98q-10 8-24 8M2 98q10 8 24 8"/>' + TW(0, -186, 1.3) + TW(-40, -176, 1.5) + TW(42, -170, 1.6); })(),
    sugar: '<path class="ar-moon" d="M-104-150a28 28 0 1 0 34 36a22 22 0 0 1-34-36z"/>' + TW(-52, -150, .2) + TW(-120, -84, .5) + TW(-66, -98, .8),
  };
  const spark = (x, y, m) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-hit ar-hit-' + m.id); g.setAttribute('transform', 'translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ')');
    g.innerHTML = (HIT[m.id] || HIT.jab)(y); fx.appendChild(g); setTimeout(() => g.remove(), 700); };
  const aura = (m, J) => { if (calm || !AURA[m.id]) return; fx.querySelectorAll('.ar-aura').forEach((n) => n.remove()); const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-aura ar-aura-' + m.id); g.setAttribute('transform', 'translate(' + J.hip[0].toFixed(0) + ' ' + J.hip[1].toFixed(0) + ')'); g.innerHTML = AURA[m.id]; fx.appendChild(g); setTimeout(() => g.remove(), m.id === 'tree' ? 3600 : 2600); };
  // The path of the fist or foot, drawn as a ribbon that fades: it shows the arc of the strike.
  const trailG = document.createElementNS(NS, 'g'); trailG.setAttribute('class', 'ar-trail'); fighter.parentNode.insertBefore(trailG, fighter);
  const segs = Array.from({ length: 14 }, () => trailG.appendChild(document.createElementNS(NS, 'line')));
  const ribbon = (now, J) => { const T = st.trail; if (st.move && st.move.with && !calm) T.push([J[st.move.with][0], J[st.move.with][1], now]); while (T.length && (now - T[0][2] > 190 || T.length > 15)) T.shift();
    segs.forEach((l, i) => { const a = T[T.length - 2 - i], b = T[T.length - 1 - i]; if (!a || Math.hypot(b[0] - a[0], b[1] - a[1]) < 3.5) { l.setAttribute('opacity', 0); return; }
      const k = 1 - (now - a[2]) / 190; l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1)); l.setAttribute('stroke-width', (3 + 13 * k).toFixed(1)); l.setAttribute('opacity', (k * .75).toFixed(2)); }); };
  // A small arc under the standing foot when it pivots.
  const pivot = (J, foot) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-piv'); g.setAttribute('transform', 'translate(' + J[foot || 'la'][0].toFixed(0) + ' ' + (FLOOR + 3) + ')'); g.innerHTML = '<path d="M-24 0A24 7 0 0 0 24 0"/><path d="M17-5l8 5-9 3"/><path class="ar-piv2" d="M-15-2A15 4 0 0 1 15-2"/><circle class="ar-dust" style="--x:-26px;--d:0s" r="5"/><circle class="ar-dust" style="--x:24px;--d:.06s" r="6"/>'; fx.appendChild(g); setTimeout(() => g.remove(), 620); };
  // The turn of the hips cuts the air: streaks wrap around her waist as the kick comes through.
  const wind = (J, big) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-windg'); g.setAttribute('transform', 'translate(' + J.hip[0].toFixed(0) + ' ' + J.hip[1].toFixed(0) + ') rotate(-10)'); const k = big ? 1 : .7;
    g.innerHTML = [[-52, 30, 0], [-24, 50, .05], [6, 58, .1], [30, 40, .16]].map(([cy, rx, d]) => '<ellipse class="ar-wind" style="--d:' + d + 's" cy="' + cy + '" rx="' + (rx * k).toFixed(0) + '" ry="' + (rx * k * .2).toFixed(0) + '"/><ellipse class="ar-wind ar-wind2" style="--d:' + (d + .05) + 's" cy="' + (cy + 5) + '" rx="' + (rx * k + 8).toFixed(0) + '" ry="' + (rx * k * .2 + 2).toFixed(0) + '"/>').join(''); fx.appendChild(g); setTimeout(() => g.remove(), 800); };
  const say = (text, cls) => { call.textContent = text; call.className = 'ar-call ar-go' + (cls ? ' ' + cls : ''); void call.offsetWidth; call.classList.add('ar-in'); };
  // Reps are only counted to know when to nudge the booking link. Nothing is locked and nothing is promised by a number.
  const count = () => { if (st.demo) return; st.n++; st.open++; if (st.open === 8 && dlg && dlg.open && !st.asked) { st.asked = true; setAuto(false); ask.querySelector('a').href = book.href; ask.hidden = false; track('fit_tab', { detail: 'arena_ask' }); }
    if (st.n === 12) { book.classList.add('ar-wake'); hap('done'); track('fit_tab', { detail: 'arena_12' }); } };
  const land = (m, J) => { const now = performance.now(); st.chain = now - st.last < 1500 ? st.chain + 1 : 1; st.last = now;
    const e = J[m.with] || J.lw, kn = J[m.with[0] + 'k'], c = m.shin ? [(kn[0] + 3 * e[0]) / 4, (kn[1] + 3 * e[1]) / 4] : e, x = Math.min(c[0] + 12, BAG.face + 6), y = c[1];
    if (!calm) { spark(x, y, m); st.bagV -= m.power * .5; st.freeze = 40 + m.power * 3; stage.classList.remove('ar-shake'); void stage.offsetWidth; stage.classList.add('ar-shake'); }
    hap(m.power > 8 ? 'done' : 'tap'); sfx(SOUND[m.id] || 'jab', { intensity: .45 + m.power * .05 }); say(m.name); combo.querySelector('b').textContent = st.chain; combo.classList.toggle('on', st.chain > 1); combo.classList.remove('pop'); void combo.offsetWidth; combo.classList.add('pop'); count(); };
  const cue = $('[data-ar-cue]'), cueT = (h, t) => { if (!cue || !t) return; cue.firstElementChild.textContent = h; cue.lastElementChild.textContent = t; };
  const go = (id, lead) => { const m = MOVES[id]; if (!m) return; if (st.move && !m.hold && st.queue.length > 1) return;
    root.querySelectorAll('[data-ar-move]').forEach((b) => b.classList.toggle('is-on', b.dataset.arMove === id));
    cueT(m.name, CUE[id]);
    root.dataset.pose = ''; if (id === 'switch') { hopDust(); sfx('tick', { intensity: .6 }); } st.move = m; if (m.hold) { fx.querySelectorAll('.ar-aura').forEach((n) => n.remove()); const v = via(st.at || 'sit', m.hold); st.queue = v.map((n) => [n, 560, 'in']).concat([[m.hold, v.length ? 900 : 1300, v.length ? 'out' : '']]); } else { st.at = null; st.queue = (lead ? [[lead, 460, 'lead']] : []).concat(m.steps.map((s) => s.slice())); } tip.hidden = true; stepOn();
    if (m.hold) { count(); say(m.name, 'ar-soft'); hap('select'); sfx('inhale', { intensity: .5, dur: 1.1 }); live.textContent = m.name + '. ' + CUE[id]; }
    if (!st.demo && !st.seen[st.mode]) { st.seen[st.mode] = 1; track('fit_tab', { detail: 'arena_' + st.mode }); } };
  const stepOn = () => { const s = st.queue.shift(); if (!s) { st.move = null; st.idleAt = performance.now(); return; } if (st.norm) { st.pose = P[st.norm].slice(); st.norm = null; } st.from = st.pose.slice(); st.to = P[s[0]].slice(); st.dur = calm ? 1 : s[1]; st.t0 = performance.now(); st.hit = s[2] === 'hit'; st.ek = s[2];
    // In yoga the arms take the short way round between shapes.
    if (st.move && st.move.hold) for (let i = 2; i < 6; i++) { while (st.to[i] - st.from[i] > 180) st.to[i] -= 360; while (st.to[i] - st.from[i] < -180) st.to[i] += 360; }
    // Crossing from a yoga shape into a strike: every joint takes the short way to the guard, then the angles are put back to the pose's own numbers.
    if (s[2] === 'lead') { for (let i = 0; i < 14; i++) { while (st.to[i] - st.from[i] > 180) st.to[i] -= 360; while (st.to[i] - st.from[i] < -180) st.to[i] += 360; } st.norm = s[0]; } };
  let last = 0;
  const frame = (now) => { const dt = Math.min(40, now - (last || now)); last = now;
    if (st.freeze > 0) { st.freeze -= dt; st.t0 += dt; } else {
      const k = Math.min(1, (now - st.t0) / st.dur), e = st.hit ? snap(k) : st.ek === 'in' ? k * k : st.ek === 'out' ? 1 - (1 - k) * (1 - k) : ease(k);
      for (let i = 0; i < 17; i++) st.pose[i] = st.from[i] + (st.to[i] - st.from[i]) * e;
      if (k >= 1) { if (st.hit) { st.hit = false; land(st.move, solve(st.pose)); } if (st.queue.length) stepOn(); else if (st.move) { if (st.move.hold) { sfx('exhale', { intensity: .5, dur: 1.6 }); aura(st.move, solve(st.pose)); root.dataset.pose = st.move.id; st.at = st.move.hold; count(); } st.move = null; st.idleAt = now; } } }
    const yoga = st.mode === 'yoga', b = calm ? 0 : Math.sin(now / (yoga ? 1300 : 420));
    const idle = st.pose.slice(); if (!st.move && !calm) { if (yoga) { idle[2] += b * 1.2; idle[4] += b * 1.2; if (root.dataset.pose === 'tree') { const w = Math.sin(now / 1100); idle[0] += w * 1.3; idle[1] -= w * 1.3; idle[8] += w * .8; idle[9] += w * .8; } } else { idle[0] += b * 1.2; idle[2] += b * 2.5; idle[4] -= b * 2; idle[13] += Math.abs(Math.sin(now / 300)) * 2.2; } }
    const J = draw(idle, b); ribbon(now, J); const tn = st.pose[14] || 0; if (tn > .45 && st.wasTurn <= .45 && !calm) { pivot(J); if (st.move && st.move.id === 'round') { wind(J, true); sfx('whoosh', { intensity: .35 }); } } st.wasTurn = tn;
    const sn = st.pose[16] || 0; if (sn > .45 && st.wasSw <= .45 && !calm) { pivot(J, 'ra'); wind(J, true); sfx('whoosh', { intensity: .35 }); } st.wasSw = sn;
    st.bagV += (-st.bagA * .02 - st.bagV * .045) * (dt / 16); st.bagA += st.bagV * (dt / 16); if (st.bagA > 3) { st.bagA = 3; st.bagV *= -.25; } bag.setAttribute('transform', 'rotate(' + st.bagA.toFixed(2) + ' ' + BAG.x + ' ' + BAG.y + ')');
    if (st.on) requestAnimationFrame(frame); };
  const setMode = (mode) => { if (!MODES[mode] || mode === st.mode) return; sfx(mode === 'yoga' ? 'next' : 'bell', { intensity: mode === 'yoga' ? .5 : .35 }); root.dataset.pose = ''; st.mode = mode; st.next = 0; st.chain = 0; st.held = null; st.at = mode === 'yoga' ? 'sit' : null; root.dataset.mode = mode; hap('select');
    $$('[data-ar-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arMode === mode))); $$('[data-ar-set]').forEach((s) => { s.hidden = s.dataset.arSet !== mode; });
    st.move = { name: '' }; st.queue = [[MODES[mode].rest, calm ? 1 : 520]]; stepOn(); st.move = null; combo.classList.remove('on'); cueT('The Movement Lab', 'Explore the techniques we practice on the training floor.'); tip.textContent = MODES[mode].tip; tip.hidden = false;
    book.href = '/fitness/book?pack=12&focus=' + MODES[mode].focus; call.className = 'ar-call'; };
  // Auto play: he works through the mode's combination until the visitor takes over or presses pause.
  const hopDust = () => { if (calm) return; const J = solve(st.pose), g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ar-hit'); g.setAttribute('transform', 'translate(' + J.hip[0].toFixed(0) + ' ' + FLOOR + ')'); g.innerHTML = '<circle class="ar-dust" style="--x:-30px;--d:0s" r="6"/><circle class="ar-dust" style="--x:26px;--d:.04s" r="7"/><circle class="ar-dust" style="--x:-6px;--d:.08s" r="5"/>'; fx.appendChild(g); setTimeout(() => g.remove(), 700); };
  // In the hero she roams: any move from any of the three, picked at random, flowing from one into the next
  // (an uppercut into warrior 3) without going back to a rest pose in between. The panel keeps each mode's own order.
  const ALL = Object.keys(MODES).flatMap((md) => [...new Set(MODES[md].order)].filter((id) => id !== 'sit').map((id) => [md, id]));
  const flip = (mode) => { st.mode = mode; st.next = 0; st.chain = 0; st.held = null; root.dataset.mode = mode; root.dataset.pose = ''; combo.classList.remove('on'); fx.querySelectorAll('.ar-aura').forEach((n) => n.remove());
    $$('[data-ar-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.arMode === mode))); $$('[data-ar-set]').forEach((x) => { x.hidden = x.dataset.arSet !== mode; }); tip.textContent = MODES[mode].tip; book.href = '/fitness/book?pack=12&focus=' + MODES[mode].focus; };
  const roam = () => { let pick; do { pick = ALL[Math.floor(Math.random() * ALL.length)]; } while (pick[1] === st.roamed); st.roamed = pick[1];
    const [md, id] = pick, changed = md !== st.mode; if (changed) { flip(md); if (md === 'yoga') st.at = 'guard'; }
    go(id, changed && md !== 'yoga' ? MODES[md].rest : null); };
  const next = () => { if (st.demo) return roam(); const o = MODES[st.mode].order; go(o[st.next++ % o.length]); };
  const setAuto = (on) => { st.auto = on; autoB.setAttribute('aria-pressed', String(on)); $('[data-ar-auto-t]').textContent = on ? 'Pause' : 'Auto play'; if (on) { tip.hidden = true; st.idleAt = 0; if (!st.seen.auto) { st.seen.auto = 1; track('fit_tab', { detail: 'arena_auto' }); } } };
  setInterval(() => { if (!(st.auto || st.demo) || !st.on || st.move || document.hidden) return; if (performance.now() - st.idleAt > (st.mode === 'yoga' ? (st.demo ? 1900 : 2400) : st.demo ? 900 : 420)) next(); }, 120);
  // The hero shows the arena small. A tap on it, or on a mode plate, opens it up in a dialog with every control.
  const dlg = document.querySelector('[data-arx]'), slot = document.querySelector('[data-arx-slot]');
  const mini = () => root.classList.contains('ar-mini');
  // After a few moves in the panel, one prompt to book. It never counts taps against sessions, and shows once per opening.
  const ask = document.createElement('div'); ask.className = 'ar-ask'; ask.hidden = true; ask.innerHTML = '<p>Want to practice this in person?<small>Book a private session and we will work on it together.</small></p><a href="/fitness/book?pack=12" data-qk-open data-ar-ask-go>Book a Session</a><button type="button" data-ar-ask-x>Keep exploring</button>'; stage.appendChild(ask);
  const openUp = (mode) => { if (!dlg || !dlg.showModal || dlg.open) return; slot.style.minHeight = slot.offsetHeight + 'px'; st.demo = false; root.classList.remove('ar-mini'); dlg.querySelector('[data-arx-in]').appendChild(root); dlg.showModal();
    st.next = 0; st.open = 0; st.asked = false; ask.hidden = true; if (mode && mode !== st.mode) setMode(mode); tip.textContent = MODES[st.mode].tip; tip.hidden = false; track('fit_tab', { detail: 'arena_open' }); haptic('select');
    // It plays by itself as soon as it opens, and stops the moment the visitor picks a move.
    if (!calm) setAuto(true); };
  const shut = () => { setAuto(false); ask.hidden = true; root.querySelectorAll('[data-ar-move].is-on').forEach((b) => b.classList.remove('is-on')); root.classList.add('ar-mini'); slot.appendChild(root); slot.style.minHeight = ''; st.demo = !calm; st.next = 0; };
  if (dlg && slot) { dlg.addEventListener('close', shut); dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-arx-x]')) dlg.close(); }); st.demo = !calm; } else root.classList.remove('ar-mini');
  const sndB = $('[data-ar-snd]'), showSnd = () => { const on = !SFX.isMuted(); sndB.setAttribute('aria-pressed', String(on)); sndB.setAttribute('aria-label', on ? 'Sound is on. Turn it off' : 'Sound is off. Turn it on'); };
  showSnd();
  root.addEventListener('click', (e) => { if (e.target.closest('[data-ar-ask-x]')) { ask.hidden = true; return; } if (e.target.closest('[data-ar-ask-go]')) { if (dlg && dlg.open) dlg.close(); return; }
    if (mini()) { if (e.target.closest('a')) return; const md = e.target.closest('[data-ar-mode]'); openUp(md ? md.dataset.arMode : null); return; } SFX.unlock(); if (e.target.closest('[data-ar-snd]')) { SFX.setMuted(!SFX.isMuted()); showSnd(); hap('select'); if (!SFX.isMuted()) SFX.play('tick'); if (!st.seen.snd) { st.seen.snd = 1; track('fit_tab', { detail: 'arena_sound' }); } return; }
    const mv = e.target.closest('[data-ar-move]'), md = e.target.closest('[data-ar-mode]');
    if (e.target.closest('[data-ar-auto]')) { setAuto(!st.auto); hap('select'); }
    else if (mv) { setAuto(false); go(mv.dataset.arMove); } else if (md) setMode(md.dataset.arMode);
    else if (e.target.closest('[data-ar-tap]')) { setAuto(false); next(); } });
  // The loop only runs while the arena is on screen.
  const wake = (on) => { if (on && !st.on) { st.on = true; last = 0; requestAnimationFrame(frame); } else if (!on) st.on = false; };
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => wake(es[0].isIntersecting)).observe(stage); else wake(true);
  root.classList.add('ar-live');
}
