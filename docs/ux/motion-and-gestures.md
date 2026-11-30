# Motion and touch gestures that feel native on a phone website

A phone visitor judges nathanjsong.com against the apps in their pocket: sheets that follow the thumb, a back gesture
that closes what is open, a press that answers at once. This file is the rule book for making the site's sheets, menus,
strips and widgets feel like that, and for keeping them easy to port into a native app shell later.

Written by research agent `ux-motion` on 2026-11-30. Audit numbers come from Playwright runs at 390 and 320 wide
(touch emulation on) against the local site. Browser versions come from the sources at the end; anything not read
today is marked "unverified".

## Rules

1. **Every overlay that takes the screen is a modal `<dialog>` opened with `showModal()`.**
   Why: the browser then makes the rest of the page inert, moves focus in, closes on Esc and exposes
   `aria-modal="true"` for free (MDN dialog). A `div` with a class does none of that.
   Check: with the overlay open, press Tab 40 times; `document.activeElement.closest('dialog')` must be true every time.

2. **An open sheet or menu locks the page behind it.**
   Why: a modal dialog makes the page inert but does not stop it scrolling; a drag on the backdrop scrolls the page
   underneath, which is the most web-like thing a sheet can do. MDN's dialog page says nothing about scroll locking,
   so it is on us.
   Check: open it, wheel or drag 400px on the backdrop, `scrollY` must not change. Inner scroll areas carry
   `overscroll-behavior: contain` so their scroll does not chain out (Chrome overscroll-behavior post).

3. **A bottom sheet has a real grabber and can be dragged down to close.**
   Why: Apple lists grabber handles as a visual promise that something can move (WWDC18 "Designing Fluid Interfaces").
   A grabber that does nothing breaks the promise. The drag follows the finger 1:1, closes if it travels past 30% of
   the sheet's height or is flung down faster than about 0.5px per ms, and otherwise springs back.
   Check: drag the grabber down 300px in a script; the sheet must close. Drag 40px; it must return.

4. **A sheet closes the way it opened.**
   Why: "if someone reveals a view by sliding it down from the top, they don't expect to dismiss the view by sliding it
   to the side" (Apple HIG Motion). A bottom sheet enters from the bottom edge (translateY 100%) and leaves the same way.
   Check: read the open and close keyframes; their transforms must mirror.

5. **The back gesture closes the top overlay before it leaves the page.**
   Why: on Android the back button or swipe sends a close request, and a modal dialog without `closedby="none"`
   closes on it (MDN dialog; Stefan Judis, read today). For overlays that are not dialogs (a full-screen map), push one
   history entry on open and close on `popstate`, or the visitor is thrown off the page.
   Check: open the overlay, call `history.back()`; the URL must stay the same and the overlay must be closed.

6. **Horizontal swiping is scroll-snap first, pointer events second.**
   Why: native scroll gets momentum, rubber banding, keyboard and screen reader support for free. Pointer code is for
   things scroll cannot do (a drag-to-dismiss sheet, a slider thumb).
   Check: a carousel or tab strip has `overflow-x: auto` and `scroll-snap-type: x mandatory`, and moves by `scrollTo`
   on button press, never by a script-driven translate.

7. **Never hijack vertical scroll.**
   Why: a vertical swipe on a phone means "scroll the page". A horizontal drag surface sets `touch-action: pan-y` so
   the browser keeps vertical panning and hands only sideways moves to the script; when the browser takes over it fires
   `pointercancel`, which the script must handle (MDN touch-action). Never `touch-action: none` on content, because it
   also blocks pinch zoom (WCAG 1.4.4 conflict, per MDN).
   Check: grep for `touch-action: none`; every hit must be a map, canvas or drag handle, never a text block.

8. **Recognise a drag only after about 10px of travel, then track 1:1.**
   Why: Apple's gesture recognisers wait for about 10 points of movement before calling it a swipe, which also fixes
   the direction (WWDC18). Under that a touch is a tap.
   Check: the drag code has a slop constant of 8 to 12px and decides the axis once.

