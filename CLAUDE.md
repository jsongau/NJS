# NJS — how to work on this repo

Read this first. It is the handbook for any Claude session (any account) that opens this folder.
Owner: Jay (Nathan J. Song). Live site: https://nathanjsong.com, served by Vercel from
GitHub `jsongau/NJS`, branch `main`. **Anything pushed to `main` is live within a minute.**
This repo is **public**: never commit Studio prices, secrets, keys or private notes. (Fitness prices are
public on purpose: see the 12-pack in `partials/fitness/nf-packs.html`.)

## What lives here

| URL | What it is | Built from |
|---|---|---|
| `/` | NJS Studio homepage (AI agents, websites, plans) | `partials/studio/pages/home.html` |
| `/plans` `/build` `/work` `/care` `/crew` | Studio pages | `partials/studio/pages/<name>.html` |
| `/fitness` | NJS Fitness home: hit-the-bag hero, focus picker, packs, Thursday calendar | `partials/studio/pages/fitness.html` + `partials/fitness/` |
| `/fitness/<page>` | 15 fitness pages: hubs (personal-training, striking, clubs-and-maces, yoga-and-pilates), one page per focus (muscle-building, fat-loss, conditioning, shoulder-strength, mobility-and-yoga, reformer-pilates, boxing, kickboxing, muay-thai), coach, book | `partials/studio/pages/fit-*.html`, styles in `assets/studio/fitness.css`, behaviour in `assets/studio/fitness.js` |
| `/funnels` `/funnels/memorial` | Funnel build templates; the memorial intake funnel with its planning toolkit | `partials/studio/pages/funnels.html`, `funnel-memorial.html`; styles `assets/studio/funnels.css`, `funnel-memorial.css`; behaviour `assets/funnels/memorial.js` |
| `/funnels/gym-free-week` | Example lead funnel for a kickboxing studio (free week, booking, thank-you). The gym is made up: never name a real gym, its address or its phone here. `noindex`, and the form sends nothing | `funnels/gym-free-week/index.html`, self-contained, hand edited |
| `/funnels/memorial/behind` | Behind the page: the stack (Meta ads, Zapier, GoHighLevel), add-ons, ads/CRM/automation tabs; the funnel links to it and old `#stack`/`#addons`/`#behind` links forward here | `partials/studio/pages/funnel-behind.html`, styles in `funnel-memorial.css`, scripts `assets/funnels/stack.js`, `addons.js`, `behind.js` |
| `/funnels/memorial/builder` | Landing page builder: nine starting pages, wording angles with sources, live preview | `partials/studio/pages/funnel-builder.html`, styles `assets/studio/funnel-builder.css`; data, renderer and UI in `assets/funnels/builder/` (wording lives in `data.js`) |
| `/showcase` | Three working demos of what the studio builds: a client portal builder, a CRM pipeline with automations, a funnel canvas with a page editor. Linked from `/build` and `/funnels`, not the top menu. Each demo says it is a demo; made-up businesses and people only; nothing typed is stored or sent | `PAGES.showcase` and `showcaseBody` in `tools/build-pages.mjs`, template `partials/studio/pages/showcase.html`, page styles `assets/studio/showcase.css`; each demo is `partials/studio/showcase/<name>.html` + `assets/studio/showcase/<name>.css` + `<name>.js` (`mount(root, { calm })`, loaded by `main.js` only on that page, classes prefixed `sc-<name>-`) |
| `/resume` | Jay's interactive CV (the old homepage) | `resume/index.html`, hand edited |
| `/galaxy` `/olesmoky` `/molsoncoors` `/btc` … | Portfolio demos, each self-contained | their own folder, hand edited |

The Studio and Fitness pages are **generated**. Never edit `index.html`, `plans/index.html`,
`fitness/index.html` and so on by hand: edit the partial, then rebuild.

## How to edit the info

