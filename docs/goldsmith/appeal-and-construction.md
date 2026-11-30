# Appeal and construction: what makes a portrait read as top tier

The nine client-agent animals are the face of the Studio: they sit on `/`, `/crew`, every `/agents/<id>` page and,
on phones, inside a 48 px chat button. This file is Goldsmith's checklist for making each one read as the animal,
feel warm at a glance and stay a clean, light SVG, with a 10 point rubric and a scored audit of all ten files.

Written 2026-11-30 by research agent `gs-craft`. Facts marked with a source were read at that source on that date.
Everything else is working method from rendering and measuring the files in this repo, and is labelled as such.
Read `docs/GOLDSMITH-MEMORY.md` (anatomy) and `docs/GOLDSMITH-MOTION.md` (motion) first.

## Rules

1. **Pass the 48 px name test before anything else.**
   Why: on a phone the portrait appears at 48 by 57 px in the chat button (`.ac-fab-f`, measured on
   `/agents/followup` at 390 px) and at 92 by 107 px on the `/crew` cards. If a stranger cannot name the animal
   there, no detail at 480 px matters.
   Check: render the file at 48 px wide, enlarge it 4x with nearest-neighbour, and ask "what animal?" with the
   name hidden. Then do the same inside the round chat-button crop.

2. **The head is the biggest single shape on the tile: at least 40 percent of the tile width.**
   Why: Lorenz's baby schema starts with "a large head" (Glocker and others 2009, listing Lorenz). In practice the
   head carries the species tells and the eyes. The four strongest portraits here (otter, owl, penguin, octopus) all
   have a head of 38 to 62 percent of tile width. The two weakest (pigeon about 11, elephant about 31) do not.
   Check: measure the head's bounding box width against 240 (the viewBox width).

3. **Each eye is at least 9 px across in the 240 viewBox, so it stays 2 px or more at 48 px, and has a catchlight.**
   Why: "large eyes" and "eye width to face width" are baby-schema parameters; faces with larger eye width were rated
   cuter (Glocker and others 2009). Below about 2 rendered pixels an eye turns into noise. Working method: one big
   catchlight at the side nearest the light, one small one opposite.
   Check: measure the iris ellipse `rx` in the file. At 48 px the dark of the eye must still be a visible dot.

4. **Both eyes show, or the one eye is turned to the viewer.**
   Why: a profile eye is half the information. The elephant and the pigeon each show one small eye in profile and
   lose their face first when shrunk. Working method, not sourced.
   Check: cover everything but the eyes at 120 px. Can you tell where the animal is looking?

5. **Keep the nose and mouth small and the forehead high, but never break the species.**
   Why: the high baby-schema faces in Glocker and others 2009 had a larger forehead share, a smaller nose and a
   smaller mouth; teddy bears drifted toward "bigger eyes, higher foreheads, shorter noses" over the century
   (University of Alaska Fairbanks, Alaska Science Forum). The study capped its changes at two standard deviations to
   keep faces normal, which is the cue for us: push, but the German Shepherd still needs its long muzzle (see
   `GOLDSMITH-MEMORY.md`). Adult-species tells beat cuteness when they conflict.
   Check: list the three species tells before drawing; none may be shrunk for cuteness.

6. **Figure and ground separate in a three-value read.**
   Why: posterised to three values (dark, mid, light), the animal must sit on a different value from what is
   directly behind its head. Working method. Measured here: otter, penguin and owl pass cleanly; the cat (light on a
   light lamp cone) and the octopus (mid on mid teal) do not.
   Check: the posterise script in Patterns. Look only at the head outline.

7. **One light, one direction, stated in a comment.**
   Why: highlights, rim light and shadow have to agree, or the volume falls apart. Most tiles here have a lamp, a
   moon or a sun in frame; the shading should come from it.
   Check: a `<!-- light: top right, moon -->` comment at the top of the file; every highlight is on that side.