9. **Every tappable thing answers on touch down.**
   Why: Apple: highlight on touch down, confirm on touch up, allow cancel by dragging off (WWDC18). The site's own rule
   is scale .95 to .96 on `:active` (MARY-MEMORY 2026-11-03 and 2026-11-24). Turn off the browser's blue flash with
   `-webkit-tap-highlight-color: transparent` only where a designed press state replaces it.
   Check: run the press audit in Patterns; buttons without an `:active` rule must be zero.

10. **Duration grows with distance; exits are faster than entrances.**
    Why: Material: about 300ms on mobile, about 225ms to enter, about 195ms to exit, up to 375ms for a full-screen move,
    and anything over 400ms feels slow; desktop 150 to 200ms (Material motion, duration and easing, m1).
    Check: press feedback 80 to 120ms, chips and toggles 150 to 220ms, a sheet 260 to 340ms in and 200 to 240ms out,
    a full-screen takeover up to 375ms. Nothing a visitor waits on runs longer than 400ms.

11. **Enter on a decelerate curve, leave on an accelerate curve, move on standard.**
    Why: Material 3 tokens (Android Motion.md): standard `cubic-bezier(0.2, 0, 0, 1)`, emphasized decelerate
    `cubic-bezier(0.05, 0.7, 0.1, 1)`, emphasized accelerate `cubic-bezier(0.3, 0, 0.8, 0.15)`. Use the site tokens
    (`--ease-out` for entrances) and add an accelerate token for exits.
    Check: no exit uses an ease-out curve; no `transition` uses the bare keyword `ease`.

12. **Springs only where a gesture had momentum; no bounce on a plain tap.**
    Why: Apple starts every spring at 100% damping (no overshoot) and adds bounce (80%) only when the gesture had
    momentum, such as a swipe to dismiss (WWDC18). Material's Android springs use damping 0.9 for spatial moves and 1.0
    for effects (Motion.md). On the web, a spring is a `linear()` curve with a cubic-bezier fallback declared first
    (Chrome physics-based easing guide). Never put overshoot on `opacity` (same guide).
    Check: the `--ease-snap` overshoot curve appears only on things the finger threw or on small icons, never on a sheet
    that opened from a button.

13. **Motion is interruptible.**
    Why: "Let people cancel motion" (Apple HIG Motion); gestures should be redirectable mid-flight (WWDC18). A sheet
    being dragged while it is still opening picks up from where it is, not from its end state.
    Check: start a drag 100ms after opening; the sheet must follow the finger without a jump.

14. **Reduced motion means swap, not delete.**
    Why: web.dev asks to remove all non-essential movement, not feedback; WCAG 2.3.3 (AAA) is about motion that an
    interaction triggers, and essential motion is allowed. Apple says motion should be optional and backed by haptics or
    audio, not removed as information. So under `prefers-reduced-motion: reduce`, slides and scales become a short
    opacity fade (120 to 150ms), state changes still show, and auto-play stops. Haptics also stay off (the site's
    `haptic()` already does this).
    Check: with reduced motion emulated, opening a sheet still shows a fade, and no element moves more than a few px.

15. **Animate only transform and opacity.**
    Why: Mary's rule, and Chrome's guidance on `linear()` notes those run off the main thread. Width, height, left,
    margin and padding transitions cause layout on every frame.
    Check: `grep -nE "transition:[^;]*(width|height|left|top|margin|padding)"` in the CSS must return nothing new.

16. **View Transitions are an enhancement, behind a feature test and the reduced-motion query.**
    Why: same-document view transitions ship in Chrome and Edge 111, Safari 18.0, Firefox 144, Samsung Internet 23
    (caniuse). Cross-document ones ship in Chrome and Edge 126 and Safari 18.2; Firefox has partial support only from
    144 (caniuse). The page must work identically without them.
    Check: `if (!document.startViewTransition || calm) update(); else document.startViewTransition(update);`