| To change… | Edit this | Then |
|---|---|---|
| Any Studio or Fitness copy (headlines, sections) | the section file in `partials/studio/` or `partials/fitness/` | rebuild pages |
| Page titles, descriptions, SEO, JSON-LD, which sections a page has | `PAGES` in `tools/build-pages.mjs` and `partials/studio/pages/*.html` | rebuild pages |
| Header, Business \| Fitness switch | `header-top.html`, `nav-biz.html` (mega nav), `nav-fit.html`. The switch must stay visible in the header at every width; under 860px it replaces the wordmark and the header button drops its `.cta-x` words | rebuild pages |
| Mega nav panel contents | `assets/studio/meganav.js` + `nav-biz.html` | rebuild pages |
| Fitness mega nav panel contents | `FIT`, `HUBS`, `ADDS`, `LABS`, `NOTES` and `FIT_FILL` in `assets/studio/meganav.js` + `nav-fit.html`. Regions only, no gym names. Five tabs, never more: Personal training, What I teach (three hubs: striking, clubs and maces, yoga and Pilates; no discipline gets its own tab), Nathan's guide (what a week is missing, the map and the gym guides; rename it to rankings only once every guide is ranked), Practice free (the six labs and coach's notes), About. Three panels are interactive on desktop (`mountFitFx`: a pick swaps its pane and plays a scene from `SCENE`); the phone drawer is built from the same panels as plain lists and does not repeat the Business \| Fitness switch. Nathan's guide must keep a link to the near-me map. Voice: first person, generous, no gatekeeping (see the philosophy doc) | rebuild pages |
| A client agent's own page (`/agents/<id>`, nine of them) | Content in `partials/studio/agents.json` (one entry per agent; `order` and `names` drive the previous, next and works-with links). `settings` (`[what, default]` pairs) are the starting defaults shown under the rules and given to the live chat: word each as a default the owner can change, never as a fixed promise, and keep the widgets on the page in step with them. Each entry also holds `chat`: the greeting and five question and answer pairs for the floater (`.ac`, bottom right), written in the first person as the agent. The floater is scripted and its header says so ("Not a live AI yet"): never remove that line until a live model is wired in. Template `partials/studio/pages/agent.html`, built by `agentBody` in `tools/build-pages.mjs`; styles `assets/studio/agent.css`; the portrait swap, the worked example and the add-to-plan button in `assets/studio/agentpage.js`. Set `page: '/agents/<id>'` on the agent in `CLIENT_AGENTS` so its card links there. Worked examples are made up and say so: never name a real business. No prices. The Offer agent may only describe real deadlines | rebuild pages |
| An agent page's colours and its trail motif | `assets/studio/agent-themes.css`: one block per agent, taken from its portrait (otter river teal, penguin ice navy and coral, hermit crab sand and tide pool, barn owl plum and pink, pigeon sky slate and amber, cat gold and midnight, octopus indigo and mint, elephant violet and gold, shepherd night blue and torch amber). `--j1` to `--j5` are the page background from top to bottom (the trip through that animal's world); `--night`, `--night-2`, `--night-3`, `--night-line`, `--cream`, `--cream-2`, `--cream-3`, `--glow` colour the dark panels. `agent.css` and every `agentx/*.css` read these: never write a dark hex there. The trail is a small repeated SVG along the top of each section. Check `--signal-ink` on `--j1` and `--signal` on `--night` both pass 4.5 to 1 | none |
| An agent page's own three sections (try it, samples, the detail) | `partials/studio/agentx/<id>.html` (three `<section>`s, each with an `<h2 id>`; the first three ids feed the sticky "On this page" menu built in `agentBody`), styles `assets/studio/agentx/<id>.css`, behaviour `assets/studio/agentx/<id>.js` (`export function mount(root, { calm })`, loaded by `agentpage.js` only on that page). Every class starts `ax-<id>-`. Everything shown is made up and says so: no real business, no prices, no statistics, nothing typed leaves the page, no new events. A panel must not change height when its state changes. A promise shown here must also be true in `agents.json` | rebuild pages |
| An agent page's second set of sections (a day with it, working with the others, is it right for you) | `partials/studio/agentx/<id>.deep.html`, `assets/studio/agentx/<id>.deep.css`, `assets/studio/agentx/<id>.deep.js` (same `mount` shape), placed after "how it ships". Every class starts `axd-<id>-`. Same rules as the first set, plus: the partner agents are plain `<a href="/agents/<id>">` links in the HTML (they are the internal links between the nine pages, so never build them by script); the fit check must keep "not yet" as a real outcome; the Watchdog is never called a first agent (it needs one to check) | rebuild pages |
| The agent groups (menu rows and the crew grid) | `AGENT_GROUPS` and each agent's `group` in `assets/studio/crewart.js`: Get customers (lead, offer, store), Keep customers (frontdesk, followup, reviews), Run the place (numbers, backoffice, watchdog). A menu tile and a crew card are buttons, so the link to the agent's page is a sibling laid over the tile (`.mn-det`, `.ag-more`), never inside the button. The Store agent has no catalog feature yet (`features: []`): add one to the private catalog source before it can change a plan | rebuild pages |
| The ten client-agent portraits (cards on `/` and `/crew`, the AI agents menu) | One file per agent in `assets/studio/agents/<id>.svg` (ids match `CLIENT_AGENTS` in `crewart.js`). Each is a self-contained animated scene: every id, class and keyframe starts with the agent id, the root class is `agp agp-<id>`, and the job action plays while the root has class `go`. They load as images; `crew.js` swaps the cards' images for the inline drawing when the grid is near. Animals, no visible teeth, no real mascots | none |
| Footer | `partials/studio/footer.html` | rebuild pages |
| The on-page call panel (days, call hours, wording) | `partials/studio/call-dlg.html` + `HOURS` in `assets/studio/callbook.js`. It sends a request, not a booking: never say a time is open or confirmed | rebuild pages |
| FAQ | `partials/studio/faq.json` (`[question, answer]` pairs) | rebuild pages |
| Fitness goals (5K, fight, Pilates…) | `partials/fitness/goals.json` (`[id, name, how, tags, who]`) | rebuild pages |
| Fitness focus cards and where each links | `partials/fitness/focus.json` (`[id, name, line, page link]`); every focus needs its own page | rebuild pages |
| The five pillars, and each focus page's wheel, health notes (with source links), ladder levels and questions | `partials/fitness/path.json` | rebuild pages |
| Gym guides (`/fitness/guides/...`): the list, links, Jay's rank and note per gym | `partials/fitness/guides.json`. Counts in titles and copy come from the data. A page shows rank numerals only when every gym on it has a `rank`. `known` is a sourced fact, never an opinion; drop a gym that cannot be confirmed open; no copied star ratings; the gyms Jay coaches at stay off the lists and are disclosed. A gym's own page (`/fitness/guides/gyms/<slug>`, template `fit-gym.html`) is built from its `p` profile: at least three sourced facts, every source listed in `p.src`, no dashes in hours (write "to"), bump `checked` only after re-reading the sources. No ampersand in a place name (write "and"). When a gym is dropped, delete its folder under `fitness/guides/gyms/` by hand: the build does not remove pages. Guide icons and hero art live in `GICON`, `artRank` and `artNear` in `tools/build-pages.mjs` | rebuild pages |
| The three home gyms on the near-me map (names, days, map position) | `GYMS` in `assets/studio/places.js` (`at: [lat, lng]`, `city`); the band and avatar pins are built from it | rebuild pages |
| The near-me map (`/fitness/guides/near-me`) | Each kind has one colour and one emblem, used on cards, pins, tiles and map cards: coral striking, teal Pilates, violet yoga, cobalt run and HIIT (amber until 2026-12-25: Jay disliked the yellow) (`KIND_SYM` and `kindJewel` in `assets/studio/places.js`, shared by the builder and the mega nav; `KIND_NAME` in `tools/build-pages.mjs`; `.nf-kx` in `fitness.css`; a nav link uses one with the icon name `kx-yoga` and so on); never reuse a kind colour for another kind. The laurel tag (`.nf-nr-pick`) marks a place from a gym guide: it reads "In my boxing guide" until every gym on that guide has a `rank`, then "No. 3 in my boxing ranking" by itself. Never write top, best or ranked for a guide that is not ranked. Chains never carry the laurel. Rows and pins come from every guide in `guides.json` (`lat`, `lng`, yoga `heat`). The filter tree is `NEAR_TREE` and the kind rules are `nearCats` in `tools/build-pages.mjs`; areas in `NEAR_AREAS`; behaviour in `mountNear` in `fitness.js`. Filters are tiles (`TILE_ART`) plus a panel (kinds, regions, distance) that is a bottom sheet under 1024px; sort is closest, A to Z, longest running, and My rating only when a gym has Jay's own `score` (never another site's stars). Chain studios live in `partials/fitness/chains.json` (`[name, city, region, address, lat, lng, url, approx]` per place): map only, never ranked, no profile page, taken from the company's own location pages only, `complete` false until the whole region is covered, and the gyms Jay coaches at stay off. The Run by filter (`data-nr-brand`) lists Independent plus each chain. The search box (`[data-nr-q]`, parser in `mountNear`) reads a kind, a distance, a spot, a chain or a place name from one line; what is typed is never put in an event, and only a chosen address lookup leaves the page. New kind words go in `KW`, chain spellings in `BRAND`. Expanded view: search on top, the From dock (three home gyms and Me), and the deck (`[data-nr-fullbar]`) that folds while the map is dragged. Picking a pin or a row opens the place card (`[data-nr-place]`, `openPlace` in `mountNear`): a side card on wide screens, a sheet on phones; `keepSeen` slides the map so the card never covers the pin. Links can open it filtered: `?show=strike|pilates|yoga|run`, `&kind=`, `&brand=corepower`, `?area=Brea`, `?focus=<slug>`. Leaflet is vendored in `assets/vendor/leaflet/` and loads only when the map is shown; tiles come from OpenStreetMap and need the attribution line. The visitor's position is never sent, stored or put in an event, and the copy must not claim more than that (tile requests reveal the area viewed). A new place needs `lat` and `lng` or it gets no pin; `node tools/geocode-guides.mjs` fetches exact ones | rebuild pages |
| Map UX rules, with the sources they come from (read before changing the map, its cards or its pins) | `docs/UX-MAP-RESEARCH.md` | none |
| The philosophy behind the fitness side (read before writing fitness copy or changing the nav) | `docs/NJS-FITNESS-PHILOSOPHY.md` | none |
| Breath Lab (`#breath-lab` on `/fitness/reformer-pilates` and `/fitness/mobility-and-yoga`): hold to exhale, let go to inhale | partials `nf-breath-reformer.html`, `nf-breath-yoga.html`; engine `assets/studio/breathlab.js`; figures and moves (breath cues included) in `assets/studio/breathrigs.js`; styles `.bl-*` in `fitness.css`. Breath cues are Jay's to correct; no health claims | rebuild pages |
| Coach's notes (sourced articles: warm-up, band workouts, AC joint) | `partials/studio/pages/fit-note-*.html`, hub `fit-notes.html`. Every health claim needs a source link that was read, and no claim that a treatment heals an injury | rebuild pages |
| The path hub `/fitness/path` | `partials/studio/pages/fit-path.html` + `path.json` | rebuild pages |
| Gear links (hidden while empty) | `partials/fitness/gear.json` (`[id, name, brand, why, link, [focus ids]]`); only gear Jay uses; the disclosure line renders with the row | rebuild pages |
| The fitness offer and its prices (one pack: the 12-pack, once a week; twice a week is the push, never the default; 9Round is 24 half-hour sessions; since 2026-12-24 the pack price shows only on the last booking step, never on the home page, the pack panel, the place cards or in JSON-LD; the single in-home session keeps its $250 on its card; every place is the same pack price; the focus picker takes two goals for the first twelve weeks (more dilutes the training); Corona includes 3 months of access to any Club Studio with every class; no class times on pack cards) | `partials/fitness/nf-packs.html`, the Where choices in `fit-book.html` (`data-price`), `nf-where.html`, the pay question in `fitness.html` | rebuild pages |
| The 12-pack stage (the dark panel and the four place cards) | `PACK_PLACES`, `HOME_GX` and `renderPackStage` in `tools/build-pages.mjs` (hook `<!--@nf-pack-stage-->` in `nf-packs.html`); styles `.pk-*` in `fitness.css`; `mountPackStage` in `fitness.js`. One row per place feeds both the panel and its card. Colours match the home gyms on the map (Brea coral, 9Round teal, Corona violet; gold is your place). The panes share one grid cell, so keep them that way: the panel must not change height | rebuild pages |
| The coach page (`/fitness/coach`): my week and the quick answers | `coachWeek`, `COACH_QA` and the `fit-coach` entry in `tools/build-pages.mjs` (the week is read from `places.js`; `also` lists classes on days with no set private hours); layout in `fit-coach.html`, styles `.cv-*` | rebuild pages |
| The single in-home session ($250, one time) | The quiet card under the 12-pack, `partials/fitness/nf-once.html`. A floater for it was tried on 2026-12-22 and removed: Jay found it too salesy. Booking: `/fitness/book?pack=1&loc=in-home` reads `data-one-price` and `data-one-total` on the in-home button in `nf-booker.html`; picking a gym turns the request back into the 12-pack. The lead carries `meta.pack = "one-session"` (allow-listed in `lead-intake`) | rebuild pages |
| The booking panel and place buttons | `partials/fitness/nf-booker.html`: the offer switch (`data-bk-offer`, in the panel and again at the top of step 1 for phones, where the panel is hidden), the promo field (`data-bk-promo`), gym emblems through `<!--@nf-gx-<id>-->`, and the in-home card `.bk-lux`. Behaviour in `assets/studio/booker.js`, styles at the end of `booker.css`. A promo code never changes the total: Jay applies it when he confirms. `lead-intake` accepts `meta.promo` only as 3 to 16 capital letters and digits | rebuild pages |
| The booking page's look (rooms, frames, section icons, pills, the seal) | Styles `.bx-*` at the end of `booker.css`; `assets/studio/bookfx.js` only reads the page and decorates it (it never changes booking state). One theme, one flavor per section through `--fl`, `--fl-ink`, `--fl-wash`: day amber, place teal, time violet, focus coral, details sky. The corner frame is one SVG used as a mask (`::after` on `.bx-room`, `.bx-pl`, `.bx-framed`, `.sum`). The room wrappers and icons are in `nf-booker.html`; the Where cards (`nf-where.html`, shared with the fitness home) take emblems through `<!--@nf-gw-<id>-->`. Never write "Pay nothing today": say "No card needed" | rebuild pages |
| Price at checkout (the "Your price" card and the member inquiry) | The card is `[data-px]` in `nf-booker.html`, built by `assets/studio/pricefx.js`, styles `.px-*` at the end of `booker.css`. Every number comes from the place button: `data-total`, and for a crossed-out comparison `data-px-was`, `data-px-was-why`, `data-px-keep`, `data-px-off`. A comparison must be a price Jay really charges and has charged in the last three months (California Business and Professions Code 17501): today only in-home has one (twelve single sessions at $250). A gym gets one only when Jay gives a real single-session rate there, and a membership value only from the gym's own published price. Never invent a "was" price. A gym button with `data-px-gym="1"` offers "I am already a member": the price hides, the send button reads "Ask for member pricing", `booker.js` refuses to send until the contact box is ticked, and the lead carries `meta.member = true` plus the consent sentence at the start of `message`. Reveal and opt-out are counted as `book_step` events with detail `price_reveal` and `member_optout` | rebuild pages |
| The closing card on every fitness page ("Twelve weeks from now") | `partials/fitness/nf-final.html` and the scene `partials/fitness/art/art-twelve.html` (twelve flags, one a week; a jointed runner follows the same path through CSS `offset-path`, so change the path in the SVG, in its `fin-sky` clip and in `.fin-run`; a second figure, `.fin-cheer`, takes over at the top; the loop is three acts over 12 seconds and every timing is a percentage of that); styles `.fin-*` at the end of `fitness.css`. The chips must stay true on every page that shows the card | rebuild pages |
| The fitness home hero | `partials/fitness/nf-hero-home.html`: the three pillars (`.hcp`, never `.hp`: that class is the hidden honeypot), the arena, and the row of four kind links under it (`nf-hero-also` in `tools/build-pages.mjs`, styles `.ar-also`). The orbit of jewels (`nf-hero-orbit`, `.ho-*`) came off the hero on 2026-12-25: it covered the arena's controls | rebuild pages |
| Quick request on the fitness home (the sheet behind "Book your first session" and the arena's "Train this with me") | `partials/fitness/nf-quick.html` (a `<dialog>`, included from `fitness.html`), behaviour `assets/studio/quick.js`, styles `.qk-*` at the end of `fitness.css`. The focus choices are the same nine goals, with the same names, as the focus picker on the page, up to two picked. Jay set the list on 2026-12-25: no Muay Thai, no Reformer Pilates, "Mobility" (not "Mobility and yoga"), plus two more (Clubs and maces, Core strength: `PICK_MORE` in `tools/build-pages.mjs`, which have no page of their own and whose ids `lead-intake` does not list yet, so the sheet and `booker.js` also write them into the message). `PICKS` is the list for the picker; `FOCUS` and `SLUG` in `booker.js` are the same nine for the booking page; both removed focuses keep their pages. Change the sheet, `PICKS` and `booker.js` together. Two ways out: send the request, or "Pick my day and time now", which opens `/fitness/book` with the place and goals filled in (never a name, email or phone in the link); "See this place" jumps to that place on the page. Places: North OC, South OC, Inland Empire, Los Angeles (coming soon, spelled out; it cannot be booked yet, so the booking button says so), Online, and "A place you choose"; the last two go as no `location` (the table's check rejects anything but the three gyms and `online`) with the place written into `message`, LA also as `meta.area = "East LA"`. Focus and place, name, email (required: `leads.email` is not nullable), phone optional; then the pass ("You're in my corner"). It sends an ordinary `train` lead with `meta.entry = "hero_card"`, `meta.pack = "12-pack"`, an allow-listed `meta.focus`, no day or time, and a fixed bracketed sentence in `message` saying so: nothing in `lead-intake` changed, so keep every value inside what the function already accepts. The openers stay real links to `/fitness/book`, which is what they do without script, and the sheet links there too. Only promises the site already makes (no card, reply by email): do not add a reply time or a payment promise without Jay. Events: `book_step` with detail `quick_open` and `quick_sent`, plus `lead_sent`. Six places, online included; they use regions, not gym names. The look (Jay, 2026-12-25: not so boxy): soft filled tiles with no ink borders or hard shadows inside the sheet, goal tiles built from `PICKS` through the `<!--@nf-quick-goals-->` hook (so the sheet cannot drift from the picker), two columns on wide or short screens so it never scrolls on a laptop; a pick must not change the sheet's height | rebuild pages |
| The hero arena (the fighter you direct: boxing, kickboxing, yoga) | Drawn by `python3 tools/draw-arena.py` into `partials/fitness/art/art-arena.html` (the stage and the figure in his stance, so it is in the page for crawlers) and `art-arena-ui.html` (tabs, move buttons, one line and a link per mode: edit wording here). Engine `assets/studio/arena.js`: `P` is the poses (fourteen joint angles, then `turn`: how far the hips have turned, which pivots the standing foot and brings the kicking leg in front); a kick is step, chamber, hit, follow-through, recoil, `MOVES` the timed steps, `MODES` the tap order; `LEN` and the shoulder and hip offsets must match the drawing. Styles `.ar-*` at the end of `fitness.css` (kit per mode is shown and hidden by `data-mode`; she is barefoot in every mode: Jay, no shoes). The figure is a woman (Jay's call): a brunette with green eyes (`HAIR` and `EYE` in the generator), ponytail, crop top, high waisted shorts, detailed gloves. Each glute is drawn on its thigh, wrapped around the hip joint, so leg and seat move as one piece (a seat drawn on the pelvis looked detached: Jay, 2026-12-25); volume comes from the `ar-gs`, `ar-gc` and `ar-gk` gradients, lit from the front. The body outline is written twice, in `body()` in the generator and where `arena.js` rounds the back: change both. The round kick and the switch kick (a hop swaps the feet, then the lead leg is thrown; it replaced the low kick) are thrown the Thai way (no high chamber: step out, pivot on the ball of the standing foot, swing the leg through from behind, land the shin, torso no more than about 15 degrees back, guard tight; Jay rejected a leaning, chambered version). The leg that kicks is mirrored along its own axis once the hip has turned (`ar-over`), so the seat rolls to the top and the inside of the thigh shows; without it the leg reads as facing the wrong way. Her hair is the same in every mode (Jay); the kit changes instead: coral headband for boxing, a teal rope headband with cords and armbands for kickboxing, a gold headband with a lotus, gold bangles, an arm cuff and an anklet for yoga (`.ar-band`, `.ar-hp-kick`, `.ar-hp-yoga`, `.ar-praj`, `.ar-gold`). The mode switch is three plates with their own drawings (`ICON` in the generator, `.ar-tab`). Every strike has its own mark (`HIT`) and every yoga shape its own aura (`AURA`), coloured by `--fxc` per mode. The bare foot is drawn with heel, arch, ball, big toe and nail (`foot()` in the generator; toes grip slowly in yoga). In tree the lifted ankle was solved so the sole lies on the standing thigh above the knee, never on the knee, and she sways slightly while vines and leaves grow (`AURA.tree`). Yoga flows from one shape to the next without coming back to standing: `via()` in `arena.js` picks the pose she passes through (a high lunge between tree and the one-legged shapes, a squat to and from sitting, nothing otherwise), `st.at` is the shape she is in, and the arms take the short way round. Yoga shapes are warrior 2, tree, warrior 3 and sugar cane (hand meets foot; a block appears under the lower hand) (Jay's list; cat and cow were dropped; she sits in meditation between them). Sounds come from the labs' kit `assets/studio/labsfx.js` (synthesized, no files; `SOUND` in `arena.js` maps each strike, plus a whoosh on the pivot, a bell on mode change and breath on yoga holds); the speaker button under the stage mutes them and shares the site-wide `njs-sfx-muted` setting. Nothing plays before the visitor's first tap. Under the stage sit the auto play button (it runs `MODES[mode].order` and stops the moment the visitor picks a move) and the booking link, which is always there and carries the mode as `focus`. Never tie a number of taps to a number of sessions: Jay rejected "twelve taps, twelve sessions" on 2026-12-25. Events: `fit_tab` with detail `arena_boxing`, `arena_kickboxing`, `arena_yoga`, `arena_auto`, `arena_sound`, `arena_12` (twelve reps, which only pulses the booking link) | rebuild pages |
| The weekly programming widget in the 12-pack header | `partials/fitness/nf-rx.html`; the statements, what each programs, the icons and links are `SEE` and `IC` at the end of `assets/studio/fitness.js`; styles `.rx-*` in `fitness.css`. Example data only: keep the "An example week" line | rebuild pages |
| The Studio home hero | `partials/studio/hero.html`: headline with the last line on a signal block (`.ln-c`; Jay asked for it on 2026-12-25, which reverses the earlier no-highlighter call), three cards of real things on the site (`.hx-*` in `studio.css`: the example funnel, an agent portrait, the demo portal; images in `assets/studio/hero/`, cropped so no made-up scarcity line shows, and each tag says example or demo), then the sentence picker and its live preview in a band of their own (`.hero-try`). `#madlib` and `#stage` keep their ids: `blueprint.js` finds them by id | rebuild pages |
| Portal floater (fitness home, bottom right) | `partials/fitness/nf-portalf.html`, styles `.cpf-*` and behaviour at the end of `fitness.css` and `fitness.js`. The portal backend is not on the live database and accounts are by invite, so it never says sign in or create an account: it offers the preview and "Ask for an invite", which opens the quick sheet (`?invite=1` adds a line to the lead's message). The nav says "Client portal", not "Sign in", for the same reason. Change both only when sign-in really works | rebuild pages |
| Map floater (fitness home, bottom left since 2026-12-25) | `partials/fitness/nf-mapf.html`; styles `.mpf-*` at the end of `fitness.css`; behaviour at the end of `fitness.js`. A page progress rail was tried on 2026-12-22 and removed the same day: Jay prefers the sub-menu | rebuild pages |
| Gym hours, class blocks and open times (Brea, 9Round, Club Studio) | `assets/studio/places.js`: one schedule read by the home calendar and the booking step. `days` is when a gym takes bookings, `sched` is which of those days have set hours (the rest are by request). Brea and Corona: every day. 9Round: Mon, Tue, Wed, Fri only | none |
| A new fitness page | copy a `fit-*.html` page, add a `fitPage(...)` line to `PAGES` in `tools/build-pages.mjs`, link it from `focus.json` or the footer | rebuild pages |
| Delivered projects, proof, logos | `assets/studio/data/projects.json`, logos in `assets/studio/brand/delivered/` | none |
| Industries, kinds, plans, care tiers, links (booking URL, lead form) | `docs/nathan-j-song/studio-catalog.source.json` (**private, gitignored, only on Jay's Mac**) | `node tools/build-studio-catalog.mjs` |
| Haptics, the app manifest and icons | `assets/studio/haptics.js` is the only haptic helper (`haptic(kind)`: tick, tap, select, done, warn; or `data-haptic="tap"` on an element); never call `navigator.vibrate` directly, never promise iPhone haptics in copy. `manifest.webmanifest` and `assets/studio/app/` make the site installable; keep `id`, `start_url` and `scope` at `/` forever; no service worker until a written cache plan exists (`docs/ux/app-shell.md`). Each generated page's `theme-color` comes from `themeColor()` in `tools/build-pages.mjs` | rebuild pages |
| Phone UX research (read before UI work, alongside Mary's memory) | `docs/ux/*.md`; Goldsmith's research is `docs/goldsmith/*.md` | none |
| Styles | `assets/studio/studio.css` (tokens on `:root`; fitness colors under `body[data-mode="fitness"]`) | none |
| Behaviour | `assets/studio/*.js` (ES modules; `main.js` mounts everything) | add new modules to `ORDER` in `tools/build-preview.mjs` |

Placeholders in partials: `<!--@name-->` includes `partials/…/name.html`; `{{var}}` is filled per page.

## Commands (run from the repo root)

```
node tools/build-pages.mjs
node tools/build-pages.mjs --check
node tools/build-studio-catalog.mjs --check
node --test tests/studio/*.test.mjs
node tools/build-preview.mjs /tmp/njs-preview.html
python3 -m http.server 8765
node tools/check-headlines.mjs http://localhost:8765/ http://localhost:8765/fitness/
node tools/audit-mary.mjs http://localhost:8765
```

Rebuild pages, check none are stale, check the catalog, run the tests (expect 68 pass, 8 skipped,
0 fail), build a one-file preview, serve locally at http://localhost:8765, then audit headline line
breaks (needs the local server and Playwright; pass every page you touched, and any preview file).
Run the tests before every commit, and the headline audit before any preview goes to Jay. The last command is
Mary's layout audit (sideways scroll, cut-off text, things off screen, touch targets under 44px) over every page
in `sitemap.xml` at five widths; run it after any change to shared CSS, the header or the footer. Since 2026-11-30 every
check passes; keep it that way. The
copy-lint test fails on any `$` followed by a digit on Studio pages: no Studio prices on the site. Fitness
pages are exempt.

## Backend (Supabase project `cedunmyttprzgslthuyk`)

- `leads`: form submissions through the edge function `lead-intake` (doors: plan, call, `train` for fitness).
- `studio_events`: funnel events through `event-intake` (`supabase/functions/event-intake/`). No personal
  data, ever. Event names must match in three places, and a test enforces it: `assets/studio/track.js`,
  the edge function, and the latest migration in `supabase/migrations/`.
- `agent_chat_usage`: counts only (day, hashed address, agent, n) for the live chat in the agent-page floater,
  through the edge function `agent-chat` (`supabase/functions/agent-chat/`). Nothing a visitor types is stored.
  The function needs `ANTHROPIC_API_KEY`; without it, it answers `{ live: false }` and the floater keeps its
  written answers and its "Not a live AI yet" line. Optional settings: `AGENT_CHAT_MODEL` (default
  `claude-haiku-5-5`), `AGENT_CHAT_VISITOR_CAP` (12 a day), `AGENT_CHAT_SITE_CAP` (300 a day). What the model
  knows comes from `agents.gen.ts`, written by `tools/build-pages.mjs` from `agents.json`: after changing an
  agent's facts, rebuild and redeploy the function. Deploy with JWT checks off (it does its own).
- Before deploying an edge function, fetch the deployed source and diff it against the repo file. The repo has fallen behind the live `lead-intake` twice (v5, v6); deploy only a file built on what is live.
- Coach portal (`/fitness/portal`, waves in `docs/coach-portal.md`): invite-only client accounts (`coach_invites`,
  `coach_clients`, `client_profiles`), homework (`assignments`, `assignment_logs`), schedule blocks (`client_blocks`) and
  uploads (`submissions`, private bucket `coach-uploads`). A client reads and writes only their own rows; a coach is a row
  in `coach_staff`. Test any change with `bash tools/test-coach-db.sh` (local Postgres 16; expect 0 fail). Nothing from
  the portal goes into `studio_events`.
- Schema changes go in a new dated file in `supabase/migrations/`. Never edit an applied one.
- Deploy an edge function only from the repo, and before you do, compare it with the live one (the Supabase
  `get_edge_function` tool). If the live version is newer, copy it into the repo first. The repo fell behind
  twice (lead-intake v5 and v6, synced 2026-12-15); a deploy from the old copy would have deleted live features.
  Likewise, a migration applied to the database must also be committed in `supabase/migrations/`.
- Secrets (`ANTHROPIC_API_KEY`, Resend keys) are set by Jay in the Supabase dashboard. Never ask for
  them in chat and never commit them.

## Jay's rules (non-negotiable)

1. **Deploy:** before any push, show `git remote -v` and confirm the target is `jsongau/NJS` `main`.
   Commit means saved; push means live. Always `git fetch` and rebase onto `origin/main` first, because
   other sessions push here too. Never force-push or overwrite someone else's commit.
2. **Plan first** for anything touching the database, an API, or more than one page: architecture, files,
   schema, trade-offs, success. Wait for Jay's OK. Backend before UI.
3. **No version-numbered files in the repo** (`-v2.html` and so on are gitignored). Previews go to chat,
   named -v2/-v3, each with proof (screenshot or test output).
4. **Honest copy:** no made-up scarcity, stats or testimonials. Gym names and logos stay off `/fitness`
   until each gym manager OKs in writing; use "I teach at…" wording and regions (North OC, South OC,
   Inland Empire).
5. **UX rules from Mary** (`docs/MARY-MEMORY.md`, read it before UI work): no layout shift on click,
   drawers open inward, auto-play yields to the visitor, jump links land on headings.
6. **Paste-safe Terminal commands for Jay:** one per line, full absolute paths
   (`/Users/kytlegacy/Projects/NJS`), no comment lines, no parentheses.
7. **Log the day:** one line per working day in `CHANGELOG.md`; a `docs/session-YYYY-MM-DD-*.md`
   for sessions with real decisions.
8. **Agent personas:** Agent Smith (architect, plans), Jane (builder), Mary (UX), Goldsmith (SVG and icons;
   read `docs/GOLDSMITH-MEMORY.md` before drawing or changing an animal portrait, and
   `docs/GOLDSMITH-MOTION.md` before animating one),
   Mojo (conversion copy: headlines and buttons; read `docs/MOJO-MEMORY.md` before writing either).

## If you cannot push

Cloud sessions sometimes get 403 from GitHub. Then bundle the commits and have Jay push from his Mac:

```
git bundle create /path/out.bundle origin/main..mybranch
```

Copy the bundle to `/Users/kytlegacy/Projects/NJS/docs/nathan-j-song/`, then Jay runs:

```
cd /Users/kytlegacy/Projects/NJS
git fetch origin main
git fetch /Users/kytlegacy/Projects/NJS/docs/nathan-j-song/NAME.bundle mybranch:mybranch
git push origin mybranch:main
git branch -D mybranch
git pull origin main
```

Use a fresh bundle filename every time. A reused name has delivered a stale file before.

## Where the plans live

Private plans (gitignored, on Jay's Mac): `docs/nathan-j-song/plan-2026-11-03-studio-pages.md`,
`plan-2026-11-03-studio-agent.md` (the AI guide agent, waiting on Jay), and
`plan-2026-11-03-fitness-mode.md` (Fitness waves 2 to 5). A session that cloned from GitHub instead of
opening the Mac folder will not have these; ask Jay to attach them.

## Open items (as of 2026-11-06)

- Booking link: `call_url` is still `cal.com/TODO…` in the catalog source. Until it exists, call buttons open the on-page call panel (a request Jay confirms by email). Next step: real availability from a calendar.
- `leads` has never received a row. Submit one test request and confirm it lands.
- Fitness waves 2 to 5 need Jay's input first: class schedule per gym, which goals he coaches himself,
  gym manager approvals, session pricing, photos. The fitness footer still shows Business links.
- AI guide agent: waiting on Jay's go plus model choice. He sets `ANTHROPIC_API_KEY` himself.
