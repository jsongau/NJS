// The nine goal drawings, third set (2026-12-27; Jay's brief: an elite private coach, not animated clipart). One drawing per goal on a
// 64 grid: graphite, brushed steel, warm ivory and champagne, with the NJS coral as the one accent. Fine 1.2 to 1.6 contours, controlled
// gradients, no thick outlines, no sparkles. Pure data, so the page builder imports it too.
// Every drawing is built from named groups the stylesheet moves (fitness.css, "The goal drawings, third set"):
//   .fq  the pose wrapper (holds the resting or the selected pose)      .fm / .fm2  the moving parts (idle, hover, confirm)
//   .fp  the one coral pulse played on selection                          .ft  motion trails shown only during a strike
// Gradient ids carry an "@", which focusArt() swaps for a counter, so the same drawing can sit on a page many times.
// Generic gear only: no brand marks, no real person.
const G = '#1B1D21', IV = '#FAF6EE', CH = '#E3D2AE', BR = '#9A7A4A', CO = '#FF8A6B', CD = '#C9532F';
const defs = (x) => '<defs>' +
  '<linearGradient id="s@" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBFBFC"/><stop offset=".45" stop-color="#B7BEC8"/><stop offset=".62" stop-color="#E9ECF0"/><stop offset="1" stop-color="#6B7480"/></linearGradient>' +
  '<linearGradient id="g@" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A4F58"/><stop offset=".5" stop-color="#24272C"/><stop offset="1" stop-color="#101113"/></linearGradient>' +
  '<linearGradient id="c@" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB49C"/><stop offset=".5" stop-color="' + CO + '"/><stop offset="1" stop-color="' + CD + '"/></linearGradient>' +
  '<linearGradient id="b@" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4E7C8"/><stop offset=".55" stop-color="#C9A967"/><stop offset="1" stop-color="' + BR + '"/></linearGradient>' + (x || '') + '</defs>';
const floor = (cx, rx) => '<ellipse cx="' + cx + '" cy="57.800" rx="' + rx + '" ry="1.900" fill="' + G + '" opacity=".09"/>';
const pulse = (cx, cy, r) => '<circle class="fp" cx="' + cx + '" cy="' + cy + '" r="' + r + '" stroke="' + CO + '" stroke-width="1.200" opacity="0"/>';
// A limb: a graphite stroke with a fine ivory edge light, so a silhouette keeps its form at any angle.
const limb = (d, w) => '<path d="' + d + '" stroke="url(#g@)" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" stroke="' + IV + '" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round" opacity=".28" transform="translate(-.8 -.8)"/>';
const head = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#g@)"/><path d="M' + (cx - r * .55) + ' ' + (cy - r * .5) + 'a' + r * .75 + ' ' + r * .75 + ' 0 0 1 ' + r * .9 + ' -' + r * .35 + '" stroke="' + IV + '" stroke-width=".7" stroke-linecap="round" opacity=".4"/>';

const plates = (x, dir) => { // one end of the dumbbell: collar, two plates, end cap; dir is 1 (right) or -1 (left)
  const at = (o, w) => (dir > 0 ? x + o : x - o - w);
  return '<rect x="' + at(0, 2.600) + '" y="27" width="2.600" height="10" rx=".8" fill="url(#s@)"/>' +
    '<g class="fm2"><rect x="' + at(3, 4.600) + '" y="18.500" width="4.600" height="27" rx="1.700" fill="url(#g@)"/><rect x="' + at(3.700, 1) + '" y="21" width="1" height="22" rx=".5" fill="' + IV + '" opacity=".22"/><rect x="' + at(3, 4.600) + '" y="30.800" width="4.600" height="2.400" fill="' + CO + '"/>' +
    '<rect x="' + at(8.200, 4) + '" y="21.500" width="4" height="21" rx="1.500" fill="url(#g@)"/><rect x="' + at(8.900, .9) + '" y="24" width=".9" height="16" rx=".45" fill="' + IV + '" opacity=".2"/></g>' +
    '<rect x="' + at(12.800, 2.400) + '" y="26.500" width="2.400" height="11" rx="1" fill="url(#s@)"/>';
};