17. **Scroll-driven animations stay small and optional.**
    Why: support is Chrome and Edge 115, Safari and iOS Safari 26.0, Firefox 159 (caniuse wf-scroll-driven-animations).
    WebKit's own guide warns that wide-field motion (parallax, zoom) hurts motion-sensitive people more than a progress
    bar, and wraps examples in `@media not (prefers-reduced-motion)`. Declare `animation` before `animation-timeline`
    or the timeline is reset (WebKit guide).
    Check: every `animation-timeline` sits inside `@supports (animation-timeline: view())` and a no-preference query, and
    the element looks finished without it.

18. **A sheet never changes height on a state change, and never covers what it points at.**
    Why: Mary's rules (no layout shift on click; the picked pin never under its card). Detents (peek, half, full) are
    fixed heights that the sheet snaps between, not heights that follow content.
    Check: measure the sheet at each detent before and after a tap inside it; boxes must match.

## Patterns

### 1. Bottom sheet on a native dialog, with detents and drag to dismiss

```html
<dialog class="sh" id="filters" aria-labelledby="filters-h" closedby="any">
  <div class="sh-grab" aria-hidden="true"></div>
  <header class="sh-h"><h2 id="filters-h">Filters</h2>
    <button type="button" class="sh-x" data-sh-close aria-label="Close filters">Done</button></header>
  <div class="sh-body"><!-- content scrolls here --></div>
</dialog>
```

```css
.sh { position: fixed; inset: auto 0 0 0; margin: 0; width: 100%; max-width: none; max-height: 92svh;
  padding: 0 0 env(safe-area-inset-bottom); border: 0; border-radius: 20px 20px 0 0; display: flex; flex-direction: column;
  transform: translateY(100%); transition: transform 300ms cubic-bezier(.05, .7, .1, 1),
  overlay 300ms allow-discrete, display 300ms allow-discrete; }
.sh[open] { transform: translateY(var(--drag, 0px)); }
@starting-style { .sh[open] { transform: translateY(100%); } }
.sh.closing { transform: translateY(100%); transition-duration: 220ms; transition-timing-function: cubic-bezier(.3, 0, .8, .15); }
.sh.dragging { transition: none; }
.sh::backdrop { background: rgb(18 20 22 / .5); }
.sh-grab { position: relative; height: 24px; touch-action: none; cursor: grab; }
.sh-grab::before { content: ""; position: absolute; left: 50%; top: 8px; width: 40px; height: 5px; margin-left: -20px;
  border-radius: 99px; background: var(--line-hi); }
.sh-grab::after { content: ""; position: absolute; inset: -10px 25% -10px; } /* 44px tall hit area, no side inset */
.sh-body { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
html:has(dialog.sh[open]) { overflow: hidden; } /* rule 2: the page behind does not scroll */
@media (min-width: 1024px) { .sh { inset: 0; margin: auto; max-width: 480px; border-radius: 20px; } }
@media (prefers-reduced-motion: reduce) {
  .sh, .sh[open], .sh.closing { transform: none; transition: opacity 140ms linear, overlay 140ms allow-discrete, display 140ms allow-discrete; }
  .sh:not([open]), .sh.closing { opacity: 0; }
  @starting-style { .sh[open] { opacity: 0; } }
}
```

