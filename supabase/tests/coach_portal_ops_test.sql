-- Tests for 20261222170000_coach_portal_ops.sql. Run with tools/test-coach-db.sh, after coach_portal_test.sql, in the
-- same throwaway database. Every check prints "ok" or "FAIL". Made-up people only.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

create or replace function pg_temp.check(name text, passed boolean) returns text language sql as $$
  select case when coalesce(passed, false) then 'ok   ' else 'FAIL ' end || name;
$$;
create or replace function pg_temp.refused(sql text) returns boolean language plpgsql as $$
begin
  execute sql;
  return false;
exception when others then
  return true;
end $$;
grant execute on function pg_temp.refused(text) to anon, authenticated, service_role;
grant execute on function pg_temp.check(text, boolean) to anon, authenticated, service_role;

-- People: a coach of our own and six clients. Ids end in the first letters of their names.
insert into public.coach_invites (email, role, display_name) values
  ('ops-coach@example.test', 'coach', 'Ops Coach'),
  ('hana@example.test', 'client', 'Hana'), ('nia@example.test', 'client', 'Nia'),
  ('lou@example.test', 'client', 'Lou'),   ('eve@example.test', 'client', 'Eve'),
  ('paz@example.test', 'client', 'Paz'),   ('quinn@example.test', 'client', 'Quinn');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000c0ac2', 'ops-coach@example.test'),
  ('00000000-0000-0000-0000-00000000aa01', 'hana@example.test'),
  ('00000000-0000-0000-0000-00000000aa02', 'nia@example.test'),
  ('00000000-0000-0000-0000-00000000aa03', 'lou@example.test'),
  ('00000000-0000-0000-0000-00000000aa04', 'eve@example.test'),
  ('00000000-0000-0000-0000-00000000aa05', 'paz@example.test'),
  ('00000000-0000-0000-0000-00000000aa06', 'quinn@example.test');
\set coach '00000000-0000-0000-0000-0000000c0ac2'
\set hana  '00000000-0000-0000-0000-00000000aa01'
\set nia   '00000000-0000-0000-0000-00000000aa02'
\set lou   '00000000-0000-0000-0000-00000000aa03'
\set eve   '00000000-0000-0000-0000-00000000aa04'
\set paz   '00000000-0000-0000-0000-00000000aa05'
\set quinn '00000000-0000-0000-0000-00000000aa06'

-- Set-up runs as the database owner with the coach's identity, the way the coach console would write these rows.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0ac2"}', false);
-- Leftovers from the base tests must not get reminders in ours.
update public.client_profiles set remind_at = null;
update public.client_profiles set tz = 'Pacific/Honolulu'    where user_id = :'hana';
update public.client_profiles set tz = 'America/New_York'    where user_id = :'nia';
update public.client_profiles set tz = 'America/Los_Angeles' where user_id in (:'lou', :'eve', :'paz', :'quinn');
update public.coach_clients set status = 'ended', ended_on = current_date where user_id = :'eve';
update public.coach_clients set status = 'paused' where user_id = :'paz';

-- Homework. The test week is Monday 2026-06-01 to Sunday 2026-06-07.
insert into public.assignments (client_id, kind, title, days, starts_on, ends_on, active, time_hint) values
  (:'hana', 'workout',  'Bag rounds',      21,  '2026-05-01', null,         true,  '18:00'),  -- Mon Wed Fri: 3
  (:'hana', 'habit',    '10 push-ups',     127, '2026-05-01', null,         true,  '07:00'),  -- every day: 7
  (:'hana', 'mobility', 'Hip flow',        127, '2026-06-04', null,         true,  null),     -- started Thursday: 4
  (:'hana', 'habit',    'Water',           127, '2026-05-01', '2026-06-02', true,  null),     -- ended Tuesday: 2
  (:'hana', 'habit',    'Archived walk',   127, '2026-05-01', null,         false, null),     -- not active: 0
  (:'nia',  'habit',    'Evening stretch', 127, '2026-05-01', null,         true,  null);
create temp table hw as select title, id from public.assignments
  where client_id in ('00000000-0000-0000-0000-00000000aa01', '00000000-0000-0000-0000-00000000aa02');
grant select on hw to authenticated;

