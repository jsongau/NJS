# 2026-12-24: price at checkout, member inquiry, sourced "Why" section

Jay: make the price a mystery until checkout, then "Temu slashes", plus an opt-out for people who already have
the gym membership that leads to a pricing inquiry with a "fitness manager may contact me" box. He had the
persona Ross decide the four open questions, then said "go make everything".

## Decisions (Ross)
1. No invented "was" prices. California law (Business and Professions Code 17501) and rule 4 both forbid them.
   The only real comparison today: twelve single in-home sessions at $250 ($3,000) against the $2,400 pack.
2. Gym membership value: only from the gym's own published price. None is on file, so gym lines say "Included".
3. Contact box wording covers both readings: "Nathan or the gym's fitness manager may contact me about my request."
4. Prices come off the pack panel, place cards, the FAQ and JSON-LD. The single in-home session keeps $250 on its
   card, because that real price is what makes the comparison true.

## Built
- `pricefx.js` and `.px-*`: the reveal card on the last booking step (lines tick in, slash, count-up, stamp).
- Panel total reads "At checkout" until that step.
- Member inquiry: no backend change. `meta.member` was already allow-listed; the consent sentence is saved at the
  start of `message`. Rejected: a new `manager_ok` field, because it needs a full `lead-intake` redeploy for one
  boolean. Add it the next time the function changes, and fix the notify line that says "(free trial)".
- Reveal and opt-out use the existing `book_step` event with a detail, so no event migration was needed.
- "Why" section: three cards rewritten from two sources that were read (UCL news page on the habit study, CDC adult
  guidelines). It now argues for a fixed day and starting with one session; the old cards claimed things no source
  supported ("start where you left off", "six weeks ... clothes fit differently").

## Traps
- A root data attribute and a checkbox shared the name `data-px-member`. The checkbox is `data-px-mem`.
- `.bk .sum .bk-total b` paints gradient text; anything else placed in `.bk-total` must reset background-clip.

## Needs Jay
- A real single-session rate at each gym, and each gym's published membership price, to unlock gym comparisons.
- Confirm each gym's fitness manager will take these inquiries.
- After two weeks, compare `book_step` step3 against `price_reveal` and `lead_sent` to see if hiding the price helps.
