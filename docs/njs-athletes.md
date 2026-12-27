# NJS Athletes: the roster and athlete pages

Started 2026-12-26. Status: wave 1 written, not live. No athlete is published, so the build writes no athlete page.
Full audit and plan: `docs/session-2026-12-26-njs-athletes.md`.

## What it is
`/fitness/athletes` is the roster: a stage on the left shows the athlete you hover, focus or tap; the grid on the
right is the list, with a name search, discipline filters and open spots that lead to booking.
`/fitness/athletes/<slug>` is one athlete: cover, roster number, Training Journal (with the combination chips),
Video log (YouTube, loaded only when played), Photos, Milestones, and the season card.

## Rules
1. **This repo is public and Vercel serves `partials/`.** An athlete goes into `partials/fitness/athletes.json` only
   after a written release for their name, photos and videos. Until then their row lives outside the repo.
2. **A page exists only when `published` is true.** The hub exists only once one athlete is published. With none,
   nothing is built, nothing is in the sitemap and the tests see no athlete page.
3. **Preview:** `NJS_ATHLETES_PREVIEW=/path/to/file.json node tools/build-pages.mjs` builds every row of that file,
   `noindex`, under a ribbon. Keep that file outside the repo and delete `fitness/athletes/` afterwards.
4. **No invented stats.** Every number on a page is counted from that athlete's rows. A section with no rows is left out.
5. **A slug is permanent** and never reused. Tabs are anchors (`#video`, `#photos`, `#miles`), not pages.
6. **Roster numbers** are three digits, in order of joining, never reused.
7. No ranking of athletes by anything. No body measurements. Adults only.

8. Wording: sponsorship, never charity. Sponsors power, back and sponsor the work. Never "deserves", "donate" or "help" (see `docs/MOJO-MEMORY.md`).

9. Look (2026-12-26): a night stage lit in rose with champagne hairlines; cards float on a rose glow. Rose belongs to this section only. Glamour is in the light and the type, never in how a person is shown.
10. Guest instructors: a row with `role: "instructor"` is an instructor Jay features (number `G01`...). Their card offers their own booking link (`book_url`) and "Buy <name> a session" with Jay. Needs their written OK like any athlete, and their studio's name follows the gym-name rule.
11. Sponsoring is on (`"sponsor": true`, 2026-12-26) as a **request, never a charge**: the sheet (`athSponsorSheet`, `[data-ath-sp]`) posts to `lead-intake` with door `sponsor`, everything in `message`, empty `meta`, and Jay replies with a payment link. Three modes: an athlete (tiers from `"tiers"`), a guest instructor (a private session), and `gift` (someone the sponsor names: the "Who belongs on my roster?" card, `#sponsor`). Never say a payment was taken. The line "final once paid" is Jay's policy and still needs a lawyer's read. Events: `sponsor_click` and `lead_sent` with the mode only, never a name.

12. **Sponsor first (2026-12-27).** This section exists to feature the athletes and win them sponsors who want more of their work. Joining is never the focus: one quiet line at the foot of the page and the last link in the nav tab. On a card and on an athlete's page the main button is "Sponsor <name>"; the page link is second. The deck order is athletes, then the sponsor-a-spot card, then the open spot. The Athletes nav tab lists who is on the roster first (`ATH_NAV` in `athfeat.js`), then sponsoring.

13. The first athlete went up on 2026-12-27, shown by initials at Jay's instruction after the athlete said yes to the page and the paid rewards. A display name can be initials; the slug follows it. Counts of zero are not shown: a card with no sessions yet says the first one goes up soon.

14. An athlete's page opens with the sponsor offer as locked tiles (one per tier, `data-tier` preselects it in the sheet). While nothing is logged, a dashed "Coming to this page" card lists the sections instead of empty tabs. Not built yet from the first standalone preview: the wishlist with "Gifted by", a public backers tab, and rewards that unlock for a paid sponsor (all need the database).

## Files
| What | Where |
|---|---|
| Data | `partials/fitness/athletes.json` (`open_spots`, `athletes[]`) |
| Builders | `rosterBody`, `athleteBody`, `athMedia`, `athCombo`, `ATH_BADGE` in `tools/build-pages.mjs` |
| Templates | `partials/studio/pages/fit-athletes.html`, `fit-athlete.html` |
| Styles | `assets/studio/athletes.css` (every class and keyframe starts `ath-`; loaded through `xcss` on the page) |
| Behaviour | `assets/studio/athletes.js` (reads the page, sends nothing, no events yet) |

## Waves
1. Roster and athlete pages (this). 2. Mega nav card, home section, footer and drawer links, `/a/<first>` short links,
share image. 3. Database: tiers, backings, reward access, wishlist, video links (plan first). 4. Payments in test mode.
5. Live cards after the terms are reviewed; crypto after that.

## Decided with Jay on 2026-12-26
- Backing rewards: a shout-out, a post-workout photo, a post-workout video, and "call the session" from a menu Jay sets.
- A wishlist per athlete; a gifted item shows who gifted it, if they want that.
- Mega nav (2026-12-27): Jay asked for a whole tab. Athletes is the third of six tabs: the roster, how it works, join, sponsor a first session, what a sponsor gets, with the featured card on the right. The hub gained `#how` and `#rewards` so every link lands on real content.
- Open before any money moves: the no-refund wording needs a lawyer; sessions on a gym floor need that gym's OK.
