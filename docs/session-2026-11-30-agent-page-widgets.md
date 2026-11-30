# 2026-11-30: agent pages, second pass (three sections of their own per page)

Jay asked for richer agent pages: "more widgets and samples… really make each page special".

## What changed
- `agentBody` in `tools/build-pages.mjs` now reads `partials/studio/agentx/<id>.html` when it exists and
  places it between the worked example and the rules. It links `assets/studio/agentx/<id>.css` and marks
  the wrapper `data-ax-js` when `<id>.js` exists; `agentpage.js` imports that file on that page only.
- A sticky "On this page" menu (the home page `.subnav` component) sits under the hero. Its three middle
  links come from the first three `<h2 id>` in the agent's own sections.
- Nine pages, three sections each, built in parallel by nine agents from one brief:

| Agent | Try it | Samples | The detail |
|---|---|---|---|
| Lead | Write the first reply yourself | What lands in your CRM | The reply rules you approve |
| Offer | Plan your offer week | The page and the messages | What it will not fake |
| Store | Ask where an order is | Three messages it sends | What it reads, what it leaves alone |
| Front-desk | Ask it something at 11 pm | A night at the desk | The answer sheet you write |
| Follow-up | Set the rhythm, watch six weeks | Three messages, any reply | Who it skips and why |
| Review | Pick the moment it asks | When a low one comes in | Four things it never does |
| Numbers | Build your Monday screen | Read a Monday email | Where each number comes from |
| Back-office | Pick one job and set its day | Read the log it keeps | One job means one job |
| Watchdog | Run last night's check | The morning note | What it checks against |

## Decided
- Per-agent files, not one shared widget library: nine pages that must look different share nothing but the
  site tokens, and a page only downloads its own script. Cost: about 14 kB of CSS and 5 to 12 kB of JS per
  page, loaded on that page alone.
- No new events, no network calls, nothing typed is stored. Every sample is a made-up business and says so.
- No web research and no statistics in any section, so there is nothing to source.

## Rejected
- A shared tab or stepper component for all nine: quicker, but the pages would read as one template.
- Live model replies in the "try it" widgets: waits on Jay's key and model choice, same as the floater.

## Traps
- The worked-example card (`.ap-card`) pushed the page 7px sideways at 320px because its tag could not wrap.
  It now clips, and under 480px the tag wraps and the sub line is hidden.
- Mary's audit can catch the home page mid-animation at 320px and report sideways scroll that is not there
  once the page settles. Recheck by hand before chasing it.
- CSS files sit close to 14 kB each and are compacted. Split a file before adding much to it.

## For Jay to confirm (behaviour the samples show that `agents.json` does not spell out)
- Front-desk: a morning note email listing last night's chats.
- Follow-up: nudges a week apart; a reminder that falls in quiet hours goes the evening before; "Not now"
  ends nudges for that spell; a held nudge goes out next morning.
- Review: the samples treat three stars or fewer as "low".
- Numbers: the source map shows Google Calendar, website forms and Google Business Profile as one example
  setup; they are not in that agent's "Connects to" list.
- Lead: quiet hours of 9 pm to 8 am hold a late text until morning.

## Next steps
1. Jay reviews the nine pages and pushes.
2. Backend: the live chat function (`agent-chat` edge function, per-visitor cap, model choice) so the
   floater and the "try it" panels can answer for real. Plan first.
3. Put the Store agent's feature in the private catalog source so it can change a plan.
