# Coach portal: research, plan and setup

Started 2026-12-22. Status: wave 1 (backend) written and tested locally; not applied to the live database yet.
URL when built: `/fitness/portal` (clients) and `/fitness/portal/coach` (Jay). Both `noindex`.

## What it is for
Online coaching that does something between sessions: Jay assigns homework (a workout, a habit like 10 push-ups
a day, mobility, a nutrition habit), the client checks it off, blocks out their week and sleep, and sends form-check
videos and food photos. Jay sees who kept up and replies.

## Wave 0: what the big three do, and what their clients complain about

**TrueCoach** (the closest to how Jay coaches)
- Coaches track completed and missed workouts, clients message the coach and send their own photos and videos for
  analysis, and coaches can build habits onto a client's calendar and schedule rest days. ([App Store](https://apps.apple.com/app/id1439127794))
- Client reviews are the useful part. They complain about too many taps to enter results, buttons hidden by the
  keyboard, losing typed results when moving between exercises, videos auto-playing and cutting off music, coach
  notes that are hard to find, and uploads failing without saying why. ([US reviews](https://apps.apple.com/us/app/truecoach/id1439127794),
  [UK reviews](https://apps.apple.com/gb/app/truecoach/id1439127794), [AU reviews](https://apps.apple.com/au/app/truecoach/id1439127794))

**ABC Trainerize** (the most features)
- Habit streaks and badges, photo food journaling, and compliance at a glance per client.
  ([features](https://trainerize.com/features), [nutrition](https://www.trainerize.com/features/nutrition/))
- Clients can only use it through a coach, the same invite-only model we chose. ([App Store](https://apps.apple.com/gb/app/id516851502))

**Everfit** (the best automation)
- Onboarding flows and Autoflow assign programs and send check-ins on a schedule; coaches can turn features on or off
  per client. ([Capterra](https://www.capterra.com/p/202837/Everfit/reviews/?page=4), [Trainerize's review of it](https://www.trainerize.com/blog/everfit-review/))
- The common complaint is that it feels overwhelming at first. ([G2](https://www.g2.com/products/everfit/reviews))

## Rules we take from that
1. **One tap to check off.** The number (reps, minutes) is optional and editable after.
2. **Nothing typed is ever lost.** Drafts save as you type; moving between screens keeps them.
3. **Uploads show progress, a size check before sending, and a retry** that says what went wrong.
4. **Jay's feedback lands on Today** with a dot, never buried under a button.
5. **No video auto-plays.** The client's music keeps playing.
6. **Few features, done well.** No forum, no macros calculator, no leaderboard in waves 1 to 3.
7. **Invite-only.** Nobody can make an account Jay did not invite.

## Wave 1: the backend (this commit)
Migration `supabase/migrations/20261222160000_coach_portal.sql`. Tests `tools/test-coach-db.sh` (115 base checks and 96 for the reminder, roster and cleanup layer).

| Table | What it holds | Who can write |
|---|---|---|
| `coach_invites` | email, role (client or coach), name, accepted | coach |
| `coach_staff` | who is a coach | the sign-up trigger only |
| `coach_clients` | status (active, paused, ended), start and end dates | coach |
| `client_profiles` | name, avatar, time zone, sleep and wake times | the client (those columns only) and coach |
| `client_blocks` | busy, sleep, travel, rest, free; weekly or one date; may cross midnight | client and coach |
| `assignments` | homework: kind, title, detail, target and unit, days of the week, dates, needs an upload | coach |
| `assignment_logs` | one check-off per homework per day, value, note | client (last 14 days to tomorrow) and coach |
| `submissions` | uploaded file record, note, Jay's feedback | client adds and deletes; feedback only through `coach_feedback()` |

- Files go to the private bucket `coach-uploads`, in a folder named after the client's account id. 100 MB a file,
  images and video only. Shown through links that expire.
- An ended client keeps read access to their history but can no longer write.
- `hook_before_user_created` refuses any email that is not invited. `coach_link_new_user` links a new account to its invite.
- Nothing from here goes into `studio_events`.

## Dashboard steps only Jay can do (before anyone can sign in)
1. Supabase > Authentication > Hooks: set "Before user created" to the Postgres function `public.hook_before_user_created`.
2. Authentication > URL Configuration: add `https://nathanjsong.com/**` to the redirect URLs.
3. Authentication > Email templates > Magic Link: include `{{ .Token }}` so the 6-digit code shows.
4. Authentication > SMTP: use Resend. The built-in sender only mails the project's own team, about 2 an hour.
5. Invite yourself as coach (one SQL line, run by Claude after you say which email): `coach_invites` role `coach`.

## Waves after this
- **Wave 2, client portal:** sign-in sheet (email code), Today (checklist and feedback), Week and Month (paint busy
  and sleep blocks), Upload (phone compresses video first), Profile (avatar, sleep window). `assets/studio/portal/`.
- **Wave 3, coach console:** every client's week with their blocks, assign to one or many from templates, who kept
  up, review uploads, invite and end clients.
- **Wave 4, polish:** Goldsmith animal avatars with motion, streaks, a morning email of the day's homework (pg_cron and Resend),
  deleting uploads after 60 days (needs an edge function: never delete from `storage.objects` by SQL).
- **Wave 5, money:** access tied to the 12-pack or an online-only monthly tier.

## Cost
Stays inside Supabase Pro's included 100 GB of files and 250 GB of egress at this size (about 20 clients sending a few
videos a week, deleted after 60 days). Move only the files to Cloudflare R2 if Jay ever streams a large video library.

## Engagement research (2026-12-22) and what it changed in preview v3
- **Self-monitoring plus feedback is the part with evidence.** A meta-analysis of physical activity programs found those that gave feedback beat those without it (d = 0.29). So the loop "check off, then hear back from Nathan" is the product; everything else decorates it.
  ([Krukowski et al., IJBNPA 2024](https://ijbnpa.biomedcentral.com/counter/pdf/10.1186/s12966-023-01555-6.pdf), [Laranjo et al., BJSM 2021](https://bjsm.bmj.com/content/55/8/422.full))
- **Six techniques keep turning up with engagement:** goal setting, self-monitoring, feedback, prompts, rewards, social support. ([Frontiers in Psychology 2023](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1227443))
- **Streaks work, and the first week is the fragile one.** Duolingo reports learners at a 7-day streak are 2.4 times more likely to come back the next day; making the streak easier to keep raised retention; allowing more slack (freezes) did not make people skip more. ([improving the streak](https://blog.duolingo.com/improving-the-streak), [streak research](https://blog.duolingo.com/duolingo-streak-research/), [Lenny's interview](https://lennysnewsletter.com/p/behind-the-product-duolingo-streaks))
- **Do not build on fear of losing.** A review of 859 streak designs argues a missed day barely affects whether a habit sticks. ([Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs))

Rules for the portal: (8) the client does the homework inside the portal (round timer, rep counter), not only ticks it;
(9) rest days never break a streak and one missed day a week is forgiven; never use guilt or countdown-to-loss copy;
(10) every piece of feedback can be answered in one tap (Got it, high five back), so Jay knows it was read;
(11) XP, level, streak and badges are always worked out from check-offs, never stored, never bought.

## What other exercise apps have (2026-12-22) and what preview v4 took from them
- **Hevy, Strong and similar loggers:** personal records found automatically, rest timers, muscle-group charts and body heatmaps, exercise animations. Their users ask for a sound when a timer ends. ([Hevy features](https://help.hevyapp.com/hc/en-us/articles/33106320824727), [App Store reviews](https://apps.apple.com/il/app/id1458862350))
- **Future (1-on-1 remote coaching, about $150 to $200 a month):** direct messaging with the coach, filming yourself for form review, a program built around your schedule. ([FAQ](https://www.future.co/faq), [SI review](https://www.si.com/showcase/fitness/future-review))
- **Apple Fitness:** trends that compare a recent window with an older one, weekly summary, awards for records and streaks. Its reviews complain when awards are wrong, so ours are always computed from the check-offs. ([Apple support](https://support.apple.com/108359), [App Store](https://apps.apple.com/us/app/id1208224953))

Added in v4: Progress tab (12-week map, records, trends, week recap with share), soreness body map the coach can read,
animated demo figures and a bell in focus mode, a message thread both ways, a daily reminder time.
New tables this needs before going live: `sessions`, `daily_checkins` (feel, sore), `messages`. Deliberately left out:
body weight and measurements, calorie counting, leaderboards.
