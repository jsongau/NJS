// Client avatars for the coach portal. Twelve original animals: no real mascots, no visible teeth.
// Drawn by Goldsmith, 2026-12-22. Light: top left, on every animal.
//
// Contract (unchanged): ANIMALS is { id: { name, bg } }; avatar(id, cls) returns ONE string that starts with
// exactly `<svg class="av ` (callers string-replace that prefix to place an avatar inside another SVG) and has
// viewBox 0 0 64 64. An unknown id draws the otter.
//
// Ids: fur is shaded with radial gradients and the bust is clipped to the round tile, so each avatar needs four
// ids. A fixed id would be shared by every copy on the page, and the copies would all point at the FIRST one in
// the document: when that first copy sits in a hidden view (display: none), every visible copy loses its fills.
// So every call to avatar() stamps its own suffix from a module counter (av0a, av0b, av0c, av0k, av1a, ...).
// Rule for callers: call avatar() once per place it is shown. Do not cache one string and insert it twice.
//
// Motion hooks:
//   portal CSS (existing)   .eye blinks, g.bob idles, .ear-l / .ear-r wiggle while the root has class "go".
//   avatars.css (signature) one calm idle detail per animal, always on a wrapper the hooks above never touch:
//     otter .av-whisk whiskers twitch      owl .av-tilt head tilts          fox .av-flick one ear flicks
//     panda .av-sway head sways            penguin .av-wave flipper lifts   tiger .av-swish tail tip swishes
//     bunny .av-twitch nose twitches       frog .av-puff throat pulses      koala .av-doze sleepy half blink
//     redpanda .av-curl ringed tail curls  shiba .av-brow brow dots lift    axolotl .av-gill gills drift
export const ANIMALS = {
  otter:    { name: 'Otter',     bg: '#CDE9E4' },
  owl:      { name: 'Owl',       bg: '#E9DDF3' },
  fox:      { name: 'Fox',       bg: '#FFE0CF' },
  panda:    { name: 'Panda',     bg: '#DCEBD6' },
  penguin:  { name: 'Penguin',   bg: '#D9E4F2' },
  tiger:    { name: 'Tiger',     bg: '#FFE9C2' },
  bunny:    { name: 'Bunny',     bg: '#F3C5D1' },
  frog:     { name: 'Frog',      bg: '#DDF0CF' },
  koala:    { name: 'Koala',     bg: '#DCDDF7' },
  redpanda: { name: 'Red panda', bg: '#CFEEDD' },
  shiba:    { name: 'Shiba',     bg: '#F8D6CF' },
  axolotl:  { name: 'Axolotl',   bg: '#C8EAF4' },
};

const INK = '#2A1C16';
const f = n => String(+n.toFixed(1)).replace(/^0\./, '.');
// Dark eye: tall oval, a big catchlight on the light side, a small bounce light opposite.
const eye = (x, y, rx = 3.1, ry = 3.7, ink = INK, wrap = '') =>
  `<g class="eye" fill="#fff">${wrap ? `<g class="${wrap}">` : ''}<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${ink}"/>` +
  `<circle cx="${f(x - rx * .36)}" cy="${f(y - ry * .38)}" r="${f(rx * .38)}"/>` +
  `<circle cx="${f(x + rx * .4)}" cy="${f(y + ry * .42)}" r="${f(rx * .17)}" opacity=".6"/>${wrap ? '</g>' : ''}</g>`;
// Coloured eye: iris with a darker ring, a large round pupil, the same two lights.
const iris = (x, y, r, c, ring, p = .62) =>
  `<g class="eye" fill="#fff"><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${ring}" stroke-width=".8"/><circle cx="${x}" cy="${f(y + .2)}" r="${f(r * p)}" fill="#17110E"/>` +
  `<circle cx="${f(x - r * .36)}" cy="${f(y - r * .4)}" r="${f(r * .3)}"/><circle cx="${f(x + r * .4)}" cy="${f(y + r * .42)}" r="${f(r * .13)}" opacity=".6"/></g>`;
const blush = (c, y, x = 18.5, o = .4) => `<g fill="${c}" opacity="${o}"><ellipse cx="${x}" cy="${y}" rx="3.4" ry="2"/><ellipse cx="${64 - x}" cy="${y}" rx="3.4" ry="2"/></g>`;
// Line work (lids, mouths, whiskers). fill none, round caps and round joins are set once, on the root svg.
const ln = (d, c = INK, w = 1.2, more = '') => `<path d="${d}" stroke="${c}" stroke-width="${w}"${more}/>`;
const rim = d => ln(d, '#fff', 1.1, ' opacity=".55"');
// Contact shadow under the chin: mostly hidden by the head, so only a soft sliver shows (y is the chin).
const under = y => `<ellipse cx="32" cy="${f(y - 1.3)}" rx="10" ry="2.3" fill="#1B1010" opacity=".12"/>`;

