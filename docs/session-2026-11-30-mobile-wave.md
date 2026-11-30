# 2026-11-30: the 20-agent mobile wave

Jay: "get 20 agents to research and strengthen UX, make all our pages strong and optimised for mobile with haptic
features that can easily translate to an app, store the UX learning so Mary is stronger and Goldsmith is a better
designer with better anatomy", then "even more widgets so we look like we can build anything, like GoHighLevel,
Canva for portals, funnels and CRM".

## What shipped (uncommitted until the end of the session, then one commit)
- **App foundation:** `manifest.webmanifest`, icons in `assets/studio/app/`, apple-touch-icon and app meta in
  `head.html`, a `theme-color` per page (`themeColor()`), and `assets/studio/haptics.js` as the one haptic helper
  (five kinds, a 60ms double-fire guard, a `data-haptic` attribute, a native hook for a future app shell).
- **Studio pages and chrome:** the menu and the call panel are real sheets (page locked, focus kept, Back closes
  them), press states everywhere, 44px targets, safe-area padding, a new bottom "thumb bar" on five pages (Jay to
  decide), off-screen portraits paused, and the homepage's 22px sideways scroll traced to hero words that could not
  wrap before a script swapped them.
- **Fitness:** every local buzz() replaced by haptic(); the near-me filter sheet is modal with drag to close; Back
  folds the full-screen map; 16px inputs. Booking flow: hidden spam trap fixed (it was visible on phones), errors per
  field, "Your time is held" changed to "requested".
- **Agent pages:** one press state, slider and yes-or-no control across all widgets; haptics on every control; the
  chat floater steps aside from any control, crops to each animal's face and clears safe areas; the hero portrait
  pauses off screen and rests after three loops.
- **Funnels:** the builder is a phone editor (bottom dock and sheets); forms fixed; five filled stars on sample
  reviews and "Only a few spots left" on the gym card removed.
- **Portfolio pages:** an "NJS Studio" home link on all 89 hand-edited pages, the `/resume` button fixed, sideways
  scroll fixed on `/btc`, `/galaxy` and both client apps.
- **Goldsmith:** all ten portraits refined, five of them twice (the second time against the research). Hermit crab
  now lives in its shell; gentoo penguin; pigeon fills the frame; owl turns its head; otter floats; cat, octopus and
  elephant got species-true motion. Rubric scores in `docs/goldsmith/appeal-and-construction.md` and in chat.
- **`/showcase`:** a new page with three demos (portal builder, CRM pipeline, funnel canvas), linked from `/build`
  and `/funnels`, closing with "A studio. Not an app you sign up for."
- **Research:** `docs/ux/` (touch and forms, motion and gestures, haptics, app shell, performance, accessibility,
  builder and SaaS patterns) and `docs/goldsmith/` (anatomy, appeal and construction, advanced motion), folded into
  `docs/MARY-MEMORY.md` and `docs/GOLDSMITH-MEMORY.md`.

## Decided
- No service worker: unhashed asset names plus frequent deploys would serve stale pages. The manifest alone installs.
- The showcase is one page off the body of `/build` and `/funnels`, not a top-menu tab, and says plainly the studio
  builds on the client's own tools. Rejected: positioning as a SaaS product, which would mislead sign-ups.
- File ownership per agent, so twenty agents could edit the same repo without clashing.

## Traps
- Agents finish at different times: research that lands after a builder finishes needs a second pass (it did, for
  five portraits).
- `tools/build-preview.mjs` evaluates modules in `ORDER`; a new import between modules (callbook now imports
  meganav) must come after its dependency or the one-file preview throws.
- The two client apps (olesmoky distribution, molsoncoors) are built output from projects outside this repo; the
  fixes live in their HTML shells and a rebuild would wipe them.

## For Jay to decide
- Keep the bottom thumb bar on five Studio pages, and the chat floater shrinking to its portrait on phones.
- Soften the made-up gym funnel's "Only a few spots left", "Limited spots" and "7 people claimed theirs this week".
- The funnel canvas sample copy is fitness-flavoured.
- `/btc` links to 10 pages that do not exist.

## Next steps
1. Performance, from `docs/ux/performance.md`: build the mega menu panels on first open (about 2,000 hidden nodes on
   every page), load each script only where it mounts, split the CSS, self-host Geist. The homepage misses the LCP
   line on a throttled phone.
2. Goldsmith: the cat's forelegs, the elephant's hands, a three-quarter penguin.
3. The near-me filter panel as a real `<dialog>` in `tools/build-pages.mjs`.
