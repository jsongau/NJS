# 2026-12-22: booking page, luxe pass

Jay: "better colors and stronger ux and more animated svgs and svg frames on cards ... each section need its own
flavor but still same theme". He picked the booking page when asked which page.

## What changed
- Step 1 is three rooms, each its own colour: day amber, place teal, time violet. Step 2 is coral, step 3 sky.
  The theme stays the same: white cards, ink, coral buttons, one corner frame drawn once and coloured by a mask.
- Five animated section icons (calendar, pin, clock, target, signature). All stop under reduced motion.
- Stronger UX: a room turns its number into a tick when answered, the next unanswered room glows, three pills
  beside Continue show Day, Place, Time (desktop; phones keep the existing bar), a picked place shows a tick in
  its own map colour, the panel's values slide in when they change, and a seal ticks when all three are picked.
- Where I train cards (shared with the fitness home): map emblems, a colour per place, frame on hover.
- Copy: "Pay nothing today" was back on main because the November commit never landed. Replaced with
  "No card needed" on every page. Rule is in CLAUDE.md now.

## Decisions
- `bookfx.js` reads the DOM with a MutationObserver instead of hooking `booker.js`: the booking logic stays
  untouched and the decoration can be removed by deleting one import.
- Rejected: a dark page (Jay refused one in November), auto-advancing between rooms on this page (the day room is
  pre-answered, so it would jump on load).

## Traps
- `.bk-sec` is already a class on the panel ("Times are Pacific"). The new prefix is `bx-`.
- Mary's audit caught the pills squeezing the phone bar: they are desktop only.
- The November in-home page (`/fitness/book/in-home`) and its `lead-intake` changes are not on main.

## Next
- Backend: record which place and time part people pick in `studio_events` (plan first, names in three places).
