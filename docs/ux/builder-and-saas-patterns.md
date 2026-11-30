# Builder and SaaS patterns for NJS Studio demos

How Webflow, Framer, Notion, HubSpot, GoHighLevel, Linear and Atlassian design their editors, boards and flow
builders, and how to turn that into honest, phone-first demos on nathanjsong.com. The studio sells "we build this
for you", so every demo has to feel as capable as the real products while saying plainly that it is a demo.

Researched 2026-11-30. Pages audited at http://localhost:8765 at 390px and 320px (touch emulation), plus 1366px.

## Rules

1. **Every drag has a single-tap twin.** Any card, section or node that can be dragged can also be moved by
   tapping it and then a button: "Move up", "Move down", "Move to stage". Why: WCAG 2.2 SC 2.5.7 (Level AA)
   requires that "all functionality that uses a dragging movement for operation can be achieved by a single
   pointer without dragging". Its own examples are a sortable list with up and down controls next to each item
   and a kanban card picked and then moved with an arrow button. Apple's HIG says the same: "Offer alternative
   ways to accomplish drag-and-drop actions." Check: turn off the pointer drag handlers and finish every move
   with taps alone.

2. **Moving by menu names the item and where it goes.** The alternative is a "More" (three dots) button that
   opens a menu of results ("Move to top", "Move to Booked"). Each button's accessible name says what it acts
   on: `Move "Dana R." to Booked`. Atlassian: list one menu item per result, and use a small form in a dialog
   for a move that needs more input. GoHighLevel's pipeline list does this with "Move to position" plus a number
   field. Check: read the names in the accessibility tree. None should be just "Move".

3. **After a move, focus stays on the thing you moved.** Re-rendering a list must not drop focus to `<body>`.
   Why: Atlassian says focus goes back to the trigger. If the trigger is gone, pick the nearest sensible control.
   Check: focus a "Move down" button, press Enter, and assert `document.activeElement` is the same item's
   control at its new position. (The memorial builder fails this today. See the fixes below.)

4. **Every move is announced, old place and new.** One polite live region per widget says the item, where it
   came from and where it went: `Dana R. moved to Booked from New`. GitHub found that fast moves left stale
   announcements, so it debounced them by 100ms. Check: make three moves quickly and read the live region. It
   holds only the last one.

5. **Drag on touch uses Pointer Events, `touch-action` and a movement threshold, never HTML5 `draggable`
   alone.** Set `touch-action` on the handle only. Use `pan-y` where the page must still scroll and `none` only
   on a true canvas. Call `setPointerCapture`, and start the drag only after the pointer has moved a few pixels.
   Why: MDN says that without `touch-action` the browser takes the gesture and sends `pointercancel`. Canva's
   drawing tool runs a "touch slop check" to tell a deliberate gesture from an accidental one. Apple shows the
   drag image after "about three points". Whether `draggable="true"` works on iPhone Safari is unverified here,
   so do not rely on it. Check: a touch swipe across a card scrolls the page and leaves the card still.

6. **While dragging, show where it will land. After the drop, flash it.** Use a 2px insertion line for an
   order and a tinted background for a target zone. Leave the original at `opacity: .4`. Flash the dropped item
   for about 700ms. A drop on an invalid place springs back. Why: these are Atlassian's specs (2px line,
   original at 0.4, 700ms flash). Apple asks for "clear and continuous feedback throughout" and for a failed
   drop to move back to its source. Check: take screenshots mid-drag and 200ms after the drop.

7. **Undo is always one tap away and covers every change.** Keep a snapshot stack. Show Undo and Redo buttons
   that stay in reach while editing (sticky on phones), bind Cmd or Ctrl+Z and Shift+Z outside text fields, and
   put a toast with an Undo action after anything destructive. Why: Apple prefers undo after a drop. Android
   says a snackbar "automatically goes away after a short time", so the same action must also exist somewhere
   else. Check: delete, move and restyle something, then undo three times and compare the state to the start.

8. **Saving is visible and honest about where it saves.** If a demo keeps state in `localStorage`, say "Saved
   in this browser" in a status line next to Undo, with `role="status"`. Never say "Saved" if nothing is stored,
   and never suggest a server or an account. Why: visible status is a core usability heuristic (the NN/g page
   was rate-limited when this was written, so this is unverified here). GoHighLevel's own help tells users "Your
   custom order is saved automatically", which shows that admins expect to be told. Check: change something,
   reload, and confirm both the state and the label come back. Block storage and confirm the label changes to
   "Not saved".

