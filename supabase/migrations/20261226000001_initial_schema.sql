-- KHETPILOT — Dharti Agri Rentals (Indore, MP)
-- Initial PostgreSQL Schema Migration
-- Compatible with Supabase PostgreSQL 15+
-- Run in Supabase SQL Editor or via `supabase db push`

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- =========================================================================
-- 1. ENUM TYPES
-- =========================================================================
do $$ begin
  create type public.app_role as enum ('admin', 'staff', 'operator', 'farmer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.machine_status as enum ('available', 'assigned', 'in_use', 'maintenance', 'breakdown', 'retired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_source as enum ('phone_call', 'missed_call', 'whatsapp', 'walk_in', 'farmer_group', 'website');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum (
    'new', 'under_review', 'queued', 'confirmed', 'assigned',
    'in_progress', 'completed', 'cancelled', 'delayed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('cash', 'upi', 'bank_transfer', 'crop_credit', 'adjustment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ledger_entry_type as enum (
    'opening_balance', 'job_charge', 'tool_charge', 'late_fee',
    'damage_deduction', 'payment', 'adjustment', 'refund'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subsidy_status as enum (
    'draft', 'submitted', 'under_verification', 'approved', 'disbursed', 'rejected'
  );
exception when duplicate_object then null; end $$;

-- =========================================================================
-- 2. IDENTITY & SYSTEM TABLES
-- =========================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'farmer',
  full_name text not null default '',
  phone text,
  preferred_language text not null default 'hi' check (preferred_language in ('hi', 'en')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  reason text,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  target_role public.app_role,
  category text not null,
  title_en text not null,
  title_hi text not null,
  body_en text,
  body_hi text,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- 3. GEOGRAPHY, SEASONS, FARMERS & FIELDS
-- =========================================================================
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_hi text not null,
  crop_focus text not null,
  start_date date not null,
  end_date date not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.villages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_hi text,
  district text not null default 'Indore',
  state text not null default 'Madhya Pradesh',
  bigha_to_acre_factor numeric(6,4) not null default 0.6250 check (bigha_to_acre_factor > 0 and bigha_to_acre_factor <= 2),
  travel_time_mins integer not null default 25 check (travel_time_mins >= 0),
  distance_km numeric(6,2) not null default 12.0,
  is_serviceable boolean not null default true,
  group_discount_pct numeric(5,2) not null default 0 check (group_discount_pct >= 0 and group_discount_pct <= 30),
  created_at timestamptz not null default now()
);

create table if not exists public.rainfall_records (
  id uuid primary key default gen_random_uuid(),
  village_id uuid references public.villages(id) on delete cascade,
  season_id uuid references public.seasons(id) on delete set null,
  recorded_date date not null default current_date,
  rainfall_mm numeric(6,2) not null check (rainfall_mm >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.farmer_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  village_id uuid references public.villages(id) on delete set null,
  leader_name text,
  leader_phone text,
  agreed_discount_pct numeric(5,2) not null default 0 check (agreed_discount_pct >= 0 and agreed_discount_pct <= 30),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  farmer_code text unique,
  full_name text not null,
  phone text not null,
  alternate_phone text,
  village_id uuid not null references public.villages(id) on delete restrict,
  group_id uuid references public.farmer_groups(id) on delete set null,
  address text,
  preferred_language text not null default 'hi' check (preferred_language in ('hi', 'en')),
  credit_limit numeric(12,2) not null default 25000.00,
  status text not null default 'active' check (status in ('active', 'inactive', 'blocked')),
  notes text,
  registered_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers(id) on delete cascade,
  village_id uuid not null references public.villages(id) on delete restrict,
  field_name text not null,
  reported_area numeric(8,3) not null check (reported_area > 0),
  reported_unit text not null default 'bigha' check (reported_unit in ('bigha', 'acre')),
  bigha_factor_used numeric(6,4),
  area_acres numeric(8,3) not null check (area_acres > 0),
  current_crop text,
  soil_type text,
  gps_lat numeric(9,6),
  gps_lng numeric(9,6),
  notes text,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- 4. FLEET, RATES & OPERATORS
-- =========================================================================
create table if not exists public.machine_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_hi text not null,
  billing_unit text not null check (billing_unit in ('hour', 'acre', 'day')),
  inclusions_en text,
  inclusions_hi text,
  service_interval_hours numeric(8,2) not null default 250,
  created_at timestamptz not null default now()
);

create table if not exists public.machine_rates (
  id uuid primary key default gen_random_uuid(),
  machine_type_id uuid not null references public.machine_types(id) on delete cascade,
  rate_amount numeric(10,2) not null check (rate_amount >= 0),
  deposit_amount numeric(10,2) not null default 0 check (deposit_amount >= 0),
  effective_from date not null default current_date,
  effective_to date,
  is_current boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.machines (
  id uuid primary key default gen_random_uuid(),
  machine_type_id uuid not null references public.machine_types(id) on delete restrict,
  asset_code text not null unique,
  name text not null,
  registration_number text,
  model_year integer,
  current_hour_meter numeric(10,2) not null default 0 check (current_hour_meter >= 0),
  last_service_hour_meter numeric(10,2) not null default 0,
  next_service_due_hours numeric(10,2) not null default 250,
  status public.machine_status not null default 'available',
  home_village_id uuid references public.villages(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.operators (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  operator_code text unique,
  full_name text not null,
  phone text not null,
  license_number text,
  daily_wage numeric(10,2) not null default 650.00,
  hourly_bonus numeric(10,2) not null default 0,
  skills text[] not null default '{}',
  is_available boolean not null default true,
  status text not null default 'active' check (status in ('active', 'on_leave', 'inactive')),
  created_at timestamptz not null default now()
);

create table if not exists public.operator_shifts (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.operators(id) on delete cascade,
  shift_date date not null,
  start_time time not null default '07:00',
  end_time time not null default '19:00',
  availability_status text not null default 'available' check (availability_status in ('available', 'assigned', 'leave')),
  notes text,
  unique (operator_id, shift_date)
);

-- =========================================================================
-- 5. BOOKING REQUESTS, BOOKINGS, FAIR QUEUE & ASSIGNMENTS
-- =========================================================================
create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text unique,
  farmer_id uuid references public.farmers(id) on delete set null,
  farmer_name text not null,
  phone text not null,
  village_id uuid references public.villages(id) on delete set null,
  field_id uuid references public.fields(id) on delete set null,
  machine_type_id uuid not null references public.machine_types(id) on delete restrict,
  group_id uuid references public.farmer_groups(id) on delete set null,
  season_id uuid references public.seasons(id) on delete set null,
  crop text not null default 'Soybean',
  estimated_area_acres numeric(8,3),
  estimated_hours numeric(8,2),
  preferred_date date not null,
  source public.booking_source not null default 'phone_call',
  status public.booking_status not null default 'new',
  agreed_rate_snapshot numeric(10,2),
  voice_note_path text,
  voice_note_summary text,
  linked_booking_id uuid, -- used for straw reaper follow-up after combine harvest
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique,
  request_id uuid references public.booking_requests(id) on delete set null,
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  village_id uuid not null references public.villages(id) on delete restrict,
  field_id uuid references public.fields(id) on delete set null,
  machine_type_id uuid not null references public.machine_types(id) on delete restrict,
  group_id uuid references public.farmer_groups(id) on delete set null,
  season_id uuid references public.seasons(id) on delete set null,
  crop text not null default 'Soybean',
  preferred_date date not null,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  status public.booking_status not null default 'queued',
  billing_unit text not null check (billing_unit in ('hour', 'acre', 'day')),
  agreed_rate numeric(10,2) not null check (agreed_rate >= 0),
  estimated_units numeric(8,2) not null default 1 check (estimated_units > 0),
  estimated_amount numeric(12,2) not null default 0,
  requires_straw_reaper boolean not null default false,
  parent_booking_id uuid references public.bookings(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.booking_requests
  drop constraint if exists fk_booking_requests_linked_booking;
alter table public.booking_requests
  add constraint fk_booking_requests_linked_booking
  foreign key (linked_booking_id) references public.bookings(id) on delete set null;

create table if not exists public.booking_queue (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  queue_position integer not null check (queue_position >= 1),
  priority_score numeric(10,2) not null default 0,
  estimated_window_start date,
  estimated_window_end date,
  reason_en text not null,
  reason_hi text,
  is_admin_override boolean not null default false,
  override_reason text,
  overridden_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.booking_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete restrict,
  operator_id uuid not null references public.operators(id) on delete restrict,
  scheduled_start timestamptz not null,
  scheduled_end timestamptz not null,
  travel_buffer_mins integer not null default 30,
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled', 'reassigned')),
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (scheduled_end > scheduled_start)
);

-- =========================================================================
-- 6. FIELD EXECUTION, VERIFICATION & DIESEL
-- =========================================================================
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  assignment_id uuid references public.booking_assignments(id) on delete set null,
  machine_id uuid not null references public.machines(id) on delete restrict,
  operator_id uuid not null references public.operators(id) on delete restrict,
  job_date date not null default current_date,
  started_at timestamptz,
  ended_at timestamptz,
  start_hour_meter numeric(10,2),
  end_hour_meter numeric(10,2),
  engine_hours numeric(8,2) generated always as (
    case when start_hour_meter is not null and end_hour_meter is not null
         then greatest(0, end_hour_meter - start_hour_meter)
         else null end
  ) stored,
  idle_hours numeric(8,2) not null default 0 check (idle_hours >= 0),
  billable_hours numeric(8,2) not null default 0 check (billable_hours >= 0),
  charge_idle_approved boolean not null default false,
  area_completed_acres numeric(8,3) not null default 0 check (area_completed_acres >= 0),
  diesel_liters numeric(8,2) not null default 0 check (diesel_liters >= 0),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'awaiting_confirmation', 'completed', 'disputed')),
  operator_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_measurements (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  reported_area numeric(8,3) not null,
  reported_unit text not null default 'bigha' check (reported_unit in ('bigha', 'acre')),
  area_acres numeric(8,3) not null,
  measured_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  storage_path text not null,
  caption text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.farmer_confirmations (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null unique references public.jobs(id) on delete cascade,
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  confirmed boolean not null default true,
  confirmation_method text not null default 'in_app' check (confirmation_method in ('in_app', 'operator_phone', 'call_verified', 'signature')),
  dispute_reason text,
  confirmed_at timestamptz not null default now()
);

create table if not exists public.fuel_logs (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete restrict,
  job_id uuid references public.jobs(id) on delete set null,
  operator_id uuid references public.operators(id) on delete set null,
  filling_date date not null default current_date,
  liters numeric(8,2) not null check (liters > 0),
  rate_per_liter numeric(8,2) not null check (rate_per_liter > 0),
  total_cost numeric(12,2) generated always as (round(liters * rate_per_liter, 2)) stored,
  hour_meter_reading numeric(10,2),
  vendor_name text,
  receipt_path text,
  notes text,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- 7. SMALL TOOLS & ₹1,000 DEPOSITS
-- =========================================================================
create table if not exists public.tools (
  id uuid primary key default gen_random_uuid(),
  tool_code text not null unique,
  name_en text not null,
  name_hi text not null,
  category text not null check (category in ('battery_sprayer', 'water_pump', 'other')),
  daily_rate numeric(10,2) not null default 300.00,
  deposit_required numeric(10,2) not null default 1000.00,
  late_fee_per_day numeric(10,2) not null default 150.00,
  condition text not null default 'good' check (condition in ('good', 'fair', 'needs_repair', 'retired')),
  status text not null default 'available' check (status in ('available', 'checked_out', 'maintenance')),
  created_at timestamptz not null default now()
);

create table if not exists public.tool_checkouts (
  id uuid primary key default gen_random_uuid(),
  tool_id uuid not null references public.tools(id) on delete restrict,
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  checkout_date date not null default current_date,
  expected_return_date date not null,
  daily_rate_snapshot numeric(10,2) not null default 300.00,
  deposit_amount numeric(10,2) not null default 1000.00,
  condition_out text not null default 'good',
  status text not null default 'out' check (status in ('out', 'returned', 'overdue')),
  issued_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.tool_returns (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null unique references public.tool_checkouts(id) on delete restrict,
  actual_return_date date not null default current_date,
  condition_in text not null default 'good',
  rental_days integer not null check (rental_days >= 1),
  rental_charge numeric(10,2) not null default 0,
  late_days integer not null default 0 check (late_days >= 0),
  late_charge numeric(10,2) not null default 0 check (late_charge >= 0),
  damage_charge numeric(10,2) not null default 0 check (damage_charge >= 0),
  deposit_deducted numeric(10,2) not null default 0 check (deposit_deducted >= 0),
  refund_balance numeric(10,2) not null default 0,
  received_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.tool_deposits (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null references public.tool_checkouts(id) on delete restrict,
  entry_type text not null check (entry_type in ('collected', 'deducted', 'refunded')),
  amount numeric(10,2) not null check (amount >= 0),
  method public.payment_method not null default 'cash',
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.tool_damage_records (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null references public.tool_checkouts(id) on delete restrict,
  description text not null,
  estimated_cost numeric(10,2) not null check (estimated_cost >= 0),
  deducted_from_deposit boolean not null default true,
  photo_path text,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- 8. MAINTENANCE, BREAKDOWNS & SPARE PARTS
-- =========================================================================
create table if not exists public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete restrict,
  service_type text not null,
  service_date date not null default current_date,
  hour_meter_at_service numeric(10,2) not null,
  next_service_due_hours numeric(10,2),
  mechanic_name text,
  mechanic_phone text,
  labor_cost numeric(10,2) not null default 0,
  parts_cost numeric(10,2) not null default 0,
  total_cost numeric(12,2) generated always as (labor_cost + parts_cost) stored,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.breakdown_reports (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete restrict,
  job_id uuid references public.jobs(id) on delete set null,
  reported_by_operator_id uuid references public.operators(id) on delete set null,
  reported_at timestamptz not null default now(),
  severity text not null default 'high' check (severity in ('low', 'medium', 'high', 'critical')),
  symptom text not null,
  location_note text,
  mechanic_name text,
  mechanic_phone text,
  status text not null default 'open' check (status in ('open', 'mechanic_assigned', 'under_repair', 'cleared')),
  repair_cost numeric(12,2) not null default 0,
  cleared_by uuid references public.profiles(id) on delete set null,
  cleared_at timestamptz,
  resolution_notes text
);

create table if not exists public.spare_parts (
  id uuid primary key default gen_random_uuid(),
  part_code text not null unique,
  name text not null,
  category text not null default 'general',
  unit text not null default 'pcs',
  stock_qty numeric(10,2) not null default 0 check (stock_qty >= 0),
  min_stock_qty numeric(10,2) not null default 2 check (min_stock_qty >= 0),
  unit_cost numeric(10,2) not null default 0,
  supplier_name text,
  supplier_phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.spare_part_movements (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references public.spare_parts(id) on delete restrict,
  movement_type text not null check (movement_type in ('purchase_in', 'repair_out', 'adjustment')),
  quantity numeric(10,2) not null check (quantity > 0),
  unit_cost numeric(10,2) not null default 0,
  machine_id uuid references public.machines(id) on delete set null,
  breakdown_id uuid references public.breakdown_reports(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- 9. INVOICING, PAYMENTS & IMMUTABLE DIGITAL KHATA
-- =========================================================================
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete set null,
  job_id uuid references public.jobs(id) on delete set null,
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  status text not null default 'issued' check (status in ('draft', 'issued', 'partially_paid', 'paid', 'overdue', 'void')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description_en text not null,
  description_hi text,
  quantity numeric(10,2) not null check (quantity > 0),
  unit text not null,
  unit_rate numeric(10,2) not null check (unit_rate >= 0),
  line_total numeric(12,2) generated always as (round(quantity * unit_rate, 2)) stored
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_number text unique,
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  invoice_id uuid references public.invoices(id) on delete set null,
  payment_date date not null default current_date,
  amount numeric(12,2) not null check (amount > 0),
  method public.payment_method not null default 'cash',
  reference_no text,
  receipt_path text,
  received_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.farmer_ledger (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  entry_date date not null default current_date,
  entry_type public.ledger_entry_type not null,
  description_en text not null,
  description_hi text,
  debit numeric(12,2) not null default 0 check (debit >= 0),
  credit numeric(12,2) not null default 0 check (credit >= 0),
  reference_type text,
  reference_id uuid,
  due_date date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((debit > 0 and credit = 0) or (credit > 0 and debit = 0))
);

-- =========================================================================
-- 10. OWNER FINANCE: WAGES, LOANS, EMIs & 40% SUBSIDY
-- =========================================================================
create table if not exists public.operator_work_logs (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.operators(id) on delete restrict,
  job_id uuid references public.jobs(id) on delete set null,
  work_date date not null default current_date,
  hours_worked numeric(6,2) not null default 0 check (hours_worked >= 0),
  amount_earned numeric(10,2) not null default 0 check (amount_earned >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.operator_payments (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references public.operators(id) on delete restrict,
  payment_date date not null default current_date,
  period_label text,
  amount numeric(12,2) not null check (amount > 0),
  method public.payment_method not null default 'upi',
  reference_no text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid references public.machines(id) on delete set null,
  lender_name text not null,
  account_ref text,
  principal_amount numeric(14,2) not null check (principal_amount > 0),
  interest_rate_pct numeric(5,2) not null default 9.5,
  emi_amount numeric(12,2) not null check (emi_amount > 0),
  tenure_months integer not null check (tenure_months > 0),
  start_date date not null,
  due_day_of_month integer not null default 5 check (due_day_of_month between 1 and 28),
  status text not null default 'active' check (status in ('active', 'closed')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.emi_payments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans(id) on delete restrict,
  due_date date not null,
  paid_date date,
  amount numeric(12,2) not null check (amount > 0),
  status text not null default 'upcoming' check (status in ('upcoming', 'paid', 'overdue')),
  reference_no text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.subsidy_claims (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid references public.machines(id) on delete set null,
  scheme_name text not null,
  application_ref text,
  purchase_cost numeric(14,2) not null check (purchase_cost > 0),
  claim_percent numeric(5,2) not null default 40.00 check (claim_percent > 0 and claim_percent <= 100),
  claimed_amount numeric(14,2) not null check (claimed_amount >= 0),
  received_amount numeric(14,2) not null default 0 check (received_amount >= 0),
  status public.subsidy_status not null default 'submitted',
  submitted_date date,
  approved_date date,
  disbursed_date date,
  document_paths text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================================
-- 11. INDEXES
-- =========================================================================
create index if not exists idx_farmers_village on public.farmers(village_id);
create index if not exists idx_farmers_phone on public.farmers(phone);
create index if not exists idx_fields_farmer on public.fields(farmer_id);
create index if not exists idx_machines_type_status on public.machines(machine_type_id, status);
create index if not exists idx_booking_requests_status_date on public.booking_requests(status, preferred_date);
create index if not exists idx_bookings_farmer_status on public.bookings(farmer_id, status);
create index if not exists idx_bookings_village_date on public.bookings(village_id, preferred_date);
create index if not exists idx_assignments_machine_time on public.booking_assignments(machine_id, scheduled_start, scheduled_end);
create index if not exists idx_assignments_operator_time on public.booking_assignments(operator_id, scheduled_start, scheduled_end);
create index if not exists idx_jobs_operator_date on public.jobs(operator_id, job_date);
create index if not exists idx_fuel_logs_machine_date on public.fuel_logs(machine_id, filling_date);
create index if not exists idx_ledger_farmer_date on public.farmer_ledger(farmer_id, entry_date);
create index if not exists idx_invoices_farmer_status on public.invoices(farmer_id, status);
create index if not exists idx_notifications_user_read on public.notifications(user_id, is_read);

-- =========================================================================
-- 12. INTEGRITY TRIGGERS (DOUBLE-BOOKING & BREAKDOWN SAFETY)
-- =========================================================================
create or replace function public.prevent_assignment_conflict()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_machine_status public.machine_status;
  v_conflict_count integer;
begin
  if new.status <> 'active' then
    return new;
  end if;

  select status into v_machine_status
  from public.machines
  where id = new.machine_id;

  if v_machine_status in ('maintenance', 'breakdown', 'retired') then
    raise exception 'Machine is currently % and cannot be assigned.', v_machine_status;
  end if;

  select count(*) into v_conflict_count
  from public.booking_assignments ba
  where ba.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
    and ba.status = 'active'
    and (ba.machine_id = new.machine_id or ba.operator_id = new.operator_id)
    and tstzrange(ba.scheduled_start, ba.scheduled_end, '[)') &&
        tstzrange(new.scheduled_start, new.scheduled_end, '[)');

  if v_conflict_count > 0 then
    raise exception 'Schedule conflict detected: machine or operator is already booked in this window.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_assignment_conflict on public.booking_assignments;
create trigger trg_prevent_assignment_conflict
before insert or update on public.booking_assignments
for each row execute function public.prevent_assignment_conflict();

-- Automatically mark machine unavailable when a breakdown is opened
create or replace function public.on_breakdown_created()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status <> 'cleared' then
    update public.machines
    set status = 'breakdown', updated_at = now()
    where id = new.machine_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_breakdown_machine_lock on public.breakdown_reports;
create trigger trg_breakdown_machine_lock
after insert on public.breakdown_reports
for each row execute function public.on_breakdown_created();

-- Keep farmer profile signup safe: force role = 'farmer'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name, phone, preferred_language)
  values (
    new.id,
    'farmer'::public.app_role,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'phone',
    case when (new.raw_user_meta_data ->> 'preferred_language') in ('hi', 'en')
         then new.raw_user_meta_data ->> 'preferred_language'
         else 'hi' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helpful read views (SECURITY INVOKER so RLS is strictly enforced)
create or replace view public.v_farmer_balances
with (security_invoker = true) as
select
  f.id as farmer_id,
  f.full_name,
  f.phone,
  f.village_id,
  v.name as village_name,
  coalesce(sum(l.debit - l.credit), 0)::numeric(12,2) as outstanding_balance
from public.farmers f
join public.villages v on v.id = f.village_id
left join public.farmer_ledger l on l.farmer_id = f.id
group by f.id, f.full_name, f.phone, f.village_id, v.name;
