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
lead = cut('<path class="ac-jabtrail"', '<g class="ac-jabhit"')
cross = cut('<g class="ac-smear">', '<g class="ac-hit"')
hit = cut('<g class="ac-hit"', '<g class="ac-tags"')
hit = re.sub(r'<g class="ac-burst">.*?</g>', '', hit, count=1, flags=re.S)
hit = re.sub(r'<path class="ac-arc"[^>]*/>', '', hit)
hit = hit.replace('stroke-width="6"/><circle class="ac-ring ac-ring2" r="70" stroke="#fff" stroke-width="3"', 'stroke-width="3"/><circle class="ac-ring ac-ring2" r="70" stroke="#fff" stroke-width="1.500"')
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
  '<ellipse class="cb-dent cb-dent1" cx="418" cy="140" rx="20" ry="30" fill="url(#cb-dentg)"/><ellipse class="cb-dent cb-dent2" cx="424" cy="290" rx="34" ry="58" fill="url(#cb-dentg)"/>'
  '</g>')
dust = ''.join('<circle class="cb-dust" style="--dx:%dpx;--dy:%dpx;--k:%d" cx="412" cy="%d" r="%s" fill="#FFF3E2"/>' % d for d in [(-46, -70, 0, 262, '5'), (-70, -24, 1, 280, '7'), (-58, 30, 2, 304, '4.500'), (-30, -96, 3, 250, '3.500'), (-84, 6, 4, 292, '3')])
out = ('<figure class="nf-art nf-art-coach cb" aria-hidden="true">\n<svg viewBox="-30 -70 620 560" fill="none" stroke-linecap="round" stroke-linejoin="round">\n  <defs>' + defs + more + '</defs>\n'
  '  <path d="M478-700L300 480h390z" fill="url(#cb-spot)"/><path d="M478-700V-76" stroke="#AEB4BC" stroke-width="5" stroke-dasharray="9 4"/><circle cx="478" cy="-70" r="7" fill="#15171A" stroke="#DADDE2" stroke-width="3.500"/><path d="M-30 452h620" stroke="#fff" stroke-width="1.500" opacity=".12"/>\n'
  '  <g class="ac-shake">\n  <circle class="ac-glowc" cx="430" cy="286" r="180" fill="url(#ac-glow)"/>\n  <g class="cb-quiet">' + speed.rstrip() + '</g>\n'
  '  <ellipse class="cb-shadow" cx="478" cy="456" rx="110" ry="13" fill="url(#cb-floor)"/>\n  ' + bag + '\n  ' + lead.rstrip() + '\n'
  '  <circle class="cb-jr" cx="408" cy="138" r="26" stroke="#FFE08A" stroke-width="2.500"/>\n  ' + cross.rstrip() + '\n  ' + hit.rstrip() + '\n  ' + dust + '\n  </g>\n</svg>\n</figure>\n')
assert out.count('<g') == out.count('</g>'), (out.count('<g'), out.count('</g>'))
(root / 'partials/fitness/art/art-coach-bag.html').write_text(out)
print('wrote art-coach-bag.html', len(out))
