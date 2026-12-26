-- KHETPILOT — Security Hardening Migration
-- Mirrors live Supabase migration `harden_functions_and_extensions`.

create schema if not exists extensions;
alter extension btree_gist set schema extensions;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.prevent_role_self_escalation() from public, anon, authenticated;
revoke execute on function public.prevent_assignment_conflict() from public, anon, authenticated;
revoke execute on function public.on_breakdown_created() from public, anon, authenticated;
