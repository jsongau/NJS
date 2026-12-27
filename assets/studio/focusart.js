// The nine goal drawings (2026-12-26; Jay: "make the svgs way better"). One full-colour drawing per goal on a 64 grid: filled shapes,
// a 2.4 ink outline, a highlight and a ground shadow, each on its own tinted chip. Pure data, so the page builder imports it too.
// Generic gear only: no brand marks, no real person. `go` classes animate on hover and when the goal is picked (styles: .fa-* in fitness.css).
const K = '#121416', S = 'stroke="' + K + '" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"';
const shadow = (cx, rx) => '<ellipse cx="' + cx + '" cy="57.500" rx="' + rx + '" ry="2.600" fill="' + K + '" opacity=".1"/>';
const spark = (x, y, r, c) => '<path class="fa-spark" d="M' + x + ' ' + (y - r) + 'q.6 ' + (r - .6) + ' ' + r + ' ' + r + 'q-' + (r - .6) + ' .6-' + r + ' ' + r + 'q-.6-' + (r - .6) + '-' + r + '-' + r + 'q' + (r - .6) + '-.6 ' + r + '-' + r + 'z" fill="' + c + '"/>';
// A limb drawn as an ink line with a coloured line inside it, so it reads as a filled, outlined shape at any angle.
const limb = (d, w, c) => '<path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="' + (w + 4.800) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';

