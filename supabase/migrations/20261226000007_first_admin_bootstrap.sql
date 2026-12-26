-- KHETPILOT — Secure One-Time First-Admin Bootstrap Migration
-- Non-destructive: Does NOT drop trg_prevent_role_self_escalation,
-- does NOT disable RLS, and does NOT weaken any existing policy.
--
-- Why this exists:
--   In 20261226000002_rls_and_security.sql, trg_prevent_role_self_escalation
--   checks private.is_admin(), which relies on auth.uid(). In the Supabase
--   SQL Editor, auth.uid() is NULL, so promoting the very first admin via a
--   plain UPDATE is blocked with P0001.
--
-- Security guarantees:
--   1. Bootstrap state table and function live in the unexposed `private` schema.
--   2. EXECUTE is revoked from PUBLIC, anon, and authenticated.
--   3. Checks session_user IN ('postgres', 'supabase_admin') — API callers
--      (session_user = 'authenticator') can NEVER trigger bootstrap.
--   4. Verifies exact match of (id, lower(email)) and email_confirmed_at in auth.users.
--   5. One-time permanent lock in private.bootstrap_state (with row lock FOR UPDATE).
--      Even if the first admin is later demoted/deleted, bootstrap cannot re-run.
--   6. Also blocks bootstrap if any profile already has role = 'admin'.
--   7. Uses a transaction-local flag reset immediately after the single UPDATE.
--   8. Records the event in public.audit_logs.

create schema if not exists private;

-- 1. Single-row permanent lock table inside `private` schema
create table if not exists private.bootstrap_state (
  id boolean primary key default true check (id = true),
  bootstrap_completed_at timestamptz,
  bootstrapped_user_id uuid references auth.users(id) on delete set null,
  bootstrapped_email text,
  completed_by_session_user text
);

alter table private.bootstrap_state enable row level security;
revoke all on table private.bootstrap_state from public, anon, authenticated;

insert into private.bootstrap_state (id)
values (true)
on conflict (id) do nothing;

-- 2. Narrow, in-place replacement of trigger function (trigger itself is NOT dropped)
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bootstrap_done timestamptz;
begin
  if new.role is distinct from old.role then
    -- Normal path: an already-authenticated admin changing roles (e.g. via /admin/team)
    if private.is_admin() then
      return new;
    end if;

    -- One-time first-admin bootstrap path:
    -- Strictly requires ALL of the following simultaneously:
    --   a) Invoked inside private.bootstrap_first_admin() (transaction-local flag = 'true')
    --   b) Database session user is postgres/supabase_admin (never PostgREST authenticator)
    --   c) Target role is strictly 'admin'
    --   d) Permanent bootstrap lock has not been used yet
    --   e) Zero admin accounts currently exist in public.profiles
    if current_setting('app.khetpilot_bootstrap_active', true) = 'true'
       and session_user in ('postgres', 'supabase_admin')
       and new.role = 'admin'::public.app_role
    then
      select bootstrap_completed_at into v_bootstrap_done
      from private.bootstrap_state
      where id = true;

      if v_bootstrap_done is null
         and not exists (
           select 1 from public.profiles where role = 'admin'::public.app_role
         )
      then
        return new;
      end if;
    end if;

    raise exception 'Only an authorized admin can change user roles.';
  end if;

  return new;
end;
$$;

-- Re-assert execute restriction on trigger function
revoke execute on function public.prevent_role_self_escalation() from public, anon, authenticated;

-- 3. Trusted, one-time first-admin bootstrap function (in unexposed `private` schema)
create or replace function private.bootstrap_first_admin(
  p_user_id uuid,
  p_email text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state private.bootstrap_state%rowtype;
  v_auth_email text;
  v_email_confirmed_at timestamptz;
  v_old_role public.app_role;
  v_admin_count bigint;
  v_normalized_email text := lower(trim(coalesce(p_email, '')));
begin
  -- Guard 1: Only direct database owners (SQL Editor / psql), never API callers
  if session_user not in ('postgres', 'supabase_admin') then
    raise exception 'Forbidden: bootstrap_first_admin may only be run by a trusted database owner session.';
  end if;

  -- Guard 2: Validate inputs
  if p_user_id is null or v_normalized_email = '' then
    raise exception 'Both p_user_id and p_email are required.';
  end if;

  -- Guard 3: Serialize concurrent calls and enforce permanent one-time lock
  select * into v_state
  from private.bootstrap_state
  where id = true
  for update;

  if not found then
    insert into private.bootstrap_state (id) values (true)
    returning * into v_state;
  end if;

  if v_state.bootstrap_completed_at is not null then
    raise exception 'First-admin bootstrap was already completed at % for % and is permanently locked.',
      v_state.bootstrap_completed_at, v_state.bootstrapped_email;
  end if;

  -- Guard 4: Refuse if any admin already exists in public.profiles
  select count(*) into v_admin_count
  from public.profiles
  where role = 'admin'::public.app_role;

  if v_admin_count > 0 then
    raise exception 'An admin account already exists (% found). Use /admin/team as that admin instead.', v_admin_count;
  end if;

  -- Guard 5: Verify target identity in auth.users (exact UUID + email + confirmed email)
  select lower(email), email_confirmed_at
  into v_auth_email, v_email_confirmed_at
  from auth.users
  where id = p_user_id;

  if v_auth_email is null then
    raise exception 'No auth.users record found for user id %.', p_user_id;
  end if;

  if v_auth_email <> v_normalized_email then
    raise exception 'Email mismatch: provided email does not match auth.users for id %.', p_user_id;
  end if;

  if v_email_confirmed_at is null then
    raise exception 'Target email is not confirmed in auth.users yet. Confirm the user email in Authentication -> Users first.';
  end if;

  -- Guard 6: Verify corresponding profile row exists
  select role into v_old_role
  from public.profiles
  where id = p_user_id;

  if not found then
    raise exception 'No public.profiles record found for user id %.', p_user_id;
  end if;

  -- Perform single transaction-scoped promotion and immediately clear flag
  perform set_config('app.khetpilot_bootstrap_active', 'true', true);

  update public.profiles
  set role = 'admin'::public.app_role,
      updated_at = now()
  where id = p_user_id;

  perform set_config('app.khetpilot_bootstrap_active', 'false', true);

  -- Permanently lock bootstrap state
  update private.bootstrap_state
  set bootstrap_completed_at = now(),
      bootstrapped_user_id = p_user_id,
      bootstrapped_email = v_auth_email,
      completed_by_session_user = session_user
  where id = true;

  -- Record immutable audit log
  insert into public.audit_logs (
    actor_id,
    action,
    entity_type,
    entity_id,
    reason,
    old_values,
    new_values
  )
  values (
    p_user_id,
    'FIRST_ADMIN_BOOTSTRAP',
    'profiles',
    p_user_id,
    'One-time trusted SQL Editor first-admin bootstrap',
    jsonb_build_object('role', v_old_role),
    jsonb_build_object('role', 'admin', 'email', v_auth_email)
  );

  return jsonb_build_object(
    'ok', true,
    'user_id', p_user_id,
    'email', v_auth_email,
    'previous_role', v_old_role,
    'new_role', 'admin',
    'bootstrap_locked', true
  );
exception
  when others then
    perform set_config('app.khetpilot_bootstrap_active', 'false', true);
    raise;
end;
$$;

-- Never allow public/anon/authenticated callers to invoke bootstrap
revoke all on function private.bootstrap_first_admin(uuid, text) from public, anon, authenticated;