insert into public.assignment_logs (assignment_id, client_id, on_date, done) values
  ((select id from hw where title = 'Bag rounds'),  :'hana', '2026-06-01', true),
  ((select id from hw where title = 'Bag rounds'),  :'hana', '2026-06-03', false),  -- opened, not done
  ((select id from hw where title = 'Bag rounds'),  :'hana', '2026-06-02', true),   -- a Tuesday: not a due day
  ((select id from hw where title = '10 push-ups'), :'hana', '2026-05-31', true),   -- the week before
  ((select id from hw where title = '10 push-ups'), :'hana', '2026-06-01', true),
  ((select id from hw where title = '10 push-ups'), :'hana', '2026-06-02', true),
  ((select id from hw where title = '10 push-ups'), :'hana', '2026-06-03', true),
  ((select id from hw where title = 'Hip flow'),    :'hana', '2026-06-04', true),
  ((select id from hw where title = 'Evening stretch'), :'nia', '2026-06-07', true),
  ((select id from hw where title = 'Evening stretch'), :'nia', '2026-06-08', true);

-- Messages: Hana wrote three (one read), the coach wrote one she has not read. Uploads: two waiting, one answered.
insert into public.messages (client_id, from_coach, body) values
  (:'hana', false, 'one'), (:'hana', false, 'two'), (:'hana', false, 'three'), (:'hana', true, 'from coach');
update public.messages set read_at = now() where client_id = :'hana' and body = 'three';
insert into public.submissions (client_id, kind, storage_path) values
  (:'hana', 'video', '00000000-0000-0000-0000-00000000aa01/a.mp4'),
  (:'hana', 'photo', '00000000-0000-0000-0000-00000000aa01/b.jpg'),
  (:'hana', 'photo', '00000000-0000-0000-0000-00000000aa01/c.jpg');
update public.submissions set feedback = 'Nice hips' where storage_path like '%aa01/c.jpg';
insert into public.daily_checkins (client_id, on_date, feel, sore) values
  (:'hana', '2026-06-07', 'good', '{"quads":2}'), (:'hana', '2026-06-08', 'drained', '{}');

-- ===== coach_roster =====
-- 2026-06-08 05:00 UTC is Sunday 19:00 in Honolulu (week of June 1) and Monday 01:00 in New York (week of June 8).
set role authenticated;
select pg_temp.check('roster: the coach can call it', not pg_temp.refused('select * from public.coach_roster()'));
create temp table r as select * from public.coach_roster('2026-06-08 05:00+00');
select pg_temp.check('roster: one row per client, ended and paused included',
  (select count(*) from r) = (select count(*) from public.coach_clients) and (select count(*) from r where user_id = :'eve') = 1);
select pg_temp.check('roster: name, avatar, status and start date come through',
  (select display_name = 'Hana' and avatar = 'otter' and status = 'active' and started_on is not null from r where user_id = :'hana'));
select pg_temp.check('roster: Hana is still on Sunday June 7, week starting Monday June 1',
  (select today = '2026-06-07' and week_start = '2026-06-01' from r where user_id = :'hana'));
select pg_temp.check('roster: Nia is already on Monday June 8, a new week',
  (select today = '2026-06-08' and week_start = '2026-06-08' from r where user_id = :'nia'));
select pg_temp.check('roster: Hana week_due is 16 (3 Mon/Wed/Fri + 7 daily + 4 started Thursday + 2 ended Tuesday + 0 archived)',
  (select week_due from r where user_id = :'hana') = 16);
select pg_temp.check('roster: Hana week_done is 5 (not-done, off-day and last-week check-offs do not count)',
  (select week_done from r where user_id = :'hana') = 5);
select pg_temp.check('roster: Hana week_pct is 31', (select week_pct from r where user_id = :'hana') = 31);
select pg_temp.check('roster: on Sunday everything due is due to date',
  (select due_to_date from r where user_id = :'hana') = 16);
select pg_temp.check('roster: Nia new week is 7 due, 1 due so far, 1 done, 14 percent',
  (select week_due = 7 and due_to_date = 1 and week_done = 1 and week_pct = 14 from r where user_id = :'nia'));
