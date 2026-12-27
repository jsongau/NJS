#!/usr/bin/env python3
# Draws partials/fitness/art/art-coach-bag.html: the one-two into a heavy bag, for the "Your coach" card on the fitness home.
# It lifts the two gloves from art-coach.html (so they stay one drawing) and swaps the comic bursts and counters for a bag that swings.
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'partials/fitness/art/art-coach.html').read_text()
defs = src[src.index('<defs>') + 6:src.index('</defs>')]
defs = defs.replace('<clipPath id="ac-all"><rect x="-10" y="-20" width="560" height="480" rx="26"/></clipPath>', '<clipPath id="ac-all"><rect x="-40" y="-80" width="640" height="580"/></clipPath>')
body = src[src.index('</defs>') + 7:]
def cut(a, b): return body[body.index(a):body.index(b)]
speed = cut('<g clip-path="url(#ac-all)">', '<path class="ac-jabtrail"')
lead = cut('<g class="ac-lead">', '<g class="ac-jabhit"')
cross = cut('<g class="ac-glove">', '<g class="ac-hit"')

# ---- The choreography: three combinations over one loop. Times in seconds. Poses are (dx, dy, turn, stretch x, stretch y).
T = 10.0
REST = (0, 0, 0, 1, 1)
JW, JAB, JHALF = (-18, 3, -4, .96, 1.03), (142, -4, 2, 1.1, .94), (70, -2, 0, 1, 1)
HW, HOOK = (-14, -26, 14, .98, 1.02), (132, 34, -20, 1.07, .95)
CW, CROSS = (-58, 6, -7, .94, 1.05), (34, 0, 1, 1.13, .93)
BW, BODY = (-50, 40, 6, .95, 1.04), (30, 74, 9, 1.1, .94)
XW, XCROSS = (-72, 4, -9, .93, 1.06), (42, -2, 2, 1.17, .91)
LEAD = [(0, REST), (.29, JW), (.45, JAB), (.6, JAB), (.9, REST),
        (3.3, REST), (3.44, JW), (3.6, JAB), (3.72, JAB), (3.84, JHALF), (3.95, JAB), (4.1, JAB), (4.4, REST),
        (4.9, REST), (5.08, HW), (5.26, HOOK), (5.42, HOOK), (5.8, REST),
        (6.7, REST), (6.84, JW), (7.0, JAB), (7.14, JAB), (7.42, REST),
        (7.95, REST), (8.12, HW), (8.3, HOOK), (8.44, HOOK), (8.8, REST), (T, REST)]
REAR = [(0, REST), (.7, REST), (.95, CW), (1.15, CROSS), (1.45, CROSS), (1.9, REST),
        (4.3, REST), (4.48, CW), (4.64, CROSS), (4.86, CROSS), (5.2, REST),
        (7.3, REST), (7.46, BW), (7.62, BODY), (7.84, BODY), (8.2, REST),
        (8.62, REST), (8.84, XW), (9.02, XCROSS), (9.4, XCROSS), (9.9, REST), (T, REST)]
# (time, x, y on the bag, push in degrees a second, size of the mark)
HITS = [(.45, 408, 138, 10, 0), (1.15, 426, 286, 40, 1),
        (3.6, 408, 138, 9, 0), (3.95, 408, 138, 11, 0), (4.64, 426, 286, 38, 1), (5.26, 414, 176, 22, 1),
        (7.0, 408, 138, 10, 0), (7.62, 424, 356, 30, 1), (8.3, 414, 176, 22, 1), (9.02, 428, 284, 54, 2)]

def pct(t): return ('%.2f' % (100 * t / T)).rstrip('0').rstrip('.') + '%'
def pose_css(name, script):
    hits = {JAB, HOOK, CROSS, BODY, XCROSS}
    out = []
    for i, (t, (dx, dy, r, sx, sy)) in enumerate(script):
        nxt = script[i + 1][1] if i + 1 < len(script) else REST
        ease = 'cubic-bezier(.6, 0, .9, .5)' if nxt in hits and script[i][1] not in hits else 'cubic-bezier(.2, .7, .3, 1)'
        out.append('%s { translate: %dpx %dpx; rotate: %ddeg; scale: %s %s; animation-timing-function: %s; }' % (pct(t), dx, dy, r, sx, sy, ease))
    return '@keyframes %s { %s }' % (name, ' '.join(out))