```js
// assets/studio/sheet.js
import { haptic } from './haptics.js';
const SLOP = 10, CLOSE_AT = 0.3, FLING = 0.5; // px, share of height, px per ms
export function mountSheet(dlg, opener) {
  const close = () => {
    if (!dlg.open) return;
    dlg.classList.add('closing');
    const done = () => { dlg.classList.remove('closing'); dlg.style.removeProperty('--drag'); dlg.close(); opener?.focus(); };
    matchMedia('(prefers-reduced-motion: reduce)').matches ? done() : dlg.addEventListener('transitionend', done, { once: true });
  };
  opener.addEventListener('click', () => { dlg.showModal(); haptic('tap'); history.pushState({ sheet: dlg.id }, ''); });
  dlg.addEventListener('click', (e) => { if (e.target.closest('[data-sh-close]')) history.back(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); history.back(); }); // Esc and Android back both go through history
  addEventListener('popstate', () => close());
  const grab = dlg.querySelector('.sh-grab');
  let y0 = 0, t0 = 0, dy = 0, live = false;
  grab.addEventListener('pointerdown', (e) => { y0 = e.clientY; t0 = e.timeStamp; dy = 0; live = false; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', (e) => {
    if (!grab.hasPointerCapture(e.pointerId)) return;
    dy = e.clientY - y0;
    if (!live && Math.abs(dy) < SLOP) return;
    live = true; dlg.classList.add('dragging');
    const d = dy > 0 ? dy : dy / 4; // rubber band upward (rule: soft edges, WWDC18)
    dlg.style.setProperty('--drag', d + 'px');
  });
  const end = (e) => {
    if (!live) return; live = false; dlg.classList.remove('dragging');
    const v = dy / Math.max(1, e.timeStamp - t0);
    if (dy > dlg.offsetHeight * CLOSE_AT || v > FLING) { haptic('tick'); history.back(); }
    else dlg.style.setProperty('--drag', '0px');
  };
  grab.addEventListener('pointerup', end);
  grab.addEventListener('pointercancel', () => { live = false; dlg.classList.remove('dragging'); dlg.style.setProperty('--drag', '0px'); });
}
```

Detents: give the sheet fixed heights (`--peek: 120px`, `--half: 50svh`, `--full: 92svh`), keep the sheet at full height
and translate it down by `full minus detent`. On release, project where the drag would come to rest (position plus
velocity times a deceleration constant, WWDC18) and snap to the nearest detent. Translating a fixed-height sheet keeps
rule 18 (no layout change) and stays on the compositor.

Fallback: `closedby` ships in Chrome and Edge 134 and Firefox 141; caniuse lists Safari 27.3 as a technology preview
only and no iOS version, so keep the backdrop click and the Done button. `@starting-style` and `overlay` support was
not read today (unverified): browsers without them simply show the sheet without the slide, which is acceptable.

### 2. Swipe between cards or tabs: scroll-snap first

```css
.strip { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain;
  scroll-padding-inline: 16px; padding-inline: 16px; scrollbar-width: none; }
.strip > * { flex: 0 0 84%; scroll-snap-align: center; scroll-snap-stop: always; } /* one card per flick */
@media (prefers-reduced-motion: no-preference) { .strip { scroll-behavior: smooth; } }
```

`scroll-snap-stop: always` stops a fast flick from skipping cards (MDN, Baseline since July 2022).
`overscroll-behavior-x: contain` keeps an edge swipe from turning into browser back navigation in Chrome
(Chrome overscroll-behavior post; Safari behaviour unverified).

Sync the active dot or tab:

```js
const strip = document.querySelector('.strip');
const mark = (el) => { /* set aria-current on the dot for el, haptic('tick') if it changed */ };
if ('onscrollsnapchange' in window) strip.addEventListener('scrollsnapchange', (e) => mark(e.snapTargetInline));
else { // Safari and Firefox: IntersectionObserver plus scrollend
  const io = new IntersectionObserver((es) => es.forEach((x) => x.isIntersecting && (strip._near = x.target)), { root: strip, threshold: 0.6 });
  [...strip.children].forEach((c) => io.observe(c));
  strip.addEventListener('scrollend', () => strip._near && mark(strip._near));
}
```

Snap events are Chrome and Edge 129 only (Chrome scroll snap events post). `scrollend` support in Safari was not
read today (unverified); if missing, debounce `scroll` by 120ms.