// Each animal: a and b are its two fur gradients [light, base, dark]; bust is clipped to the tile; head is not,
// so ears may stand past the circle. "@a" and "@b" become this copy's gradient ids.
const ART = {
  otter: {
    a: ['#9A6B49', '#6F4A32', '#4A2F1F'], b: ['#F3DBB8', '#CFA67B', '#A27A54'],
    bust: `<path d="M7 68Q9 49.5 32 47.5 55 49.5 57 68z" fill="@a"/><ellipse cx="32" cy="64" rx="10" ry="9.5" fill="@b"/>${under(49.5)}`,
    head: `<g class="ear-l"><circle cx="12.8" cy="28.4" r="4.2" fill="@a"/><circle cx="13.2" cy="28.8" r="1.9" fill="#3F2619"/></g><g class="ear-r"><circle cx="51.4" cy="27.6" r="4.2" fill="@a"/><circle cx="51" cy="28" r="1.9" fill="#3F2619"/></g>
<path d="M32 15.5Q47 15.5 51.5 26.5 54.5 34 51 41 45 49.5 32 49.5 19 49.5 13 41 9.5 34 12.5 26.5 17 15.5 32 15.5z" fill="@b"/><path d="M29 16q1.5-3.4 4.6-2.6-1.2 1-.8 2.4 1.6-1.6 3.6-.6-1.4.6-1.6 2z" fill="#B88D62"/>${rim('M13.5 28Q17 17.5 28 16.3')}
${eye(22.4, 31.4, 2.9, 3.4)}${eye(41.6, 31.4, 2.9, 3.4)}${ln('M19 27.8q3-2.2 6.2-.9M38.8 26.9q3.2-1.3 6.2.9', '#8A6240', 1.2)}${blush('#F0805F', 38, 17.5)}
<ellipse cx="26.8" cy="40.6" rx="6.6" ry="4.9" fill="#FFFBF1"/><ellipse cx="37.2" cy="40.6" rx="6.6" ry="4.9" fill="#FFFBF1"/><path d="M27 34.8Q32 32.6 37 34.8 36.4 39.8 32 40.6 27.6 39.8 27 34.8z" fill="#3A2418"/><ellipse cx="30.4" cy="35.6" rx="1.8" ry=".7" fill="#fff" opacity=".45"/>
${ln('M32 40.6v1.5M32 42.1q-2.2 2.2-4.4.5M32 42.1q2.2 2.2 4.4.5', '#3A2418', 1.1)}
<g class="av-whisk">${ln('M20.2 40l-8.4-1.8M20.4 42.2l-8 1.6', '#6F4A32', .7)}</g><g class="av-whisk av-r">${ln('M43.8 40l8.4-1.8M43.6 42.2l8 1.6', '#6F4A32', .7)}</g>`,
  },
  owl: {
    a: ['#A888CF', '#7650A0', '#4C3170'], b: ['#fff', '#FFF2DF', '#EACDAA'],
    bust: `<path d="M8 68Q8 46 32 46 56 46 56 68z" fill="@a"/>${ln('M23 57q3 2.6 6 0 3 2.6 6 0 3 2.6 6 0M26 61.5q3 2.6 6 0 3 2.6 6 0', '#C3A8E2', 1.2, ' opacity=".8"')}`,
    head: `<g class="av-tilt"><g class="ear-l"><path d="M13.5 22Q8.5 15 10.5 9 17 12 22.5 17z" fill="@a"/></g><g class="ear-r"><path d="M50.5 21Q56 14 54.2 8 47.5 11 41.5 16z" fill="@a"/></g>
<path d="M32 12Q50.5 12 54 29 55.5 43.5 44 49.5 32 53 20 49.5 8.5 43.5 10 29 13.5 12 32 12z" fill="@a"/>${rim('M11.6 27Q15 14.6 28 13')}
<path d="M11.5 21.5Q23 17 32 26 41 17 52.5 21.5 42 22 32 31.5 22 22 11.5 21.5z" fill="#3F2760"/>
<circle cx="22.8" cy="32" r="9.4" fill="@b"/><circle cx="41.2" cy="32" r="9.4" fill="@b"/><circle cx="22.8" cy="32" r="7.8" stroke="#E2BE94" stroke-width="1.6" stroke-dasharray=".5 2.2" opacity=".9"/><circle cx="41.2" cy="32" r="7.8" stroke="#E2BE94" stroke-width="1.6" stroke-dasharray=".5 2.2" opacity=".9"/>
${iris(23.4, 32.4, 5.2, '#F7B531', '#C77A14')}${iris(40.6, 32.4, 5.2, '#F7B531', '#C77A14')}
<path d="M29.8 37.2Q32 35.6 34.2 37.2L32 42.6z" fill="#F2A12E"/><path d="M30.6 37.3Q32 36.3 33.4 37.3L32 38.6z" fill="#FFD27A"/>
${ln('M20 46q2 1.7 4 0M40 46q2 1.7 4 0M27 48.4q2 1.7 4 0M33 48.4q2 1.7 4 0', '#C3A8E2', 1.1, ' opacity=".75"')}</g>`,
  },
  fox: {
    a: ['#FFB877', '#F0873A', '#C45F1D'], b: ['#fff', '#FFF4E4', '#EBD3B4'],
    bust: `<path d="M8 68Q10 50 32 48 54 50 56 68z" fill="@a"/><path d="M22 51Q27 56.5 32 54.5 37 56.5 42 51 44.5 60 40 68H24Q19.5 60 22 51z" fill="@b"/>${under(52)}`,
    head: `<g class="ear-l"><path d="M11.5 28Q9.5 12 16 5.5 24 10.5 28 19.5z" fill="@a"/><path d="M14.8 23Q14 14 16.8 10.2 21.2 13.6 23.6 18.8z" fill="#4A2A1C"/></g><g class="ear-r"><g class="av-flick"><path d="M52.5 28Q55 12.5 49 5 40.5 10 36 19.5z" fill="@a"/><path d="M49.2 23Q50.4 14 48 9.8 43.2 13.2 40.4 18.8z" fill="#4A2A1C"/></g></g>
<path d="M32 14.5Q46 14.5 51 26 57.5 33.5 56.5 38 47 47.5 32 52 17 47.5 7.5 38 6.5 33.5 13 26 18 14.5 32 14.5z" fill="@a"/>${rim('M12.8 28Q17.5 16.8 28.5 15.4')}
<path d="M7.5 38Q17 33.5 24.5 38.5 28.5 33.5 32 33.5 35.5 33.5 39.5 38.5 47 33.5 56.5 38 47 47.5 32 52 17 47.5 7.5 38z" fill="@b"/>
${eye(23.4, 31.2)}${eye(40.6, 31.2)}${ln('M19.4 28.6q3.4-3.2 7.6-.6M37 28q4.2-2.6 7.6.6', '#8A4514', 1.3)}${blush('#FF7A5C', 39.6, 17.5, .32)}
<path d="M29 41.6Q32 40.2 35 41.6 34.4 44.8 32 45.2 29.6 44.8 29 41.6z" fill="${INK}"/><ellipse cx="31.2" cy="42.1" rx="1.1" ry=".5" fill="#fff" opacity=".5"/>${ln('M32 45.2v1.1M32 46.3q-1.8 1.7-3.6.4M32 46.3q1.8 1.7 3.6.4', INK, 1)}`,
  },
  panda: {
    a: ['#fff', '#F6F5EF', '#C9CDC2'], b: ['#555965', '#2B2D34', '#16171B'],
    bust: `<path d="M7 68Q9 49.5 32 47.5 55 49.5 57 68z" fill="@b"/>${under(51)}`,
    head: `<g class="av-sway"><g class="ear-l"><circle cx="15" cy="17.2" r="7" fill="@b"/><circle cx="15.6" cy="18" r="3.2" fill="#4A4D58"/></g><g class="ear-r"><circle cx="49.4" cy="16.6" r="7" fill="@b"/><circle cx="48.8" cy="17.4" r="3.2" fill="#4A4D58"/></g>
<path d="M32 13Q48 13 52.5 27 55.5 36 51.5 42.5 45 51 32 51 19 51 12.5 42.5 8.5 36 11.5 27 16 13 32 13z" fill="@a"/>${rim('M12.4 28Q16 16 28 14')}
<ellipse cx="22.6" cy="32" rx="6" ry="7.4" fill="@b" transform="rotate(24 22.6 32)"/><ellipse cx="41.4" cy="32" rx="6" ry="7.4" fill="@b" transform="rotate(-24 41.4 32)"/>
${eye(23.4, 32.2, 2.9, 3.4, '#0C0D10')}${eye(40.6, 32.2, 2.9, 3.4, '#0C0D10')}${ln('M20.2 30q3-2.8 6.4-.8M37.4 29.2q3.4-2 6.4.8', '#6B6F7C', 1)}${blush('#FF8FA3', 41.4, 17.5, .45)}
<path d="M29 38.6Q32 37.2 35 38.6 34.4 41.6 32 42 29.6 41.6 29 38.6z" fill="#1D1E23"/><ellipse cx="31.2" cy="39.1" rx="1.1" ry=".5" fill="#fff" opacity=".5"/>${ln('M32 42v1.3M32 43.3q-2 2-4 .5M32 43.3q2 2 4 .5', '#1D1E23', 1.1)}</g>`,
  },
  penguin: {
    a: ['#465E8C', '#263450', '#121A2B'], b: ['#fff', '#F6F8FB', '#CBD5E2'],
    bust: `<path d="M12 68Q11 49 20 43H44Q53 49 52 68z" fill="@a"/><ellipse cx="32" cy="65" rx="13" ry="14" fill="@b"/>`,
    head: `<g class="ear-l"><path d="M14.5 43Q7 45.5 5.5 53.5 11.5 53 16 48z" fill="#1B2640"/></g><g class="ear-r"><g class="av-wave"><path d="M49.5 43Q57 45.5 58.5 53.5 52.5 53 48 48z" fill="#1B2640"/></g></g>
<path d="M17.5 24Q12 21.5 10 17 14.5 18.5 17.5 21 14 15.5 15 12.5 18.5 16 20.5 22zM46.5 24Q52 21.5 54.5 16.5 49.5 18.5 46.5 21 50 15 49 12 45.5 16 43.5 22z" fill="#F8C93D"/>
<path d="M32 9.5Q49.5 9.5 52 28 53 40 46.5 46.5 40 51 32 51 24 51 17.5 46.5 11 40 12 28 14.5 9.5 32 9.5z" fill="@a"/><path d="M30.5 10.2q-.2-4.4 3.8-5.8-1 2.2-.2 3.6 1.4-1.8 3.4-1.6-1.8 1.4-2 3.8z" fill="#263450"/>${rim('M13.4 27Q16 13 28 10.8')}
<path d="M32 25Q27.5 19 21.5 20.5 15.5 22.5 16.5 31.5 18 42.5 32 47 46 42.5 47.5 31.5 48.5 22.5 42.5 20.5 36.5 19 32 25z" fill="@b"/>${ln('M18.6 22.6Q22.5 19.3 27.5 21M45.4 22.6Q41.5 19.3 36.5 21', '#F8C93D', 1.5)}
${eye(24.6, 31.6)}${eye(39.4, 31.6)}${blush('#FF8A6B', 38.2, 21, .42)}
<path d="M27.4 36.8Q32 34.4 36.6 36.8 35 41.4 32 42.2 29 41.4 27.4 36.8z" fill="#F59A2A"/><path d="M27.4 36.8Q32 34.4 36.6 36.8 32 37.8 27.4 36.8z" fill="#FFC65C"/>${ln('M28.6 38.2q3.4 1.3 6.8 0', '#B8641A', .8)}`,
  },
  tiger: {
    a: ['#FFD27A', '#F4AA36', '#D5831A'], b: ['#fff', '#FFF5E2', '#ECD4AE'],
    bust: `<path d="M7 68Q9 49.5 32 47.5 55 49.5 57 68z" fill="@a"/><ellipse cx="30" cy="64" rx="9.5" ry="10" fill="@b"/><g class="av-swish">${ln('M61 62Q53 51.5 40 57', '#F7B648', 6.4)}${ln('M61 62Q53 51.5 40 57', '#3A2416', 6.4, ' stroke-dasharray="2 4" stroke-dashoffset="-3" stroke-linecap="butt"')}</g>${under(51)}`,
    head: `<g class="ear-l"><circle cx="15.4" cy="17.6" r="6.6" fill="@a"/><circle cx="16" cy="18.4" r="3.4" fill="#FFF1DA"/></g><g class="ear-r"><circle cx="49" cy="17" r="6.6" fill="@a"/><circle cx="48.4" cy="17.8" r="3.4" fill="#FFF1DA"/></g>
<path d="M32 13Q47 13 51.5 25 57 31 56 36.5L52.8 37.4 54.8 42Q46 51 32 51 18 51 9.2 42L11.2 37.4 8 36.5Q7 31 12.5 25 17 13 32 13z" fill="@a"/>${rim('M12.6 27Q16.5 15.8 28 14')}
${ln('M32 14v6.5M26.5 15l1.3 4.8M37.5 15l-1.3 4.8M9 32.3l6.2 1.5M10 40.8l5.8-1.2M55 32.3l-6.2 1.5M54 40.8l-5.8-1.2', '#3A2416', 2)}
<ellipse cx="23.6" cy="25.6" rx="3.2" ry="1.7" fill="#FFF1DA" transform="rotate(-14 23.6 25.6)"/><ellipse cx="40.4" cy="25.2" rx="3.2" ry="1.7" fill="#FFF1DA" transform="rotate(14 40.4 25.2)"/>
<ellipse cx="32" cy="42.2" rx="10.5" ry="7" fill="@b"/>${iris(23.4, 32, 4.2, '#F7C63B', '#B4741A', .68)}${iris(40.6, 32, 4.2, '#F7C63B', '#B4741A', .68)}
<path d="M28.8 37.8Q32 36.4 35.2 37.8 34.4 40.8 32 41.2 29.6 40.8 28.8 37.8z" fill="#E96A7C"/><ellipse cx="31.1" cy="38.3" rx="1.2" ry=".5" fill="#fff" opacity=".5"/>${ln('M32 41.2v1.4M32 42.6q-2.2 2.2-4.4.5M32 42.6q2.2 2.2 4.4.5', '#3A2416', 1.1)}
`,
  },
  bunny: {
    a: ['#fff', '#FBF3EE', '#D8BDBE'], b: ['#FFD3DB', '#F7AEBD', '#E58CA0'],
    bust: `<path d="M9 68Q11 51 32 49.5 53 51 55 68z" fill="@a"/>${under(52)}`,
    head: `<g class="ear-l"><path d="M20 26Q13.5 9 20 1.5 27.5 6 27.5 24z" fill="@a"/><path d="M21.4 22Q17.6 10.5 20.6 6 24.6 9.5 24.8 21z" fill="@b"/></g><g class="ear-r"><path d="M36.5 24Q39 9 47.5 5 52 13 44.5 26.5z" fill="@a"/><path d="M39.8 21.5Q41.6 12 46.4 9.4 48 14.5 43.2 23z" fill="@b"/></g>
<path d="M32 20.5Q45 20.5 48.5 31 53.5 37 50.5 43.5 44.5 52 32 52 19.5 52 13.5 43.5 10.5 37 15.5 31 19 20.5 32 20.5z" fill="@a"/>${rim('M15.6 31.5Q19.5 22.8 29 21.4')}
<path d="M29.5 21q1.2-2.8 3.8-2.2-1 .8-.6 2 1.3-1.4 3-.6-1.2.6-1.3 1.7z" fill="#FBF3EE"/>
${eye(24.6, 35.4, 3.2, 3.8)}${eye(39.4, 35.4, 3.2, 3.8)}${ln('M21 32.2q3-2.4 6.2-.9M36.8 31.3q3.2-1.5 6.2.9', '#B89290', 1.1)}${blush('#FF8FA3', 42, 18.5, .5)}
<ellipse cx="28.6" cy="43.2" rx="4.2" ry="3.2" fill="#fff"/><ellipse cx="35.4" cy="43.2" rx="4.2" ry="3.2" fill="#fff"/>
<g class="av-twitch"><path d="M29.8 39.8Q32 38.8 34.2 39.8 33.6 42 32 42.3 30.4 42 29.8 39.8z" fill="#EE6F86"/></g>${ln('M32 42.3v1.2M32 43.5q-1.8 1.8-3.6.4M32 43.5q1.8 1.8 3.6.4', '#6B4A44', 1)}
${ln('M23.5 42.6l-6.5-1M23.6 44.6l-6 1.4M40.5 42.6l6.5-1M40.4 44.6l6 1.4', '#C9A9A6', .7)}`,
  },
  frog: {
    a: ['#B4E88A', '#6CC157', '#3C8F3E'], b: ['#FDFFE6', '#EAF5BD', '#C2D986'],
    bust: `<path d="M5 68Q8 50 32 48.5 56 50 59 68z" fill="@a"/><g class="av-puff"><ellipse cx="32" cy="57" rx="13" ry="8" fill="@b"/></g>`,
    head: `<path d="M32 19Q52 19 56.5 33 58.5 44.5 47 50 32 54 17 50 5.5 44.5 7.5 33 12 19 32 19z" fill="@a"/>
<g class="ear-l"><circle cx="19.5" cy="19.5" r="9.2" fill="@a"/>${iris(20, 19.8, 6, '#F9DC6B', '#B98F1E', .6)}</g><g class="ear-r"><circle cx="44.5" cy="18.7" r="9.2" fill="@a"/>${iris(44, 19, 6, '#F9DC6B', '#B98F1E', .6)}</g>${rim('M11 17.5Q14 11.5 20 10.6M8.8 32Q9.6 28.5 11.5 26.5')}
<path d="M9 38.5Q32 50.5 55 38.5 57 45 47 50 32 54 17 50 7 45 9 38.5z" fill="@b"/>${ln('M9.6 37.2Q32 50.8 54.4 37.2', '#2D6B2B', 1.5)}${ln('M8.6 35.8q.6 1.4 2 1.8M55.4 35.8q-.6 1.4-2 1.8', '#2D6B2B', 1.2)}
${ln('M29.4 32.6h.1M34.6 32.6h.1', '#2D6B2B', 1.6)}${blush('#FF8A6B', 37.2, 15.5, .42)}
<circle cx="31" cy="24.5" r="1.3" fill="#4FA548"/><circle cx="35.6" cy="27.2" r=".9" fill="#4FA548"/><circle cx="27.4" cy="27.6" r=".7" fill="#4FA548"/>`,
  },
  koala: {
    a: ['#CFD4DC', '#9AA2AE', '#6A7280'], b: ['#fff', '#F4F5F8', '#D3D8E0'],
    bust: `<path d="M7 68Q9 50 32 48 55 50 57 68z" fill="@a"/><ellipse cx="32" cy="64" rx="9" ry="10" fill="@b"/>${under(50.5)}`,
    head: `<g class="ear-l"><circle cx="11.5" cy="22" r="10.5" fill="@a"/><circle cx="12" cy="22.5" r="5.6" fill="#fff"/><circle cx="12" cy="22.5" r="6" stroke="#fff" stroke-width="2.8" stroke-dasharray="0 3.14"/></g>
<g class="ear-r"><circle cx="52.5" cy="21.2" r="10.5" fill="@a"/><circle cx="52" cy="21.7" r="5.6" fill="#fff"/><circle cx="52" cy="21.7" r="6" stroke="#fff" stroke-width="2.8" stroke-dasharray="0 3.14"/></g>
<path d="M32 15Q46 15 50 27.5 53 36 49.5 42.5 44 50.5 32 50.5 20 50.5 14.5 42.5 11 36 14 27.5 18 15 32 15z" fill="@a"/>${rim('M14.8 29Q18.5 17.8 28.5 16.2')}
<path d="M28.5 15.6q1.4-3.2 4.4-2.6-1.1 1-.7 2.3 1.5-1.6 3.5-.7-1.4.6-1.5 1.9z" fill="#9AA2AE"/><ellipse cx="32" cy="47" rx="7" ry="3.2" fill="#fff" opacity=".7"/>
${eye(22.4, 33.2, 2.8, 3.3, INK, 'av-doze')}${eye(41.6, 33.2, 2.8, 3.3, INK, 'av-doze')}${ln('M19 30.2q3-2 6.2-.5M38.8 29.7q3.2-1.5 6.2.5', '#5A6270', 1.1)}${blush('#FF8FA3', 39.8, 18.5, .45)}
<path d="M32 30Q36.8 30 36.8 36.5 36.8 43 32 43 27.2 43 27.2 36.5 27.2 30 32 30z" fill="#2E2930"/><ellipse cx="30.2" cy="33.6" rx="1.2" ry="2" fill="#fff" opacity=".35" transform="rotate(14 30.2 33.6)"/>${ln('M29.4 45.6q2.6 1.7 5.2 0', '#2E2930', 1.1)}`,
  },
  redpanda: {
    a: ['#EC8048', '#B9482A', '#84301D'], b: ['#fff', '#FFF4E6', '#EBD2B4'],
    bust: `<path d="M7 68Q9 50 32 48 55 50 57 68z" fill="#3B1F1A"/><g class="av-curl">${ln('M3 62Q11 51.5 24.5 57', '#D0582F', 6.8)}${ln('M3 62Q11 51.5 24.5 57', '#F3A46E', 6.8, ' stroke-dasharray="2.6 4" stroke-dashoffset="-1" stroke-linecap="butt"')}</g>${under(50.5)}`,
    head: `<g class="ear-l"><path d="M9.5 28Q6 12.5 15 8.5 24 11 27.5 19.5z" fill="@b"/><path d="M13 23.5Q11.5 15.5 16 13 21 14.5 23 19.5z" fill="#84301D"/></g><g class="ear-r"><path d="M54.5 27.5Q58.5 12 49.5 7.8 40.5 10.5 36.5 19.5z" fill="@b"/><path d="M51 23Q52.8 15 48.4 12.4 43.2 14 41 19.5z" fill="#84301D"/></g>
<path d="M32 14Q48 14 53 28 57 36 53.5 41.5 46 50.5 32 50.5 18 50.5 10.5 41.5 7 36 11 28 16 14 32 14z" fill="@a"/>${rim('M12 28.5Q16 16.8 28 15')}
<path d="M9.2 35Q14 31 19.5 35.5 18.5 42.5 13 44 8.5 40 9.2 35zM54.8 35Q50 31 44.5 35.5 45.5 42.5 51 44 55.5 40 54.8 35z" fill="@b"/><ellipse cx="23.2" cy="25.4" rx="3.3" ry="2" fill="#FFF4E6" transform="rotate(-18 23.2 25.4)"/><ellipse cx="40.8" cy="25" rx="3.3" ry="2" fill="#FFF4E6" transform="rotate(18 40.8 25)"/>
${ln('M26.4 36.5Q25.5 41.5 22 45.5M37.6 36.5Q38.5 41.5 42 45.5', '#84301D', 2.4, ' opacity=".85"')}<ellipse cx="32" cy="42" rx="8" ry="6.2" fill="@b"/>
${eye(24, 32.2)}${eye(40, 32.2)}${ln('M20.2 29.2q3.4-2.6 7.2-.5M36.6 28.7q3.8-2.1 7.2.5', '#6B2416', 1.2)}
<path d="M29.2 38.6Q32 37.3 34.8 38.6 34.2 41.4 32 41.8 29.8 41.4 29.2 38.6z" fill="${INK}"/><ellipse cx="31.2" cy="39.1" rx="1" ry=".5" fill="#fff" opacity=".5"/>${ln('M32 41.8v1.3M32 43.1q-2 2-4 .5M32 43.1q2 2 4 .5', INK, 1.1)}`,
  },
  shiba: {
    a: ['#676270', '#35323B', '#1B1920'], b: ['#fff', '#FFF3E0', '#ECD2AC'],
    bust: `<path d="M7 68Q9 50 32 48 55 50 57 68z" fill="@a"/><path d="M22 51Q32 58 42 51L40.5 68H23.5z" fill="@b"/>${ln('M18.5 51.5Q32 60 45.5 51.5', '#F0705A', 3)}<circle cx="32" cy="57.6" r="2" fill="#F8C93D"/>`,
    head: `<g class="ear-l"><path d="M13 24.5Q12 12.5 18 7.5 24.5 11.5 27.5 18.5z" fill="@a"/><path d="M16.2 21Q15.8 14.5 18.4 11.8 21.8 14.4 23.6 18.2z" fill="#E9B88A"/></g><g class="ear-r"><path d="M51.5 24Q53 12 47 6.8 40.5 11 36.5 18.5z" fill="@a"/><path d="M48.3 20.5Q49 14 46.5 11.2 42.8 13.9 40.6 18z" fill="#E9B88A"/></g>
<path d="M32 13.5Q46 13.5 51 25 57 33 54 41 47 50.5 32 50.5 17 50.5 10 41 7 33 13 25 18 13.5 32 13.5z" fill="@a"/>${rim('M13 27Q17.5 16.2 28.5 14.6')}
<path d="M11.8 40.5Q17 34 23.5 37.5 28 32.5 32 32.5 36 32.5 40.5 37.5 47 34 52.2 40.5 46.5 49.2 32 49.2 17.5 49.2 11.8 40.5z" fill="@b" stroke="#DE9550" stroke-width="2.4"/>
<g class="av-brow"><ellipse cx="24" cy="24.2" rx="2.8" ry="1.8" fill="#E9A55E" transform="rotate(-16 24 24.2)"/></g><g class="av-brow av-r"><ellipse cx="40" cy="23.8" rx="2.8" ry="1.8" fill="#E9A55E" transform="rotate(16 40 23.8)"/></g>
${iris(23.8, 30.6, 3.5, '#A8672C', '#6E3F17', .7)}${iris(40.2, 30.6, 3.5, '#A8672C', '#6E3F17', .7)}${blush('#FF8A6B', 42, 17.5, .4)}
<path d="M29 39.2Q32 37.8 35 39.2 34.4 42.3 32 42.7 29.6 42.3 29 39.2z" fill="#1B1920"/><ellipse cx="31.2" cy="39.7" rx="1.1" ry=".5" fill="#fff" opacity=".5"/>${ln('M32 42.7v1.2M32 43.9q-2.2 2.2-4.4.5M32 43.9q2.2 2.2 4.4.5', '#1B1920', 1.1)}`,
  },
  axolotl: {
    a: ['#FFDDE3', '#F9AFBE', '#DE8298'], b: ['#fff', '#FFECEF', '#F6C6D0'],
    bust: `<path d="M12 68Q13 51 32 49.5 51 51 52 68z" fill="@a"/><ellipse cx="32" cy="64" rx="10" ry="10" fill="@b"/>${under(51)}`,
    head: `<g class="ear-l"><g class="av-gill">${ln('M14 25Q8.5 20.5 6.5 13.5M12 32.5Q6 31.5 2.8 27M13 39Q7.5 41 4.5 46', '#FF9DB5', 5.2, ' stroke-dasharray="0 2.5"')}${ln('M14 25Q8.5 20.5 6.5 13.5M12 32.5Q6 31.5 2.8 27M13 39Q7.5 41 4.5 46', '#EC5F86', 2.8)}</g></g>
<g class="ear-r"><g class="av-gill av-r">${ln('M50 25Q55.5 20 57.8 13M52 32.5Q58 31.5 61.2 27M51 39Q56.5 41 59.5 46', '#FF9DB5', 5.2, ' stroke-dasharray="0 2.5"')}${ln('M50 25Q55.5 20 57.8 13M52 32.5Q58 31.5 61.2 27M51 39Q56.5 41 59.5 46', '#EC5F86', 2.8)}</g></g>
<path d="M32 16.5Q50 16.5 54 31 55.5 44 44 49 32 52 20 49 8.5 44 10 31 14 16.5 32 16.5z" fill="@a"/>${rim('M11.8 29Q15.5 19 28 17.6')}
${eye(20.6, 32.4, 2.7, 3.1, '#3A1F2B')}${eye(43.4, 32.4, 2.7, 3.1, '#3A1F2B')}${ln('M17.6 29q2.8-2 5.8-.5M40.6 28.5q3-1.5 5.8.5', '#D4718C', 1)}${blush('#FF6F91', 38.4, 16.5, .42)}
${ln('M25 39.5Q32 44.5 39 39.5', '#B24A6A', 1.3)}
${ln('M30.4 35h.1M33.6 35h.1', '#C7607E', 1.2)}<circle cx="28" cy="22.5" r="1" fill="#fff" opacity=".7"/><circle cx="33.5" cy="21" r=".7" fill="#fff" opacity=".7"/><circle cx="37.5" cy="24" r=".8" fill="#fff" opacity=".7"/>`,
  },
};

