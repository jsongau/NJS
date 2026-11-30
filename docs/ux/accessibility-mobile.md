# Accessibility on phones

Most visitors to nathanjsong.com arrive on a phone, and a phone screen reader (VoiceOver on iPhone, TalkBack on
Android) moves through a page by swipe, rotor and landmarks, not by mouse. This file is Mary's rulebook for making
every Studio and Fitness page work that way, with the real failures an automated pass found on 2026-11-30.

Status of sources: the WCAG 2.2 Understanding pages for 2.4.11, 2.5.8, 2.5.7, 1.4.10 and 2.2.2 were read on
2026-11-30. ARIA patterns, live region behaviour and screen reader gestures could not be fetched and are marked
unverified. See `## Sources`. Everything under "What to fix" was measured on the local site today.

## Rules

1. **Every page has one `main`, one banner `header`, one `contentinfo` footer, a labelled `nav` for each menu, and a
   skip link as the first focusable thing.**
   Why: the VoiceOver rotor "Landmarks" item and TalkBack's "Landmarks" reading control jump between these; a
   missing or doubled `main` breaks the fastest way around the page.
   Check: `document.querySelectorAll('main,[role=main]').length === 1`; every `nav` has `aria-label` when there is
   more than one; Tab once from the top and the skip link is visible and on top (`elementFromPoint` returns it).

2. **No content outside a landmark, and no landmark inside the wrong one.** A fixed bottom bar is an `aside` or a
   `section` with an accessible name, not a `div` with `aria-label` (a `div` with no role ignores `aria-label`). An
   `aside` is never nested inside `main` content cards; use a `div` or `section`.
   Why: swipe users who jump by landmark never reach orphan content; a nested `aside` reads as a page-level
   sidebar.
   Check: axe rules `region` and `landmark-complementary-is-top-level` report zero.

3. **Headings go down one level at a time, and the footer's column titles are not `h4` after an `h2`.**
   Why: "Headings" is the default rotor item on iPhone for web content and the most used way to skim with any
   screen reader; a jump from `h2` to `h4` makes the rotor list look like content is missing.
   Check: axe `heading-order` reports zero; list every visible heading and confirm no level increases by more
   than one.

4. **Text contrast is 4.5 to 1 against the real tinted background it sits on, not against white.** Large text
   (24px, or 18.66px bold) needs 3 to 1. Muted grey on a tinted paper is where this fails first.
   Why: WCAG 1.4.3. Phones are read outdoors with brightness turned down, so a 4.47 that "nearly passes" is a
   real loss.
   Check: axe `color-contrast`; for each token pair compute the ratio (script in Patterns). Any `--ink-3` change
   must be tested on `--bg`, `--surface` and `--surface-2`.

