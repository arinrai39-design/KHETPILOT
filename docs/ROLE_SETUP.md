# KHETPILOT — 4-Role ERP Setup, Routes & Testing Guide

## 1. Dashboard Route Map (Strict 4-Role Separation)

| Role | Default Redirect After Login | Dedicated Portal Routes |
|---|---|---|
| **Admin / Owner (`admin`)** | `/admin` | `/admin`, `/admin/live`, `/admin/bookings`, `/admin/queue`, `/admin/schedule`, `/admin/farmers`, `/admin/villages`, `/admin/fleet`, `/admin/fuel`, `/admin/tools`, `/admin/maintenance`, `/admin/khata`, `/admin/finance`, `/admin/team`, `/admin/analytics`, `/admin/notifications`, `/admin/settings` |
| **Office Staff (`staff`)** | `/staff` | `/staff`, `/staff/live`, `/staff/bookings`, `/staff/queue`, `/staff/schedule`, `/staff/farmers`, `/staff/fleet`, `/staff/tools`, `/staff/khata`, `/staff/notifications` *(No Admin settings, role management, EMIs, subsidy, or audit logs)* |
| **Operator (`operator`)** | `/operator` | `/operator` *(Today/Upcoming/Completed/Wages + 8-button live GPS)*, `/operator/breakdown` *(Breakdown / Delay report)* |
| **Farmer (`farmer`)** | `/farmer` | `/farmer` *(Hindi-first cards + equipment search)*, `/farmer/book`, `/farmer/bookings`, `/farmer/track/:bookingId` *(Leaflet live map + 15-stage timeline)*, `/farmer/fields` *(Map pin picker)*, `/farmer/payments`, `/farmer/account` |

## 2. Promote First Admin Account in Live Supabase (Secure One-Time Bootstrap)

By security design, **public signup always assigns `role = 'farmer'`**, and the trigger `trg_prevent_role_self_escalation` blocks direct role changes whenever `auth.uid()` is not an existing admin — including a plain `UPDATE public.profiles SET role = 'admin'` in the SQL Editor (`ERROR: P0001`).

Use the **one-time, permanently locked bootstrap function** (`private.bootstrap_first_admin`) instead. It lives in the unexposed `private` schema, requires a `postgres` SQL Editor session, verifies your exact `auth.users` UUID + email + confirmed email status, writes an audit log, and permanently locks itself after one successful run.

### Step-by-Step Instructions (Supabase Dashboard → SQL Editor)

1. **Apply the migration (once):**
   - Open **Supabase Dashboard → SQL Editor → New query**.
   - Paste the full contents of `supabase/migrations/20261226000007_first_admin_bootstrap.sql`.
   - Click **Run**. *(Safe & non-destructive: keeps all RLS policies and `trg_prevent_role_self_escalation` enabled.)*

2. **Confirm your user's UUID and email:**
   - Open **Authentication → Users** (or run this read-only query in SQL Editor):
     ```sql
     select u.id, u.email, u.email_confirmed_at, p.role
     from auth.users u
     join public.profiles p on p.id = u.id
     order by u.created_at asc;
     ```
   - Verify `email_confirmed_at` is **not null**. (If it is null, confirm the user's email first in **Authentication → Users**.)

3. **Run the one-time bootstrap (replace UUID and email with yours):**
   ```sql
   select private.bootstrap_first_admin(
     'YOUR-USER-UUID-HERE'::uuid,
     'your-email@example.com'
   );
   ```
   - Expected output: a JSON object showing `"ok": true`, `"new_role": "admin"`, `"bootstrap_locked": true`.

4. **Verify lock & role (optional read-only check):**
   ```sql
   select id, role, full_name from public.profiles where id = 'YOUR-USER-UUID-HERE'::uuid;
   select * from private.bootstrap_state;
   select action, entity_type, reason, created_at
   from public.audit_logs
   where action = 'FIRST_ADMIN_BOOTSTRAP';
   ```
   - Trying to run `private.bootstrap_first_admin(...)` a second time will now fail with `permanently locked`.

Once signed in as `admin`, you can assign `staff`, `operator`, or `admin` roles to any other registered user directly inside **`/admin/team`** (still strictly guarded by RLS + `trg_prevent_role_self_escalation`).

## 3. Supabase Realtime Publication

Migration `supabase/migrations/20261226000006_erp_realtime_publication.sql` enables Realtime on:
- `gps_tracking_points`
- `job_timeline_events`
- `bookings`
- `payments`
- `farmer_ledger`
- `machines`
- `fuel_logs`
- `maintenance_records`
- `notifications`

## 4. Test Account Setup Checklist

1. Configure **Authentication → URL Configuration** in Supabase Dashboard:
   - Site URL: `http://localhost:5173` (or your Vercel HTTPS domain)
   - Redirect URLs: `http://localhost:5173/**`, `https://YOUR_VERCEL_DOMAIN/**`
2. Sign up 4 test accounts via `/register` (all start safely as `farmer`).
3. Promote Account #1 to `admin` via SQL Editor above.
4. Login as `admin` → open **`/admin/team`** → assign Account #2 as `staff`, Account #3 as `operator`, leave Account #4 as `farmer`.
5. Log out & sign in with each account to confirm automatic redirects:
   - `admin` → `/admin`
   - `staff` → `/staff`
   - `operator` → `/operator`
   - `farmer` → `/farmer`
6. Confirm cross-role denial: opening `/admin/settings` or `/admin/team` as `staff`/`farmer`/`operator` redirects back to their own portal.
