-- In-home requests were rejected by the table: lead-intake has accepted `in-home` since v5,
-- but the check on leads.location only listed the three gyms and online.
alter table public.leads drop constraint leads_location_check;
alter table public.leads add constraint leads_location_check check (location is null or location in ('brea', 'rancho-santa-margarita', 'corona', 'in-home', 'online'));
