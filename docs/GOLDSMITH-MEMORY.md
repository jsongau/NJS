# Goldsmith memory: drawing animals that read as the animal

Goldsmith draws the SVG art and icons. How things move is in `docs/GOLDSMITH-MOTION.md`: read it before animating. Read this before drawing or changing any animal portrait in
`assets/studio/agents/`. First entry: 2026-11-29, the Watchdog (German Shepherd).

## Research library (2026-11-30)

Read these before drawing or animating, after this file and `GOLDSMITH-MOTION.md`:

| Doc | What it holds |
|---|---|
| `docs/goldsmith/anatomy.md` | sourced anatomy for all nine animals, landmark rules, common mistakes, drills |
| `docs/goldsmith/appeal-and-construction.md` | appeal, value, shape language, SVG construction, the 50-point rubric and scores |
| `docs/goldsmith/motion-advanced.md` | species-true timing, chains, blinks, the action state, phone performance budgets |

## The rules that lifted every portrait (2026-11-30, second pass)

1. **Write three tells per animal before drawing**, and check each survives at 48px and in the 48 by 57px round
   chat-button crop (`.ac-fab-f`, cropped per agent with `--fz`, `--fx`, `--fy` in `agent.css`).
2. **Head at least 40 percent of the tile width; each eye at least 9px in the 240 viewBox with a catchlight; both
   eyes show or the one eye faces the viewer.** The pigeon went from 27 to 41 on the rubric mostly from this.
3. **Three-value read:** the head sits on a different grey from what is behind it. One light, stated in a comment,
   and a rim light where the figure meets a dark background. Gradients for contact shadows, never blur filters.