// Tile background: lighter toward the light, a touch deeper at the far rim.
const mix = (hex, to, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join('');
const grad = (id, [c0, c1, c2]) => `<radialGradient id="${id}" cx=".32" cy=".24" r=".85"><stop stop-color="${c0}"/>${c2 ? `<stop offset=".55" stop-color="${c1}"/>` : ''}<stop offset="1" stop-color="${c2 || c1}"/></radialGradient>`;
const tidy = s => s.replace(/\n\s*/g, '');
let seq = 0;

export function avatar(id, cls = '') {
  const key = ART[id] ? id : 'otter';
  const a = ANIMALS[key], art = ART[key], u = 'av' + (seq++).toString(36);
  const use = s => tidy(s).replace(/@([ab])/g, `url(#${u}$1)`);
  return `<svg class="av ${cls}" viewBox="0 0 64 64" role="img" aria-label="${a.name}" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs>` +
    grad(u + 'k', [mix(a.bg, 255, .5), mix(a.bg, 80, .07)]) + grad(u + 'a', art.a) + grad(u + 'b', art.b) +
    `<clipPath id="${u}c"><circle cx="32" cy="32" r="32"/></clipPath></defs>` +
    `<circle cx="32" cy="32" r="32" fill="url(#${u}k)"/><g clip-path="url(#${u}c)"><g class="bob">${use(art.bust)}</g></g>` +
    `<g class="bob">${use(art.head)}</g></svg>`;
}
