alter table public.leads drop constraint if exists leads_door_check;
alter table public.leads add constraint leads_door_check check (door in ('build', 'dental', 'learn', 'train', 'kids', 'sponsor'));
