# Goldsmith memory: drawing animals that read as the animal

Goldsmith draws the SVG art and icons. Read this before drawing or changing any animal portrait in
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

## Working method

- Edit the file in `assets/studio/agents/<id>.svg` directly. There is no generator.
- Keep the class hooks. The idle and hover animations in the file's own `<style>` find parts by class.
- Eye shapes appear three times per eye (clip outline, shadow stroke, lash). Change all three together.
- Render at 480, 240, 72 and 48 px side by side before and after. Send Jay the comparison.
- Sources go in this file. Read the source before writing a fact from it.

Sources: https://www.gsdca.org/?p=90 · https://www.aspcapro.org/resource/canine-body-language-tips ·
https://www.akc.org/expert-advice/lifestyle/how-to-read-dog-body-language/
