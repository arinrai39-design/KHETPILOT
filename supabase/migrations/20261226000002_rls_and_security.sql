-- KHETPILOT — Row Level Security (RLS), Role Helpers & Storage Policies
-- Follows Supabase Postgres security best practices:
--   1. Never trust raw_user_meta_data for authorization
--   2. Always use TO authenticated / TO anon instead of deprecated auth.role()
--   3. UPDATE policies include both USING and WITH CHECK
--   4. farmer_ledger is strictly append-only (no UPDATE/DELETE)

-- Helper functions stored in private schema to avoid exposing privileged helpers publicly
create schema if not exists private;

create or replace function private.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role = 'admin'::public.app_role from public.profiles where id = (select auth.uid())), false);
$$;

create or replace function private.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select role in ('admin'::public.app_role, 'staff'::public.app_role) from public.profiles where id = (select auth.uid())), false);
$$;

create or replace function private.my_farmer_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.farmers where profile_id = (select auth.uid()) limit 1;
$$;

create or replace function private.my_operator_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.operators where profile_id = (select auth.uid()) limit 1;
$$;

-- Prevent non-admin users from escalating their own role in profiles
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not private.is_admin() then
    raise exception 'Only an authorized admin can change user roles.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_self_escalation on public.profiles;
create trigger trg_prevent_role_self_escalation
before update on public.profiles
for each row execute function public.prevent_role_self_escalation();

-- Enable RLS on every public table
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'audit_logs', 'notifications',
    'seasons', 'villages', 'rainfall_records', 'farmer_groups', 'farmers', 'fields',
    'machine_types', 'machine_rates', 'machines', 'operators', 'operator_shifts',
    'booking_requests', 'bookings', 'booking_queue', 'booking_assignments',
    'jobs', 'job_measurements', 'job_photos', 'farmer_confirmations', 'fuel_logs',
    'tools', 'tool_checkouts', 'tool_returns', 'tool_deposits', 'tool_damage_records',
    'maintenance_records', 'breakdown_reports', 'spare_parts', 'spare_part_movements',
    'invoices', 'invoice_items', 'payments', 'farmer_ledger',
    'operator_work_logs', 'operator_payments', 'loans', 'emi_payments', 'subsidy_claims'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- =========================================================================
-- PROFILES
-- =========================================================================
create policy "profiles_select_own_or_staff" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or private.is_staff_or_admin());

create policy "profiles_update_own" on public.profiles
for update to authenticated
using (id = (select auth.uid()) or private.is_admin())
with check (id = (select auth.uid()) or private.is_admin());

-- =========================================================================
-- PUBLIC CATALOG TABLES (READ-ONLY FOR AUTHENTICATED/ANON, ADMIN WRITE)
-- =========================================================================
create policy "machine_types_read_all" on public.machine_types for select to anon, authenticated using (true);
create policy "machine_types_admin_write" on public.machine_types for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "machine_rates_read_all" on public.machine_rates for select to anon, authenticated using (true);
create policy "machine_rates_admin_write" on public.machine_rates for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "villages_read_auth" on public.villages for select to authenticated using (true);
create policy "villages_admin_write" on public.villages for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "seasons_read_auth" on public.seasons for select to authenticated using (true);
create policy "seasons_admin_write" on public.seasons for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "tools_read_auth" on public.tools for select to authenticated using (true);
create policy "tools_staff_write" on public.tools for all to authenticated using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

-- =========================================================================
-- AUDIT LOGS & NOTIFICATIONS
-- =========================================================================
create policy "audit_logs_admin_read" on public.audit_logs for select to authenticated using (private.is_admin());
create policy "audit_logs_auth_insert" on public.audit_logs for insert to authenticated with check (actor_id = (select auth.uid()));

create policy "notifications_select_own" on public.notifications
for select to authenticated
using (
  user_id = (select auth.uid())
  or target_role = private.current_user_role()
  or private.is_admin()
);

create policy "notifications_update_own" on public.notifications
for update to authenticated
using (user_id = (select auth.uid()) or private.is_staff_or_admin())
with check (user_id = (select auth.uid()) or private.is_staff_or_admin());