8. **Rim light on the edge that meets a dark background.**
   Why: a thin light edge on the side away from the viewer separates a mid-value body from a dark ground without
   raising the whole body's value. Working method.
   Check: wherever the body edge and the ground differ by less than one value step in the three-value read, there
   is a rim.

9. **Contact shadows are gradients, not blur filters.**
   Why: "anything that involves a blur ... takes longer to paint" (web.dev, high-performance CSS animations). A
   radial gradient ellipse under the feet or behind the head gives ambient occlusion for almost nothing. None of the
   ten files uses a `<filter>` today; keep it that way.
   Check: `grep -c '<filter' assets/studio/agents/*.svg` returns 0 for every file.

10. **One clear shape idea per character: round for warm, square for steady, triangle for alert.**
    Why: "Circles are organic and natural shapes" that read as friendly; squares give "the sense of weight and how
    grounded or balanced it is"; "Triangles are sharp" (shape-language teaching sheet hosted on waltdisney.org). An
    illustrator in Creative Bloq leads a design with triangles but keeps "around the character's face the shapes
    rounded". For the Studio: Watchdog may use triangles in ears and collar but keeps a round eye area; Back-office
    elephant should be square and solid.
    Check: name the dominant shape in one word. If you cannot, the design is muddy.

11. **Big, medium, small: never three shapes of equal size side by side.**
    Why: equal sizes flatten a design; varied sizes lead the eye to the head. Working method.
    Check: in the silhouette, list the three largest masses. The head should be first or second.

12. **A line of action through the body, unless stillness is the point.**
    Why: a pose that leans or curves reads as alive at thumbnail size, where detail is gone. The pigeon's diagonal
    is the strongest gesture in the set; the penguin's mirrored front view is the stiffest.
    Check: draw one curve from the top of the head to the weight-bearing point. If it is a vertical straight line,
    tilt the head or shift the weight unless the brief asks for formal stillness.

13. **Expression lives in brows and lids, never in teeth.**
    Why: the brand rule (no visible teeth, no white of the eye) is in `GOLDSMITH-MEMORY.md`. Brows carry most of the
    readable mood at small size; an inner-brow lift reads as soft and asking. Mouth stays closed or open without
    teeth.
    Check: every animal has a brow shape (fur patch, marking or line) above each eye that the idle loop can move.

14. **One focal prop, at most three supporting props, and the background drops one value step and some saturation.**
    Why: the tile has to say "this animal does this job" in one glance. Clutter fights the head for attention.
    Measured: elephant, cat and octopus tiles each carry six or more props and score lowest on staging.
    Check: count objects that are not the animal, the floor or the sky. More than four needs a reason.

15. **Palette as tokens: 12 to 20 named colours per file, declared once in the file's `<style>`.**
    Why: the files today hold 70 to 107 distinct hex values each (measured). Near duplicates make values drift.
    Check: `grep -oE '#[0-9a-fA-F]{3,6}\b' file | sort -u | wc -l` stays at 24 or below.

16. **Stroke logic: three widths per file and round joins on organic shapes.**
    Why: the default join is `miter`, a sharp corner that falls back to `bevel` past `stroke-miterlimit` (MDN,
    stroke-linejoin). On fur and soft forms that gives spikes. The files today use 12 or more stroke widths each.
    Working method: outline 1.6, inner detail 1.0, hairline 0.6, set on a parent `<g>`.
    Check: `grep -o 'stroke-width="[^"]*"' file | sort -u` lists three values, plus documented exceptions.

17. **Animate parts in groups that rotate about a real joint, with `transform-box: fill-box`.**
    Why: the initial `transform-box` is `view-box`, so without `fill-box` a part rotates about the SVG viewport, not
    about itself (MDN, transform-box). Animate only `transform` and `opacity` (web.dev).
    Check: every animated class sets `transform-box` and a `transform-origin` at the joint; no keyframe touches `d`,
    `fill`, `x`, `y` or `filter`.

