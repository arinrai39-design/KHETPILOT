-- KHETPILOT — KhetTrack Live GPS Tracking & Flipkart-Style Booking Journey
-- Safe additive migration: reuses existing gps_tracking_points, job_timeline_events, jobs, breakdown_reports, and fields.
-- Does NOT drop or recreate any table or delete existing rows.

-- 1. Extend jobs with operator live-tracking state (safe nullable/default columns)
alter table public.jobs
  add column if not exists tracking_status text not null default 'not_started'
    check (tracking_status in ('not_started', 'accepted', 'travelling', 'reached_village', 'reached_field', 'working', 'paused', 'completed', 'stopped', 'breakdown', 'delayed')),
  add column if not exists gps_sharing_active boolean not null default false,
  add column if not exists accepted_at timestamptz,
  add column if not exists journey_started_at timestamptz,
  add column if not exists reached_village_at timestamptz,
  add column if not exists reached_field_at timestamptz,
  add column if not exists last_gps_at timestamptz;

-- 2. Extend breakdown_reports to support both breakdown and delay + optional photo
alter table public.breakdown_reports
  add column if not exists report_type text not null default 'breakdown'
    check (report_type in ('breakdown', 'delay')),
  add column if not exists photo_path text,
  add column if not exists replacement_machine_id uuid references public.machines(id) on delete set null;

-- 3. Extend job_timeline_events so all 15 booking-to-payment stages are persisted cleanly
alter table public.job_timeline_events
  add column if not exists booking_id uuid references public.bookings(id) on delete cascade,
  add column if not exists photo_path text,
  add column if not exists notes text;

alter table public.job_timeline_events
  alter column job_id drop not null;

-- Backfill booking_id for any existing rows linked via job_id
update public.job_timeline_events e
set booking_id = j.booking_id
from public.jobs j
where e.job_id = j.id
  and e.booking_id is null;

alter table public.job_timeline_events
  drop constraint if exists job_timeline_events_event_type_check;

alter table public.job_timeline_events
  add constraint job_timeline_events_event_type_check check (
    event_type in (
      -- 15 Flipkart-style journey milestone stages
      'request_received',
      'under_review',
      'booking_confirmed',
      'operator_assigned',
      'machine_assigned',
      'job_scheduled',
      'journey_started',
      'on_the_way',
      'reached_village',
      'reached_field',
      'work_started',
      'work_completed',
      'farmer_confirmed',
      'invoice_generated',
      'payment_completed',
      -- Operational / warning / legacy stages
      'accepted',
      'assigned',
      'dispatched',
      'arrived',
      'started',
      'paused_idle',
      'resumed',
      'fuel_logged',
      'photo_uploaded',
      'breakdown_reported',
      'delay_reported',
      'replacement_assigned',
      'completed',
      'disputed',
      'note'
    )
  );

alter table public.job_timeline_events
  drop constraint if exists chk_timeline_has_ref;
alter table public.job_timeline_events
  add constraint chk_timeline_has_ref
  check (booking_id is not null or job_id is not null);

-- Prevent duplicate milestone stage events per booking (allows repeated operational notes/delays/breakdowns)
create unique index if not exists uq_timeline_booking_milestone
  on public.job_timeline_events (booking_id, event_type)
  where booking_id is not null
    and event_type in (
      'request_received',
      'under_review',
      'booking_confirmed',
      'operator_assigned',
      'machine_assigned',
      'job_scheduled',
      'journey_started',
      'on_the_way',
      'reached_village',
      'reached_field',
      'work_started',
      'work_completed',
      'farmer_confirmed',
      'invoice_generated',
      'payment_completed'
    );

create index if not exists idx_timeline_booking_time
  on public.job_timeline_events (booking_id, event_time asc);

-- 4. Tighten RLS policies for KhetTrack privacy & least privilege
drop policy if exists "gps_tracking_insert_scoped" on public.gps_tracking_points;
create policy "gps_tracking_insert_scoped" on public.gps_tracking_points
for insert to authenticated
with check (
  private.is_staff_or_admin()
  or (
    operator_id = private.my_operator_id()
    and job_id is not null
    and exists (
      select 1 from public.jobs j
      where j.id = gps_tracking_points.job_id
        and j.operator_id = private.my_operator_id()
        and j.status in ('pending', 'in_progress', 'awaiting_confirmation')
    )
  )
);

-- Update job_timeline_events RLS so farmers & operators can view pre-job booking_id stages
drop policy if exists "job_timeline_select_scoped" on public.job_timeline_events;
create policy "job_timeline_select_scoped" on public.job_timeline_events
for select to authenticated
using (
  private.is_staff_or_admin()
  or exists (
    select 1 from public.bookings b
    where b.id = job_timeline_events.booking_id
      and (
        b.farmer_id = private.my_farmer_id()
        or exists (
          select 1 from public.booking_assignments ba
          where ba.booking_id = b.id and ba.operator_id = private.my_operator_id()
        )
      )
  )
  or exists (
    select 1 from public.jobs j
    left join public.bookings b on b.id = j.booking_id
    where j.id = job_timeline_events.job_id
      and (
        j.operator_id = private.my_operator_id()
        or b.farmer_id = private.my_farmer_id()
      )
  )
);

drop policy if exists "job_timeline_insert_scoped" on public.job_timeline_events;
create policy "job_timeline_insert_scoped" on public.job_timeline_events
for insert to authenticated
with check (
  private.is_staff_or_admin()
  or exists (
    select 1 from public.jobs j
    where j.id = job_timeline_events.job_id
      and j.operator_id = private.my_operator_id()
  )
  or (
    job_timeline_events.event_type = 'farmer_confirmed'
    and exists (
      select 1 from public.bookings b
      where b.id = job_timeline_events.booking_id
        and b.farmer_id = private.my_farmer_id()
    )
  )
);

-- Allow farmers to confirm their own bookings via timeline / keep breakdown_reports selectable by farmer for own booking
drop policy if exists "breakdown_select_scoped" on public.breakdown_reports;
create policy "breakdown_select_scoped" on public.breakdown_reports
for select to authenticated
using (
  private.is_staff_or_admin()
  or reported_by_operator_id = private.my_operator_id()
  or exists (
    select 1 from public.jobs j
    join public.bookings b on b.id = j.booking_id
    where j.id = breakdown_reports.job_id
      and b.farmer_id = private.my_farmer_id()
  )
);

-- Keep breakdown trigger smart: only lock machine when report_type = 'breakdown'
create or replace function public.on_breakdown_created()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.report_type = 'breakdown' and new.status <> 'cleared' then
    update public.machines
    set status = 'breakdown', updated_at = now()
    where id = new.machine_id;
  end if;
  return new;
end;
$$;

-- 5. Enable Supabase Realtime on GPS tracking & timeline tables (idempotent)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gps_tracking_points'
  ) then
    alter publication supabase_realtime add table public.gps_tracking_points;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'job_timeline_events'
  ) then
    alter publication supabase_realtime add table public.job_timeline_events;
  end if;
end $$;
