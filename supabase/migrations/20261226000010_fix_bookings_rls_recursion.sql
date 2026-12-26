-- KHETPILOT — Fix infinite recursion in bookings RLS policy
-- Root cause: bookings_select_scoped queried booking_assignments, whose
-- assignments_select_scoped policy queried bookings, causing a circular loop.
-- Fix: Use a SECURITY DEFINER helper in private schema to check operator assignment
-- without re-entering booking_assignments RLS.

create or replace function private.is_operator_assigned_to_booking(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.booking_assignments ba
    where ba.booking_id = p_booking_id
      and ba.operator_id = private.my_operator_id()
  );
$$;

revoke all on function private.is_operator_assigned_to_booking(uuid) from public, anon;
grant execute on function private.is_operator_assigned_to_booking(uuid) to authenticated;

drop policy if exists "bookings_select_scoped" on public.bookings;
create policy "bookings_select_scoped" on public.bookings
for select to authenticated
using (
  private.is_staff_or_admin()
  or farmer_id = private.my_farmer_id()
  or private.is_operator_assigned_to_booking(id)
);