export const FOCUS_ART = {
  muscle: ['#FFE9E1', shadow(32, 22) +
    '<g class="fa-lift" transform="rotate(-16 32 33)"><rect x="19" y="29.500" width="26" height="7" rx="3.500" fill="#C9CDD3" ' + S + '/><path d="M26 31v4M30 31v4M34 31v4M38 31v4" stroke="' + K + '" stroke-width="1.300" stroke-linecap="round" opacity=".45"/>' +
    '<rect x="4.500" y="25" width="7.500" height="16" rx="3.200" fill="#E5683F" ' + S + '/><rect x="11" y="19" width="10" height="28" rx="4" fill="#FF8A6B" ' + S + '/><rect x="43" y="19" width="10" height="28" rx="4" fill="#FF8A6B" ' + S + '/><rect x="52" y="25" width="7.500" height="16" rx="3.200" fill="#E5683F" ' + S + '/>' +
    '<path d="M14.500 23.500v9M46.500 23.500v9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/><path d="M11 40h10M43 40h10" stroke="' + K + '" stroke-width="1.300" opacity=".25"/></g>' + spark(51, 12, 4.500, '#F2B544') + spark(12, 14, 3, '#2FB3A3')],
  'fat-loss': ['#FFF0D6', shadow(32, 15) +
    '<path class="fa-flame" d="M33 5c1.500 10 14 14 14 28.500a15 15 0 0 1-30 0c0-6.500 3-10 5.500-14 .8 4.500 2.700 7 5 7.500-1.500-8.500 1-16 5.500-22z" fill="#FF8A6B" ' + S + '/>' +
    '<path class="fa-flame2" d="M32.500 30c1 4.500 7 7 7 13a7.500 7.500 0 0 1-15 0c0-3.500 1.800-5.600 3.500-8 .600 2.200 1.500 3.300 2.700 3.600-.500-3.200.200-6 1.800-8.600z" fill="#F2B544" ' + S + '/>' +
    '<path d="M22 33c0-3 1.200-5.300 2.600-7.600" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".8"/><circle cx="32" cy="46" r="2.200" fill="#fff" opacity=".9"/>' + spark(50, 14, 3.500, '#E5683F') + '<circle class="fa-ember" cx="13" cy="22" r="1.800" fill="#F2B544"/><circle class="fa-ember" cx="52" cy="27" r="1.400" fill="#FF8A6B"/>'],
  shoulders: ['#E3F5F2', shadow(30, 18) +
    '<circle cx="15.500" cy="24" r="6.800" fill="#FFB9A3" ' + S + '/><path d="M10.500 21.500c1-3 3.800-4.600 7-4.200" fill="none" stroke="' + K + '" stroke-width="3.400" stroke-linecap="round"/>' +
    '<path d="M9 56c0-11 5-17 15-19l8 2v17z" fill="#2FB3A3" ' + S + '/><path d="M15 50c.500-5 2.500-8 6-9.500" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
    '<g class="fa-arm">' + limb('M27 33L45 15', 8, '#FFB9A3') + '<circle cx="47" cy="12.500" r="5" fill="#FFB9A3" ' + S + '/></g>' +
    '<circle cx="26.500" cy="33.500" r="8.500" fill="#F2B544" ' + S + '/><path d="M21.500 31a5.500 5.500 0 0 1 4-3.600" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".9"/>' +
    '<path class="fa-orbit" d="M55 24a21 21 0 0 1-9 18" fill="none" stroke="#2FB3A3" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="1 5.500"/><path d="M51 43.500l-5.200-.800 1.600-4.800" fill="none" stroke="#2FB3A3" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>' + spark(8, 10, 3, '#F2B544')],
  boxing: ['#FFE9E1', shadow(31, 17) +
    '<g class="fa-jab"><path d="M19 27c-6.500 0-10 3.800-10 8.500S12.500 44 19 44" fill="#E5683F" ' + S + '/>' +
    '<path d="M21 9h15c10.500 0 17 7.500 17 17s-6.500 17-17 17H23.500a5.500 5.500 0 0 1-5.500-5.500V12a3 3 0 0 1 3-3z" fill="#FF8A6B" ' + S + '/>' +
    '<path d="M26 14.500h9.500c4 0 7 1.600 9 4.200" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".9"/><path d="M44.500 22c1.500 2.500 1.800 5.500 1 8.500" fill="none" stroke="' + K + '" stroke-width="1.500" stroke-linecap="round" stroke-dasharray="1 3.400" opacity=".6"/>' +
    '<path d="M18 27h8" ' + S + '/><rect x="19.500" y="43" width="22" height="12.500" rx="3.500" fill="#fff" ' + S + '/><rect x="19.500" y="47" width="22" height="4.500" fill="#F2B544" stroke="' + K + '" stroke-width="1.600"/><path d="M25 43v12.500M36 43v12.500" stroke="' + K + '" stroke-width="1.300" opacity=".3"/></g>' +
    '<path class="fa-hit" d="M57 13l3-3M58.500 20h3.500M56 6.500l.500-3.500" stroke="#F2B544" stroke-width="2.600" stroke-linecap="round"/>'],
  kickboxing: ['#DDF3EF', shadow(30, 21) +
    '<g class="fa-pad"><rect x="46" y="9" width="12.500" height="38" rx="5.500" fill="#2FB3A3" ' + S + '/><path d="M49.500 14v9" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".8"/><path d="M46 21h12.500M46 35h12.500" stroke="' + K + '" stroke-width="1.700" opacity=".55"/></g>' +
    '<g class="fa-kick"><circle cx="10" cy="47" r="7" fill="#FF8A6B" ' + S + '/>' + limb('M11 46L27 33L43 27', 7.400, '#FFB9A3') + '<path d="M40.500 22.500l5-3" stroke="' + K + '" stroke-width="9.800" stroke-linecap="round"/><path d="M40.500 22.500l5-3" stroke="#FFB9A3" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M35.500 26.300l1.600 6.400M38.600 25.200l1.600 6.400" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/><path d="M14 43l9-7" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".7"/></g>' +
    '<path class="fa-hit" d="M42 13l-2.500-4M37 15.500l-4.500-2M43.500 39l-2 4" stroke="#F2B544" stroke-width="2.600" stroke-linecap="round"/>'],
  conditioning: ['#FFE3E0', shadow(32, 15) +
    '<path class="fa-beat" d="M32 54S9 41 9 25A12 12 0 0 1 32 19.500 12 12 0 0 1 55 25c0 16-23 29-23 29z" fill="#FF8A6B" ' + S + '/><path d="M15 24.500a6.500 6.500 0 0 1 5.500-6" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M12 34h7l4-9 6 18 5.500-13 3 4H52" fill="none" stroke="' + K + '" stroke-width="5.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 34h7l4-9 6 18 5.500-13 3 4H52" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/><path class="fa-pulse" d="M12 34h7l4-9 6 18 5.500-13 3 4H52" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="50" cy="11" r="6.500" fill="#fff" ' + S + '/><path d="M50 7.500V11l2.300 1.600" fill="none" stroke="' + K + '" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 3h4" stroke="' + K + '" stroke-width="2.400" stroke-linecap="round"/>'],
  mobility: ['#ECE6FB', '<rect x="8" y="53" width="48" height="6" rx="3" fill="#C9B8F5" ' + S + '/><path d="M13 56h10" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>' +
    '<path class="fa-orbit" d="M11 34A24 24 0 0 1 20 13" fill="none" stroke="#8E6FE0" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="1 5.500"/>' +
    '<g class="fa-bend">' + limb('M31 40L20 52', 5.400, '#8E6FE0') + limb('M31 40L45 52', 5.400, '#8E6FE0') + limb('M31 40C31 34 32.500 28 35.500 23', 6.400, '#8E6FE0') + limb('M35.500 23C30 25 25 30 21 35', 4.400, '#FFB9A3') + limb('M35.500 23C41 20 46 14 48 7.500', 4.400, '#FFB9A3') +
    '<circle cx="31" cy="14.500" r="5.600" fill="#FFB9A3" ' + S + '/><path d="M27.500 11.500c1-2 3-3 5.200-2.800" fill="none" stroke="' + K + '" stroke-width="3.200" stroke-linecap="round"/></g>' + spark(52, 30, 3.500, '#F2B544')],
  clubs: ['#FBEFD0', shadow(32, 20) +
    '<g class="fa-mace">' + limb('M46 53L27 20', 2.600, '#C9CDD3') + '<circle cx="24" cy="14" r="8.500" fill="#8A9099" ' + S + '/><path d="M19 12a5.500 5.500 0 0 1 4-3.500" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/><circle cx="47" cy="54.500" r="2.800" fill="#C9CDD3" ' + S + '/></g>' +
    '<g class="fa-club">' + limb('M17 54L27.500 38', 2.600, '#C9CDD3') + '<circle cx="16" cy="55.500" r="3" fill="#C9CDD3" ' + S + '/>' +
    '<path d="M25.400 37.200L37 13.800a6.200 6.200 0 0 1 10.600 6.400L30.600 40.600z" fill="#FF8A6B" ' + S + '/><path d="M38.500 17.500L30 33" stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity=".85"/><path d="M27.300 34.800l4.800 3.200" stroke="' + K + '" stroke-width="1.600" stroke-linecap="round" opacity=".5"/></g>' + spark(54, 34, 3.600, '#F2B544')],
  core: ['#E3EBFD', '<path d="M5 51h54" stroke="' + K + '" stroke-width="2.400" stroke-linecap="round" opacity=".35"/>' + shadow(34, 22) +
    '<circle class="fa-glow" cx="35" cy="34" r="10.500" fill="#F2B544" opacity=".35"/><circle class="fa-glow2" cx="35" cy="34" r="6" fill="#F2B544" opacity=".55"/>' +
    limb('M20 29L55 39.500', 6.400, '#4F7BF0') + limb('M55 39.500L57 47', 3.600, '#FFB9A3') + limb('M20 30V46H30', 4.400, '#FFB9A3') +
    '<circle cx="12.500" cy="24" r="6" fill="#FFB9A3" ' + S + '/><path d="M8.500 21.500c.800-2.600 3.200-4 6-3.600" fill="none" stroke="' + K + '" stroke-width="3.200" stroke-linecap="round"/>' +
    '<path d="M27 26.500l14 4.200" stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".7"/>' + spark(46, 18, 3.800, '#F2B544') + spark(28, 14, 2.600, '#4F7BF0')],
};

export const focusArt = (id) => { const a = FOCUS_ART[id]; return a ? '<svg class="nf-fa" viewBox="0 0 64 64" fill="none" aria-hidden="true">' + a[1] + '</svg>' : ''; };
export const focusTint = (id) => (FOCUS_ART[id] ? FOCUS_ART[id][0] : '');