def pulses(name, prop, base, items):
    # items: (time, peak, hold, fall) -> a value that rests at base and jumps at each time
    ks = [(0, base)]
    for t, peak, hold, fall in items:
        ks += [(t - .03, base), (t, peak), (t + hold, peak), (t + hold + fall, base)]
    ks.append((T, base))
    return '@keyframes %s { %s }' % (name, ' '.join('%s { %s: %s; }' % (pct(t), prop, v) for t, v in ks))
def swing():
    # A damped pendulum, pushed at every hit. The gloves stop it from swinging far back towards them.
    w, z, dt = 2 * 3.14159 / 1.45, .2, .002
    th = v = 0.0; frames = []; n = int(T / dt)
    for lap in range(3):
        frames = []
        for i in range(n):
            t = i * dt
            for ht, _, _, push, _ in HITS:
                if abs(t - ht) < dt / 2: v -= push
            v += (-w * w * th - 2 * z * w * v) * dt; th += v * dt
            if i % 50 == 0: frames.append((t, th if th < 2.5 else 2.5 + (th - 2.5) * .25))
    frames.append((T, frames[0][1]))
    return frames
SW = swing()
def at(t): return min(SW, key=lambda f: abs(f[0] - t))[1]
for h in HITS: print('  hit %.2fs bag at %+.1f deg' % (h[0], at(h[0])))
css = ['@media (prefers-reduced-motion: no-preference) {',
  '  .nf-art-coach.cb.live .ac-lead { animation: cb-lead %gs linear infinite; } .nf-art-coach.cb.live .ac-glove { animation: cb-rear %gs linear infinite; }' % (T, T),
  '  .nf-art-coach.cb.live .cb-bob { animation: cb-bob 1.300s ease-in-out infinite alternate; } .nf-art-coach.cb.live .cb-bob2 { animation-duration: 1.700s; animation-delay: -.600s; }',
  '  .nf-art-coach.cb.live .cb-bag { animation: cb-bag %gs linear infinite; } .nf-art-coach.cb.live .cb-shadow { transform-box: fill-box; transform-origin: center; animation: cb-shadow %gs linear infinite; }' % (T, T),
  '  .nf-art-coach.cb.live .ac-lead .ac-kiss { animation: cb-kissl %gs linear infinite; } .nf-art-coach.cb.live .ac-glove .ac-kiss { animation: cb-kissr %gs linear infinite; }' % (T, T),
  '  .nf-art-coach.cb.live .ac-shake { animation: cb-shake %gs linear infinite; } .nf-art-coach.cb.live .ac-glowc { animation: cb-glow %gs linear infinite; }' % (T, T),
  '  .nf-art-coach.cb.live .cb-ring { animation: cb-ring %gs ease-out infinite; animation-delay: var(--at); } .nf-art-coach.cb.live .cb-fly { animation: cb-fly %gs cubic-bezier(.1, .7, .3, 1) infinite; animation-delay: var(--at); } .nf-art-coach.cb.live .cb-dent { animation: cb-dent %gs linear infinite; animation-delay: var(--at); }' % (T, T, T),
  '}',
  pose_css('cb-lead', LEAD), pose_css('cb-rear', REAR),
  '@keyframes cb-bob { from { translate: 0 -4px; } to { translate: 0 5px; } }',
  '@keyframes cb-bag { %s }' % ' '.join('%s { rotate: %.2fdeg; }' % (pct(t), a) for t, a in SW[::2] + [SW[-1]]),
  '@keyframes cb-shadow { %s }' % ' '.join('%s { translate: %.1fpx 0; }' % (pct(t), -a * 7.6) for t, a in SW[::4] + [SW[-1]]),
  pulses('cb-kissl', 'opacity', 0, [(t, .95, .12, .2) for t, x, y, p, k in HITS if (x, y) in ((408, 138), (414, 176))]),
  pulses('cb-kissr', 'opacity', 0, [(t, .95, .2, .25) for t, x, y, p, k in HITS if (x, y) not in ((408, 138), (414, 176))]),
  pulses('cb-glow', 'opacity', .3, [(t, .5 + .25 * k, .1, .5) for t, x, y, p, k in HITS]),
  '@keyframes cb-shake { %s }' % ' '.join('%s { translate: %gpx %gpx; }' % (pct(tt), dx, dy) for tt, dx, dy in sorted([(0, 0, 0), (T, 0, 0)] + [f for t, x, y, p, k in HITS for f in ((t - .02, 0, 0), (t + .03, 2 + 3 * k, -1 - k), (t + .08, -1 - 2 * k, 1), (t + .14, 1 + k, 0), (t + .22, 0, 0))])),
  '@keyframes cb-ring { 0% { opacity: 0; scale: .3; } .4% { opacity: .95; } 6%, 100% { opacity: 0; scale: 1.900; } }',
  '@keyframes cb-fly { 0% { opacity: 0; translate: 0 0; scale: .5; } .5% { opacity: .9; } 7%, 100% { opacity: 0; translate: var(--dx) var(--dy); scale: 1.500; } }',
  '@keyframes cb-dent { 0%, 2.500% { opacity: 1; } 5%, 100% { opacity: 0; } }']
