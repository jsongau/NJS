# Goldsmith motion handbook: making animal SVGs move like the animal

For Goldsmith, the SVG and icon agent. Read `docs/GOLDSMITH-MEMORY.md` first (anatomy, posture, the 48 px
test), then this file before animating any creature. Written 2026-11-30. Every fact below was read at the
source listed at the bottom; the "how to do it in SVG" notes are working method, not sourced facts.

## 1. The rule that comes first

Pick the **one movement only this animal makes** and build the loop around it. A blink and a breath fit any
creature. The signature movement is what makes a 64 px tile read as a pigeon and not a generic bird.

| Animal (agent) | Signature movement | Source fact |
|---|---|---|
| Dog (Watchdog) | Inner brows lift; ears lead, head follows | Dogs have a muscle that raises the inner eyebrow intensely; wolves lack it |
| Owl (Front-desk) | The head turns and bobs, the eyes never move | Owl eyes are fixed in position; the neck turns up to 270 degrees; a few head bobs let it judge distance |
| Pigeon (Follow-up) | Head thrusts forward, then holds still while the body catches up | Two phases, thrust and hold, about five to eight times a second when walking; the hold keeps the view from blurring |
| Cat (Review) | The tail tells the mood | High tail: confident and friendly. Question-mark tip: greeting. Slow sway: about to pounce. Twitch: irritated |
| Octopus (Numbers) | A bend travels from the base of the arm to the tip | One command sends a wave of contraction base to tip; the arm forms a temporary "elbow" to bring things in |
| Elephant (Back-office) | Slow, steady ear flaps | Thermoregulatory flapping is slow, rhythmic and sustained, and carries on while feeding or resting |

## 2. What each animal must never do

- **Owl:** never slide the pupils sideways. To look somewhere, rotate the whole head.
- **Pigeon:** never bob the head up and down like a nod. It goes forward and back, and is still for most of the cycle.
- **Cat:** no fast tail whip or puffed tail on a brand character (whip is strong arousal, puffed is fear). No twitching while being "petted" by the cursor.
- **Octopus:** no rigid arms that swing from a shoulder. No fixed elbows: the bend point changes every time.
- **Elephant:** no fast ear flutter; fast reads as an insect wing. Keep it slow and even.
- **Dog:** no white of the eye, pinned ears or wrinkled muzzle (see the posture table in the memory file).

## 3. The twelve animation principles, and how each lands in an SVG

Definitions are from Adobe's summary of the twelve principles.

| Principle | What it is | In an SVG portrait |
|---|---|---|
| Squash and stretch | Distort to show weight or flex while volume stays the same | Scale X up when Y goes down: `scale(1.04, .96)`. Use on chests, cheeks, a landing paw |
| Anticipation | A small move the other way before the action | Ear tips back 6 degrees before snapping forward. One extra keyframe at 5 to 10 percent |
| Staging | Lead the eye to the one thing that matters | Only one part acts at a time. Background stays still or drifts very slowly |
| Pose to pose | Draw the key poses, then fill between | Write the keyframe table first (second, pose, parts). Then the CSS |
| Follow-through and overlap | Parts keep moving after the main action, at different rates | Give fur tufts, ear tips, tails and whiskers the same keyframes with a delay of 60 to 120 ms |
| Ease in, ease out | Speed up gradually, slow before stopping | `ease-in-out` by default. Linear only for wheels, belts and conveyor motion |
| Arcs | Real movement follows curves | Rotate about a joint (set `transform-origin` at the joint). Avoid straight `translate` for limbs |
| Secondary action | A smaller move that supports the main one | Tail sway while the head turns; a blink at the end of a head turn |
| Timing | Frame count sets the speed; depends on size and weight | Big animals move slowly: elephant ear 2.5 to 4 s, mouse whisker .2 s |
| Exaggeration | Push past reality so it reads | At 64 px a real blink is invisible. Double the travel, keep the timing |
| Solid drawing | Volume and weight, no mirrored "twins" | Never give both ears, both brows or both eyes the same delay. Offset one |
| Appeal | A character you want to watch | One small surprise per loop (the single raised brow) |

## 4. Bodies in motion (for walking or full-body scenes)

From the University of Minnesota veterinary anatomy notes on gaits:
- At a **walk** the centre of gravity shifts left and right, and the trunk, head and tail swing side to side
  to keep balance. Fast gaits have less side-to-side sway.
- Lowering the head and neck moves the weight forward; raising the head moves it back; turning the head moves it
  sideways. So a head turn should be answered by a small body lean.
- **Canter and gallop** are asymmetrical: left and right limbs do different things, and the animal is "on a
  lead". Walk, trot and pace are the others.
- As speed rises, fewer feet are on the ground at once, and legs fold more on the forward swing.

Footfall order for each gait is not recorded here: the source read did not state it. Look it up and add it
before animating a walk cycle.

## 5. Octopus arms in detail

