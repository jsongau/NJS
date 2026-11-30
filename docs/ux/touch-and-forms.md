# Touch and forms on phones

How a thumb, a keyboard and a browser's own bars meet nathanjsong.com. Most visitors arrive on a phone from an ad
or a link, and the site's whole job is to get them to a booking or a plan request, so every missed tap, covered
button or zoomed form field costs a lead.

Written by research agent `ux-touch` on 2026-11-30. Findings come from loading the local site at 390 and 320 wide
with Playwright (touch and mobile emulation on) and from the sources listed at the end.

## Rules

Each rule: what to do, why, and how to check it. "Target" means anything you can tap: a link, button, field,
summary, or an element with a button, tab, option, radio or checkbox role.

1. **Every target is at least 44 by 44 CSS px on touch widths (under 1024px).** Why: Apple asks for a 44 by 44 pt
   hit region on every button; WCAG 2.5.5 (AAA) uses 44 by 44; Google asks for 48 by 48 dp (about 9 mm). The site
   already standardised on 44 (Mary's rule). Check: `node tools/audit-mary.mjs` (it measures the short side).

2. **Nothing interactive is under 24 by 24 unless a 24px circle on its centre touches no other target.** Why: that is
   the WCAG 2.2 AA floor (2.5.8), and it is the legal line, so it must never fail even where rule 1 is relaxed (an
   inline link in a sentence, a native control left at browser size). Check: the 24px circle test in the audit
   script under Patterns.

3. **Neighbouring targets keep 8px between their hit areas, or share one edge on purpose.** Why: Google and web.dev
   both ask for about 8px so a press on one does not land on the next. A segmented control (Light | Dark) may touch,
   because each half is already big and the pair reads as one control. Two separate things must not touch or
   overlap. Check: the crowd test in the audit script (gap under 8px where either side is under 44).

4. **Grow the hit area, not the drawing.** A small link keeps its look and gets an absolutely placed `::after` with a
   negative top and bottom inset (never left or right at a screen edge, never inside `overflow: hidden`). Why: the
   visual stays calm and the thumb still lands. Check: `document.elementFromPoint` 10px above and below the visible
   box returns the target.

5. **No fixed or sticky layer covers a target at any scroll position.** Why: a floating button that sits over the
   primary call to action takes the tap meant for the CTA. Check: scroll the page in 300px steps and test every
   target's box against every fixed layer's box (pattern P6). A page with a fixed bottom layer reserves its height
   as bottom padding so the last content can scroll clear of it.

6. **Bottom bars include the home indicator in their padding.** Use `padding-bottom: calc(Npx + env(safe-area-inset-bottom))`
   with `viewport-fit=cover` in the viewport meta (all pages have it). Why: on phones without a home button the
   system gesture area sits over the bottom edge; with `cover` the page draws under it, and only the inset keeps
   the button above it. Check: grep the bar's rule for `safe-area-inset-bottom`; in Safari's responsive mode with
   an iPhone profile, the button's lower edge clears the indicator.

7. **Full-height layers use `svh` or `dvh`, never `100vh`.** Why: `100vh` equals the large viewport, so on load
   (toolbars showing) it is too tall and its bottom edge, often the button, is off screen. `svh` is the height with
   the browser bars showing (safe for a sheet's `max-height`); `dvh` tracks the bars as they move. Supported from
   Chrome 108, Firefox 101, Safari 15.4. Check: grep for `100vh` in rules that apply under 1024px.

8. **One primary action per screen, and on phones it sits in the lower half or in a bottom bar.** Why: it is the
   easiest zone to reach whether the phone is held one-handed, cradled or with two hands (Hoober saw 49%, 36% and
   15% of 780 touching users). Hoober later asked readers to ignore his reach drawings (people touch the centre
   most, fastest and most accurately), so treat heatmaps as rough: main action centre to lower half, nothing
   destructive in the top left, never a design that only works one-handed. Check: the audit prints where each `.btn` sits as a percent of the first screen's height.

9. **Every field has a visible `<label>`; a placeholder is never the label.** Why: the placeholder vanishes the moment
   you type, leaving no name for the field; web.dev's form guide says to label every input with `<label>`. Check:
   `field.labels.length > 0` or a real `aria-labelledby` pointing at visible text.

10. **Fields carry the right `type`, `autocomplete` and, where `type` cannot, `inputmode`.**
    - Email: `type="email" autocomplete="email"`. Phone: `type="tel" autocomplete="tel"`. Name: one field,
      `autocomplete="name"` (or `given-name` when you ask for a first name only). Business: `organization`.
      ZIP: `inputmode="numeric" autocomplete="postal-code"`. City: `address-level2`. A one-time code:
      `inputmode="numeric" autocomplete="one-time-code"`.
    - `inputmode` changes only the keyboard and validates nothing; prefer the matching `type` when one exists.
    - `autocomplete="off"` only on search boxes, comboboxes with their own list, and honeypots. Valid tokens are how
      a page meets WCAG 1.3.5 (identify input purpose); a made-up value fails it.
    Why: the right keyboard and autofill save the most typing on a phone. Check: the field table the audit prints.

11. **Set `enterkeyhint` on every text field in a multi-field form.** `next` on all but the last, `send` (or `done`)
    on the last; `search` on search boxes. Why: the keyboard's Enter key then says what it will do; without it the
    browser guesses from `type`. Widely available across browsers since November 2021 (MDN Baseline). Check: the
    audit's `ekh` column. Pair it with a key handler that moves focus to the next field on Enter for `next`.

12. **Form text is at least 16px computed, including `<select>`.** Why: iOS WebKit zooms the page when a focused
    control's text is under 16px, and the page stays zoomed after the keyboard closes. Never fix this by blocking
    zoom (`maximum-scale=1`, `user-scalable=no`): MDN warns that disabling zoom fails people with low vision and that
    WCAG expects at least 2x scaling. Check: computed `font-size` of every `input, select, textarea` is 16 or more.

13. **Errors show on submit, not while typing; then they live next to the field.** On submit: stop, put a message in
    the field's own error line, set `aria-invalid="true"` and `aria-describedby` on the field, move focus to the
    first bad field, and fire `haptic('warn')`. Clear a field's error as soon as it becomes valid. Why: GOV.UK's
    validation pattern says to validate when the person tries to continue, not when they leave a field, because
    early errors punish slow typists. CSS can mirror this with `:user-invalid`, which only matches after the person
    has changed the field (all three engines since October 2023). Check: submit an empty form; the first bad field
    is focused, has `aria-invalid`, and its message is in the view above the keyboard.

14. **The keyboard never hides the field being typed into or its error.** Default mobile behaviour (Safari on iOS,
    Chrome on Android since 108) shrinks only the visual viewport, so `position: fixed` bars stay put and can be
    covered, and `vh` units do not change. Give fields `scroll-margin-block: 96px 120px` so `focus()` and the
    browser's own scroll-into-view leave room for the sticky header above and the bar below. Do not add
    `interactive-widget=resizes-content` site wide: it changes `vh` and moves fixed bars on Android only. Check:
    on a real phone, focus the last field of each form; field, label and error line are visible.

15. **A form opens in a `<dialog>` sheet with its own scroll, never inside a sticky rail.** (Mary, 2026-11-14.) On
    phones the sheet's `max-height` uses `svh`, its bottom padding includes the safe area, and the submit button is
    in the sheet's footer so it rides above the keyboard when the sheet scrolls. Check: open each dialog at 320 by
    568 and type in the last field.

16. **Hover only adds; it never holds content or meaning.** Wrap hover styles in `@media (hover: hover)` (or
    `(any-hover: hover)`), pair them with `:focus-visible`, and never hide something important behind hover
    (web.dev). Why: on a phone, a tap fires an emulated `mouseover` first; Apple documents that if that changes the
    content, the rest of the tap (`mousedown`, `mouseup`, `click`) is dropped and the person has to tap again, and
    the hover look sticks after the finger lifts. Check: count `:hover` rules outside a hover media query (the audit
    prints it; target 0 for new CSS).

17. **Every custom target has a press state.** `:active` gives `transform: scale(.96)` (or a darker fill) within
    100ms, and the button keeps its box. Why: Apple: without a press state a custom button feels unresponsive. Apple
    also notes iOS can send the emulated mouse events so fast that `:active` never shows, so add one empty
    `touchstart` listener on `document` (passive) in `main.js` to make `:active` apply on iOS (see the unverified
    note in Sources). Set `-webkit-tap-highlight-color: transparent` only on elements that do have their own press
    state. Check: count `:active` rules per stylesheet; every class used on a button has one.

18. **Haptics follow the press, not the request.** Call `haptic('tap')` on pointer up of a real press, `select` when a
    choice changes what is shown, `done` on a confirmed save, `warn` on a refused submit. Only through
    `assets/studio/haptics.js`. Never on scroll, hover or auto-play. Check: grep for `navigator.vibrate` outside
    `haptics.js` (must be zero).

19. **`touch-action: manipulation` on custom tap controls, `pan-y` on horizontal draggers.** Why: it removes the
    double-tap-to-zoom wait on that element without blocking pinch zoom on the page, and lets a sideways dragger
    keep vertical page scroll. Check: grep; never `touch-action: none` on anything larger than the control itself.

20. **Audit by script on every touched page at 320 and 390, then on one real iPhone and one Android phone.** Scripts
    catch sizes, spacing, fields and overlaps; only a device shows the keyboard, the home indicator and the bars
    collapsing. Check: run the audit script under Patterns plus `tools/audit-mary.mjs`; note the device check in
    the session doc.

## Patterns

### P1. Grow a small link's hit area

```css
/* A 20px-tall text link under a card keeps its look and gets a 44px hit band. */
.card .proofl { position: relative; display: block; }
.card .proofl::after { content: ''; position: absolute; inset: -12px 0; } /* top and bottom only */
/* And the card button above it must end where this band starts: no overlap. */
```

### P2. Bottom bar that clears the home indicator and never covers content

```css
.bar {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
  padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
}
.bar .btn { min-height: 48px; }
/* Reserve the bar's space so the footer can scroll clear of it. */
body:has(.bar) { padding-bottom: calc(72px + env(safe-area-inset-bottom)); }
```

A floating button (the agent chat) follows the same rule: `bottom: calc(12px + env(safe-area-inset-bottom))`, the
page reserves its height, and it hides while the primary CTA is on screen:

Tuck it with an `IntersectionObserver` on any element marked `data-keep-clear` (the hero CTA): while one is in
view, add a class that sets `transform: translateY(140%); opacity: 0`.

### P3. A phone-ready contact form

```html
<form id="call-form" novalidate>
  <div class="f">
    <label for="cf-name">Name</label>
    <input id="cf-name" name="name" autocomplete="name" autocapitalize="words"
           enterkeyhint="next" required aria-describedby="cf-name-e">
    <p class="f-err" id="cf-name-e"></p>
  </div>
  <div class="f">
    <label for="cf-email">Email</label>
    <input id="cf-email" name="email" type="email" autocomplete="email" autocapitalize="off"
           spellcheck="false" enterkeyhint="next" required aria-describedby="cf-email-e">
    <p class="f-err" id="cf-email-e"></p>
  </div>
  <div class="f">
    <label for="cf-phone">Phone (optional)</label>
    <input id="cf-phone" name="phone" type="tel" autocomplete="tel" enterkeyhint="next">
  </div>
  <div class="f">
    <label for="cf-zip">ZIP code</label>
    <input id="cf-zip" name="zip" inputmode="numeric" pattern="[0-9]{5}" maxlength="5"
           autocomplete="postal-code" enterkeyhint="send">
  </div>
  <button type="submit" class="btn">Send my request</button>
</form>
```

```css
.f input, .f select, .f textarea { font-size: 16px; min-height: 48px; scroll-margin-block: 96px 120px; }
.f-err { min-height: 1.3em; margin: 4px 0 0; color: var(--danger, #B42318); font-size: 14px; } /* reserved: no shift */
.f input[aria-invalid="true"] { border-color: var(--danger, #B42318); }
/* Optional, CSS only: style after the person has edited the field. */
.f input:user-invalid { border-color: var(--danger, #B42318); }
```

```js
import { haptic } from './haptics.js';
const form = document.getElementById('call-form');
// Enter on a "next" field moves on instead of submitting early.
form.addEventListener('keydown', (e) => {
  const t = e.target;
  if (e.key !== 'Enter' || t.enterKeyHint !== 'next' || t.tagName === 'TEXTAREA') return;
  e.preventDefault();
  const list = [...form.elements].filter((x) => x.matches('input:not([type=hidden]):not([tabindex="-1"]), select, textarea'));
  list[list.indexOf(t) + 1]?.focus();
});
const say = (el, msg) => {
  const box = document.getElementById(el.getAttribute('aria-describedby')?.split(' ')[0]);
  if (box) box.textContent = msg;
  msg ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
};
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') && e.target.checkValidity()) say(e.target, ''); });
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let first = null;
  for (const el of form.elements) {
    if (!el.willValidate) continue;
    const bad = !el.checkValidity();
    say(el, bad ? (el.validity.valueMissing ? 'Add this so I can reply.' : 'Check this one.') : '');
    if (bad && !first) first = el;
  }
  if (first) { haptic('warn'); first.focus(); return; }
  haptic('done');
  // send...
});
```

### P4. Hover that only adds, press that always shows

```css
.btn { transition: transform .12s, background-color .12s; touch-action: manipulation; }
.btn:active { transform: scale(.96); }
@media (hover: hover) {
  .btn:hover { background: var(--signal-hi); }
  .card:hover { transform: translateY(-2px); }
}
.btn:focus-visible { outline: 3px solid var(--iris); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .btn:active { transform: none; filter: brightness(.92); } }
```

```js
// main.js, once: lets :active apply on iOS Safari taps (see Sources, unverified).
document.addEventListener('touchstart', () => {}, { passive: true });
```

### P5. Keep a field above the keyboard where scroll-margin is not enough

Listen to `visualViewport` `resize` and `scroll`; the keyboard height is roughly
`innerHeight - (visualViewport.height + visualViewport.offsetTop)`. Move only a sheet's footer up by that amount
with `transform`. MDN warns this can flicker while scrolling, so use it only for a sheet footer, test on a device,
and try plain `scroll-margin` first.

### P6. The touch and forms audit (Playwright, no framework)

Run from the repo root with the local server up. It complements `tools/audit-mary.mjs` (which owns sideways
scroll, clipping and the 44px check) with 2.5.8 spacing, crowding, fields, fixed layers, hover and press counts,
and floater overlap. A copy that ran for this doc is at
`/tmp/claude-0/-home-claude/bde70b8b-1c5f-5aca-b29d-c856cd7fe914/scratchpad/fan20/ux-touch/audit.cjs`; if it is
worth keeping, the lead can move it to `tools/audit-touch.mjs`.

```js
// node audit-touch.cjs http://localhost:8765 / /build/ /fitness/book/
const { chromium } = require('playwright');
const [base, ...paths] = process.argv.slice(2);
const probe = () => {
  const vh = innerHeight, sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=option]';
  const shown = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.opacity !== '0'; };
  const T = [...document.querySelectorAll(sel)].filter((e) => !e.closest('[aria-hidden="true"],[inert],dialog:not([open])') && shown(e))
    .map((e) => ({ e, r: e.getBoundingClientRect(), inline: e.tagName === 'A' && getComputedStyle(e).display === 'inline' }));
  const out = { fail258: [], crowd: [], fields: [], hoverBare: 0, active: 0, under: [] };
  for (const a of T) if (!a.inline && Math.min(a.r.width, a.r.height) < 24) {           // WCAG 2.5.8 circle test
    const cx = a.r.left + a.r.width / 2, cy = a.r.top + a.r.height / 2;
    const hit = T.find((b) => b !== a && !b.e.contains(a.e) && !a.e.contains(b.e) &&
      Math.hypot(Math.max(b.r.left - cx, 0, cx - b.r.right), Math.max(b.r.top - cy, 0, cy - b.r.bottom)) < 12);
    if (hit) out.fail258.push(a.e.outerHTML.slice(0, 60));
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {             // under 8px apart
    const A = T[i], B = T[j]; if (A.inline || B.inline || A.e.contains(B.e) || B.e.contains(A.e)) continue;
    const g = Math.max(B.r.left - A.r.right, A.r.left - B.r.right, B.r.top - A.r.bottom, A.r.top - B.r.bottom);
    if (g < 8 && Math.min(A.r.width, A.r.height, B.r.width, B.r.height) < 44) out.crowd.push(`${A.e.className} | ${B.e.className} gap ${Math.round(g)}`);
  }
  for (const f of document.querySelectorAll('input:not([type=hidden]),select,textarea')) out.fields.push({
    name: f.name || f.id, type: f.type, ac: f.getAttribute('autocomplete'), im: f.getAttribute('inputmode'),
    ekh: f.getAttribute('enterkeyhint'), px: parseFloat(getComputedStyle(f).fontSize),
    label: f.labels?.length ? 'label' : f.getAttribute('aria-labelledby') ? 'labelledby' : f.placeholder ? 'PLACEHOLDER ONLY' : 'NONE' });
  const walk = (rules, guarded) => { for (const r of rules) {
    if (r.media) { walk(r.cssRules, guarded || /hover:\s*hover/.test(r.media.mediaText)); continue; }
    if (/:hover/.test(r.selectorText || '') && !guarded) out.hoverBare++;
    if (/:active/.test(r.selectorText || '')) out.active++;
  } };
  for (const s of document.styleSheets) try { walk(s.cssRules, false); } catch (e) {}
  return out;
};
const underFixed = async (page) => page.evaluate(async () => {                           // rule 5
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed');
  const hits = new Set();
  for (let y = 0; y < document.documentElement.scrollHeight; y += 300) {
    scrollTo(0, y); await new Promise((r) => setTimeout(r, 40));
    for (const f of fixed) { const F = f.getBoundingClientRect(); if (!F.width || F.top >= innerHeight) continue;
      for (const e of document.querySelectorAll('a[href],button,input,select')) { if (f.contains(e)) continue;
        const r = e.getBoundingClientRect();
        if (r.width && r.bottom > F.top && r.top < F.bottom && r.right > F.left && r.left < F.right) hits.add(`${f.className} covers "${e.textContent.trim().slice(0, 30)}"`); } }
  }
  return [...hits];
});
(async () => {
  const b = await chromium.launch();
  for (const p of paths) for (const [w, h] of [[390, 844], [320, 568]]) {
    const page = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    await page.goto(base + p, { waitUntil: 'load' }); await page.waitForTimeout(600);
    const r = await page.evaluate(probe); r.under = await underFixed(page);
    console.log(p, w, JSON.stringify(r, null, 1)); await page.close();
  }
  await b.close();
})();
```

A covered target is a failure when it is on the first screen, is the primary action, or cannot scroll clear.

## What to fix on nathanjsong.com

Measured 2026-11-30 on the local build at 390 by 844 and 320 by 568, touch and mobile emulation on. No page had
sideways scroll. Ranked by how much each one costs a visitor.

1. **`/agents/lead`: the chat floater covers the primary CTA on the first screen.** At 390 the "Add it and build my
   plan" button sits at y 780 to 828 and `.ac-fab` (228 by 62, `bottom: 12px`) sits over its right half:
   `elementFromPoint` on the button returns the floater. While scrolling, the same floater also covers "Undo" and the
   "Salon", "Clinic" and "Shop" sample buttons. `body` and `main` have 0 bottom padding, and `.ac` has no
   `safe-area-inset-bottom`, so on an iPhone it also sits closer to the home indicator than intended. Fix: P2 (tuck
   the floater while the hero CTA is on screen, reserve its height, add the safe-area inset). Applies to all nine
   agent pages since they share `agent.css`. Breaks rule 5 and rule 6.

2. **No form on the site sets `enterkeyhint`, and none moves to the next field on Enter.** Seen on the call dialog and
   plan form (home, `/build`), the booking form (`/fitness/book`: `bk-name`, `bk-email`, `bk-phone`, `bk-note`) and
   the memorial funnel (`p-email`, `p-name`, `p-phone`, `c-*`, `n-*`). On a phone the Enter key reads "return" or
   "go" and can submit a half-filled form. Fix: rule 11, P3. Cheap and site wide.

3. **`/funnels/memorial`: the two `<select>` fields (`#age`, `#sex`) render at 15px.** On iPhone that zooms the page
   when either is tapped and leaves it zoomed. Fix: 16px (rule 12). The same page's `#wName`, `#wSong` and `#wWho`
   have no label at all, only placeholders ("Your name", "Optional", "Optional, a name"), so once typed into, nothing
   says what they were for. Fix: visible labels (rule 9).

4. **Errors are announced in one shared line, not at the field.** The call dialog (`#call-err`, `role="alert"`), the
   plan form (`#form-err`) and the booking form (`#bk-msg`, `role="status"`) validate on submit and move focus to the
   bad field, which is right (GOV.UK). But the field never gets `aria-invalid` or `aria-describedby`, and the message
   sits in one line away from the field, so once the keyboard opens on the focused field the message is often out
   of view. Fix: P3 (per-field error line, reserved height so nothing shifts). Rule 13.

5. **Studio pages have almost no press states, and hover is never guarded.** `studio.css` has 3 `:active` rules (the
   range thumb, `.wg-btn`, widget tabs) and 138 `:hover` rules, none inside `@media (hover: hover)`; `agent.css` and
   `booker.css` have 0 `:active` rules. The main `.btn` (every "Book a 20-minute call" and "Build my plan first")
   has no press feedback, which Mary's own 2026-11-03 rule asks for, and its hover look sticks after a tap on
   iPhone (`.ac-fab:hover` stays lifted 2px, `.card:hover` stays lifted). Two hover rules reveal things:
   `.pl:hover .pl-spot` and `.pl:hover::before` go from opacity 0 to 1. Fitness CSS is better (18 `:active`, 52
   guarded hovers). Fix: P4 on the shared button and card classes first; wrap existing hovers in
   `@media (hover: hover)` file by file.

6. **Home: the "Shipped before in ..." links (`.card .proofl`) are 20px tall and overlap the card button above them
   by 4px.** Seven of them fail the WCAG 2.5.8 circle test against `.card-hit` at 390 (five at 320). A thumb aimed at
   the link can toggle the card instead, and the reverse. Fix: P1, and end `.card-hit` where the link's hit band
   starts (its `margin: -4px ...` causes the overlap). Rule 2, the only true WCAG AA failure found.

7. **Home hero: the two sentence pickers (`#slot-biz`, `#slot-plan`) are 25px tall at 390 and 20px at 320.** They pass
   2.5.8 through the inline exception, but they are the hero's main control. Grow each with a `::after` band to 44px
   (top and bottom only, rule 4). They sit 7 to 8px from each other at 320, so keep the bands from overlapping.

8. **`/funnels/memorial` first screen is all demo controls and no visitor action.** At 390 the first 685px are the
   Template chip (`.fm-cm-btn`, 102 by 28), the Light | Dark switch (32px tall halves), the three journey tabs and
   three toggles; the page's own first action is below the fold. As a template demo that is a choice, but the chip
   at 28px and the toggles under 44px break Mary's 44px rule, and the sticky `.fm-mbar` only appears later. Fix:
   44px chip and toggles; consider folding the demo controls into one "Template settings" sheet on phones so the
   funnel itself starts on screen one.

9. **Small check targets.** `/fitness/book`: the "This is my first session with ..." label (`#bk-first`) is 24px tall
   with an 18px box. `/funnels/memorial`: the cost list checkboxes are 16px with labels 36 to 42px tall, and the five
   range sliders (`#yrs`, `#rise`, `#bills`, `#saved`, `#estate`) are 28px tall. All pass 2.5.8 (spacing is fine) and
   fail the site's 44px rule. Fix: label `min-height: 44px` with the box centred; slider track box 44px tall with the
   visible track drawn inside.

10. **`/fitness` sub-menu links are 36px tall with 6px gaps** (`.subnav a`, "Your focus", "12-pack", "Why it works" and
    so on; the same row on agent pages). Grow to 44px or add the `::after` band; the gap then still reads as 6px but
    the hit areas meet edge to edge, which is fine for a scrolling tab row.

11. **Plan form: "Business name and city" uses `autocomplete="organization"`.** Autofill will put the business name
    only. Either split into business (`organization`) and city (`address-level2`) or keep one field and drop the
    token. Minor.

12. **What already works and should stay.** Every page has `viewport-fit=cover` and does not block zoom. The bottom
    bars on `/fitness` (`.nf-bar`), `/fitness/book` (`.bk .nav`), home (`.pbar`) and the memorial (`.fm-mbar`) all
    add `env(safe-area-inset-bottom)`, and `/fitness` reserves the bar's height (`body` padding 84px). Every text
    field is 16px or more except the two selects above. Email and phone fields use the right `type` and
    `autocomplete` everywhere; honeypots are `tabindex="-1"` inside an `aria-hidden` wrapper; the booking form
    sets `autocapitalize="off"` on email. The booking flow's primary button sits at 93 to 96% of the first screen,
    right in reach.

## App translation

- **Targets.** 44 CSS px maps to 44 pt on iOS; use 48 dp for new Android screens (Google's figure). Xcode's
  Accessibility Inspector and Android's Accessibility Scanner replace the 2.5.8 circle test.
- **Safe areas.** In a WebView with `viewport-fit=cover`, `env(safe-area-inset-*)` keeps working, so the bars need
  no change; a native toolbar or bottom app bar is placed above the home indicator by the system.
- **Keyboard.** iOS WKWebView behaves like Safari; on Android the activity's soft input mode decides. `scroll-margin`
  on fields works in browser, shell and app alike, so it is the fix to rely on.
- **Autofill and Enter key.** `autocomplete` tokens map to iOS `textContentType` (`name`, `emailAddress`,
  `telephoneNumber`, `postalCode`, `oneTimeCode`) and Android `autofillHints`; `enterkeyhint` maps to iOS
  `returnKeyType` and Android `imeOptions` (`next`, `send`, `done`, `search`). Exact web tokens make the port a
  lookup table.
- **Press and hover.** Native buttons press on touch down and have no hover, which rules 16 and 17 make the web do.
- **Haptics.** `haptics.js` calls `window.njsNativeHaptic(kind)` first. In Capacitor map `tick` and `tap` to a light
  impact, `select` to a selection change, `done` to a success notification, `warn` to a warning notification. One
  bridge function, no page changes.
- **Sheets.** The phone `<dialog>` sheet maps to an iOS sheet with detents or an Android modal bottom sheet, with the
  same field order and one primary action in the footer.

## Sources

All read on 2026-11-30 unless marked otherwise.

- W3C, Understanding SC 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- Apple Human Interface Guidelines, Buttons (44 by 44 pt hit region, press state): https://developer.apple.com/design/human-interface-guidelines/buttons.md
- Google, Android Accessibility Help, Touch target size (48 dp, 9 mm, 8 dp spacing): https://support.google.com/accessibility/android/answer/7101858
- web.dev, Accessible tap targets (48px, 8px, padding under `any-pointer: coarse`): https://web.dev/articles/accessible-tap-targets
- web.dev, Learn Design, Interaction (`hover`, `any-hover`, `pointer`, do not hide content behind hover): https://web.dev/learn/design/interaction
- MDN, `inputmode`: https://developer.mozilla.org/docs/Web/HTML/Reference/Global_attributes/inputmode
- MDN, `enterkeyhint`: https://developer.mozilla.org/en-us/docs/Web/html/reference/global_attributes/enterkeyhint
- MDN, `autocomplete` attribute (tokens, `section-`, WCAG 1.3.5, `off`): https://developer.mozilla.org/en-US/docs/Web/HTML/attributes/autocomplete
- MDN, `<meta name="viewport">` (`viewport-fit`, `interactive-widget`, zoom warning): https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Viewport_meta_element
- MDN, `env()` (safe-area insets, keyboard insets, fallback): https://developer.mozilla.org/en-US/docs/Web/CSS/env
- MDN, VisualViewport: https://developer.mozilla.org/docs/Web/API/VisualViewport
- Chrome for Developers, Prepare for viewport resize behavior changes coming to Chrome on Android (Chrome 108): https://developer.chrome.com/blog/viewport-resize-behavior
- web.dev, The large, small, and dynamic viewport units (Chrome 108, Firefox 101, Safari 15.4): https://web.dev/blog/viewport-units
- web.dev, The `:user-valid` and `:user-invalid` pseudo-classes: https://web.dev/articles/user-valid-and-user-invalid-pseudo-classes
- Chrome for Developers, Build a sign-up form that follows best practice: https://developer.chrome.com/docs/modern-web-guidance/guides/forms/autofill-sign-up-form
- GOV.UK Design System, Recover from validation errors: https://design-system.service.gov.uk/patterns/validation
- Apple, Safari Web Content Guide, Handling Events (tap event order, content change on `mousemove`, `:active` may not show): https://developer.apple.com/library/safari/documentation/appleapplications/reference/SafariWebContent/HandlingEvents/HandlingEvents.html
- WebKit blog, An HTML Switch Control (Safari 17.4): https://webkit.org/blog/15054/an-html-switch-control/
- Steven Hoober, How Do Users Really Hold Mobile Devices?, UXmatters, 2013, with the author's 2017 comment: https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- Roger Johansson, iOS WebKit browsers and auto-zooming form controls, 2012 (16px threshold): https://456bereastreet.com/archive/201212/ios_webkit_browsers_and_auto-zooming_form_controls

### Unverified

- **iPhone haptic from a switch flip.** `haptics.js` and Mary's memory say Safari 17.4 and later answers a click on a
  hidden `<input type="checkbox" switch>` with a system tick. The WebKit post that announces the switch does not
  mention haptics at all. Treat the iPhone path as unverified until it is felt on a device.
- **The empty `touchstart` listener that makes `:active` work on iOS.** Apple's guide says the active state may never
  show and points to a "Highlighting Elements" section I did not read. The listener trick is common practice, not
  confirmed from a primary source here.
- **The 16px zoom threshold** comes from a 2012 secondary source; it matches current behaviour widely reported, but I
  found no Apple document stating it.
- **Exact browser versions** for `inputmode`, `enterkeyhint`, `env()` and VisualViewport: MDN's pages gave Baseline
  dates (December 2021, November 2021, January 2020, August 2021) but the version tables did not load.
- **Firefox and `interactive-widget`:** not checked.
- Not fetched (the tool refused the first attempt and I did not retry): the W3C Understanding page for 2.5.5 and
  Material Design 3's own accessibility page. The 48 dp figure above comes from Google's Android help page instead.
- Keyboard covering was not reproduced: Playwright cannot raise an on-screen keyboard, so rule 14 needs a device check.
