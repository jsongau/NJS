# Animal anatomy for stylised portraits

Goldsmith draws nine animals for the agent portraits in `assets/studio/agents/`. A stylised animal can break almost any
proportion and still read, but it cannot break the skeleton: joints that bend the wrong way, a part on the wrong side,
or one species' markings on another read as "wrong" to a viewer even when they cannot say why.

Cast (agent id: animal): lead: sea otter · offer: penguin · store: hermit crab · frontdesk: barn owl ·
followup: homing (rock) pigeon · reviews: domestic cat · numbers: octopus · backoffice: African elephant ·
watchdog: German Shepherd. `yours.svg` is an empty placeholder bust, not an animal.

## Rules

1. **Write the three tells before drawing.** For each animal, name three features that alone identify it at 48 px
   (listed per animal below). Why: a portrait shown in a 48 to 64 px tile keeps only big shapes. Check: render at
   48 px, cover the props, ask someone to name the animal.
2. **Keep the landmark skeleton even when you squash it.** Stylise lengths and sizes, never the order or direction of
   joints. Why: viewers read joint direction before detail. Check: trace each limb from body to tip and name every
   bend; each must bend the way the real joint bends (tables below).
3. **Mammal forelimbs bend backward at the elbow and forward at the wrist; hind limbs bend forward at the knee and
   backward at the hock.** Cats and dogs stand on their toes, so the hock is the joint that looks like a backward
   knee (Catster vet answer). Check: in a standing or sitting pose the hock points to the rear.
4. **A bird's backward bend is the ankle, not the knee.** The knee is hidden in the body feathers; the visible lower
   leg is the tarsometatarsus (Discover Wildlife). Check: no bird in the set shows a knee; feet come straight out of
   the belly feathers.
5. **A bird wing is an arm.** Secondaries ride on the forearm, primaries on the fused hand (American Bird
   Conservancy). A folded wing lies along the side with the primaries stacked to a point over the tail. Feathers are
   never fingers: a wing cannot pinch, wave five digits, or hold a pen. Check: no wing tip is split into separate
   finger shapes holding something.
6. **Penguin flippers do not fold.** Elbow and wrist are almost fused into a flat paddle (SeaWorld); penguins are the
   only birds that cannot fold their wings (American Bird Conservancy). Check: each flipper is one stiff tapered blade
   from shoulder to tip, no elbow kink, no hand.
7. **Mark the species with its own pattern, never a mix.** Gentoo, Adelie and chinstrap differ mainly in head
   markings and bill colour; mixing them makes "a penguin" that is none of them. Check against the penguin table.
8. **Octopus suckers are on the underside of the arms, in two rows in most species** (Britannica; Scientific American).
   When an arm curls, suckers show on the inside of the curl. Check: no sucker on the outer edge of a curl or the
   upper surface of an arm.
9. **An octopus has no face on its mantle.** The mantle is the body sac; the eyes sit on the head below it; the mouth
   and beak are at the centre of the arm web, on the underside (Britannica). Check: if a mouth is drawn for
   expression, it sits at the arm hub, not between the eyes on the mantle.
10. **A hermit crab is half hidden.** It walks on its second and third leg pairs; the fourth and fifth are short and
    grip the inside of the shell; the soft abdomen stays coiled in the shell (Britannica; Smithsonian Zoo). Check: two
    walking legs a side, no abdomen or crab "apron" outside the shell, body emerging from the aperture.
11. **African elephant tells beat generic elephant.** Big ears that rise above the neck, a single-domed head, a dip in
    the back, two finger tips on the trunk, tusks in both sexes, very wrinkled skin (WCS; SANParks). Check: count the
    trunk tip fingers; check ear height against the neck.
12. **Trunk and tusk come out of the upper jaw; the mouth is below the trunk.** Tusks are upper incisors (SeaWorld).
    Check: the tusk root sits beside the trunk base and the lip line sits under the trunk, never on the cheek.
