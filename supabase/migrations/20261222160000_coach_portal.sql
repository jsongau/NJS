-- Coach portal, wave 1 (2026-12-22): invite-only client accounts, homework, check-offs, schedule blocks, uploads.
-- Everything is private. A client reads and writes only their own rows; a coach (coach_staff) reads and writes all.
-- No email address or note from here ever goes into studio_events.
-- Dashboard steps that SQL cannot do (Jay): Auth > Hooks > "Before user created" -> public.hook_before_user_created,
-- Auth > URL Configuration (nathanjsong.com/**), the Magic Link template with {{ .Token }}, and Resend SMTP.

-- 1. Who may sign in -------------------------------------------------------------------------------------------
create table if not exists public.coach_invites (
  email        text primary key check (email = lower(email) and email like '%_@_%._%' and length(email) <= 254),
  role         text not null default 'client' check (role in ('client', 'coach')),
  display_name text check (length(display_name) between 1 and 60),
  invited_at   timestamptz not null default now(),
  accepted_at  timestamptz,
  user_id      uuid references auth.users (id) on delete set null
);

create table if not exists public.coach_staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coach_staff where user_id = auth.uid());
$$;
revoke all on function public.is_coach() from public;
grant execute on function public.is_coach() to authenticated;

-- 2. Clients ---------------------------------------------------------------------------------------------------
-- coach_clients is the coach's record (status, dates). client_profiles is what the client edits about themselves.
create table if not exists public.coach_clients (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  status     text not null default 'active' check (status in ('active', 'paused', 'ended')),
  started_on date not null default current_date,
  ended_on   date,
  created_at timestamptz not null default now(),
  check (ended_on is null or ended_on >= started_on)
);

create table if not exists public.client_profiles (
  user_id      uuid primary key references public.coach_clients (user_id) on delete cascade,
  display_name text not null default 'New client' check (length(display_name) between 1 and 60),
  avatar       text not null default 'otter' check (avatar ~ '^[a-z][a-z0-9-]{1,30}$'),
  tz           text not null default 'America/Los_Angeles' check (length(tz) <= 64),
  sleep_at     time,
  wake_at      time,
  updated_at   timestamptz not null default now()
);

create or replace function public.coach_is_active_client() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coach_clients where user_id = auth.uid() and status <> 'ended');
$$;
revoke all on function public.coach_is_active_client() from public;
grant execute on function public.coach_is_active_client() to authenticated;

-- 3. Schedule blocks: busy, sleep, travel, rest. Weekly (weekday 0 = Monday) or on one date. end < start crosses midnight.
create table if not exists public.client_blocks (
  id         bigint generated always as identity primary key,
  client_id  uuid not null references public.coach_clients (user_id) on delete cascade default auth.uid(),
  kind       text not null check (kind in ('busy', 'sleep', 'travel', 'rest', 'free')),
  weekday    smallint check (weekday between 0 and 6),
  on_date    date,
  start_time time not null,
  end_time   time not null,
  note       text check (length(note) <= 140),
  created_at timestamptz not null default now(),
  check ((weekday is null) <> (on_date is null)),
  check (start_time <> end_time)
);
create index if not exists client_blocks_client on public.client_blocks (client_id);

-- 4. Homework. days is a bitmask, Monday = 1, Tuesday = 2 ... Sunday = 64 (127 = every day).
create table if not exists public.assignments (
  id           bigint generated always as identity primary key,
  client_id    uuid not null references public.coach_clients (user_id) on delete cascade,
  kind         text not null check (kind in ('workout', 'habit', 'mobility', 'nutrition')),
  title        text not null check (length(title) between 1 and 80),
  detail       text check (length(detail) <= 2000),
  target_value numeric check (target_value > 0 and target_value < 100000),
  target_unit  text check (target_unit in ('reps', 'rounds', 'sets', 'minutes', 'seconds', 'steps', 'glasses', 'servings', 'grams', 'miles')),
  days         smallint not null default 127 check (days between 1 and 127),
  starts_on    date not null default current_date,
  ends_on      date,
  time_hint    time,
  needs_upload boolean not null default false,
  active       boolean not null default true,
  created_by   uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on),
  check ((target_value is null) = (target_unit is null))
);
create index if not exists assignments_client on public.assignments (client_id) where active;

-- 5. Check-offs: one row per assignment per day.
create table if not exists public.assignment_logs (
  id            bigint generated always as identity primary key,
  assignment_id bigint not null references public.assignments (id) on delete cascade,
  client_id     uuid not null references public.coach_clients (user_id) on delete cascade default auth.uid(),
  on_date       date not null,
  done          boolean not null default true,
  value         numeric check (value >= 0 and value < 100000),
  note          text check (length(note) <= 500),
  logged_at     timestamptz not null default now(),
  unique (assignment_id, on_date)
);
create index if not exists assignment_logs_client_date on public.assignment_logs (client_id, on_date);

-- A log must belong to the same client as its assignment.
create or replace function public.assignment_logs_match() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.assignments a where a.id = new.assignment_id and a.client_id = new.client_id) then
    raise exception 'assignment does not belong to this client';
  end if;
  new.logged_at := now();
  return new;
end $$;
drop trigger if exists assignment_logs_match on public.assignment_logs;
create trigger assignment_logs_match before insert or update on public.assignment_logs
  for each row execute function public.assignment_logs_match();

-- 6. Uploads (form-check videos, photos, food logs). The file lives in the private bucket coach-uploads at
-- <client uuid>/<file>; this row is the record and holds the coach's feedback.
create table if not exists public.submissions (
  id            bigint generated always as identity primary key,
  client_id     uuid not null references public.coach_clients (user_id) on delete cascade default auth.uid(),
  assignment_id bigint references public.assignments (id) on delete set null,
  kind          text not null check (kind in ('video', 'photo', 'food', 'other')),
  storage_path  text not null unique check (length(storage_path) <= 300),
  bytes         integer check (bytes > 0 and bytes <= 104857600),
  mime          text check (mime ~ '^(image|video)/[a-z0-9.+-]+$'),
  note          text check (length(note) <= 500),
  feedback      text check (length(feedback) <= 2000),
  feedback_at   timestamptz,
  created_at    timestamptz not null default now(),
  check (split_part(storage_path, '/', 1) = client_id::text)
);
create index if not exists submissions_client on public.submissions (client_id, created_at desc);

create or replace function public.submissions_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.assignment_id is not null and not exists (
    select 1 from public.assignments a where a.id = new.assignment_id and a.client_id = new.client_id) then
    raise exception 'assignment does not belong to this client';
  end if;
  if tg_op = 'UPDATE' and new.feedback is distinct from old.feedback then
    new.feedback_at := case when new.feedback is null then null else now() end;
    new.feedback_seen_at := null;
  end if;
  return new;
end $$;
drop trigger if exists submissions_guard on public.submissions;
create trigger submissions_guard before insert or update on public.submissions
  for each row execute function public.submissions_guard();

-- 7. Row level security ------------------------------------------------------------------------------------------
alter table public.coach_invites   enable row level security;
alter table public.coach_staff     enable row level security;
alter table public.coach_clients   enable row level security;
alter table public.client_profiles enable row level security;
alter table public.client_blocks   enable row level security;
alter table public.assignments     enable row level security;
alter table public.assignment_logs enable row level security;
alter table public.submissions     enable row level security;

revoke all on public.coach_invites, public.coach_staff, public.coach_clients, public.client_profiles,
  public.client_blocks, public.assignments, public.assignment_logs, public.submissions from anon, authenticated;

-- The coach: everything.
grant select, insert, update, delete on public.coach_invites, public.coach_clients, public.client_profiles,
  public.client_blocks, public.assignments, public.assignment_logs, public.submissions to authenticated;
grant select on public.coach_staff to authenticated;

drop policy if exists coach_all on public.coach_invites;
create policy coach_all on public.coach_invites   for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists coach_read on public.coach_staff;
create policy coach_read on public.coach_staff    for select to authenticated using (public.is_coach());
drop policy if exists coach_all on public.coach_clients;
create policy coach_all on public.coach_clients   for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists coach_all on public.client_profiles;
create policy coach_all on public.client_profiles for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists coach_all on public.client_blocks;
create policy coach_all on public.client_blocks   for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists coach_all on public.assignments;
create policy coach_all on public.assignments     for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists coach_all on public.assignment_logs;
create policy coach_all on public.assignment_logs for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists coach_all on public.submissions;
create policy coach_all on public.submissions     for all to authenticated using (public.is_coach()) with check (public.is_coach());

-- A client: their own rows only. Ended clients keep read access to their history but can no longer write.
drop policy if exists client_read on public.coach_clients;
create policy client_read on public.coach_clients for select to authenticated using (user_id = auth.uid());

drop policy if exists client_read on public.client_profiles;
create policy client_read on public.client_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists client_update on public.client_profiles;
create policy client_update on public.client_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.coach_is_active_client());

drop policy if exists client_own on public.client_blocks;
create policy client_own on public.client_blocks for select to authenticated using (client_id = auth.uid());
drop policy if exists client_write on public.client_blocks;
create policy client_write on public.client_blocks for insert to authenticated
  with check (client_id = auth.uid() and public.coach_is_active_client());
drop policy if exists client_change on public.client_blocks;
create policy client_change on public.client_blocks for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid() and public.coach_is_active_client());
drop policy if exists client_remove on public.client_blocks;
create policy client_remove on public.client_blocks for delete to authenticated
  using (client_id = auth.uid() and public.coach_is_active_client());

drop policy if exists client_read on public.assignments;
create policy client_read on public.assignments for select to authenticated using (client_id = auth.uid());

drop policy if exists client_own on public.assignment_logs;
create policy client_own on public.assignment_logs for select to authenticated using (client_id = auth.uid());
drop policy if exists client_write on public.assignment_logs;
create policy client_write on public.assignment_logs for insert to authenticated
  with check (client_id = auth.uid() and public.coach_is_active_client()
              and on_date between current_date - 14 and current_date + 1);
drop policy if exists client_change on public.assignment_logs;
create policy client_change on public.assignment_logs for update to authenticated
  using (client_id = auth.uid())
  with check (client_id = auth.uid() and public.coach_is_active_client()
              and on_date between current_date - 14 and current_date + 1);
drop policy if exists client_remove on public.assignment_logs;
create policy client_remove on public.assignment_logs for delete to authenticated
  using (client_id = auth.uid() and on_date >= current_date - 14);

drop policy if exists client_own on public.submissions;
create policy client_own on public.submissions for select to authenticated using (client_id = auth.uid());
drop policy if exists client_write on public.submissions;
create policy client_write on public.submissions for insert to authenticated
  with check (client_id = auth.uid() and public.coach_is_active_client() and feedback is null);
drop policy if exists client_remove on public.submissions;
create policy client_remove on public.submissions for delete to authenticated using (client_id = auth.uid());

-- Clients may only change these columns. The coach writes the rest through the coach_all policies, and
-- column grants are per role, so the coach's feedback goes through coach_feedback() below.
revoke update on public.client_profiles, public.client_blocks, public.assignment_logs, public.submissions,
  public.coach_clients, public.assignments, public.coach_invites from authenticated;
grant update (display_name, avatar, tz, sleep_at, wake_at) on public.client_profiles to authenticated;
grant update (kind, weekday, on_date, start_time, end_time, note) on public.client_blocks to authenticated;
grant update (done, value, note) on public.assignment_logs to authenticated;
grant update (status, started_on, ended_on) on public.coach_clients to authenticated;
grant update (kind, title, detail, target_value, target_unit, days, starts_on, ends_on, time_hint, needs_upload, active)
  on public.assignments to authenticated;
grant update (role, display_name) on public.coach_invites to authenticated;

create or replace function public.coach_feedback(p_submission bigint, p_feedback text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_coach() then raise exception 'coach only'; end if;
  update public.submissions set feedback = nullif(btrim(p_feedback), '') where id = p_submission;
  if not found then raise exception 'no such submission'; end if;
end $$;
revoke all on function public.coach_feedback(bigint, text) from public;
grant execute on function public.coach_feedback(bigint, text) to authenticated;

-- 8. Invite-only sign-up -----------------------------------------------------------------------------------------
-- Auth hook: refuses to create an account for any email that is not invited.
create or replace function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e text := lower(coalesce(event #>> '{user,email}', ''));
begin
  if exists (select 1 from public.coach_invites where email = e) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'This sign-in is for invited coaching clients. Ask Nathan for an invite.'));
end $$;
revoke all on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
grant select on public.coach_invites to supabase_auth_admin;

-- When an invited person's account is created, link it: a coach becomes staff, a client gets a record and a profile.
create or replace function public.coach_link_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.coach_invites;
begin
  select * into inv from public.coach_invites where email = lower(new.email);
  if not found then return new; end if;
  if inv.role = 'coach' then
    insert into public.coach_staff (user_id) values (new.id) on conflict do nothing;
  else
    insert into public.coach_clients (user_id) values (new.id) on conflict do nothing;
    insert into public.client_profiles (user_id, display_name)
      values (new.id, coalesce(inv.display_name, 'New client')) on conflict do nothing;
  end if;
  update public.coach_invites set accepted_at = now(), user_id = new.id where email = inv.email;
  return new;
end $$;
revoke all on function public.coach_link_new_user() from public, anon, authenticated;
drop trigger if exists coach_link_new_user on auth.users;
create trigger coach_link_new_user after insert on auth.users
  for each row execute function public.coach_link_new_user();

-- 9. File storage: private bucket, 100 MB a file, images and video only. Folder = the client's uuid.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('coach-uploads', 'coach-uploads', false, 104857600,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists coach_uploads_client_read on storage.objects;
create policy coach_uploads_client_read on storage.objects for select to authenticated
  using (bucket_id = 'coach-uploads' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists coach_uploads_client_write on storage.objects;
create policy coach_uploads_client_write on storage.objects for insert to authenticated
  with check (bucket_id = 'coach-uploads' and (storage.foldername(name))[1] = auth.uid()::text
              and public.coach_is_active_client());
drop policy if exists coach_uploads_client_remove on storage.objects;
create policy coach_uploads_client_remove on storage.objects for delete to authenticated
  using (bucket_id = 'coach-uploads' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists coach_uploads_coach_read on storage.objects;
create policy coach_uploads_coach_read on storage.objects for select to authenticated
  using (bucket_id = 'coach-uploads' and public.is_coach());

-- 10. Sessions with the coach (what the "Next with Nathan" countdown reads). Only the coach writes them.
create table if not exists public.sessions (
  id         bigint generated always as identity primary key,
  client_id  uuid not null references public.coach_clients (user_id) on delete cascade,
  starts_at  timestamptz not null,
  minutes    smallint not null default 60 check (minutes between 15 and 240),
  kind       text not null default 'Training' check (length(kind) between 1 and 40),
  place      text check (length(place) <= 60),
  status     text not null default 'booked' check (status in ('booked', 'done', 'cancelled')),
  note       text check (length(note) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists sessions_client_time on public.sessions (client_id, starts_at);

-- 11. Daily check-in: how the client feels and what is sore (1 = a bit, 2 = very). One row a day.
create table if not exists public.daily_checkins (
  client_id uuid not null references public.coach_clients (user_id) on delete cascade default auth.uid(),
  on_date   date not null,
  feel      text check (feel in ('drained', 'sore', 'okay', 'good', 'great')),
  sore      jsonb not null default '{}'::jsonb
            check (jsonb_typeof(sore) = 'object'
                   and sore - array['shoulders', 'chest', 'arms', 'core', 'hips', 'quads', 'calves'] = '{}'::jsonb
                   and not jsonb_path_exists(sore, '$.* ? (@ != 1 && @ != 2)')),
  primary key (client_id, on_date)
);

-- 12. Messages: one thread per client, between that client and the coach.
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  client_id  uuid not null references public.coach_clients (user_id) on delete cascade default auth.uid(),
  from_coach boolean not null default false,
  body       text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index if not exists messages_thread on public.messages (client_id, created_at desc);

alter table public.sessions       enable row level security;
alter table public.daily_checkins enable row level security;
alter table public.messages       enable row level security;
revoke all on public.sessions, public.daily_checkins, public.messages from anon, authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, delete on public.daily_checkins, public.messages to authenticated;
grant update (feel, sore) on public.daily_checkins to authenticated;

drop policy if exists coach_all on public.sessions;
create policy coach_all on public.sessions for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists client_read on public.sessions;
create policy client_read on public.sessions for select to authenticated using (client_id = auth.uid());

drop policy if exists coach_all on public.daily_checkins;
create policy coach_all on public.daily_checkins for all to authenticated using (public.is_coach()) with check (public.is_coach());
drop policy if exists client_own on public.daily_checkins;
create policy client_own on public.daily_checkins for select to authenticated using (client_id = auth.uid());
drop policy if exists client_write on public.daily_checkins;
create policy client_write on public.daily_checkins for insert to authenticated
  with check (client_id = auth.uid() and public.coach_is_active_client() and on_date between current_date - 1 and current_date + 1);
drop policy if exists client_change on public.daily_checkins;
create policy client_change on public.daily_checkins for update to authenticated
  using (client_id = auth.uid())
  with check (client_id = auth.uid() and public.coach_is_active_client() and on_date between current_date - 1 and current_date + 1);

drop policy if exists coach_read on public.messages;
create policy coach_read on public.messages for select to authenticated using (public.is_coach());
drop policy if exists coach_send on public.messages;
create policy coach_send on public.messages for insert to authenticated with check (public.is_coach() and from_coach);
drop policy if exists coach_remove on public.messages;
create policy coach_remove on public.messages for delete to authenticated using (public.is_coach());
drop policy if exists client_read on public.messages;
create policy client_read on public.messages for select to authenticated using (client_id = auth.uid());
drop policy if exists client_send on public.messages;
create policy client_send on public.messages for insert to authenticated
  with check (client_id = auth.uid() and not from_coach and read_at is null and public.coach_is_active_client());

-- Marks the other side's messages as read. A client marks the coach's; the coach names the client.
create or replace function public.messages_mark_read(p_client uuid default null) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if public.is_coach() then
    if p_client is null then raise exception 'name the client'; end if;
    update public.messages set read_at = now() where client_id = p_client and not from_coach and read_at is null;
  else
    update public.messages set read_at = now() where client_id = auth.uid() and from_coach and read_at is null;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.messages_mark_read(uuid) from public;
grant execute on function public.messages_mark_read(uuid) to authenticated;

-- 13. Small additions the screens need: a daily reminder time, "Got it" on feedback, high fives in the thread.
alter table public.client_profiles add column if not exists remind_at time;
grant update (remind_at) on public.client_profiles to authenticated;
alter table public.submissions add column if not exists feedback_seen_at timestamptz;
alter table public.messages add column if not exists kind text not null default 'text' check (kind in ('text', 'highfive'));

create or replace function public.submission_ack(p_submission bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.submissions set feedback_seen_at = now()
   where id = p_submission and client_id = auth.uid() and feedback is not null and feedback_seen_at is null;
end $$;
revoke all on function public.submission_ack(bigint) from public;
grant execute on function public.submission_ack(bigint) to authenticated;


-- 14. Review fixes (Ross, 2026-12-22) and two research items, folded in before this file was ever applied.
-- Effort (0 to 10, one tap after a session) and a client-set pause (sick, hurt, travel, busy): while paused_until is
-- today or later the streak holds and homework hides. Both are read by the screens; neither is a health claim.
-- Dates: the database clock is UTC, so the data layer always sends starts_on / started_on as the client's local date.
alter table public.assignment_logs add column if not exists effort smallint check (effort between 0 and 10);
grant update (effort) on public.assignment_logs to authenticated;
alter table public.client_profiles add column if not exists paused_until date;
alter table public.client_profiles add column if not exists pause_reason text check (pause_reason in ('sick', 'hurt', 'travel', 'busy'));
grant update (paused_until, pause_reason) on public.client_profiles to authenticated;
alter table public.sessions drop constraint if exists sessions_status_check;
alter table public.sessions add constraint sessions_status_check check (status in ('booked', 'done', 'cancelled', 'no_show'));

-- R1. Close the default-privilege gap and let the auth role reach the schema.
revoke execute on function public.is_coach(), public.coach_is_active_client(),
  public.coach_feedback(bigint, text), public.messages_mark_read(uuid), public.submission_ack(bigint) from anon;
grant usage on schema public to supabase_auth_admin;

-- R2. Profiles: a bad time zone must never be stored; updated_at must move.
create or replace function public.client_profiles_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.tz) then
    raise exception 'unknown time zone' using errcode = '22023';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists client_profiles_guard on public.client_profiles;
create trigger client_profiles_guard before insert or update on public.client_profiles
  for each row execute function public.client_profiles_guard();

-- R3. Rows a client inserts get the server's clock, whatever the client sent.
create or replace function public.coach_stamp_created() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at := now();
  return new;
end $$;
drop trigger if exists coach_stamp_created on public.client_blocks;
create trigger coach_stamp_created before insert on public.client_blocks
  for each row execute function public.coach_stamp_created();

-- R4. Check-offs: only on a day the homework is due, and an ended client cannot delete.
create or replace function public.assignment_logs_match() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.assignments;
begin
  select * into a from public.assignments x where x.id = new.assignment_id and x.client_id = new.client_id;
  if not found then raise exception 'assignment does not belong to this client'; end if;
  if tg_op = 'INSERT' and (select auth.uid()) is not null and not public.is_coach() and (
       not a.active or new.on_date < a.starts_on or (a.ends_on is not null and new.on_date > a.ends_on)
       or (a.days & (1 << (extract(isodow from new.on_date)::int - 1))) = 0) then
    raise exception 'not due that day' using errcode = '22023';
  end if;
  new.logged_at := now();
  return new;
end $$;
drop policy if exists client_remove on public.assignment_logs;
create policy client_remove on public.assignment_logs for delete to authenticated
  using (client_id = (select auth.uid()) and (select public.coach_is_active_client()) and on_date >= current_date - 14);

-- R5. One call to check off, safe to repeat. PostgREST upsert cannot be used here (column grants).
create or replace function public.log_checkoff(p_assignment bigint, p_on_date date, p_done boolean default true,
                                               p_value numeric default null, p_note text default null,
                                               p_effort smallint default null)
returns public.assignment_logs language sql security invoker set search_path = '' as $$
  insert into public.assignment_logs (assignment_id, client_id, on_date, done, value, note, effort)
  select a.id, a.client_id, p_on_date, p_done, p_value, p_note, p_effort from public.assignments a where a.id = p_assignment
  on conflict (assignment_id, on_date) do update
    set done = excluded.done, value = excluded.value, note = coalesce(excluded.note, public.assignment_logs.note),
        effort = coalesce(excluded.effort, public.assignment_logs.effort)
  returning *;
$$;
revoke all on function public.log_checkoff(bigint, date, boolean, numeric, text, smallint) from public, anon;
grant execute on function public.log_checkoff(bigint, date, boolean, numeric, text, smallint) to authenticated;

-- R6. Daily check-in: strict soreness values, a timestamp, and one repeatable call.
alter table public.daily_checkins drop constraint if exists daily_checkins_sore_check;
alter table public.daily_checkins add constraint daily_checkins_sore_check check (
  jsonb_typeof(sore) = 'object'
  and sore - array['shoulders', 'chest', 'arms', 'core', 'hips', 'quads', 'calves'] = '{}'::jsonb
  and not jsonb_path_exists(sore, 'strict $.* ? (@.type() != "number" || (@ != 1 && @ != 2))'));
alter table public.daily_checkins add column if not exists updated_at timestamptz not null default now();

create or replace function public.checkin_set(p_on_date date, p_feel text default null, p_sore jsonb default null)
returns public.daily_checkins language sql security invoker set search_path = '' as $$
  insert into public.daily_checkins (client_id, on_date, feel, sore)
  values ((select auth.uid()), p_on_date, p_feel, coalesce(p_sore, '{}'::jsonb))
  on conflict (client_id, on_date) do update
    set feel = coalesce(excluded.feel, public.daily_checkins.feel),
        sore = case when p_sore is null then public.daily_checkins.sore else excluded.sore end
  returning *;
$$;
revoke all on function public.checkin_set(date, text, jsonb) from public, anon;
grant execute on function public.checkin_set(date, text, jsonb) to authenticated;

-- R7. Messages: the server sets the time, repeats are ignored, and a client cannot flood.
-- Who sent it stays enforced by the existing coach_send and client_send policies.
alter table public.messages add column if not exists client_key uuid not null default gen_random_uuid();
create unique index if not exists messages_client_key on public.messages (client_id, client_key);
create index if not exists messages_unread on public.messages (client_id) where read_at is null;

create or replace function public.messages_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.created_at := now();
  new.read_at := null;
  if not new.from_coach and (select count(*) from public.messages m
       where m.client_id = new.client_id and not m.from_coach and m.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'too many messages, try again in a while' using errcode = '53400';
  end if;
  return new;
end $$;
drop trigger if exists messages_guard on public.messages;
create trigger messages_guard before insert on public.messages
  for each row execute function public.messages_guard();

-- R8. Uploads: server clock, no fake feedback time, new feedback is unread again, a daily cap, a tombstone.
alter table public.submissions add column if not exists file_deleted_at timestamptz;
create index if not exists submissions_assignment on public.submissions (assignment_id) where assignment_id is not null;
create index if not exists submissions_waiting on public.submissions (created_at) where feedback is null;

create or replace function public.submissions_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.assignment_id is not null and not exists (
    select 1 from public.assignments a where a.id = new.assignment_id and a.client_id = new.client_id) then
    raise exception 'assignment does not belong to this client';
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.feedback_at := null;
    new.feedback_seen_at := null;
    new.file_deleted_at := null;
    if (select auth.uid()) is not null and not public.is_coach() and (select count(*) from public.submissions s
         where s.client_id = new.client_id and s.created_at > now() - interval '24 hours') >= 20 then
      raise exception 'upload limit reached for today' using errcode = '53400';
    end if;
  elsif new.feedback is distinct from old.feedback then
    new.feedback_at := case when new.feedback is null then null else now() end;
    new.feedback_seen_at := null;
  end if;
  return new;
end $$;

create or replace function public.coach_upload_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 20 from storage.objects o
  where o.bucket_id = 'coach-uploads' and (storage.foldername(o.name))[1] = (select auth.uid())::text
    and o.created_at > now() - interval '24 hours';
$$;
revoke all on function public.coach_upload_ok() from public, anon;
grant execute on function public.coach_upload_ok() to authenticated;
drop policy if exists coach_uploads_client_write on storage.objects;
create policy coach_uploads_client_write on storage.objects for insert to authenticated
  with check (bucket_id = 'coach-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text
              and (select public.coach_is_active_client()) and (select public.coach_upload_ok()));

-- R9. Who am I. The page asks this once after sign-in and never trusts its own guess.
create or replace function public.portal_whoami() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'user_id', (select auth.uid()),
    'role', case when (select public.is_coach()) then 'coach'
                 when c.user_id is not null then 'client' else 'none' end,
    'status', c.status, 'started_on', c.started_on)
  from (select 1) one left join public.coach_clients c on c.user_id = (select auth.uid());
$$;
revoke all on function public.portal_whoami() from public, anon;
grant execute on function public.portal_whoami() to authenticated;

-- R12. An invite can be withdrawn, and an account that already exists can be linked.
alter table public.coach_invites add column if not exists revoked_at timestamptz;
grant update (revoked_at) on public.coach_invites to authenticated;
create or replace function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := lower(coalesce(event #>> '{user,email}', ''));
begin
  if exists (select 1 from public.coach_invites where email = e and revoked_at is null) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'This sign-in is for invited coaching clients. Ask Nathan for an invite.'));
end $$;

-- R13. Live updates for the two things that should feel instant. Guarded so plain Postgres can run it.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
      alter publication supabase_realtime add table public.messages;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'submissions') then
      alter publication supabase_realtime add table public.submissions;
    end if;
  end if;
end $$;

-- R14. Only a code sign-in may create a portal account. If someone calls the password sign-up endpoint with an invited
-- address before its owner has signed in, refuse it, so nobody can pre-set a password on a client's account.
create or replace function public.coach_link_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.coach_invites;
begin
  select * into inv from public.coach_invites where email = lower(new.email) and revoked_at is null;
  if not found then return new; end if;
  if coalesce(to_jsonb(new) ->> 'encrypted_password', '') <> '' then
    raise exception 'Sign in with the emailed code.' using errcode = '22023';
  end if;
  if inv.role = 'coach' then
    insert into public.coach_staff (user_id) values (new.id) on conflict do nothing;
  else
    insert into public.coach_clients (user_id) values (new.id) on conflict do nothing;
    insert into public.client_profiles (user_id, display_name)
      values (new.id, coalesce(inv.display_name, 'New client')) on conflict do nothing;
  end if;
  update public.coach_invites set accepted_at = now(), user_id = new.id where email = inv.email;
  return new;
end $$;
revoke all on function public.coach_link_new_user() from public, anon, authenticated;