select pg_temp.check('roster: two hours earlier Nia is still in last week with Sunday done',
  (select today = '2026-06-07' and week_start = '2026-06-01' and week_due = 7 and week_done = 1
     from public.coach_roster('2026-06-08 03:00+00') where user_id = :'nia'));
select pg_temp.check('roster: on Wednesday in Honolulu 7 of Hana''s 16 are due so far',
  (select today = '2026-06-03' and week_due = 16 and due_to_date = 7
     from public.coach_roster('2026-06-04 02:00+00') where user_id = :'hana'));
select pg_temp.check('roster: a client with no homework is 0 due, 0 done, 0 percent',
  (select week_due = 0 and week_done = 0 and week_pct = 0 from r where user_id = :'lou'));
select pg_temp.check('roster: unread counts the client''s unread messages only (2)',
  (select unread from r where user_id = :'hana') = 2 and (select unread from r where user_id = :'nia') = 0);
select pg_temp.check('roster: waiting counts uploads with no feedback (2)',
  (select waiting from r where user_id = :'hana') = 2 and (select waiting from r where user_id = :'nia') = 0);
select pg_temp.check('roster: check-in is the one for the client''s own today',
  (select feel = 'good' and sore = '{"quads":2}'::jsonb from r where user_id = :'hana'));
select pg_temp.check('roster: no check-in today reads as null',
  (select feel is null and sore is null from r where user_id = :'nia'));
select pg_temp.check('roster: ended clients sort last',
  (select user_id from public.coach_roster('2026-06-08 05:00+00') t where status = 'ended' limit 1) is not null
  and (select bool_and(status = 'ended') from (select status, row_number() over () as i, count(*) over () as n
        from public.coach_roster('2026-06-08 05:00+00')) t
        where i > n - (select count(*) from public.coach_clients where status = 'ended')));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aa01"}', false);
select pg_temp.check('roster: refused for a client', pg_temp.refused('select * from public.coach_roster()'));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', false);
select pg_temp.check('roster: refused for a signed-in stranger', pg_temp.refused('select * from public.coach_roster()'));
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select pg_temp.check('roster: refused for anon', pg_temp.refused('select * from public.coach_roster()'));
select pg_temp.check('client_today: refused for anon', pg_temp.refused('select * from public.client_today()'));
reset role;

-- A pause the client set shows on the roster only while it runs.
update public.client_profiles set paused_until = '2026-06-09', pause_reason = 'travel' where user_id = :'nia';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0ac2"}', false);
select pg_temp.check('roster: a running pause shows with its reason',
  (select paused_until = '2026-06-09' and pause_reason = 'travel' from public.coach_roster('2026-06-08 05:00+00') where user_id = :'nia'));
select pg_temp.check('roster: a pause that is over does not show',
  (select paused_until is null and pause_reason is null from public.coach_roster('2026-06-12 05:00+00') where user_id = :'nia'));
reset role;
update public.client_profiles set paused_until = null, pause_reason = null where user_id = :'nia';

-- ===== client_today =====
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aa01"}', false);
create temp table t_hana as select * from public.client_today('2026-06-03');
select pg_temp.check('today: Hana on Wednesday gets the two things due (not started, ended and archived left out)',
  (select array_agg(title order by title) from t_hana) = array['10 push-ups', 'Bag rounds']);
select pg_temp.check('today: ordered by time of day', (select title from t_hana limit 1) = '10 push-ups');
select pg_temp.check('today: done comes joined (push-ups done, bag rounds not)',
  (select done from t_hana where title = '10 push-ups') and not (select done from t_hana where title = 'Bag rounds'));
select pg_temp.check('today: Tuesday leaves out the Mon/Wed/Fri workout even though a check-off exists',
  (select array_agg(title order by title) from public.client_today('2026-06-02')) = array['10 push-ups', 'Water']);
select pg_temp.check('today: with no date it is the caller''s own today (Honolulu)',
  (select count(*) > 0 and bool_and(on_date = (now() at time zone 'Pacific/Honolulu')::date) from public.client_today()));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aa02"}', false);
select pg_temp.check('today: Nia gets only her own row',
  (select array_agg(title) from public.client_today('2026-06-03')) = array['Evening stretch']);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0ac2"}', false);
