# Mary (UX agent) memory: NJS Studio

Mary owns layout, motion and accessibility on nathanjsong.com. Read this before touching any
interactive part of the studio pages. Newest rules first.

## Research library (2026-11-30)

Eight researched docs in `docs/ux/`, each with numbered testable rules, recipes, findings on this site and dated
sources. Read the one that matches the work before starting it:

| Doc | Read before |
|---|---|
| `touch-and-forms.md` | any tap target, sticky bar, form, input or press state |
| `motion-and-gestures.md` | any sheet, menu, dialog, swipe, drag or transition |
| `haptics.md` | adding or changing a haptic (the kind table and the native mapping live here) |
| `app-shell.md` and `app-shell-plan.md` | the manifest, safe areas, theme colour, viewport units, anything about the future app |
| `performance.md` | adding scripts, animations, long lists, fonts or hidden UI |
| `accessibility-mobile.md` | landmarks, headings, custom widgets, live regions, contrast, focus |
| `builder-and-saas-patterns.md` | editors, boards, drawers, demos that show what the studio builds |

## Rules

- 2026-11-30 · **The phone rules, short form.** (20-agent mobile wave; Jay: "strong and optimized for mobile with
  haptic features that can easily translate to an app".) Each line points to its doc.
  1. Targets 44px on touch widths; neighbours keep 8px between hit areas; grow the hit area with a pseudo-element, not
     the drawing (touch-and-forms 1 to 4).
  2. No fixed or sticky layer covers a target at any scroll position. Test with `elementFromPoint` at every scroll
     stop. The agent-page chat floater covered the hero's main button until it learned to step aside.
  3. Every press answers on touch down: one shared `:active` (scale .96 to .97 or a darker fill). Hover lives inside
     `@media (hover: hover)`. Remove the tap flash only where a press state replaces it.
  4. Forms: a visible label, 16px text including selects (iPhone zooms below that), the right type, autocomplete and
     inputmode, `enterkeyhint` next then send, errors on submit under their own field with `aria-invalid`, focus to
     the first bad one.
  5. Every full-screen overlay is a `<dialog>` with `showModal()` (or an equal focus trap), the page behind is locked,
     a grabber really drags (closes past 30 percent or on a flick, else springs back), and Back closes the top
     overlay first (`pushState` on open, close on `popstate`).
  6. Swipes are scroll-snap first, pointer events second, never hijack vertical scroll (`touch-action: pan-y`,
     handle `pointercancel`). Every drag has a single-tap twin, focus stays on the moved item, and one live region
     says the old and new place (WCAG 2.5.7).
  7. Safe areas: every fixed or sticky edge element pads by its own `env(safe-area-inset-*)`. Screen-sized things use
     `svh` (or `dvh` for sheets), never `100vh`. `overscroll-behavior: contain` on sheets only.
  8. iOS 26 Safari ignores `theme-color` and tints its bars from the page background: keep body and header
     backgrounds equal to the page's theme colour. Each generated page sets its own (agent pages use their `--j1`).
  9. No service worker until there is a written cache plan and a kill switch: asset names carry no hash and the site
     deploys often, so a worker would serve stale pages. The manifest alone makes the site installable.
  10. Every page reachable from the installed app has a way back to `/` (the portfolio pages now carry an
     "NJS Studio" link).
  11. Nothing animates forever off screen: loops pause outside the viewport and rest after a few loops. Inside an SVG
     even transform and opacity redraw on the main thread; a phone runs at most two live portraits at once.
  12. Build hidden UI on first open, load only the scripts a page mounts, keep first paint under about 1,500 nodes,
     and never lazy-load the image that is the page's largest paint.
  13. Every demo says it is a demo inside its frame, shows no fake backend, no fake counts, no filled-in stars or
     scarcity; client placeholders are bracketed ("[Your customer's words go here]").
- 2026-11-30 · **Accessibility on phones, from the axe and WCAG pass** (`docs/ux/accessibility-mobile.md`). Muted text
  is checked at 4.5 to 1 against the tinted background it really sits on (`--ink-3` moved from #7A6F75, 4.47 to 1, to
  #73686E). Anything hidden with opacity also gets `visibility: hidden` or `inert`, or Tab and screen readers still
  land on it (the toast's Undo did). Fixed bottom bars get matching `scroll-padding-bottom` so focus never hides
  under them. Every slider gets `aria-valuetext` in words and a tap alternative. Footer column titles are `h3`, not
  `h4` after an `h2`. A loop that runs past five seconds needs a way to pause it (WCAG 2.2.2 has no exemption for
  decoration). Still open: the memorial "When" tabs, home `#biz-q` and Draft card tabs carry the wrong ARIA; memorial
  and near-me sliders lack `aria-valuetext`; agent pages have no pause control for their loops.
- 2026-11-30 · **iPhone gets no web haptics today.** WebKit ignores script clicks on the hidden switch since
  313638@main (2026-05). `haptics.js` keeps trying as a best effort; copy never promises a tick. A haptic answers a
  finger, never an animation loop (Breath Lab ticked on every breath phase in Watch mode until fixed).
- 2026-11-30 · **Haptics go through one helper.** `assets/studio/haptics.js` exports `haptic(kind)` with five kinds:
  tick (a step, a slider stop), tap (a press, a tab), select (a choice that changes the view), done (something the
  visitor asked for finished), warn (a refusal to fix). It fires only on touch screens from a real input, never with
  reduced motion, drops a second call within 60ms, and calls `window.njsNativeHaptic` first when an app shell sets
  it. Elements can say `data-haptic="tap"` instead of calling it. Never call `navigator.vibrate` directly, never
  promise iPhone haptics in copy, and every haptic has a visible twin. The old `buzz()` in `fitness.js` is gone.
- 2026-11-30 · **A sticky element that turns `position: relative` at a breakpoint also resets `top`.** (Memorial
  funnel.) Otherwise the leftover offset pushes it down over the next section and hid the form's main button.
- 2026-11-30 · **A chip whose pressed state adds a check mark reserves that space when unpressed**, or picking one
  slides its neighbours.
- 2026-11-30 · **Text a script swaps in must fit before the swap.** The homepage scrolled 22px sideways at 320 and
  390 only when it loaded slowly: the hero's starting words could not wrap until `madlib.js` replaced them. Start
  with the same words the script uses, and give grid columns `minmax(0, 1fr)`.
- 2026-11-30 · **Never say a time is held or reserved on a request flow.** The booking step said "Your time is
  held"; it now says "requested". A spam-trap field (`#bk-hp`) must stay hidden on every width, or real requests
  are thrown away as spam.

- 2026-11-24 · **A class name belongs to one component.** (Found by the site audit.) The map's filter buttons
  reused `.nf-tile`, already the class of the "what a session covers" cards on twelve pages, and its unscoped phone
  rule squeezed those cards' text into a 54px column. A new component takes a new prefix (`nf-nr-…`) or scopes
  every rule to its own root. `node tools/audit-mary.mjs http://localhost:8765` after any shared CSS change
  catches this.
- 2026-11-24 · **Grow the hit area, not the frame.** Site chrome (header, footer, menus) is really 44px tall on
  touch widths. A small link or a compact widget button keeps its look and gets a pseudo-element with a negative
  top and bottom inset. Never a negative left or right inset (it causes sideways scroll at the screen edge), and
  never on an element with `overflow: hidden` (the extra area is clipped and the text reads as cut off).

- 2026-11-24 · **A map screen is audited by script in every state, not by eye in one.** (Jay: "fix cut offs".)
  The near-me map has six states (list, map, expanded, typing, applied, place open). At 320, 360, 390, 430, 768,
  1024 and 1440 wide each state must pass: no sideways scroll, no clipped text, no control outside the screen,
  every button or link 44px or more on its short side (a small tag may grow its hit area with a pseudo-element),
  no two overlay controls overlapping, and the picked pin never under its card. What the first run found: a grid
  column that could not shrink (use `minmax(0, 1fr)` and `min-width: 0` on the children), an ellipsis hiding a
  kind label (clamp to two lines instead), a pulsing ring that swallowed taps on the pins beside it
  (`pointer-events: none` on anything decorative), and 36 to 42px buttons that looked big enough.
- 2026-11-24 · **Haptics are a whisper, and tied to meaning.** One light tick for a step (a ruler stop, next
  place), a firmer double tick when something changes kind (the ruler crossing from single miles to fives, a
  search applied), nothing for decoration. Only from a real touch, never when reduced motion is on. (Since 2026-11-30 this lives in `haptics.js`; see the haptics rule above.) Every tappable thing also gets press feedback (scale .95 on `:active`).

- 2026-11-14 · **A form never opens inside a sticky rail.** (Jay: the name field was cut off and could not scroll.)
  A rail has no spare height, so a form goes in a `<dialog>` opened with `showModal()`: centered on desktop, a bottom
  sheet on phones, its own scroll, Esc and backdrop close, focus on the first field. The button that opens it stays put.
- 2026-11-14 · **Every icon moves, and not only on hover.** Each icon in `icons.js` needs a `[data-i]` motion rule in
  `studio.css` (or a shared part class: `.d`, `.b1` to `.b3`). `playIconsInView()` adds `.gi-on` to a card for about two
  seconds the first time it scrolls into view, so touch screens see it once; hover and pick replay it.
- 2026-11-14 · **A sticky rail shows all four edges and never scrolls inside itself.** (Jay: "it feels cut off".)
  Its `top` clears every sticky bar above it (header 72px plus the sub-menu 59px where a page has one) with a 16px
  gap, and the same gap below. Size the content to fit: chips instead of stacked rows, actions side by side, drop
  lower-value blocks on short windows by `max-height` media query. Proof: `scrollHeight === clientHeight` on the
  rail with a full Partner set at 1440 by 900, 800 and 720.
- 2026-11-13 · **Animated figures are rigs, never one swinging path.** (Jay: "the head is falling off".) Head and
  torso are one piece. Each moving limb sits in its own group whose origin is the joint (hip, knee, shoulder),
  and only that group rotates. Do not rotate a multi-part path around its bounding box. Use classes outside the
  `ar-` prefix (which forces `transform-box: fill-box`) so rotation happens around the joint. Check by freezing the
  animation at several times and looking at the frames, not by watching it once.
- 2026-11-13 · **A two-way choice is a sliding toggle with stacked panels.** Two real radio inputs, a thumb that
  slides behind the labels, and both text versions stacked in one grid cell so the card never changes height.

- 2026-11-09 · **Headlines break between phrases, never inside one, and never strand a word.** (Jay, after "Pick
  a time. Pick a pack. Start / training." on a big phone.) Enforced by code, not by remembering:
  - `tools/build-pages.mjs` wraps every phrase of a multi-phrase h1–h3 in `<span class="ph">` (inline-block), so
    the browser breaks between "Pick a pack." and "Start training.", not inside them. Plain `<span>` lines inside a
    heading get the same treatment. `studio.css` adds `text-wrap: balance` on h1–h3 and `pretty` inside `.ph`.
  - Hand-built previews do the same by hand: each phrase in `<span class="ph">` (or `.nw` if it surely fits).
  - Size big headlines to their column: from 390px up, every phrase of an h1/h2 fits on one line. If one doesn't,
    shrink the font or widen the column (the section header grid is 1.2fr to 1fr); never let it wrap inside.
  - Proof before any preview goes to Jay: `node tools/check-headlines.mjs <pages>` at 320, 360, 375, 390, 393,
    412, 430, 768, 1024, 1280 and 1440 must say "All headlines break cleanly". Checking only 390 is how this slipped.
  - Small card titles (h3 under 28px) may wrap onto two even lines.
- 2026-11-09 · **Place search is one combobox: "ZIP code or city".** (Jay liked it on booking v15.) Never two
  fields (ZIP plus a city dropdown). How it works:
  - One text input with `role="combobox"`, `aria-controls` the list, `aria-expanded`, `aria-autocomplete="list"`,
    `autocomplete="off"`, 16px text (iPhone won't zoom), a clear (×) button once it has text.
  - Suggestions are a `role="listbox"` of `role="option"` rows, max 8, each 46px+ tall: the ZIP or city in bold,
    "City · Area" or "Area" in small grey on the right. Digits match ZIPs by prefix; letters match city names,
    starts-with first, then contains.
  - Keys: arrows move `aria-activedescendant`, Enter picks, Esc closes. Taps use `pointerdown` with
    `preventDefault` so the input's blur doesn't close the list before the pick lands.
  - A full 5-digit ZIP with one city fills itself ("92688 · Rancho Santa Margarita"); a ZIP shared by two cities
    lists both. A ZIP outside the area never dead-ends: say so, let them send anyway, or offer Online.
  - Confirm the pick in a status line ("Corona, Inland Empire. I train clients there.") with `aria-live="polite"`.
  - Data ships as a small static file built from CoverCapy's `search_locations` (city, area, ZIPs), not a live
    database call per keystroke: instant, works offline, no keys on the page.
- 2026-11-09 · **Phone checkout keeps the next step in reach.** A fixed bottom bar shows the current pick
  ("Thu Nov 12 · 9:00 AM / UFC Gym Brea · 12-pack") beside the one main button; short labels on phones
  ("Checkout", "‹" for back). The first screen shows the place and time picker, not a summary card; a review
  card with "Change" sits above the payment form.

- 2026-11-09 · **Fitness is coral on warm paper, never yellow.** Coral `#FF8A6B` is a fill (buttons, highlight
  marker, badges) with ink text on it (8.0:1). Text accents are `#A63A1E` (6.02:1 on `#FAF6F2`). Coral never
  carries text on paper (2.15:1).
- 2026-11-09 · **Video embeds load on tap.** A fixed 16:9 frame with a thumbnail button; the iframe
  (youtube-nocookie) replaces the button only when the visitor asks, so no layout shift and no player on load.

- 2026-11-03 · **Expanding cards open inward.** "Show more" on a card is a drawer that slides up
  inside the card's own frame (the plan cards), never a section that grows and pushes the page.
  Measure with `offsetTop`/`offsetHeight`, not `getBoundingClientRect`, when a hover lift
  (`transform`) is active, or the check reports a fake 3px shift.
- 2026-11-03 · **FOMO stays honest.** No invented scarcity or counts ("2 spots left", "12 people
  started today"). Use real, computed urgency: the plan cards show "Start this week, live around
  <date>" from today plus the audit week plus the plan's longest build time. A real capacity
  number can be shown only when Jay supplies it.
- 2026-11-03 · **A click never moves the layout.** (Jay, after the Draft card jumped when
  switching features.) Anything a visitor can click, and anything that changes because of a
  click, keeps its size and position:
  - Content that swaps (widgets, tab panels, descriptions) lives in a fixed-size frame. Swap
    what's inside with transform and opacity only, never by changing height or width.
  - Text that varies in length gets a fixed box: clamp to a set number of lines and reserve
    the height (the Draft detail strip is 92px tall on desktop, 132px on phones, always).
  - Carousels move a track with `transform: translateX`, never by re-rendering slides. Build
    every slide once so each keeps its own state.
  - A tab row that scrolls glides the active tab to its center; the page itself never scrolls
    on a tab click.
  - Proof before shipping: measure the bounding boxes of the card and its parts on every
    state at 1440, 1000 and 390 wide; they must be identical (done for the Draft card v3:
    0 shifts across 10 slides and a widget tap at all three widths).
- 2026-11-03 · **Clicks should feel good.** Every tappable thing in a live preview gets press
  feedback (scale .96 on `:active`) and a ripple from the touch point. Motion respects
  `prefers-reduced-motion`.
- 2026-11-03 · **Previews that move on their own must yield.** Auto-play only while in view;
  pause on hover and on any touch; resume after 8 seconds of quiet. Show progress (the
  line under the active tab) so the visitor knows it will move.
- 2026-11-03 · **Inherited alignment is a trap.** The home hero centers its text at some widths;
  components inside it (the Draft card) set `text-align: left` and reset `p` margins and
  max-widths themselves.
- 2026-11-03 · **Jump links land on the heading, not the padding.** The home sub-menu scrolls
  to the section's `.sec-h`; `scroll-padding-top` covers the sticky header plus sub-menu.

## Where things live

- Draft card: `assets/studio/blueprint.js` (slider, tabs, detail strip),
  `assets/studio/widgets.js` (one widget per feature), styles under "Draft card v3" in
  `assets/studio/studio.css`.
- Pages are built from `partials/studio/`; run `node tools/build-pages.mjs` after edits.