18. **File budget: 28 KB raw, 7.5 KB gzip, coordinates at one decimal.**
    Why: ten portraits load on `/crew`; each is fetched again to inline it (`crew.js`). Watchdog is at the budget now
    (28,079 bytes raw, 7,147 gzip) and holds 321 numbers with three or more decimals, many padded (`20.500`,
    `1.300`). Precision past one decimal in a 240 wide box is invisible at every size we show.
    Check: `wc -c` and `gzip -c file | wc -c`; `grep -oE '[0-9]\.[0-9]{2,}' file | wc -l` near zero.

19. **Every id, class and keyframe starts with the agent id, and the reduced-motion block stays.**
    Why: files are inlined side by side on one page, so a shared id breaks gradients across portraits. All ten files
    pass today (checked: no id without the prefix, one `prefers-reduced-motion` block each).
    Check: `grep -o 'id="[^"]*"' file | grep -v 'id="<agent>-'` returns nothing.

20. **Provide a face crop for small uses.**
    Why: the round 48 px chat button shows the whole 240 by 280 tile; the pigeon ends up small and off centre and the
    elephant's face sits on the rim (seen at 390 px on `/agents/followup` and `/agents/backoffice`).
    Check: each agent has a face-centre point and zoom recorded (see the face crop pattern) and the button uses it.

## Patterns

### The posterise check (three-value read)

Render, then posterise to three values. This is the script used for the audit below.

```js
// render.js (scratch folder): freeze animations, render a tile at a width
const { chromium } = require('playwright'); const fs = require('fs');
const svg = fs.readFileSync(process.argv[2], 'utf8').replace('<svg ', '<svg width="100%" height="100%" ');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<style>*{animation-play-state:paused!important;animation-delay:-.01s!important}</style>' +
    '<div style="width:480px;height:560px">' + svg + '</div>');
  await p.locator('div').screenshot({ path: process.argv[3] }); await b.close();
})();
```

```python
# three.py: posterise to dark, mid, light
from PIL import Image
im = Image.open('tile.png').convert('L').resize((200, 234))
im.point(lambda v: 30 if v < 85 else (128 if v < 170 else 230)).save('tile-3.png')
```

Read the result for one thing only: is the head outline a different value from what touches it?

### Palette tokens inside the file

Presentation attributes cannot be relied on to take `var()`, so put colours on classes. One block per file:

```svg
<style>
.agp-lead{--lead-ink:#1B1410;--lead-fur:#E4CA9C;--lead-fur-d:#C39766;--lead-pelt:#5A3B26;--lead-rim:#FFE7C2}
.lead-c-ink{fill:var(--lead-ink)} .lead-c-fur{fill:var(--lead-fur)} .lead-c-furd{fill:var(--lead-fur-d)}
.lead-c-pelt{fill:var(--lead-pelt)} .lead-s-rim{fill:none;stroke:var(--lead-rim);stroke-width:1.6}
</style>
```

Gradient stops can use the same tokens through `style="stop-color:var(--lead-fur)"`. A colour that is not in the
block needs a comment saying why.

### A readable eye in nine lines

```svg
<g class="lead-eye">                        <!-- light: top left -->
  <ellipse cx="96" cy="98" rx="10" ry="11" fill="#1B1410"/>          <!-- iris, 10 px radius -->
  <ellipse cx="96" cy="100" rx="5.5" ry="6" fill="#000"/>            <!-- pupil -->
  <circle cx="92" cy="94" r="3.4" fill="#fff"/>                      <!-- main catchlight, light side -->
  <circle cx="100" cy="103" r="1.4" fill="#fff" opacity=".7"/>       <!-- bounce light -->
  <path d="M85 92q11-8 22 0" fill="none" stroke="#3A2A1E" stroke-width="1.6" stroke-linecap="round"/>
  <rect class="lead-lid" x="84" y="86" width="24" height="25" rx="11" fill="var(--lead-fur)"/>
</g>
```

The lid sits in the eye group, starts at `scaleY(0)` with `transform-origin: 50% 0`, and blinks by scaling.
The upper-lid line is the shadow the brow casts; it carries most of the expression at 120 px.

### Brow without teeth: the soft ask