select pg_temp.check('today: the coach gets nothing from it', (select count(*) from public.client_today('2026-06-03')) = 0);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', false);
select pg_temp.check('today: a stranger gets nothing', (select count(*) from public.client_today('2026-06-03')) = 0);
reset role;

-- ===== coach_tz =====
select pg_temp.check('tz: a real zone is kept', public.coach_tz('Pacific/Honolulu') = 'Pacific/Honolulu');
select pg_temp.check('tz: junk, empty and null fall back to Pacific',
  public.coach_tz('Not/AZone') = 'America/Los_Angeles' and public.coach_tz('') = 'America/Los_Angeles'
  and public.coach_tz(null) = 'America/Los_Angeles');

-- ===== coach_digest_due =====
-- Lou (Los Angeles, 07:00), Hana (Honolulu, 20:00), Nia (New York, 06:30), Eve ended, Paz paused, Quinn has no time set.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0ac2"}', false);
insert into public.assignments (client_id, kind, title, days, starts_on, time_hint) values
  (:'lou',   'habit',  '10 push-ups', 127, '2026-01-01', '07:00'),
  (:'lou',   'workout', 'Bag rounds', 127, '2026-01-01', '18:00'),
  (:'lou',   'habit',  'Water',       127, '2026-01-01', null),
  (:'eve',   'habit',  'Eve habit',   127, '2026-01-01', null),
  (:'paz',   'habit',  'Paz habit',   127, '2026-01-01', null),
  (:'quinn', 'habit',  'Quinn habit', 127, '2026-01-01', null);
update public.client_profiles set remind_at = '07:00' where user_id in (:'lou', :'eve', :'paz');
update public.client_profiles set remind_at = '20:00' where user_id = :'hana';
update public.client_profiles set remind_at = '06:30' where user_id = :'nia';
select set_config('request.jwt.claims', '', false);

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0ac2"}', false);
select pg_temp.check('digest_due: refused for the coach', pg_temp.refused('select * from public.coach_digest_due()'));
select pg_temp.check('digest_mark: refused for the coach',
  pg_temp.refused($q$ select public.coach_digest_mark('00000000-0000-0000-0000-00000000aa03', current_date) $q$));
select pg_temp.check('uploads_expired: refused for the coach', pg_temp.refused('select * from public.coach_uploads_expired()'));
select pg_temp.check('uploads_forget: refused for the coach', pg_temp.refused($q$ select public.coach_uploads_forget(array['x']) $q$));
select pg_temp.check('cron_call: refused for the coach', pg_temp.refused($q$ select public.coach_cron_call('digest') $q$));
select pg_temp.check('digest log: the coach cannot read it', pg_temp.refused('select * from public.coach_digest_log'));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000aa01"}', false);
select pg_temp.check('digest_due: refused for a client', pg_temp.refused('select * from public.coach_digest_due()'));
select pg_temp.check('digest_mark: refused for a client',
  pg_temp.refused($q$ select public.coach_digest_mark('00000000-0000-0000-0000-00000000aa01', current_date) $q$));
select pg_temp.check('uploads_expired: refused for a client', pg_temp.refused('select * from public.coach_uploads_expired()'));
select pg_temp.check('uploads_forget: refused for a client',
  pg_temp.refused($q$ select public.coach_uploads_forget(array['00000000-0000-0000-0000-00000000aa01/a.mp4'], true) $q$));
select pg_temp.check('digest log: a client cannot read or write it',
  pg_temp.refused('select * from public.coach_digest_log')
  and pg_temp.refused($q$ insert into public.coach_digest_log (client_id, on_date) values ('00000000-0000-0000-0000-00000000aa01', current_date) $q$));
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select pg_temp.check('digest_due, mark, expired, forget, cron_call: all refused for anon',
  pg_temp.refused('select * from public.coach_digest_due()')
  and pg_temp.refused($q$ select public.coach_digest_mark('00000000-0000-0000-0000-00000000aa03', current_date) $q$)
  and pg_temp.refused('select * from public.coach_uploads_expired()')
  and pg_temp.refused($q$ select public.coach_uploads_forget(array['x']) $q$)
  and pg_temp.refused($q$ select public.coach_cron_call('digest') $q$));
reset role;

