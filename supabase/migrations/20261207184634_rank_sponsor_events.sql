alter table public.studio_events drop constraint if exists studio_events_event_check;
alter table public.studio_events add constraint studio_events_event_check check (event in (
  'page_view', 'picker_open', 'business_picked', 'plan_picked',
  'build_step', 'plan_seen', 'form_open', 'lead_sent', 'call_click',
  'mode_switch', 'goal_picked', 'fit_tab', 'fit_region', 'book_step',
  'rank_view', 'sponsor_view', 'sponsor_click'
));