```css
.lead-brow{transform-box:fill-box;transform-origin:100% 50%}   /* pivot at the outer end */
.lead-brow-r{transform-origin:0% 50%}
@keyframes lead-ask{0%,40%,100%{transform:rotate(0)}48%,60%{transform:rotate(-9deg) translateY(-1px)}}
```

Inner end up, outer end fixed (see the dog brow note in `GOLDSMITH-MEMORY.md`). Offset the second brow by 60 ms so
the two are not mirrored twins.

### Rim light without a filter

Duplicate the body outline as a stroke, clip it to the body, and shift it toward the light:

```svg
<clipPath id="numbers-bodyclip"><use href="#numbers-body"/></clipPath>
<use href="#numbers-body" transform="translate(-2 -1)" fill="none" stroke="var(--numbers-rim)"
     stroke-width="3" clip-path="url(#numbers-bodyclip)" opacity=".8"/>
```

Only the inside half of the stroke shows. Use it where the three-value read fails.

### Ambient occlusion with a gradient

```svg
<radialGradient id="offer-ao" cx=".5" cy=".5" r=".5">
  <stop offset="0" stop-color="#0B1430" stop-opacity=".45"/><stop offset="1" stop-color="#0B1430" stop-opacity="0"/>
</radialGradient>
<ellipse cx="120" cy="262" rx="62" ry="9" fill="url(#offer-ao)"/>   <!-- under the feet -->
<ellipse cx="120" cy="150" rx="44" ry="10" fill="url(#offer-ao)" opacity=".5"/>  <!-- under the chin -->
```

Two places matter: where the animal meets the floor, and where the head meets the body.

### Grouping skeleton for animation

```svg
<g class="lead-bob">                              <!-- whole body, breath -->
  <g class="lead-body"> ... </g>
  <g class="lead-head">                           <!-- origin at the neck: 50% 88% -->
    <g class="lead-earl"/><g class="lead-earr"/>  <!-- ears lead -->
    <g class="lead-face">
      <g class="lead-brow lead-brow-l"/><g class="lead-brow lead-brow-r"/>
      <g class="lead-eye"/><g class="lead-eye"/>
      <g class="lead-nose"/>
    </g>
  </g>
  <g class="lead-arml"><g class="lead-card"/></g> <!-- prop inside the hand that holds it -->
</g>
```

Parents move big and slow, children move small and late. Static background goes outside the top group.

### Symmetry without mirrored twins

Draw one eye and one ear, reuse with `<use href="#lead-eye" transform="translate(240 0) scale(-1 1)"/>`, then break
the symmetry on purpose: tilt the head 3 to 6 degrees, offset one ear's animation, and keep both catchlights on the
light side (they must not mirror).

### Face crop for the chat button

Without changing the SVG, crop in CSS with per-agent numbers:

```css
.ac-fab-f{border-radius:50%;overflow:hidden}
.ac-fab-f img{width:calc(100% * var(--fz,1));height:auto;
  transform:translate(calc(-1% * var(--fx,0)),calc(-1% * var(--fy,0)))}
[data-agent="followup"] .ac-fab-f{--fz:2.1;--fx:38;--fy:16}
```

Measure `--fx` and `--fy` from the 480 render: the face centre should land at the button centre. An SVG `<view>`
element would do the same inside the file, but its support in `<img>` was not verified for this doc.

### File hygiene pass

Use the checks listed in Rules 15, 16 and 18.

Trimming precision: SVGO (SVGO README) can do it, but its default preset includes `removeViewBox` and its id and
style plugins can break the class hooks. Use a config that keeps ids, classes, `<style>` and the viewBox, and diff the
480 px renders. Never run it blind.

## Rubric

Ten criteria, each 1 to 5. Total out of 50. Grade bands: A 45 to 50, B 40 to 44, C 35 to 39, D 30 to 34,
E below 30. "A full grade" means moving up one band.

| # | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| 1 | Species read at 48 px | Cannot name it | Named after a pause, or from a prop | Named at once from the head alone |
| 2 | Silhouette and figure-ground | Animal merges with background in blur and three-value tests | Head separates, body merges | Whole animal separates, outline readable filled black |
| 3 | Appeal (baby schema within species) | Small head, small eyes, adult proportions without reason | Some schema cues | Big head, big eyes, high forehead, small nose and mouth, species tells intact |
| 4 | Eyes | Under 2 px at 48, one profile eye, no catchlight | Readable at 120, lost at 48 | Two eyes or a turned eye, 9 px plus in the viewBox, catchlights agree with the light |
| 5 | Shape language and proportion | No dominant shape, equal masses | One idea, weak size variety | One clear shape idea, big medium small, matches the role |
| 6 | Pose and line of action | Stiff, mirrored, vertical | Some tilt or gesture | Clear curve through the body that tells the job |
| 7 | Expression (brows and lids, no teeth) | Blank or unreadable | Pleasant but neutral | Readable warm mood at 120 px, brows that can move |
| 8 | Value and colour structure | Muddy, no light direction | Three values present, edges merge in places | Clean three-value read, one light, rim and AO where needed |
| 9 | Staging and clutter | Six or more props fighting the head | Focal prop clear, background busy | One focal prop, quiet background, job obvious |
| 10 | Construction craft | Over budget, no tokens, many stroke widths, unprefixed ids | Prefixed and in budget, palette sprawl | Tokens, three stroke widths, grouped by joint, one decimal, under budget |

## Audit of the ten portraits

Method: each file rendered with Playwright at 480, 120 and 48 px with animations frozen at the start of the loop;
also in grayscale, blurred (4 px at 120) and posterised to three values; also seen live at 390 and 320 px on `/crew`
(92 by 107 px) and in the chat button on `/agents/<id>` (48 by 57 px). Head and eye sizes are read off the 480 render
and are approximate (plus or minus 10 percent). File numbers are measured exactly.

### File measurements

| File | Raw bytes | Gzip | CSS bytes | Shapes | Gradients | Filters | Distinct hex colours | Stroke widths | Numbers with 3+ decimals |
|---|---|---|---|---|---|---|---|---|---|
| backoffice | 27,234 | 7,000 | 4,811 | 192 | 13 | 0 | 107 | 12+ | 3 |
| followup | 21,818 | 5,412 | 5,258 | 121 | 13 | 0 | 85 | 12+ | 0 |
| frontdesk | 23,542 | 5,969 | 4,954 | 156 | 13 | 0 | 94 | 12+ | 2 |
| lead | 25,587 | 6,085 | 7,150 | 151 | 12 | 0 | 89 | 12+ | 0 |
| numbers | 23,840 | 6,677 | 5,684 | 159 | 6 | 0 | 70 | 12+ | 14 |
| offer | 25,812 | 5,888 | 8,662 | 156 | 16 | 0 | 84 | 12+ | 17 |
| reviews | 23,738 | 6,107 | 4,604 | 166 | 11 | 0 | 104 | 12+ | 30 |
| store | 27,210 | 6,011 | 10,303 | 150 | 12 | 0 | 94 | 12+ | 0 |
| watchdog | 28,079 | 7,147 | 5,731 | 194 | 9 | 0 | 96 | 12+ | 321 |
| yours | 6,239 | 1,702 | 2,378 | 34 | 2 | 0 | 19 | 6 | 5 |

All ten: every id carries the agent prefix, one reduced-motion block each, no `<filter>`, no `<title>` (fine: they
load as `alt=""` images and `crew.js` sets `aria-hidden` when it inlines them).

### Approximate head and eye sizes

| Portrait | Head width / tile | Eye width at 48 px | Eyes shown |
|---|---|---|---|
| backoffice (elephant) | about 31 percent | about 2 px | one, profile |
| followup (pigeon) | about 11 percent | about 2 px | one, profile |
| frontdesk (owl) | about 38 percent | about 4.5 px | two |
| lead (otter) | about 62 percent | about 4 px | two |
| numbers (octopus) | about 50 percent | about 5.5 px | two |
| offer (penguin) | about 48 percent | about 5 px | two |
| reviews (cat) | about 40 percent | about 4.5 px, behind glasses | two |
| store (hermit crab) | body about 40 percent, shell larger | about 7 px | two, on stalks |
| watchdog (dog) | about 54 percent with muzzle | about 4 px, almond | two, three-quarter |