create policy "notifications_staff_insert" on public.notifications
for insert to authenticated
with check (private.is_staff_or_admin() or user_id = (select auth.uid()));

-- =========================================================================
-- FARMERS, GROUPS, FIELDS & RAINFALL
-- =========================================================================
create policy "farmer_groups_staff_all" on public.farmer_groups for all to authenticated using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());
create policy "rainfall_staff_all" on public.rainfall_records for all to authenticated using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());
create policy "rainfall_auth_read" on public.rainfall_records for select to authenticated using (true);

create policy "farmers_select_scoped" on public.farmers
for select to authenticated
using (
  private.is_staff_or_admin()
  or profile_id = (select auth.uid())
  or exists (
    select 1 from public.bookings b
    join public.booking_assignments ba on ba.booking_id = b.id
    where b.farmer_id = farmers.id
      and ba.operator_id = private.my_operator_id()
      and ba.status = 'active'
  )
);

create policy "farmers_staff_insert" on public.farmers for insert to authenticated
with check (private.is_staff_or_admin() or profile_id = (select auth.uid()));

create policy "farmers_update_scoped" on public.farmers for update to authenticated
using (private.is_staff_or_admin() or profile_id = (select auth.uid()))
with check (private.is_staff_or_admin() or profile_id = (select auth.uid()));

create policy "fields_select_scoped" on public.fields
for select to authenticated
using (
  private.is_staff_or_admin()
  or farmer_id = private.my_farmer_id()
  or exists (
    select 1 from public.bookings b
    join public.booking_assignments ba on ba.booking_id = b.id
    where b.field_id = fields.id
      and ba.operator_id = private.my_operator_id()
  )
);

create policy "fields_insert_scoped" on public.fields for insert to authenticated
with check (private.is_staff_or_admin() or farmer_id = private.my_farmer_id());

create policy "fields_update_scoped" on public.fields for update to authenticated
using (private.is_staff_or_admin() or farmer_id = private.my_farmer_id())
with check (private.is_staff_or_admin() or farmer_id = private.my_farmer_id());

-- =========================================================================
-- MACHINES & OPERATORS
-- =========================================================================
create policy "machines_read_auth" on public.machines for select to authenticated using (true);
create policy "machines_admin_write" on public.machines for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "operators_select_scoped" on public.operators for select to authenticated
using (private.is_staff_or_admin() or profile_id = (select auth.uid()));
create policy "operators_admin_write" on public.operators for all to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "operator_shifts_scoped" on public.operator_shifts for select to authenticated
using (private.is_staff_or_admin() or operator_id = private.my_operator_id());
create policy "operator_shifts_staff_write" on public.operator_shifts for all to authenticated using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

-- =========================================================================
-- BOOKINGS, REQUESTS, QUEUE & ASSIGNMENTS
-- =========================================================================
create policy "booking_requests_select_scoped" on public.booking_requests for select to authenticated
using (private.is_staff_or_admin() or farmer_id = private.my_farmer_id() or created_by = (select auth.uid()));
create policy "booking_requests_insert_scoped" on public.booking_requests for insert to authenticated
with check (private.is_staff_or_admin() or farmer_id = private.my_farmer_id() or created_by = (select auth.uid()));
create policy "booking_requests_staff_update" on public.booking_requests for update to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

create policy "bookings_select_scoped" on public.bookings for select to authenticated
using (
  private.is_staff_or_admin()
  or farmer_id = private.my_farmer_id()
  or exists (
    select 1 from public.booking_assignments ba
    where ba.booking_id = bookings.id and ba.operator_id = private.my_operator_id()
  )
);
create policy "bookings_staff_write" on public.bookings for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

create policy "booking_queue_select_scoped" on public.booking_queue for select to authenticated
using (
  private.is_staff_or_admin()
  or exists (select 1 from public.bookings b where b.id = booking_queue.booking_id and b.farmer_id = private.my_farmer_id())
);
create policy "booking_queue_admin_write" on public.booking_queue for all to authenticated
using (private.is_admin()) with check (private.is_admin());

