-- KHETPILOT — Enable Supabase Realtime for live ERP dashboard auto-refresh
-- Safe additive migration (idempotent).

do $$
declare
  t text;
begin
  foreach t in array array['bookings', 'payments', 'farmer_ledger', 'machines', 'fuel_logs', 'maintenance_records', 'notifications']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