### Scores

| Portrait | 1 Read | 2 Sil. | 3 Appeal | 4 Eyes | 5 Shape | 6 Pose | 7 Expr. | 8 Value | 9 Staging | 10 Craft | Total | Band |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| lead (otter) | 5 | 5 | 5 | 4 | 4 | 3 | 4 | 5 | 4 | 4 | **43** | B |
| frontdesk (owl) | 5 | 4 | 5 | 5 | 5 | 3 | 4 | 4 | 3 | 4 | **42** | B |
| offer (penguin) | 5 | 5 | 5 | 5 | 4 | 2 | 3 | 5 | 4 | 4 | **42** | B |
| numbers (octopus) | 5 | 3 | 5 | 5 | 4 | 4 | 4 | 3 | 2 | 4 | **39** | C |
| watchdog (dog) | 4 | 3 | 3 | 3 | 4 | 4 | 4 | 3 | 3 | 2 | **33** | D |
| store (hermit crab) | 3 | 3 | 4 | 4 | 3 | 3 | 3 | 3 | 3 | 3 | **32** | D |
| reviews (cat) | 4 | 2 | 4 | 4 | 3 | 3 | 4 | 2 | 2 | 3 | **31** | D |
| followup (pigeon) | 2 | 3 | 2 | 1 | 3 | 5 | 1 | 3 | 3 | 4 | **27** | E |
| backoffice (elephant) | 3 | 2 | 3 | 2 | 3 | 3 | 3 | 2 | 2 | 3 | **26** | E |
| yours (placeholder) | n/a | 4 | n/a | n/a | 4 | n/a | n/a | 4 | 5 | 5 | not ranked | |

Notes behind the scores:
- **Otter:** the best tile. Big pale head on a mid ground with a dark body under it: a textbook three-value read.
  One bright card in the paws. Loses a point on pose (frontal and still, which suits floating) and eyes (13 percent of
  head width, small for the schema).
- **Owl:** the heart-shaped facial disc is the strongest single shape in the set. Background has six props (window,
  moon, clock, neon sign, lamp, bell, calendar): it holds because they are dark and small.
- **Penguin:** reads instantly, clean values. The mirrored front view is the stiffest pose, and there is no brow
  shape, so the expression stays neutral.
- **Octopus:** charming face, but the purple body sits on teal at nearly the same value, and six props (tablet, mug,
  abacus, calculator, report, pencil) crowd the arms.
- **Watchdog:** the anatomy pass worked: ears and muzzle say German Shepherd. The black muzzle on a navy night merges
  at 48 px. It is the largest file, with padded decimals from a machine edit.
- **Hermit crab:** the shell (as a shop) is the largest and lightest shape, so the eye goes to the shell, not the
  crab; the coral body and the beige-orange shell are close in value. The antennae cross the eyes (already noted in
  memory).
- **Cat:** light grey cat in front of a lit lamp cone and a light table: the lowest figure-ground contrast in the set.
  Fur is drawn with many thin strokes that turn to fuzz at 120 px. Nine props.
- **Pigeon:** the best gesture in the set and the worst face. The bird is about a third of the tile and the head about
  a ninth, so at 48 px it is "a grey bird", and in the round chat button it shrinks further.
- **Elephant:** the ear and trunk carry the species, but the face is a single small profile eye, the grey-lavender body
  sits on a purple room at nearly the same value, and the room has shelves, boxes, a lamp, a calendar, gears, a mug,
  a clipboard and a button.

## The three weakest and what lifts each a full grade

### 1. Back-office elephant: 26 (E) to a target of 35 (C)

