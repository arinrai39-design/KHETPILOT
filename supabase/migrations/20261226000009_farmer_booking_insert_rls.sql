-- KHETPILOT — Allow Authenticated Farmers to Create Own Bookings & Receive Live Updates
-- Safe, additive migration:
--   - Does NOT drop or weaken existing RLS policies
--   - Farmers can ONLY insert bookings for their own farmer_id with status 'new' or 'queued'
--   - Adds core operational tables to supabase_realtime publication

-- 1. Farmer self-booking insert policy
drop policy if exists "bookings_farmer_insert" on public.bookings;
create policy "bookings_farmer_insert" on public.bookings
for insert to authenticated
with check (
  farmer_id = private.my_farmer_id()
  and status in ('new'::public.booking_status, 'queued'::public.booking_status)
);

-- 2. Allow farmer to record initial 'request_received' timeline event for own booking
drop policy if exists "job_timeline_farmer_request_insert" on public.job_timeline_events;
create policy "job_timeline_farmer_request_insert" on public.job_timeline_events
for insert to authenticated
with check (
  event_type = 'request_received'
  and booking_id is not null
  and exists (
    select 1 from public.bookings b
    where b.id = job_timeline_events.booking_id
      and b.farmer_id = private.my_farmer_id()
  )
);

-- 3. Enable Supabase Realtime on Farmer -> Staff/Admin -> Operator operational tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'bookings',
    'booking_assignments',
    'jobs',
    'fields',
    'farmers',
    'notifications'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;