13. **Grips read when the holding part crosses over the object.** Fingers, toes, suckers or trunk tip must wrap the
    object so it shows on both sides (existing Goldsmith rule). Check: cover the hand; the object should look cut in
    two by it.
14. **Pupils say who the animal is.** Cats ambush and have vertical slit pupils (Science News on Banks 2015);
    octopus pupils are rectangular (Smithsonian Ocean); most birds have round pupils. Check: the cat has a slit or a
    tall oval in daylight scenes; the octopus has a bar pupil.
15. **Fur, feather and shell are suggested at the silhouette and at one or two zones, never all over.** Five to eight
    tufts on cheeks, ruff or chest; scale feathers only on a flipper edge; three growth lines on a shell. Why: texture
    everywhere turns to grey noise at 48 px. Check: at 48 px the texture should vanish without the shape changing.
16. **One dark part may not sit on another dark part when it carries the meaning.** Dark otter paws on a dark chest,
    crab eyes against a dark shell mouth and a dark penguin flipper on a dark side all vanish small. Put a light rim,
    a light object or a value step between them. Check: convert the 48 px render to greyscale; the hands and eyes stay
    separate.
17. **Read the source before writing a fact.** Anything marked unverified below is a lead, not a rule.

## Patterns

### General method (any animal)

1. Gather three photos or skeleton plates: side, three-quarter, front. Mark the landmarks: eye, ear base, nose or bill
   tip, shoulder point, elbow, wrist, hip, knee, hock or ankle, toe tips.
