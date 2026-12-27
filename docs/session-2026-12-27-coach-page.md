# 2026-12-27: the coach page, rebuilt as a whole

Jay asked Ross (architecture) and Mary (UX) to turn `/fitness/coach` into a proper "about the coach" page, using the
site's own research and fresh reading on how coaches' about pages work.

## What the reading said (read 2026-12-27)

- Nielsen Norman Group, About Us summaries (nngroup.com/articles/about-us-summaries): people who open an about page are
  deciding whether to engage and are sensitive to credibility; hollow words make them mistrust the site.
- Baymard, 10 ideas for a better About page (baymard.com/blog/crafting-a-better-about-page): say plainly what you are
  before what makes you different.
- Fitness Mentors, personal trainer biographies (fitnessmentors.com/personal-trainer-biographies): the strong bios are
  about the client; say how each skill helps them, and describe your coaching style so people can tell if it fits.
- MyPTHub and TeamUp trainer bio guides: tell the real story, struggles included; keep it short; end on a clear next step.
- TechBehemoths, questions an About page must answer: most pages go quiet right after earning trust; put the ask there.
- Rocketspark on About pages: photos of real people raise trust. We have no photos yet: this is the open gap.

## Decisions

1. Hero says who he is and what he coaches in one breath, then the story in one sentence. The facts band folded into it.
2. Story first, then how he coaches (the client's side of it), then proof, then the schedule, which is the ask.
3. Proof entries open their chapter of the story, so a claim and its backstory are one tap apart.
4. Every line is something Jay said or the site already states. No dates beyond 2018, no fight result, no health claims.
5. The same story went into the "Who is Nathan J. Song?" answer and `llms.txt`, so search and AI assistants read one bio.

## Rejected

- A long scrolling timeline: the page was already long, and Jay has cut three sections today for length.
- Stat tiles: Jay took them off the home card on 2026-12-26.
- Testimonials and client counts: none exist yet, and none are invented.

## Trap found

An element with `id="proof"` is filled by the Studio script with the Studio's numbers. The coach page's proof section
is `id="record"`.

## Next

- Real photos or a short clip of Jay coaching, one per chapter if possible.
- YouTube and Facebook addresses for the socials row.
- Class lengths at UFC Gym Brea and Club Studio Corona, so the "open after" slots show a time.
- A `bookings` table so a slot that someone has secured stops showing as open (plan first).
