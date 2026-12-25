-- Allow service-role cleanup/retention to remove analytics rows (e.g. marked E2E visits).
grant delete on public.analytics_events to service_role;
