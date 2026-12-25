# Coach portal: build notes (wave 2 and 3 screens)

Written 2026-12-22 by Jane. The prototype `portal-v4.html` (a preview, never in the repo) is now a generated page at
`/fitness/portal` with its code split into modules. It runs on the demo adapter behind the fixed contract in
`docs/coach-portal-data-contract.md`. Nothing here was committed, pushed or applied to a database.

## Files

```
partials/studio/pages/fit-portal.html   the page's own shell: head, Preview ribbon, offline line, six empty screens, tab bar, toast
fitness/portal/index.html               generated from it by tools/build-pages.mjs (never edit by hand)
tools/build-pages.mjs                   PAGES['fit-portal'] (noindex: true); sitemap() now skips noindex pages
tests/studio/pages.test.mjs             the sitemap test accepts a noindex page: it must be out of the sitemap and say noindex
tests/studio/portal-derive.test.mjs     12 tests: dates and bitmask, dueOn, streak rules, week percent, XP, records, purity, no tracker, no navigator.vibrate

assets/studio/portal/
  app.js           boot, sign-in gate (email, 6-digit code, pick your animal), role routing, nav, toast with undo, offline line, day-complete card
  data.js          createData(mode): picks the adapter (?demo=1 is demo; else data-supabase.js; falls back to demo). Re-exports PortalError
  data-demo.js     every contract function in memory: Ana, her homework, 44 days of logs, blocks, uploads, messages, a session, Marco and Lena
  derive.js        pure functions: dueOn, streak, weekPct, xp, level, badges, records, trends, weekStats, weekRecap, calendars, date helpers
  util.js          $, esc, time formatting, the timed and counted unit lists
  portal.css       every portal style, all classes prefixed pt-; colours and fonts come from studio.css (fitness mode)
  views/today.js   hero scene and walker, feedback and high five, homework list, widgets (streak, week, sleep, water, next session, reps, feel, soreness map, badges)
  views/week.js    week grid (paint by drag, tap for an hour, tap a block to remove, undo) and month rings
  views/progress.js 12-week map, week recap and share, records, trends
  views/send.js    message thread, upload box (type and size check, progress, retry), sent list with feedback
  views/me.js      animal picker, name, sleep chart, time zone, reminder time, sign out
  views/coach.js   roster, the picked client's week and heatmap, high five, assign form, thread, inbox of uploads waiting for a reply
  views/focus.js   focus mode dialog: rep counter, round timer, demo figures, bell
  views/thread.js  the message thread shared by send.js and coach.js
  views/icons.js   every shared drawing and the kind, block, feel and soreness tables

Not Jane's (imported as is): avatars.js, avatars.css, errors.js, data-supabase.js, portal-config.js.
```

## How it fits together

- The page loads one module, `app.js`. It does not load `main.js`, so the event tracker never runs here; a test
  fails if any portal file mentions `track.js`, `event-intake` or `navigator.vibrate`.
- `ctx.S` is the render cache: the rows the adapter returned for whoever is on screen (the client, or the client a
  coach picked). Screens draw from it and never keep their own copy. `ctx.load(true)` asks the adapter again (it
  does so when the tab becomes visible again and when a message arrives).
- Every write is optimistic: the cache and the screen change, then the adapter is called through `ctx.attempt`.
  A thrown `PortalError` runs the rollback, shows `error.message` in the toast and redraws. Code `auth` returns to
  the gate.
- Each view exports `mount(root, ctx)` and returns `{ draw }`. Mounting writes the screen's fixed frame once, so
  typed text (messages, the note, the assign form) survives moving between screens; the inbox reply boxes keep
  drafts in `ctx.ui.drafts`.
- Haptics go through `assets/studio/haptics.js` only.
- Focus mode and the day-complete card are `<dialog>` elements opened with `showModal()`.

## Run and test

```
node tools/build-pages.mjs
node tools/build-pages.mjs --check
node --test tests/studio/*.test.mjs
python3 -m http.server 8765
```

Then open `http://localhost:8765/fitness/portal/?demo=1`. Any email and any 6 digits sign in.
`node /home/claude/jane-shoot.js` (outside the repo) drives the whole loop at 390 by 844 and 1280 by 860: 206 checks,
88 screenshots in `/home/claude/njs-preview/jane/`.

