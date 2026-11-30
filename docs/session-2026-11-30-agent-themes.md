# 2026-11-30: agent pages themed from their portraits

Jay: the pages read as generic; each should feel like a trip through that agent's world, matched to its avatar.

## What changed
- `assets/studio/agent-themes.css`: nine blocks, one per agent, scoped by `body[data-page="agent-<id>"]`.
  Each sets the accent, the light tokens, a five-stop page background (`--j1` to `--j5`) and the dark panel
  colours (`--night` and friends, `--cream` and friends, `--glow`).
- 471 hardcoded dark and cream hex values in `agent.css`, `agentx/*.css` and the agentx partials became
  variables, so every widget follows its page's theme with no per-widget work.
- A trail motif per animal (waves, ice peaks, sand ripples, stars, clouds, paw prints, bubbles, grass,
  patrol dots) repeats along the top of each section after the hero.

| Agent | World | Accent | Dark panels |
|---|---|---|---|
| Lead (otter) | river, mist to dusk bank | teal | deep water teal |
| Offer (penguin) | ice shelf to sunset nest | coral | polar navy |
| Store (hermit crab) | sand, tide line, rock pool | coral red | tide pool teal |
| Front-desk (barn owl) | closing time to first light | pink | plum night |
| Follow-up (pigeon) | pale sky to golden hour | amber | dusk slate |
| Review (cat) | windowsill sun to evening | gold | midnight plum |
| Numbers (octopus) | surface to the deep | mint | indigo |
| Back-office (elephant) | violet haze to gold light | violet | indigo dusk |
| Watchdog (shepherd) | evening blue to torchlight | sky blue | night blue |

## Decided
- Variables, not nine rewrites: one file holds every colour decision, and a new agent is one block.
- The site header button and page menu take the agent's accent on its page. The rest of the site stays pink.
- Numbers moved from teal to indigo so it does not read like the Lead page.

## Traps
- A widget that hardcodes a dark hex will ignore the theme. Use the variables.
- `--ink-3` on the mid background stops and `--cream-3` on `--night-3` are the tightest contrast pairs.

## Next steps
1. Jay reviews the previews; per-agent colour notes are a one-line change each.
2. Possible follow-up: a scene illustration per section (not only a motif line), drawn by Goldsmith.