fx = ''
dents = ''
import random
random.seed(7)
for t, x, y, push, k in HITS:
    r = (22, 44, 60)[k]
    fx += '<g style="--at:%gs"><circle class="cb-ring" cx="%d" cy="%d" r="%d" stroke="#FFE08A" stroke-width="%s"/>' % (t, x - 4, y, r, ('2', '3', '3.500')[k])
    if k: fx += '<circle class="cb-ring" cx="%d" cy="%d" r="%d" stroke="#fff" stroke-width="1.500"/>' % (x - 4, y, r * .6)
    for j in range((2, 5, 8)[k]):
        dx, dy = -random.randint(30, 90) - 20 * k, random.randint(-90, 70)
        fx += '<circle class="cb-fly" style="--dx:%dpx;--dy:%dpx" cx="%d" cy="%d" r="%.1f" fill="%s"/>' % (dx, dy, x - 6, y + random.randint(-14, 14), random.uniform(2, 5.5), random.choice(['#FFF3E2', '#FFE08A', '#FFB199']))
    fx += '</g>'
    dents += '<ellipse class="cb-dent" style="--at:%gs" cx="%d" cy="%d" rx="%d" ry="%d" fill="url(#cb-dentg)"/>' % (t, x + 8, y, (16, 30, 38)[k], (26, 52, 64)[k])
K = '#0E0F11'
more = ('<linearGradient id="cb-hide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".22" stop-color="#F1E8DB"/><stop offset=".7" stop-color="#CDBFAC"/><stop offset="1" stop-color="#8F8272"/></linearGradient>'
  '<linearGradient id="cb-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4A515B"/><stop offset=".5" stop-color="#2A2F36"/><stop offset="1" stop-color="#15171A"/></linearGradient>'
  '<linearGradient id="cb-band" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFB199"/><stop offset=".4" stop-color="#FF8A6B"/><stop offset="1" stop-color="#B8442A"/></linearGradient>'
  '<linearGradient id="cb-spot" gradientUnits="userSpaceOnUse" x1="0" y1="-300" x2="0" y2="480"><stop offset="0" stop-color="#FFF3E2" stop-opacity=".130"/><stop offset="1" stop-color="#FFF3E2" stop-opacity="0"/></linearGradient>'
  '<radialGradient id="cb-floor"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
  '<radialGradient id="cb-dentg"><stop offset="0" stop-color="#5B4A3A" stop-opacity=".55"/><stop offset="1" stop-color="#5B4A3A" stop-opacity="0"/></radialGradient>')
