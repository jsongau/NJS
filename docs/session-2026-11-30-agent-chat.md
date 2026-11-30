# 2026-11-30: live chat for the agent floater (built, not switched on)

## State
- In the repo: `supabase/functions/agent-chat/` (function and generated agent facts), migration
  `20261130160000_agent_chat.sql`, the text box and its script in the floater, three tests.
- NOT done: the migration is not applied and the function is not deployed. Jay has not set a key.
- Until all three happen the floater behaves exactly as before, because it asks the function "are you
  live?" when it opens and gets no yes.

## How it works
1. Floater opens, posts `{agent, ping: true}`. `{live: true}` shows the text box and swaps the header line.
2. A question posts `{agent, messages}` (last six turns, 400 characters each).
3. The function checks origin, calls `agent_chat_bump` (one SQL function that checks both daily caps and
   counts the message under a lock), then calls the Anthropic Messages API and returns one reply.
4. Cap hit, error or timeout: the page shows a plain line and the written questions keep working.

## Decided
- Model default `claude-haiku-5-5`, 12 messages a visitor a day, 300 a day site-wide. All three are
  environment settings, so changing them needs no deploy.
- No transcripts stored. The usage table already gives messages per agent per day, so no new funnel
  event was added (the plan had one; it would have meant redeploying `event-intake` for nothing new).
- No streaming: replies are capped near 90 words.
- Requests go as `text/plain`, like the event beacon, so the browser sends no preflight.

## Rejected
- Calling the API from the page (exposes the key).
- Fetching agent facts at run time (a second thing that can be down). The build writes them beside the function.

## Traps
- `agents.gen.ts` is generated. `build-pages.mjs --check` fails if it is stale, but the DEPLOYED copy only
  changes on a redeploy.
- The cloud shell and the Mac-linked shell cannot reach `supabase.co`, so the function cannot be curled
  from a session. Test it from the live page.
- Step 0 of the plan (one test request through `lead-intake`) could not be run from the session. `leads`
  still has 0 rows; `studio_events` has rows, so the sibling function works.

## Next steps
1. Jay: say "deploy the chat" (applies the migration, deploys the function with JWT checks off).
2. Jay: set `ANTHROPIC_API_KEY` in Supabase, Edge Functions, Secrets.
3. Jay: push the site, open `/agents/lead`, ask a question. Then submit one request on `/build` and confirm
   a row lands in `leads`.
4. Later: an opt-in "send this chat to Nathan" button that writes to `leads`.
