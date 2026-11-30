// One haptic helper for the whole site, so every page feels the same and an app wrapper can swap in native
// haptics in one place. Android Chrome: the Vibration API. iPhone Safari has no vibration API; a hidden switch
// control is clicked as a best effort, but recent WebKit ignores script clicks for haptics, so expect no tick on
// iPhone in a browser and never promise one in copy. See docs/ux/haptics.md (verified 2026-11-30).
// Fires only from a real touch on a touch screen, never on its own, never with reduced motion.
// In an app shell (Capacitor or similar) set window.njsNativeHaptic = (kind) => { ... } and it is used first.
// Capacitor mapping: tick = selectionStart() once then selectionChanged(); tap = impact Light; select = impact Medium;
// done = notification Success; warn = notification Warning. Never vibrate() or Heavy.
//
// Kinds, lightest to firmest. Use the lightest that fits; decoration gets none.
//   tick    a step on a scale, a slider stop, the next item
//   tap     a button press, a tab or chip picked
//   select  a choice that changes what is shown (a filter applied, a verdict revealed)
//   done    something finished or saved
//   warn    something refused or needs attention

const PATTERN = { tick: 10, tap: 14, select: [10, 30, 14], done: [14, 40, 22], warn: [30, 60, 30] };
const IOS_TICKS = { tick: 1, tap: 1, select: 2, done: 2, warn: 3 };
let sw = null;

const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function iosTick() {
  if (!sw) {
    sw = document.createElement('label');
    sw.setAttribute('aria-hidden', 'true');
    sw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    sw.innerHTML = '<input type="checkbox" switch tabindex="-1">';
    // The synthetic click must not reach the page's own click listeners (an outside-click close, say).
    sw.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(sw);
  }
  sw.click();
}

// One press, one buzz: a second call inside this window (a component's own call plus a data-haptic
// attribute on the same tap, say) is dropped.
const GAP = 60;
let last = 0;

export function haptic(kind = 'tap') {
  if (!coarse() || calm()) return;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - last < GAP) return;
  last = now;
  try {
    if (typeof window.njsNativeHaptic === 'function') { window.njsNativeHaptic(kind); return; }
    if (navigator.vibrate) { navigator.vibrate(PATTERN[kind] || PATTERN.tap); return; }
    const n = IOS_TICKS[kind] || 1;
    for (let i = 0; i < n; i++) setTimeout(iosTick, i * 90);
  } catch (e) { /* not supported: silent */ }
}

// Markup can ask for a buzz without any script: <button data-haptic="select">. One delegated listener
// (mounted once by main.js) fires the kind named on the nearest such element. Disabled controls stay quiet.
const KINDS = new Set(Object.keys(PATTERN));
let delegated = false;
export function mountHapticAttr(root = document) {
  if (delegated) return;
  delegated = true;
  root.addEventListener('click', (e) => {
    const el = e.target instanceof Element ? e.target.closest('[data-haptic]') : null;
    if (!el || el.matches(':disabled, [aria-disabled="true"]')) return;
    const k = el.dataset.haptic;
    haptic(KINDS.has(k) ? k : 'tap');
  });
}

if (typeof window !== 'undefined') window.njsHaptic = haptic;
