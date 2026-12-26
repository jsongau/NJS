# Session 2026-12-26: NJS Athletes, wave 1

## What changed and why
- New section: the roster (`/fitness/athletes`) and one page per athlete or guest instructor, generated at build time
  from `partials/fitness/athletes.json`. Jay wants clients presented like a roster of athletes people can follow and,
  later, sponsor. It is proof of coaching and a landing place for every reel.
- Live today: the hub in its opening state (spot 001 is open, book your first session), a featured card in the About
  panel of the fitness mega nav, a link there, a tile under Personal training, a link in the phone drawer.
- Not live: any athlete page (nobody is published), sponsor buttons (`sponsor: false`), payments, the database.

## Decisions
- **Static generation with a published flag.** The site has no server, so a slug page is built from data. A row builds
  a page only when `published` is true. Rejected: rendering profiles in the browser from Supabase (worse for search
  and share previews).
- **No athlete data in the repo until a written release.** The repo is public and Vercel serves `partials/`.
- **Sponsorship wording, never charity** (see `docs/MOJO-MEMORY.md`). The headline is the question the picker
  answers: "Who do you want to back?" with sponsoring on, "Who do you want to follow?" without, "Want your name on
  my roster?" while it is empty.
- **Browse like a deck, not a list.** Jay rejected filter pills. Discipline tabs with the site's focus drawings, a
  strip of round faces, a scroll-snap deck, a shuffle. Research note: creator platforms are strong on the profile
  page and weak on browsing, so the profile ideas came from there and the browsing from story strips and swipe decks.
- **Night, rose and champagne** for this section only; glamour in the light and type, never in how a person is shown.
- **Faces:** an approved photo, else the animal the client picked in the portal, else the glove.
- **Guest instructors** (`role: "instructor"`): bookable at their own link, and "Buy <name> a session" with Jay.
- **Mega nav stays at five tabs.** A featured card in About until three athletes are published.
- Rejected for now: a 24-table sponsorship schema, a supporter portal, corporate partners, crypto. Wishlist gifts and
  "buy an instructor a session" are the cleanest money and come first.

## Traps
- `tools/build-preview.mjs` only accepts imports of `./name.js` with a lowercase name it lists in `ORDER`. The
  generated nav module is `athfeat.js` for that reason and is first in `ORDER`.
- `body[data-mode="fitness"] .btn-lime` outranks a two-class selector: the rose buttons use `body .ath-hero .btn-lime`.
- The hero is dark, so anything inside a white card must set its own text colour.
- A preview build writes `fitness/athletes/<slug>/` and a sample `athfeat.js`. Delete and rebuild before committing.
- Payments: "no refunds" is a policy, not a switch; a card holder can still dispute. Terms need a lawyer first.
- Sessions on a gym floor paid by a sponsor may conflict with that gym's agreement. Start with in-home and online.

## Next steps
1. First athlete: written release, photos, YouTube links, real session count and milestones. Then add the row.
2. Wave 2: home page section, footer link, `/a/<first>` short links, share image, the night look on athlete pages.
3. Wave 3 (plan first): tables for tiers, backings, reward access, wishlist items; apply the coach-portal migrations.
4. Wave 4: checkout in test mode; "Gifted by" on wishlist items; locked rewards that unlock on the server.