set role service_role;
select pg_temp.check('digest_due: the service role can call it', not pg_temp.refused('select * from public.coach_digest_due()'));
select pg_temp.check('digest log: even the service role has no direct access', pg_temp.refused('select * from public.coach_digest_log'));
select pg_temp.check('cron_call: not for the service role either', pg_temp.refused($q$ select public.coach_cron_call('digest') $q$));
-- Summer: 07:00 in Los Angeles is 14:00 UTC.
select pg_temp.check('digest_due: Lou is due at 07:05 his time (14:05 UTC in June)',
  (select count(*) from public.coach_digest_due('2026-06-10 14:05+00') where client_id = :'lou') = 1);
select pg_temp.check('digest_due: the window starts on the quarter hour and ends just before the next',
  (select count(*) from public.coach_digest_due('2026-06-10 14:00:00+00') where client_id = :'lou') = 1
  and (select count(*) from public.coach_digest_due('2026-06-10 14:14:59+00') where client_id = :'lou') = 1
  and (select count(*) from public.coach_digest_due('2026-06-10 13:59:59+00') where client_id = :'lou') = 0
  and (select count(*) from public.coach_digest_due('2026-06-10 14:15:00+00') where client_id = :'lou') = 0);
select pg_temp.check('digest_due: in winter the same 07:00 is 15:00 UTC, not 14:00',
  (select count(*) from public.coach_digest_due('2026-01-15 15:05+00') where client_id = :'lou') = 1
  and (select count(*) from public.coach_digest_due('2026-01-15 14:05+00') where client_id = :'lou') = 0);
select pg_temp.check('digest_due: email, name, local date and titles in Today order',
  (select email = 'lou@example.test' and display_name = 'Lou' and on_date = '2026-06-10'
          and titles = '["10 push-ups", "Bag rounds", "Water"]'::jsonb
     from public.coach_digest_due('2026-06-10 14:05+00') where client_id = :'lou'));
select pg_temp.check('digest_due: Honolulu 20:00 is 06:00 UTC the next day, and the date is the local one',
  (select on_date = '2026-06-10' from public.coach_digest_due('2026-06-11 06:10+00') where client_id = :'hana'));
select pg_temp.check('digest_due: New York 06:30 is 10:30 UTC in June and 11:30 UTC in November',
  (select count(*) from public.coach_digest_due('2026-06-10 10:31+00') where client_id = :'nia') = 1
  and (select count(*) from public.coach_digest_due('2026-11-10 11:31+00') where client_id = :'nia') = 1
  and (select count(*) from public.coach_digest_due('2026-11-10 10:31+00') where client_id = :'nia') = 0);
select pg_temp.check('digest_due: around midnight UTC nobody is due who should not be',
  (select count(*) from public.coach_digest_due('2026-06-10 23:55+00') where client_id in (:'lou', :'hana', :'nia')) = 0
  and (select count(*) from public.coach_digest_due('2026-06-11 00:05+00') where client_id in (:'lou', :'hana', :'nia')) = 0);
select pg_temp.check('digest_due: nothing for an ended client, a paused client or one with no reminder time',
  (select count(*) from generate_series(timestamptz '2026-06-10 00:00+00', '2026-06-11 23:45+00', interval '15 minutes') g,
          lateral public.coach_digest_due(g) d where d.client_id in (:'eve', :'paz', :'quinn')) = 0);
-- Every local day gets exactly one window, across both clock changes (US: March 8 and November 1, 2026).
select pg_temp.check('digest_due: one window a day for a normal week, three time zones',
  (select count(*) = 21 and count(distinct (d.client_id, d.on_date)) = 21
     from generate_series(timestamptz '2026-06-14 12:00+00', '2026-06-22 12:00+00', interval '15 minutes') g,
          lateral public.coach_digest_due(g) d
    where d.client_id in (:'lou', :'hana', :'nia') and d.on_date between '2026-06-15' and '2026-06-21'));
reset role;
update public.client_profiles set remind_at = '02:30' where user_id = :'lou';
set role service_role;
select pg_temp.check('digest_due: spring forward, 02:30 does not exist, so it goes once at 03:30 (10:30 UTC)',
  (select count(*) from public.coach_digest_due('2026-03-08 10:35+00') where client_id = :'lou') = 1
  and (select count(*) from generate_series(timestamptz '2026-03-07 08:00+00', '2026-03-10 08:00+00', interval '15 minutes') g,
              lateral public.coach_digest_due(g) d where d.client_id = :'lou' and d.on_date = '2026-03-08') = 1);
