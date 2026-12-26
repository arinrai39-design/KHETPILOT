-- KHETPILOT — Operator Application & Admin Approval Workflow
-- Safe, additive migration:
--   - Does NOT drop trg_prevent_role_self_escalation
--   - Does NOT weaken RLS or alter existing accounts/roles
--   - Keeps public signup strictly role = 'farmer'
--   - Admin & Staff remain authorized internal roles only
--   - Guarantees unique operator_code via sequence (never silently skips operator creation)
--   - Rejects approval cleanly if applicant has no real phone number (no fabricated fallback)

-- 1. Dedicated table for operator applications (never alters existing profiles rows)
create table if not exists public.operator_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_operator_applications_status
  on public.operator_applications(status, created_at desc);

alter table public.operator_applications enable row level security;

-- Explicit grants (RLS enforces least privilege)
grant select on public.operator_applications to authenticated;
revoke insert, update, delete on public.operator_applications from public, anon, authenticated;

-- 2. RLS policies: applicant sees own row; Admin sees all. No client direct writes.
drop policy if exists "operator_applications_select_own_or_admin" on public.operator_applications;
create policy "operator_applications_select_own_or_admin" on public.operator_applications
for select to authenticated
using (user_id = (select auth.uid()) or private.is_admin());

-- 3. Deterministic sequence for unique operator codes (OP-100, OP-101, ...)
create sequence if not exists public.operator_code_seq start with 100 increment by 1 no cycle;
revoke all on sequence public.operator_code_seq from public, anon, authenticated;

do $$
declare
  v_max_num bigint;
begin
  select max((substring(operator_code from '^OP-(\d+)$'))::bigint)
  into v_max_num
  from public.operators
  where operator_code ~ '^OP-\d+$';

  if v_max_num is not null and v_max_num >= 100 then
    perform setval('public.operator_code_seq', v_max_num + 1, false);
  end if;
end $$;

-- 4. In-place update to handle_new_user():
--    STILL always forces role = 'farmer' in public.profiles.
--    Only creates a low-privilege 'pending' application row when requested_account_type = 'operator'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1));
  v_phone text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');
  v_lang text := case when (new.raw_user_meta_data ->> 'preferred_language') in ('hi', 'en')
                      then new.raw_user_meta_data ->> 'preferred_language'
                      else 'hi' end;
  v_requested text := lower(trim(coalesce(new.raw_user_meta_data ->> 'requested_account_type', 'farmer')));
begin
  -- Security invariant: NEVER assign admin, staff, or operator directly on signup
  insert into public.profiles (id, role, full_name, phone, preferred_language)
  values (new.id, 'farmer'::public.app_role, v_full_name, v_phone, v_lang)
  on conflict (id) do nothing;

  if v_requested = 'operator' then
    insert into public.operator_applications (user_id, full_name, phone, email, status)
    values (new.id, v_full_name, v_phone, lower(new.email), 'pending')
    on conflict (user_id) do nothing;

    insert into public.notifications (target_role, category, title_en, title_hi, body_en, body_hi, entity_type)
    values (
      'admin'::public.app_role,
      'operator_application',
      'New Operator application pending review',
      'नया ऑपरेटर आवेदन समीक्षा के लिए लंबित',
      coalesce(v_full_name, 'Applicant') || ' requested an Operator account.',
      coalesce(v_full_name, 'आवेदक') || ' ने ऑपरेटर खाते के लिए आवेदन किया है।',
      'operator_applications'
    );
  end if;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 5. Admin-only review RPC (Approve / Reject)
