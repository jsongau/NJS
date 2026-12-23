-- Coach portal, operations (2026-12-22): the coach's roster in one call, the client's Today in one call, the daily
-- homework reminder email, and cleanup of old uploads. Builds on 20261222160000_coach_portal.sql and changes nothing in it.
-- Safe to run twice. Applies on plain Postgres too: the scheduling at the bottom is skipped when pg_cron is missing.
--
-- WHAT JAY MUST DO, IN ORDER (nothing below sends an email or deletes a file until every step is done)
--   1. Make one long random secret on the Mac (Terminal):   openssl rand -hex 32
--      Keep it in the clipboard. Never paste it into chat, a file in this repo or a commit.
--   2. Supabase dashboard > Edge Functions > Secrets: add CRON_SECRET with that value.
--      RESEND_API_KEY and NOTIFY_FROM are already there for lead-intake; coach-digest reads the same two.
--      Optional: COACH_DIGEST_FROM (for example  Nathan J. Song <coach@nathanjsong.com>, on a domain verified in Resend)
--      and COACH_REPLY_TO (where a client's reply should land).
--   3. Deploy the function supabase/functions/coach-digest from the repo with JWT verification OFF
--      (CLI: supabase functions deploy coach-digest --no-verify-jwt; dashboard: the function's Details > "Verify JWT" off).
--      It checks the x-cron-secret header itself and refuses everything else.
--   4. Dashboard > Database > Extensions: turn on pg_cron and pg_net (Vault is on by default). This file tries to do it
--      too, but the dashboard switch is the sure way.
--   5. Dashboard > Integrations > Vault > Add new secret, twice (the UI keeps the value out of SQL history):
--        name  coach_digest_url    value  https://cedunmyttprzgslthuyk.supabase.co/functions/v1/coach-digest
--        name  coach_cron_secret   value  the same secret as step 2
--      (SQL form, if the UI is not available: select vault.create_secret('<value>', 'coach_cron_secret'); )
--   6. Apply this migration (after 20261222160000). If the extensions were off when it ran, run it again after step 4:
--      the second run only adds the two jobs.
--   7. Check: Dashboard > Integrations > Cron shows "coach-digest" (every 15 minutes) and "coach-uploads-cleanup"
--      (daily 10:23 UTC). Then, in the SQL editor:  select public.coach_cron_call('digest');
--      and a minute later  select status_code, content from net._http_response order by id desc limit 1;
--      Expect 200 and {"sent":0,...}. A 401 means the two copies of the secret differ.
--   To pause the emails: select cron.unschedule('coach-digest');   To rotate the secret: change it in step 2 and step 5.
--   Known limits (from the Supabase docs): pg_net keeps the request, header included, in net.http_request_queue until
--   it is sent, so anyone who can log in to the database could read the secret in that moment; cron times are UTC;
--   cron.job_run_details is never trimmed by itself.

-- 0. A time zone that always works ---------------------------------------------------------------------------------
-- client_profiles.tz is free text. One bad value must not break the roster or the reminder for everyone else, so
-- anything Postgres does not know falls back to Pacific.
create or replace function public.coach_tz(p_tz text) returns text
language plpgsql stable set search_path = public as $$
begin
  if p_tz is null or btrim(p_tz) = '' then return 'America/Los_Angeles'; end if;
  perform now() at time zone p_tz;
  return p_tz;
exception when others then
  return 'America/Los_Angeles';
end $$;
revoke all on function public.coach_tz(text) from public, anon;
grant execute on function public.coach_tz(text) to authenticated, service_role;

-- 1. Indexes the functions below lean on ------------------------------------------------------------------------------
-- The base migration already has messages_unread (client_id where read_at is null), submissions_waiting (feedback is
-- null) and the unique (assignment_id, on_date) on check-offs, which cover the roster. The cleanup needs one more:
-- files still in the bucket, oldest first.
alter table public.submissions add column if not exists file_deleted_at timestamptz;
create index if not exists submissions_file_age on public.submissions (created_at) where file_deleted_at is null;

-- 2. The coach's roster: one row per client, one query ----------------------------------------------------------------
-- The week is the ISO week (Monday to Sunday) that contains the CLIENT's today, in the client's own time zone.
-- week_due counts every homework slot in that whole week (days bitmask, Monday = 1 ... Sunday = 64, inside
-- starts_on..ends_on, active homework only); due_to_date counts the same up to and including today; week_done counts
-- the slots checked off; week_pct = week_done over week_due, 0 when nothing is due. unread = the client's messages
-- the coach has not read; waiting = uploads with no feedback yet; feel and sore are the client's check-in for today.
-- paused_until and pause_reason are filled only while the client's own pause (sick, hurt, travel, busy) is running.
-- p_now exists so the tests can pin the clock; the portal calls coach_roster() with no argument.
create or replace function public.coach_roster(p_now timestamptz default now())
returns table (
  user_id uuid, display_name text, avatar text, status text, started_on date, tz text, today date, week_start date,
  week_due integer, due_to_date integer, week_done integer, week_pct integer, unread integer, waiting integer,
  feel text, sore jsonb, paused_until date, pause_reason text)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_coach() then
    raise exception 'coach only' using errcode = '42501';
  end if;
  return query
  with c as (
    select cc.user_id, coalesce(p.display_name, 'New client') as display_name, coalesce(p.avatar, 'otter') as avatar,
           cc.status, cc.started_on, z.tz, t.today, p.paused_until, p.pause_reason,
           t.today - (extract(isodow from t.today)::integer - 1) as week_start
      from public.coach_clients cc
      left join public.client_profiles p on p.user_id = cc.user_id
     cross join lateral (select public.coach_tz(p.tz) as tz) z
     cross join lateral (select (p_now at time zone z.tz)::date as today) t
  ), slots as (
    select c.user_id as client_id, c.today, a.id as assignment_id, c.week_start + g.n as on_date
      from c
      join public.assignments a on a.client_id = c.user_id and a.active
     cross join generate_series(0, 6) as g (n)
     where (a.days::integer & (1 << g.n)) <> 0
       and c.week_start + g.n >= a.starts_on
       and (a.ends_on is null or c.week_start + g.n <= a.ends_on)
  ), wk as (
    select s.client_id,
           count(*)::integer as week_due,
           (count(*) filter (where s.on_date <= s.today))::integer as due_to_date,
           (count(*) filter (where l.done))::integer as week_done
      from slots s
      left join public.assignment_logs l on l.assignment_id = s.assignment_id and l.on_date = s.on_date
     group by s.client_id
  ), un as (
    select m.client_id, count(*)::integer as n from public.messages m
     where not m.from_coach and m.read_at is null group by m.client_id
  ), wa as (
    select s.client_id, count(*)::integer as n from public.submissions s
     where s.feedback is null group by s.client_id
  )
  select c.user_id, c.display_name, c.avatar, c.status, c.started_on, c.tz, c.today, c.week_start,
         coalesce(wk.week_due, 0), coalesce(wk.due_to_date, 0), coalesce(wk.week_done, 0),
         case when coalesce(wk.week_due, 0) = 0 then 0
              else round(100.0 * wk.week_done / wk.week_due)::integer end,
         coalesce(un.n, 0), coalesce(wa.n, 0), k.feel, k.sore,
         case when c.paused_until >= c.today then c.paused_until end,
         case when c.paused_until >= c.today then c.pause_reason end
    from c
    left join wk on wk.client_id = c.user_id
    left join un on un.client_id = c.user_id
    left join wa on wa.client_id = c.user_id
    left join public.daily_checkins k on k.client_id = c.user_id and k.on_date = c.today
   order by (c.status = 'ended'), (c.status = 'paused'), lower(c.display_name), c.user_id;
end $$;
revoke all on function public.coach_roster(timestamptz) from public, anon;
grant execute on function public.coach_roster(timestamptz) to authenticated;

-- 3. The client's Today in one round trip --------------------------------------------------------------------------------
-- Security invoker: row level security still applies, and every table is filtered by auth.uid() as well, so the coach
-- or a stranger calling it gets nothing. With no date it uses today in the caller's own time zone.
create or replace function public.client_today(p_date date default null)
returns table (
  assignment_id bigint, kind text, title text, detail text, target_value numeric, target_unit text, time_hint time,
  needs_upload boolean, on_date date, done boolean, value numeric, note text, logged_at timestamptz)
language sql stable security invoker set search_path = public as $$
  with me as (
    select auth.uid() as uid,
           coalesce(p_date, (now() at time zone public.coach_tz(
             (select p.tz from public.client_profiles p where p.user_id = auth.uid())))::date) as on_date
  )
  select a.id, a.kind, a.title, a.detail, a.target_value, a.target_unit, a.time_hint, a.needs_upload,
         me.on_date, coalesce(l.done, false), l.value, l.note, l.logged_at
    from me
    join public.assignments a on a.client_id = me.uid and a.active
     and (a.days::integer & (1 << (extract(isodow from me.on_date)::integer - 1))) <> 0
     and me.on_date >= a.starts_on and (a.ends_on is null or me.on_date <= a.ends_on)
    left join public.assignment_logs l
      on l.assignment_id = a.id and l.on_date = me.on_date and l.client_id = me.uid
   order by a.time_hint nulls last, a.id;
$$;
revoke all on function public.client_today(date) from public, anon;
grant execute on function public.client_today(date) to authenticated;

-- 4. The daily reminder ------------------------------------------------------------------------------------------------
-- One row per client per local day once a reminder has gone out. Nobody reads or writes it except the functions below.
create table if not exists public.coach_digest_log (
  client_id uuid not null references public.coach_clients (user_id) on delete cascade,
  on_date   date not null,
  sent_at   timestamptz not null default now(),
  primary key (client_id, on_date)
);
alter table public.coach_digest_log enable row level security;
revoke all on public.coach_digest_log from public, anon, authenticated, service_role;

-- Who is due a reminder in the 15-minute window that contains p_now. The reminder moment is the client's own
-- "today at remind_at" turned into a real instant in their time zone, so it happens exactly once on every local day:
-- on the spring-forward day a 02:30 reminder lands at 03:30, and on the fall-back day 01:30 is not sent twice.
-- Active clients only, remind_at set, not on a pause they set themselves (paused_until today or later), at least one
-- piece of homework due today that is not checked off, and nothing sent yet today. titles is a jsonb array of the unfinished homework titles in the order Today shows them.
create or replace function public.coach_digest_due(p_now timestamptz default now())
returns table (client_id uuid, email text, display_name text, on_date date, titles jsonb)
language sql stable security definer set search_path = public as $$
  with w as (
    select date_bin(interval '15 minutes', p_now, timestamptz '2000-01-01 00:00:00+00') as starts
  ), c as (
    select cc.user_id, u.email::text as email, p.display_name, p.remind_at, p.paused_until, z.tz,
           (p_now at time zone z.tz)::date as today
      from public.coach_clients cc
      join public.client_profiles p on p.user_id = cc.user_id
      join auth.users u on u.id = cc.user_id
     cross join lateral (select public.coach_tz(p.tz) as tz) z
     where cc.status = 'active' and p.remind_at is not null and u.email is not null
  ), due as (
    select c.* from c, w
     where (c.paused_until is null or c.paused_until < c.today)
       and ((c.today + c.remind_at) at time zone c.tz) >= w.starts
       and ((c.today + c.remind_at) at time zone c.tz) <  w.starts + interval '15 minutes'
       and not exists (select 1 from public.coach_digest_log g
                        where g.client_id = c.user_id and g.on_date = c.today)
  )
  select due.user_id, due.email, due.display_name, due.today, t.titles
    from due
   cross join lateral (
     select jsonb_agg(a.title order by a.time_hint nulls last, a.id) as titles
       from public.assignments a
      where a.client_id = due.user_id and a.active
        and (a.days::integer & (1 << (extract(isodow from due.today)::integer - 1))) <> 0
        and due.today >= a.starts_on and (a.ends_on is null or due.today <= a.ends_on)
        and not exists (select 1 from public.assignment_logs l
                         where l.assignment_id = a.id and l.on_date = due.today and l.done)
   ) t
   where t.titles is not null
   order by due.user_id;
$$;
revoke all on function public.coach_digest_due(timestamptz) from public, anon, authenticated;
grant execute on function public.coach_digest_due(timestamptz) to service_role;

-- Records a send. True when this is the first one for that client and day.
create or replace function public.coach_digest_mark(p_client uuid, p_date date) returns boolean
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into public.coach_digest_log (client_id, on_date) values (p_client, p_date)
  on conflict (client_id, on_date) do nothing;
  get diagnostics n = row_count;
  return n = 1;
end $$;
revoke all on function public.coach_digest_mark(uuid, date) from public, anon, authenticated;
grant execute on function public.coach_digest_mark(uuid, date) to service_role;

-- 5. Old uploads -------------------------------------------------------------------------------------------------------
-- Files must be removed through the Storage API (a SQL delete on storage.objects leaves the file behind), so this is
-- two steps: the edge function asks which paths are old, removes those files, then asks to forget them.
-- Oldest first, at most p_limit a call, skipping rows whose file is already gone. Fewer than 7 days is refused so a
-- typo cannot empty the bucket.
create or replace function public.coach_uploads_expired(p_days integer default 60, p_limit integer default 500)
returns table (storage_path text)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_days is null or p_days < 7 then
    raise exception 'p_days must be 7 or more';
  end if;
  return query
  select s.storage_path from public.submissions s
   where s.created_at < now() - make_interval(days => p_days) and s.file_deleted_at is null
   order by s.created_at, s.id
   limit greatest(1, least(coalesce(p_limit, 500), 1000));
end $$;
revoke all on function public.coach_uploads_expired(integer, integer) from public, anon, authenticated;
grant execute on function public.coach_uploads_expired(integer, integer) to service_role;

-- Forgets files that are gone. By default the row stays and gets file_deleted_at (the tombstone from the base
-- migration), so the client's note, Nathan's feedback and the points worked out from uploads all survive the file.
-- p_delete_rows = true deletes the rows instead. Either way a row is left alone when its file is still in the bucket
-- (a failed Storage call can never orphan a file) and when it is less than 7 days old. Returns how many rows changed.
create or replace function public.coach_uploads_forget(paths text[], p_delete_rows boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if coalesce(p_delete_rows, false) then
    delete from public.submissions s
     where s.storage_path = any (paths)
       and s.created_at < now() - interval '7 days'
       and not exists (select 1 from storage.objects o
                        where o.bucket_id = 'coach-uploads' and o.name = s.storage_path);
  else
    update public.submissions s set file_deleted_at = now()
     where s.storage_path = any (paths)
       and s.file_deleted_at is null
       and s.created_at < now() - interval '7 days'
       and not exists (select 1 from storage.objects o
                        where o.bucket_id = 'coach-uploads' and o.name = s.storage_path);
  end if;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.coach_uploads_forget(text[], boolean) from public, anon, authenticated;
grant execute on function public.coach_uploads_forget(text[], boolean) to service_role;

-- 6. Scheduling ----------------------------------------------------------------------------------------------------------
-- What the two jobs run. It reads the function URL and the shared secret from Vault at run time, so no secret is in
-- this file, in cron.job or in the repo. Until Jay has stored both (step 5 at the top) it raises, which shows as a
-- failed run in cron.job_run_details instead of a silent nothing. Nobody is granted execute: pg_cron runs it as owner.
create or replace function public.coach_cron_call(p_job text) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_url text;
  v_secret text;
  v_id bigint;
begin
  if p_job is null or p_job not in ('digest', 'cleanup') then
    raise exception 'unknown job';
  end if;
  if to_regclass('vault.decrypted_secrets') is null
     or not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'net' and p.proname = 'http_post') then
    raise exception 'coach portal cron: Vault or pg_net is not enabled';
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'coach_digest_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'coach_cron_secret';
  if coalesce(v_url, '') !~ '^https://' or coalesce(length(v_secret), 0) < 24 then
    raise exception 'coach portal cron: store coach_digest_url and coach_cron_secret in Vault first';
  end if;
  select net.http_post(
    url := v_url,
    body := jsonb_build_object('job', p_job),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    timeout_milliseconds := 60000
  ) into v_id;
  return v_id;
end $$;
revoke all on function public.coach_cron_call(text) from public, anon, authenticated, service_role;

-- The jobs. Skipped on plain Postgres. cron.schedule with a name replaces the job of that name, so a second run
-- changes nothing. Times are UTC: the reminder check runs every 15 minutes (the windows coach_digest_due uses), the
-- cleanup once a day at 10:23 UTC, the small hours in California.
do $ops$
begin
  begin
    if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
      create extension if not exists pg_cron with schema pg_catalog;
    end if;
    if exists (select 1 from pg_available_extensions where name = 'pg_net') then
      create schema if not exists extensions;
      create extension if not exists pg_net with schema extensions;
    end if;
  exception when others then
    raise notice 'coach portal ops: could not enable pg_cron or pg_net here (%). Turn them on in the dashboard and run this file again.', sqlerrm;
  end;

  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'cron' and p.proname = 'schedule')
     and exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                  where n.nspname = 'net' and p.proname = 'http_post') then
    perform cron.schedule('coach-digest', '*/15 * * * *', $job$select public.coach_cron_call('digest')$job$);
    perform cron.schedule('coach-uploads-cleanup', '23 10 * * *', $job$select public.coach_cron_call('cleanup')$job$);
  else
    raise notice 'coach portal ops: pg_cron or pg_net is not installed, so no jobs were scheduled.';
  end if;
end $ops$;