reset role;
update public.client_profiles set remind_at = '01:30' where user_id = :'lou';
set role service_role;
select pg_temp.check('digest_due: fall back, 01:30 happens twice on the clock but is due once',
  (select count(*) from generate_series(timestamptz '2026-10-31 07:00+00', '2026-11-03 09:00+00', interval '15 minutes') g,
          lateral public.coach_digest_due(g) d where d.client_id = :'lou' and d.on_date = '2026-11-01') = 1);
reset role;
update public.client_profiles set remind_at = '07:00' where user_id = :'lou';

-- Mark, then no second send that day; the next day is due again.
set role service_role;
select pg_temp.check('digest_mark: first mark says true', public.coach_digest_mark(:'lou', '2026-06-10'));
select pg_temp.check('digest_mark: second mark says false and keeps one row', not public.coach_digest_mark(:'lou', '2026-06-10'));
select pg_temp.check('digest_due: nothing more for Lou that day after the mark',
  (select count(*) from generate_series(timestamptz '2026-06-10 07:00+00', '2026-06-11 06:45+00', interval '15 minutes') g,
          lateral public.coach_digest_due(g) d where d.client_id = :'lou' and d.on_date = '2026-06-10') = 0);
select pg_temp.check('digest_due: the next day he is due again',
  (select count(*) from public.coach_digest_due('2026-06-11 14:05+00') where client_id = :'lou') = 1);
reset role;
select pg_temp.check('digest log: exactly one row was written',
  (select count(*) from public.coach_digest_log where client_id = :'lou') = 1);

-- Done homework drops out; when all of it is done there is no email.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000c0ac2"}', false);
insert into public.assignment_logs (assignment_id, client_id, on_date, done)
  select id, client_id, '2026-06-12', title <> 'Water' from public.assignments where client_id = :'lou';
set role service_role;
select pg_temp.check('digest_due: done items leave the list, a not-done check-off stays',
  (select titles from public.coach_digest_due('2026-06-12 14:05+00') where client_id = :'lou') = '["Water"]'::jsonb);
reset role;
update public.assignment_logs set done = true where client_id = :'lou' and on_date = '2026-06-12';
set role service_role;
select pg_temp.check('digest_due: nothing when everything is already done',
  (select count(*) from public.coach_digest_due('2026-06-12 14:05+00') where client_id = :'lou') = 0);
reset role;
-- A client who clears the time, pauses themselves, or is ended gets nothing.
update public.client_profiles set paused_until = '2026-06-13', pause_reason = 'sick' where user_id = :'lou';
set role service_role;
select pg_temp.check('digest_due: nothing while the client''s own pause runs, back the day after',
  (select count(*) from public.coach_digest_due('2026-06-13 14:05+00') where client_id = :'lou') = 0
  and (select count(*) from public.coach_digest_due('2026-06-14 14:05+00') where client_id = :'lou') = 1);
reset role;
update public.client_profiles set paused_until = null, pause_reason = null, remind_at = null where user_id = :'lou';
set role service_role;
select pg_temp.check('digest_due: nothing once the reminder time is cleared',
  (select count(*) from public.coach_digest_due('2026-06-14 14:05+00') where client_id = :'lou') = 0);
reset role;
update public.client_profiles set remind_at = '07:00' where user_id = :'lou';
update public.coach_clients set status = 'ended', ended_on = current_date where user_id = :'lou';
set role service_role;
select pg_temp.check('digest_due: nothing once the client is ended',
  (select count(*) from public.coach_digest_due('2026-06-14 14:05+00') where client_id = :'lou') = 0);
reset role;
update public.coach_clients set status = 'active', ended_on = null where user_id = :'lou';

-- ===== old uploads =====
update public.submissions set created_at = now() - interval '61 days' where storage_path like '%aa01/a.mp4';
update public.submissions set created_at = now() - interval '59 days' where storage_path like '%aa01/b.jpg';
update public.submissions set created_at = now() - interval '90 days' where storage_path like '%aa01/c.jpg';
insert into storage.objects (bucket_id, name) values
  ('coach-uploads', '00000000-0000-0000-0000-00000000aa01/a.mp4'),
  ('coach-uploads', '00000000-0000-0000-0000-00000000aa01/b.jpg'),
  ('coach-uploads', '00000000-0000-0000-0000-00000000aa01/c.jpg');
