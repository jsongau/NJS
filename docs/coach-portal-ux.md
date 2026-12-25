# Coach portal: Mary's UX audit and upgrade list

Audited 2026-12-22 to 2026-12-25. Subject: `njs-preview/portal-v4.html` (demo data, one file).
Nothing in the prototype was edited. This is the list to build from.

How it was measured: Playwright, Chromium, at 390x844 (scale 2, touch), 360x740 (scale 2, touch) and 1280x860,
plus spot checks at 320x568, 844x390 landscape, reduced motion and dark scheme. 190 screenshots and the raw
numbers are in `njs-preview/mary/` (`audit.json`). The scripts are `mary-shoot.js` and `mary-extra.js` (kept
outside the repo). Real touch swipes were sent through the browser's touch input, not faked with a mouse.
Every number in section B was measured, not estimated. Not tested: a real iPhone, VoiceOver, and a 101 MB file
(the test tool caps injected files at 50 MB, so the too-big message was read from code only).

Binding rules used: `docs/MARY-MEMORY.md`, `docs/ux/*.md`, `docs/coach-portal.md` rules 1 to 11.

---

## A. Verdict

1. **Strong:** the core loop is right and it feels good. One tap checks off with no layout shift (0px measured at
   all three widths), undo is always offered, feedback from Nathan sits on Today, and focus mode makes the phone a
   tool you train with instead of a list you tick.
2. **Strong:** the look is warm and its own. Animal avatars, the walking trail, coral on paper. No sideways scroll
   at 320, 360, 390 or 1280. Reduced motion already stops all 23 looping animations and the confetti.
3. **Weakest:** the Week grid is broken on a phone. A scroll swipe that starts on the grid deletes a block or
   paints a new one, and the page does not scroll (measured). Only 3.5 of 7 days fit. This is the one P0 area.
4. **Weak:** none of the full-screen layers is a real dialog. Focus mode, the celebration and sign-in leave 35 to 40
   controls behind them reachable by keyboard, Back leaves the page mid-round, and focus is lost on close.
5. **Weak:** Today tries to be the whole product. It is 3,018px tall (3.6 screens at 390x844), the first Start button
   is below the fold, and the coach gets a client's tab bar with screens that say "Send to Nathan".

---

## B. Measured defects

Severity: **P0** blocks use. **P1** hurts. **P2** polish. "All" means 360, 390 and 1280.

### P0

| # | Screen | Element | Measured | Fix |
|---|---|---|---|---|
| 1 | Week, phone | `.col` (`touch-action: none`), handler `wk.addEventListener('pointerdown')` | A 250px upward swipe starting on a block: `scrollY` stayed 0 and the block was deleted ("Removed busy, Tue 9 AM"). Blocks 9 before, 8 after. The trapped area is 51% of the screen at 390 and 57% at 360. | Columns get `touch-action: pan-y`. Never act on `pointerdown`. Painting starts only after a 350ms press-and-hold with under 10px of travel (then `setPointerCapture`, `haptic('select')`, ghost appears). A plain tap on empty space opens the Add block sheet (see C). A plain tap on a block opens its sheet with Edit and Remove. Handle `pointercancel` (remove the ghost, no block). Mouse keeps click-drag. |
| 2 | Week, phone | `.wk` (`min-width: 640px`) inside `.wk-wrap` | Grid is 640px in a 340px frame at 390 (300px hidden) and in 310px at 360 (330px hidden). A 200px sideways swipe on the grid moved `scrollLeft` 0 to 0. Thu to Sun cannot be reached from the grid body. | Phone shows one day at a time: a 7-day strip on top (each day a 44px button with its homework dots), then one full-width day column. Swipe left or right changes day (scroll-snap, `touch-action: pan-y` stays). From 700px wide, show all 7 columns as now. No horizontal scroller on phones. |
| 3 | Week, all | `.blk` buttons | Tap deletes at once, on touch down. 2 of 9 blocks are under 44px tall (28px, and 43px for a new 90-minute block). Text is clipped: `scrollHeight` 44 in a 28px box, 70 in 43. | Tap opens the block sheet (kind, start, end, note, Remove). Blocks under 44px tall get a `::after` hit area with `inset: -8px 0` (top and bottom only). Short blocks show the name only; the time moves to the sheet and the `aria-label`. |
| 4 | Sign-in step 3, 360 | `.gate-card` on `[data-step-pick]`, `.avs` (`repeat(4, 1fr)`) | Card runs from x=41 to x=375 in a 360px viewport. 15px of the card, the Panda and Frog tiles and the Start button are cut off the right edge. No sideways scroll, so it cannot be reached. | `.avs { grid-template-columns: repeat(4, minmax(0, 1fr)); }` and `.av-pick { min-width: 0; }`. Avatar inside: `width: 100%; max-width: 64px; height: auto`. Also `.gate-card { min-width: 0 }`. Retest at 320. |
| 5 | Focus mode, rep counter | `[data-fo-skip]` | Has the `hidden` attribute but computes `display: flex` (`.btn { display: inline-flex }` wins), 122px wide, visible on push-ups. Tapping it on a fresh load throws `Cannot read properties of undefined (reading 'length')`. After a timed workout it can log the wrong homework's segments. | `[hidden] { display: none !important; }` at the top of the sheet. In `nextSeg()`, return early when `!F.timed`. |

### P1

