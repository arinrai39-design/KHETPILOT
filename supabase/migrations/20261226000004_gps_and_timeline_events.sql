-- KHETPILOT — Add GPS Tracking & Job Timeline Events Tables
-- Additive migration (does NOT duplicate or alter existing 41 tables).

create table if not exists public.gps_tracking_points (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  operator_id uuid references public.operators(id) on delete set null,
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  accuracy_meters numeric(8,2) check (accuracy_meters is null or accuracy_meters >= 0),
  speed_kmph numeric(6,2) check (speed_kmph is null or speed_kmph >= 0),
  heading_deg numeric(5,2) check (heading_deg is null or heading_deg between 0 and 360),
  source text not null default 'operator_phone' check (source in ('operator_phone', 'gps_device', 'manual')),
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.job_timeline_events (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  event_type text not null check (
    event_type in (
      'assigned', 'dispatched', 'arrived', 'started', 'paused_idle',
      'resumed', 'fuel_logged', 'photo_uploaded', 'farmer_confirmed',
      'breakdown_reported', 'completed', 'disputed', 'note'
    )
  ),
  title_en text not null,
  title_hi text,
  details jsonb not null default '{}'::jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  event_time timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Indexes for fast timeline & route lookups
create index if not exists idx_gps_machine_recorded on public.gps_tracking_points(machine_id, recorded_at desc);
create index if not exists idx_gps_job_recorded on public.gps_tracking_points(job_id, recorded_at desc);
create index if not exists idx_timeline_job_time on public.job_timeline_events(job_id, event_time desc);

-- Enable RLS
alter table public.gps_tracking_points enable row level security;
alter table public.job_timeline_events enable row level security;

-- Explicit grants (RLS controls row access)
grant select, insert, update, delete on public.gps_tracking_points to authenticated;
grant select, insert, update, delete on public.job_timeline_events to authenticated;

-- RLS policies: GPS Tracking
create policy "gps_tracking_select_scoped" on public.gps_tracking_points
for select to authenticated
using (
  private.is_staff_or_admin()
  or operator_id = private.my_operator_id()
  or exists (
    select 1 from public.jobs j
    join public.bookings b on b.id = j.booking_id
    where j.id = gps_tracking_points.job_id
      and b.farmer_id = private.my_farmer_id()
  )
);

create policy "gps_tracking_insert_scoped" on public.gps_tracking_points
for insert to authenticated
with check (
  private.is_staff_or_admin()
  or operator_id = private.my_operator_id()
);

create policy "gps_tracking_admin_delete" on public.gps_tracking_points
for delete to authenticated
using (private.is_admin());

-- RLS policies: Job Timeline Events
create policy "job_timeline_select_scoped" on public.job_timeline_events
for select to authenticated
using (
  private.is_staff_or_admin()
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

create policy "job_timeline_insert_scoped" on public.job_timeline_events
for insert to authenticated
with check (
  private.is_staff_or_admin()
  or exists (
    select 1 from public.jobs j
    where j.id = job_timeline_events.job_id
      and j.operator_id = private.my_operator_id()
  )
);
