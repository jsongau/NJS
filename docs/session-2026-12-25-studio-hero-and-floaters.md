# 2026-12-25: Studio home hero, portal floater

## What changed and why
- **Studio hero** (`partials/studio/hero.html`, `.hx-*`, `.hero-try`, `.hc-*` in `studio.css`). Jay asked what happened to the hero concept he had seen. It was never built. Now: `what to build.` on a signal block, three cards of real things on the site, and the picker plus `#stage` moved into a band under the hero with the nine agent portraits beside it (Jay: fill the empty space).
- **Floaters on the fitness home.** Jay asked for the map on the left and, on the right, an agent that gets visitors to create an account and sign in. The map moved. The right one is a card, not an AI.

## Decided
- No "sign in" or "create an account" wording anywhere. Checked the live database on this date: only `bookings`, `lead_funnel`, `leads`, `studio_events`, `studio_funnel_7d` exist. None of the coach portal tables are applied, and `/fitness/portal` is a demo with made-up data. The portal is also invite-only by design (`docs/coach-portal.md`, rule 7).
- So the floater offers "Try the preview" and "Ask for an invite" (opens the quick sheet; `?invite=1` adds "Asked for a client portal invite." to the lead message). The menu says "Client portal".
- The highlighter on the Studio headline reverses the earlier "no highlighter" call (the Wave 1 comment in `studio.css`). Jay saw it in the concept and asked for it.
- The funnel card is cropped so "Only a few spots left" and "Limited spots" do not show; "9 AI agents" was left out of the copy.

## Rejected or not done
- A live AI agent in the floater: needs a plan and `ANTHROPIC_API_KEY`.
- A sign-in link in the top bar.

## Traps
- At the top of the fitness home on a 900px-high window the sticky sub-menu sits over both floaters until the page scrolls. It was already so for the map floater.
- `blueprint.js` rewrites each `.ln` of the h1 into word spans: a highlight has to be a whole `.ln`, not a tag inside one.

## Next steps
1. Portal go-live: apply `20261222160000_coach_portal.sql`, then Jay's five dashboard steps in `docs/coach-portal.md`. Only then change the floater and menu to "Sign in".
2. Decide invite-only or open sign-up (recommendation: keep invite-only).
3. Migration: add `in-home` to `leads_location_check`; add `clubs` and `core` to `FOCUS` in `lead-intake`.
4. About 150px of empty space remains under the agent tiles on wide screens.

## Evening: ask floaters, doors, plates, sub-menu

**What changed**
- Jay: the bottom right should be an agent to talk to, the bottom left the gym map, and something else cool on the business side. Built `ask.js` plus `ASK` and `renderAsk` in the builder: a chat of written questions and answers on both homes. Studio's answers are `faq.json`. The portal card floater from the afternoon is gone. Studio got a demos floater on the left.
- Door cards redrawn with animated emblems. Jay asked whether the header switch can go now: kept, because the doors exist only on the two homes.
- Hero booking card rewritten ("Book in a minute", Focus, Place, Email). The old card said "Request sent" before anything was sent and covered the Yoga plate.
- Plate icons drawn three times. Final: 64 grid, always looping. Glove features came from reading about Hayabusa's T3 (two crossing straps, four splint rails, attached thumb, layered knuckle padding); nothing useful was found on Venum.
- Fitness sub-menu: icons, ink chip, scroll line, 44px links.

**Decided**
- The chat is scripted and says "Not a live AI yet". A live one is a separate plan: an edge function and Jay's `ANTHROPIC_API_KEY`.
- The fitness answers were written by Claude from what the site already says. Jay has not read them line by line.

**Asked for, not done**
- Fitness as the default home. Proposed as a swap (Fitness at `/`, Studio at `/studio`, permanent redirects, every internal link, sitemap, canonicals). Needs a plan and Jay's go. Note `vercel.json` already redirects `/studio` to `/`, and the manifest must keep `start_url` and `scope` at `/`.

**Traps**
- `track()` silently drops event names not in `EVENTS`; the floaters use `fit_tab` on Fitness and no event on Studio.
- An element with a `transform` attribute loses it when CSS animates `transform`: the kick icon uses an outer group for the animation and an inner one for placement.
- One of Jay's messages arrived garbled by voice input with another conversation mixed in; only the sub-menu request was acted on.

**Next steps**
1. Plan for Fitness as the default home.
2. Portal go-live, the `in-home` check on `leads`, and `clubs` and `core` in `lead-intake` (all still open).
3. Jay to read the six fitness answers in `ASK.fit`.

## Night: the agent with choices, and the three notes

**What changed**
- Jay: the agent needs choices and should talk to people. `ASK_FLOW_FIT` and `ASK_FLOW_BIZ` in the builder, run by `ask.js`: each node says one or two lines, then offers two to five choices or a set of links. Picks live in a variable for the visit only. The Fitness talk ends by opening the quick sheet through `?focus=a,b&loc=`, which `quick.js` now reads.
- Research used: quick-reply guidance (two to five options, no typing for questions with predictable answers, short messages in sequence, a way back). Sources were vendor guides and a HubSpot write-up, so treat them as practice notes, not evidence.
- Jay: the links on the "Why it works" cards must be our own pages. Both outside links worked; they were replaced with three notes that carry the source link. Sources read on this date: the UCL News page on the Lally habit study, and the CDC adult activity overview.