5. **Every control is at least 24 by 24 CSS px or has a 24px clear circle around it (WCAG 2.5.8 AA), and Mary's
   own floor is 44px on the short side.** Inline links inside a sentence are exempt. A small control grows its hit
   area with a pseudo-element, never its frame (see Mary's 2026-11-24 rule).
   Why: thumbs, tremor, and a phone held in one hand.
   Check: axe `target-size`; plus a script that lists every `a, button, input, [role]` whose short side is under
   44px and that has no positioned `::before`/`::after` with a negative inset.

6. **A focused element is never fully hidden by a sticky or fixed bar (WCAG 2.4.11 AA).** Every fixed bar at the
   bottom has a matching `scroll-padding-bottom` on `html`, and every sticky bar at the top a matching
   `scroll-padding-top`.
   Why: keyboard, switch control, and screen reader focus all scroll the focused element into view, and without
   scroll padding the browser happily parks it under the bar. The AA bar is "not entirely hidden"; partial cover
   only fails 2.4.12 (AAA), but W3C recommends no cover at all, and its sufficient technique is C43, CSS
   `scroll-padding`. For a bar the visitor can move, only its starting position counts.
   Check: for each focusable, call `el.focus()`, then test `elementFromPoint` at its corners and centre; none may be
   covered at all three points.

7. **Fixed and sticky chrome takes no more than about a quarter of the viewport height, also in landscape.**
   Under `(max-height: 500px)` sticky sub-menus and bottom bars become static or collapse to one slim row.
   Why: WCAG 1.4.10 Reflow asks that content still works at the equivalent of 256 CSS px tall for horizontally
   scrolling content, and a landscape phone is about 390px tall. The W3C Reflow page warns that sticky or fixed
   content "can make reading content difficult if not impossible" and suggests static positioning at small
   viewports or a way to turn it off. Bars that eat two thirds of a landscape phone leave a letterbox.
   Check: at 844 by 390, sum the heights of visible fixed and sticky elements wider than half the screen.

8. **No sideways scroll at 320 CSS px, and nothing clipped.** Two-dimensional content (the map, a wide table) may
   scroll inside its own box; the page itself never does.
   Why: WCAG 1.4.10 (320 CSS px is 1280px at 400 percent zoom).
   Check: `document.documentElement.scrollWidth <= 320` at a 320px viewport, plus `node tools/audit-mary.mjs`.

9. **Text can double without cutting off.** No fixed `height` with `overflow: hidden` on anything that holds text;
   use `min-height`, and line clamps only where the full text is reachable another way.
   Why: WCAG 1.4.4 Resize Text and 1.4.12 Text Spacing; iPhone users set larger text and use Safari's page zoom.
   Check: set `document.documentElement.style.fontSize = '200%'` and, separately, the 1.4.12 spacing bookmarklet
   values (line height 1.5, letter spacing 0.12em, word spacing 0.16em, paragraph spacing 2em); list elements
   whose `scrollHeight > clientHeight` with `overflow: hidden` (ignore `.sr` and `.sr-only` spans, which are clipped on
   purpose).

10. **Use the native element first.** `button`, `a href`, `input type="range"`, `input type="checkbox"`, `select`,
    `details`, `dialog`. A custom ARIA widget is only for what no native element can do.
    Why: native controls get the right VoiceOver and TalkBack gestures for free (swipe up or down to adjust a
    range, double tap to toggle). Custom `role="slider"` on iOS depends on Safari mapping the adjust gesture to
    key events, which has been unreliable over the years (unverified for Safari 26).
    Check: count `[role=slider]`, `[role=switch]`, `[role=tab]`; each needs a written reason in the component file.

11. **An ARIA role carries only the attributes it allows, and its required parts exist.** `role="tab"` uses
    `aria-selected`, never `aria-pressed`, and its `aria-controls` points at a real `role="tabpanel"`. A text input
    that opens suggestions has `role="combobox"` before it may use `aria-expanded`.
    Why: VoiceOver reads conflicting state ("selected, pressed") or drops it; axe rates these critical.
    Check: axe `aria-allowed-attr`, `aria-required-children`, `aria-valid-attr-value`; plus a script that confirms
    every tab's `aria-controls` resolves to an element.

12. **Every slider says what its number means.** A range input gets `aria-valuetext` in words ("15 years",
    "3 miles", "About 5 pages"), updated on each `input` event.
    Why: without it VoiceOver says "15, adjustable" and the visitor has to guess the unit.
    Check: `[...document.querySelectorAll('input[type=range],[role=slider]')].every(s => s.getAttribute('aria-valuetext'))`.

13. **Anything done by dragging can also be done by a single tap (WCAG 2.5.7 AA).** Sliders get a tap on the
    track or plus and minus buttons; reorder lists get Move up and Move down buttons; the map gets zoom buttons, a
    list view, and "Drop a pin" works by tap.
    Why: some people cannot hold and drag, and a screen reader's swipe gestures replace dragging entirely. W3C
    is explicit that keyboard support alone does not meet 2.5.7: the alternative must be tappable. Its own
    examples are a slider whose track jumps to the tapped point (or a number field beside it), map arrow
    buttons, and up and down buttons on a picked list item.
    Check: for each draggable thing, name the tap path in the component file and test it with touch emulation.

14. **Live regions are few, exist before they speak, and say short things.** One site announcer (`#sr-live`,
    `aria-live="polite"`) handles most messages; a component gets its own region only for a status the visitor
    is waiting for. Never mark a whole panel live. `role="alert"` only for errors.
    Why: a region added and filled in the same tick is not announced on iOS; nine regions on one page that all
    change when one control moves produce a stream of speech; VoiceOver can drop a polite message when focus
    moves at the same moment.
    Check: count `[aria-live],[role=status],[role=alert]` per page (target five or fewer besides form errors);
    turn on VoiceOver and move each control once, and write down what is spoken.

15. **Hidden things are hidden from everyone.** Anything at `opacity: 0` that is not on screen gets
    `visibility: hidden` (after its fade), `inert`, or `hidden`, so it leaves the tab order and the swipe order.
    Why: a screen reader swipe or a Tab lands on an invisible button and the visitor is lost.
    Check: Tab through the page; for each focused element, it and every ancestor must have opacity above 0.05.

16. **Motion that runs on its own for more than five seconds alongside other content can be paused, stopped or
    hidden (WCAG 2.2.2 A), and all of it stops under `prefers-reduced-motion: reduce`.**
    Why: reduced motion only helps people who know to set it. Looping portraits next to reading text distract
    everyone, and 2.2.2 is level A. The W3C page has no exemption for decoration: the only way out is motion
    that is essential to the activity, or motion that ends within five seconds.
    Check: with motion allowed, count running infinite animations in the viewport after eight seconds; if any,
    the page needs a visible pause control or the loop must end. With `reducedMotion: 'reduce'`, the count is zero.

17. **Focus is always visible and at least as clear as the default ring.** `:focus-visible` gets a 2px or wider
    outline with an offset, in a colour that passes 3 to 1 against both the control and the page.
    Why: WCAG 2.4.7; Bluetooth keyboards and switch control on phones use it.
    Check: Tab 60 times; every focused element has an outline or box-shadow, and no `outline: none` without a
    replacement.

18. **Form fields use 16px text or larger, a visible label, and the right `inputmode` and `autocomplete`.**
    Why: iPhone Safari zooms into any field under 16px; the right keyboard and autofill save typing.
    Check: computed `font-size >= 16` on every `input`, `select`, `textarea`; each has a `label` or
    `aria-labelledby`.

## Patterns

### Scroll padding that matches the bars

```css
/* studio.css: one place, matched to the real bar heights */
html { scroll-padding-top: 84px; scroll-padding-bottom: calc(var(--bar-h, 0px) + 16px); }
html:has(.nf-bar) { scroll-padding-bottom: 89px; }          /* 73px bar plus 16px */
html:has(.ac.ac-mini) { scroll-padding-bottom: 96px; }      /* agent chat floater */

/* Landscape phones: chrome stops following the page */
@media (max-height: 500px) {
  .subnav, .fm-controls { position: static; }
  .nf-bar, .fm-banner { position: static; }
  html { scroll-padding-top: 72px; scroll-padding-bottom: 16px; }
}
```

### A toast that is hidden from screen readers when it is gone

```css
.toast { visibility: hidden; transition: opacity var(--t-quick), transform var(--t-move) var(--ease-out),
         visibility 0s linear var(--t-move); }
.toast.show { visibility: visible; transition-delay: 0s; }
```

`visibility` waits until the fade ends, so the motion is unchanged, and the Undo button leaves the tab and swipe
order while the toast is away. The message itself is still spoken through `#sr-live`.

### Tabs that work with VoiceOver swipe and a keyboard

```html
<div role="tablist" aria-label="When">
  <button role="tab" id="t-d1" aria-selected="true" aria-controls="p-days" tabindex="0">First day</button>
  <button role="tab" id="t-d7" aria-selected="false" aria-controls="p-days" tabindex="-1">First week</button>
</div>
<div role="tabpanel" id="p-days" aria-labelledby="t-d1">...</div>
```

```js
// manual activation: arrows move focus, Enter or Space (or a tap, or a VoiceOver double tap) selects
export function mountTabs(list, onPick) {
  const tabs = [...list.querySelectorAll('[role=tab]')];
  const pick = t => {
    tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    document.getElementById(t.getAttribute('aria-controls'))?.setAttribute('aria-labelledby', t.id);
    onPick(t);
  };
  list.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) pick(t); });
  list.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement); if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault(); tabs[(n + tabs.length) % tabs.length].focus();
  });
}
```

Touch screen readers have no arrow keys: VoiceOver moves tab by tab with a swipe and selects with a double tap,
which fires `click`. That is why selection lives in the click handler and arrows only move focus. When a set of
buttons only filters one panel and is not a real tab set, drop the tab roles and use buttons with
`aria-pressed` instead. Pick one model; never both on the same element.

### A range with words, plus tap steps

```html
<label for="yrs">Years until it is needed</label>
<div class="rg">
  <button type="button" class="rg-step" data-step="-1" aria-label="One year less">-</button>
  <input type="range" id="yrs" min="1" max="30" value="15" aria-valuetext="15 years">
  <button type="button" class="rg-step" data-step="1" aria-label="One year more">+</button>
</div>
```

```css
.rg { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; gap: 8px; }
.rg input[type=range] { height: 44px; margin: 0; }          /* the whole row is the target */
.rg-step { min-height: 44px; border-radius: 12px; }
```

```js
import { haptic } from '/assets/studio/haptics.js';
export function mountRange(row, words = v => `${v} years`) {
  const r = row.querySelector('input[type=range]');
  const say = () => r.setAttribute('aria-valuetext', words(r.valueAsNumber));
  r.addEventListener('input', say);
  row.addEventListener('click', e => {
    const b = e.target.closest('[data-step]'); if (!b) return;
    if (+b.dataset.step > 0) r.stepUp(); else r.stepDown();
    r.dispatchEvent(new Event('input', { bubbles: true })); haptic('tick');
  });
  say();
}
```

The native range already answers VoiceOver's swipe up and down and TalkBack's adjust gesture; the buttons meet
2.5.7 for people who cannot drag and are easier to hit than the thumb.

### Toggles

Use `<button aria-pressed="false">` for a toggle that reads as a button ("Veteran family, toggle button, not
pressed") or `role="switch"` with `aria-checked` when it looks like a switch. Safari 17.4 and later also renders a
native `<input type="checkbox" switch>` (the haptic helper already relies on it). Whichever you pick, the visible
label is inside the control, and the state change is never colour alone: the thumb moves and the text says
"On" or "Off".

### Dials and rotary controls

A dial is a slider in disguise. Build it on a hidden-but-focusable native range (`opacity: 0` over the drawing,
full size, so taps and screen reader gestures hit it) and draw the dial from its value. Never make dragging in a
circle the only way to set it.

### Drag and drop

Every draggable list item carries two small buttons, Move up and Move down (44px targets), plus a polite
announcement through the site announcer: "Moved Reviews agent to position 2 of 5". The drag is the shortcut, the
buttons are the path.

### One announcer for the site

```js
// assets/studio/announce.js
let el;
export function announce(text) {
  el ||= document.getElementById('sr-live');
  if (!el) return;
  el.textContent = '';                       // clear so a repeat is spoken again
  setTimeout(() => { el.textContent = text; }, 60);
}
```

Debounce anything tied to a slider: speak once the value has rested for about 500ms, not on every step.

### Contrast check for token pairs

```js
const L = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255)
  .map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
// ratio('#7A6F75', '#FBF5F6') is 4.47, a fail. ratio('#73686E', '#FBF5F6') is 4.95, a pass.
```

### Audit script

The scripts used for this file live in the session scratch folder and can be copied into `tools/` if Jay wants
them kept: they load axe-core 4.10.2, run it at 390px with WCAG 2.2 AA tags, then add the checks axe cannot
do (focus covered by bars, reflow at 320, root font at 200 percent, landscape chrome height, loops after eight
seconds, reduced motion).

## What to fix on nathanjsong.com

Measured 2026-11-30 on http://localhost:8765 with axe-core 4.10.2 in Chromium (Playwright), at 390 by 844 with
touch, plus 320 by 640 and 844 by 390. Pages: `/`, `/agents/lead/`, `/agents/numbers/`, `/fitness/`,
`/fitness/guides/near-me/`, `/funnels/memorial/`. Ranked by impact.

### 1. Muted grey fails contrast on the pink paper (serious, sitewide on Studio pages)

`--ink-3: #7A6F75` on `--bg: #FBF5F6` is 4.47 to 1, and 4.18 on `--surface-2: #F7ECEF`. axe counted 64 failing
nodes on `/` (section kickers `.kick` in `#pricing` and `#build`, `.fine`, `#s-business .help`, `#ind-k`, `#sec-k`,
the "own" sector button) and 61 on `/funnels/memorial/` (`.fm-src` source lines and their links, the `em` hints
under each checklist label). Set in `assets/studio/studio.css` line 981 (pink palette) and
`assets/studio/funnel-memorial.css` line 4 (`--muted`), plus hard coded `#7A6F75` in `funnel-memorial.css` lines
245, 252, 424, 426 and in `funnel-builder.css`. Fix: `#73686E` passes on all three papers (4.95, 5.34 on white,
4.63 on `--surface-2`). One token change clears about 125 nodes.

### 2. Invisible Undo button in the tab and swipe order (serious, every page with the toast)

`.toast` hides with `opacity: 0` only. Its `#toast-undo` button stays focusable: on `/agents/lead/` Tab reached
"Undo" while its parent had opacity 0, and the hit test found the chat floater on top. A VoiceOver swipe reaches
it too. Fix: the `visibility` pattern above in `studio.css` line 463.

### 3. Wrong ARIA on tabs and the business search (critical by axe)

- `/funnels/memorial/`: the "When" tabs (`.fm-days-tabs`, First day, First week, First month) are `role="tab"`
  with `aria-pressed` and no `aria-controls` or tab panel. Remove `aria-pressed`, add the panel.
- `/`: `#biz-q` (business search) has `aria-expanded` and `aria-controls` but no `role="combobox"`, so the
  state is invalid. Add the role (Mary's combobox rule of 2026-11-09 already says this).
- `/`: the nine Draft card tabs (`.bp-tabs`, `data-f="site"` and so on) have no `aria-controls`; point them at
  the widget frame `#bp-wg` with `role="tabpanel"`.

### 4. Fixed bars cover focus and eat landscape phones

- `/fitness/`: no `scroll-padding-bottom` anywhere on the site. With the 73px `.nf-bar` ("The 12-pack, Start")
  at the bottom, focusing the fourth "See the plan" link (`a.nf-flink`) left it under the bar (link at y 779,
  bar from 771). Fails 2.4.11 for programmatic and screen reader focus. Tab in Chromium scrolled it clear, so
  the failure depends on how focus moves.
- `/agents/lead/`: the chat floater `.ac.ac-mini` (62px square at the bottom right) overlaps "Clear my answers"
  (`.axd-lead-reset`) when that button sits at the bottom of the screen. Partial cover, so a 2.4.12 (AAA) issue,
  but cheap to fix with the same scroll padding.
- Landscape 844 by 390: `/funnels/memorial/` sticky `.fm-controls` (124px) plus `.fm-banner` (64px) plus the
  60px header cover 67 percent of the screen; `/fitness/` covers 49 percent (header, `.subnav`, `.nf-bar`);
  `/` covers 34 percent (header plus the `.tb` bottom bar). Fix with the `max-height: 500px` block above.
- The `.nf-bar` is a `div` with `aria-label="Quick start"`, which no screen reader reads, and axe reports it as
  content outside every landmark. Make it `<aside aria-label="Quick start">`.

### 5. Sliders that read bare numbers

`/funnels/memorial/` ranges `#yrs`, `#rise`, `#bills`, `#saved`, `#estate` have labels but no `aria-valuetext`, so
VoiceOver says "15" with no unit. They are also 28px tall (passes 2.5.8, fails Mary's 44px). On
`/fitness/guides/near-me/` the distance range (`[data-nr-dist]`) has no `aria-valuetext` either ("3" instead of
"3 miles"). The home `#pages` range does this right ("About 5 pages, A few pages") and is the model.

### 6. Small targets

- `/`: seven "Shipped before in ..." links (`.proofl`) are 252 by 20px with neighbours closer than 24px: real
  2.5.8 failures by axe. The `.bt-url` links ("zodianimal.com" and others) are 14px tall. The "Search again"
  widget button (`.wg-btn`, 23px) is the known exception in CLAUDE.md. `.pl-x` close buttons are 38px.
- `/fitness/guides/near-me/`: the ruler number buttons (`.nf-nr-ruler-nums .turn`, "5 miles" and so on) are 20px
  wide; the gym name links in the main list are 23px tall. The "Drop a pin" button (`[data-nr-drop]`) was
  partly covered at load, leaving a 13px strip (axe `target-size`).
- `/funnels/memorial/`: checklist checkboxes are 16px, but their labels are 42px tall and clickable; raise the
  label to 44px.

### 7. Heading order breaks the rotor

Every page jumps from `h2` to `h4` in the footer (column titles "Studio", "Train"). `/` also jumps from `h1` to
`h4` ("Train hard in Brea") and has `#bp-head` out of order. Make the footer titles `h2` (they start a new part
of the page) or plain text in a labelled `nav`.

### 8. Low contrast "made up" label on the Lead page

`/agents/lead/` `.axd-lead-made` ("A made-up dance studio...") inside `.axd-lead-map` is `#9EBBB6` on white,
2.05 to 1. This is the honesty label, so it must be readable: use the theme's `--signal-ink` or `--ink-2`
inside light panels.

### 9. Landmark nesting on the Numbers page

`/agents/numbers/` `.axd-numbers-list` is an `aside` inside `main` content; axe flags it. Make it a `div` or a
`section` with a heading.

### 10. Text at double size

Body text is set as `17px` on `body`, so a root font size change does not reach most text. With the root at 200
percent: on `/` the call time buttons ("7:00 AM" to "7:30 PM") and the "A site that ranks" option clip their
text; on `/fitness/guides/near-me/` "Sort by" and the list rows (`li.nf-nr-row`) clip; on `/funnels/memorial/` the
"Light" and "Dark" toggle labels (`.fm-tl-l`) clip. (Clipped `.sr` spans were ignored as intended.) Safari page
zoom scales everything and reflow at 320px passed, so this is a robustness issue rather than a proven 1.4.4
failure. Fix the fixed heights now; moving `body` to `rem` is a sitewide change for Jay to approve.

### 11. Loops with no pause control

With motion allowed, after eight seconds `/agents/lead/` had 29 infinite animations in view (the hero
portrait), `/fitness/` 8, `/funnels/memorial/` 19 running with 8 in view. No page has a pause control. Under
reduced motion every page drops to zero infinite animations (`/` 16 to 0, `/agents/lead/` 29 to 0,
`/agents/numbers/` 47 to 0, `/fitness/` 32 to 0, near-me 23 to 0, memorial 19 to 0), which is good. To meet 2.2.2
for everyone else, either end each loop after a few cycles (play once on view, replay on tap, as the icon rule
already does) or add one "Pause motion" button in the header that sets a class read by every portrait.

### 12. Many live regions per page

`/agents/numbers/` has 10 live regions, `/agents/lead/` 9, `/funnels/memorial/` 9 (including `#costTotal`,
`#prem`, `#benList` which change together when one slider moves). Test with VoiceOver; where two regions change
from one action, keep one and route the other through `#sr-live`.

### What passed

All six pages: one `main`, banner and contentinfo present, `lang="en"`, one `h1`, a skip link that shows on top
when focused, no sideways scroll at 320px, no clipped text at 320px, every focused element had a visible
outline or shadow on `/` across 60 Tab stops, and no `aria-hidden` region contained a focusable element.
`/agents/lead/` and `/agents/numbers/` had no target-size findings at all.

## App translation

How these rules carry into a native shell (a WKWebView or Android WebView wrapper, or a later native rebuild):

- **Landmarks and headings become accessibility traits.** In SwiftUI a section title takes
  `.accessibilityAddTraits(.isHeader)`, which puts it in the VoiceOver rotor's Headings list exactly as an `h2`
  does; in Jetpack Compose it is `Modifier.semantics { heading() }`. Keep the same heading outline as the web
  page so a visitor who learned the site knows the app.
- **Native controls first, again.** A web range becomes `Slider` (SwiftUI) or `Slider` (Compose), both adjustable
  by VoiceOver swipe and TalkBack gestures with no extra work; give each an accessibility value in words
  (`.accessibilityValue("15 years")`, `stateDescription = "15 years"`). Tabs become a segmented `Picker` or a
  `TabRow`.
- **Toggles** become `Toggle` and `Switch`, which carry the system switch haptic. Our `haptic('select')` call maps
  to `UISelectionFeedbackGenerator` on iOS and `HapticFeedbackConstants.CLOCK_TICK` style constants on Android;
  keep the web helper as the single place that decides the kind so the shell can swap the implementation.
- **Announcements** (`#sr-live`) become `AccessibilityNotification.Announcement` on iOS 17 and later and
  `View.announceForAccessibility` on Android (marked deprecated in newer Android versions in favour of live
  region semantics: unverified which API level). Keep the one-announcer rule.
- **Target size** in apps is larger than WCAG: Apple's Human Interface Guidelines ask for 44 by 44 points and
  Material asks for 48 by 48 dp. Mary's 44px web floor is the bridge; a native rebuild moves to 48dp on Android.
- **Text size** in apps follows Dynamic Type (iOS) and font scale (Android) automatically if fonts are set with
  text styles or `sp`. The web equivalent is `rem` units. Fixed heights that clip at 200 percent on the web
  will clip in the app too.
- **Safe areas and bars.** The scroll padding rule becomes `safeAreaInset` and `contentPadding` in lists so the
  focused row never sits under a tab bar; the landscape rule becomes hiding the tab bar or using a compact
  toolbar when vertical size class is compact.
- **Reduced motion** becomes `UIAccessibility.isReduceMotionEnabled` (`@Environment(\.accessibilityReduceMotion)`)
  and Android's animator duration scale; the web's `calm` flag passed to `mount()` should be read from one place
  so a shell can set it from the system value.

## Sources

Read on 2026-11-30:

- WCAG 2.2 Understanding 2.4.11 Focus Not Obscured (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html (read 2026-11-30)
- WCAG 2.2 Understanding 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (read 2026-11-30)
- WCAG 2.2 Understanding 2.5.7 Dragging Movements: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements (read 2026-11-30)
- WCAG 2.2 Understanding 1.4.10 Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow (read 2026-11-30)
- WCAG 2.2 Understanding 2.2.2 Pause, Stop, Hide: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide (read 2026-11-30)
- axe-core 4.10.2, npm package, installed and run 2026-11-30 (rule ids and results above come from running it)

Tried and blocked on 2026-11-30 (not read): https://www.w3.org/WAI/ARIA/apg/patterns/tabs/,
https://www.w3.org/WAI/ARIA/apg/patterns/slider/,
https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions.

Unverified, stated from the author's knowledge and to be checked before relying on them: the WAI-ARIA Authoring
Practices tab and slider patterns, Apple's VoiceOver rotor documentation, Android's TalkBack reading controls,
the Safari 17.4 `switch` attribute, the iOS behaviour of custom `role="slider"`, the rule that a live region must
exist before it is filled, the 1.4.3 and 1.4.12 thresholds (standard WCAG values, not re-read today), Apple's 44pt
and Material's 48dp targets, and the native API names in App translation.
