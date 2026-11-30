# Goldsmith motion, advanced: species-true timing, idle loops and a real performance budget

The ten agent portraits are the most watched art on nathanjsong.com (home, `/crew`, every `/agents/<id>` page), and
on a phone they now cost more than they give: 240 animations keep running on `/` and `/crew` even when no portrait is
on screen. This file takes `docs/GOLDSMITH-MOTION.md` further: timing taken from real animals, loops that never look
mechanical, a hover state that does not jump, a measured budget for phones, and a frame check anyone can repeat.

Read `docs/GOLDSMITH-MEMORY.md` and `docs/GOLDSMITH-MOTION.md` first. This file does not repeat them. Facts marked
"(source)" were read at the URL in Sources on 2026-11-30. "Measured" means measured in this repo on 2026-11-30 with the
scripts described under Drills. "Working method" means craft judgement, not a sourced fact.

## Rules

1. **Breath period comes from the animal, at the calm end.** Take the resting breath rate and use the slow end:
   period in seconds = 60 / rate. Cat 16 to 40 breaths a minute, dog 18 to 34 (source: MSD Vet Manual), so 1.5 to 3.8 s
   for a cat, 1.8 to 3.3 s for a dog. An elephant takes about 4 to 5 breaths a minute when calm and about 10 when
   active (source: SANParks), so 12 to 15 s calm. *Why:* breath is the one motion every viewer reads subconsciously; an
   elephant breathing every 4 s reads as a panting small animal. *Check:* the chest or body keyframe duration divided
   into 60 lands inside the sourced range. Today `backoffice-chest` runs at 4.4 s (about 14 a minute): three times too
   fast for an elephant.