| # | Screen | Element | Measured | Fix |
|---|---|---|---|---|
| 6 | Focus mode | `.focus[data-focus]` | It is a `div`, `:modal` false. 40 controls behind it stay focusable (35 at 1280). First Tab from the open timer went to the hidden Undo, then the ribbon, then Today's cards: 9 of 9 stops outside. Page behind still scrolls. `history.length` unchanged, so Back leaves the portal mid-round. On close, focus is lost to `body`. | Make it `<dialog>` with `showModal()`. `pushState` on open, close on `popstate`. On close, return focus to the Start button that opened it. `body { overflow: hidden }` while open. Rule: MARY phone rule 5. |
| 7 | Celebration, sign-in | `.cele`, `.gate` | Same: both are `div`s, 40 controls reachable behind. The celebration opens with the "done" toast still showing under it. | Both become `<dialog>`. Clear the toast before the celebration opens. |
| 8 | Focus mode, landscape and 320 | `.focus` (`align-content: center`, no overflow rule) | At 844x390 content needs 518px in 390px. Top of content sits at y=-115: the kicker, title and half the cue are cut off and cannot be scrolled to. At 320x568 it needs 579px in 568px. | `overflow-y: auto; overscroll-behavior: contain; align-content: safe center; height: 100dvh`. Under 620px tall: hide `.fo-demo` and `.fo-d`, ring becomes `min(46dvh, 260px)`. Landscape: two columns (text left, ring right). |
| 9 | Focus mode, rep counter | `[data-fo-tap]` | `aria-label` is the fixed word "Counter". No live region in focus mode (0 found). No way to take a rep back: a stray tap can only be fixed after logging. | Label becomes "Count a rep. 6 of 10." Add one `role="status"` line that says the count at each multiple of 5 and at goal, and each round change. Add a 48px "−1" button left of Done (hidden at 0). |
| 10 | Focus mode | `.fo-btns`, `[data-fo-main]` | On the first rep the main button grows from 80px to 131px ("Done" to "Done, log 1") and the row moves from x=89 to x=64. A click changes layout. | `[data-fo-main] { min-width: 168px }` and tabular numbers. Rule: a click never moves the layout. |
| 11 | Today | `drawWidgets()` on every tap | After tapping water +, a soreness chip or a feel face, `document.activeElement` is `body`. Keyboard and switch users lose their place on every tap. The whole widget grid is rebuilt with `innerHTML`. | Update in place: change text, `aria-pressed` and the SVG attributes of the one widget. Never rebuild a node the finger or focus is on. |
| 12 | Today, feel and sore widgets | `.wg-foot` under `.feel`; `.sore-chip` | Picking a feel grows the widget grid by 18px at 360 and 1280 (1211 to 1229) because the line under it gets longer. A sore chip grows from 44px to 55px tall at 360 and 1280 when it says "very sore". | Reserve two lines: `.wg-foot { min-height: 2.9em }`. Sore chips: `min-height: 56px`, state words become "fine", "a bit", "very". |
| 13 | Today, feedback card | `[data-ack]`, `[data-cheer-back]` | Tapping either removes content above the list: the note block shrinks from 375px to 200px and the homework list jumps up 175px (803 to 628 at 390). `.ack` is 40px tall. | Keep the frame. "Got it" swaps in place to a 44px line "You said got it" of the same height. The high-five card stays for the session with its button swapped to "Sent back" and leaves on the next visit. `.ack { min-height: 44px }`. |
| 14 | Today | Order of `.hw` cards | Completing in focus mode re-sorts on return: order went 1,2,3,4,5 to 2,3,4,5,1. Checking by tap does not re-sort, so the two paths disagree. Undo re-sorts back. | Never re-sort while the screen is open. Done cards stay where they are and dim. Sort (not-done first) only on the next fresh load of Today. "Up next" moves to the next not-done card in place. |
| 15 | Today, first screen | `.hero` 230px, `.note` 221px, `.hw` 252px | At 390x844 the first check circle sits at about y=690. The first Start button is under the tab bar (tab bar top is y=775). The page is 3,018px, 3.6 screens. Widgets start at y=1706. | New order and a compact hero in section C. Target: first card with its Start button fully above the tab bar at 360x740. |
| 16 | All | `:focus-visible { outline: 3px solid var(--signal) }` | Coral ring on paper is 2.15:1. Non-text contrast needs 3:1. | Light surfaces: `outline: 3px solid #5B3FD6` (the site's `--iris`, 6.25:1 on `#FAF6F2`). On night surfaces keep coral (8.0:1). |
| 17 | All | `.toast` and `[data-toast-b]` | When the toast fades, `opacity` is 0 but `visibility` is visible and Undo has no `hidden`: an invisible button stays in the tab order (it was the first Tab stop inside focus mode). Undo is 36px tall. The toast lasts 4.2s. At 390 it covered a check button. | `.toast:not(.on) { visibility: hidden }`. Undo `min-height: 44px`. Show for 6s, pause the timer while touched or focused. Sit it 12px above the tab bar and add the same space to `main` so it covers no target. Known rule from 2026-11-30. |
| 18 | Week | `.blk` text | White on Good to train `#E8634A` is 3.33:1. On Rest `#12957F` 3.73:1. On Travel `#3E7CB1` 4.45:1. Times (`.blk small`, 11px at 85% opacity) are 2.81 to 4.19:1. Ghost while dragging: 1.77 to 1.96:1. | New block fills with white text: free `#B8432C` (5.42), travel `#2F6A9C` (5.73), rest `#0C6B5B` (6.42), busy `#5C6167` (6.25). Remove the opacity on `small`. Ghost is `opacity: 1` with a dashed white inner border. |
| 19 | Text sizes | `.next-tag` 10px, `.dots7 span` 10px, `.rec .new` 10px, `.wg-t` 11px, `.sore-chip small` 11px, `.medal` 11px, `.hours span` 11px, `.blk small` 11px, `.msg small` 11px. SVG text: week-bar letters 8.3 to 9.3px, trail captions 7.8 to 8.6px, trail numbers 9.5 to 10.5px, sleep labels 10.5 to 11px | 16 text styles under 12px. | Floor is 12px. Mono labels become 12px with `.06em` tracking. Chart captions move out of scaled SVG into HTML so they do not shrink with the drawing. |
| 20 | Week and Month switch, ribbon | `.seg button` | 63 to 65px wide, 32px tall. | `min-height: 44px` (the pill grows to 50px). |
| 21 | Coach, assign form | `.days button` | 40.6px at 390, 36.3 by 40 at 360. No `role="group"` on `[data-a-days]`. | `.days { grid-template-columns: repeat(7, minmax(44px, 1fr)); gap: 4px }`, buttons 44px tall, `role="group" aria-label="Days"`. Add shortcuts: Every day, Weekdays. |
| 22 | Coach, assign form | `label` around `[data-a-up]` | Row is 28px tall. | `min-height: 44px; align-items: center`. |
| 23 | Coach, phone | `NAV.coach` | Coach tabs are Clients, Week, Progress, Uploads, Profile. Uploads opens the client screen titled "Send to Nathan" with the field "Message Nathan". Week and Progress show Ana's data with no name on them. | Coach gets its own three tabs: Inbox, Clients, Me. A client's week and progress live inside that client's page. See C. |
| 24 | Coach, phone | `[data-assign]` | 17 controls, 605px tall, sits third on a 2,845px page. Replies ("Waiting for you") are last. No templates. No `enterkeyhint`. | Inbox first. Assign opens as a sheet from a client page, with templates. See C. |
| 25 | Sore widget | `.sore svg g[data-sore]` | Body parts are 32 to 80px wide, 19 to 49px tall, with no name, role or tabindex. They take taps (pointer only). | Keep them as a bonus touch surface, mark the SVG `aria-hidden="true"`, and let the chips be the real controls. |
| 26 | Send | `[data-up-status]` | The error line is 279px below the drop zone that caused it. It is `role="status"`, so a failure is announced politely or not at all. No cancel while sending. | Put the message inside the drop zone, under the picture. Errors use `role="alert"`. Add Cancel while sending and Try again on failure. See F. |
| 27 | Send, coach | `.msgs` | `max-height: 250px` with its own scroll, inside a scrolling page, no `tabindex`. `aria-live="polite"` on the whole list, and the list is rebuilt on each send, so every message may be read again. | Messages get their own full-height screen (C). Append one node per new message. Put `aria-live` on a separate one-line announcer. |
| 28 | Coach inbox | `textarea[data-fb]` | No label, placeholder only. | `aria-label="Reply to Marco about Shadowbox, 3 rounds"`. |
| 29 | Month | `.mday` | 41px cells at 390, 37px at 360. They are `div`s with `aria-label` (not read reliably) and do nothing on tap. | Make each a `button` of at least 44px (`gap: 4px`, card padding 12px). Tap shows that day in a strip under the grid. See D7. |
| 30 | Me | no sign-out | No Sign out control exists. | Add "Sign out" at the bottom of Me. |
| 31 | Haptics | `buzz()` | Calls `navigator.vibrate` directly from 7 call sites with patterns up to `[30, 60, 30, 60, 80]`. Site rule: one helper, five kinds, single pulses of 10 to 20ms. | Use `haptic(kind)` from `assets/studio/haptics.js`. Map is in D. |
| 32 | Reduced motion | `const calm` | Read once at load. No `change` listener. | `const mq = matchMedia(...)`; read `mq.matches` at use time, or listen for `change`. |

### P2

| # | Screen | Element | Measured | Fix |
|---|---|---|---|---|
| 33 | Coach list | `.cl[aria-pressed="true"] small` | `#6A6F75` on `#F4EEE8` is 4.40:1. | `--ink-3: #62676D` (4.96 on surface-2, 5.31 on paper). |
| 34 | All | Looping animation | 23 infinite animations on Today, 5 on Progress, no pause control. Flame, sun rays, waves and gloves never rest. | Loops play 3 times when scrolled into view, then rest. Replay on tap. Rule: MARY phone rule 11 and accessibility rule 16. |
| 35 | Sign-in code | `.code input` | 39.7px wide at 360. Six separate boxes. No Resend. | One input: `inputmode="numeric" autocomplete="one-time-code" maxlength="6"`, 56px tall, letter-spaced, with six drawn slots behind it. Paste and iOS autofill then work in one step. Add "Send a new code" (enabled after 30s). |
| 36 | Sign-in | `[data-g-email]` | Empty email moves on. No error state. | Validate on submit. Error under the field with `aria-invalid`. `enterkeyhint="send"`. |
| 37 | Today hero | `.hero-art` | The sun (day) and moon (night) sit behind the headline and the Level chip. Stars cross the sub line at night. | Keep the sky's objects in the right 40% above the ring, or drop them 30% in opacity behind text. |
| 38 | Sleep widget | `.wg.dark .wg-foot` | At 6:05 AM with wake set to 6:15 it says "You should be asleep". | Copy fix in G. No "should". |
| 39 | Preview ribbon, phone | `.ribbon` | 101px tall on phones. With the 69px tab bar, fixed chrome is 20% of 844 and 23% of 740. | Preview only. One line under 600px: "Preview. Made-up data." plus the switch. The live portal has no ribbon. |
| 40 | Document | `body { min-height: 100vh }`, no `theme-color`, no `scroll-padding-bottom`, all sizes in `px`, no skip link | Measured: `scroll-padding-bottom: auto` with a 69px fixed bar. | `100svh`. `theme-color` equal to `--bg`. `html { scroll-padding-bottom: 96px }`. Type in `rem`. Add a skip link to `main`. |
| 41 | Dark scheme | none | With the system in dark mode the page stays `rgb(250, 246, 242)`. No `prefers-color-scheme` rules. | Section E has the dark tokens. |
| 42 | Progress charts | `.trend .mini`, `.bar7`, sparkline | All charts are `aria-hidden` with no text twin except the trail (`role="img"`, labelled). Nothing can be touched. | Each chart gets one summary sentence in HTML and a scrubber (D6). |
| 43 | Nav dot | `i.dot[aria-label]` | `aria-label` on an `i` is not read. | `<span class="sr">, new feedback</span>` inside the tab button. |

### What passed

No sideways scroll on any screen at 320, 360, 390, 1280. No layout shift on check-off, stepper, water, Week or Month
switch, avatar change, or file pick (all 0px). Form text is 16px or more. Tab bar buttons are 70 to 76 by 56px.
Every button has a name. Reduced motion: 0 running animations, 0 SMIL elements, check state visible within 80ms,
celebration shown without confetti. Bottom bar pads the home indicator. Uploaded video does not auto-play.

---

## C. Information architecture

### Is five tabs right?

Five is the ceiling, and it is one too many for what the product is. The product is the loop: do the homework, hear
back from Nathan. "Send" is not a place. It is an action plus a conversation. Apple's guidance is that a tab bar is for
navigation and not for actions, and that fewer tabs are easier to move among. Oura cut five tabs to three (Today,
Vitals, My Health) for the same reason, and WHOOP moved long-term metrics off Home so Home stays about today.

**Client: four tabs.**

| Tab | Holds | Changes from v4 |
|---|---|---|
| **Today** | Greeting, feedback, homework, quick check-in | Loses the widget wall |
| **Plan** | Day view, week strip, month, blocks | Was "Week". Named for what it is for |
| **Nathan** | One thread: messages, clips, photos and his replies, newest at the bottom, composer pinned | Replaces "Send". Uploads become attachments in the thread |
| **Me** | Trail, records, trends, badges, then settings | Absorbs "Progress" as its top half |

Progress moves under Me because clients look at it about once a week, and because it removes the pull to check
numbers every visit. If Jay wants it kept as a tab, keep five and still rename Send to Nathan.

**Coach: three tabs.** Inbox, Clients, Me. Everything about one client lives on that client's page.

### What belongs on Today

Keep on Today: the greeting line, progress ring, Nathan's newest feedback or high five (rule 4), today's homework,
"How do you feel" and "Anything sore" (they change what Nathan does today), and the next session line.

Move off Today: Streak tile, This week bars, Push-ups this month, Badges (all to Me), Sleep tile (to Plan, it is a
schedule fact), Water tile (the Water homework card already has the same control twice on one screen).

Cut: XP and Level. The trail, the ring and the streak already say the same thing three ways. A fourth number that
unlocks nothing is noise. `docs/coach-portal.md` rule 11 keeps XP honest, but honest is not the same as needed. If Jay
wants to keep it, show Level only on Me and drop the "+10 XP" pop. Also cut the second water control and the
"3-minute rounds with 30 seconds of rest between" hint once the round label says it.

### Order of Today, by moment

The screen keeps one order. What changes is which block is open.

**6am, phone in one hand, not training yet.** They want: what is today, did Nathan say anything, can I knock one out.
1. Compact header (72px): date, "Good morning, Ana", ring.
2. Feel check-in, one row of five faces. One tap. It folds to a single line once answered.
3. Nathan's note if there is a new one.
4. Homework, first card open with Start. The rest are single rows.
5. Next session line.

**Mid-workout, sweaty hands, phone on the floor or propped.** They want: the thing I am doing, huge, and the next one.
1. Header shrinks to a 44px sticky line: "2 of 5 done" and the ring.
2. The "Up next" card is first and open. Start is a full-width 56px button in the lower half of the screen.
3. Other cards are 64px rows: check circle left, title, chevron.
4. Everything else is below and out of the way. Feel and sore do not show again once answered today.
5. When a focus session ends, the next card's Start is already under the thumb (same screen position).

Rule that makes this work: **one card is open at a time.** The open card holds the detail line, the stepper and the
buttons. It has a fixed height (176px). Opening another card closes the first with both moving in the same 240ms, so
the list length never changes. That is Mary's "drawers open inward" applied to a list.

### Wireframe: Today (phone, 390 wide)

```
┌────────────────────────────────────────┐
│ TUE, DEC 22                     ( 2/5 )│  72px. Ring 56px. Tap ring: day summary sheet (D2)
│ Good morning, Ana                      │
├────────────────────────────────────────┤
│ How do you feel?   (1) (2) (3) (4) (5) │  56px row, 48px faces. Folds to "Feeling good · Change"
├────────────────────────────────────────┤
│ (fox) Nathan · on your shadowbox clip  │  Night card. Fixed 3 lines, "Read all" opens the thread.
│ Hands came back to your chin every…    │
│ [ Got it ]              [ Reply ]      │  44px buttons
├────────────────────────────────────────┤
│ Today's homework               3 left  │  h2
│ ┌────────────────────────────────────┐ │
│ │ ◯  UP NEXT                         │ │  Open card, 176px, never changes height
│ │    10 push-ups                     │ │
│ │    Knees soft, chest to a fist…    │ │
│ │    [ −  10 reps  + ]               │ │
│ │ [▶  Start                        ] │ │  56px, full width, ink fill
│ └────────────────────────────────────┘ │
│ ◯  Shadowbox, 3 rounds         clip ›  │  64px rows. Tap row: it becomes the open card.
│ ◯  Hip opener flow                  ›  │  Tap circle: done. Swipe right: done (D1).
│ ◯  Palm of protein            photo ›  │
│ ✓  Water · 8 of 8 glasses              │  Done rows dim, stay in place
├────────────────────────────────────────┤
│ Anything sore?   [ Tell Nathan ]       │  One row. Opens the body map as a sheet.
│ Next with Nathan · Thu 6 PM · North OC │  One line
└────────────────────────────────────────┘
[ Today ]   [ Plan ]   [ Nathan • ]   [ Me ]
```

Desktop (1080 and up): two columns as now. Left: note and homework. Right rail: feel, sore, next session, this
week's bars. The rail must fit without inner scroll at 1280x720.

### Wireframe: Plan (was Week)

```
┌────────────────────────────────────────┐
│ My plan                [ Day | Month ] │  44px segments
│ M   T   W   T   F   S   S              │  Day strip. 44px buttons. Today ringed. Dots = homework kinds.
│ 21 (22) 23  24  25  26  27             │  Swipe the strip for next or last week.
├────────────────────────────────────────┤
│ Tue, Dec 22 · 4 things · sleep 10:30p  │
│  6 AM ░░░░ Asleep until 6:15 ░░░░░░░   │  One column, full width. Hour rows 44px.
│  7 AM                                  │  Tap empty hour: Add block sheet, start time filled in.
│  9 AM ┌──────────────────────────────┐ │  Press and hold empty space, then drag: paint (350ms hold).
│       │ Work · 9 AM to 5 PM          │ │  Tap a block: block sheet (Edit, Remove).
│       └──────────────────────────────┘ │  Press and hold a block, then drag: move it in 30-min steps.
│  6 PM ┌ Good to train · 6 to 7 PM ───┐ │
│ ─●─ now                                │
├────────────────────────────────────────┤
│                    [ + Add a block ]   │  Sticky above the tab bar, 48px. The tap twin of every drag.
└────────────────────────────────────────┘
```

Add block sheet (bottom sheet, `<dialog>`, grabber that really drags, visible Close, Back closes it): kind chips,
day chips, Start and End time inputs (`type="time"`, 30-minute steps), optional note, "Every week" switch, Save.
This sheet is the single-pointer and keyboard path that WCAG 2.5.7 asks for. Today's homework for the chosen day
shows as chips above the hours so "when can I fit this" has an answer on one screen.

Month: the same 7-column ring grid, cells are 44px buttons, with the scrub strip from D7 underneath.

### Wireframe: Coach desk

Phone, tab 1, **Inbox** (the thing Jay does most: reply):

```
┌────────────────────────────────────────┐
│ Inbox                         2 waiting│
│ ┌────────────────────────────────────┐ │
│ │ (tiger) Marco · Shadowbox clip · 2h│ │  Oldest first. Thumbnail 56px, tap plays (never auto).
│ │ “Does my guard look better?”       │ │
│ │ [ Keep: …                        ] │ │  Two short fields: one thing to keep, one to change.
│ │ [ Change: …                      ] │ │  Draft saves as he types (rule 2).
│ │ [ High five ]           [ Send ]   │ │
│ └────────────────────────────────────┘ │
│ (owl) Lena · message · 5h “Back Friday”│  Messages and clips in one queue
├────────────────────────────────────────┤
│ Needs a nudge                          │  Computed: no check-off in 3 days. No red, no blame words.
│ (owl) Lena · last check-off Sat [Message]│
└────────────────────────────────────────┘
[ Inbox 2 ]      [ Clients ]      [ Me ]
```

Tab 2, **Clients**: one 72px row per client (avatar, name, this-week bar and percent, today's feel face, a sore dot
if any). Tap opens the client page:

```
┌────────────────────────────────────────┐
│ ‹ Clients        (otter) Ana  [Message]│
│ Today 3 of 5 · Feels good · Sore: quads (very)   ← the line Jay reads first
│ [ Week ] [ Homework ] [ Progress ] [ Clips ]     ← segments, all inside this client
│  Week: her 7 days side by side, read-only, blocks and sleep
│  Homework: current list, each row has Edit, Pause, End
│  Last 4 weeks heat grid, with a text line: "22 of 28 days fully done"
├────────────────────────────────────────┤
│ [ + Assign homework ]     [ High five ]│  Sticky bar
└────────────────────────────────────────┘
```

Assign sheet: first row is templates (his last eight assignments plus saved ones). Picking one fills every field.
Then What, Kind, Target and Unit, Days (with Every day and Weekdays shortcuts), Ask for a clip, How. "Assign to" is a
row of client chips so one homework can go to several people (Wave 3 intent). The Assign button is sticky at the
bottom of the sheet. After Assign: toast with Undo, sheet stays open with the client chips cleared if "Assign another"
is ticked.

Laptop (900 and up): three panes. Left 280px client list. Middle the client page. Right 340px Inbox, always visible.
Keys: `J` and `K` move through the inbox, `R` focuses reply, `Cmd+Enter` sends, `A` opens Assign, `/` finds a
client. Linear's lesson applies to Jay's desk only: dense, aligned, keyboard first. It does not apply to clients.

---

## D. Twenty interaction upgrades

Ranked by engagement value per hour of work, best first. Hours are for one engineer on the real build.
Haptic kinds are the five in `assets/studio/haptics.js`. iPhone Safari gets no web haptic today, so every haptic
below has a visible twin and copy never mentions a buzz. Motion tokens are in section E.

Scope note on haptic rule 2 ("a haptic answers a finger, never a clock"): a round timer the client started is the
one allowed exception. The bell at a round end is the outcome of their own Start, like Apple's Start and Stop
haptics for timers. It fires `done` once per round end, only while the timer screen is open.

| # | Upgrade | Value | Hours |
|---|---|---|---|
| 1 | Swipe right to complete | High | 4 |
| 2 | Day summary sheet from the ring | High | 3 |
| 3 | One-tap replies under feedback | High | 2 |
| 4 | Card grows into focus mode | High | 4 |
| 5 | Long-press quick log | High | 3 |
| 6 | Chart scrubber | Medium | 4 |
| 7 | Streak calendar you can scrub | Medium | 4 |
| 8 | Rep ring that fills and answers the nose | High | 2 |
| 9 | Round change you can feel from across the room | High | 3 |
| 10 | Rest-day and done-day states with a scene | Medium | 3 |
| 11 | Avatar walks the trail when you check off | Medium | 3 |
| 12 | Upload you can trust | High | 5 |
| 13 | Press states everywhere | Medium | 1 |
| 14 | Week one trail | High | 5 |
| 15 | Drag to move a block, hold to paint | Medium | 6 |
| 16 | Drag to reorder today | Low to medium | 5 |
| 17 | Celebration, quieter and earned | Medium | 2 |
| 18 | Pull to refresh with a real answer | Low | 3 |
| 19 | Weekly recap you can flip through | Medium | 5 |
| 20 | Coach keyboard flow | High for Jay | 4 |

**1. Swipe right to complete.**
- User: drags a homework row to the right. Tap on the circle still works and stays the main way.
- Screen: the row follows the finger 1:1 after 10px of travel. A teal layer with a check is revealed under it. At 35%
  of the row width the check scales from .8 to 1 and the layer goes from 40% to full teal: that is the armed line.
  Release past it and the row slides back with the circle filled. Release before it and the row springs back.
- Timing: follow is live. Settle 220ms `--ease-out`. Spring back 180ms `--ease-out`. No bounce.
- Haptic: `tick` when it crosses the armed line (once per crossing), `done` on release past it.
- Reduced motion: no follow. A swipe past 35% just toggles the state with a 120ms fade.
- Rules: `touch-action: pan-y`, handle `pointercancel`, never on the open card's stepper. Swipe right only, and only
  to complete. Nothing destructive hides behind a swipe. First visit shows a one-time 600ms nudge of the first row
  (8px and back).
- Source: NN/g contextual swipe (keep it consistent, give undo, do not hide many actions). Apple gestures (a shortcut
  gesture supplements, never replaces). Things 3 (swipe on a to-do). MARY phone rule 6.

**2. Day summary sheet from the ring.**
- User: taps the ring, or pulls down on Today when already at the top (past 72px).
- Screen: a bottom sheet rises to half height: today's ring large, the 7-day strip, streak with "one miss a week is
  forgiven", and Nathan's last line. This replaces four widgets on Today.
- Timing: in 320ms `--ease-enter`, out 220ms `--ease-exit`. Grabber drags. Closes past 30% or on a flick.
- Haptic: `select` on open.
- Reduced motion: fade in 120ms, no slide.
- Rules: the tap on the ring is the real control. The pull is a bonus, and it only arms when `scrollY` is 0 and the
  touch started on the header, so it never fights normal scrolling. `overscroll-behavior-y: contain` on `main`.
- Source: NN/g bottom sheets (short, contextual, visible Close, Back closes it). WHOOP home (the dials open detail).

**3. One-tap replies under feedback.**
- User: taps one of "Got it", "Will try", "Question" under Nathan's note. "Question" opens the thread with the
  keyboard up.
- Screen: the tapped chip fills, the other two fade to 40%, a small check draws. Height never changes.
- Timing: 160ms fill, 240ms check draw.
- Haptic: `tap`.
- Reduced motion: instant state swap.
- Source: `docs/coach-portal.md` rule 10 and the feedback meta-analysis cited there (the loop is the product). Strava
  kudos as the pattern: a one-tap social answer.

**4. Card grows into focus mode.**
- User: taps Start.
- Screen: the card's check circle becomes the big ring, the title travels to the top, the rest of Today fades to
  night. Closing reverses it and lands on the same card.
- Timing: 420ms `--ease-enter` in, 300ms `--ease-exit` out.
- Haptic: `select` on open.
- Reduced motion: 150ms cross-fade.
- Build: `document.startViewTransition` behind a feature test, with `view-transition-name` on the circle and the
  title set only on the card being opened. Without support: the current 260ms fade.
- Source: `docs/ux/motion-and-gestures.md` rule 16 and recipe 6. Material motion (emphasized curves for moves that
  cross the screen).

**5. Long-press quick log.**
- User: presses and holds a row's circle for 450ms.
- Screen: a ring fills around the circle during the hold. A small sheet opens: a stepper for the number ("How many?
  8 of 10"), a "Did part" choice, and a note field. Save logs it.
- Timing: hold ring 450ms linear. Sheet 280ms `--ease-enter`.
- Haptic: `select` when the sheet opens.
- Reduced motion: no ring animation, sheet fades.
- Rules: the same sheet opens from a "Log details" button on the open card (the tap twin). Cancel the hold on 10px of
  movement so scrolling never triggers it. `-webkit-touch-callout: none` on the circle.
- Source: Apple gestures (touch and hold reveals more). TrueCoach reviews in `coach-portal.md` (too many taps to
  enter results). WCAG 2.5.7 for the twin.

**6. Chart scrubber.**
- User: drags a finger across the week bars or the push-up line.
- Screen: a hairline follows the finger and snaps to the nearest day. A fixed readout above the chart says "Sat Dec 19
  · 4 of 5 done". The touched bar goes to full colour, the rest to 40%. Lift: the readout returns to the summary.
- Timing: snap 80ms. Fade back 200ms.
- Haptic: `tick` when the snapped day changes (detents, not pixels).
- Reduced motion: unchanged, it is direct manipulation.
- Rules: the whole plot area is the target. `touch-action: pan-y`. Left and Right arrow keys move the day when the
  chart has focus (`role="slider"`, `aria-valuetext` in words). The readout box has a fixed height. Nothing critical
  is only in the scrubber: the summary sentence is always there.
- Source: Apple charts (make the whole plot the hit target, do not require interaction for key facts, describe the
  chart in words). Haptics doc rule 11.

**7. Streak calendar you can scrub.**
- User: taps or drags across days in Month.
- Screen: the touched day lifts 2px and gets an ink ring. A strip under the grid lists that day: each homework with
  a check or an open circle, plus "Rest day" or "Forgiven" where true.
- Timing: 120ms lift. Strip content cross-fades 120ms in a fixed-height box (132px).
- Haptic: `tick` per new day.
- Reduced motion: no lift, ring only.
- Rules: forgiven days show a soft dashed ring and the word "forgiven", never red, never a broken chain. Future days
  are not tappable and say why to screen readers.
- Source: Duolingo streak work in `coach-portal.md` (easier streaks raised retention). The Mobbin streak review there
  (do not build on loss).

**8. Rep ring that fills and answers the nose.**
- User: taps the big circle once per rep (nose or finger).
- Screen: the number rolls up one (old digit slides up and out, new one in). The ring advances one notch. At the goal
  the ring turns teal and one pulse runs round it.
- Timing: digit 140ms `--ease-out`. Ring 220ms. Goal pulse 600ms, once.
- Haptic: `tick` per rep, `done` at goal.
- Reduced motion: digit swaps, ring jumps.
- Rules: the whole lower 60% of the screen counts a rep (not only the ring) because a nose is not precise. Ignore a
  second touch within 250ms so a chin and nose do not count twice. Add the "−1" button from defect 9.
- Source: Apple haptics (short haptics for discrete events, match the animation). Hevy and Strong notes in
  `coach-portal.md`.

**9. Round change you can feel from across the room.**
- User: none, they are boxing.
- Screen: in the last 10 seconds the ring thickens from 12 to 16 and the number turns coral. At zero the whole
  screen flashes cream for 120ms and swaps to "Rest" in blue, or "Round 2 of 3" in coral. The bell plays if on.
- Timing: flash 120ms. Label cross-fade 200ms.
- Haptic: `done` at each round end (the timer exception above).
- Reduced motion: no flash. The background colour changes and stays changed for the segment (night for work, deep
  blue `#16263A` for rest), which reads from across a room without any motion.
- Rules: keep the wake lock. If the page is hidden, pause and say "Paused when you left" on return, never silently
  keep counting. Timer digits are 96px or more in landscape.
- Source: Apple haptics (Start and Stop for timers the person starts). `coach-portal.md` (users ask for a sound when
  a timer ends).

**10. Rest-day and done-day states with a scene.**
- User: opens Today on a day with nothing due, or after finishing everything.
- Screen: the homework list is replaced by one calm card: the avatar resting by the trail, one line from Nathan, and
  one optional action ("Stretch for 5 minutes" or "Send Nathan a note"). The avatar blinks, nothing else moves.
- Timing: scene fades in 320ms. Blink loop rests after 3 cycles.
- Haptic: none.
- Reduced motion: still picture.
- Source: `coach-portal.md` rule 9 (rest days never break a streak). Apple tab bars (if a section is empty, explain
  why).

**11. Avatar walks the trail when you check off.**
- User: checks off homework.
- Screen: on the Me trail and in the day summary sheet, the avatar steps one notch along today's stretch (5
  homeworks, 5 notches) with a two-frame hop. At day complete it reaches the flag and the flag waves twice.
- Timing: 420ms per step `--ease-out`. Flag 900ms, twice.
- Haptic: none (the check already gave one).
- Reduced motion: avatar is simply drawn at the new notch.
- Rules: a rig with separate parts per `MARY-MEMORY` 2026-11-13. Goldsmith draws it.
- Source: Apple Fitness rings and Duolingo as the pattern for one visible progress object. Apple haptics (do not
  overuse).

**12. Upload you can trust.**
- User: picks a clip.
- Screen: the thumbnail appears in the thread at once as a bubble with a progress ring on it, a size ("38 MB"), and a
  Cancel button. On success the ring becomes a check and the bubble says "Sent 9:41". On failure the bubble stays,
  outlined in red, with a reason and Try again.
- Timing: progress updates at most 4 times a second. Check draw 240ms.
- Haptic: `done` on sent, `warn` on failure.
- Reduced motion: a bar instead of a spinning ring, no draw.
- Rules: a real determinate progress value. Above 10 seconds, show time left. Keep the note and the file through a
  failure and through tab changes (rule 2 and 3).
- Source: NN/g (progress bars for waits over 10 seconds, with an estimate). TrueCoach reviews (uploads failing
  without saying why).

**13. Press states everywhere.**
- User: touches anything.
- Screen: `:active` scales to .97 (cards .985) within 80ms, with a 6% ink overlay. Hover styles sit inside
  `@media (hover: hover)`.
- Haptic: `tap` on primary buttons only.
- Reduced motion: overlay only, no scale.
- Measured gap: only `.btn` and `.fo-ring` have `:active` today. Check circles, chips, rows, tabs, faces do not.
- Source: `docs/ux/touch-and-forms.md` rules 16 and 17.

**14. Week one trail.**
- User: signs in for the first time.
- Screen: Today shows three starter steps as homework-style rows that check off themselves when done: "Pick your
  animal" (done at sign-in), "Tell me when you sleep and when you are busy" (opens Plan with the Add sheet), "Send me
  a hello" (opens the thread). Day 1 to 7 has a quiet line under the header: "Week one. Just show up once a day."
  At day 7 Nathan's note marks it.
- Timing: rows use the normal check animation.
- Haptic: `done` when the third step completes.
- Reduced motion: as rows.
- Rules: no tour, no coach marks over the UI, no blocking modal. Steps disappear when done.
- Source: Duolingo (the first week is the fragile one, 7-day streak users return 2.4 times more, per
  `coach-portal.md`). NN/g empty states guidance as summarised in `docs/ux/builder-and-saas-patterns.md`.

**15. Drag to move a block, hold to paint.**
- User: presses and holds a block, drags it. Or presses and holds empty space and drags down.
- Screen: after 350ms the block lifts (shadow up, scale 1.02) and follows the finger in 30-minute steps. A time label
  rides beside it. Release drops it.
- Timing: lift 120ms. Drop 180ms `--ease-out`.
- Haptic: `select` on lift, `tick` per 30-minute step, `tap` on drop.
- Reduced motion: no scale, the block still follows the finger.
- Rules: the Add and Edit sheets are the tap and keyboard twins. A live region says "Work moved to 10 AM to 6 PM".
  Edge of screen auto-scrolls at 8px per frame.
- Source: WCAG 2.5.7. Things 3 (drag to a day to reschedule). MARY phone rule 6.

**16. Drag to reorder today.**
- User: presses and holds a row's right edge handle (≡) and drags.
- Screen: the row lifts, others slide to make room.
- Timing: neighbours 180ms `--ease-out`.
- Haptic: `select` on lift, `tick` per slot passed.
- Reduced motion: neighbours jump.
- Rules: twin is "Move up" and "Move down" in the row's long-press sheet. Order is kept per day on the device.
- Source: Things 3. WCAG 2.5.7. Lower value: Nathan's order is usually the right order.

**17. Celebration, quieter and earned.**
- User: finishes the last homework.
- Screen: no modal. The header ring turns teal and pulses once, the avatar hops, 24 confetti pieces fall from the
  ring only, and a card slides into the top of the list: "Everything done today. Day 7." with a "Tell Nathan" button
  that sends a ready-made line to the thread.
- Timing: ring 600ms. Confetti 1.4s. Card 320ms `--ease-enter`.
- Haptic: `done`, once.
- Reduced motion: ring colour change and the card, nothing else.
- Why change it: today a modal takes the screen 900ms after the last tap and must be dismissed. Mid-workout that is a
  wall. Milestones (7, 30, 100 days, first clip) may keep a full card.
- Source: Apple haptics (use success for a completed task, do not overuse). Mobbin streak review.

**18. Pull to refresh with a real answer.**
- User: pulls down on the Nathan thread.
- Screen: the avatar peeks from the top edge, then "Nothing new since 9:41" or the new message slides in.
- Timing: 280ms.
- Haptic: `tick` at the release line.
- Reduced motion: text only.
- Rules: only on the thread. On Today the pull belongs to upgrade 2, and only one pull meaning per screen.
- Source: Apple gestures (consistent meaning per gesture).

**19. Weekly recap you can flip through.**
- User: on Monday, a "Last week" card sits on Today. Tap opens three full-width cards they swipe through.
- Screen: card 1 the number ("23 of 28"), card 2 the best thing ("Longest plank: 70 s"), card 3 Nathan's line and
  next week's one focus.
- Timing: scroll-snap, native.
- Haptic: `tick` per card.
- Reduced motion: unchanged (user-driven scroll).
- Rules: dots plus Next and Back buttons. Compares you to you only. No share prompt unless they tap Share.
- Source: Apple Fitness trends and weekly summary (per `coach-portal.md`). Oura's Today as "top stories".

**20. Coach keyboard flow.**
- User (Jay, laptop): `J` and `K` through the inbox, `R` to reply, `Cmd+Enter` to send, `H` for a high five.
- Screen: the selected item has an ink left bar. After send, the next item selects itself.
- Timing: 120ms.
- Haptic: none.
- Rules: keys are off while typing in a field. A "?" opens the key list.
- Source: Linear redesign (hierarchy, density, alignment for a work tool).

### Haptic map (replaces every `buzz()` call)

| Moment | Now | Use |
|---|---|---|
| Check off | `buzz(20)` | `done` |
| Sore chip, feel face | `buzz(12)` or none | `tap` |
| Stepper, water + and − | none | `tick` |
| Rep counted | `buzz(12)` | `tick` |
| Rep goal reached | `buzz([40,30,40])` | `done` |
| Round or timer end | `buzz([60,40,60])` | `done` (timer exception) |
| Focus session logged | `buzz(40)` | none (the goal or round end just fired) |
| Day complete | `buzz([30,60,30,60,80])` | none (the last check just fired `done`) |
| High five back | `buzz(30)` | `tap` |
| Upload failed, wrong file | none | `warn` |
| Tab change | none | `tap` |

### Considered and excluded as manipulative

These would raise numbers and they are out. Each breaks `coach-portal.md` rule 9, or Mary's "FOMO stays honest" rule.

- Streak-at-risk warnings, countdown-to-midnight timers, "Don't lose your 12-day streak".
- A sad, crying or sick avatar when a day is missed.
- Random or surprise rewards (loot, mystery XP, spin to win). Variable rewards train checking, not training.
- Streak freezes or repairs that cost anything.
- Push or email nudges that escalate when ignored, or that fake a message from Nathan. The one daily email at the
  time they chose is fine.
- A red unread badge that only clears by opening every screen. The dot is for new words from Nathan only.
- Leaderboards, "Marco did 30 today", any client-to-client comparison.
- Confetti or praise for trivial taps (picking a feel face, opening the app).
- Auto-posting or nagging to share the weekly recap.
- A celebration modal that blocks the screen (replaced by 17).
- Weight, measurements, calories, before and after photos.

---

## E. Visual system

Keep the site's fitness tokens exactly (`body[data-mode="fitness"]` in `assets/studio/studio.css`). The portal adds
to them, it does not fork them. New tokens are marked **new**. One change is asked of the site token: `--ink-3`.

### Type

Geist for words, Geist Mono for every number (`font-variant-numeric: tabular-nums`). Sizes in `rem` so the phone's
text size setting works. Floor 12px. The prototype has more than 15 sizes between 10 and 68. Use these nine.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `--t-display` | 64 / 1.0, `clamp(48px, 16vw, 68px)` | 600 mono, `-.04em` | Timer and rep count |
| `--t-num-l` | 32 / 1.0 | 600 mono, `-.03em` | The one hero number on a card |
| `--t-num-m` | 22 / 1.1 | 600 mono | Stats in a row |
| `--t-h1` | 26 / 1.15 | 600, `-.02em` | Screen title |
| `--t-h2` | 20 / 1.25 | 600, `-.02em` | Section title |
| `--t-h3` | 17 / 1.3 | 600 | Card title |
| `--t-body` | 16 / 1.5 | 400 | Body, all inputs (never under 16) |
| `--t-small` | 14 / 1.45 | 400 or 600 | Meta lines, buttons in rows |
| `--t-label` | 12 / 1.2 | 600 mono, `.06em`, upper | Eyebrows and chart labels |

Number rules for dashboards: one big number per card. The unit is `--t-small` in `--ink-3`, set after the number with
a 4px gap, never the same size as the number. A number that changes rolls its digits (140ms) and never changes
width (tabular figures, fixed `min-width` in `ch`). Body moves from 15px to 16px.

### Space, radius, elevation

Spacing, 4px base: `--s-1: 4`, `--s-2: 8`, `--s-3: 12`, `--s-4: 16`, `--s-5: 20`, `--s-6: 24`, `--s-8: 32`,
`--s-10: 40`, `--s-12: 48`. Page gutter 16 (24 from 900 wide). Card padding 16. Gap between cards 12. Gap between
sections 32. The prototype uses 10, 14 and 18 in many places: round them to 8, 12, 16 or 20.

Radius: keep the site's `--r-sm: 10`, `--r-md: 14`, `--r-lg: 20`. Add `--r-xl: 28` (**new**, sheets and hero) and
`--r-pill: 999px` (**new**). Cards are `--r-lg` (the prototype's 18 becomes 20). Inputs and small tiles `--r-md`.
Buttons and chips are pills. Nested radius is the outer radius minus the padding.

Elevation, three levels. Light theme uses a hairline plus a soft shadow. Dark theme uses a lighter surface and no
shadow.

| Level | Light | Dark | Use |
|---|---|---|---|
| 0 | `--bg`, no border | `--bg` | Page |
| 1 | `--surface`, `1px solid var(--line)` | `--surface` | Cards |
| 2 | level 1 plus `0 8px 24px -16px rgba(18,20,22,.35)` | `--surface-2` | Open card, sticky bars, dragged block |
| 3 | `0 30px 60px -30px rgba(18,20,22,.35)` | `--surface-2` and `1px solid var(--line-hi)` | Sheets, dialogs, toast |

### Colour, light (the site's, with fixes)

| Token | Hex | On | Ratio | Note |
|---|---|---|---|---|
| `--bg` | `#FAF6F2` | | | site |
| `--surface` | `#FFFFFF` | | | site |
| `--surface-2` | `#F4EEE8` | | | site |
| `--line` | `#EAE2DA` | | | site, decoration only |
| `--line-hi` | `#BDB3AA` | white | 2.06 | site. Fine for card edges. Not enough for an input's only boundary |
| `--line-ui` **new** | `#8F877F` | white | 3.54 | Input and unpressed chip borders, dashed check ring |
| `--ink` | `#121416` | paper | 17+ | site |
| `--ink-2` | `#4A4F55` | | | site |
| `--ink-3` | `#62676D` | surface-2 | 4.96 | **change** from `#6A6F75` (4.40 on surface-2). 5.31 on paper |
| `--signal` | `#FF8A6B` | ink text on it | 8.00 | site. A fill only. Never text on paper (2.15) |
| `--signal-ink` | `#A63A1E` | paper | 6.02 | site. 5.62 on surface-2 |
| `--focus` **new** | `#5B3FD6` | paper | 6.25 | Focus ring on light. The site's `--iris` |
| `--ok` **new** | `#12957F` | | | Fill for done states. White text on it fails (3.73): use ink or an icon |
| `--ok-ink` **new** | `#0C6B5B` | `#E3F4EF` | 5.64 | "Nathan replied", done text |
| `--err-ink` **new** | `#B3261E` | paper | 6.08 | Errors |
| `--night` | `#16181C` | | | Focus mode, note card. `--night-2: #1F2228`. `--cream: #F6EFE6` |
| `--night-ink-3` **new** | `#A9A39B` | night | 7.11 | Small text on night. Replace `#8F8A83` (5.19) for 13px hints |

Kinds (one colour and one emblem each, as on the near-me map: never reuse a kind colour for another kind):

| Kind | Graphic | Text or icon on tint | Tint |
|---|---|---|---|
| Workout | `#E8634A` | `#B8432C` | 16% of graphic on white |
| Mobility | `#7A5AF8` | `#5B3FD1` | same |
| Habit | `#12957F` | `#0C6B5B` | same |
| Nutrition | `#B27A0A` (**change** from `#D99A1E`, 2.44 on white, now 3.70) | `#94650C` | same |

Blocks with white text on them (**change**, all pass 4.5): Busy `#5C6167` (6.25), Good to train `#B8432C` (5.42),
Travel `#2F6A9C` (5.73), Rest `#0C6B5B` (6.42), Sleep `#2B2F4A` (13.06).

### Colour, proposed dark theme

Applied with `@media (prefers-color-scheme: dark)` on the portal only, with `color-scheme: light dark` and a
`theme-color` per scheme. No in-app theme switch: follow the system (Apple's dark mode guidance). Never pure black,
never pure white. Body and header backgrounds equal the theme colour (MARY phone rule 8).

| Token | Hex | Checked against | Ratio |
|---|---|---|---|
| `--bg` | `#121416` | | |
| `--surface` | `#1B1E22` | | |
| `--surface-2` | `#24282E` | | |
| `--line` | `#2F343B` | decoration | |
| `--line-ui` | `#6B727C` | surface | 3.44 |
| `--ink` | `#F6EFE6` | surface / bg | 14.66 / 16.18 |
| `--ink-2` | `#C9C2B9` | surface / surface-2 | 9.48 / 8.39 |
| `--ink-3` | `#A39D95` | surface / surface-2 / bg | 6.22 / 5.51 / 6.87 |
| `--signal` | `#FF8A6B` | fill, with `--on-signal: #121416` | 8.00 |
| `--signal-ink` | `#FFB39E` | surface / surface-2 | 9.71 / 8.60 |
| `--focus` | `#FF8A6B` | bg / surface | 8.00 / 7.25 |
| `--ok` and `--ok-ink` | `#3CC9A7` / `#6FDDBF` | surface | 8.05 / 10.17 |
| `--err-ink` | `#FF9A8F` | surface | 8.18 |
| Workout / Mobility / Habit / Nutrition | `#FF8F78` / `#A892FF` / `#3CC9A7` / `#F0B94A` | surface | 7.53 / 6.55 / 8.05 / 9.35 |
| Blocks | Same hues as light at 28% over `--surface` with a 3px left bar in the kind colour and `--ink` text | | 14+ |

In dark, the feedback card and focus mode can no longer be "the dark thing". The note card becomes `--surface-2` with
a 3px coral left bar. Focus mode uses `#0C0D0F` so it still reads as a different room. Avatar discs keep their pastel
fills in both themes with a `1px` `--line` ring in dark so they do not glow.

### Motion tokens

From `docs/ux/motion-and-gestures.md` recipe 4, matched to the site's names. The prototype has 14 durations and 3
curves used loosely. Use these.

| Token | Value | Use |
|---|---|---|
| `--t-instant` | 120ms | Press, colour, small fades |
| `--t-quick` | 220ms | Check fill, chips, toast, exits |
| `--t-move` | 320ms | Sheets in, card open and close, view change |
| `--t-scene` | 420ms | Card to focus mode, avatar step |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` | Site token. Default for things settling |
| `--ease-enter` **new** | `cubic-bezier(.05, .7, .1, 1)` | Things arriving (Material emphasized decelerate) |
| `--ease-exit` **new** | `cubic-bezier(.3, 0, .8, .15)` | Things leaving (Material emphasized accelerate) |
| `--ease-snap` | `cubic-bezier(.34, 1.56, .64, 1)` | Site token. Only after a gesture with momentum, and the check pop |

Exits are faster than entrances. Animate `transform` and `opacity` only. Nothing loops more than 3 times unless the
person is touching it. Reduced motion swaps to a 120ms fade or an instant state change. It never removes the state.

### Icons

One family: 24px grid, 1.8px stroke, round caps and joins, `currentColor`, no fill, in `assets/studio/icons.js`
style. Small size is a redrawn 16px grid at 1.8px (the kind emblems), not a scaled 24. The active tab is the same
outline icon in `--ink` with the coral bar above it. Do not mix filled glyphs in (the play triangle on Start is the
one allowed solid, because it is a media control). Every icon-only button has a text name. Emoji are not icons: the
flame, hand and faces are drawn SVG and stay that way.

### Animal avatars and scenes (for Goldsmith)

Read `docs/GOLDSMITH-MEMORY.md` and `docs/GOLDSMITH-MOTION.md` first. Rules for the portal:

1. 64-unit viewBox, a pastel disc, the head fills about 60% of it. Readable at 32px: test each at 32, 44, 64, 120.
2. Flat fills, at most four colours per animal plus ink `#121416` for eyes and mouth. No gradients, no outlines
   around the whole head.
3. No visible teeth, no real mascots, no copies of another app's characters (site rule).
4. Faces are calm or happy. Never sad, hurt, scolding or sick. This is the no-guilt rule in drawn form.
5. Rig, not a swinging path: ears, eyes and head are separate groups with joint origins. Blink every 5s, a 1px bob.
   A `go` class plays one hop and one ear wiggle. Loops rest after 3 cycles off screen or after 10s on screen.
6. The coach is one fixed animal that clients cannot pick. Today the coach is the fox and clients can also choose
   the fox. Reserve one for Nathan and take it out of the client list.
7. Scenes (hero, rest day, empty states): two or three flat depth layers, sky colour by time of day, one moving
   thing at most. Text never sits on a moving or high-detail area. Keep a clear zone in the left 60% for words and
   check the headline at 4.5:1 against the lightest and darkest pixel behind it. The measured clash today is the
   sun behind "Good afternoon" and the moon behind the Level chip.
8. In dark theme scenes drop to the night palette, and avatar discs get a hairline ring.

### Charts

1. Each chart answers one question, written as its title: "Did you keep up this week?", not "This week".
2. One summary sentence in HTML above or below every chart ("4 of 5 days fully done. Thursday was a rest day.").
   The drawing is `aria-hidden`. The sentence is the accessible version. No interaction is needed to get the facts.
3. Bars start at zero. Bar gap at least 4px. Bars at least 12px wide, round top 4px.
4. Colour is never the only signal. Missed, some, most and all in the heat grid differ by fill pattern too: empty
   with a dashed edge, a quarter dot, a half fill, a full fill with a check at sizes of 20px and up. Measured today:
   "missed" `#F3E3DC` is 1.25:1 and "some" `#FFC2AF` is 1.55:1 against the white card, so they read as blank.
5. Any mark that carries meaning has 3:1 against its background. Tracks behind rings use `--line-ui` at 40% in light
   (the current `--surface-2` track is 1.15:1 on white).
6. Labels are HTML at 12px or more, never scaled SVG text. Short axis labels (M T W T F S S). Familiar steps (0, 5,
   10). At most three grid lines.
7. Today's mark is the only one at full colour. Others at 40%. Future days are an outline.
8. Compare you with you: this week against last week, last 7 days against the 7 before. Never against other people.
   Say "up from 18" rather than only a percent. A drop is shown in `--ink-2` with a down arrow, not in red.
9. Scrubbing follows D6: whole plot is the target, arrow keys work, fixed readout box.
10. Mount animation: bars rise once, 600ms, staggered 30ms. Not again on re-render (measured OK today: 0 restarts).

---

## F. States the prototype lacks

Each state keeps the screen's frame so nothing jumps when data arrives.

**1. First run, Today with no homework yet.**
Header says "Welcome, Ana". The list area shows the Week one trail (D14) with three starter rows, then one card:
avatar by the start of the trail and "I'm putting your first week together. You'll see it here." Signed "Nathan".
No ring yet (show the animal where the ring goes). No streak, no zeros, no "0/0".

**2. First run, other screens.**
- Plan: the day column with a ghost block that says "Tap any hour to block it out" and the sleep bands drawn from
  defaults (10:30 PM to 6:30 AM) marked "Guess. Change it in Me."
- Nathan thread: one message from Nathan already there ("Send me a clip or a question any time. I read everything.")
  so the screen is never empty and the composer is obvious.
- Me, progress: the trail at week 1, records as empty outlined tiles with "Your first record shows up here", trends
  hidden until there are 14 days of data (a trend from 3 days is noise), badges all outlined with what earns each.

**3. Loading skeletons.**
Shown only if data takes more than 300ms, so fast loads never flash. Shapes match the real layout exactly: header
block 72px, note block, one 176px card and four 64px rows on Today. Blocks are `--surface-2` at `--r-md`, with a
1.2s opacity pulse from 1 to .6 (no travelling shimmer). Reduced motion: still. `aria-busy="true"` on the list and
one status line "Loading your day". After 10 seconds swap to state 5 with Try again. Never a blank white screen and
never the frame-only kind.

**4. Offline banner.**
A 40px bar under the header: "You're offline. Check-offs are saved on this phone and will sync." in ink on
`#FFF3D6`, `role="status"`. It pushes content down once when it appears (on load or network change, never because of
a tap). Check-offs, counts and timers keep working and queue locally. Each queued row shows a small cloud-off icon
until synced. Sending a clip is disabled with the reason under the button: "Needs a connection. I'll keep your clip
here." When back: bar turns teal, "Back online. All caught up." for 3 seconds, then leaves.

**5. Load failure.**
In place of the list: avatar, "I couldn't load your day." and a 48px "Try again" button, with "Your check-offs are
safe." beneath. No error codes. `haptic('warn')` only if a tap caused it.

**6. Upload failure.**
The bubble stays in the thread with the thumbnail, a red outline and one of these lines, plus "Try again" and
"Remove". The note and the file are kept.
- Lost connection: "The connection dropped at 62%. Nothing was lost."
- Too big: "That clip is 140 MB. The limit is 100. Trim it to the best 20 seconds and send that."
- Wrong type: "I can take photos and videos. That file is something else."
- Server: "That didn't go through on my end. Try again in a minute."
- Still shrinking a video: a first phase "Getting it ready, 40%" before "Sending, 12%". One ring, two labels.
Retry resumes if the storage upload supports it, else restarts and says so. Error text is `role="alert"`.

**7. Expired sign-in.**
Do not throw the person to a blank sign-in. A sheet slides up over what they were doing: "You've been signed out to
keep your account safe. Enter the code I just sent to a••@example.com." with the single code field and "Send a new
code". Whatever they had typed or counted stays in memory and on the device and is restored after the code is
accepted (rule 2). If it happens during a timer, the timer keeps running and the log is saved after sign-in. Code
entry allows paste and autofill (WCAG 3.3.8).

**8. Ended client (read-only).**
A calm bar under the header: "Your coaching with Nathan wrapped up on Mar 3. Everything here is yours to keep."
Today becomes "Your last week" (read-only list). Check circles, steppers, Start, Add block and the composer are
removed, not greyed out, so there is nothing that looks broken. Plan and Me stay readable. Me gains "Download my
history". One action in the bar: "Train with Nathan again", linking to `/fitness/book`. No streak is shown as lost:
it reads "Longest run: 23 days". Paused clients get the same frame with "Paused until Apr 1. See you then." and no
booking link.

**9. Coach with zero clients.**
Inbox: an illustration of the fox at an empty desk, "No clients yet." and one button, "Invite your first client".
The invite sheet takes a name and an email and shows exactly what the client will receive. Under it, a three-step
line: "Invite, they pick an animal, you assign week one." Clients tab shows the same card. No fake rows.

**10. Coach, invite sent but not accepted.**
The client row is dashed with "Invited Dec 20. Not signed in yet." and "Send the invite again" or "Copy link".

**11. Coach, all caught up.**
Inbox says "All caught up. 4 of 5 clients checked in today." and lists "Needs a nudge" below if anyone has gone 3
days without a check-off.

**12. Homework changed while the screen is open.**
If Nathan edits or adds homework while Today is open, do not move rows under the finger. Show a pill at the top of
the list: "Nathan updated today. Show". Tapping it applies the change.

**13. Slow or failed message send.**
The bubble appears at once at 60% opacity with "Sending". After 8 seconds or an error: "Not sent. Tap to try again."
The text is never lost.

---

## G. Copy pass

Voice: plain, warm, first person from Nathan wherever he is the one speaking. No hype. No guilt. No "should".

| Where | Now | Better | Why |
|---|---|---|---|
| Tab | Send | Nathan | A person, not a verb. It is where his replies live too |
| Tab | Week | Plan | It holds day, week and month |
| Tab (coach) | Uploads, Profile, Week, Progress | Inbox, Clients, Me | Coach has his own nav |
| Send title | Send to Nathan | Talk to Nathan | Covers messages and clips |
| Send intro | A form-check clip, a meal photo, anything you want eyes on. Up to 100 MB. | Send me a clip, a meal photo or a question. I read everything. | First person. The size limit moves to the picker |
| Drop zone | Record or pick a video or photo | Add a clip or photo | Shorter |
| Drop zone sub | On a phone this opens the camera. Videos are shrunk before they send. | Up to 100 MB. I shrink videos before sending so it's quick. | Says the limit where it matters |
| Select label | For which homework | What is this for? | Plain question |
| Select option | Something else | Just sharing | Warmer, same meaning |
| Status | Sent. Nathan usually replies within a day. | Sent. I usually reply within a day. | First person |
| Pill | Waiting for Nathan | Sent, not answered yet | Not blame-shaped |
| Feedback eyebrow | Nathan on your shadowbox, 3 rounds video | On your shadowbox clip | He is already shown as the sender |
| Feedback title | New feedback | From Nathan | The dot says "new" |
| Hero sub | 5 things left today. One at a time. | 5 for today. Start anywhere. | "Left" counts down. This invites |
| Section count | 5 left | 2 of 5 done | Count up, not down |
| Tag | Up next | Up next | Keep |
| Widget title | Streak | Days in a row | Plain words |
| Streak foot | 1 more for a week badge. One miss a week is forgiven. | One more day makes a full week. A missed day now and then doesn't reset it. | Says the rule kindly |
| Sleep foot | You should be asleep | Sleep window: 10:30 PM to 6:15 AM | No "should". Measured showing at 6:05 AM |
| Sleep foot | Bed in 6h 40m | Bedtime in 6h 40m | Clearer |
| Widget title | Next with Nathan | Next session | Shorter. The line under it names the place |
| Feel foot | One tap. Nathan uses it to adjust your homework. | One tap. I use it to adjust your day. | First person |
| Feel foot, picked | Nathan sees "good" and can lighten today if you need it. | Got it. If today needs to be lighter, tell me. | First person, gives a next step |
| Sore foot | Tap once for a bit, twice for very. Nathan plans around it. | Tap once for a bit sore, twice for very. I plan around it. | First person |
| Sore states | fine / a bit sore / very sore | fine / a bit / very | Fits one line (fixes defect 12) |
| Badge | 150 check-offs | 150 done | "Check-offs" is our word, not theirs |
| Badge | locked | not yet | Not a lock. Nothing is being withheld |
| Focus button | Skip ahead | Next round (timer) | Says what it does. Hidden on counters |
| Focus button | Done, log 6 | Log 6 reps | The action |
| Focus sub | tap for each one | tap once per rep | Clearer |
| Focus sub | goal hit | That's 10 | Less gamey |
| Focus hint | Phone on the floor under your chest: touch the circle with your nose on each rep. | Put the phone under your chest. Tap it with your nose each rep. | Shorter sentences |
| Focus hint | Tap the circle to pause. | Tap the circle to pause. | Keep |
| Sound toggle | Bell on | Bell: on | Reads as a setting, not a command |
| Counter label (a11y) | Counter | Count a rep. 6 of 10. | Says state |
| Celebration | Everything done today | That's everything for today | Warmer |
| Celebration | 7-day streak. Nathan can see it. | Day 7 in a row. I can see it from here. | First person. "Can see it" was faintly watchful |
| Celebration button | Nice | Done | Their word, not ours |
| Cheer | Nathan sent a high five / For keeping at it this week. | High five from Nathan / For showing up this week. | Tighter |
| Toast | 10 push-ups: not done | Unchecked 10 push-ups | Not a verdict |
| Toast | 10 push-ups: done, +10 XP | Logged 10 push-ups | XP cut |
| Week help | Pick a kind, then drag down a day to block it out. Tap a block to remove it. Your sleep comes from Me. | Tap an hour to block it out. Tap a block to change it. Sleep hours come from Me. | Matches the new behaviour |
| Block kind | Good to train | Free to train | Shorter on a small block |
| Month legend | Ring = homework done that day | Each ring is that day's homework | No equals sign |
| Progress | Your 12 weeks / 6 to go | Your 12 weeks / Week 6 of 12 | "To go" counts down |
| Recap title | A clean week | Every day so far this week | "Clean" judges the other weeks |
| Recap button | Share my week | Share this week | Fine either way. Never auto-prompt |
| Trends intro | The last 7 days against the 7 before. Bars are the last four weeks. | This week next to last week. Each bar is one week. | Plain |
| Trend row | 100% of it done in the last 7 days | 9 of 9 done this week | Real counts beat percents |
| Heat legend | missed / some / most / all | none / some / most / all | "Missed" blames |
| Me | Pick your animal / Nathan sees it next to your name. | Your animal / I see it next to your name. | First person |
| Me field | Name Nathan calls you | What should I call you? | First person |
| Me field | I usually sleep at / I wake up at | I go to sleep around / I wake up around | "Around" removes pressure |
| Me field | Remind me about homework at | Email me today's homework at | Says the channel |
| Me help | One email a day with that day's homework, once the portal is live. Leave it empty for none. | One email a day, at this time. Leave it empty for none. | Drop the preview aside in the live build |
| Time zone | America/Los_Angeles | Pacific time (Los Angeles) | Human names |
| Sign-in title | Your coaching | Your coaching with Nathan | Says whose |
| Sign-in sub | Homework, your week and form checks with Nathan. For invited clients. | Your homework, your week and my feedback, in one place. By invitation. | First person |
| Sign-in code | Type the 6-digit code we sent to | Enter the 6-digit code I emailed to | First person, one voice |
| Sign-in animal | It walks your trail every day as you finish homework. You can change it later. | It walks the trail with you. You can change it any time. | Shorter |
| Sign-in button | Start | Let's go | Friendlier at the one moment that earns it |
| Coach title | Coach desk | Inbox (and Clients) | Per the new nav |
| Coach | Waiting for you | To answer | Shorter |
| Coach | What she has blocked out, so homework fits around it. | Her week, so homework fits around it. | Shorter. Use the client's name, not a guessed pronoun |
| Coach | She read your last feedback. She high-fived back. | Ana read your last note. Ana sent a high five back. | No assumed pronoun |
| Coach form | What / How, in a line | Homework / One cue | Clearer labels |
| Coach form | Ask for a clip or photo | Ask for a clip or photo | Keep |
| Coach reply placeholder | What to keep, and one thing to change. | Keep: … Change: … (two fields) | Structure makes replies faster and better |
| Coach toast | Assigned to Ana, every day. Switch to Client to see it. | Assigned to Ana, every day. | Second sentence is preview-only |

---

## H. Sources

Read for this audit (fetched and read in full or in the relevant part, Dec 22 to 25, 2026):

1. Apple HIG, Playing haptics: https://developer.apple.com/design/human-interface-guidelines/playing-haptics
2. Apple HIG, Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
3. Apple HIG, Gestures: https://developer.apple.com/design/human-interface-guidelines/gestures
4. Apple HIG, Dark Mode: https://developer.apple.com/design/human-interface-guidelines/dark-mode
5. Apple HIG, Charts: https://developer.apple.com/design/human-interface-guidelines/charts
6. W3C, What's new in WCAG 2.2 (2.4.11, 2.5.7, 2.5.8, 3.3.8): https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
7. Nielsen Norman Group, Bottom sheets: https://www.nngroup.com/articles/bottom-sheet/
8. Nielsen Norman Group, Contextual swipe: https://www.nngroup.com/articles/contextual-swipe/
9. Nielsen Norman Group, Skeleton screens: https://www.nngroup.com/articles/skeleton-screens/
10. Steven Hoober, How do users really hold mobile devices (UXmatters): https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
    Note: 49% one-handed, 36% cradled, 15% two-handed of 780 observed. The author later withdrew the thumb-reach
    drawings and says people touch the centre most accurately. So this doc puts the main action in the lower middle,
    not in a "thumb arc".
11. web.dev, prefers-reduced-motion: https://web.dev/articles/prefers-reduced-motion
12. Material Components, Motion (durations, easing, springs): https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md
13. MDN, Navigator.vibrate: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate
14. Duolingo, Improving the streak: https://blog.duolingo.com/improving-the-streak/
15. Cultured Code, Things 3 features: https://culturedcode.com/things/features/
16. Oura, The new Oura app experience (five tabs to three): https://ouraring.com/blog/new-oura-app-experience/
17. WHOOP, The all-new WHOOP home screen: https://www.whoop.com/ae/en/thelocker/the-all-new-whoop-home-screen/
18. Linear, How we redesigned the Linear UI: https://linear.app/now/how-we-redesigned-the-linear-ui

In-repo research this builds on (already sourced and dated there):

19. `docs/MARY-MEMORY.md`
20. `docs/ux/touch-and-forms.md`, `motion-and-gestures.md`, `haptics.md`, `accessibility-mobile.md`,
    `app-shell.md`, `performance.md`, `builder-and-saas-patterns.md`
21. `docs/coach-portal.md` (TrueCoach, Trainerize, Everfit, Future, Hevy, Apple Fitness, the Duolingo streak
    research, the Mobbin streak review, and the two physical-activity meta-analyses)

Tried and not read (do not treat as support until read): Chrome's same-document view transitions guide (the claims
in D4 rest on `motion-and-gestures.md` rule 16 instead), Baymard's mobile keyboard article, NN/g's empty states
article, Material 3's navigation bar page (it needs JavaScript), and Apple's April 2025 Activity rings newsroom post.
Peloton, Nike Training Club and Strava were not read directly. Where Strava's kudos and Apple Fitness are named
above it is as a familiar pattern, not as cited evidence.

---

## Build order

1. P0 fixes 1 to 5 (about a day). The Week grid work is most of it.
2. Dialogs, focus return, toast, focus ring, text floor, block colours (P1 6 to 20, about a day).
3. Today's new order and the open-card list, with upgrades 13, 3, 8, 1 (two days).
4. Nathan thread with upgrade 12 and states F6 and F13 (two days).
5. Coach Inbox, Clients and the Assign sheet with templates, upgrade 20 (two days).
6. Tokens, dark theme, charts with upgrades 6 and 7 (two days).
7. Remaining upgrades and states by rank.

Before any of it ships: run the audit script again at 320, 360, 390, 430, 768, 1024 and 1440 and on one real iPhone
and one Android phone. Every row in section B must read zero.

---

## Applied 2026-12-25

Jane applied this audit to the repo build (`assets/studio/portal/**`, classes `pt-`), not to the prototype it was
written against. Each defect was reproduced on the repo build first (`njs-preview/jane2/before.json`), then measured
again after the change (`after.json`, from `jane2-shoot.js`: 848 checks, 0 failed, at 320x568, 360x740, 390x844,
844x390 and 1280x860, real touch input). "Before" is the repo build on the morning of 2026-12-25 at 390x844 unless
a width is given. The demo data follows the weekday: the run was on a Friday, when four things are due.

### Section B

| # | Item | Status | Before | After |
|---|---|---|---|---|
| 1 | Week grid traps touch | fixed | `touch-action: none`. Swipe up on a block: scrollY 0 to 0, blocks 9 to 9. Swipe up on empty grid: scrollY 0 to 0, blocks 9 to 10 (it painted). | `pan-y`. On a block: scrollY 457 to 640, blocks 9 to 9. On empty grid: 0 to 272, 9 to 9. Touch down alone: nothing. Hold 350ms then drag: no ghost at 200ms, armed at 460ms, blocks 9 to 10, scrollY unchanged. |
| 2 | Week is 640px wide on a phone | fixed | Grid 640px in 340 (390), 310 (360), 270 (320); 2 to 3 days visible. | One day and a 7-button strip under 700px: grid 340 in 356, 310 in 326, 270 in 286. Smallest strip button 55, 51, 45px. Swipe sideways: Fri to Sat. Seven columns from 700px. Page sideways scroll 0 at every size. |
| 3 | Block tap deletes; short blocks; clipped text | fixed | Tap: blocks 10 to 9, no sheet. 2 blocks under 44px (28px), 2 clipped. | Tap: blocks 9 to 9, the Change or Remove sheet opens. An hour is 44px, so 0 blocks under 44px in the seed; shorter ones get a 44px hit area and the short name. Clipped 0. |
| 4 | Animal step cut off at 360 | already fine in the repo build, made sturdier | 12 animals, 0 off screen, button inside the viewport at 320, 360, 390. | Same, and now the grid scrolls inside the card with the button always under it (button bottom 537 of 568 at 320, 390 of 390 in landscape). |
| 5 | `hidden` not hidden; Skip ahead on the counter | already fine in the repo build | 0 hidden elements shown; skip `display: none` on the counter. | Same. `nextSeg` also returns early off a timer, and a test pins both. |
| 6 | Focus mode not a dialog; Back; focus lost | part already fine, rest fixed | Dialog and modal, Tab stops outside 0. Back left the portal (`about:blank`). Focus after close: `body`. | Back closes it and stays on the page. Focus returns to the Start button that opened it. |
| 7 | Celebration and gate not dialogs | celebration already fine; gate fixed | Gate a `div`, 5 Tab stops outside it. | Gate is a modal dialog, 0 stops outside, Esc does not open the page behind. The toast is cleared before the celebration. |
| 8 | Focus mode in landscape and at 320 | fixed | 844x390: needs 530px in 390, top of content at -115px. 320x568: needs 591 in 568. | 844x390: fits 390 in 390, top at 0, two columns. 320x568: fits 568 in 568. Scrolls with a safe centre if it ever does not fit. |
| 9 | Counter label, live region, no way back | fixed | Label "Count one", 0 live regions, no -1. | "Count a rep. 6 of 10.", one status line, a -1 button (disabled at 0, so the row does not move). |
| 10 | Main button grows on first rep | fixed | +41px wide, row moved 20px. | 0px and 0px. "Log 1 rep". |
| 11 | Widgets rebuilt on each tap | fixed | Focus was restored by selector, but the node was replaced (3 of 3). | Same node, focus kept, for water, feel and sore (3 of 3) at all five sizes. |
| 12 | Feel and sore change height | already fine at the sizes measured; reserved anyway | 0px. | 0px. Sore chips 56px, words "fine, a bit, very". |
| 13 | Got it and High five back move the list | Got it already fine; High five fixed | Got it 0px. High five back: list jumped up 154px. | Both 0px. Three one-tap answers; the high five card stays with "Sent back". |
| 14 | Cards re-sort after focus mode | fixed | 1,3,4,5 became 3,4,5,1. | 1,3,4,5 stays 1,3,4,5. "Up next" moves in place. |
| 15 | Today is 3.6 screens | not done | 2,939px. | 2,897px. The new order is tied to the tab change, which is Jay's call. |
| 16 | Focus ring 2.15 to 1 | fixed | Coral on paper 2.15, on white 2.31. | Iris `#5B3FD6` on light, coral on night, two-tone on the sky. 118 Tab stops walked per size, 0 under 3 to 1. |
| 17 | Toast | part already fine, rest fixed | Hidden toast was already out of the tab order. Undo 36px, 4.2s. | Undo 44px, 6.0s, pauses on touch or focus, never over the control just pressed (measured 0 overlaps; the move-to-top rule itself is covered by a unit test). |
| 18 | Block text contrast | fixed | 6 failures on Week (3.12 to 4.45). | 0. Mary's fills. |
| 19 | Text under 12px | fixed | 8 on Today, 3 on Week, 2 on Progress, 1 each on Send, Me, coach and focus mode. | 0 on all 14 audited screens and sheets at every size. Chart words are HTML now. |
| 20 | Segmented switch 32px | fixed | 32px with a grown hit area. | 44px for real. |
| 21 | Day buttons under 44px, no shortcuts | fixed | 39.7px wide at 360. | 44px (two rows under 480px), plus Every day and Weekdays. |
| 22 | Checkbox row 28px | already fine in the repo build | 44px. | 44px. |
| 23, 24 | Coach nav and desk order | not done | | Jay's call (tabs). |
| 25 | Sore figure parts as small targets | fixed another way | 19px parts took taps. | The figure is a picture only; the chips are the controls. |
| 26 | Upload status far from the drop zone | fixed | Under the form. | 0 to 24px under the drop zone, `role="alert"` on failure, Try again and Remove. No Cancel: the contract has no abort. |
| 27 | Messages box | not done | | Needs the Nathan thread screen. |
| 28 | Reply box has no label | fixed | "Feedback for Marco". | "Reply to Marco about Shadowbox, 3 rounds". |
| 29 | Month days | not done | 41px `div`s. | Still not buttons. Days outside the month now pass contrast. |
| 30 | No sign out | already fine in the repo build | | |
| 31 | `buzz()` | already fine in the repo build | Through `haptic(kind)`. | Same, and the timer no longer fires one on its own. |
| 32 | Reduced motion read once | part | | Focus mode reads it at use; the rest still read it at load. |
| 33 | `--ink-3` 4.40 to 1 | fixed in the portal only | The roster line at 4.40 to 1 on the coach desk. | 0 failures. Overridden on the portal page; the site token is unchanged. |
| 34 | Loops without pause | not done | | |
| 35 | Six code boxes | fixed | 40px wide at 360. | One box, 56px, paste and code suggestion. No "Send a new code" yet. |
| 36 | Empty email | already fine in the repo build | | |
| 37, 38 | Hero sky objects; "should be asleep" | 38 fixed, 37 not done | | "Sleep window: 10:30 PM to 6:15 AM". |
| 39 | Ribbon 101px on phones | fixed | Two lines, about 100px. | One short line with a 44px switch. |
| 40 | Document | part | | `scroll-padding-bottom: 96px`. Type is still in px. |
| 41, 42 | Dark theme; chart twins | not done | | Trends now say real counts. |
| 43 | Nav dot label | fixed | `aria-label` on an `i`. | Screen-reader text inside the tab. |

Totals from Mary's own measures, all screens and sheets at all five sizes: touch targets under 44px 0 (by box and by
real hit area), text under 12px 0, contrast failures 0, sideways scroll 0, layout shift on each listed click 0px,
console errors 0.

### Section D (first five) and section F

| Item | Status | Proof |
|---|---|---|
| D1 Swipe right to complete | built | Follows the finger, arms at 35%, completes with Undo; a swipe up on a card scrolls the page; a short swipe springs back. Reduced motion: completes without travel. |
| D2 Day summary from the ring | built, without the pull-down | Sheet opens, Back and Esc close it, focus returns to the ring. |
| D3 One-tap replies | built | Got it, Will try (also sends "Will try."), Question (opens the thread with the box focused). 0px shift. |
| D4 Card grows into focus mode | built | View transition behind a feature test; none with reduced motion. |
| D5 Long-press quick log | built | 450ms hold with a filling ring, or the three-dot button; number, Did it all or Did part, note. |
| F1, F2 First-run states | built, without the "Week one" rows | `?state=empty`: no zeros, no 0/0. |
| F3 Skeletons | built | After 300ms only; `?state=slow` shows them; a normal load never does. |
| F4 Offline | built for check-offs | They stay, are marked, and are sent on reconnect (the coach then sees them). Other writes still undo with a reason. |
| F5 Load failure | built | `?state=load-fail`. |
| F6 Upload failure | built, without resume or Cancel | `?state=upload-fail`. |
| F8 Ended and paused | built, without an end date (no column) | `?state=ended`, `?state=paused`. "Download my history" makes a CSV on the device. |
| F9, F10 Coach with no clients, invite sent | built | `?state=coach-empty`. The invited row lasts for the visit (the contract has no list of invites). |
| F7, F11, F12, F13 | not done | Need auth, computed nudges or realtime work. |

### Section G

Applied wherever the label exists, except the tab names, the coach nav, the XP wording that depends on cutting XP
(the toast reads "Logged 10 push-ups, +10 XP" after focus mode), and the two-field coach reply.

### Left for Jay

The number and names of tabs; whether XP and levels stay; an animal kept for the coach; changing `--ink-3` for the
whole site; and whether a round ending on the clock may fire a haptic (it does not now).
