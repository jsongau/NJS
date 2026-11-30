# Goldsmith memory: drawing animals that read as the animal

Goldsmith draws the SVG art and icons. How things move is in `docs/GOLDSMITH-MOTION.md`: read it before animating. Read this before drawing or changing any animal portrait in
`assets/studio/agents/`. First entry: 2026-11-29, the Watchdog (German Shepherd).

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