9. **The preview is a fixed frame. Device switches scale it and never reflow the page.** Desktop and Phone
   toggles change the frame's inner width and use `transform: scale()` to fit. The outer box keeps its size.
   Why: Mary's no-shift rule. Webflow (Tablet 991px, Mobile 767px and 479px) and Framer preview breakpoints by
   changing canvas width, not the page. Check: the frame's box is identical before and after a toggle at 390,
   1000 and 1440.

10. **On phones an editor shows one pane at a time, with a bottom switch, and an edit never goes unseen.** Use
    three panes (Structure, Preview, Edit) behind a sticky bottom segmented control. After an edit made in the
    Edit pane, show what changed: a small live preview inside the pane, or a toast with "See it" that opens
    Preview scrolled to the section. Why: Notion's mobile editor has no slash menu or hover handles. Everything
    lives in a toolbar above the keyboard and behind a + button. Hover affordances do not exist on touch. Check:
    on a 390px phone, change a headline and confirm you can see the result without leaving the pane, or with
    one tap.

11. **Boards on phones show one column at a time.** A kanban at 390px is either a stage switch (segmented
    control or tabs with counts) over one column, or a horizontal scroll-snap row of columns about 85% wide, so
    the next column peeks in. Moving a card on a phone goes through "Move to" first. Dragging is a bonus. Check:
    no sideways page scroll at 320. Every stage can be reached with taps. The column count is visible.

12. **A record opens in a drawer, not a new page.** A contact or deal opens in a `<dialog>`: a side sheet from
    the right on wide screens and a bottom sheet on phones. Put quick actions at the top (note, email, call,
    task), then key fields, then a timeline. Why: HubSpot's record has a highlight area with "icons for note,
    email, call, task, and meeting", key properties, and an activities timeline. GoHighLevel's opportunity holds
    value, source, stage, owner and tags. Esc and the backdrop close it, and focus returns to the card. Check:
    open, press Esc, and assert focus is back on the card.

13. **A flow builder reads top to bottom, with a + on every connector.** The trigger goes first. Actions stack
    under it. Each line between steps has a + that opens a step picker. A branch splits into lanes side by side
    (wide) or nested, labelled groups (phone). A Draft / Live switch sits at top right, plus "Test with a
    made-up contact". Why: GoHighLevel's builder works this way: "Add New Trigger", "+ button in the workflow
    line(s)", Draft vs Publish at top right, "Test Workflow", Fit to Screen and zoom at bottom left. Check: at
    320 every node fits in the column with no sideways scroll, and the + targets are 44px.

14. **Empty states teach and offer the next step.** An empty column, an empty portal tab or a fresh canvas
    says what will appear there, how it gets filled, and has one button that fills it ("Add a made-up lead",
    "Load a sample flow"). Why: NN/g's three guidelines are to communicate system status, give learning cues,
    and give "direct pathways" to the key task. Check: clear each list in the demo. None of them goes blank.

