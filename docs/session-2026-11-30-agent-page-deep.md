# 2026-11-30: agent pages, third pass (the "deep" set)

Jay: "Even more and make sure all agents - fan out". Each of the nine pages gained three more sections,
built in parallel by nine agents from one brief, after "how it ships" and before the related agents.

| Agent | A day with it | Working with the others | Is it right for you |
|---|---|---|---|
| Lead | 24-hour dial at a dance studio | Four lanes, one barbershop customer | Five questions, six verdicts |
| Offer | The last day of an offer, hour by hour, with the "extend" branch | Four-lane relay | Four questions |
| Store | Six parcels on a belt through a day | Five steps down four lanes | Five questions, setup slip |
| Front-desk | Person and agent lanes across opening hours | Route with an "alone" switch | Five questions |
| Follow-up | One Tuesday's queue: planned, sent, replied, done | Five steps, "without it" lines | Five questions |
| Review | Sun arc with eight stops | Four lanes by six steps | Five questions, seven verdicts |
| Numbers | A week ring ending in the Monday email | Four lanes | Five questions |
| Back-office | Dial plus the roster sheet and log tape | Five-step relay | Three-stop meter |
| Watchdog | Seven night windows | It reads each partner's log | "A good next agent", never first |

## Why
- Internal links: every page now links to its three partners in body copy, not only in the related cards.
- The fit check tells some visitors "not yet" and points them at a better first agent. That is the honest
  version of a qualifier, and it sends people deeper into the site instead of to a form they should not fill.

## Decided
- Separate files (`<id>.deep.*`) because the first set's CSS files were already at their size limit.
- The page menu gained two links (Day to day, Is it a fit), not three: eleven links would not fit at 1024px.
- The Watchdog page says it needs at least one agent to check. The brief said "works alone too"; the agent
  caught the conflict with `agents.json` and followed the data.

## Traps
- `studio.css` paints a plain `.btn` ink on transparent, which makes it invisible on a dark panel. Use a
  more specific selector inside dark sections.
- Several files sit within a few bytes of 14 kB. Cut before adding.

## For Jay to confirm (shown in samples, not spelled out in `agents.json`)
- Quiet hours: Lead 9 pm to 8 am; Review asks held 8 pm to 8 am; Follow-up replies in quiet hours answered at 8 am.
- Lead: email for form enquiries, text for ad leads and missed calls; finds an existing contact, does not make a second.
- Offer: a 9 am last-day send; a note to the list when the owner moves the date; summary held until the real close.
- Store: a one-hour wait before the cart reminder; no reminder if the shopper orders first.
- Front-desk: an answered question raises no alert, only a log line; daytime handover reaches the owner by text.
- Follow-up: a closing note with the day's counts; a customer's new time goes to the owner as "OK to move it?".
- Review: the agent posts a thank-you reply once approved.
- Numbers: it reads nightly and may ask the owner mid-week where a number lives.
- Back-office: the roster run holds the whole roster while one row has no name and asks once.
- Watchdog: an unapproved fix is repeated in the next morning's note.
- All: "agents do not message each other; they hand off through your calendar, CRM or log".

## Next steps
1. Jay reviews and pushes (branch on the Mac, commands in chat).
2. Fold the confirmed behaviours above into `agents.json` so the pages, the floater and the live chat agree.
3. Still open: "deploy the chat", the first real row in `leads`.

## Follow-up the same day
Jay said go. The behaviours listed above went into `agents.json` as `settings`, worded as starting defaults the owner can change. One was left out on purpose: the Review agent posting a thank-you reply itself. The data only says nothing is posted without approval, and who presses post is Jay's call.
