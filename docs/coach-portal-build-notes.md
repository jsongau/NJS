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
6. The week grid still takes over touch scrolling inside the day columns (as in the prototype), and painting has
   no keyboard path. Short calendar blocks are under 44px tall.
7. Loops (clouds, flame, water) run while their screen is shown and have no pause control. Reduced motion stops all.
8. Back does not close the focus dialog (Mary's rule 5 asks for it). Esc and the close button do.
9. `tools/check-headlines.mjs` reports the screen-reader-only `h1` as "overflows its box" (it is 1px by design).
10. Not added to `tools/build-preview.mjs` `ORDER` (that list is for modules `main.js` loads) or to `CHANGELOG.md`.
11. The roster line for a client who is not picked shows "Since <date>" or unread messages; the prototype's
    free-text line ("Kickboxing, twice a week") has no column in the contract.
