/* Tap feedback for the funnel pages. The site has one haptic helper, /assets/studio/haptics.js, which sets
   window.njsHaptic (and lets an app shell swap in native haptics through window.njsNativeHaptic). This file keeps
   the older window.fmHaptic(kind) that the funnel scripts call, and hands every call to njsHaptic.
   Old kinds map onto the site's five: tap -> tap, pick -> select, done -> done, warn -> warn, tick -> tick.
   If njsHaptic is not on the page yet, the helper module is loaded once; a call made before it arrives is
   played as soon as it does (only the latest one, so a burst never queues up). The helper itself decides
   whether to fire: touch screens only, never with reduced motion. */
(function () {
  var MAP = { tick: 'tick', tap: 'tap', pick: 'select', select: 'select', done: 'done', warn: 'warn' };
  var loading = null, pending = null;
  function load() {
    if (loading) return loading;
    loading = import('/assets/studio/haptics.js').catch(function () { /* offline or blocked: stay silent */ });
    return loading;
  }
  window.fmHaptic = function (kind) {
    var k = MAP[kind] || 'tap';
    if (typeof window.njsHaptic === 'function') { window.njsHaptic(k); return; }
    pending = k;
    load().then(function () { if (pending && typeof window.njsHaptic === 'function') { var p = pending; pending = null; window.njsHaptic(p); } });
  };
  /* Load early on touch screens, so the first tap already has the helper. */
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) load();

  /* Default feedback for controls inside the funnel template. A script that wants a different kind calls
     fmHaptic itself; submit buttons are left to the form, which knows whether it was done or refused. */
  var SEL = 'button,[role="switch"],[role="tab"],.fm-cta,.fm-ao-c,.fm-kit-idx a';
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || !el.closest('.fm-root, .fm-mbar')) return;
    if (el.matches('[type="submit"]')) return;
    window.fmHaptic(el.matches('[aria-pressed],[role="switch"],.fm-ao-c') ? 'pick' : 'tap');
  }, true);
})();