Buttons for previous and next call `strip.scrollBy({ left: dir * card.offsetWidth, behavior })`. They exist for
keyboard and switch users; swiping is never the only way.

### 3. Press feedback that feels native

```css
:where(button, [role="button"], a.btn, summary, .tap) {
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
  transition: transform 100ms cubic-bezier(.2, 0, 0, 1); }
:where(button, [role="button"], a.btn, summary, .tap):active { transform: scale(.96); transition-duration: 60ms; }
@media (prefers-reduced-motion: reduce) {
  :where(button, [role="button"], a.btn, summary, .tap):active { transform: none; filter: brightness(.94); }
}
```

`:where()` keeps specificity at zero so any component's own `:active` wins. Under reduced motion the press becomes a
tint, not nothing (rule 14). Audit script (paste into a Playwright run):

```js
const sels = []; for (const sh of document.styleSheets) { const walk = (rs) => { for (const r of rs) {
  if (r.selectorText?.includes(':active')) sels.push(...r.selectorText.split(',').filter(s => s.includes(':active')).map(s => s.replace(/:active/g, '').trim() || '*'));
  if (r.cssRules) walk(r.cssRules); } }; try { walk(sh.cssRules); } catch {} }
const els = [...document.querySelectorAll('button, a.btn, [role=button], summary')].filter(e => e.offsetParent);
els.filter(e => !sels.some(s => { try { return e.matches(s); } catch { return false; } })).length; // must be 0
```

### 4. Motion tokens to add to `studio.css`

The site already has `--ease-out`, `--ease-io`, `--ease-snap`, `--ease-roll` and `--t-*` durations. Add the two it lacks
and a spring with a fallback:

```css
:root {
  --ease-in: cubic-bezier(.3, 0, .8, .15);          /* exits (Material emphasized accelerate) */
  --ease-std: cubic-bezier(.2, 0, 0, 1);            /* moves on screen (Material standard) */
  --t-press: 90ms; --t-enter: 300ms; --t-exit: 220ms;
  --spring: cubic-bezier(.2, .9, .3, 1);            /* fallback first */
}
@supports (transition-timing-function: linear(0, 1)) {
  :root { --spring: linear(0, .009, .035 2.1%, .141 4.4%, .723 12.9%, .938 16.7%, 1.017 20.5%, 1.043 24.5%, 1.035 28.4%, 1.007 41.2%, .998 53.3%, 1); }
}
```

The `linear()` stops above are an example shape with a small overshoot (generated by hand to the guide's pattern, not
measured against a physics model: unverified fidelity). Use `--spring` only after a fling (rule 12).

### 5. Reduced motion that swaps instead of deleting

The current global rule in `studio.css` sets every `--t-*` to .01ms, which also removes fades that orient the visitor.
Better:

```css
@media (prefers-reduced-motion: reduce) {
  :root { --t-move: 140ms; --t-roll: 140ms; --t-scene: 0.01ms; }
  .slides-in { animation-name: fade-in !important; }   /* translate becomes opacity */
}
@keyframes fade-in { from { opacity: 0; } }
```

And in JS, listen for changes rather than reading once (web.dev):
`const mq = matchMedia('(prefers-reduced-motion: reduce)'); mq.addEventListener('change', () => (calm = mq.matches));`

### 6. A view transition for a state swap (place card to place card, tab to tab)

```js
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function swap(update) {
  if (!document.startViewTransition || calm.matches) { update(); return; }
  document.startViewTransition(update);
}
```
```css
.nf-nr-place { view-transition-name: place-card; }
::view-transition-old(place-card) { animation: 160ms var(--ease-in) both fade-out; }
::view-transition-new(place-card) { animation: 240ms var(--ease-out) both fade-in; }
```