create policy "assignments_select_scoped" on public.booking_assignments for select to authenticated
using (
  private.is_staff_or_admin()
  or operator_id = private.my_operator_id()
  or exists (select 1 from public.bookings b where b.id = booking_assignments.booking_id and b.farmer_id = private.my_farmer_id())
);
create policy "assignments_staff_write" on public.booking_assignments for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

-- =========================================================================
-- JOBS, PHOTOS, CONFIRMATIONS & FUEL
-- =========================================================================
create policy "jobs_select_scoped" on public.jobs for select to authenticated
using (
  private.is_staff_or_admin()
  or operator_id = private.my_operator_id()
  or exists (select 1 from public.bookings b where b.id = jobs.booking_id and b.farmer_id = private.my_farmer_id())
);
create policy "jobs_write_scoped" on public.jobs for all to authenticated
using (private.is_staff_or_admin() or operator_id = private.my_operator_id())
with check (private.is_staff_or_admin() or operator_id = private.my_operator_id());

create policy "job_measurements_scoped" on public.job_measurements for all to authenticated
using (
  private.is_staff_or_admin()
  or exists (select 1 from public.jobs j where j.id = job_measurements.job_id and j.operator_id = private.my_operator_id())
)
with check (
  private.is_staff_or_admin()
  or exists (select 1 from public.jobs j where j.id = job_measurements.job_id and j.operator_id = private.my_operator_id())
);

create policy "job_photos_scoped" on public.job_photos for all to authenticated
using (
  private.is_staff_or_admin()
  or exists (
    select 1 from public.jobs j
    left join public.bookings b on b.id = j.booking_id
    where j.id = job_photos.job_id
      and (j.operator_id = private.my_operator_id() or b.farmer_id = private.my_farmer_id())
  )
)
with check (
  private.is_staff_or_admin()
  or exists (select 1 from public.jobs j where j.id = job_photos.job_id and j.operator_id = private.my_operator_id())
);

create policy "farmer_confirmations_scoped" on public.farmer_confirmations for select to authenticated
using (
  private.is_staff_or_admin()
  or farmer_id = private.my_farmer_id()
  or exists (select 1 from public.jobs j where j.id = farmer_confirmations.job_id and j.operator_id = private.my_operator_id())
);
create policy "farmer_confirmations_insert_scoped" on public.farmer_confirmations for insert to authenticated
with check (
  private.is_staff_or_admin()
  or farmer_id = private.my_farmer_id()
  or exists (select 1 from public.jobs j where j.id = farmer_confirmations.job_id and j.operator_id = private.my_operator_id())
);

create policy "fuel_logs_select_scoped" on public.fuel_logs for select to authenticated
using (private.is_staff_or_admin() or operator_id = private.my_operator_id());
create policy "fuel_logs_insert_scoped" on public.fuel_logs for insert to authenticated
with check (private.is_staff_or_admin() or operator_id = private.my_operator_id());
create policy "fuel_logs_admin_update" on public.fuel_logs for update to authenticated
using (private.is_admin()) with check (private.is_admin());

-- =========================================================================
-- TOOLS, CHECKOUTS, MAINTENANCE & SPARE PARTS
-- =========================================================================
create policy "tool_checkouts_select_scoped" on public.tool_checkouts for select to authenticated
using (private.is_staff_or_admin() or farmer_id = private.my_farmer_id());
create policy "tool_checkouts_staff_write" on public.tool_checkouts for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

create policy "tool_returns_staff_all" on public.tool_returns for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());
create policy "tool_deposits_staff_all" on public.tool_deposits for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());
create policy "tool_damage_staff_all" on public.tool_damage_records for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

create policy "maintenance_staff_all" on public.maintenance_records for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());
create policy "breakdown_select_scoped" on public.breakdown_reports for select to authenticated
using (private.is_staff_or_admin() or reported_by_operator_id = private.my_operator_id());
create policy "breakdown_insert_scoped" on public.breakdown_reports for insert to authenticated
with check (private.is_staff_or_admin() or reported_by_operator_id = private.my_operator_id());
create policy "breakdown_admin_update" on public.breakdown_reports for update to authenticated
using (private.is_admin()) with check (private.is_admin());