| Change | Criterion | Gain |
|---|---|---|
| Turn the head to three-quarter so both eyes show; eyes to 10 px radius with catchlights from the lamp (top left) | 4 Eyes, 7 Expr. | +2, +1 |
| Scale the head and ear group up about 25 percent about the neck, so the head reaches about 40 percent of tile width | 3 Appeal, 1 Read | +1, +1 |
| Drop the shelves, boxes and gears panel one value step darker and desaturate them by half; delete the gears panel or the robot button | 9 Staging | +2 |
| Add a warm rim light from the lamp along the top of the head, the ear edge and the trunk, so the grey body separates from the purple wall | 2 Sil., 8 Value | +1, +1 |
| Square up the shape idea: blockier shoulders and a flat-topped cap, so "steady" reads | 5 Shape | +1 |

Total plus 11, to about 37. Keep the class names (`backoffice-earn`, `backoffice-trunk` and the rest) so the fan and
sway keep working.

### 2. Follow-up pigeon: 27 (E) to a target of 35 (C)

| Change | Criterion | Gain |
|---|---|---|
| Crop in: scale the whole bird about 1.6x so it fills about 60 percent of the tile, wings cut by the frame edge if needed | 1 Read, 2 Sil. | +2, +1 |
| Enlarge the head about 1.5x relative to the body and turn it slightly toward the viewer; eye to 9 px radius, orange ring kept, catchlight added | 3 Appeal, 4 Eyes | +2, +2 |
| Give it a brow tuft and a soft lid line so the face can show "on its way" | 7 Expr. | +2 |
| Simplify the city to one silhouette band at one value | 9 Staging | +1 |
| Add a face crop for the chat button (Patterns) | 1 Read in the button | covered above |

Total plus 12, to about 39. Keep the diagonal: it is the one tile with real motion in the pose. The head should still
thrust and hold (see `GOLDSMITH-MOTION.md`), so keep `followup-bob` on the head group only.

### 3. Review cat: 31 (D) to a target of 36 (C)

| Change | Criterion | Gain |
|---|---|---|
| Move the lamp cone off the head: put the lamp on the right edge and let the wall behind the head fall to the darkest value | 2 Sil., 8 Value | +2, +1 |
| Rim light on the cat's back and ears from the lamp | 8 Value | +1 |
| Replace the fur hatching with three or four shaped tufts per side (cheek, chest, tail), stroke widths cut to three | 10 Craft, 5 Shape | +1, +1 |
| Cut props to the notebook, the fork with cake, and the star sign; drop the bell, the second cup and the blinds detail | 9 Staging | +2 |
| Thinner glasses frame or glasses pushed up on the forehead, so the green eyes are clear at 48 px | 4 Eyes | +1 |