15. **A theme picker changes a few tokens, never many.** Give the visitor a base colour, an accent and a
    contrast step. Everything else (borders, hover, muted text) is computed in CSS from those. Check contrast
    for every preset. Why: Linear replaced 98 variables per theme with three ("base color, accent color, and
    contrast") and moved to LCH because it is "perpetually uniform". The contrast variable gives high-contrast
    themes for free. Check: run a contrast script over every preset. Body text must reach 4.5:1.

16. **Every demo says it is a demo, next to the demo.** Put a one-line label inside the widget frame, not in a
    footnote: "A demo with made-up contacts. We build yours in GoHighLevel or the CRM you use." Why: the FTC's
    2013 guidance says a qualifying disclosure goes "as close as possible" to the claim and must be clear on
    every device. Its better path is to reword the claim so it needs no disclosure. Check: at 320 the label is
    visible in the same screen as the widget's first control.

17. **Show the real range, including the dull parts and the limits.** Demo data looks lived in (an overdue
    task, a lost deal with a reason, an empty tag). Placeholders that must come from the client look like
    placeholders: bracketed text, never filled-in stars, counts or quotes. Why: NN/g found that idealised end
    results read as "filler", that testimonials on a company's own site get "a healthy dose of skepticism", and
    that "typos, broken links, and other mistakes quickly degrade credibility". Check: search the demo output
    for star glyphs, percentages and names. Each one is either bracketed or labelled made up.

18. **Haptics mark results, not motion.** Through `haptic()` only: `tick` when a drag crosses into a new slot,
    `select` on a drop or a stage change, `done` on save, export or a successful test run, `warn` on delete or
    an invalid drop. Nothing on hover, on scroll or while the pointer moves inside a slot. Check: grep the widget
    for `navigator.vibrate` (none allowed) and count the `haptic(` calls per user action (at most one).

19. **The demo never fakes a backend.** No fake spinners, sync messages, sign-in walls or user counts. Say "Runs
    in your browser. Nothing is sent." Check: demo interactions make no network requests.

## Patterns

### 1. Sortable list with handle, arrows, Move-to menu, focus and announcement

```html
<ol class="sx-list" aria-label="Page sections" data-sx-list>
  <li class="sx-row" data-id="hero">
    <span class="sx-grip" aria-hidden="true"></span>
    <span class="sx-name">Hero</span>
    <span class="sx-acts">
      <button type="button" data-mv="-1" aria-label="Move Hero up"><svg class="i-up" aria-hidden="true"/></button>
      <button type="button" data-mv="1" aria-label="Move Hero down"><svg class="i-down" aria-hidden="true"/></button>
      <button type="button" data-del aria-label="Remove Hero"><svg class="i-x" aria-hidden="true"/></button>
    </span>
  </li>
</ol>
<p class="sr" role="status" aria-live="polite" data-sx-say></p>
```

```css
.sx-acts button{position:relative;width:32px;height:32px;border:0;border-radius:8px;background:none}
/* Grow the hit area to 44px without growing the look (Mary 2026-11-24): top and bottom only, plus a gap
   between neighbours so one tap cannot land on two buttons. */
.sx-acts{display:flex;gap:12px}
.sx-acts button::after{content:"";position:absolute;inset:-6px -6px}
.sx-acts button:focus-visible{outline:2px solid var(--signal);outline-offset:2px}
.sx-row.sx-flash{animation:sx-flash .7s cubic-bezier(.25,.1,.25,1)}
@keyframes sx-flash{from{background:color-mix(in srgb,var(--signal) 22%,transparent)}}
@media (prefers-reduced-motion:reduce){.sx-row.sx-flash{animation:none}}
```

The ::after here grows sideways only by the gap it sits in, and the row has no `overflow: hidden`, so it stays
inside Mary's rule.

```js
import { haptic } from '/assets/studio/haptics.js';
let sayT;
const say = (root, msg) => { clearTimeout(sayT); sayT = setTimeout(() => { root.querySelector('[data-sx-say]').textContent = msg; }, 100); };

export function move(root, state, i, d, render) {
  const j = i + d; if (j < 0 || j >= state.length) return;
  const [it] = state.splice(i, 1); state.splice(j, 0, it);
  render();                                            // rebuilds the <li>s
  const row = root.querySelector(`[data-id="${it.id}"]`);
  // Keep focus on the same control. At an end, fall back to the other arrow.
  (row.querySelector(`[data-mv="${d}"]:not(:disabled)`) || row.querySelector('[data-mv]:not(:disabled)'))?.focus();
  row.classList.remove('sx-flash'); void row.offsetWidth; row.classList.add('sx-flash');
  say(root, `${it.name} moved to position ${j + 1} of ${state.length}.`);
  haptic('select');
}
```

### 2. Pointer drag that coexists with page scroll

```css
.sx-grip{touch-action:none;cursor:grab;width:44px;align-self:stretch}  /* only the handle grabs */
.sx-row.sx-ghost{opacity:.4}
.sx-line{position:absolute;left:0;right:0;height:2px;background:var(--signal);transform:translateY(-1px);pointer-events:none}
```

```js
const SLOP = 6; // px before a press becomes a drag (Canva's "touch slop", Apple's ~3pt)
list.addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('.sx-grip'); if (!grip) return;
  const row = grip.closest('.sx-row'); const x0 = e.clientX, y0 = e.clientY; let on = false, slot = -1;
  grip.setPointerCapture(e.pointerId);
  const mv = (ev) => {
    if (!on && Math.hypot(ev.clientX - x0, ev.clientY - y0) < SLOP) return;
    if (!on) { on = true; row.classList.add('sx-ghost'); }
    const s = slotAt(ev.clientY);                       // index from row midpoints
    if (s !== slot) { slot = s; drawLine(s); haptic('tick'); }
  };
  const up = () => { grip.releasePointerCapture(e.pointerId); grip.removeEventListener('pointermove', mv);
    row.classList.remove('sx-ghost'); hideLine(); if (on && slot >= 0) dropAt(row, slot); };
  grip.addEventListener('pointermove', mv);
  grip.addEventListener('pointerup', up, { once: true });
  grip.addEventListener('pointercancel', up, { once: true });
});
```

`dropAt` calls `move()` from pattern 1, so focus, announcement, flash and undo are shared by drag and tap.

### 3. Kanban on a phone: stage switch plus Move to

```html
<div class="kb" data-kb>
  <div class="kb-stages" role="tablist" aria-label="Stages">
    <button role="tab" aria-selected="true" aria-controls="kb-new">New <b>4</b></button>
    <button role="tab" aria-selected="false" aria-controls="kb-booked" tabindex="-1">Booked <b>2</b></button>
  </div>
  <div class="kb-cols">
    <section class="kb-col" id="kb-new" role="tabpanel" aria-label="New"></section>
    <section class="kb-col" id="kb-booked" role="tabpanel" aria-label="Booked"></section>
  </div>
</div>
```

```css
.kb-cols{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:12px}
@media (max-width:760px){
  .kb-cols{grid-auto-columns:86%;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain}
  .kb-col{scroll-snap-align:start;min-height:420px}   /* fixed height: switching stages never moves the page */
}
@media (min-width:761px){.kb-stages{display:none}}
```

A stage tab scrolls the row with `scrollTo` (instant under reduced motion). Each card's "Move to" menu runs
`move()`, announces the move and keeps focus on that card's Move to button in its new column.

### 4. Contact drawer: one `<dialog>`, side sheet or bottom sheet

```css
.cd{margin:0 0 0 auto;height:100dvh;max-height:none;width:min(420px,100vw);border:0;padding:0;
    transform:translateX(100%);transition:transform .28s cubic-bezier(.2,.8,.2,1)}
.cd[open]{transform:none}
@starting-style{.cd[open]{transform:translateX(100%)}}
@media (max-width:760px){
  .cd{margin:auto 0 0;width:100vw;height:auto;max-height:88dvh;border-radius:20px 20px 0 0;transform:translateY(100%)}
  .cd[open]{transform:none}
  @starting-style{.cd[open]{transform:translateY(100%)}}
}
@media (prefers-reduced-motion:reduce){.cd{transition:none}}
.cd-acts{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}  /* Note, Text, Call, Task: 44px+ each */
```

Order inside: name and stage, quick actions, key fields, then the timeline, newest first. Open with
`showModal()`, and refocus the card on `close`. Without `@starting-style` support the sheet just appears.

### 5. Flow builder that works at 320px

```html
<ol class="fl" aria-label="Free week follow-up, draft">
  <li class="fl-n fl-trig"><b>When</b> a free-week form is sent</li>
  <li class="fl-add"><button type="button" aria-label="Add a step after the trigger">+</button></li>
  <li class="fl-n"><b>Send text</b> "Hi {first name}, your free week is booked…"</li>
  <li class="fl-add"><button type="button" aria-label="Add a step after Send text">+</button></li>
  <li class="fl-n fl-if"><b>If</b> they booked a class
    <ol class="fl-yes" aria-label="Yes"><li class="fl-n"><b>Tag</b> Trial booked</li></ol>
    <ol class="fl-no" aria-label="No"><li class="fl-n"><b>Wait</b> 1 day</li><li class="fl-n"><b>Send</b> reminder</li></ol>
  </li>
</ol>
```

```css
.fl-if{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
@media (max-width:520px){.fl-if{grid-template-columns:minmax(0,1fr)}}  /* lanes stack, each labelled */
.fl-add button{width:44px;height:44px;border-radius:50%}
```

"Run with a made-up contact" steps a highlight down the nodes, each showing a result line ("Waited 1 day"),
and ends with `haptic('done')`. Under reduced motion all results show at once.

### 6. Undo stack with toast, keys and an honest save label

```js
const hist = [], fut = []; const LIMIT = 50;
export function commit(state) { hist.push(JSON.stringify(state)); if (hist.length > LIMIT) hist.shift(); fut.length = 0; sync(); }
export function undo(state, apply) { if (!hist.length) return; fut.push(JSON.stringify(state)); apply(JSON.parse(hist.pop())); sync(); }
function sync() {
  undoBtn.disabled = !hist.length; redoBtn.disabled = !fut.length;
  let ok = true; try { localStorage.setItem(KEY, JSON.stringify(current())); } catch { ok = false; }
  saveLine.textContent = ok ? 'Saved in this browser' : 'Not saved: this browser blocks storage';
}
addEventListener('keydown', (e) => {
  if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.target.closest('input,textarea,[contenteditable]')) return;
  e.preventDefault(); (e.shiftKey ? redoBtn : undoBtn).click();
});
```

The delete toast has a 44px Undo, stays at least 6 seconds, pauses on hover or focus, and is never the only undo.

### 7. Theme picker on three tokens

```css
.th{--base:oklch(98% .01 20);--accent:oklch(62% .2 350);--k:1}  /* k: 1 normal, 1.6 high contrast */
.th{--ink:oklch(from var(--base) calc(l - .78 * var(--k)) c h);
    --line:oklch(from var(--base) calc(l - .1 * var(--k)) c h);
    --muted:oklch(from var(--base) calc(l - .5 * var(--k)) c h)}
```

Swatches are radio inputs. Picking one sets three custom properties on the preview root (no reflow). Ship hex
fallbacks per preset: relative colour syntax support versions were not verified here.

### 8. Demo label and "we build this" line

```html
<p class="demo-tag"><span class="demo-dot" aria-hidden="true"></span>
  Demo with made-up data. Runs in your browser. We build the real one in GoHighLevel or the tool you already use.</p>
```

Keep it inside the widget frame, at the top, at least 13px, and 4.5:1 against its background. Wording rules: the
software is named as theirs or a third party's ("in GoHighLevel", "in your Webflow account"). The studio's part
is a verb ("we set up", "we build", "we connect"). Never "our platform", "sign up", "log in" or "free trial".

## What to fix on nathanjsong.com

Found by loading the pages at 390px and 320px with touch emulation, then checking the scripts. Ranked by impact.

1. **`/funnels/memorial/builder`, Sections pane: the move and remove buttons are 28 by 28px with no grown hit
   area** (`.fb-o-act button` in `assets/studio/funnel-builder.css`), at 390, 320 and 1366. Remove sits right
   next to Move down. The default page audit missed this because the pane is hidden until "Sections" is tapped.
   Fix: pattern 1's sizing (32px look, 12px gap, ::after hit area). Audit every pane state, not only the default.
2. **Same page: a move drops focus to `<body>` and announces nothing.** `move()` in
   `assets/funnels/builder/app.js` calls `all()`, which rebuilds the outline, then `hap('tap')`. No toast, no live
   text. Tested: focus "Move Situation picker down", activate, and `document.activeElement` is `BODY`. Fix:
   refocus the moved row's same arrow and put "Situation picker moved to 3 of 7" in the existing `#fbToast` live
   region (pattern 1). Use `select`, not `tap`, for the haptic, because the page order changed.
3. **Same page, phone: drag uses HTML5 `draggable`.** Rows are `draggable="true"` with `dragstart` listeners.
   The arrows already satisfy WCAG 2.5.7, but the grip shows six dots that invite a drag that may not work on
   touch (iPhone behaviour unverified). Fix: pattern 2 on `.fb-grip`, or hide the grip on `(pointer: coarse)`
   until it works.
4. **Same page, Real reviews section: the placeholder shows five filled stars.** `render.js` draws
   `&#9733;` five times over "A real review from Google, shown with permission". The text is honestly a
   placeholder, but the stars put a perfect rating on a review that does not exist, and they ship in the
   downloaded page. Fix: drop the stars or render `[rating]` in the same `lp-need` style.
5. **Same page: it autosaves to `localStorage` but never says so.** `save()` writes on every change, and nothing
   on screen tells the visitor their page will still be there tomorrow. Fix: a status line beside Undo and Redo,
   "Saved in this browser" (pattern 6). That builds trust in a demo too.
6. **Same page, phone: Undo and Redo scroll away.** `.fb-bar` is not sticky, so halfway down the long Edit pane
   (brand fields, colours, fonts, section wording) undo is a long scroll back up. Fix: make `.fb-bar` sticky
   under the site header on phones, or put compact Undo and Redo into the `.fb-mtabs` bar.
7. **Same page, phone: an edit in the Edit pane is not seen.** Changing the business name or a colour on a
   phone shows nothing until you tap Preview. Desktop has a live preview beside the form. Fix: after a change,
   show a 96px live thumbnail strip at the top of the Edit pane (the same `srcdoc`, scaled), or a toast "Updated.
   See it" that opens Preview at that section (rule 10).
8. **`/build` and `/crew`: the toast's Undo button is 60 by 36px** (`#toast-undo` from `assets/studio/util.js`).
   It is the only undo for "Loaded the Premium starting set" and for agent adds. Fix: height 44px. Keep it up
   for at least 6 seconds and pause it on focus.
9. **`/build`: the "Shipped before in CoverCapy" proof links are 20px tall** (seven `a.proofl` at 390, two of
   them 40px at 320 because they wrap). Fix: Mary's top and bottom pseudo-element inset.
10. **`/build` looks like a long form, not a builder.** Eleven steps of chips and cards, and the only output is
    the plan bar at the bottom. Webflow and Framer feel capable because the canvas answers every choice. Fix: a
    small fixed-size "your site" wireframe in the plan sheet that gains a booking block, a portal tab or a
    review strip as features are picked, built from the same feature list. Mark it "A sketch, not your design".
11. **`/funnels`: the index is all static pictures.** Three cards with SVG thumbnails and buttons, with no
    interaction until you leave the page. Fix: make the first card's thumbnail a tappable mini demo (the three
    doors switch the headline and form length in place, in a fixed frame), and add a "Watch a lead go through"
    run using the CRM showcase another agent is building (`partials/studio/showcase/crm.html`).
