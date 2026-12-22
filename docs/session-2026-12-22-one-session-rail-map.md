# 2026-12-22 · One in-home session, progress rail, map floater

## What changed and why
- **One in-home session, $250.** Jay wanted a one-time option like a studio drop-in, but with him travelling to the
  client. Card under the 12-pack (`nf-once.html`), one line in the hero, one sentence in the pay FAQ.
- **Booking mode.** `/fitness/book?pack=1&loc=in-home` shows "One in-home session" and $250, hides the pace choice
  and the bonus AI session, and sends `meta.pack = "one-session"`. Prices stay on the button (`data-one-price`,
  `data-one-total`), never in the script (the leak test enforces it).
- **Progress rail** (1024px and up): seven dots on the left edge, a coral line that fills with scroll, labels and a
  Book button on hover or focus. Jump links land the heading 112px from the top. The sub-menu is hidden where the
  rail shows; phones keep the sub-menu.
- **Map floater.** A radar button bottom right (above the 12-pack bar on phones) opens a framed card: the near-me
  radar art, "Other gyms I recommend.", the four kind tiles and a link to the full map. Esc, the X or a click
  outside closes it. It slides aside when it would sit on a link or button.

## Decisions
- The 12-pack stays the main offer at $200 a session; a single visit is $250.
- If a client starts the 12-pack within 7 days of a single session, the $250 counts toward it (Jay applies it by
  hand; nothing tracks it yet).
- Tried and rejected the same day: a "House Call" name (the copy rule is "name the service"), and a dark map card
  inside the page (Jay: not congruent with promoting him as a coach, and too salesy).

## Traps
- `lead-intake` allow-lists `meta.pack`. The repo now lists `"one-session"`, but **the function must be deployed**
  for the value to be kept. Until then a single-session request arrives with no Pack line.
- The floater's step-aside never fired in a 19-stop desktop scroll, so it is unproven on a real overlap.

## Proof
- Tests: 68 pass, 8 skipped, 0 fail. `build-pages --check`: up to date. Headline audit and Mary's audit clean on
  `/fitness/` and `/fitness/book/`.

## Next
1. Deploy `lead-intake` with the new pack value (needs Jay's OK), then send one test request.
2. Record single-session to 12-pack upgrades (a column or an event) so the credit can be measured.
3. Put the rail and floater on the other fitness pages if Jay likes them.

## Later the same day: weekly programming widget
- The six-week grid art in the 12-pack header is replaced by `partials/fitness/nf-rx.html` (styles `.rx-*`, script at
  the end of `fitness.js`). Headline: "I coach the session. I program your week." Three facts under it: Assess,
  Coach, Program.
- A statement under "This week I see" rolls to the next every 5 seconds and re-programs the example week. It pauses
  on hover or focus, runs only on screen, and stops once the visitor picks from the dropdown. Off under reduced motion.
- Each statement programs one accessory and one more piece of work with Jay. "Add this session" goes to
  `/fitness/book?pack=12&pace=2`, the only second-session booking that exists.
- Rejected on the way: a dark card, pill buttons (they stretched the card), and the word "homework".
- Still open: the "Why twice a week" section and the "Twice a week is the foundation" strip now clash with this.
- The statements, reasons and example days are illustrative and labelled as an example week. `art-weeks.html` is no
  longer used on any page.

## Reversed: the progress rail
- Removed the same day at Jay's request, on the fitness home. The sticky sub-menu is back on desktop. The map floater stays.

## Hero and the one-session floater
- The one-session card left the page body. It is a bottom-left floater now (`nf-osf.html`), mirroring the map floater on the right.
- Hero: new lede in the head-coach voice, second button "See your week with me", three animated pillars (I assess, I coach, I program) in place of the 12 / 3 / 9 numbers, and four kind jewels orbiting the art. Clicking a jewel names what it adds and links to its page.
- Trap: `.hp` is the honeypot class in `studio.css` (1px, off screen). The pillars first shipped with that name and vanished. They are `.hcp`.
- An open floater sits above the sticky sub-menu (`z-index: 45`).

## Reversed: the one-session floater
- Jay found it too salesy. The single session is back as the quiet card under the 12-pack (`nf-once.html`). The hero pillars and orbit stay.

## Booking page
- The panel opens on "The 12-pack" with the total showing, not "Nothing picked yet". A switch picks the 12-pack or one session at the visitor's place; one session selects in-home and shows $250.
- "Have a code?" takes a promo code. It is sent as `meta.promo` (3 to 16 capital letters and digits) and never changes the total on the page.
- Place buttons use the gym emblems from the map. In-home training is a dark card with a gold frame.
- Phones have no panel, so the switch is repeated at the top of step 1 and the promo field sits in the details step.
- Needs the `lead-intake` function deployed for `one-session` and `promo` to be kept.

## lead-intake v7 deployed
- Trap found: the deployed function (v6) was ahead of the repo file, which lacked the in-home page fields and the `sponsor` door. Deploying the repo file would have removed live features. v7 was built on the deployed v6 source plus three lines, and the repo file now matches what is live.
- Rule: before any `lead-intake` deploy, fetch the deployed source and diff it against the repo.
- v7 adds pack `one-session` and `meta.promo`. Not yet proven with a real request.
