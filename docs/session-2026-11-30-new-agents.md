# 2026-11-30: three new client agents, agent pages, the chat floater

## Decided (Jay said "go" to all three defaults)
1. First new agent is the **Lead agent**, drawn as a sea otter. Then the **Offer agent** (penguin) and the
   **Store agent** (hermit crab).
2. The chat floater ships scripted first, labelled "Quick answers" so it never passes as AI, and switches to a
   live model when Jay sets `ANTHROPIC_API_KEY` in Supabase and picks a model.
3. The AI agents menu regroups into three rows in customer order: Get customers (Lead, Offer, Store), Keep
   customers (Front-desk, Follow-up, Review), Run the place (Numbers, Back-office, Watchdog). "Your agent
   here" becomes a wide tile. No new top-level tab.

## Why the Lead agent first
- The catalog already sells `crm` ("CRM, conversions and referrals") and `lto` ("LTO landing pages") with no
  agent in the menu for either. The Store agent has no catalog feature yet: it needs a line in the private
  catalog source on Jay's Mac.
- The site already has the proof: three funnel templates and the `lead-intake` function.

## Plan of work
1. Lead portrait: three concepts drawn in parallel, Jay picks one from a frame sheet.
2. Page template at `/agents/<id>` from one data source, the Lead page, menu regroup, card links (each card
   splits into a pick button and a "See what it does" link, since a link cannot sit inside a button).
3. Floater, scripted shell first; live behind the key.
4. Offer and Store agents; pages for the six existing agents.

## Rules carried in
- Offer agent copy: real deadlines only. No made-up scarcity.
- Sea otter facts used are the sourced ones (floats on its back, wraps in kelp so it does not drift, pouch
  under the forearm for food and a rock, tool use, agile padded forepaws, heavy grooming). The "otters hold
  hands" claim was not in the sources read, so it is not used.
- New event names need the same three-place change (track.js, edge function, a new migration).

## Sea otter sources
- https://www.doi.gov/blog/12-facts-about-otters-sea-otter-awareness-week
- https://oceantoday.noaa.gov/seaotteranatomy

## Step 1 and 2 result
- Three Goldsmith agents drew three otters in parallel: A the floating catcher, B the harbour inbox, C nobody
  drifts off. Jay passed the choice to Ross. **Ross picked A**: it reads best at 48 px, and the card on its
  chest explains the job without a caption. B and C are not in the repo.
- One change to A after the pick: the forearms were lightened so they separate from the chest at small sizes.
  Known weakness left in: the pose reads as sitting up in the water more than floating on its back.
- The Lead page is built and tested. Agent pages carry no "current tab" mark (`nav: null`): the pages test
  requires a marked tab to link to the page itself.
- The agent card is a button, so the page link is a sibling laid over the bottom of the card (`.ag-cell`,
  `.ag-more`). The menu carries the link in its note line for now.
- Waiting: the menu regroup (needs the Offer and Store agents), pages for the related agents, the floater.
- Not run: the full-site layout audit (`tools/audit-mary.mjs`).

## Steps 3 and 4 (same day)
- Jay: "go, do all the others, pages for each, fan out". Built: the Offer agent (penguin) and Store agent (hermit
  crab), a page for all nine agents, the three-row menu, the grouped crew grid, and the floater.
- Fan-out: two Goldsmith agents drew one portrait each; two Mojo agents wrote four pages of copy each to the
  Lead entry's schema. Copy was merged after a lint (no prices, no dashes, heading rules).
- Copy decisions the writers made that Jay should confirm: the Store agent sends one cart reminder by default
  and never refunds or reprices; the Front-desk and Follow-up agents never cancel or move a booking; a second
  Back-office job is a second build; the Offer agent says plainly when a date is extended; the Offer page lists
  "Stripe or the payment link you already use" as the client's own tool.
- Cut: a Review FAQ line claiming review sites forbid asking only happy customers. It could not be checked.
- Penguin facts used (BBC Wildlife): gentoo, Adelie and chinstrap penguins build nests from pebbles and pass a
  pebble beak to beak to a mate. Not used: the "proposal" story, which the source calls unproven.
- Hermit crab facts used (BBC Wildlife): lives in a borrowed shell and carries it, moves to a bigger one as it
  grows, stalked eyes, larger right claw, may carry an anemone on the shell.
- Floater: scripted now. Live mode needs `ANTHROPIC_API_KEY` in Supabase, a new edge function with a per-visitor
  cap, and Jay's model choice. Still an open item.
- Sources: https://www.discoverwildlife.com/animal-facts/birds/why-do-penguins-give-stones-to-each-other ·
  https://www.discoverwildlife.com/animal-facts/7-things-you-never-knew-about-the-hermit-crab/