12. **`/funnels`, gym card thumbnail: "Only a few spots left" is baked into the SVG.** In the live funnel it
    comes from an owner-set weekly cap (`WEEKLY_SPOTS` minus `BOOKED` in `funnels/gym-free-week/index.html`), so
    it can be honest. As a static thumbnail on a studio page it reads like the scarcity that Jay's rule 4 bans.
    Fix: change the chip to "Weekly offer clock" (the card's own chip name) or caption it "Set from the gym's
    real weekly cap".
13. **`/crew`: the agents are described, not shown working.** The agent cards and "Audit, build, go live, hand
    off" are text. Fix: one made-up run log in a fixed panel, like a HubSpot timeline (time, agent, what it did,
    an "Approve" button that the owner taps, then Undo). That shows "you approve anything it changes" instead of
    claiming it.
14. **`/funnels`: the card title link "Three doors to one CRM" is 29px tall at 390.** Fix: grow its hit area,
    or let the whole card thumbnail carry the same link.
15. **Low:** the builder's `window.fmHaptic` forwards to the one helper, which is fine. New widgets should import
    `haptic` from `/assets/studio/haptics.js` directly.

Keep: the builder's sticky three-pane phone switch (`.fb-mtabs`), keyboard undo that skips text fields, Share
link and Download, the `[Sample]` placeholders, and no sideways scroll on all four pages at 320 (the `.fb-tpls`
rail is a deliberate scroll-snap row).