2. Measure in head lengths. Write the real ratios, then decide the stylised ratio once (for example "head = 0.6 of
   body height") and keep it for every animal in the set so the cast looks like one family.
3. Gesture line and landmark dots first, then masses as ellipses, then the silhouette.
4. Pose from behaviour, not from people: an otter floats on its back with food on its chest; a cat sits on its
   haunches with forelegs straight; a penguin stands upright on legs set far back.
5. Add tells, then texture last, only where Rule 15 allows.
6. Render at 480 and 48 px; greyscale the 48 px copy (Rule 16).

### Landmark overlay

While drawing, add a temporary `<g id="lm">` of 2.5 px magenta circles, each with a `<text>` naming the joint and
its bend ("elbow, bends back"). Delete it before commit.

### Light rim on a dark hand (Rule 16)

Give the paw path `stroke="#e9d3b8" stroke-width="1.6" stroke-opacity=".55" paint-order="stroke"`.

### Fur in few shapes

One silhouette path, then three to five zigzag notches at cheek, ruff or elbow. Inner fur is two or three
curved strokes of 1 to 1.5 px one tone lighter, never a fill pattern.

### Feathers in few shapes

A folded wing is three bands: coverts (a rounded shield), secondaries (a band of three or four broad feathers), and
primaries (a stack that tapers to one point). Overlap them like roof tiles, tips toward the tail.

```svg
<g class="followup-wing">
  <path d="M110 120q30 -6 52 10q-26 14 -52 6z" fill="#b9c2cf"/>            <!-- coverts -->
  <path d="M118 136q30 6 54 0l-6 10q-24 4 -48 -2z" fill="#a3adbb"/>        <!-- secondaries -->
  <path d="M150 140q30 4 52 16q-30 2 -54 -6z" fill="#6f7a8a"/>             <!-- primaries to one point -->
</g>
```

### Suckers on an arm (Rule 8)

Put suckers on a path offset to the inside of the curl and taper their radius toward the tip. Two rows: alternate
the offset a little either side of the centre line. Taper is a drawing convention here (see unverified list).

Compute the points once with `getPointAtLength` on the arm path (normal to the path, inner side, two staggered
offsets) and bake the circles into the SVG; do not ship a script.

### Animal sheets

#### Sea otter (lead)

| Part | Fact | Drawing rule |
|---|---|---|
| Forepaws | Short forelimbs, retractable claws, tough padded palms, short stiff toes; flexible for rubbing, twisting, pulling (NOAA; ADW; ADF&G) | Mitten paws: a padded palm plus four short toe bumps on top, no long fingers. The palm faces the object |
| Pouch | Loose skin pocket under each forearm holds food and a rock (NOAA; ADW) | A slight bulge under the arm if a rock is shown |
| Hind feet | Long hind legs, broad flat webbed feet (ADW) | Big fan feet at the bottom of the frame, toes joined by web, wider than the forepaws |
| Tail | Muscular, under a third of body length (ADW; NOAA) | Short flat paddle |
| Head | Round furry face, short nose, rounded eyes and ears, long whiskers (ADW). Older otters go silvery on the head (ADF&G; USGS "grizzle") | Broad round head, small low ears, dark nose pad, pale head over darker body is correct and helps |
| Floating | Floats on its back, wraps in kelp, eats food set on its chest (ADW; ADF&G) | Supine or reclined pose, belly up, object on the chest |
| Fur | Two layers, densest fur; guard hairs lie flat when groomed (NOAA) | Smooth body, tufts only at cheeks and elbows |

Tells at 48 px: pale broad head with dark nose pad, whiskers, paws on chest with a light object. Common mistakes:
river-otter body (long, standing on land), long human fingers, ears on top of the head, upright "standing in water"
pose that reads as a bear or hamster.

#### Penguins (offer)

| Species | Head | Bill | Feet | Source |
|---|---|---|---|---|
| Gentoo | Black head; a triangular white patch **above** each eye, usually joined by a white band across the crown; narrow white eye ring | Orange-yellow to coral-red sides, black ridge and tips | Pale yellow to deep orange | NZ Birds Online; Australian Antarctic Division |
| Adelie | All-black head; white ring round the eye is the mark | Not confirmed from a source read (unverified: mostly black) | Unverified | Australian Antarctic Division |
| Chinstrap | White face below a sharply edged black cap; a thin black band from ear to ear under the chin | Black | Fleshy pink, black soles | NZ Birds Online |

All three are Pygoscelis, with a fairly long tail for a penguin (NZ Birds Online). Shared skeleton: flippers are
flattened bones with elbow and wrist almost fused, covered in short scale-like feathers (SeaWorld); legs short and set
far back, which is why penguins stand upright; webbed feet with visible claws (SeaWorld); the knee is hidden inside
the body (Discover Wildlife, birds in general). Feathers are short, dense and overlapping (SeaWorld): draw the body as
one smooth shape.

Holding: a penguin carries pebbles in the bill (Goldsmith memory, BBC Wildlife). A flipper can press an object flat
against the belly but cannot wrap round it. Tells at 48 px for a gentoo: white bonnet over the eyes, orange bill,
orange feet. Common mistakes: flippers drawn as arms with elbows and hands, a wide duck bill set in the middle of the
face, a white mask round both eyes (raccoon, owl), a crest on a species that has none.

#### Hermit crab (store)

| Part | Fact | Drawing rule |
|---|---|---|
| Claws | First leg pair are pincers; in common marine hermits the right claw is usually the larger (Britannica; BBC Wildlife). In the land hermit crab the larger claw is the left (Smithsonian Zoo) | Decide marine (right big) or land (left big) and keep it. The claws fold to block the shell mouth |
| Walking legs | Walks on pairs two and three; pairs four and five are short and grip the shell (Britannica) | Two walking legs per side, long, pointed tips, angled forward and down from the aperture |
| Abdomen | Soft, asymmetric, curls into the shell (Britannica; Australian Museum) | Never shown outside; no crab "apron" or belly plate |
| Eyes | Stalked compound eyes (Smithsonian Zoo; BBC Wildlife) | Eyes at the tips of stalks, stalks rising from the front of the head |
| Antennae | Two pairs: a long pair for feeling, a short feathery pair for smell and taste (Smithsonian Zoo) | Long antennae sweep out to the sides past the eyes, never across them; short feathery pair between the stalks |

Tells at 48 px: shell bigger than the animal, two eyes on stalks, one big claw. Common mistakes: a true crab (wide
carapace, eight splayed legs, smile on the shell front) sitting next to a shell, equal claws, antennae crossing the eyes.

#### Barn owl (frontdesk)

| Part | Fact | Drawing rule |
|---|---|---|
| Face | Heart-shaped facial disc of short feathers that funnels sound (Barn Owl Trust; Audubon) | The heart is the tell: point at the chin, dip above the bill |
| Ears | Openings inside the disc behind the eyes, one higher than the other (Barn Owl Trust) | No ear tufts, ever |
| Eyes | Relatively small for an owl (Audubon); fixed in tube-shaped bones, facing forward, so the owl turns its head instead (Britannica) | Eyes inside the upper heart, gaze changes by turning the head. Colour: dark (unverified from a source read) |
| Wings | Very large for the body, soft feathers with fringed edges (Audubon; Barn Owl Trust) | Long folded wings reaching past the tail |
| Legs and feet | Legs, toes and talons remarkably long (Barn Owl Trust); four toes, outer toe can turn backward to grip (Owl Pages); barn owls have a comb-edged middle claw (Owl Pages) | Long thin legs, two toes forward and two back when perched |
| Colour | Light brown upperparts, white underside (Barn Owl Trust); females more speckled on chest (Audubon) | Golden buff back and wings with fine dots, white front with a few small dark specks |

Common mistakes: ear tufts, round face, eyes as large as the disc, wing feathers splayed like fingers to hold things.

#### Homing pigeon / rock pigeon (followup)

| Part | Fact | Drawing rule |
|---|---|---|
| Shape | Large chunky dove, medium tail squared at the tip (USGS) | Small head, full breast, square tail |
| Head and neck | Dark grey head, neck and upper breast; green and purple iridescence on the hindneck (USGS) | Iridescent patch on the side and back of the neck, not the throat front |
| Wing bars | Two dark bars formed by the dark tips of secondaries and greater secondary coverts (USGS; Audubon; RSPB) | Two bars across the inner wing, parallel to the body when folded. Not on the primaries |
| Rump | White rump (USGS; Audubon) | White on the lower back above the tail, seen from above, not on the belly |
| Tail | Pale grey with a black terminal band (USGS) | Dark band across the tail tip |
| Wing skeleton | Primaries on the hand, secondaries on the forearm (American Bird Conservancy) | In flight the wrist is the forward point of the wing; primaries fan from it |
| Legs | Knee hidden, ankle is the visible bend (Discover Wildlife) | Feet tuck back under the tail in flight |

Bill dark with a pale cere and an orange eye are visible on many photos but not confirmed from a source read
(unverified). Common mistakes: wing bars on the primaries, white patch on the belly, one wing only in flight so the
bird reads as a fish or a plane.

#### Domestic cat (reviews)

| Part | Fact | Drawing rule |
|---|---|---|
| Stance | Digitigrade: walks on the toes with the hock off the ground (Catster vet answer) | Hind leg: thigh, forward knee, long shank, hock pointing back, foot on toes |
| Claws | Retractable (Merck Vet Manual; UMN lab guide); dewclaw is digit one on the forelimb and cannot retract (UMN) | Paws are soft rounds with toe beans; claws only when the action needs them |
| Whiskers | Sensitive, used to judge gaps (Merck); cats also have whiskers at the back of the wrist (UMN) | Whiskers root in the whisker pads beside the nose |
| Pupils | Vertical slits, the ambush predator pupil (Science News) | Slit or tall oval in bright scenes; round only when dim or excited |
| Sitting | Not confirmed from a source read | Haunches down, forelegs straight and close together, tail wrapped round the feet |

Common mistakes: a human torso with arms from the chest, paws drawn as fists gripping a pen, round human pupils,
plantigrade hind feet (heel on the ground).

#### Octopus (numbers)

| Part | Fact | Drawing rule |
|---|---|---|
| Arms | Eight, joined at the base by a web (Britannica; Smithsonian Ocean) | Eight arms from one hub, web skin filling the first part of each gap |
| Suckers | Two rows on the underside in most species, single file near the base (Scientific American; Britannica); about 200 per arm in the giant Pacific octopus (Seattle Aquarium) | Suckers on the inside of every curl, two staggered rows |
| Mouth | Beak at the centre of the arm web (Britannica); chitin beak (Seattle Aquarium) | Expression mouth, if any, under the eyes at the arm hub |
| Eyes | Rectangular pupil (Smithsonian Ocean); head only slightly separated from the body (Britannica) | Eyes on the sides of the head where arms meet mantle; bar pupils |
| Mantle | The main body sac, muscles push water through the funnel (Smithsonian Ocean) | The dome is the body, not a forehead; a funnel can show on one side |
| Skin | Colour cells and papillae change colour and texture (Smithsonian Ocean) | A few small bumps on the mantle are honest texture |

Common mistakes: suckers on top of the arms, a face on the mantle, round pupils, six or ten arms.

#### African elephant (backoffice)

| Part | Fact | Drawing rule |
|---|---|---|
| Ears | Big, fan-shaped, exceed the height of the neck (WCS; SANParks) | Ear top rises to the top of the head, ear reaches down past the jaw |
| Head | Fuller head, one dome (WCS; SANParks) | One smooth dome, not two bumps |
| Back | Dip in the back; highest point is the shoulder (WCS; SANParks) | Concave back line in any full-body view |
| Trunk | More rings, flexible, two finger-like tip projections (SANParks; WCS; SeaWorld) | Ring lines across the trunk, two fingers at the tip, tip used for small grips |
| Tusks | Upper incisors; both sexes in African (SeaWorld; SANParks) | Tusk root beside the trunk base |
| Feet | Toe walkers on a large heel fat pad that hides a bony "sixth toe" (National Geographic; Hutchinson and others, Science 2011; SeaWorld); toenails 4 or 5 front, 3 to 5 hind (SANParks) | Column legs ending in a broad pad with 4 or 5 nails on the front edge |
| Forelimb | An upright pillar; massive humerus and forearm, small short bones in the foot; the ulna is about five times heavier than the radius, whose shaft crosses the front of the ulna; a massive olecranon at the back of the elbow (Smuts and Bezuidenhout 1993) | Thick column with little taper; elbow bump out and back; a resting forearm comes forward from the elbow; slight narrowing at the wrist, flare at the foot |
| Skin | Very wrinkled (SANParks) | Wrinkle lines at trunk, eye and joints only |

Common mistakes: Asian traits (small rounded ears, twin domes, one trunk finger), human hands, a mouth on the cheek.

#### German Shepherd (watchdog)

Head sheet: `docs/GOLDSMITH-MEMORY.md`. Body (GSDCA standard): longer than tall, 10 to 8.5; straight forelegs;
upper thigh parallel to the shoulder blade; short tight metatarsus; compact arched feet; saber tail at rest.

## What to fix on nathanjsong.com

Method: every file in `assets/studio/agents/*.svg` rendered with Playwright at 480 px and 48 px, light and dark
background, animations paused at 0.3 s, plus 960 px crops of hands, feet and faces (screens in the scratchpad folder
`fan20/gs-anatomy/`). Ranked by how badly each error misleads, most severe first.

### store.svg (hermit crab): worst anatomy in the set
1. The body is a true crab sitting **in front of** the shell: wide oval carapace, pale belly plate, smile on the
   carapace front. A hermit crab's soft abdomen stays coiled in the shell and the head and legs come out of the
   aperture. Move the body into the shell mouth so only the head shield, claws and two leg pairs show.
2. Antennae cross over both eyes (already noted in memory). Root them beside the eyestalks and sweep them outward.
3. Walking legs are single smooth arcs splayed sideways like a crab's; give each one visible joints and point them
   forward and down out of the aperture.
4. At 48 px the eyes merge with the dark aperture behind them (Rule 16); add a light rim or a lighter shell lining.
5. Claw sizes: the big claw is on the crab's right, correct for a common marine hermit; keep it if the species is
   marine, flip it if Goldsmith ever labels it a land hermit crab.

### numbers.svg (octopus)
1. Suckers are one row of dots along the **top and outer edge** of every arm and on the outside of each curl. They
   belong on the underside, two rows, inside the curl.
2. The face (eyes plus smiling mouth) is on the front of the mantle, read as a forehead under a cap. Move the mouth
   to the arm hub below the eyes, or drop it; seat the eyes at the mantle and arm junction.
3. Pupils are round. Use horizontal bar pupils, with the same catchlight style, for an instant octopus tell.
4. Arms start from a flat rim with no web between them. Add a short web scallop between arm bases.

### offer.svg (penguin)
1. Head pattern is a white mask joining both eyes across the bill, which matches none of gentoo, Adelie or chinstrap
   and reads as an owl or raccoon. For a gentoo (orange bill): black head, a white triangle above each eye joined
   across the crown, black eye with a thin white ring.
2. Flippers bend at an elbow and wrap round the ticket with feather "fingers". Penguin flippers are stiff paddles.
   Press the ticket flat to the belly with straight flippers, or put the ticket in the bill.
3. Bill is a wide duck triangle set into the face with nostrils on top. Make it narrow and pointed, projecting
   forward, orange sides with a black ridge and tip.
4. Head tuft: none of the three species has a crest. Remove it, or keep it only as a one-feather tuft on a chick.
5. Feet are a good match for gentoo; tail is hidden, fine.

### followup.svg (homing pigeon)
1. The two dark wing bars are drawn across the **primaries** near the wing tip. They belong across the inner wing
   (secondaries and greater coverts).
2. A white oval sits on the belly and flank near the tail. The white of a rock pigeon is the rump on the lower back.
3. Only one wing is shown in flight; with no far wing the body reads as a fish or a plane at 48 px, where this
   portrait is the weakest in the set. Add the far wing behind the body as a darker shape.
4. Wing root sits high on the back; place the shoulder at the front third of the body so the wrist leads.
5. Correct already: dark grey head, iridescent neck, dark tail band, red tucked feet.

### frontdesk.svg (barn owl)
1. Both wings are used as hands: the right wing tip splays into four feather fingers to wave, the left into fingers
   on the bell. Make the wave a raised folded wing, primaries stacked, and tap the bell with the wing edge.
2. The raised wing appears to grow from beside the head. Root it at the shoulder, under the edge of the disc.
3. Eyes are very large for a barn owl (Audubon: relatively small for an owl). Shrink about 20 percent; keep them dark.
4. Breast has scalloped lines like a pigeon; barn owls show a plain white front with a few small specks.
5. Correct already: heart-shaped disc, no ear tufts, pale bill ridge, golden back with fine dots.

### reviews.svg (cat)
1. Forelegs grow out of the middle of the chest like human arms with no shoulder. Start each foreleg at the shoulder
   on the side of the body, elbow near the bottom of the ribcage.
2. Paws are grey lumps with no toes holding a fork and a pen. Show three or four toe beans curled round each handle,
   handle visible on both sides of the paw (Rule 13).
3. Pupils are round and huge. Use a tall oval or slit; it is a daytime cafe.
4. Grey paws on a cream cat read as gloves; either give it a consistent pointed pattern (grey ears, tail, face mask)
   or match the paws to the legs.
5. Correct already: whisker pads, pink nose, W mouth, tabby forehead stripes, ear shape.

### backoffice.svg (African elephant)
1. Hands have human fingers gripping a pencil and a clipboard. Make them column feet with a pad and four or five
   nails, gripping by pressing, or give the pencil to the trunk.
2. The mouth is a smile line on the cheek behind the tusk. Move it under the trunk base with a pointed lower lip.
3. The trunk tip is hidden under the cup, losing the two-finger African tell. Show the two tip fingers pinching the
   cup handle.
4. Ear is an oval behind the head and its top sits at eye level. African ears rise to the top of the head and reach
   below the jaw; widen the top and let the lower lobe hang lower.
5. Correct already: ringed trunk, tusk at the trunk base, wrinkles, single dome implied under the cap.

### lead.svg (sea otter)
1. Upright "standing in water" pose reads as a bear or hamster at 48 px. Sea otters float on their backs with food on
   the chest; tilt the body back 20 to 30 degrees so the belly faces up.
2. Forepaws are four dark beads stacked on the card edges with no palm or forearm; dark on a dark chest (Rule 16).
   Show the padded palm behind the card and short toes curling over the front, with a light rim.
3. Eyes are large and set wide; fine for the style, but keep them small relative to the broad head if the head is
   redrawn.
4. Correct already: pale head over dark body, tiny low ears, big dark nose pad, whiskers, broad webbed hind feet.

### watchdog.svg (German Shepherd)
1. The far ear is noticeably taller than the skull, against the standard's "in proportion to the skull".
   Shorten it about 15 percent.
2. Body is cut at the chest, so no leg errors to check; keep the forelegs straight if a full body is ever drawn.
3. Correct already: long wedge muzzle, almond eyes, black nose, mask and saddle, toes crossing over the torch.

### Small-size summary (48 px)
Reads clearly: otter, penguin, cat, owl, octopus, elephant, German Shepherd. Weak: pigeon (reads as an object in
flight) and hermit crab (face lost under the awning).

## Drills

1. **Joint arrows.** Overlay landmark dots on a portrait and arrow every joint's bend; compare with the tables.
2. **Three-tell silhouettes.** Fill each animal solid black at 48 px; if it is not nameable, fix the shape first.
3. **Species swap.** Redraw one penguin as gentoo, Adelie and chinstrap changing only head and bill; have someone name each.
4. **Grip study.** A card held by otter paw, trunk tip, octopus arm, crab claw and cat paw, each crossing over it.
5. **Wing fold.** A pigeon wing open, half folded and folded in three colours; the bars stay on the secondaries.
6. **Texture budget.** Redraw a fur or feather zone in eight strokes or fewer; nothing changes at 48 px.
7. **Greyscale check.** Desaturate every 48 px render and mark any dark-on-dark hand or eye.

## Sources

All read on 2026-11-30.

- NOAA Ocean Today, sea otter anatomy: https://oceantoday.noaa.gov/seaotteranatomy
- Animal Diversity Web, Enhydra lutris: https://animaldiversity.org/accounts/enhydra_lutris/
- Alaska Department of Fish and Game, sea otter: https://adfg.alaska.gov/static/education/wns/sea_otter.pdf
- USGS, a sea otter shows its grizzle: https://www.usgs.gov/media/images/a-sea-otter-shows-its-grizzle
- SeaWorld, penguin physical characteristics: https://seaworld.org/animals/all-about/penguin/physical-characteristics/
- American Bird Conservancy, introduction to bird wings: https://abcbirds.org/news/all-a-flutter-over-bird-wings/
- American Bird Conservancy, owl legs: https://abcbirds.org/news/why-are-owl-legs-so-long-the-science-behind-those-lengthy-bird-limbs/
- Australian Antarctic Division, gentoo penguin: https://www.antarctica.gov.au/about-antarctica/animals/penguins/gentoo-penguin/
- Australian Antarctic Division, Adelie penguin: https://www.antarctica.gov.au/about-antarctica/animals/penguins/adelie-penguin/
- NZ Birds Online, gentoo penguin plate: https://nzbirdsonline.org.nz/assets/95597/1691727492-042_gentoo-20penguin.pdf
- NZ Birds Online, chinstrap penguin plate: https://www.nzbirdsonline.org.nz/assets/95597/1691727507-043_chinstrap-20penguin.pdf
- Discover Wildlife, do birds have knees: https://www.discoverwildlife.com/animal-facts/birds/do-birds-knees
- Australian Museum, hermit crab: https://australian.museum/learn/animals/crustaceans/hermit-crab/
- Britannica, hermit crab: https://www.britannica.com/animal/hermit-crab
- Smithsonian National Zoo, land hermit crab: https://nationalzoo.si.edu/animals/land-hermit-crab
- Discover Wildlife, hermit crab facts: https://www.discoverwildlife.com/animal-facts/7-things-you-never-knew-about-the-hermit-crab/
- Barn Owl Trust, adaptations: https://barnowltrust.org.uk/barn-owl-facts/barn-owl-adaptations
- Audubon, barn owl facts: https://www.audubon.org/magazine/10-fun-facts-about-american-barn-owl
- Britannica, owl form and function: https://www.britannica.com/animal/owl/Form-and-function
- The Owl Pages, owl feet: https://www.owlpages.com/owls/articles.php?a=9
- USGS Patuxent, rock pigeon ID tips: https://www.mbr-pwrc.usgs.gov/id/framlst/Idtips/h3131id.html
- RSPB, rock dove and feral pigeon: https://www.rspb.org.uk/birds-and-wildlife/rock-dove-feral-pigeon
- Audubon, rock pigeon: https://www.audubon.org/birds/rock-pigeon
- Merck Veterinary Manual, physical description of cats: https://www.merckvetmanual.com/cat-owners/introduction-to-cats/physical-description-of-cats
- Catster vet answer, digitigrade: https://www.catster.com/ask-the-vet/what-is-digitigrade-cat-vet-answer/
- University of Minnesota, dog and cat anatomy lab guide appendix: https://pressbooks.umn.edu/dogcatanatomylabguide/back-matter/appendix
- Science News, pupil shape: https://www.sciencenews.org/article/power-pupils-their-shape
- Smithsonian Ocean, octopus: https://ocean.si.edu/node/109787
- Britannica, octopus: https://www.britannica.com/animal/octopus-mollusk
- Scientific American, counting octopus suckers: https://www.scientificamerican.com/blog/octopus-chronicles/octopus-how-do-you-count-your-suckers/
- Seattle Aquarium, giant Pacific octopus: https://www.seattleaquarium.org/animal/giant-pacific-octopus/
- WCS, African versus Asian elephant: https://www.wcs.org/get-involved/updates/how-to-tell-an-african-elephant-from-an-asian-elephant
- SANParks, African versus Asian elephants: https://www.sanparks.org/conservation/parks/kruger/letaba-elephant-hall/learn-more/african-vs-asian-elephants
- SeaWorld, elephant characteristics: https://seaworld.org/animals/all-about/elephants/characteristics/
- Hutchinson and others, elephant "sixth toes", Science 2011 (abstract): https://ui.adsabs.harvard.edu/abs/2011Sci...334R1699H
- Smuts and Bezuidenhout, osteology of the thoracic limb of the African elephant, 1993: https://repository.up.ac.za/bitstream/2263/33019/1/1smuts1993.pdf
- National Geographic, elephant feet: https://www.nationalgeographic.com/science/phenomena/2011/12/22/6054/
- GSDCA, German Shepherd Dog breed standard: https://www.gsdca.org/?p=90

Could not read (blocked or failed, nothing used from them): Cornell All About Birds barn owl and rock pigeon ID pages,
Britannica bird skeleton, NZ Birds Online Adelie plate, UC Berkeley pupil-shape news release (redirect loop).

Unverified (leads only): barn owl eye colour (dark), Adelie bill and foot colour, rock pigeon bill, cere and eye
colour, cat hind toe count and sitting posture, sucker size tapering toward the arm tip, the joint count of hermit
crab walking legs, the "map of Africa" ear shape.