**Decided**
- Still scripted, still labelled "Not a live AI yet".
- Each note states what its source did not test (the habit study followed daily behaviours people chose, not weekly training).

**Jay has not checked**
- Every line of the two talks, and on the notes the "what I do with it" steps (including the weeks 1 to 4, 5 to 8, 9 to 12 split) and the ask-your-doctor line. Claude wrote them.

**Traps**
- Only three paths through the talks were run in a browser. A choice whose next node is missing would stop the talk silently.
- The Fitness talk can suggest "a place you choose", which books as in-home: still rejected by `leads_location_check` on the booking page.

## Late: the broken "Why a fixed day" drawing

Jay sent the same section twice and said it was still not fixed. The first time Claude read it as a request about the three source links and built note pages for them (they shipped). The real fault was in the picture above the cards: a coral ring grew past its card.

**Cause:** the arena's CSS (shipped earlier this day) defined `@keyframes ar-ring`, `ar-spin`, `ar-pop` and `ar-rise`. Older fitness drawings already used those names. With two definitions the later one wins everywhere, so the habit ring played the arena's hit burst (scale to 3.4), and the drawings using `ar-pop` and `ar-rise` played the arena's too.

**Fix:** the arena's four are now `arena-ring`, `arena-spin`, `arena-pop`, `arena-rise`. Two older doubles in `studio.css` from November (`draw`, `sweep`, redefined for the icon hovers) became `gi-draw` and `gi-sweep`. `tests/studio/css-keyframes.test.mjs` fails on any repeat.

**Lesson for the next session:** when Jay sends a screenshot with a short complaint, look at the whole screenshot for what is visibly wrong before reading the words narrowly.

## Night: habit guide, Open times, hero cards, arena prompt, member switch

**Built (committed on branch `habit`, not pushed at the time of writing)**
- `/fitness/notes/habit-guide`: why a habit, five steps, why a membership alone is not enough, what a coach changes, is it worth the money (with a "keep your money when" list), what we do not know, seven sources. Sources read this day: Lally 2010 (abstract and UCL news page), Gollwitzer and Sheeran 2006 (abstract and the authors' later summaries), DellaVigna and Malmendier 2006, Carrera and others (gym incentives trial), Fisher and others 2022, CDC adult overview.
- The gym study's figures differ between the working paper (7,978 members, 4.8 visits) and the published paper (7,752 members, 4.3 visits). The page says "about 7,750" and "about four times a month".
- "Why it works" on the home page: four tiles, an if-then plan (weekday and part of day; the link carries only `dow`). `booker.js` now honours `dow` without `loc`.
- Open times restyle; the dark mock-up on the left looked like a second widget and was replaced by four steps.
- Hero stack: 12-pack card as a strip above the arena; booking card "Book now", chips "Pick a focus", "Pick a place".
- Arena panel: auto play on open, `.is-on` on the move in play, a booking prompt after eight moves.
- Quick sheet: member switch.

**Declined**
- "Use hypnosis and hypno suggestion throughout the whole site to ensure sign up." Not done. Covert suggestion is meant to get round a visitor's judgment, which is against the honest-copy rule, and there is no good evidence it works. The guide persuades with sources, specifics and a plain "when not to".
- "Train immediately" on the booking card: Jay confirms times by email, so the card does not promise it.

**Asked for, needs a plan and Jay's answers first**
- A sweepstakes funnel (enter to win a friends and family discount). Open questions: the prize and its real value, how many winners, dates, who can enter, how the winner is drawn. Needs official rules and a "no purchase necessary" line; California regulates sweepstakes, so the rules should be checked by a lawyer. It also needs a new lead door (database and function).
- A member path on the booking page itself (a third choice beside "The 12-pack" and "One session").

## Late: backend wave, the featured card, the voice rule

- Database: `leads_location_check` now allows `in-home` (migration `20261226025223_leads_location_in_home.sql`, applied and committed). Before this an in-home request passed the function and was rejected by the table.
- `lead-intake` v8 deployed (focus ids `clubs`, `core`). The live v7 was compared with the repo first: identical.
- Still unproven: a real request landing in `leads` (0 rows). The workspace cannot reach the function; Jay sends one from the live site.
- 12-pack hero card is the featured offer, not the only one (seal, "Also: one session, member pricing").
- Voice: Jay rejected "one fixed day" as machine talk. Rule and word list are in `docs/MOJO-MEMORY.md`. Copy now goes to Jay as before and after rows; nothing in the first table of twelve was applied yet.
- Mojo's check of that table against his own memory withdrew three rows: "program" and "programming" stay (Jay's 2026-12-22 rule), and "I show up at your door" breaks "name the service".