set role service_role;
select pg_temp.check('uploads_expired: 61 and 90 days old are listed, oldest first; 59 days is not',
  (select array_agg(storage_path) from public.coach_uploads_expired(60) where storage_path like '%aa01/%')
  = array['00000000-0000-0000-0000-00000000aa01/c.jpg', '00000000-0000-0000-0000-00000000aa01/a.mp4']);
select pg_temp.check('uploads_expired: the limit is honoured',
  (select count(*) from public.coach_uploads_expired(60, 1)) = 1);
select pg_temp.check('uploads_expired: fewer than 7 days is refused',
  pg_temp.refused('select * from public.coach_uploads_expired(0)') and pg_temp.refused('select * from public.coach_uploads_expired(6)'));
select pg_temp.check('uploads_forget: a row is left alone while its file is still in the bucket',
  public.coach_uploads_forget(array['00000000-0000-0000-0000-00000000aa01/a.mp4']) = 0);
reset role;
delete from storage.objects where name in ('00000000-0000-0000-0000-00000000aa01/a.mp4', '00000000-0000-0000-0000-00000000aa01/c.jpg');
set role service_role;
select pg_temp.check('uploads_forget: once the files are gone, both rows are marked',
  public.coach_uploads_forget(array['00000000-0000-0000-0000-00000000aa01/a.mp4', '00000000-0000-0000-0000-00000000aa01/c.jpg',
                                    'no/such/path.jpg']) = 2);
select pg_temp.check('uploads_forget: calling it again changes nothing',
  public.coach_uploads_forget(array['00000000-0000-0000-0000-00000000aa01/a.mp4']) = 0);
select pg_temp.check('uploads_expired: forgotten files are not listed again',
  (select count(*) from public.coach_uploads_expired(60) where storage_path like '%aa01/%') = 0);
reset role;
select pg_temp.check('uploads_forget: the rows stay, with the tombstone and Nathan''s feedback',
  (select count(*) from public.submissions where client_id = :'hana' and file_deleted_at is not null) = 2
  and (select feedback from public.submissions where storage_path like '%aa01/c.jpg') = 'Nice hips');
-- A fresh upload whose file is missing is never forgotten, even when asked by name.
insert into public.submissions (client_id, kind, storage_path) values (:'nia', 'photo', '00000000-0000-0000-0000-00000000aa02/new.jpg');
set role service_role;
select pg_temp.check('uploads_forget: a row under 7 days old is never touched',
  public.coach_uploads_forget(array['00000000-0000-0000-0000-00000000aa02/new.jpg'], true) = 0);
select pg_temp.check('uploads_forget: delete mode removes the rows when asked',
  public.coach_uploads_forget(array['00000000-0000-0000-0000-00000000aa01/a.mp4'], true) = 1);
reset role;
select pg_temp.check('uploads_forget: delete mode removed only that row',
  (select count(*) from public.submissions where client_id = :'hana') = 2
  and (select count(*) from public.submissions where client_id = :'nia') = 1);

-- ===== scheduling =====
-- Plain Postgres has no pg_cron, so the migration scheduled nothing. Stand-ins for cron, pg_net and Vault let the
-- same file be applied once more to prove what it schedules and what the job sends.
select pg_temp.check('schedule: on plain Postgres the migration applied without pg_cron', to_regnamespace('cron') is null);
select pg_temp.check('cron_call: without Vault and pg_net it raises instead of doing nothing quietly',
  pg_temp.refused($q$ select public.coach_cron_call('digest') $q$));
create schema cron;
create table cron.job (jobname text primary key, schedule text, command text, times integer not null default 1);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as $$
  insert into cron.job (jobname, schedule, command) values ($1, $2, $3)
  on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command, times = cron.job.times + 1
  returning 1::bigint;
$$;
create schema net;
create table net.sent (id bigint generated always as identity, url text, body jsonb, headers jsonb, timeout_milliseconds integer);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}',
                              headers jsonb default '{"Content-Type": "application/json"}', timeout_milliseconds integer default 2000)
returns bigint language sql as $$
  insert into net.sent (url, body, headers, timeout_milliseconds) values ($1, $2, $4, $5) returning id;
$$;
create schema vault;
create table vault.decrypted_secrets (name text primary key, decrypted_secret text);
\ir ../migrations/20261222170000_coach_portal_ops.sql
\ir ../migrations/20261222170000_coach_portal_ops.sql
\set ON_ERROR_STOP 0
select pg_temp.check('schedule: two jobs, still two after a second run',
  (select count(*) from cron.job) = 2 and (select min(times) from cron.job) = 2);
select pg_temp.check('schedule: the reminder check runs every 15 minutes',
  (select schedule from cron.job where jobname = 'coach-digest') = '*/15 * * * *');
select pg_temp.check('schedule: the cleanup runs once a day',
  (select schedule from cron.job where jobname = 'coach-uploads-cleanup') ~ '^\d+ \d+ \* \* \*$');
select pg_temp.check('schedule: no URL and no secret is stored in the job itself',
  (select bool_and(command !~* 'http|secret|supabase\.co') from cron.job));
select pg_temp.check('cron_call: raises until both Vault secrets exist',
  pg_temp.refused((select command from cron.job where jobname = 'coach-digest')) and (select count(*) from net.sent) = 0);
insert into vault.decrypted_secrets values
  ('coach_digest_url', 'https://example.test/functions/v1/coach-digest'),
  ('coach_cron_secret', 'made-up-test-secret-0123456789abcdef');
select pg_temp.check('cron_call: the digest job runs once both secrets are stored',
  not pg_temp.refused((select command from cron.job where jobname = 'coach-digest')));
select pg_temp.check('cron_call: it posts {"job":"digest"} to the Vault URL with the Vault secret in x-cron-secret',
  (select url = 'https://example.test/functions/v1/coach-digest' and body = '{"job":"digest"}'::jsonb
          and headers ->> 'x-cron-secret' = 'made-up-test-secret-0123456789abcdef'
          and headers ->> 'Content-Type' = 'application/json'
     from net.sent order by id desc limit 1));
select pg_temp.check('cron_call: the cleanup job runs',
  not pg_temp.refused((select command from cron.job where jobname = 'coach-uploads-cleanup')));
select pg_temp.check('cron_call: it posts {"job":"cleanup"}',
  (select body from net.sent order by id desc limit 1) = '{"job":"cleanup"}'::jsonb and (select count(*) from net.sent) = 2);
select pg_temp.check('cron_call: an unknown job is refused', pg_temp.refused($q$ select public.coach_cron_call('drop') $q$));
update vault.decrypted_secrets set decrypted_secret = 'http://example.test/x' where name = 'coach_digest_url';
select pg_temp.check('cron_call: a URL that is not https is refused', pg_temp.refused($q$ select public.coach_cron_call('digest') $q$));

-- The second and third runs of the migration must not have loosened anything.
select pg_temp.check('grants: no function here is open to anon; service-only ones are closed to signed-in users',
  not has_function_privilege('anon', 'public.coach_roster(timestamptz)', 'execute')
  and not has_function_privilege('anon', 'public.client_today(date)', 'execute')
  and not has_function_privilege('authenticated', 'public.coach_digest_due(timestamptz)', 'execute')
  and not has_function_privilege('authenticated', 'public.coach_digest_mark(uuid, date)', 'execute')
  and not has_function_privilege('authenticated', 'public.coach_uploads_expired(integer, integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.coach_uploads_forget(text[], boolean)', 'execute')
  and not has_function_privilege('service_role', 'public.coach_cron_call(text)', 'execute')
  and has_function_privilege('service_role', 'public.coach_digest_due(timestamptz)', 'execute'));
select pg_temp.check('search_path: all eight functions in this migration pin it',
  (select count(*) = 8 and bool_and(proconfig::text like '%search_path=public%') from pg_proc
    where pronamespace = 'public'::regnamespace and proname in ('coach_tz', 'coach_roster', 'client_today',
      'coach_digest_due', 'coach_digest_mark', 'coach_uploads_expired', 'coach_uploads_forget', 'coach_cron_call')));
