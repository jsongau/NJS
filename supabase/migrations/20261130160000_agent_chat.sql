-- Agent chat (2026-11-30): counts only. No message text, no names, nothing a visitor typed.
-- One row per day, per hashed address, per agent. The edge function `agent-chat` is the only caller.
create table if not exists public.agent_chat_usage (
  day date not null default (now() at time zone 'utc')::date,
  ip_hash text not null,
  agent text not null check (agent ~ '^[a-z]{2,20}$'),
  n integer not null default 0 check (n >= 0),
  primary key (day, ip_hash, agent)
);
alter table public.agent_chat_usage enable row level security;
-- No policies on purpose: closed to the public keys, open only to the service role.

-- Check both caps and count the message in one step, so two requests at once cannot both slip under.
-- Returns 'ok', 'visitor' (this visitor is at the daily cap) or 'site' (the whole site is).
create or replace function public.agent_chat_bump(p_ip text, p_agent text, p_visitor_cap integer, p_site_cap integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  mine integer;
  everyone integer;
begin
  perform pg_advisory_xact_lock(hashtext('agent_chat_bump'));
  select coalesce(sum(n), 0) into everyone from public.agent_chat_usage where day = today;
  if everyone >= p_site_cap then return 'site'; end if;
  select coalesce(sum(n), 0) into mine from public.agent_chat_usage where day = today and ip_hash = p_ip;
  if mine >= p_visitor_cap then return 'visitor'; end if;
  insert into public.agent_chat_usage (day, ip_hash, agent, n) values (today, p_ip, p_agent, 1)
    on conflict (day, ip_hash, agent) do update set n = public.agent_chat_usage.n + 1;
  return 'ok';
end;
$$;
revoke all on function public.agent_chat_bump(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.agent_chat_bump(text, text, integer, integer) to service_role;
