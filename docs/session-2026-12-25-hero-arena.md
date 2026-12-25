# 2026-12-25 · The hero arena

## What Jay asked
He disliked the yellow on the HIIT and engine jewel, and wanted the hit-the-bag widget to be far more detailed: a
fighter closer to a fighting game, with a switch between boxing (punches), kickboxing (kicks and knees) and yoga
(meditation), crawlable, and leading to a booked session.

## What changed
- Run and HIIT kind colour: amber `#B8730A` became cobalt `#2E6BE6` in every place it was set (map pins, cards,
  tiles, menu, jewels). New emblem: a heart with a pulse line.
- `partials/fitness/art/art-arena.html` and `art-arena-ui.html`, drawn by `tools/draw-arena.py`. The figure is in the
  page in his stance, with every move as a real button and every mode with a line of copy and a link.
- `assets/studio/arena.js`: poses as fourteen joint angles, forward kinematics, moves as timed steps with a wind-up,
  a fast strike, a freeze on contact and a recovery. The bag is a damped spring. The lowest body point is placed on
  the floor each frame, so no pose stores a height.
- Twelve reps open a card: "That is twelve" and a booking link carrying the mode as `focus`.
- The orbit of jewels left the hero (it covered the arena's controls). `nf-hero-also` adds four links under it.

## Second pass, same day: kicks thrown properly
Jay asked for pivots, hip rotation, better angles and curves. Each kick is now step, chamber and pivot, hip turnover,
contact, follow-through, recoil. A fifteenth pose number, `turn`, is how far the hips have turned: it swaps the hip
joints, narrows the torso, turns the standing foot and brings the kicking leg in front of the body past halfway.
A fading ribbon follows the fist or foot so the arc shows, and a small arc marks the pivot under the standing foot.
The bag swings less and cannot swing through the fighter.

## Decisions
- Built in SVG and plain JS, no library: it stays crawlable, weighs about 20 KB, and needs no art pipeline.
- Rejected for now: three.js with a rigged 3D character (real fighting-game look, but 500 KB or more, a model and
  motion-capture clips to license, and nothing for a crawler to read). Rive is the middle path if Jay wants
  hand-drawn character art: it needs an artist-made rigged file.
- Yoga hides the bag and gloves and slows the idle; the counter still counts holds toward twelve.

## Traps
- `LEN`, the shoulder offsets (7 and -5, 54 up) and hip offsets (5 and -5) are written twice: in the generator and
  in `arena.js`. Change both or the limbs detach.
- `.hp` is still the honeypot class. The arena uses `ar-` only.
- The old `mountCombo` in `fitness.js` and `art-hero.html` are unused now but left in place.

## Not checked
- Haptics and feel on a real phone. Frame rate on an old phone.

## Next
- Jay to judge the figure. If he wants true fighting-game art, pick Rive or 3D and plan it.
- Backend: one real test lead, then the leads and events dashboard (plan first).
