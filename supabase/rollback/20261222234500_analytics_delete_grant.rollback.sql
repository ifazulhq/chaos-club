-- Rollback: 20261222234500_analytics_delete_grant.sql
revoke delete on public.analytics_events from service_role;
