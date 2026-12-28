# Fitness home copy, 2026-12-28

Source: the owner's written brief (23 parts), applied word for word. Routes, booking parameters, goal ids and `lead-intake` did not change.

## Before and after
| Section | Before | After |
|---|---|---|
| Menu | Meet Nathan, Train with me, What I teach, Athletes, Studio guide, Practice free, Book a time | The Coach, Personal Training, Disciplines, The Roster, Studio Guide, Coach's Notes, Book a Session |
| Hero | A strong mind needs a strong body. | Become Stronger. Become More Skillful. |
| Principles | I assess, I coach, I program | Assessment, Technical Instruction, Weekly Programming |
| Featured package | The 12-pack, one a week | 12 Sessions of Private Coaching, with a member pricing link |
| Arena | Open the arena, Try a round | The Movement Lab, Explore a Discipline, one coaching cue per move |
| Goals | Two goals. Twelve weeks. | What Would You Like to Get Better At? Nine new lines; Fat loss is Body Composition, Clubs and maces is Steel Clubs & Maces |
| Method | I coach the session. I program your week. | Your Training Goes Beyond Our Sessions. |
| Simulator | Weekly programming, This week I see, So I program | Your Week in Training, Training Assessment, Recommended Training; nine assessments reworded |
| Packages | The 12-pack, Your price | Train With Me, Private Coaching Program, Package Pricing |
| Place cards | Membership length as the title | Gym and city as the title, membership underneath |
| Members | You have the membership. Now get the coach. | Take Your Training Beyond the Group Class. |
| In-home | Change your habits. Change your life. | Private Coaching. In Your Own Space. |
| Coach | One line and four facts | Four paragraphs and four attributes; other names only in the structured data |
| Roster | Not on the home | New section; published rows only |
| Calendar | Pick your place. Pick your hour. | Book Private Training With Nathan. Available, Group Class, Reserved, By Request |
| Between sessions | I train you. The tools are yours. | Make More of Your Training Week. |
| Questions | Ask Nathan, a guided talk | Ask Coach Nathan, eight questions in a plain list |
| Closing | Twelve weeks from now, you'll be glad you started. | Let's Get to Work. |
| Floaters | Why it works, My map, Ask Nathan | How I Coach, Find a Studio, Ask Coach Nathan |
| Footer | Sessions are separate from any gym membership | When a package includes a gym membership, that gym sets its terms. YouTube and Facebook "Soon" removed |
| SEO | Personal Trainer in Orange County and Los Angeles | Personal Trainer & Boxing Coach in Orange County |

## Written by Claude where the brief gave none (owner to check)
- Cues for uppercut, teep, knee, switch kick, tree, Warrior III, sugar cane.
- Seven simulator assessments and their plan lines; the eight answers in the questions list.

## Waiting on the owner
1. Who confirms a gym booking. The home says "confirm your session personally"; the booking page says the gym's team confirms price and sets up a trial.
2. SHRED: "three consecutive competition wins". The coach page calls it a body transformation challenge.
3. "Book Your First Session" opens the twelve-session package. Can a first session be booked alone at a gym?
4. In-home area: this copy says Orange County and the Inland Empire; the coach page and data also say East Los Angeles.
5. Yoga is offered as a goal. Certification for yoga is not stated; Reformer Pilates is stated as in progress.
6. UFC Gym Brea: complimentary first session for members, and the three-year membership, confirmed by the gym.
7. Roster: one published profile with no training notes, photo or milestone yet.
8. No photos or video files of coaching are in the repo.

## Later the same day: the film strip

Jay asked for links to the page with the embedded videos, or one video embedded on the home page that leads there.

- Built both in one strip (`renderHomeWatch`): a poster that plays one video in a dialog, "See All Videos" to `/fitness/watch`, and a follow link.
- Rejected: an embed sitting in the page. Instagram's frame is about 620px tall and loads its scripts for every visitor; the dialog keeps the page short and loads nothing until asked.
- With no pinned video it plays the latest posts from the profile. To feature one reel, add it to `posts` in `partials/fitness/instagram.json`.
- Wording is Claude's, reused from the Watch page ("Watch Me Coach", the Watch page's lede). Waiting on Jay.
- Not checked: the real Instagram frame (the host is blocked in the workspace; the preview used a stand-in).

- Second pass (Jay: "can it just play within the site? with showing preview"): the pop-up and drawn poster are gone. The video frame sits in the page and plays there. Lesson: when he says "embed", he means visible and playing in place.

- Third pass (Jay: merge the film and the roster so someone who shows promise can be followed, met and sponsored): one section, `renderHomeRoster`. Video left, athletes and a Watch, Meet, Sponsor rail right. Each athlete card has Follow and Sponsor. Claude wrote the rail's three lines and "Sponsoring starts as a request. Nothing is charged on this site."; the heading and paragraphs are the brief's.
- Not built, needs a plan and the database: a visitor following an athlete with updates sent to them, and a sponsor's own portal (backers, rewards that unlock). Today "Follow" opens the athlete's page.

- Fourth pass (Jay: "don't make it so much about sponsoring but showcase the training and subtly hint at the sponsor at the end"): the rail and the per-card Sponsor button are gone. Bigger video, athlete cards, two buttons, one quiet sponsor line last. Lesson: on the home page the roster sells the coaching; sponsoring leads only on the athletes pages.
