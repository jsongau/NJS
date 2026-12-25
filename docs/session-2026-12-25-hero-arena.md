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
- (Replaced in the third pass.) Twelve reps opened a card with a booking link.
- The orbit of jewels left the hero (it covered the arena's controls). `nf-hero-also` adds four links under it.

## Second pass, same day: kicks thrown properly
Jay asked for pivots, hip rotation, better angles and curves. Each kick is now step, chamber and pivot, hip turnover,
contact, follow-through, recoil. A fifteenth pose number, `turn`, is how far the hips have turned: it swaps the hip
joints, narrows the torso, turns the standing foot and brings the kicking leg in front of the body past halfway.
A fading ribbon follows the fist or foot so the arc shows, and a small arc marks the pivot under the standing foot.
The bag swings less and cannot swing through the fighter.

## Third pass, same day: yoga shapes, auto play, no twelve
Jay: yoga should be warrior 3, cat, cow and sugar cane; do not make twelve taps look like twelve sessions; let people
keep tapping; add a button that plays it for them. The pips and the "That is twelve" card are gone. An Auto play button
and a booking link ("Train this with me") sit under the stage from the start. Auto play stops when the visitor picks a
move (Mary: auto-play yields). Sugar cane is a compromise in a side view: the hand hovers just above the mat.

## Fourth pass, same day: a woman, glutes, gloves, effects
Jay: make the fighter a beautiful woman, give her glutes, better gloves, a unique effect for each blow and posture,
and make hand and foot meet in sugar cane. Redrawn in `tools/draw-arena.py`: ponytail that sways, lashes, crop top,
high waisted shorts with the seat curving behind the hip, fuller hamstring and calf, gloves with thumb, strapped cuff,
stitching and highlight. Eight hit marks and five auras in `arena.js`. Sugar cane was solved numerically so the top
hand lands on the lifted foot; a cork block appears under the lower hand because her arm is shorter than her leg.

Then the round kick again: the hips now turn past square (`turn` 1.15 at contact, 1.38 on the follow-through), the
standing foot pivots until the heel faces the bag, and the turn throws wind streaks around her waist (`wind` in
`arena.js`) with pressure arcs behind the shin at contact.

Fifth pass: brunette, green eyes, a high long ponytail (Jay asked for a named singer's look; a real person's likeness
was declined, generic styling only). Then the lower body: the glute moved from the pelvis onto each thigh so it turns
with the leg around the hip, both cheeks show, and gradients shade every limb from the front. The ponytail now hangs
with gravity.

Sixth pass, after the second push: Jay said the round kick looked detached, did not travel left to right and leaned
too far. Rebuilt from written Muay Thai breakdowns (step out about 45 degrees, up on the ball of the foot, heel turns
to the target, kicking-side arm swings down, shin lands, posture stays tall). The kicking foot now lies in line with
the shin, the contact mark sits on the shin, and the standing heel lifts the right way when the foot has turned.
A headpiece per mode marks the change of focus.

Seventh pass: sound. Reused the labs' synthesized kit instead of adding audio files; a speaker toggle under the stage
mutes it (same stored setting as the labs). Sound is on by default but silent until the first tap.

Eighth pass: Jay said the round kick's leg still faced the wrong way. Cause: the glute is drawn on the back of the
thigh, so a horizontal leg showed the seat hanging underneath. Fix: once the hip has turned, the kicking thigh and shin
are mirrored along their own axis (`ar-over`), which rolls the seat to the top and shows the inside of the thigh.
The low kick became a switch kick (hop, swap feet, lead leg thrown; a seventeenth pose number turns the hips the other
way). Yoga is now warrior 2, tree, warrior 3, sugar cane; cat and cow are gone. Her hair stays the same in every mode
and yoga adds gold (headband, lotus, bangles, arm cuff, anklet). The mode switch became three illustrated plates.
A crash shipped to preview only: `sw` was read before it was declared, which froze every move until fixed.

Ninth pass: feet redrawn (heel, arch, ball, big toe with nail, ankle bone). Tree pose re-posed by solving for the
ankle so the sole rests on the inner thigh above the knee; a slow sway, gripping toes, and a vine-and-leaf aura.

Tenth pass: yoga flows. Each shape used to return to standing first. Now `via(from, to)` decides the passing pose
and the easing runs in then out so she does not stop in the middle. Auto play order became warrior 2, warrior 3,
sugar cane, tree, sit, which needs only one passing lunge.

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