## App translation

| Web pattern here | Native shell equivalent | Notes |
|---|---|---|
| Three-pane editor with sticky bottom switch | Tab bar or segmented control in the toolbar | Keep the same three names, so web and app teach the same model |
| `<dialog>` side sheet or bottom sheet | iOS sheet with medium and large detents. Android modal bottom sheet | The 88dvh cap maps to a large detent. Esc maps to swipe down |
| Move to menu | Context menu on long press (iOS), overflow menu (Android) | Apple calls menus the alternative to drag. Keep both |
| Pointer drag with slop | Native drag interaction. iPadOS adds items to an active drag (flocking) | Only the drop handler is shared. Keep `move()` as the single source |
| Toast with Undo | Snackbar with action (Android). iOS has shake to undo plus toolbar buttons | Android says snackbars vanish, so always keep a toolbar Undo |
| `haptic('tick' / 'select' / 'done' / 'warn')` | `window.njsNativeHaptic(kind)` maps to the platform's selection, impact and notification feedback | Already wired in `haptics.js`. Native kinds must keep the same meaning |
| "Saved in this browser" | "Saved on this device" | Name where the data lives |
| Live region announcements | Platform accessibility announcements | Write the strings once in the data layer |

Keep each demo's data and its `move` / `commit` / `undo` functions in DOM-free modules so an app view can call
them (the builder's `data.js` / `render.js` / `app.js` split is the model).

## Sources

All read 2026-11-30.

- W3C, Understanding SC 2.5.7 Dragging Movements (WCAG 2.2): https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements
- Atlassian Design System, Pragmatic drag and drop, design guidelines: https://atlassian.design/components/pragmatic-drag-and-drop/design-guidelines
- Atlassian Design System, Pragmatic drag and drop, accessibility guidelines: https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines/
- GitHub Blog, Exploring the challenges in creating an accessible sortable list: https://github.blog/engineering/user-experience/exploring-the-challenges-in-creating-an-accessible-sortable-list-drag-and-drop/
- Adobe React Aria, Taming the dragon: accessible drag and drop: https://react-aria.adobe.com/blog/drag-and-drop
- Apple Human Interface Guidelines, Drag and drop (change log to October 24, 2023): https://developer.apple.com/design/human-interface-guidelines/drag-and-drop.md
- Android Developers, Add an action to a message (Snackbar): https://developer.android.com/training/snackbar/action
- MDN, touch-action: https://developer.mozilla.org/Web/CSS/touch-action
- Canva Engineering Blog, Alex Gemberg, Behind the draw (March 14, 2024): https://www.canva.dev/blog/engineering/behind-the-draw/
- Notion Help, Writing and editing basics: https://Notion.com/help/writing-and-editing-basics
- HubSpot Knowledge Base, Work with records: https://knowledge.hubspot.com/records/work-with-records
- HighLevel Help, Editing opportunities: https://help.gohighlevel.com/support/solutions/articles/155000002001-editing-opportunities
- HighLevel Help, Reordering pipelines in opportunities: https://help.gohighlevel.com/support/solutions/articles/155000008080-reordering-pipelines-in-opportunities
- HighLevel Help, How to set up the Client Portal: https://help.gohighlevel.com/support/solutions/articles/155000000193
- Workflow builder walkthrough (a HighLevel help mirror on freshdesk, not help.gohighlevel.com): https://gohighlevelassist.freshdesk.com/support/solutions/articles/155000001254-workflow-builder-walkthrough
- Webflow Help, Preview mode: https://help.webflow.com/hc/en-us/articles/40881969908627
- Webflow Help, Breakpoints overview: https://help.webflow.com/hc/en-us/articles/33961260724243
- Framer Help, Previewing your site: https://www.framer.com/help/articles/how-to-preview-your-site/
- Linear, How we redesigned the Linear UI (March 28, 2024): https://linear.app/blog/how-we-redesigned-the-linear-ui
- Linear, Scaling the Linear sync engine (read, but it only introduces a video and gives no detail used here): https://linear.app/blog/scaling-the-linear-sync-engine
- Nielsen Norman Group, Kate Kaplan, Designing empty states in complex applications (September 19, 2021): https://nngroup.com/articles/empty-state-interface-design
- Nielsen Norman Group, Aurora Harley, Trustworthiness in web design: 4 credibility factors (May 8, 2016): https://nngroup.com/articles/trustworthy-design/
- FTC Business Blog, Lesley Fair, FTC reboots .com Disclosures (March 12, 2013): https://search.ftc.gov/business-guidance/blog/2013/03/ftc-reboots-com-disclosures-four-key-points-one-possible-way-bypass-issue-altogether

Could not read, so nothing above relies on them: the Canva Help Center pages on the mobile app and on adding
elements (both fetches failed at Canva's site), and NN/g "Visibility of system status" (rate limited). Unverified:
iPhone Safari support for HTML5 `draggable`, and browser version numbers for `@starting-style` and relative
colour syntax.