Do not use cross-document view transitions for the Business and Fitness switch yet: Firefox has partial support and
the switch must feel the same everywhere. Revisit when caniuse shows full Firefox support.

## What to fix on nathanjsong.com

Ranked by impact. Measured on 2026-11-30 at 390 by 800 and 320 by 800, touch emulation, local server.

1. **Near-me filter sheet is not modal** (`/fitness/guides/near-me`, `[data-nr-panel]`, opened by `[data-nr-sheet]`).
   It is a `div` with no `role="dialog"` and no `aria-modal`. With it open, 35 of 40 Tab presses landed outside it at
   both widths, and a 400px wheel on the shade scrolled the page behind it by the full 400px. Fix: move it to a
   `<dialog>` with `showModal()` (Pattern 1), or at minimum add `inert` to the rest of the page and
   `html { overflow: hidden }` while open.

2. **The filter sheet's grabber does nothing** (`.nf-nr-grab`, a 44 by 5px `div`). Dragging it down 300px left the
   sheet open at both widths. A grabber that does not grab is the clearest web-like tell on the site. Fix: Pattern 1
   drag code with a 44px tall hit area; close on 30% travel or a fling.

3. **Back leaves the page from the full-screen map** (`.nf-nr.full`). In full mode `history.back()` went to the
   previous page instead of folding the map back. On Android the back gesture is how people close things. Fix: push a
   history entry when entering full mode and when opening the place card; close on `popstate` (rule 5).

4. **Most buttons have no press feedback.** Buttons, `a.btn` and `summary` elements without any `:active` rule: home
   `/` 121 of 136 (`button.card-hit` 17, `button.btn` 15, `button.ind-tile` 12, `button.ag` 9, `button.kind` 7,
   `a.btn` 6); `/agents/frontdesk/` 60 of 60; `/crew/` 16 of 16; `/fitness/` 24 of 34 (`button.nf-day` 7,
   `summary` 5, `button.pk-pick` 4); near-me 161 of 176 (most are the 140 unclassed row buttons). The shared `.btn`
   has a transform transition but no `:active` state in `studio.css`. Fix: Pattern 3 as a site-wide base in
   `studio.css`, then audit to zero.

5. **The call dialog lets the page scroll behind it** (`/`, `#call-dlg.lead-dlg`). It is a proper modal (`:modal` true),
   but a 500px wheel over the backdrop scrolled the page 500px. Its sheet enters with only a 14px rise
   (`dlg-in`, 260ms) and closes with no exit motion at all; there is no grabber and no drag to dismiss; the close
   button `.lead-dlg-x` is 40px tall (under 44). Fix: `html:has(.lead-dlg[open]) { overflow: hidden }`, enter from
   translateY(100%) on phones with an exit on the accelerate curve, a grabber, and a 44px close button.

6. **The phone menu appears with no motion and no scrim** (`#m-menu`, every page under 860px). It switches from
   `hidden` to shown instantly (computed transition `all 0s`, no animation), the page below it stays visible and
   undimmed, and with it open 54 of 60 Tab presses went outside it. Body scroll is locked (`body.menu-open`), which is
   good. Fix: a 220ms slide and fade from the header down (translateY(-8px) and opacity), a dim scrim below, and focus
   kept inside the menu and the menu button while open. The menu is a disclosure, not a modal, so `inert` on `main`
   while it is open is enough; a full `<dialog>` is optional.

7. **The default tap flash shows on every page.** Computed `-webkit-tap-highlight-color` on `body` is the default
   `rgba(51, 181, 229, .4)` on `/`, `/fitness/`, `/agents/lead/` and near-me. Only `fitness.css` clears it, in 8 places.
   On Android Chrome that is a blue box over rounded buttons. Fix: clear it in the Pattern 3 base, only alongside a
   designed `:active` state.