4. **Grips cross over the object,** and a dark hand never sits on a dark body (the otter's paws are now light tan).
5. **Species, not a mix.** Gentoo penguin: a white band over the crown joining the eye patches, a thin eye ring, a
   narrow orange bill with a black ridge, stiff paddle flippers that never bend at an elbow. Hermit crab: the soft
   abdomen stays in the shell, the body comes out of the opening, two walking-leg pairs a side, one big claw; no
   eyelids, so it "blinks" by dipping its eye stalks. Pigeon: wing bars on the inner wing, white patch on the lower
   back, dark tail band, the head stays level while the body moves. Barn owl: eyes never move in the head, the head
   turns; folded wings have no feather fingers; blinks with the upper lid. Octopus: suckers underneath in two rows on
   the inside of each curl, eyes on the head below the mantle, mouth at the arm hub, bar pupils. Cat: vertical slit
   pupils, the slow blink narrows then closes. African elephant: two finger tips on the trunk, mouth below the trunk.
6. **Palette as 12 to 20 tokens declared once; three stroke widths; one decimal; under 28 KB raw.** The second pass
   cut colours from 85 to 94 per file to 18 to 20.
7. **The action state (`.go`) animates only wrapper groups the idle loop never touches,** so nothing snaps when hover
   starts (the hermit crab used to jump 22.9 percent of its pixels).
8. **Breath from the real animal at its calm end** (a calm elephant breathes every 12 to 15 seconds; the old one
   breathed every 4.4). Character beats share one 12 second clock, scenery loops on prime numbers of seconds, blinks
   fall at uneven gaps, no `stroke-dashoffset` or `fill` in idle loops.
9. **Pause what cannot be seen.** Inline portraits pause off screen and rest after three loops; a phone runs at most
   two at once (`crew.js`, `agentpage.js`).

10. **A portrait must parse as XML.** It loads as an `<img>`, where one stray `</g>` blanks the whole drawing while the
   inline copy still renders, so the mistake hides. `tests/studio/portraits.test.mjs` checks every file (the owl
   shipped blank once on 2026-11-30 and was caught by eye in a preview sheet).

11. **Front-facing beats a clever three-quarter view when the eyes go wrong.** Jay on the elephant: "he looks weird
   with its eyes". The second pass had added a far eye on the bridge of the trunk in a semi-realistic style, and it
   read as uncanny. The remake (2026-11-30) is front-facing: two large dark eyes level with each other, each with
   two catchlights, soft brows, blush, the trunk between them holding the cup, toenails instead of human hands. When
   an eye fix is asked for, simplify the face before adding detail.

12. **Attach the head.** (Jay, 2026-12-06: "attach the head to it".) A head floating over a separate round body reads
   as a sticker. Draw the torso from under the jaw with shoulders wider than the head, drop a soft contact shadow
   under the chin, let the ears overlap the shoulders, and run straps or a collar up under the ears. Forelegs start
   at the shoulders, bend only at the wrist, and end in a broad pad with four nails on its front edge (elephant).
   Draw a trunk or tail as one continuous path: chained segments with outlines show seams.
13. **Arms carry weight: draw the whole chain and the ground.** (Jay, 2026-12-06: "make the arms better looking and
   study physics and anatomy".) Trace every forelimb shoulder, upper arm, elbow, forearm, wrist, foot, and name each
   bend: the elbow bends back, so a resting forearm comes forward. An elephant's limb is a pillar (Smuts and
   Bezuidenhout 1993): keep it thick, give the elbow's olecranon a bump out and back, narrow it a little at the
   wrist, then let the foot flare over its fat cushion. Physics: give a resting limb something to rest on (a desk,
   the ground) that does not breathe or nod with the body; flatten the sole on contact, let the cushion spread past
   the foot, drop a contact shadow, put creases only on the compressed side of each bend (elbow crook, wrist front),
   and light the surfaces that face the lamp. A pressing foot squashes (wider, shorter) from its contact point, it
   never rotates. Layer the held object between the upper arm and the forearm so the forearm crosses over it.

Still open after the second pass: the cat's forelegs grow from the chest like arms, the penguin is mostly a front view, the octopus's six straight arms keep old sucker dots on top.

## The test every portrait has to pass

1. Shrink it to 48 px. Can a stranger still name the animal? The mega nav shows it at about 64 px.
2. Cover the props (cap, badge, torch). Does the animal still read from the head alone?
3. Three breed or species "tells" must survive at thumbnail size. Write them down before drawing.

## German Shepherd: what the breed standard says (source: GSDCA / AKC standard)

| Part | Fact | What it means in the drawing |
|---|---|---|
| Muzzle | Long, strong, wedge shaped; its topline runs parallel to the skull's topline | The muzzle is about half the head length. A short blunt snout reads as a fox, a bear or a generic cartoon dog |
| Stop | Forehead only moderately arched, sloping into the muzzle "without an abrupt stop" | A gentle step between brow and muzzle, never a right angle |
| Lips and jaw | Lips firmly fitted, jaws strongly developed | One clean dark lip line, a visible underjaw, no hanging flews |
| Nose | Predominantly black | A large black leathery nose with one highlight and a comma nostril |
| Eyes | Medium size, almond shaped, set a little obliquely, not protruding, as dark as possible | Almond outline tilted up toward the ear, dark brown iris. Round amber eyes read as a cat or an owl |
| Ears | Moderately pointed, in proportion to the skull, open toward the front, carried erect at attention with centre lines parallel | Ear height about the skull height, broad base, inner ear facing the viewer. Very tall thin ears read as a fox or a bat |
| Neck | Strong, relatively long, carried high when alert, thicker hair on the neck | A ruff of longer fur under the jaw and down the chest |
| Feet | Short and compact, well arched toes, thick pads, short dark nails | Four separate rounded toes fanned slightly, each with a dark nail, plus a dewclaw. One smooth lump reads as a fist or a mitten |
| Coat | Medium double coat; short hair on head, inner ear, foreface, legs and paws | Smooth planes on the face, fur tufts only at cheek, neck and chest |
| Expression | "Keen, intelligent and composed", direct and fearless but not hostile, somewhat aloof | Calm closed mouth and steady gaze. No snarl, no bared teeth |

Colour tells for the classic black and tan dog: black mask over the whole muzzle, black saddle over the back,
tan cheeks, chest and legs, dark ear backs with lighter inner ears.

## Posture: what a body says (sources: ASPCA Pro canine body language tips, AKC body language guide)

| State | Ears | Eyes | Mouth | Body |
|---|---|---|---|---|
| Relaxed | Slightly back or to the sides | Soft, almond, no white showing | Often open, corners turned slightly up | Loose |
| Alert, interested | Forward toward the thing | Focused gaze | Closed | Weight shifts forward, tail may rise |
| Aroused | Forward, forehead wrinkled | Wide pupils, sometimes white showing | Fast panting | Stiff, hackles may lift |
| Fearful | Pinned back | White of the eye showing ("whale eye"), looking away | Closed with lips pulled back, lip licking, yawning | Lowered, leaning away, tail tucked |
| Offensive threat | Forward | Hard fixed stare | Wrinkled muzzle, short lip, teeth | Tall, tense, head above shoulders |

Rules that follow:
- A working guard dog on duty is **alert**: ears forward and erect, mouth closed, eyes soft but focused, head
  carried high, chest forward. That is the Watchdog's resting pose.
- Never show the white of the eye, pinned ears or a wrinkled muzzle on a brand character: they read as fear
  or threat, even at small size.
- An open mouth with a tongue reads as friendly and relaxed, and is the strongest "this is a dog" signal. Save
  it for a happy moment (a check passed), not for the watching pose.
- Hover actions should move the parts a real dog moves: ears first, then the head, then the body.

## What changed on the Watchdog (2026-11-29)

Jay said the portrait did not read clearly. Measured against the table above:
- Muzzle was about 40 percent of the head and blunt. Now a long wedge with a gentle stop and a visible underjaw.
- Ears were taller than the skull and thin. Now shorter, broader, open to the front.
- Eyes were round and amber. Now almond, tilted, darker.
- Nose was small. Now large and black with a nostril and highlight.
- The paw was one lump with four lines. Now four arched toes with dark nails and a dewclaw around the torch.
- The black mask now covers the whole muzzle; cheek fur tufts added.
Class names (`watchdog-earn`, `watchdog-earf`, `watchdog-head`, `watchdog-eye`, `watchdog-lid`,
`watchdog-torch` and the rest) are unchanged, so every animation still runs.

## Faces that move: eyes and brows (added 2026-11-30)

Source: Kaminski and others, "Evolution of facial muscle anatomy in dogs" (PNAS 2019), abstract via the
University of Portsmouth research portal. Dogs have a muscle that raises the inner eyebrow intensely (the
levator anguli oculi medialis); it was present in all dogs studied and absent in wolves. The movement makes
the dog look more youthful, resembles a human sad expression, and may trigger a nurturing response.

What that means when animating a dog:
- The cute brow is the **inner** end lifting, the end nearest the muzzle. Rotate each brow about its outer end.
- Raise both inner brows for the soft "asking" look. Raise one brow with a small head tilt for the curious look.
- Widen the upper lid a little with the brows, and let the gaze drift to the viewer. Never show the white.
- A slow half-closed lid is the calm "soft eyes" look. A fast full close is a blink. A double blink reads as thinking.

The Watchdog's idle loop is 12 seconds, all parts on the same clock so they stay in step:

| Second | What happens | Parts |
|---|---|---|
| 0.9 | Blink | `watchdog-lid`, `watchdog-lash` |
| 1.8 to 2.4 | Glance up the beam | `watchdog-iris` |
| 2.8 to 3.6 | One brow up, head tilts, eyes to the viewer | `watchdog-brown`, `watchdog-head` |
| 5.3 to 6.5 | Both inner brows up, lids widen, a crease shows | `watchdog-brown`, `watchdog-browf`, `watchdog-crease` |
| 7.4 and 7.8 | Double blink | lid, lash |
| 8.5 and 8.9 | Two sniffs, eyes drop to the nose | `watchdog-nose`, iris |
| 9.8 to 10.8 | Soft half-closed eyes | lid, lash |

Checking frames: pause every animation and jump the clock with a negative delay, scoped per copy
(`#copy * { animation-play-state: paused; animation-delay: -5.9s }`). A rule that is not scoped sets every
copy on the page to the same moment.

## Hands that hold things

- A grip reads when the fingers cross **over** the object and the object shows on both sides of the hand.
  Toes hanging in front of a handle read as a paw resting, not holding.
- Toes run across the handle at a right angle to it, knuckles on one side, nails curling round the far edge.
- Put the fifth toe (the dewclaw) on something with a job, here the switch.
- Draw the hand inside the moving group of the object, pivoted at the grip, so the two turn as one. Hide the
  wrist seam with fur tufts in the still layer.
- A soft shadow on the handle under the toes makes the hand sit on top of it.

## Sea otter (Lead agent, 2026-11-30)

Sourced facts (US Department of the Interior; NOAA Ocean Today): floats on its back; wraps itself in seaweed so
it does not drift while resting; keeps food and a rock in a loose pouch of skin under the forearm; uses a rock
as a tool; forepaws are agile with padded palms; grooms a lot, rubbing forepaws together; the thickest fur of
any animal; sensitive whiskers; nostrils and small ears close under water. Not in the sources read, so not
used: otters holding hands.

Tells at 48 px: a broad pale head with tiny ears, a big dark nose pad on a pale whiskered muzzle, forepaws on
the chest. Lesson from the three concepts: the one that put **one bright object in the paws** (a glowing
card) read best small, because dark paws on a dark chest vanish. A diagonal full-body pose shrinks the head too
much for a tile.

Sources: https://www.doi.gov/blog/12-facts-about-otters-sea-otter-awareness-week ·
https://oceantoday.noaa.gov/seaotteranatomy

## Penguin (Offer agent) and hermit crab (Store agent), 2026-11-30

Penguin, sourced (BBC Wildlife): gentoo, Adelie and chinstrap penguins build nests from pebbles to lift eggs off
frozen ground; pebbles are scarce; a pebble is passed beak to beak to a mate. Do not draw or write a "proposal":
the source says evidence for it is hard to come by. Tells at 48 px: black head with white eye patches, orange
beak, white front, one coral ticket held against the belly.

Hermit crab, sourced (BBC Wildlife): no hard shell of its own, lives in an empty mollusc shell and carries it;
moves to a bigger shell as it grows; judges a shell with stalked eyes, legs and antennae; the right claw is the
larger one; some carry an anemone on the shell and take it along when they move. Cute, not creepy: two big
shiny eyes on short stalks, a smile, soft coral body, and the shell dressed as a shop (awning, sign).
Known weak points to fix on a later pass: the antennae cross the eyes, and the sign's bag icon can read as a lock.

Sources: https://www.discoverwildlife.com/animal-facts/birds/why-do-penguins-give-stones-to-each-other ·
https://www.discoverwildlife.com/animal-facts/7-things-you-never-knew-about-the-hermit-crab/

## Working method

- Edit the file in `assets/studio/agents/<id>.svg` directly. There is no generator.
- Keep the class hooks. The idle and hover animations in the file's own `<style>` find parts by class.
- Eye shapes appear three times per eye (clip outline, shadow stroke, lash). Change all three together.
- Render at 480, 240, 72 and 48 px side by side before and after. Send Jay the comparison.
- Sources go in this file. Read the source before writing a fact from it.

Sources: https://www.gsdca.org/?p=90 · https://www.aspcapro.org/resource/canine-body-language-tips ·
https://www.akc.org/expert-advice/lifestyle/how-to-read-dog-body-language/ ·
https://researchportal.port.ac.uk/en/publications/evolution-of-facial-muscle-anatomy-in-dogs/

## 2026-12-22, coach portal avatars (`assets/studio/portal/avatars.js`, `avatars.css`)

Twelve 64 by 64 client avatars drawn as strings by one function: otter, owl, fox, panda, penguin, tiger, bunny,
frog, koala, red panda, shiba, axolotl. Sheet: `njs-preview/goldsmith/sheet.html` (not in the repo).

What worked:
- **A bust, clipped to the tile, under a head that is not clipped.** Shoulders attach the head (rule 12) and the
  ears may stand past the circle, which is most of the silhouette at 32px. The bust and the head are two `g.bob`
  groups so the portal's idle and hop still move both.
- **Two fur gradients per animal in bounding-box units** (`cx .32 cy .24`, light top left). One gradient shades
  the head, each ear and the bust separately, so three stops buy shading on every part.
- **Dark eyes with a big catchlight on the light side and a small bounce light opposite, set below the middle of
  the head and wide apart.** A short lid line above each eye, the two drawn slightly differently, gives the
  confident look without any angle that reads as angry.
- **A dark face needs a coloured iris** (shiba, and a thin grey lid line on the panda's patches). A dark eye on
  dark fur vanishes at 32px.
- **Dotted strokes as fur and frill:** `stroke-dasharray="0 3.1"` with round caps draws a ring of dots (koala ear
  fluff, axolotl gill fringe, owl disc feathers). A butt-capped dash over a thick stroke draws tail rings.
- **`fill="none"`, round caps and round joins once on the root svg** saved about 300 bytes an animal.
- **Tell by colour family first:** four orange animals were the risk. Fox is bright orange with tall dark-backed
  ears; red panda is deep russet with white ears and a dark body; tiger is yellow gold with round ears and
  stripes; the shiba became black and tan.

What failed:
- A cream heart-shaped mask around the otter's eyes with ears at the sides read as a monkey. The fix was a pale
  tan head on a dark body, small wide-set eyes, a broad nose pad and long whiskers.
- Tails drawn outside the circle read as worms. Inside a round tile there is almost no room beside the head: the
  tail has to wrap across the front of the bust, clipped by the tile.
- A hard-edged chin shadow wider than the neck reads as a collar. Keep it mostly hidden behind the chin so only a
  sliver about 1px deep shows.
- Yellow brow plumes on the penguin drawn sloping down to the middle read as a frown. Arc them over the eye.
- A global find and replace that strips an attribute also strips it from the root. Check the root after any
  bulk edit (the round caps vanished once and every dotted fringe with them).
- The 2.5 KB target was missed: ten of the twelve are 2.6 to 2.9 KB (about 0.8 to 1.0 KB gzipped). The fixed
  cost (root, three gradients, the clip, two eyes) is about 1.2 KB before any drawing.

Rules for next time:
1. Ids that repeat on a page get a suffix per call, never a fixed name: copies resolve to the first one in the
   document, and if that one is in a hidden view every visible copy loses its fills. The sheet puts a hidden
   copy of every animal first to prove it. Callers must call `avatar()` once per place, never reuse a string.
2. Budget the fixed cost first, then spend what is left on the two or three tells.
3. Signature idles live on their own wrapper inside the hook group (`g.ear-r > g.av-flick`), never on the hook.
4. Work out travel before writing a rotation: degrees times the distance from the pivot. A 4 degree head tilt
   moves an ear tip almost 3px in a 64px drawing. The portal limit is about 2px and no loop under 3 seconds.
5. Judge at 32px on the dark page as well as the light one, and at 240px for the face. Three rounds minimum.