Total plus 9, to about 40. The tail (the cat's signature movement) needs to stay visible after the clean-up.

### Next in line

Hermit crab (32): darken the shell a step, lift the coral, move the antennae off the eyes. Watchdog (33): a cool
rim light on muzzle and ears, then a precision pass to one decimal.

## What to fix on nathanjsong.com

Ranked by impact, from loading the local site at 390 and 320 px on 2026-11-30.

1. **Chat button on every `/agents/<id>` page (48 by 57 px, `.ac-fab-f`):** the round crop shows the full tile. The
   pigeon is small and off centre; the elephant's face sits on the ring. Add the face crop pattern.
2. **`/agents/followup`, `/crew`, `/` card for Follow-up (92 by 107 px at 390 and 320):** the pigeon's face cannot be
   read. Redraw per the plan above.
3. **`/crew` and `/` card for Back-office:** low value contrast and clutter; at 92 px it reads as "a grey animal in a
   purple room". Redraw per the plan above.
4. **`/crew` card for Reviews:** cat merges with the lamp cone at 92 px.
5. **`/crew` cards at 390 px:** the portrait is 92 px wide beside about 180 px of empty card. A larger portrait is
   Mary's call; flagged, not changed.
6. **Dark tiles on dark cards (Back-office, Watchdog, Your agent):** the tile edge disappears against the card at
   phone width. A 1 px light inner ring on the tile, or a lighter top of the background gradient, would hold the
   rounded shape.
7. **Hermit crab antennae cross the eyes** at every size (known since 2026-11-30, not yet fixed).
8. **File hygiene:** Watchdog at 28 KB with 321 padded decimals; every file has 70 to 107 distinct colours. No visible
   bug, but recolouring and keeping value structure consistent is slow until tokens exist.

## Drills

1. **Thumbnail first.** Before touching a file, draw the animal as three filled shapes at 48 px (head, body, one
   prop). If the three shapes alone do not name the animal, the detailed drawing will not either.
2. **Blackout.** Set every fill to black inside the tile (`filter: brightness(0)` on the animal group only) and look
   at the outline. Ears, muzzle, beak or arms must break the outline.
3. **Three values only.** Recolour a copy of the portrait with three greys. Fix the drawing until it reads, then
   bring colour back by hue only, keeping the values.
4. **Eye ladder.** Duplicate a head and try iris radius 7, 9, 11 and 13 in the viewBox. Render at 48 px. Pick the
   smallest that still shows a dark dot with a light catchlight.
5. **Brow-only acting.** With the mouth fixed and closed, make five moods by moving only brows and lids: calm, curious,
   asking, pleased, focused. Keep the ones a stranger names correctly at 120 px.
6. **Prop diet.** Remove props one at a time from a busy tile. Stop when removing the next one would hide the job.
7. **Palette squeeze.** Map every hex in a file to the nearest of 16 tokens and render before and after. If
   nobody can tell, keep the 16.

## Sources

Read on 2026-11-30:

- Glocker, Langleben, Ruparel, Loughead, Gur, Sachser (2009), "Baby schema in infant faces induces cuteness
  perception and motivation for caretaking in adults", Ethology. PDF:
  https://www.cceb.upenn.edu/csa/assets/user-content/documents/BabySchemainInfantFacesInducesCutenessPerceptionandMotivationforCaretakinginAdults.pdf
- Kringelbach, Stark, Alexander, Bornstein, Stein (2016), "On cuteness: unlocking the parental brain and beyond",
  Trends in Cognitive Sciences: https://pmc.ncbi.nlm.nih.gov/articles/PMC4956347
- University of Oxford news on the same review: https://www.ox.ac.uk/node/509326
- University of Alaska Fairbanks, Alaska Science Forum, "Time and the teddy bear":
  https://www.gi.alaska.edu/alaska-science-forum/time-and-teddy-bear
- "What is Shape Language?" teaching sheet, unattributed, hosted on waltdisney.org:
  https://waltdisney.org/sites/default/files/2020-04/T&T_ShapeLang_v9.pdf
- Eran Alboher in Creative Bloq, "How shape can make or break your character art":
  https://www.creativebloq.com/art/digital-art/how-shape-can-make-or-break-your-character-art
- web.dev, "How to create high-performance CSS animations": https://web.dev/articles/animations-guide
- MDN, transform-box: https://developer.mozilla.org/en-US/docs/web/css/transform-box
- MDN, stroke-linejoin: https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-linejoin
- W3C, Understanding SC 1.4.11 Non-text Contrast (WCAG 2.1):
  https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast (illustrations that are decorative or essential are
  outside the 3:1 rule, so figure-ground here is a craft rule, not a conformance rule)
- SVGO README (mirror in Chromium DevTools):
  https://chromium.googlesource.com/devtools/devtools-frontend.git/+show/HEAD/node_modules/svgo/README.md

Not verified (fetch blocked or not read; nothing above rests on them):
- Borgi and others 2014, baby schema in human and animal faces and children's gaze (Frontiers in Psychology).
- Sadr, Jarudi and Sinha 2003, the role of eyebrows in face recognition (Perception).
- SVGO preset-default plugin list at svgo.dev (only `removeViewBox` being in the default preset was confirmed, from
  the README).
- Support for SVG `<view>` fragment crops inside `<img>` in current browsers.
- The dog inner-brow muscle fact used in Rule 13 comes from `GOLDSMITH-MEMORY.md` (Kaminski and others, PNAS 2019),
  not re-read here.