8. **The map's card strip can skip cards** (`[data-nr-cards]`, map view at 390). `scroll-snap-type: x mandatory` is
   right, but `scroll-snap-stop` is `normal` and `overscroll-behavior-x` is `auto`, so a hard flick passes several cards
   and a flick at the first card can trigger back navigation in Chrome. The other strips (`.nf-nr-homes-g`,
   `.nf-nr-by-s`, home `.wall`, `.seg-chips`) need the same check. Fix: Pattern 2 CSS.

9. **The place card cannot be swiped** (`[data-nr-place]`). From the template in `openPlace` (`fitness.js`) it has no
   grabber and no drag; on phones it is a sheet (`max-height: 58%`) that only closes by the x button, and stepping to
   the next place needs the small previous and next buttons. Fix: a drag-down to close and a horizontal swipe (Pattern 1 drag code turned sideways,
   `touch-action: pan-y`) that calls the existing step action, with the buttons kept. Note: the Playwright pin tap did
   not open the card in this run, so this finding is from the code, not from a measured drag.

10. **Layout properties are animated in eight places.** `studio.css`: `.wg-bar i` (width 500ms), `.wg-dash.alt .wg-chart i`
    (height 400ms), `.mn-add` (width). `fitness.css`: `.nf-pips i` (margin), `.nf-nr-ruler-fill` (width),
    `.nf-nr-ruler-thumb` and the brand thumb (left), `.nf-nr.full .nf-nr-fullbar` (width and padding). Fix: scaleX with
    `transform-origin: left` for bars and fills, translateX for thumbs (the ruler thumb can use
    `translate: calc(var(--p) * (100% - var(--w)))`).

11. **Reduced motion turns everything off instead of swapping** (`studio.css` line 42 sets every `--t-*` to .01ms;
    `fitness.css` has many `animation: none !important` blocks). Sheets then pop with no cue of where they came from.
    Fix: Pattern 5, fades of about 140ms for anything that opens or closes.

12. **No exit curve exists.** The token set has `--ease-out`, `--ease-io`, `--ease-snap` and `--ease-roll`; there is no
    accelerate curve, so exits either reuse an entrance curve or do not animate (the call dialog, the place card).
    Fix: add `--ease-in` and `--t-exit` (Pattern 4).

13. **The agent page chat floater is a dialog that does not lock scroll** (`/agents/lead/`, `.ac`). Opened, it is
    `role="dialog"`, 438px tall at 390 wide, focus moves in (good), and the page behind still scrolls. As a floater
    that is defensible, but at that height it reads as a sheet. Fix: either treat it as a sheet at phone widths (Pattern 1)
    or keep it non-modal and cap it near half the screen so the page stays usable.

Working well already: `overscroll-behavior: contain` on the filter sheet, the ruler range input with `touch-action: pan-y`,
`touch-action: manipulation` on the near-me tiles, and `haptic()` honouring reduced motion and touch-only input.

## App translation

How each web pattern maps to a native shell (Capacitor or a native rewrite), so the web build is a straight port.

| Web | iOS | Android (Material 3) |
|---|---|---|
| `<dialog>` bottom sheet with detents | `UISheetPresentationController` with `.medium()` and `.large()` detents, grabber visible | `ModalBottomSheet` with partial and expanded states |
| Drag to dismiss (30% or fling) | built into the sheet controller | built into `ModalBottomSheet` |
| `popstate` closes the top overlay | swipe down or the nav bar back | `BackHandler` or predictive back closes the sheet first |
| `closedby="any"` backdrop tap | tap outside a medium-detent sheet | scrim tap |
| Scroll-snap strip | `UICollectionView` with paging or `scrollTargetBehavior(.viewAligned)` | `HorizontalPager` |
| `touch-action: pan-y` drag | `UIPanGestureRecognizer` that fails on vertical | `Modifier.draggable(orientation = Horizontal)` |
| `:active` scale .96 | highlighted state on `UIButton`, or `ButtonStyle` scale | ripple plus press state layer |
| `--ease-out` 300ms enter, `--ease-in` 220ms exit | spring with damping 1.0 (no bounce) for taps | `motionSpringDefaultSpatial` damping 0.9, stiffness 700 |
| `--spring` after a fling | spring with damping about 0.8 | `motionSpringFastSpatial` damping 0.9, stiffness 1400 |
| `prefers-reduced-motion` | `UIAccessibility.isReduceMotionEnabled` | `Settings.Global.ANIMATOR_DURATION_SCALE` = 0 |
| `haptic('tick' / 'tap' / 'select' / 'done' / 'warn')` | `UISelectionFeedbackGenerator`, `UIImpactFeedbackGenerator(.light)`, `.medium`, `UINotificationFeedbackGenerator(.success)`, `(.warning)` | `HapticFeedbackConstants` CLOCK_TICK, VIRTUAL_KEY, CONTEXT_CLICK, CONFIRM, REJECT |
| View transition between card states | matched geometry or `UIViewPropertyAnimator` | shared element transition |

