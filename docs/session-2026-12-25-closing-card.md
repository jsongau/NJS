# 2026-12-25: the closing card ("Twelve weeks from now")

Jay sent a screenshot of the flat coral card with a stick figure and six week flags: "it still don't look good",
then "better svgs do actually design it with designers for the last part".

## What changed
- Card: sunset wash on the same coral, dot texture, the engraved corner frame, a tag, a second link to the coach
  page, three fact chips. Shared by every fitness page.
- Scene (Goldsmith), built on the motion handbook:
  - Staging: three acts in one 12 second loop (climb, top, let go). One thing leads at a time.
  - Arcs: thighs, shins and arms rotate about their joints. No mirrored flipping.
  - Follow-through: headband tails and flag cloth lag what they are attached to.
  - Anticipation and overshoot: each flag dips, overshoots, settles.
  - Squash and stretch: the cheer jump and its shadow.
  - Depth: far range, sun clipped to the sky above the ridge, near range, ridge, flags, figure. Edges fade through
    a mask so nothing ends on a hard line.
- Fix: the old art showed six weeks under a headline about twelve.

## Traps
- `offset-path` cannot read the SVG path: the same path string lives in the SVG (twice, plus the clip) and in CSS.
- Flags and the runner are synced by arithmetic: flag i rises at i * 0.49s + 0.42s because the climb takes 49% of 12s.
  Change one and the other must follow.
- The first lesson of the day: when Jay names a look for one page, ask whether he means the whole side of the site.

## Next
- The rest of the fitness home (hero, focus picker, open times, coach strip, questions) still has the old look.