## Demo only

- The Preview ribbon and its Client / Coach switch (`data.demo.setRole`). The ribbon shows whenever `data.mode` is
  `demo`, including when the live adapter could not start. Focus mode carries its own small "Preview" tag because
  it covers the ribbon.
- "In this preview any 6 digits work", the empty-email shortcut, and "Switch to Client to see it" in the assign toast.
- `data.demo.failNext(code, message)` makes the next write throw (for testing undo). The demo also throws
  `offline` on any write while `navigator.onLine` is false.
- Seeded uploads have no file, so `signedUrl` answers `null` for them and the screen shows an icon.
- Pick-your-animal shows on every demo sign-in. Live, it shows once per browser per account (a `localStorage` flag,
  because the table gives every profile a default animal and has no "has picked" column).

## Known gaps

1. **Live mode is untested by me.** `portal-config.js` now holds a publishable key, so `/fitness/portal` without
   `?demo=1` starts the live adapter. I only drove the demo. The other owner's test "an empty publishable key throws
   unknown" in `tests/studio/portal-data-supabase.test.mjs` fails since that key was filled in.
2. `/fitness/portal/coach` from the plan is not a separate URL: the coach desk is the same page, chosen by role.
3. Coach desk has no screens yet for `invite`, `setClientStatus`, `saveSession` or editing an assignment. The demo
   adapter implements them; nothing calls them.
4. High fives use `messages.kind = 'highfive'`. The pending card shows until the client high-fives back.
5. Feedback has one stored state (`feedback_seen_at`, set by "Got it"). The "new" dot clearing after 2.5 seconds is
   kept for the visit only, not stored.
6. Fixed 2026-12-25 (see "Second pass" below): the week grid no longer takes over scrolling, and the block sheet is
   the keyboard path.
7. Loops (clouds, flame, water) run while their screen is shown and have no pause control. Reduced motion stops all.
8. Fixed 2026-12-25: Back closes focus mode and every sheet (`modal.js`).
9. `tools/check-headlines.mjs` reports the screen-reader-only `h1` as "overflows its box" (it is 1px by design).
10. Not added to `tools/build-preview.mjs` `ORDER` (that list is for modules `main.js` loads) or to `CHANGELOG.md`.
11. The roster line for a client who is not picked shows "Since <date>" or unread messages; the prototype's
    free-text line ("Kickboxing, twice a week") has no column in the contract.

## Second pass, 2026-12-25: Mary's audit applied

Mary audited the old one-file prototype; every defect was first reproduced and measured on this build
(`/home/claude/jane2-before.js`, numbers in `njs-preview/jane2/before.json`). The table of what was fixed, what was
already fine and what was left is in `docs/coach-portal-ux.md` under "Applied 2026-12-25". Nothing was committed,
pushed or applied to a database; the data contract and everything under `supabase/` are untouched.

New files

```
assets/studio/portal/modal.js     openModal(dlg, { opener, back }): showModal plus Back-closes-it (pushState, popstate) and
                                  focus back to the opener. openSheet(root, { title, body, opener }): a bottom sheet (a card
                                  from 700px) built on open and removed on close. Every layer goes through here.
assets/studio/portal/gesture.js   pure decisions: hold and slop numbers, swipeDay, snap30, paintSpan, spanError, cardSwipe,
                                  the offline queue (queuePut, queueHas) and toastSide
tests/studio/portal-ux.test.mjs   12 tests: those functions, the demo state switches, and the audit rules that can be read
                                  from the source (no touch-action none, hidden means hidden, no type under 12px, ...)
```

What changed, by file

- `app.js`: the gate is a `<dialog>` (no Esc or Back way out; one code box instead of six). The toast lasts 6 seconds,
  pauses while a mouse moves over it, a finger is on it or focus is in it, has a 44px Undo, is hidden for real when off,
  and goes to the top when the bottom would cover the control just pressed. Loading shows skeleton shapes after 300ms
  and a "Try again" card after a failed load or 10 seconds. Check-offs made offline stay on screen, wait in `ctx.queue`
  (kept in `localStorage` on the live adapter only) and are sent on `online`; other writes still undo themselves with
  the adapter's sentence. `ctx.frozen` is true for a client whose profile status is `ended` or `paused`.
  `ctx.ui` is reset on every sign-in or role change (homework order, picked day, answered cards).
