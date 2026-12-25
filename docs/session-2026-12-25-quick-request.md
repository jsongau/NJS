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