create or replace function public.review_operator_application(
  p_application_id uuid,
  p_decision text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin_id uuid := (select auth.uid());
  v_app public.operator_applications%rowtype;
  v_profile_phone text;
  v_phone text;
  v_clean_decision text := lower(trim(coalesce(p_decision, '')));
  v_clean_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_operator_id uuid;
  v_op_code text;
begin
  if v_admin_id is null or not private.is_admin() then
    raise exception 'Only an authorized admin can review operator applications.';
  end if;

  if v_clean_decision not in ('approved', 'rejected') then
    raise exception 'Invalid decision. Must be approved or rejected.';
  end if;

  select * into v_app
  from public.operator_applications
  where id = p_application_id
  for update;

  if not found then
    raise exception 'Operator application not found.';
  end if;

  if v_app.status <> 'pending' then
    raise exception 'This application has already been reviewed (status: %).', v_app.status;
  end if;

  if v_clean_decision = 'approved' then
    -- Require a real phone number (from application or existing profile); NEVER fabricate one
    select nullif(trim(coalesce(phone, '')), '')
    into v_profile_phone
    from public.profiles
    where id = v_app.user_id;

    v_phone := coalesce(nullif(trim(coalesce(v_app.phone, '')), ''), v_profile_phone);

    if v_phone is null then
      raise exception 'Phone number is required to approve an operator application. Ask the applicant to provide a valid phone number first.';
    end if;

    -- Link existing operator record or create a guaranteed unique one (never skip silently)
    select id, operator_code
    into v_operator_id, v_op_code
    from public.operators
    where profile_id = v_app.user_id;

    if v_operator_id is null then
      loop
        v_op_code := 'OP-' || lpad(nextval('public.operator_code_seq')::text, 3, '0');
        exit when not exists (
          select 1 from public.operators where operator_code = v_op_code
        );
      end loop;

      insert into public.operators (profile_id, operator_code, full_name, phone, is_available, status)
      values (
        v_app.user_id,
        v_op_code,
        coalesce(nullif(trim(v_app.full_name), ''), 'Operator'),
        v_phone,
        true,
        'active'
      )
      returning id into v_operator_id;

      if v_operator_id is null then
        raise exception 'Failed to create operator record for user %.', v_app.user_id;
      end if;
    end if;

    update public.operator_applications
    set status = 'approved',
        phone = v_phone,
        rejection_reason = null,
        reviewed_by = v_admin_id,
        reviewed_at = now(),
        updated_at = now()
    where id = p_application_id;

    -- Passes trg_prevent_role_self_escalation because caller is authenticated admin
    update public.profiles
    set role = 'operator'::public.app_role,
        updated_at = now()
    where id = v_app.user_id;

    insert into public.notifications (user_id, category, title_en, title_hi, body_en, body_hi, entity_type, entity_id)
    values (
      v_app.user_id,
      'operator_application',
      'Operator application approved!',
      'ऑपरेटर आवेदन स्वीकृत हो गया!',
      'You can now access the Operator Field Dashboard.',
      'अब आप ऑपरेटर फील्ड डैशबोर्ड खोल सकते हैं।',
      'operator_applications',
      v_app.id
    );

    insert into public.audit_logs (actor_id, action, entity_type, entity_id, reason, old_values, new_values)
    values (
      v_admin_id,
      'OPERATOR_APPROVED',
      'operator_applications',
      v_app.id,
      coalesce(v_clean_reason, 'Approved operator application'),
      jsonb_build_object('status', 'pending', 'role', 'farmer'),
      jsonb_build_object('status', 'approved', 'role', 'operator', 'user_id', v_app.user_id, 'operator_id', v_operator_id, 'operator_code', v_op_code)
    );
  else
    update public.operator_applications
    set status = 'rejected',
        rejection_reason = v_clean_reason,
        reviewed_by = v_admin_id,
        reviewed_at = now(),
        updated_at = now()
    where id = p_application_id;

    insert into public.notifications (user_id, category, title_en, title_hi, body_en, body_hi, entity_type, entity_id)
    values (
      v_app.user_id,
      'operator_application',
      'Operator application not approved',
      'ऑपरेटर आवेदन स्वीकृत नहीं हुआ',
      coalesce(v_clean_reason, 'You may continue using KHETPILOT as a Farmer.'),
      coalesce(v_clean_reason, 'आप किसान खाते के रूप में खेतपायलट का उपयोग जारी रख सकते हैं।'),
      'operator_applications',
      v_app.id
    );

    insert into public.audit_logs (actor_id, action, entity_type, entity_id, reason, old_values, new_values)
    values (
      v_admin_id,
      'OPERATOR_REJECTED',
      'operator_applications',
      v_app.id,
      coalesce(v_clean_reason, 'Rejected operator application'),
      jsonb_build_object('status', 'pending'),
      jsonb_build_object('status', 'rejected', 'user_id', v_app.user_id)
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'application_id', p_application_id,
    'user_id', v_app.user_id,
    'status', v_clean_decision,
    'operator_id', v_operator_id,
    'operator_code', v_op_code
  );
end;
$$;

revoke all on function public.review_operator_application(uuid, text, text) from public, anon;
grant execute on function public.review_operator_application(uuid, text, text) to authenticated;
