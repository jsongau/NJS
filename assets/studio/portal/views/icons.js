// Coach portal: every drawing the screens share. Strings only, no state.
export const IC = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>',
  week: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3M13 14h3M8 17h3"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16M12 4v11M7.5 8.5 12 4l4.5 4.5"/></svg>',
  progress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="m7.5 15 4-4.5 3 2.5L19 8"/><circle cx="19" cy="8" r="1.3" fill="currentColor"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
  coach: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="3.5"/><circle cx="17" cy="10" r="2.6"/><path d="M3.5 19c1-3 3-4.5 5.5-4.5s4.5 1.5 5.5 4.5M15 15c2.4 0 4.2 1.2 5 3.6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
};
export const KIND = {
  workout:   { name: 'Workout',   c: 'var(--k-workout)',   ic: '<svg viewBox="0 0 16 16" fill="none" stroke="#B8432C" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 6v4M4.5 4.5v7M11.5 4.5v7M14 6v4M4.5 8h7"/></svg>' },
  mobility:  { name: 'Mobility',  c: 'var(--k-mobility)',  ic: '<svg viewBox="0 0 16 16" fill="none" stroke="#5B3FD1" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="3.5" r="1.6"/><path d="M3 7.5c2 1 8 1 10 0M8 7.8v3.4l-3 3M8 11.2l3 3"/></svg>' },
  habit:     { name: 'Habit',     c: 'var(--k-habit)',     ic: '<svg viewBox="0 0 16 16" fill="none" stroke="#0C6B5B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.5h-2.5"/></svg>' },
  nutrition: { name: 'Nutrition', c: 'var(--k-nutrition)', ic: '<svg viewBox="0 0 16 16" fill="none" stroke="#94650C" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 5c-3-2-6 0-5.5 3.5S5.5 14 8 13c2.5 1 6-1 5.5-4.5S11 3 8 5zM8 5c0-1.5.8-2.6 2-3"/></svg>' },
};
// The kinds a client can paint. Sleep comes from the profile, so it is drawn but never painted.
export const BLOCK = {
  busy:   { name: 'Busy',          c: 'var(--b-busy)', ic: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="12" height="8.5" rx="2"/><path d="M6 5V3.6A1.1 1.1 0 0 1 7.1 2.5h1.8A1.1 1.1 0 0 1 10 3.6V5M2 9h12"/></svg>' },
  free:   { name: 'Free to train', short: 'Free', c: 'var(--b-free)', ic: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6.5v3M4.3 4.8v6.4M11.7 4.8v6.4M14 6.5v3M4.3 8h7.4"/></svg>' },
  travel: { name: 'Travel',        c: 'var(--b-travel)', ic: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2 7 9M14 2l-4.2 11.5L7 9 2.5 6.2z"/></svg>' },
  rest:   { name: 'Rest',          c: 'var(--b-rest)', ic: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.8 9.6A5.4 5.4 0 0 1 6.4 3.2a5.4 5.4 0 1 0 6.4 6.4z"/></svg>' },
  sleep:  { name: 'Sleep',         c: 'var(--b-sleep)', ic: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.8 9.6A5.4 5.4 0 0 1 6.4 3.2a5.4 5.4 0 1 0 6.4 6.4z"/></svg>' },
};
export const PAINT = ['busy', 'free', 'travel', 'rest'];

export const FEELS = [
  ['drained', 'Drained', '#C9CDD6', 'M22 34 q6 -4 12 0'], ['sore', 'Sore', '#F6C9AE', 'M22 34 h12'],
  ['okay', 'Okay', '#FFE08A', 'M22 32 q6 3 12 0'], ['good', 'Good', '#BFE3C8', 'M21 31 q7 6 14 0'], ['great', 'Great', '#8FD6B4', 'M20 30 q8 9 16 0z'],
];
export const feelFace = (f, sel) => `<svg viewBox="0 0 56 56" aria-hidden="true"><circle class="pt-face" cx="28" cy="28" r="24" fill="${f[2]}" ${sel ? '' : 'stroke="none"'}/><circle cx="21" cy="24" r="2.6" fill="#121416"/><circle cx="35" cy="24" r="2.6" fill="#121416"/>
  ${f[0] === 'drained' ? '<path d="M17 19 l7 2 M39 19 l-7 2" stroke="#121416" stroke-width="1.6" stroke-linecap="round"/>' : ''}${f[0] === 'great' ? '<path d="M14 12 l3 3 M42 12 l-3 3 M28 6 v4" stroke="#E8634A" stroke-width="1.8" stroke-linecap="round"/>' : ''}
  <path d="${f[3]}" fill="${f[0] === 'great' ? '#121416' : 'none'}" stroke="#121416" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const SORE = [['shoulders', 'Shoulders'], ['chest', 'Chest'], ['arms', 'Arms'], ['core', 'Core'], ['hips', 'Hips'], ['quads', 'Quads'], ['calves', 'Calves']];
export const SORE_C = ['#E9E1D8', '#FFC2AF', '#E8634A'];
export const SORE_L = ['fine', 'a bit', 'very'];
const BODY = {
  arms: '<rect x="17" y="58" width="13" height="52" rx="6.5"/><rect x="90" y="58" width="13" height="52" rx="6.5"/>',
  shoulders: '<ellipse cx="35" cy="50" rx="13" ry="10"/><ellipse cx="85" cy="50" rx="13" ry="10"/>',
  chest: '<rect x="40" y="42" width="40" height="28" rx="10"/>',
  core: '<rect x="42" y="72" width="36" height="34" rx="10"/>',
  hips: '<rect x="40" y="108" width="40" height="20" rx="10"/>',
  quads: '<rect x="41" y="130" width="17" height="40" rx="8.5"/><rect x="62" y="130" width="17" height="40" rx="8.5"/>',
  calves: '<rect x="43" y="172" width="13" height="32" rx="6.5"/><rect x="64" y="172" width="13" height="32" rx="6.5"/>',
};
export const bodyFig = (m) => `<svg class="pt-body" viewBox="0 0 120 210" aria-hidden="true"><circle cx="60" cy="20" r="14" fill="#E9E1D8"/><rect x="54" y="32" width="12" height="10" fill="#E9E1D8"/>
  ${Object.entries(BODY).map(([k, sh]) => `<g data-sore="${k}" fill="${SORE_C[m[k] || 0]}" stroke="#fff" stroke-width="2">${sh}</g>`).join('')}</svg>`;

export const medal = (c1, c2, icon, id) => `<svg viewBox="0 0 60 68" aria-hidden="true"><defs><linearGradient id="pt-m${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><clipPath id="pt-mc${id}"><circle cx="30" cy="40" r="22"/></clipPath></defs>
  <path d="M18 2 h9 l6 16 h-9z" fill="#E8634A"/><path d="M42 2 h-9 l-6 16 h9z" fill="#7A5AF8"/>
  <circle cx="30" cy="40" r="24" fill="url(#pt-m${id})"/><circle cx="30" cy="40" r="18" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="2 3"/>
  <g fill="#fff">${icon}</g><g clip-path="url(#pt-mc${id})"><rect class="pt-shine" x="10" y="10" width="10" height="60" fill="#fff" opacity=".35" transform="skewX(-20)"/></g></svg>`;
export const MEDAL = {
  week: ['#FFB34D', '#E8634A', '<path d="M30 28c-6 0-10 4-10 10 0 7 5 12 10 12s10-5 10-12c0-4-2-6-4-9 0 3-2 4-3 4 0-5-1-8-3-5z"/>'],
  clip: ['#7CC4EA', '#3E7CB1', '<path d="M24 32 v16 l14 -8z"/>'],
  reps100: ['#8FD6B4', '#12957F', '<text x="30" y="45" font-size="13" font-weight="700" text-anchor="middle" font-family="Geist Mono, monospace">100</text>'],
  checks150: ['#C9B8FF', '#7A5AF8', '<path d="M22 40 l6 6 12 -14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
};
export const cup = (c1, c2, id) => `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="pt-cup${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><path d="M11 6h18v9a9 9 0 0 1-18 0z" fill="url(#pt-cup${id})"/><path d="M11 9H6a5 5 0 0 0 6 7M29 9h5a5 5 0 0 1-6 7" fill="none" stroke="${c2}" stroke-width="2.4" stroke-linecap="round"/><path d="M20 24v6M13 33h14" stroke="${c2}" stroke-width="3" stroke-linecap="round"/><path d="M15 9v5" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>`;
export const HAND = '<svg class="pt-hand" viewBox="0 0 48 48" aria-hidden="true"><g fill="#FFD27A" stroke="#121416" stroke-width="1.6" stroke-linejoin="round"><rect x="12" y="9" width="6" height="20" rx="3"/><rect x="19" y="4" width="6" height="24" rx="3"/><rect x="26" y="6" width="6" height="22" rx="3"/><rect x="33" y="11" width="6" height="18" rx="3"/><path d="M12 24h27v8a12 12 0 0 1-12 12h-3a12 12 0 0 1-12-12z"/><path d="M12 31l-6-6a3 3 0 0 1 4-4l4 4"/></g></svg>';
export const CAM = '<svg class="pt-cam" viewBox="0 0 64 64" fill="none" aria-hidden="true"><rect x="6" y="18" width="52" height="34" rx="9" fill="#121416"/><path d="M22 18l4-7h12l4 7" fill="#121416"/><circle cx="32" cy="34" r="11" fill="#2A2E35"/><g class="pt-lens"><circle cx="32" cy="34" r="7" fill="#FF8A6B"/><circle cx="29.5" cy="31.5" r="2" fill="#fff" opacity=".8"/></g><circle cx="49" cy="25" r="2" fill="#FF8A6B"/></svg>';
export const REST_ART = '<svg class="pt-empty-art" viewBox="0 0 120 90" aria-hidden="true"><ellipse cx="60" cy="80" rx="44" ry="6" fill="var(--surface-2)"/><path d="M24 70 q36 -40 72 0z" fill="#E5DDFB"/><circle cx="84" cy="26" r="12" fill="#2B2F4A"/><circle cx="89" cy="22" r="11" fill="var(--surface)"/><g class="pt-star"><path d="M30 20 l2 5 5 1 -5 2 -2 5 -2 -5 -5 -2 5 -1z" fill="#F0A93B"/></g><text x="56" y="44" font-size="16" fill="#4B4F70" font-family="Geist, sans-serif">z z</text></svg>';
// A check-off that is saved on this phone and not sent yet.
export const CLOUD_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18h9.5a4 4 0 0 0 1.8-7.6M15.6 8.2A5.5 5.5 0 0 0 5.4 10 4 4 0 0 0 7 18"/><path d="M4 4l16 16"/></svg>';
export const MORE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
