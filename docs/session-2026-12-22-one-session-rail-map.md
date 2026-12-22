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