create policy "spare_parts_staff_all" on public.spare_parts for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());
create policy "spare_part_movements_staff_all" on public.spare_part_movements for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

-- =========================================================================
-- BILLING, PAYMENTS & IMMUTABLE FARMER LEDGER
-- =========================================================================
create policy "invoices_select_scoped" on public.invoices for select to authenticated
using (private.is_staff_or_admin() or farmer_id = private.my_farmer_id());
create policy "invoices_staff_write" on public.invoices for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

create policy "invoice_items_select_scoped" on public.invoice_items for select to authenticated
using (
  private.is_staff_or_admin()
  or exists (select 1 from public.invoices i where i.id = invoice_items.invoice_id and i.farmer_id = private.my_farmer_id())
);
create policy "invoice_items_staff_write" on public.invoice_items for all to authenticated
using (private.is_staff_or_admin()) with check (private.is_staff_or_admin());

create policy "payments_select_scoped" on public.payments for select to authenticated
using (private.is_staff_or_admin() or farmer_id = private.my_farmer_id());
create policy "payments_staff_insert" on public.payments for insert to authenticated
with check (private.is_staff_or_admin());

-- Strictly immutable ledger: SELECT + INSERT only (never UPDATE / DELETE)
create policy "farmer_ledger_select_scoped" on public.farmer_ledger for select to authenticated
using (private.is_staff_or_admin() or farmer_id = private.my_farmer_id());
create policy "farmer_ledger_staff_insert" on public.farmer_ledger for insert to authenticated
with check (private.is_staff_or_admin());

-- =========================================================================
-- OWNER FINANCE (ADMIN ONLY, OPERATOR CAN VIEW OWN WAGES)
-- =========================================================================
create policy "operator_work_logs_scoped" on public.operator_work_logs for select to authenticated
using (private.is_admin() or operator_id = private.my_operator_id());
create policy "operator_work_logs_admin_write" on public.operator_work_logs for all to authenticated
using (private.is_admin()) with check (private.is_admin());

create policy "operator_payments_scoped" on public.operator_payments for select to authenticated
using (private.is_admin() or operator_id = private.my_operator_id());
create policy "operator_payments_admin_write" on public.operator_payments for all to authenticated
using (private.is_admin()) with check (private.is_admin());

create policy "loans_admin_all" on public.loans for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "emi_payments_admin_all" on public.emi_payments for all to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "subsidy_claims_admin_all" on public.subsidy_claims for all to authenticated using (private.is_admin()) with check (private.is_admin());

-- =========================================================================
-- PRIVATE STORAGE BUCKETS
-- =========================================================================
insert into storage.buckets (id, name, public)
values
  ('field-photos', 'field-photos', false),
  ('voice-notes', 'voice-notes', false),
  ('receipts', 'receipts', false),
  ('subsidy-docs', 'subsidy-docs', false)
on conflict (id) do nothing;

-- Basic authenticated storage policies (staff/admin full; operator can upload field-photos)
create policy "storage_field_photos_read" on storage.objects for select to authenticated
using (bucket_id = 'field-photos');
create policy "storage_field_photos_insert" on storage.objects for insert to authenticated
with check (bucket_id = 'field-photos' and (private.is_staff_or_admin() or private.current_user_role() = 'operator'));

create policy "storage_voice_notes_staff" on storage.objects for all to authenticated
using (bucket_id = 'voice-notes' and private.is_staff_or_admin())
with check (bucket_id = 'voice-notes' and private.is_staff_or_admin());

create policy "storage_receipts_staff_or_op" on storage.objects for insert to authenticated
with check (bucket_id = 'receipts' and (private.is_staff_or_admin() or private.current_user_role() = 'operator'));
create policy "storage_receipts_read_staff" on storage.objects for select to authenticated
using (bucket_id = 'receipts' and private.is_staff_or_admin());

create policy "storage_subsidy_docs_admin" on storage.objects for all to authenticated
using (bucket_id = 'subsidy-docs' and private.is_admin())
with check (bucket_id = 'subsidy-docs' and private.is_admin());