From the Frontiers for Young Minds article on octopus arms:
- No stiff skeleton: every segment can bend, twist, lengthen and shorten.
- Reaching: contraction travels from base to tip, stiffening and stretching the arm. The brain mostly sets the
  speed and the angle at the base.
- Fetching: the arm splits into three parts and bends at a temporary joint "parallel to an elbow". The tip
  section acts as the hand.
- About 300 suckers per arm; they sense texture and taste. Two thirds of the animal's nerve cells are in the arms,
  and most routine arm movement is run by the arm itself.

In SVG: draw each arm as 4 to 6 nested groups, each rotating about its own base. Give every segment the same
keyframes with a growing delay (0, 90, 180, 270 ms) so the bend travels outward. That is a travelling wave, and
it is what stops an arm looking like a hinged stick.

## 6. Loop design

- Put every part on **one clock** (one loop length, for example 12 s). Parts on different lengths drift, and a
  brow ends up rising mid-blink. Ambient extras (clouds, lamp flicker) may run on their own.
- Aim for 5 to 8 beats per loop with rest between them. Rest is most of the loop.
- Order inside a beat: eyes, then ears or brows, then head, then body. Smaller and lighter parts go first.
- The hover or "doing the job" state is a second, shorter loop (2 s on the Watchdog) on the same parts. It
  replaces the idle animation on those parts, so check both.
- Write the beat table in the memory file when a portrait gets a new loop.

## 7. Engineering rules

Sourced (web.dev animations guide, MDN animation performance):
- Animate **`transform` and `opacity` only**. They are handled at the compositing stage and skip layout and
  paint. Properties that change geometry or position (`left`, `margin`, `width`, `font-size`) trigger style,
  layout and paint, and cause dropped frames.
- The budget is 60 frames a second, 16.7 ms per frame for everything.
- Blurs and shadows are expensive to paint. Do not animate a blurred or shadowed shape's size.
- `will-change` is a last resort for a measured problem, not a default.

Working method in this repo:
- `transform-box: fill-box` plus a percentage `transform-origin` puts the pivot on the part itself. Without it
  the pivot is the corner of the whole picture.
- A part that carries a `transform` attribute (like the eye groups) will lose it if CSS animates its transform.
  Animate a child group instead.
- For a pivot outside the part, add an invisible circle to the group so its box is centred on the pivot (the
  torch does this).
- Flip-style tricks need care: a blink here is a lid shape scaling down from the top plus the lash line flipping.
  Change both together.
- Every class, id and keyframe name starts with the agent id. Portraits are inlined side by side, and shared
  names would collide.
- Keep the reduced-motion rule in each file: `@media (prefers-reduced-motion: reduce) { .agp-<id> * { animation: none !important } }`.
- No teeth, no real mascots (see `CLAUDE.md`).

## 8. How to check motion

1. Make one copy of the SVG per moment you want to see.
2. On each copy, pause and jump the clock: `#copy * { animation-play-state: paused !important; animation-delay: -5.9s !important }`.
   Scope the rule to the copy, or every copy shows the same moment.
3. Prefix the ids per copy so clip paths and gradients do not collide.
4. Crop to the face and to the hands at 2x. Small expressions are invisible at full-card size.
5. Check the idle loop and the hover loop.
6. Send Jay the labelled frame sheet and the animated file.

## 9. Next portraits, in order

1. **Pigeon:** replace any nod with thrust and hold. The body glides, the head snaps forward and waits.
2. **Owl:** lock the pupils; add a slow head turn with a small sideways bob before it "answers".
3. **Octopus:** rebuild two arms as segmented chains with the travelling bend.
4. **Cat:** tail up with a question-mark tip at rest; slow sway before it taps the review star.
5. **Elephant:** slow ear flaps on a 3 s cycle, offset left and right.

## Sources

- Adobe, the 12 principles of animation: https://www.adobe.com/creativecloud/animation/discover/principles-of-animation.html
- University of Minnesota, information about gaits: https://vanat.ahc.umn.edu/gaits/info.html
- Live Science, why pigeons bob their heads: https://www.livescience.com/why-pigeons-bob-heads.html
- Audubon, why owls bob their heads: https://www.audubon.org/magazine/why-do-owls-bob-their-heads
- Blue Cross, what your cat's tail is telling you: https://www.bluecross.org.uk/pet-advice/what-is-your-cats-tail-telling-you
- Frontiers for Young Minds, octopus arms: https://kids.frontiersin.org/articles/10.3389/frym.2021.752728
- ElephantVoices, thermoregulatory ear flapping: https://www.elephantvoices.org/the-elephant-ethogram/thermoregulatory-ear-flapping
- University of Portsmouth, evolution of facial muscle anatomy in dogs: https://researchportal.port.ac.uk/en/publications/evolution-of-facial-muscle-anatomy-in-dogs/
- web.dev, high-performance CSS animations: https://web.dev/articles/animations-guide
- MDN, animation performance and frame rate: https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate
