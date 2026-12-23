-- Security tests for 20261222160000_coach_portal.sql. Run with tools/test-coach-db.sh (plain Postgres 16).
-- Every check prints "ok" or "FAIL". Made-up people only.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

create or replace function pg_temp.check(name text, passed boolean) returns text language sql as $$
  select case when passed then 'ok   ' else 'FAIL ' end || name;
$$;

-- Runs a statement as a given user and reports whether it was refused.
create or replace function pg_temp.refused(sql text) returns boolean language plpgsql as $$
begin
  execute sql;
  return false;
exception when others then
  return true;
end $$;
grant execute on function pg_temp.refused(text) to anon, authenticated;
grant execute on function pg_temp.check(text, boolean) to anon, authenticated;

-- Invites, then accounts (the trigger links them).
insert into public.coach_invites (email, role, display_name) values
  ('coach@example.test', 'coach', 'Coach'),
  ('ana@example.test', 'client', 'Ana'),
  ('ben@example.test', 'client', 'Ben');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000c0ac', 'coach@example.test'),
  ('00000000-0000-0000-0000-0000000000a1', 'ana@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'ben@example.test'),
  ('00000000-0000-0000-0000-0000000000e1', 'stranger@example.test');

select pg_temp.check('trigger: coach became staff',
  exists (select 1 from public.coach_staff where user_id = '00000000-0000-0000-0000-00000000c0ac'));
select pg_temp.check('trigger: Ana got a client record and profile named Ana',
  exists (select 1 from public.client_profiles where user_id = '00000000-0000-0000-0000-0000000000a1' and display_name = 'Ana'));
select pg_temp.check('trigger: stranger got nothing',
  not exists (select 1 from public.coach_clients where user_id = '00000000-0000-0000-0000-0000000000e1'));
select pg_temp.check('trigger: invite marked accepted',
  (select accepted_at is not null from public.coach_invites where email = 'ana@example.test'));

select pg_temp.check('hook: invited email allowed',
  public.hook_before_user_created('{"user":{"email":"Ben@Example.test"}}') = '{}'::jsonb);
select pg_temp.check('hook: uninvited email refused with 403',
  public.hook_before_user_created('{"user":{"email":"x@example.test"}}') #>> '{error,http_code}' = '403');

-- ===== As the coach =====
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c0ac"}', false);
select pg_temp.check('coach: is_coach() is true', public.is_coach());
select pg_temp.check('coach: sees both clients', (select count(*) from public.coach_clients) = 2);
select pg_temp.check('coach: can assign homework to Ana', not pg_temp.refused($q$
  insert into public.assignments (client_id, kind, title, target_value, target_unit, days)
  values ('00000000-0000-0000-0000-0000000000a1', 'habit', '10 push-ups', 10, 'reps', 127) $q$));
select pg_temp.check('coach: can assign homework to Ben', not pg_temp.refused($q$
  insert into public.assignments (client_id, kind, title, days)
  values ('00000000-0000-0000-0000-0000000000b1', 'mobility', 'Hip flow', 21) $q$));
select pg_temp.check('coach: can invite a new client', not pg_temp.refused($q$
  insert into public.coach_invites (email, display_name) values ('cara@example.test', 'Cara') $q$));
select pg_temp.check('coach: a bad email is refused', pg_temp.refused($q$
  insert into public.coach_invites (email) values ('Not An Email') $q$));

-- ===== As Ana =====
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', false);
select pg_temp.check('ana: is_coach() is false', not public.is_coach());
select pg_temp.check('ana: sees only her own client record', (select count(*) from public.coach_clients) = 1);
select pg_temp.check('ana: sees only her own homework',
  (select count(*) from public.assignments) = 1 and (select title from public.assignments) = '10 push-ups');
select pg_temp.check('ana: cannot see the invite list', (select count(*) from public.coach_invites) = 0);
select pg_temp.check('ana: cannot see who is staff', (select count(*) from public.coach_staff) = 0);
select pg_temp.check('ana: cannot write herself homework', pg_temp.refused($q$
  insert into public.assignments (client_id, kind, title) values ('00000000-0000-0000-0000-0000000000a1', 'habit', 'Nap') $q$));
update public.coach_clients set status = 'paused' where user_id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.check('ana: cannot change her own status', (select status from public.coach_clients) = 'active');
select pg_temp.check('ana: can set her avatar, name and sleep window', not pg_temp.refused($q$
  update public.client_profiles set avatar = 'barn-owl', display_name = 'Ana R', sleep_at = '22:30', wake_at = '06:15'
  where user_id = '00000000-0000-0000-0000-0000000000a1' $q$));
select pg_temp.check('ana: her avatar is now barn-owl', (select avatar from public.client_profiles) = 'barn-owl');
select pg_temp.check('ana: a junk avatar value is refused', pg_temp.refused($q$
  update public.client_profiles set avatar = '<script>' where user_id = auth.uid() $q$));
select pg_temp.check('ana: can block off Monday 9 to 5 as busy', not pg_temp.refused($q$
  insert into public.client_blocks (kind, weekday, start_time, end_time, note) values ('busy', 0, '09:00', '17:00', 'Work') $q$));
select pg_temp.check('ana: can add a sleep block that crosses midnight', not pg_temp.refused($q$
  insert into public.client_blocks (kind, weekday, start_time, end_time) values ('sleep', 0, '22:30', '06:15') $q$));
select pg_temp.check('ana: a block with both weekday and date is refused', pg_temp.refused($q$
  insert into public.client_blocks (kind, weekday, on_date, start_time, end_time) values ('busy', 1, current_date, '09:00', '10:00') $q$));
select pg_temp.check('ana: cannot add a block for Ben', pg_temp.refused($q$
  insert into public.client_blocks (client_id, kind, weekday, start_time, end_time)
  values ('00000000-0000-0000-0000-0000000000b1', 'busy', 2, '09:00', '10:00') $q$));
select pg_temp.check('ana: can check off today with 12 reps', not pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, on_date, value)
  select id, current_date, 12 from public.assignments $q$));
select pg_temp.check('ana: a second check-off for the same day is refused', pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, on_date) select id, current_date from public.assignments $q$));
select pg_temp.check('ana: can correct today to 15 reps', not pg_temp.refused($q$
  update public.assignment_logs set value = 15 where on_date = current_date $q$));
select pg_temp.check('ana: today now reads 15', (select value from public.assignment_logs) = 15);
select pg_temp.check('ana: cannot log a day a month ago', pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, on_date) select id, current_date - 30 from public.assignments $q$));
select pg_temp.check('ana: cannot log a week ahead', pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, on_date) select id, current_date + 7 from public.assignments $q$));
select pg_temp.check('ana: can record an upload in her own folder', not pg_temp.refused($q$
  insert into public.submissions (kind, storage_path, bytes, mime, note)
  values ('video', '00000000-0000-0000-0000-0000000000a1/squat-1.mp4', 2000000, 'video/mp4', 'Squat check') $q$));
select pg_temp.check('ana: an upload in Ben''s folder is refused', pg_temp.refused($q$
  insert into public.submissions (kind, storage_path)
  values ('photo', '00000000-0000-0000-0000-0000000000b1/x.jpg') $q$));
select pg_temp.check('ana: cannot write her own coach feedback on insert', pg_temp.refused($q$
  insert into public.submissions (kind, storage_path, feedback)
  values ('photo', '00000000-0000-0000-0000-0000000000a1/p.jpg', 'Perfect!') $q$));
select pg_temp.check('ana: cannot edit coach feedback later', pg_temp.refused($q$
  update public.submissions set feedback = 'Perfect!' $q$));
select pg_temp.check('ana: cannot call coach_feedback()', pg_temp.refused($q$
  select public.coach_feedback(1, 'Perfect!') $q$));
select pg_temp.check('ana: can put a file in her storage folder', not pg_temp.refused($q$
  insert into storage.objects (bucket_id, name) values ('coach-uploads', '00000000-0000-0000-0000-0000000000a1/squat-1.mp4') $q$));
select pg_temp.check('ana: cannot put a file in Ben''s storage folder', pg_temp.refused($q$
  insert into storage.objects (bucket_id, name) values ('coach-uploads', '00000000-0000-0000-0000-0000000000b1/x.mp4') $q$));

-- ===== As Ben =====
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', false);
select pg_temp.check('ben: sees none of Ana''s homework, logs, blocks, uploads or files',
  (select count(*) from public.assignments where client_id <> auth.uid()) = 0
  and (select count(*) from public.assignment_logs) = 0
  and (select count(*) from public.client_blocks) = 0
  and (select count(*) from public.submissions) = 0
  and (select count(*) from storage.objects) = 0);
select pg_temp.check('ben: sees only his own profile', (select count(*) from public.client_profiles) = 1);
select pg_temp.check('ben: cannot check off Ana''s homework', pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, client_id, on_date)
  values (1, '00000000-0000-0000-0000-0000000000a1', current_date) $q$));
select pg_temp.check('ben: cannot log Ana''s homework under his own name', pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, on_date) values (1, current_date) $q$));
select pg_temp.check('ben: updating Ana''s profile changes nothing', not pg_temp.refused($q$
  update public.client_profiles set display_name = 'hacked' where user_id = '00000000-0000-0000-0000-0000000000a1' $q$));

-- ===== As the stranger (signed in, never invited) =====
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', false);
select pg_temp.check('stranger: sees nothing at all',
  (select count(*) from public.coach_clients) + (select count(*) from public.client_profiles)
  + (select count(*) from public.assignments) + (select count(*) from public.submissions) = 0);
select pg_temp.check('stranger: cannot add schedule blocks', pg_temp.refused($q$
  insert into public.client_blocks (kind, weekday, start_time, end_time) values ('busy', 0, '09:00', '10:00') $q$));
select pg_temp.check('stranger: cannot upload a file', pg_temp.refused($q$
  insert into storage.objects (bucket_id, name) values ('coach-uploads', '00000000-0000-0000-0000-0000000000e1/x.jpg') $q$));

-- ===== Not signed in =====
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select pg_temp.check('anon: cannot read clients', pg_temp.refused('select * from public.coach_clients'));
select pg_temp.check('anon: cannot read homework', pg_temp.refused('select * from public.assignments'));
select pg_temp.check('anon: cannot read uploads', pg_temp.refused('select * from public.submissions'));
select pg_temp.check('anon: cannot read invites', pg_temp.refused('select * from public.coach_invites'));

-- ===== Coach again: feedback, and ending a client =====
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c0ac"}', false);
select pg_temp.check('coach: sees Ana''s upload and her check-off',
  (select count(*) from public.submissions) = 1 and (select count(*) from public.assignment_logs) = 1);
select pg_temp.check('coach: sees Ana''s file in storage', (select count(*) from storage.objects) = 1);
select pg_temp.check('coach: can leave feedback', not pg_temp.refused($q$
  select public.coach_feedback((select id from public.submissions), 'Knees track well. Sit 2 inches deeper.') $q$));
select pg_temp.check('coach: feedback is time-stamped', (select feedback_at is not null from public.submissions));
select pg_temp.check('coach: can end Ben', not pg_temp.refused($q$
  update public.coach_clients set status = 'ended', ended_on = current_date where user_id = '00000000-0000-0000-0000-0000000000b1' $q$));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', false);
select pg_temp.check('ben (ended): still sees his history', (select count(*) from public.assignments) = 1);
select pg_temp.check('ben (ended): can no longer check off', pg_temp.refused($q$
  insert into public.assignment_logs (assignment_id, on_date) select id, current_date from public.assignments $q$));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', false);
select pg_temp.check('ana: sees the coach''s feedback',
  (select feedback from public.submissions) like 'Knees track well%');
reset role;
select pg_temp.check('ben''s attempt left Ana''s name alone',
  (select display_name from public.client_profiles where user_id = '00000000-0000-0000-0000-0000000000a1') = 'Ana R');

-- ===== Sessions, daily check-ins, messages =====
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c0ac"}', false);
select pg_temp.check('coach: can book a session for Ana', not pg_temp.refused($q$
  insert into public.sessions (client_id, starts_at, kind, place) values ('00000000-0000-0000-0000-0000000000a1', now() + interval '2 days', 'Kickboxing', 'North OC') $q$));
select pg_temp.check('coach: can message Ana', not pg_temp.refused($q$
  insert into public.messages (client_id, from_coach, body) values ('00000000-0000-0000-0000-0000000000a1', true, 'How did the hip flow feel?') $q$));
select pg_temp.check('coach: cannot write a message as if Ana sent it', pg_temp.refused($q$
  insert into public.messages (client_id, from_coach, body) values ('00000000-0000-0000-0000-0000000000a1', false, 'I love it') $q$));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', false);
select pg_temp.check('ana: sees her session', (select count(*) from public.sessions) = 1);
select pg_temp.check('ana: cannot book herself a session', pg_temp.refused($q$
  insert into public.sessions (client_id, starts_at) values ('00000000-0000-0000-0000-0000000000a1', now()) $q$));
update public.sessions set status = 'cancelled';
select pg_temp.check('ana: cannot cancel a session', (select status from public.sessions) = 'booked');
select pg_temp.check('ana: can check in today (good, quads very sore)', not pg_temp.refused($q$
  insert into public.daily_checkins (on_date, feel, sore) values (current_date, 'good', '{"quads":2,"shoulders":1}') $q$));
select pg_temp.check('ana: can change today''s check-in', not pg_temp.refused($q$
  update public.daily_checkins set feel = 'great', sore = '{}' where on_date = current_date $q$));
select pg_temp.check('ana: today now reads great', (select feel from public.daily_checkins) = 'great');
select pg_temp.check('ana: a made-up body part is refused', pg_temp.refused($q$
  insert into public.daily_checkins (on_date, sore) values (current_date + 1, '{"elbow":1}') $q$));
select pg_temp.check('ana: a soreness level of 9 is refused', pg_temp.refused($q$
  insert into public.daily_checkins (on_date, sore) values (current_date + 1, '{"quads":9}') $q$));
select pg_temp.check('ana: a made-up feeling is refused', pg_temp.refused($q$
  insert into public.daily_checkins (on_date, feel) values (current_date + 1, 'angry') $q$));
select pg_temp.check('ana: cannot check in for ten days ago', pg_temp.refused($q$
  insert into public.daily_checkins (on_date, feel) values (current_date - 10, 'good') $q$));
select pg_temp.check('ana: cannot check in for Ben', pg_temp.refused($q$
  insert into public.daily_checkins (client_id, on_date, feel) values ('00000000-0000-0000-0000-0000000000b1', current_date, 'good') $q$));
select pg_temp.check('ana: can message the coach', not pg_temp.refused($q$
  insert into public.messages (body) values ('Tight on the left, better by the end.') $q$));
select pg_temp.check('ana: cannot send a message as the coach', pg_temp.refused($q$
  insert into public.messages (from_coach, body) values (true, 'Take the week off') $q$));
select pg_temp.check('ana: cannot post into Ben''s thread', pg_temp.refused($q$
  insert into public.messages (client_id, body) values ('00000000-0000-0000-0000-0000000000b1', 'hi') $q$));
select pg_temp.check('ana: an empty message is refused', pg_temp.refused($q$ insert into public.messages (body) values ('   ') $q$));
select pg_temp.check('ana: cannot edit a sent message', pg_temp.refused($q$ update public.messages set body = 'x' $q$));
select pg_temp.check('ana: sees both messages in her thread', (select count(*) from public.messages) = 2);
select pg_temp.check('ana: marking read touches only the coach''s message', public.messages_mark_read() = 1);
select pg_temp.check('ana: her own message is still unread', (select read_at is null from public.messages where not from_coach));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', false);
select pg_temp.check('ben: sees none of Ana''s sessions, check-ins or messages',
  (select count(*) from public.sessions) + (select count(*) from public.daily_checkins) + (select count(*) from public.messages) = 0);
select pg_temp.check('ben (ended): cannot check in', pg_temp.refused($q$
  insert into public.daily_checkins (on_date, feel) values (current_date, 'good') $q$));
select pg_temp.check('ben (ended): cannot send a message', pg_temp.refused($q$ insert into public.messages (body) values ('hi') $q$));
select pg_temp.check('ben: marking read changes nothing of Ana''s', public.messages_mark_read() = 0);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', false);
select pg_temp.check('stranger: sees no sessions, check-ins or messages',
  (select count(*) from public.sessions) + (select count(*) from public.daily_checkins) + (select count(*) from public.messages) = 0);
select pg_temp.check('stranger: cannot send a message', pg_temp.refused($q$ insert into public.messages (body) values ('hi') $q$));

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c0ac"}', false);
select pg_temp.check('coach: sees Ana''s check-in and both messages',
  (select count(*) from public.daily_checkins) = 1 and (select count(*) from public.messages) = 2);
select pg_temp.check('coach: must name a client to mark read', pg_temp.refused($q$ select public.messages_mark_read() $q$));
select pg_temp.check('coach: marks Ana''s message read',
  public.messages_mark_read('00000000-0000-0000-0000-0000000000a1') = 1);
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select pg_temp.check('anon: cannot read messages', pg_temp.refused('select * from public.messages'));
select pg_temp.check('anon: cannot read check-ins', pg_temp.refused('select * from public.daily_checkins'));
select pg_temp.check('anon: cannot read sessions', pg_temp.refused('select * from public.sessions'));
reset role;

-- ===== Reminder time, Got it, high five =====
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', false);
select pg_temp.check('ana: can set a reminder time', not pg_temp.refused($q$ update public.client_profiles set remind_at = '07:00' where user_id = auth.uid() $q$));
select public.submission_ack((select id from public.submissions));
select pg_temp.check('ana: Got it is recorded on her feedback', (select feedback_seen_at is not null from public.submissions));
select pg_temp.check('ana: can send a high five', not pg_temp.refused($q$ insert into public.messages (kind, body) values ('highfive', 'High five') $q$));
select pg_temp.check('ana: a made-up message kind is refused', pg_temp.refused($q$ insert into public.messages (kind, body) values ('poke', 'x') $q$));
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', false);
select public.submission_ack(1);
reset role;
select pg_temp.check('ben: cannot mark Ana''s feedback as seen for her (still one ack, by Ana)', (select count(*) from public.submissions where feedback_seen_at is not null) = 1);

-- ===== Review fixes =====
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', false);
select pg_temp.check('ana: a made-up time zone is refused', pg_temp.refused($q$ update public.client_profiles set tz = 'Not/AZone' where user_id = auth.uid() $q$));
select pg_temp.check('ana: soreness as text is refused', pg_temp.refused($q$ select public.checkin_set(current_date, null, '{"core":"very"}') $q$));
select pg_temp.check('ana: nested junk in soreness is refused', pg_temp.refused($q$ select public.checkin_set(current_date, null, '{"core":{"x":[1,2]}}') $q$));
select pg_temp.check('ana: one-call check-in works and can be repeated', (public.checkin_set(current_date, 'good', '{"hips":1}')).feel = 'good' and (public.checkin_set(current_date, null, null)).sore = '{"hips":1}');
select pg_temp.check('ana: one-call check-off works, with effort', (public.log_checkoff((select min(id) from public.assignments), current_date, true, 20, null, 7::smallint)).effort = 7);
select pg_temp.check('ana: repeating the check-off keeps one row', (select count(*) from public.assignment_logs where on_date = current_date) = 1);
select pg_temp.check('ana: effort of 11 is refused', pg_temp.refused($q$ select public.log_checkoff((select min(id) from public.assignments), current_date, true, 20, null, 11::smallint) $q$));
select pg_temp.check('ana: cannot check off Ben''s homework through the function', pg_temp.refused($q$ select public.log_checkoff(2, current_date) $q$) or (select count(*) from public.assignment_logs where assignment_id = 2) = 0);
insert into public.messages (body, created_at) values ('backdated', '2020-01-01');
select pg_temp.check('ana: a backdated message gets the server clock', (select created_at > now() - interval '1 minute' from public.messages where body = 'backdated'));
select pg_temp.check('ana: can pause for travel', not pg_temp.refused($q$ update public.client_profiles set paused_until = current_date + 5, pause_reason = 'travel' where user_id = auth.uid() $q$));
select pg_temp.check('ana: a made-up pause reason is refused', pg_temp.refused($q$ update public.client_profiles set pause_reason = 'lazy' where user_id = auth.uid() $q$));
select pg_temp.check('ana: whoami says client', public.portal_whoami() ->> 'role' = 'client');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', false);
select pg_temp.check('stranger: whoami says none', public.portal_whoami() ->> 'role' = 'none');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000c0ac"}', false);
select pg_temp.check('coach: whoami says coach', public.portal_whoami() ->> 'role' = 'coach');
select pg_temp.check('coach: can withdraw an invite', not pg_temp.refused($q$ update public.coach_invites set revoked_at = now() where email = 'cara@example.test' $q$));
reset role;
select pg_temp.check('hook: a withdrawn invite is refused', public.hook_before_user_created('{"user":{"email":"cara@example.test"}}') #>> '{error,http_code}' = '403');