2. **Character parts share one clock; scenery runs on primes.** Face, ears, tail, limbs and breath beats all live on
   one loop (12 s is the house clock in `lead`, `offer`, `store`, `watchdog`). Clouds, bubbles, steam, stars and
   lamps take their own durations, each a prime number of seconds (5, 7, 11, 13, 17, 19, 23). *Why:* the cicada
   principle: layers whose lengths share no factor only line up again after their product (29 × 37 × 53 px tiles repeat
   every 56,869 px; source: SitePoint, Lea Verou), so the scene never visibly repeats while the character's beats stay
   in order (the handbook's "a brow rising mid-blink" problem). *Check:* every `.<id>-<part>` on the character has the
   same duration; every ambient duration is prime and none equals the clock.

3. **Blinks are irregular inside the clock, never a metronome.** Place two or three blink events per 12 s at uneven
   gaps (for example 0.9 s, then a double at 7.4 and 7.8 s), plus one slow half-lid. Never one blink per short loop.
   *Why:* a blink every 4.6 s exactly is the first thing that reads as a machine. Morris and Parsons note nocturnal
   birds blink less than diurnal ones and that most blinks are well under a second (source: Animals 2023). *Check:* the
   lid keyframe has two or more closed stops at uneven percentages. Fails today: `backoffice` (4.6 s), `followup`
   (4.6 s), `frontdesk` (4.8 s), `reviews` (5.2 s), `numbers` (5.4 s).

4. **The blink shape belongs to the animal.** Mammals: upper lid down, fast close, slower open (close in 2 to 3
   percent of a 12 s loop, open in 4 to 5; working method). Birds: the upper lid falls in owls (24 of 28 owl species
   studied) and pigeons (30 of 36), with a third eyelid, the nictitating membrane, that sweeps sideways from the inner
   corner to the outer corner during head movements; the lower lid rises slowly only when drowsy (source: Animals
   2023). Cats: the friendly signal is a slow blink, "narrowing your eyes as you would in a relaxed smile, followed by
   closing your eyes for a couple of seconds" (source: University of Sussex). *Check:* the owl and the pigeon blink
   with the upper lid, and any sideways sweep runs from beak side to ear side; the cat's idle includes one slow
   narrow-then-close beat of about 1.5 to 2 s.

5. **Birds hold their heads still in space.** A pigeon's head is "almost perfectly stabilized against rotations" of
   the body, while it largely follows translations (source: Theunissen and Troje 2017). In SVG: when the body of a bird
   bobs or tilts, counter-rotate the head group by the opposite angle on the same keyframes, so the head's tilt stays
   near zero. *Why:* a head that rocks with the body is the tell of a cut-out puppet. *Check:* frame strip: the line
   through the bird's eyes stays level while the body tilts. Fails today: `followup-bob` moves the whole bird, head
   included, 5 px up and down every 1.7 s.

6. **Octopus arms are chains, not sticks.** Each arm is 4 to 6 nested groups, each rotating about its own base, same
   keyframes, growing delay, smaller angle toward the tip (handbook section 5). Two thirds of an octopus's nerve cells
   are in its arms and most arm movement is run by the arm itself (handbook source), so no two arms share a phase.
   *Check:* count nested arm groups: at least 4 per arm on at least 2 arms. Fails today: `numbers` has 8 arms, each
   one group rotating plus or minus 2.4 degrees.

7. **Elephant ears flap slowly and the trunk moves in waves from the tip.** Ears: slow even flaps (handbook), and in
   heat each ear moves a lot of blood for cooling (source: SANParks), so the flap is a fanning sweep, not a flutter.
   Trunk: no bones; the elephant builds movement from curling, twisting and stretching, and forms temporary rigid
   "pseudo-joints" it can move along the trunk (source: Scientific American on the 2021 Current Biology study). It
   extends "like an umbrella", in waves from the tip back toward the body, and the top side stretches more than the
   bottom (source: Georgia Tech). *Check:* the trunk is at least 4 nested segments, and an idle curl starts at the tip
   segment, with base segments following 80 to 120 ms later.

8. **Cats talk with the tail and the ears, and the ears move separately.** Each cat ear has 32 muscles and can turn
   180 degrees on its own (source: Cats Protection). Tail meaning is in the handbook. *Check:* the two ears have
   different keyframes (not the same keyframes with a delay) and the tail moves in the idle loop, not only on hover.

9. **Squash and stretch keeps volume and stays small on faces.** scaleX × scaleY stays between 0.98 and 1.02. Idle
   breath on a body: 1 to 3 percent. A landing or a hop in the action state: up to 10 percent. Never squash the eyes:
   counter-scale the eye group or keep it outside the squashed group. *Why:* volume loss reads as rubber, and squashed
   eyes read as pain. (Working method; the definition of the principle is in the handbook.) *Check:* read each
   `scale(a, b)` in the file; multiply.

10. **Overlap is a delay plus a smaller swing.** Each link in a chain (shoulder, elbow, wrist; ear base, ear tip;
    tail base to tip) gets the same keyframes, 60 to 120 ms later, at 60 to 80 percent of the parent's angle. *Why:*
    delay alone makes a stiff rope; shrinking amplitude makes it hang. *Check:* in a chain, each child's delay is
    larger and its peak angle smaller than its parent's.

11. **The action state never snaps.** Put the action (`.go`) animation on a wrapper group that idle never touches, or
    start every `.go` keyframe list from the idle rest pose. *Why:* replacing a running animation jumps the part from
    wherever idle left it to the first `.go` keyframe. Measured: on hover start, up to 22.9 percent of the portrait's
    pixels jump in one frame on `store`, 15.3 percent on `offer`. *Check:* run the snap test (Drills): under 2 percent.

12. **Only transform and opacity, and know that inside an SVG even those are not free.** The handbook rule stands. In
    addition, measured on 2026-11-30 in Chromium 153: CSS animations on inline SVG children cost main-thread work every
    frame (style recalculation plus paint). One inline portrait used about 300 ms of main-thread time per second in the
    test container; ten paused portraits used about 20 ms. Chrome's own note says SVG animations are hardware
    accelerated from Chromium 89 but does not say this covers transforms on child elements (source: Chrome blog).
    *Check:* `grep -o '@keyframes[^}]*}' file | grep -v 'transform\|opacity'` finds nothing in the idle loop.
    `stroke-dashoffset` and `fill` are allowed only in the short action state (see What to fix).

13. **Run at most two inline portraits at once on a phone; pause the rest.** Measured in a 2-core test container
    with software drawing: one running inline portrait held 43 frames a second, two held 13, three held 3. Paused
    portraits cost almost nothing. A real mid phone has a GPU and will do better, but the shape of the curve holds:
    cost grows with every running portrait. *Check:* on `/` and `/crew` at 390 px, the count of running animations
    whose target is inside `svg.agp` is zero when no portrait is in view and at most about 60 (two portraits) when the
    grid is in view.

14. **Pause what cannot be seen.** Every inline portrait gets its own IntersectionObserver that pauses its
    animations when it leaves the viewport and resumes them when it returns. *Why:* today one observer disconnects
    after the first swap, so all ten portraits run forever. Measured at 390 px: 240 portrait animations running on
    `/crew` and on `/` with none of the ten in view. *Check:* scroll to the top, then count running animations.

15. **Use CSS keyframes for loops, the Web Animations API for timing that must vary, and no SMIL.** CSS keeps the
    loop in the SVG file where Goldsmith can see it, and the shared reduced-motion rule turns it off. Use
    `element.animate()` (Chrome 36, Firefox 48, Safari 13.1, iOS Safari 13.4; source: caniuse) only for irregular
    events such as random blink gaps, and only from the page script. SMIL (`<animate>`) is Baseline widely available
    (Chrome 19, Firefox 4, Safari 6; source: web-features) but is not stopped by the CSS `animation: none`
    reduced-motion rule, and the `.go` class cannot drive it (working method). *Check:* `grep -c '<animate' *.svg` is 0.

16. **Easing is a choice per part.** `ease-in-out` for breath and sway, `linear` only for wheels, belts and steady
    rotation, and `linear()` for a spring or a settle (Chrome 113, Firefox 112, Safari 17.2; Baseline widely
    available since 2026-06-11; source: web-features). *Check:* no limb or ear uses `linear` and no wheel uses
    `ease-in-out`.

17. **The action state is only for a real action.** On a phone, `.go` should come from a tap or focus, and it must end
    on its own after one or two cycles. A hover that sticks after a tap reads as a stuck animation. *Check:* tap a
    card at 390 px with touch emulation; the action plays and returns to idle within about 4 s.

## Patterns

### 1. A beat table that hits every species rule on one 12 s clock

Write the table first (handbook rule), then the keyframes. Percent = second ÷ 12 × 100.

| Second | Beat | Parts |
|---|---|---|
| 0 to 12 | Breath (cat: 4 breaths of 3 s; elephant: 1 breath of 12 s) | body |
| 0.9 | Blink | lid, lash |
| 2.4 | Ear turns toward a sound, the other ear stays | one ear |
| 4.0 to 6.0 | Signature move (tail question mark, trunk curl, arm wave) | chain |
| 7.4 and 7.8 | Double blink | lid, lash |
| 9.0 to 10.8 | Slow narrow and close (cat) or slow half lid (others) | lid |
| 11 to 12 | Rest | none |

For a breath faster than the clock, use a whole number of breaths per clock (12 s ÷ 3 s = 4) so the breath stays on
the clock.

### 2. A transform-origin chain with shrinking overlap

```svg
<g class="cat-tail1"><path d="..."/>            <!-- base, pivot at the hip -->
  <g class="cat-tail2"><path d="..."/>          <!-- middle -->
    <g class="cat-tail3"><path d="..."/>        <!-- tip, the question mark -->
      <circle class="cat-pv" r="0.01" cx="..." cy="..."/>
    </g></g></g>
```

```css
.cat-tail1,.cat-tail2,.cat-tail3{transform-box:fill-box}
.cat-tail1{transform-origin:10% 95%;animation:cat-tail1 12s ease-in-out infinite}
.cat-tail2{transform-origin:15% 90%;animation:cat-tail2 12s ease-in-out .09s infinite}
.cat-tail3{transform-origin:20% 85%;animation:cat-tail3 12s ease-in-out .18s infinite}
@keyframes cat-tail1{0%,33%,50%,100%{transform:rotate(0)}40%{transform:rotate(6deg)}}
@keyframes cat-tail2{0%,33%,50%,100%{transform:rotate(0)}40%{transform:rotate(4.5deg)}}
@keyframes cat-tail3{0%,33%,50%,100%{transform:rotate(0)}40%{transform:rotate(-9deg)}}
```

The tip turns the other way: that is the question-mark curl. The `fill-box` origin is measured on each group's own
box, which includes its children, so set each origin from a frame check, not by guess.

Tested in Chromium 153 on 2026-11-30: the individual `rotate` and `scale` properties do not wipe a group's
`transform` attribute (the `transform` property does), but they apply before the attribute's translate, so the pivot
lands in the wrong place. Keep the handbook rule: animate a child group.

### 3. Head stabilisation for a flying or walking bird

```css
.pigeon-body{transform-box:fill-box;transform-origin:50% 60%;animation:pigeon-body 1.7s ease-in-out infinite}
.pigeon-head{transform-box:fill-box;transform-origin:30% 80%;animation:pigeon-head 1.7s ease-in-out infinite}
@keyframes pigeon-body{0%,100%{transform:translateY(1.5px) rotate(-2deg)}50%{transform:translateY(-3.5px) rotate(2deg)}}
/* Head is inside body: undo the rotation, keep most of the lift */
@keyframes pigeon-head{0%,100%{transform:rotate(2deg)}50%{transform:rotate(-2deg)}}
```

On a walk cycle, use the handbook's thrust and hold: the head keyframe is a step (hold), then a fast forward move.

### 4. A blink scheduler that never repeats (page script, not the SVG)

```js
// assets/studio/blink.js : irregular blinks for an inline portrait, layered on top of the CSS loop.
export function mountBlinks(svg, id, calm) {
  if (calm || !('animate' in Element.prototype)) return () => {};
  const lids = svg.querySelectorAll('.' + id + '-lid');
  let t = 0, on = true;
  const blink = () => {
    lids.forEach((el) => el.animate(
      [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: .35 }, { transform: 'scaleY(0)' }],
      { duration: 180 + Math.random() * 80, composite: 'add' }));   // composite add: rides on the CSS pose
    const double = Math.random() < .18;
    t = setTimeout(on ? blink : () => {}, double ? 260 : 2200 + Math.random() * 5200);
  };
  t = setTimeout(blink, 800 + Math.random() * 3000);
  return () => { on = false; clearTimeout(t); };
}
```

Use it only once the portrait's CSS blink is removed, or there will be two blink systems. `composite` support follows
the Web Animations API; the version numbers for the `composite` option were not checked (unverified).

### 5. Pause portraits that are off screen

```js
// In crew.js and agentpage.js, after the image is swapped for the inline svg:
const io = new IntersectionObserver((es) => es.forEach((e) => {
  e.target.classList.toggle('agp-off', !e.isIntersecting);
}), { rootMargin: '120px' });
io.observe(el);
```

```css
/* studio.css: one rule for every portrait */
svg.agp.agp-off, svg.agp.agp-off * { animation-play-state: paused !important }
```

Pausing keeps each part where it is, so nothing jumps when it comes back. `content-visibility: auto` also skips
rendering off-screen content (source: web.dev), but it changes layout sizing, so use the observer here.

### 6. A no-snap action state

```svg
<g class="store-act">            <!-- .go animates this wrapper only -->
  <g class="store-scut"> ...     <!-- idle keeps animating inside -->
```

```css
.agp-store.go .store-act{animation:store-joy 2s ease-in-out 2}   /* two cycles, then idle continues */
@keyframes store-joy{0%,100%{transform:none}30%{transform:translateY(-6px) scale(1.04,.96)}}
```

The wrapper starts and ends at `none`, so the hand-off is invisible in both directions. Where `.go` must replace an
idle part (a lid turning into a smile), add a 120 ms opacity cross-fade between two drawn states instead of
swapping the transform.

### 7. Tap to act on phones, hover on mouse

```js
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (fine) { card.addEventListener('pointerenter', () => svg.classList.add('go'));
            card.addEventListener('pointerleave', () => svg.classList.remove('go')); }
else card.addEventListener('click', () => {
  svg.classList.add('go'); clearTimeout(svg._go);
  svg._go = setTimeout(() => svg.classList.remove('go'), 4000);
});
```

Keep the tap meaning the card already has (adding the agent to the plan); the action is a reaction to it.

## What to fix on nathanjsong.com

Measured 2026-11-30 on the local site (http://localhost:8765) with Playwright and Chromium 153, phone emulation at 390
and 320 px, and directly on the ten files in `assets/studio/agents/`.

### The portraits, measured

"Idle" and "action" are animations the browser actually runs (`document.getAnimations()`), not selector counts.
"Change" is the share of pixels that change by more than 24 levels between frames 2 s apart over the first 10 s
(higher is livelier; ambient bubbles count too).

| File (animal) | Keyframes | Running idle / with action | Character clock | Not transform or opacity | Idle change | Hover snap |
|---|---|---|---|---|---|---|
| reviews (cat) | 18 | 12 / 23 | none: 3.4, 3.8, 5.2, 6, 7 s | `stroke-dashoffset` (action) | 2.1% | 5.9% |
| backoffice (elephant) | 19 | 15 / 22 | none: 4.4, 4.6, 5, 5.2, 9 s | `stroke-dashoffset` (action) | 3.0% | 2.0% |
| yours (not an animal) | 10 | 10 / 11 | none | `stroke-dashoffset` (**idle**, 2.8 s linear) | 4.5% | 1.2% |
| watchdog (dog) | 23 | 25 / 27 | 12 s | `fill` (action lamps) | 5.2% | 5.5% |
| frontdesk (owl) | 18 | 20 / 27 | none: 4.6, 4.8, 7, 9.6 s | `stroke-dashoffset` (action) | 5.4% | 0.1% |
| followup (pigeon) | 18 | 23 / 27 | 1.7 s | `stroke-dashoffset` (**idle**, 1.7 s linear) | 8.0% | 0.4% |
| offer (penguin) | 31 | 22 / 22 | 12 s | none | 13.3% | 15.3% |
| lead (otter) | 28 | 26 / 29 | 12 s | none | 13.8% | 3.8% |
| store (hermit crab) | 34 | 34 / 34 | 12 s | none | 13.8% | **22.9%** |
| numbers (octopus) | 18 | 26 / 43 | none: 8 arm clocks, 4.4 to 6.2 s | `stroke-dashoffset`, `fill` (action) | 14.1% | 5.4% |

All ten have the reduced-motion rule, no SMIL, no filters and no `will-change`. The four portraits redrawn on the 12 s
beat table (lead, offer, store, watchdog) are clearly ahead; the five older ones share a pattern of short separate
loops and a metronome blink.

### Ranked: which portrait's motion most needs work

1. **reviews (cat): most needs work.** The 6-frame strip is close to a still picture: 2.1 percent change, the lowest of
   the ten. No breath at all (no body or chest animation). The tail, the cat's signature, moves only on hover
   (`reviews-swish` is in `.go` only); idle has a 3.8 s tip flick. One blink every 5.2 s. Both ears use one keyframe
   list. Fix: 12 s clock, breath at 4 × 3 s, tail chain (Pattern 2) in idle with the question-mark tip, one ear turning
   on its own at 2.4 s, the slow blink (rule 4) at 9 to 10.8 s.
2. **numbers (octopus).** The strip shows lots of change, but it comes from the whole head scaling and from bubbles
   and light rays. The arms, the signature, are eight single groups swinging plus or minus 2.4 degrees on eight
   different clocks: the hinged sticks the handbook forbids. Fix: two front arms rebuilt as 5-segment chains with a
   base-to-tip wave; the rest on the 12 s clock at different phases.
3. **backoffice (elephant).** 3.0 percent change. Breath at 4.4 s is three times too fast (rule 1). The ear "fan" is a
   10 percent scaleX every 5 s; the trunk sways plus or minus 1 degree and never curls. Fix: 12 s breath, slow ear
   sweep on the clock with left and right offset, a 4-segment trunk that curls from the tip (rule 7) toward the mug.
4. **frontdesk (owl).** `frontdesk-gaze` slides the pupils sideways, which the handbook forbids for owls. The blink is
   a full-eye `scaleY` every 4.8 s. Fix: delete the gaze, turn the head instead (the head swivel is only 2.6 degrees
   today), upper-lid blink at irregular gaps.
5. **followup (pigeon).** The whole bird, head included, bobs 5 px every 1.7 s, and the dotted flight path repaints
   every frame (`stroke-dashoffset`, idle). Fix: head stabilisation (Pattern 3) and the path as a row of dots moved
   by `transform` on a repeating group.
6. **store (hermit crab).** Lively and on the clock, but the worst hover snap: 22.9 percent of pixels jump when `.go`
   starts mid tuck, because `.go` sets the scuttle and shell animations to `none`. Fix: Pattern 6.
7. **offer (penguin).** Same snap problem, 15.3 percent at the 3 s mark. Fix: Pattern 6.
8. **watchdog, lead.** Closest to the target. Watchdog's action lamps animate `fill`; swap to two stacked shapes
   cross-faded with opacity.
9. **yours.** Not an animal, but its idle dashed ring repaints every frame (`yours-march`). Rotate a dashed ring with
   `transform` instead.

### Page findings, ranked by impact

1. **`/` and `/crew` at 390 px and 320 px: every portrait runs forever.** `crew.js` disconnects its observer after the
   first swap. After scrolling the page and returning to the top, 10 inline portraits and 240 portrait animations
   were running with none of them on screen. Fix: Pattern 5. Expected effect from the container test: off-screen
   cost drops to near zero.
2. **The grid can show 4 to 6 running portraits on a phone screen at once** (cards are 92 px wide at 390 px). Over the
   two-at-once budget (rule 13). Fix: in the grid, run only the portrait nearest the middle of the screen, or keep the
   rest as `<img>`. Measured: three `<img>` portraits cost about a third of the main-thread time of three inline ones
   (about 210 ms against 620 ms per second in the container). Images cannot take `.go`, so swap in the inline drawing
   on tap or focus only.
3. **`.go` on touch:** `crew.js` toggles `.go` on `pointerover` and `pointerout`. On a phone the tap that adds an agent
   to the plan starts the action, and it may not stop until the next touch elsewhere. Fix: Pattern 7.
4. **`/agents/<id>` hero (`agentpage.js`):** measured on `/agents/numbers` at 390 and 320 px, the hero (258 and 207
   px wide) had 47 animations running after a scroll through the page, against 26 for the octopus idle alone, so the
   action state was still on after the worked example. It also keeps running when scrolled out of view. `.go` is on `pointerenter` only, so on a phone the hero never acts unless
   the worked example plays. Fix: Pattern 7, plus a single play when the hero first enters view (yields to the
   visitor, ends on its own).
5. **The snap on hover start** in `store`, `offer`, `reviews`, `watchdog` and `numbers` (all over 5 percent at some
   point in the loop). Fix: Pattern 6.

## Drills

1. **Frame strip without copies.** Faster than the handbook's copy-and-prefix method: open the SVG file itself in
   Playwright (each file is its own document), then for each moment run
   `document.getAnimations().forEach(a => { a.pause(); a.currentTime = t * 1000 })` and screenshot. Idle: t = 0, 2, 4,
   6, 8, 10. Action: add class `go` to the root first, then t = 0, .33, .67, 1, 1.33, 1.67. Paste the twelve frames in
   two rows. Script used for this file: `strip.cjs` and `montage.py` in the fan20 scratch folder (ask the lead for a
   copy under `tools/` if it should be kept).
2. **Motion energy.** Diff each frame against the one before it and count pixels that changed by more than 24 levels.
   Under 4 percent means the portrait reads as a still; over 15 percent usually means too much ambient motion. Then
   mask the background and run it again to see the character alone.
3. **Snap test.** Pause idle at 3, 6 and 9 s, screenshot, add `go`, pause the new animations at 0, screenshot again,
   diff. Target under 2 percent at all three moments.
4. **Breath audit.** For each portrait write the animal's sourced rate, the period you chose, and how many breaths fit
   in 12 s. If the answer is not a whole number, change the period.
5. **Blink audit.** List every closed stop in the lid keyframe in seconds. Two or more, uneven gaps, at least one slow
   or half blink. Check the shape against rule 4 (upper lid for owl and pigeon, slow blink for the cat).
6. **Chain drill.** Rebuild one octopus arm as 5 groups. Animate the base only, then add each segment with +90 ms
   delay and 75 percent of the angle. Make a strip after each segment and watch the stick turn into an arm.
7. **Budget drill.** Build a page with 1, 2, 3 and 10 inline portraits, measure frames per second with
   `requestAnimationFrame` for 3 s, and read main-thread time from the Chrome DevTools Protocol
   (`Performance.getMetrics`, `TaskDuration`). Repeat on a real mid phone with remote debugging before trusting any
   number in this file; the container numbers are for comparison only.
8. **Head-lock drill.** Animate a bird's body with a 4 degree tilt. Counter-rotate the head. Check in the strip that the
   line through the eyes stays level.

## Sources

All read on 2026-11-30.

- MSD Veterinary Manual, resting respiratory rates table: https://www.msdvetmanual.com/multimedia/table/resting-respiratory-rates
- SANParks, elephant biology (breath rate, ears, trunk muscles): https://www.sanparks.org/parks/kruger/elephants/about/biology.php
- Morris and Parsons 2023, The various ways in which birds blink, Animals 13(23) 3656: https://www.mdpi.com/2076-2615/13/23/3656/htm
- Theunissen and Troje 2017, Head stabilization in the pigeon, Frontiers in Neuroscience: https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2017.00551/full
- University of Sussex, slow blinking with cats: https://www.sussex.ac.uk/news/article/53423-feline-friendly-how-to-build-rap-paw-with-your-cat-new-psychology-study
- Cats Protection, five facts (cat ears): https://www.cats.org.uk/media/4573/039-thecat_summer20-five-facts.pdf
- Scientific American, elephant trunk motions: https://www.scientificamerican.com/article/movie-making-tech-reveals-elephant-trunk-motions/
- Georgia Tech, skin and the elephant trunk: https://coe.gatech.edu/news/2022/07/skin-additional-tool-versatile-elephant-trunk
- SitePoint, Alex Walker, the cicada principle: https://www.sitepoint.com/the-cicada-principle-and-why-it-matters-to-web-designers
- Lea Verou, the cicada principle revisited: https://lea.verou.me/2020/07/the-cicada-principle-revisited-with-css-variables/
- Chrome for Developers, hardware-accelerated animation updates: https://developer.chrome.com/blog/hardware-accelerated-animations and https://developer.chrome.com/blog/hardware-accelerated-animations.md.txt
- Chrome for Developers, Web Animations API cross-browser milestone: https://developer.chrome.com/blog/web-animations
- caniuse, Element.animate: https://caniuse.com/mdn-api_element_animate
- web-features explorer, SMIL SVG animations: https://web-platform-dx.github.io/web-features-explorer/features/smil-svg-animations
- web-features explorer, individual transforms: https://web-platform-dx.github.io/web-features-explorer/features/individual-transforms
- web-features explorer, linear() easing: https://web-platform-dx.github.io/web-features-explorer/features/linear-easing
- web.dev, content-visibility Baseline: https://web.dev/blog/css-content-visibility-baseline?hl=en
- MDN, contentvisibilityautostatechange: https://developer.mozilla.org/docs/Web/API/Element/contentvisibilityautostatechanged_event

Not verified (pages blocked or not reached): numeric blink rates per species (PMC and Nature pages did not load),
bird and otter breath rates, whether Chromium composites transforms on SVG child elements on a real GPU, the version
support of the Web Animations `composite` option, and whether CSS animations inside an SVG loaded as `<img>` are
throttled when off screen.