seam = 'stroke="' + K + '" stroke-width="1.600" stroke-dasharray="5 5" opacity=".35"'
bag = ('<g class="cb-bag">'
  '<path d="M478-70V-34" stroke="#AEB4BC" stroke-width="5" stroke-dasharray="9 4"/><circle cx="478" cy="-30" r="8" fill="none" stroke="#DADDE2" stroke-width="4"/>'
  '<path d="M474-24L428 14M482-24L528 14M478-22V12" stroke="#AEB4BC" stroke-width="4" stroke-dasharray="8 4"/>'
  '<rect x="410" y="10" width="136" height="400" rx="30" fill="url(#cb-hide)" stroke="' + K + '" stroke-width="3.500"/>'
  '<path d="M410 40a30 30 0 0 1 30-30h76a30 30 0 0 1 30 30v22H410z" fill="url(#cb-cap)" stroke="' + K + '" stroke-width="3.500"/>'
  '<path d="M410 358h136v22a30 30 0 0 1-30 30h-76a30 30 0 0 1-30-30z" fill="url(#cb-cap)" stroke="' + K + '" stroke-width="3.500"/>'
  '<rect x="410" y="196" width="136" height="44" fill="url(#cb-band)" stroke="' + K + '" stroke-width="3"/>'
  '<path d="M414 204h128M414 232h128" stroke="#fff" stroke-width="1.600" stroke-dasharray="5 5" opacity=".7"/>'
  '<path d="M414 72h128M414 348h128M478 66v126M478 244v110" ' + seam + '/>'
  '<path d="M428 70v118M428 248v100" stroke="#fff" stroke-width="7" opacity=".55"/><path d="M428 20v32M428 366v30" stroke="#fff" stroke-width="5" opacity=".18"/>'
  '<path d="M440 14v-4M516 14v-4" stroke="#DADDE2" stroke-width="6"/>'
  + dents +
    '</g>')
out = ('<figure class="nf-art nf-art-coach cb" aria-hidden="true">\n<svg viewBox="-30 -70 620 560" fill="none" stroke-linecap="round" stroke-linejoin="round">\n  <defs>' + defs + more + '</defs>\n'
  '  <path d="M478-700L300 480h390z" fill="url(#cb-spot)"/><path d="M478-700V-76" stroke="#AEB4BC" stroke-width="5" stroke-dasharray="9 4"/><circle cx="478" cy="-70" r="7" fill="#15171A" stroke="#DADDE2" stroke-width="3.500"/><path d="M-30 452h620" stroke="#fff" stroke-width="1.500" opacity=".12"/>\n'
  '  <g class="ac-shake">\n  <circle class="ac-glowc" cx="430" cy="286" r="180" fill="url(#ac-glow)"/>\n  <g class="cb-quiet">' + speed.rstrip() + '</g>\n'
  '  <ellipse class="cb-shadow" cx="478" cy="456" rx="110" ry="13" fill="url(#cb-floor)"/>\n  ' + bag + '\n  <g class="cb-bob">' + lead.rstrip() + '</g>\n  <g class="cb-bob cb-bob2">' + cross.rstrip() + '</g>\n  ' + fx + '\n  </g>\n</svg>\n</figure>\n')
assert out.count('<g') == out.count('</g>'), (out.count('<g'), out.count('</g>'))
(root / 'partials/fitness/art/art-coach-bag.html').write_text(out)
cssp = root / 'assets/studio/fitness.css'
c = cssp.read_text(); a = c.index('/* cb-motion:start'); a = c.index('\n', a) + 1; b = c.index('/* cb-motion:end */')
cssp.write_text(c[:a] + '\n'.join(css) + '\n' + c[b:])
print('wrote art-coach-bag.html', len(out), 'and', len('\n'.join(css)), 'bytes of motion css')