export const FOCUS_ART = {
  muscle: ['#F4EFE6', defs() + floor(32, 21) + pulse(32, 32, 9) +
    '<g class="fq"><g transform="rotate(-12 32 32)"><rect x="20" y="30" width="24" height="4" rx="2" fill="url(#s@)"/><path d="M25 30.600v2.800M27.500 30.600v2.800M30 30.600v2.800M32.500 30.600v2.800M35 30.600v2.800M37.500 30.600v2.800" stroke="' + G + '" stroke-width=".55" opacity=".4"/>' +
    plates(44, 1) + plates(20, -1) + '<path class="fsh" d="M21 30.700h22" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".75"/></g></g>'],
  'fat-loss': ['#F6EFE2', defs('<linearGradient id="f@" x1=".5" y1="1" x2=".5" y2="0"><stop offset="0" stop-color="' + CD + '"/><stop offset=".55" stop-color="' + CO + '"/><stop offset="1" stop-color="#F2B872"/></linearGradient><linearGradient id="h@" x1=".5" y1="1" x2=".5" y2="0"><stop offset="0" stop-color="#F6C67A"/><stop offset="1" stop-color="#FFF3DC"/></linearGradient>') + floor(32, 13) + pulse(32, 38, 12) +
    '<g class="fq"><path class="fm" d="M33 7c1.200 9.500 13.500 13.800 13.500 28.300a14.500 14.500 0 0 1-29 0c0-6.300 3-10.200 5.800-13.700.6 4.200 2.400 6.600 4.700 7.200C26.800 20.600 29 13 33 7z" fill="url(#f@)"/>' +
    '<path class="fm2" d="M32.600 22c.9 6 8.400 8.600 8.400 16.700a9 9 0 0 1-18 0c0-3.700 1.800-6 3.500-8.200.5 2.600 1.600 4 3 4.400-.7-5 .6-9.300 3.100-12.900z" fill="url(#h@)" opacity=".92"/>' +
    '<path class="fm3" d="M32.300 36.500c.5 3 3.900 4.300 3.900 8a4.200 4.200 0 0 1-8.400 0c0-1.900 1-3 1.900-4.200.3 1.300.9 2 1.500 2.200-.3-2.400.2-4.400 1.100-6z" fill="' + IV + '"/>' +
    '<path class="fl" d="M23.500 30.500c-2.300 2.800-3.500 5.200-3.500 8.300M41.500 26c2 2.700 3 5.400 3 8.800" stroke="' + IV + '" stroke-width=".8" stroke-linecap="round" opacity=".45"/></g>'],
  shoulders: ['#EEF0EE', defs() + floor(30, 17) + pulse(42, 27, 7) +
    '<g class="fq"><g class="fb">' + head(29, 14.500, 5) +
    '<path d="M13 31.500c1.200-4.600 6.400-7.300 16-7.300s14.800 2.700 16 7.300l-3.600 24.300H16.600z" fill="url(#g@)"/><path d="M26.600 20.500h4.800v5h-4.800z" fill="url(#g@)"/>' +
    '<path d="M29 26v26M20.500 30c2.400 3.200 3.300 7.200 2.700 11.600M37.500 30c-2.400 3.200-3.300 7.200-2.700 11.600" stroke="' + IV + '" stroke-width=".7" stroke-linecap="round" opacity=".32"/>' +
    '<path d="M36.500 31.500c2.700-.9 5.200-.2 6.600 1.900" stroke="' + CH + '" stroke-width=".9" stroke-linecap="round" opacity=".8"/>' + limb('M15.500 30.500l-2.800 12.500 2.200 9', 4.200) + '</g>' +
    '<path class="fa" d="M55 27a13 13 0 0 0-13-13" stroke="' + CH + '" stroke-width=".9" stroke-linecap="round" stroke-dasharray="1.200 2.400"/>' +
    '<g class="fm">' + limb('M42.500 29.500l7-4.800-2-8.200', 4.200) + '<path d="M47.500 16.500l-.5-4" stroke="url(#g@)" stroke-width="2" stroke-linecap="round"/><path d="M45.400 12.800c-1.700-4-2-7.600-.9-10.300a3.300 3.300 0 0 1 6.100-.2c1.500 2.500 1.600 6.100.4 10.300z" fill="url(#s@)" stroke="' + G + '" stroke-width=".5" stroke-opacity=".45"/><path d="M46.600 3.500c-.3 2.400 0 4.900.7 7.300" stroke="#fff" stroke-width=".8" stroke-linecap="round" opacity=".85"/><path d="M45.300 12.900h5.600" stroke="url(#b@)" stroke-width="1.300" stroke-linecap="round"/></g></g>'],
  boxing: ['#F6EDE6', defs() + floor(34, 15) + pulse(56, 26, 6) +
    '<g class="ft" stroke="' + G + '" stroke-width="1" stroke-linecap="round" opacity="0"><path d="M6 20h9M3 27h10M7 34h8"/></g>' +
    '<g class="fq"><g class="fm"><rect x="22" y="43.500" width="22" height="11.500" rx="3" fill="url(#g@)"/><path d="M22 47h22" stroke="' + IV + '" stroke-width=".9" opacity=".55"/><path d="M27 50.200h12" stroke="' + CH + '" stroke-width="1.100" stroke-linecap="round"/><path d="M30 44.500v9M36 44.500v9" stroke="' + IV + '" stroke-width=".5" opacity=".28"/>' +
    '<path d="M20 25.500c0-9.300 7.200-15.500 16.500-15.500h3.800c8.700 0 15.700 6.800 15.700 15.500v6.300c0 7.400-5.800 12.700-13.500 12.700H30c-5.800 0-10-4.300-10-10z" fill="url(#c@)"/>' +
    '<path d="M21.500 27c-5.600 0-9 3-9 7.300s3.400 7.200 8.400 7.200h7.600V27z" fill="url(#c@)"/><path d="M21.500 27c-5.600 0-9 3-9 7.300s3.400 7.200 8.400 7.200" stroke="' + CD + '" stroke-width=".8" opacity=".6"/>' +
    '<path d="M28.500 27v9.500c0 3 2.200 5 5.200 5" stroke="' + CD + '" stroke-width=".9" stroke-linecap="round" opacity=".7"/><path d="M47.500 12.500c4 2.500 6.300 6.800 6.300 12v6.500c0 5.200-3.300 9.200-8.300 10.700" stroke="' + IV + '" stroke-width=".8" stroke-linecap="round" stroke-dasharray="1.300 2" opacity=".75"/>' +
    '<path d="M27 16.500c2.800-2.700 6-3.900 10-3.900" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".55"/></g></g>'],
  kickboxing: ['#EDF0EE', defs() + floor(28, 17) +
    '<g class="fpad"><rect x="51" y="16" width="8" height="23" rx="3.200" fill="url(#b@)"/><path d="M51 22.500h8M51 32.500h8" stroke="' + G + '" stroke-width="1" opacity=".6"/><path d="M53 18.500v18" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".5"/></g>' +
    '<path class="fp" d="M48.500 19c-2.300 2.700-2.300 12 0 15" stroke="' + CO + '" stroke-width="1.200" stroke-linecap="round" opacity="0"/>' +
    '<g class="ft" stroke="' + G + '" stroke-width="1" stroke-linecap="round" opacity="0"><path d="M33 44c5-2 9-5 12-9M30 49c6-1 12-5 16-10"/></g>' +
    '<g class="fq"><g class="fb">' + limb('M27 34.500l-3.200 10.500 1.200 11.500', 5) + '<path d="M22 57.500h7.500" stroke="url(#g@)" stroke-width="2.600" stroke-linecap="round"/>' +
    limb('M27.500 35L22.800 21.500', 7) + head(21.500, 13.500, 4.500) + limb('M23 22.500l6.500 3.300-2.200-7', 3.600) + limb('M22.500 22l-5 4.500 3-6.800', 3.400) + '</g>' +
    '<g class="fm">' + limb('M27.500 34.500l10.500-4.300 10.800-3.400', 5) + '<path d="M48.300 26.900l2.400-2.900" stroke="url(#g@)" stroke-width="2.800" stroke-linecap="round"/><path d="M39 30l9-2.900" stroke="' + CO + '" stroke-width="1.100" stroke-linecap="round" opacity=".9"/></g></g>'],
  conditioning: ['#F4EEEA', defs() + floor(32, 15) + pulse(32, 31, 19) +
    '<g class="fq"><circle cx="32" cy="31" r="22" fill="url(#g@)"/><circle cx="32" cy="31" r="22" stroke="url(#s@)" stroke-width="1.600"/>' +
    '<circle cx="32" cy="31" r="18.500" stroke="' + IV + '" stroke-width="1.400" stroke-dasharray=".5 3.374" opacity=".5"/>' +
    '<circle class="fg" cx="32" cy="31" r="18.500" stroke="' + CO + '" stroke-width="1.900" stroke-linecap="round" pathLength="100" stroke-dasharray="34 100" transform="rotate(-210 32 31)"/>' +
    '<g class="fm"><path d="M15.500 32h7.500l2.200-5 3 12.500 3.800-20 3.500 15.500 2-3h9" stroke="' + IV + '" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M28.200 39.500l3.800-20 3.500 15.500" stroke="' + CO + '" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></g>' +
    '<circle class="fd" cx="46.500" cy="32" r="1.700" fill="' + CO + '"/><path d="M18 20a18 18 0 0 1 10-6.500" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".35"/></g>'],
  mobility: ['#EFEDF1', defs() + floor(31, 23) +
    '<path class="fa" d="M22 31a17 17 0 0 1 17-17" stroke="' + CH + '" stroke-width=".9" stroke-linecap="round" stroke-dasharray="1.200 2.400"/>' + pulse(39, 12.500, 4) +
    '<g class="fq"><g class="fb">' + limb('M30 43.500L13 54.500l-5 1', 5) + limb('M30 43.500l13-1.500 1.500 13.500', 5) + '<path d="M41.500 56.500h7.500" stroke="url(#g@)" stroke-width="2.600" stroke-linecap="round"/>' +
    limb('M30.500 43l8.500-10.500', 7) + limb('M38.500 33.500l3 11.500-.5 10.500', 3.600) + head(43.800, 28.500, 4.400) + '</g>' +
    '<g class="fm">' + limb('M38.500 32.500l1-11 .5-8', 3.600) + '<circle cx="40" cy="12" r="1.900" fill="url(#g@)"/></g>' +
    '<path d="M32 41l6-7.300" stroke="' + CO + '" stroke-width="1.100" stroke-linecap="round" opacity=".9"/></g>'],
  clubs: ['#F3EFE6', defs('<radialGradient id="r@" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="#C3C9D2"/><stop offset="1" stop-color="#565E69"/></radialGradient>') + floor(32, 17) + pulse(32, 34, 10) +
    '<g class="fq"><g transform="rotate(-30 32 36)"><g class="fm"><rect x="31" y="17" width="2" height="38" rx="1" fill="url(#s@)"/><path d="M31.500 21v32" stroke="#fff" stroke-width=".45" opacity=".7"/><path d="M31 40h2M31 43h2M31 46h2M31 49h2" stroke="' + G + '" stroke-width=".5" opacity=".4"/><circle cx="32" cy="56" r="1.900" fill="url(#s@)"/><rect x="29.900" y="17.200" width="4.200" height="2.400" rx=".8" fill="url(#b@)"/><circle cx="32" cy="10.500" r="7.300" fill="url(#r@)"/><path d="M27.400 8a5.300 5.300 0 0 1 4-3" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".8"/></g></g>' +
    '<g transform="rotate(30 32 36)"><g class="fm2"><circle cx="32" cy="56.300" r="2.300" fill="url(#s@)"/><rect x="30.700" y="39" width="2.600" height="16" rx="1.200" fill="url(#g@)"/><path d="M30.700 42h2.600M30.700 45h2.600M30.700 48h2.600M30.700 51h2.600" stroke="' + IV + '" stroke-width=".5" opacity=".35"/><rect x="29.800" y="37.200" width="4.400" height="2.200" rx=".8" fill="url(#b@)"/>' +
    '<path d="M30.300 37.500C28 30 26.300 22 26.700 14.500a5.300 5.300 0 0 1 10.600 0c.4 7.500-1.300 15.500-3.600 23z" fill="url(#s@)"/><path d="M29.600 15.500c-.2 6 .8 12.500 2.200 18.500" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".75"/><path d="M27.400 20.500h9.200" stroke="' + G + '" stroke-width=".5" opacity=".3"/></g></g></g>'],
  core: ['#ECEFF2', defs() + '<path d="M5 47.800h54" stroke="' + G + '" stroke-width=".9" stroke-linecap="round" opacity=".28"/>' + pulse(31, 36, 8) +
    '<g class="fq"><g class="fm">' + limb('M39 36.500l17 5 1 5.500', 4.600) + limb('M19 33l20 3.500', 7.400) + limb('M18.500 33.500l-.5 11.500h10', 3.800) + head(12.500, 28.500, 4.600) +
    '<path d="M22 31.500l15 2.700M22.500 36.800l14 2.400" stroke="' + IV + '" stroke-width=".7" stroke-linecap="round" opacity=".32"/>' +
    '<path class="fc" d="M22 34.200l17 3" stroke="' + CO + '" stroke-width="1.600" stroke-linecap="round" pathLength="100" stroke-dasharray="100" opacity=".95"/></g></g>'],
};

let uid = 0;
export const focusArt = (id) => { const a = FOCUS_ART[id]; if (!a) return ''; const n = (uid++).toString(36); return '<svg class="nf-fa nf-fa3" data-fa="' + id + '" viewBox="0 0 64 64" fill="none" aria-hidden="true">' + a[1].replace(/@/g, n) + '</svg>'; };
export const focusTint = (id) => (FOCUS_ART[id] ? FOCUS_ART[id][0] : '');
