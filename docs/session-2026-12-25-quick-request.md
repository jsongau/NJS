# 2026-12-25 · Quick request on the fitness home

## Why
Jay asked how a course seller's page gets people to checkout, and whether ours could be as seamless. Findings:
- That page repeats one button, shows the price everywhere, and puts a guarantee beside the button. It sells a cheap
  one-click product; ours is a request for a high-ticket service, so only part of it transfers.
- Our own numbers (studio_events, Nov 3 to Dec 25): 239 sessions from about 48 visitors; 61 fitness sessions from
  about 18; about 5 visitors reached booking; 3 started the steps; 0 requests; `leads` has never had a row. One
  visitor made 79 of the sessions. So no split test is possible: the constraint is traffic, not the checkout.

## What was built (concepts A and D of four)
- A sheet opened by the hero button and the arena link: focus pills, five place pills (online included), name,
  email, optional phone, then a pass with the three next steps.
- No change to `lead-intake` (live v7 matched the repo). The lead is a normal `train` lead; the message says no day
  or time was picked.

## Decisions (Ross)
- Email stays required: the table and the function require it, and the reply is by email.
- No new promises. "I text you within a day" and "You pay after I confirm" from the mockups were left out until Jay
  confirms them.
- Not built: the phone booking bar (Jay removed a floater on Dec 22), price at the start of booking (reverses his
  Dec 23 call; his to make), client quotes (need real ones with written permission).
- 9Round is 24 half-hour sessions; the sheet does not state session counts, so nothing there is wrong for it.

## Not checked
- A real request against the live function: the workspace cannot reach Supabase. Checked with a mocked backend and
  by reading the live function's validation. Jay should send one real request after the push.

## Next
- One real test lead. Then traffic: search pages, a reel from the arena. Then the events and leads dashboard.

## Later the same day: hero stack, doors, and the sheet's second round

**What changed**
- Fitness hero: pack card, a small arena that plays a demo, and a pass card. Tapping the arena moves it into a `<dialog>` (`arx`) at full size, in the mode that was tapped; closing moves it back. The slot keeps its height.
- Doors (`doors-biz.html`, `doors-fit.html`): each home links to the other; the current one is marked `data-here` (not `aria-current`, which a test reserves for the header tab).
- Quick sheet: nine goals, up to two. Jay's list: no Muay Thai, no Reformer Pilates, "Mobility", plus two more. The two added (Clubs and maces, Core strength) were Claude's guess at "2 more modalities": confirm with Jay.
- Places: Los Angeles (coming soon, spelled out) and "A place you choose" (was "My place").
- Two ways out: send the request, or "Pick my day and time now" to `/fitness/book` with place and goals in the link. Los Angeles cannot be booked yet, so that button is disabled there.
- `PICKS`, `PICK_MORE` in the builder; `FOCUS`, `SLUG`, `EXTRA` in `booker.js`. The booking page had its own nine-name list that still showed the removed goals: fixed.

**Traps**
- `leads_location_check` on the live table allows only brea, rancho-santa-margarita, corona, online. `lead-intake` accepts `in-home`, so every in-home booking fails at insert. Not fixed: needs a migration and Jay's OK. The sheet sends no `location` for its two extra places to stay clear of it; the booking page's in-home path is still broken.
- `lead-intake` drops focus ids it does not list (`clubs`, `core`), so both forms also write those names into `message`.
- A 44px link laid over the pill row swallowed taps on the pills: "See this place" sits in the row instead.

**Next steps**
1. Migration: add `in-home` to `leads_location_check`. Then one real test request (the table has never had a row).
2. Add `clubs` and `core` to `FOCUS` in `lead-intake` (diff against the live function first).
3. Pages for the two new goals, or change them once Jay confirms which two he meant.

## Evening: the sheet's second look
Jay, from a screenshot of the live sheet: not so boxy, sleeker, no pills. Soft filled tiles (no ink borders or hard shadows inside the sheet), goal tiles with the picker's icons built through `<!--@nf-quick-goals-->` from `PICKS`, two-line place tiles, two columns at laptop sizes. Two faults found in his screenshot and fixed: the sheet was taller than a 610px-high window, and the scrolling box took focus and drew an outline around the whole sheet. Still open: the pass card's buttons keep the outlined look; the in-home database check.