The iOS and Android class names in this table are from prior knowledge and were not re-read today (unverified). The
Material spring values are from the Android `Motion.md` read today.

Porting rules: keep every timing and curve in CSS custom properties so the shell can read one table; route every haptic
through `haptic()` so `window.njsNativeHaptic` swaps in native feedback in one place; and make every overlay close through
history so the native back gesture already does the right thing.

## Sources

All read on 2026-11-30 unless marked.

- Apple Human Interface Guidelines, Motion: https://developer.apple.com/design/human-interface-guidelines/motion.md
- Apple WWDC18 session 803, Designing Fluid Interfaces (page summary): https://developer.apple.com/videos/play/wwdc2018/803/
- Material Components for Android, Motion theming (Material 3 easing, duration and spring values): https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md
- Material Design (m1), Duration and easing: https://m1.material.io/motion/duration-easing.html
- MDN, the dialog element: https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/dialog
- Chrome for Developers, Light-dismiss a dialog (closedby): https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/light-dismiss-a-dialog
- caniuse, dialog closedby: https://caniuse.com/mdn-html_elements_dialog_closedby
- Stefan Judis, risky mobile close requests: https://www.stefanjudis.com/blog/risky-mobile-close-requests/
- MDN, touch-action: https://developer.mozilla.org/Web/CSS/touch-action
- MDN, scroll-snap-stop: https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-snap-stop
- Chrome for Developers, scroll snap events: https://developer.chrome.com/blog/scroll-snap-events.md.txt
- Chrome for Developers, overscroll-behavior (last updated 2017, support notes dated): https://developer.chrome.com/blog/overscroll-behavior
- Chrome for Developers, physics-based easing with linear(): https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/physics-based-easing
- caniuse, View Transitions (single document): https://caniuse.com/view-transitions
- caniuse, View Transitions (cross document): https://caniuse.com/cross-document-view-transitions
- Chrome for Developers, view transitions in 2025: https://developer.chrome.com/blog/view-transitions-in-2025
- caniuse, scroll-driven animations: https://caniuse.com/wf-scroll-driven-animations
- WebKit, A guide to scroll-driven animations with just CSS: https://www.webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/
- web.dev, prefers-reduced-motion: https://web.dev/articles/prefers-reduced-motion
- web.dev Learn Accessibility, Animation and motion: https://web.dev/learn/accessibility/motion?hl=en-us
- W3C, Understanding SC 2.3.3 Animation from Interactions: https://w3c.github.io/wcag/understanding/animation-from-interactions.html

Could not read (blocked or failed): MDN View Transition API and MDN animation-timeline pages (not permitted this
session), web.dev "same-document view transitions are now Baseline" (robots disallowed), m3.material.io token page
(rate limited). Not verified today: `@starting-style` and `overlay` transition support versions, `scrollend` in Safari,
`overscroll-behavior` in Safari, the native class names in the App translation table.
