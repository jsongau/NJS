# Coach portal: the data contract

One module, `assets/studio/portal/data.js`, exports `createData(mode)`. Every screen talks only to the object it returns.
Two adapters implement it: `data-demo.js` (made-up client, in memory, used by previews and when not signed in with
`?demo=1`) and `data-supabase.js` (the real tables in `supabase/migrations/20261222160000_coach_portal.sql`).
Screens never import supabase-js and never read tables directly.

## Conventions
- Every function is `async` and returns plain objects shaped like the table rows (snake_case column names).
- Dates are `'YYYY-MM-DD'` strings in the client's own time zone; times are `'HH:MM'`; timestamps are ISO strings.
- `days` is the bitmask from the table: Monday = 1, Tuesday = 2 ... Sunday = 64, every day = 127.
- `clientId` is optional everywhere. A client leaves it out (the adapter uses the signed-in user). The coach passes it.
- A failed call throws `PortalError` with `{ code, message }`, where `code` is one of `offline`, `auth`, `forbidden`,
  `invalid`, `too_large`, `unknown`, and `message` is a sentence fit to show a person.
- Writes marked **optimistic** update the screen first; the adapter retries twice, then throws so the screen can undo.

## Auth
| Function | Returns |
|---|---|
| `getSession()` | `null`, or `{ user: { id, email }, role: 'client' \| 'coach' \| 'none' }` (`none` = signed in but not invited) |
| `sendCode(email)` | nothing; emails a 6-digit code. Uninvited emails get the hook's message as `forbidden` |
| `verifyCode(email, code)` | the session |
| `signOut()` | nothing |
| `onAuthChange(cb)` | an unsubscribe function. Ignore repeat SIGNED_IN events when a tab regains focus |

## Client data
| Function | Table or RPC | Notes |
|---|---|---|
| `getProfile(clientId?)` | `client_profiles` + `coach_clients` | `{ user_id, display_name, avatar, tz, sleep_at, wake_at, remind_at, status, started_on }` |
| `updateProfile(patch)` | `client_profiles` | only `display_name, avatar, tz, sleep_at, wake_at, remind_at`. **optimistic** |
| `listAssignments(clientId?)` | `assignments` where `active` | |
| `listLogs({ from, to }, clientId?)` | `assignment_logs` | |
| `setLog(assignment_id, on_date, { done, value, note })` | upsert on `(assignment_id, on_date)` | **optimistic**. Only 14 days back to tomorrow |
| `listBlocks(clientId?)` | `client_blocks` | |
| `addBlock({ kind, weekday \| on_date, start_time, end_time, note })` | `client_blocks` | returns the row with its id. **optimistic** |
| `removeBlock(id)` | `client_blocks` | **optimistic** |
| `getCheckin(on_date, clientId?)` | `daily_checkins` | `{ feel, sore }` or `null` |
| `setCheckin(on_date, { feel, sore })` | upsert `daily_checkins` | `sore` is `{ quads: 2, shoulders: 1 }`. **optimistic** |
| `listSessions(clientId?)` | `sessions` | soonest first |
| `listMessages(clientId?)` | `messages` | oldest first; `{ id, from_coach, kind, body, created_at, read_at }` |
| `sendMessage({ body, kind = 'text' }, clientId?)` | `messages` | `from_coach` is set by the adapter from the role. **optimistic** |
| `markRead(clientId?)` | RPC `messages_mark_read` | |
| `onMessage(cb, clientId?)` | Realtime on `messages`, or a 20 s poll if Realtime is unavailable | returns unsubscribe |
| `listSubmissions(clientId?)` | `submissions` | newest first; includes `feedback, feedback_at, feedback_seen_at` |
| `uploadSubmission(file, { assignment_id, kind, note, onProgress })` | Storage `coach-uploads/<uid>/<uuid>.<ext>` then `submissions` | checks type and 100 MB before sending; `onProgress(0..1)`; on a failed insert removes the file |
| `removeSubmission(id)` | `submissions` + Storage | |
| `signedUrl(storage_path)` | Storage | link good for 1 hour; cache per path for 50 minutes |
| `ackFeedback(submission_id)` | RPC `submission_ack` | the "Got it" tap |

## Coach only
| Function | Table or RPC |
|---|---|
| `listClients()` | `coach_clients` + `client_profiles`; each row also has `week_pct` (0 to 100) and `unread` |
| `invite({ email, display_name })` | `coach_invites` |
| `setClientStatus(clientId, status)` | `coach_clients` |
| `saveAssignment(row)` | insert when no `id`, else update |
| `archiveAssignment(id)` | sets `active = false` |
| `saveSession(row)` | `sessions` insert or update |
| `setFeedback(submission_id, text)` | RPC `coach_feedback` |

## Derived, never stored
Streak (rest days do not break it; one missed day is forgiven per 7 counted days), week percent, XP (10 per check-off,
25 per upload), level (250 XP each), badges, records and trends are computed in `derive.js` from assignments, logs and
submissions. Both adapters feed the same functions, so demo and live always agree.