- `views/week.js`: rewritten. One hour is 44px. Under 700px one day shows, with a strip of seven day buttons and a
  sideways swipe. Touch: nothing on touch down; tap empty space for the Add block sheet; tap a block for Change or
  Remove; press and hold 350ms then drag to paint (armed ghost, `haptic('select')`). Mouse drag paints at once.
  A change is add plus remove, because the contract has no update.
- `views/today.js`: rewritten around "a tap never moves the layout". The list keeps its order for the visit
  (`ctx.ui.hwOrder`); every card has an eyebrow line (kind, Up next or Done); widgets are built once (`frame`) and
  patched; the ring is a button that opens the day summary; swipe right completes (touch only); press and hold a
  circle, or the three-dot button, opens Log details; three one-tap answers under feedback.
- `views/focus.js`: view transition from the card (skipped with reduced motion or no support), a "-1" button, a tap
  zone over the lower 60% for reps, a live status line, landscape and short-screen layouts, and no haptic when a round
  ends on the clock (only when the client presses Next round).
- `views/send.js`, `thread.js`, `me.js`, `progress.js`, `coach.js`: Mary's wording, the upload failure line with Try
  again and Remove under the drop zone, sending disabled offline with its reason, empty states, chart words moved from
  SVG to HTML, the invite sheet for a coach with no clients, Every day and Weekdays shortcuts.
- `portal.css`: a "Second pass" block at the end. Portal-only token overrides on `body[data-page="fit-portal"]`:
  `--ink-3: #62676D`, block fills `--b-busy #5C6167`, `--b-free #B8432C`, `--b-travel #2F6A9C`, `--b-rest #0C6B5B`,
  `--k-nutrition #B27A0A`, and the new `--pt-focus #5B3FD6`, `--line-ui`, `--ok-ink`, `--err-ink`, `--night-ink-3`.
  `assets/studio/studio.css` was not touched.
- `derive.js`: `trends()` rows also carry `done` and `due`; the badge reads "150 done".

Demo state switches (demo adapter only, read once from the address)

```
/fitness/portal/?demo=1&state=empty         Ana's first day: nothing assigned, nothing logged, no messages
/fitness/portal/?demo=1&state=ended         coaching ended: every screen read only
/fitness/portal/?demo=1&state=paused        the same frame for a paused client
/fitness/portal/?demo=1&state=coach-empty   switch to Coach in the ribbon: no clients, the invite sheet
/fitness/portal/?demo=1&state=slow          reads take about 1.5 seconds, so the skeleton shows
/fitness/portal/?demo=1&state=load-fail     the first load fails once: "Try again"
/fitness/portal/?demo=1&state=upload-fail   the first upload stops near 62%; the retry goes through
```

Drives (outside the repo, need the server on 8765)

- `node /home/claude/jane-shoot.js`: the original loop, selectors updated for the deliberate changes, now 200 checks.
  It follows the weekday: the round timer is only driven on a Tuesday (the one day shadowbox and the hip flow are
  both due), and it does not run on a Sunday (no timed homework is due).
- `node /home/claude/jane2-shoot.js`: 848 checks at 320x568, 360x740, 390x844, 844x390 (all touch) and 1280x860, with
  real touch input for swipes and holds, plus the states at 390 and 320. Screenshots in `njs-preview/jane2/`.

Known gaps after this pass

1. Live mode is still untested by me, and the offline queue's `localStorage` path only runs there.
2. Not done from Mary's list: the four-tab client nav and three-tab coach desk, Today's new order (it is still 2,900px
   tall at 390), the dark theme, chart scrubbers, the expired sign-in sheet, the "Nathan updated today" pill, the
   sending bubble for slow messages, Cancel during an upload (the contract has no abort), month days as buttons, the
   pull-down for the day sheet, the "Week one" starter rows, and Keep/Change as two reply fields.
3. The soreness figure is now a picture only (its parts were 19px targets); the chips are the controls.
4. Loops still have no pause control.
5. The toast can sit over other controls for its six seconds on a very short screen (844x390); it only avoids the one
   just pressed.
