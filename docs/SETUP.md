# KHETPILOT — Local Setup Guide

## 1. Prerequisites
- Node.js 20+ (tested on v22)
- npm 10+
- A Supabase account (free tier works for staging)

## 2. Install & Run Locally

```bash
npm install
cp .env.example .env
npm run dev
```

App URL: `http://localhost:5173`

> [!NOTE]
> If `.env` does not contain live Supabase keys yet, KHETPILOT automatically starts in **Interactive Demo Sandbox** mode using realistic Dharti Agri Rentals data saved in `localStorage`. A clear banner marks Demo Mode so you never confuse sandbox data with live Supabase records.

## 3. Connect Live Supabase Backend

1. Create a new project in [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor** and run in order:
   - `supabase/migrations/20261226000001_initial_schema.sql`
   - `supabase/migrations/20261226000002_rls_and_security.sql`
   - (Optional for demo records) `supabase/seed.sql`
3. Open **Storage** and confirm these private buckets exist:
   - `field-photos`
   - `voice-notes`
   - `receipts`
   - `subsidy-docs`
4. Open **Project Settings → API Keys** and copy:
   - Project URL → `VITE_SUPABASE_URL`
   - Publishable key (starts with `sb_publishable_...`) → `VITE_SUPABASE_PUBLISHABLE_KEY`
   > Never put `service_role` or secret keys in `.env` or frontend code.
5. In **Authentication → URL Configuration**, add:
   - Site URL: your local/production URL
   - Redirect URLs: `http://localhost:5173/**`, `https://your-domain.vercel.app/**`
6. Create your first Admin account:
   - Sign up normally (gets safe default role `farmer`).
   - Then run this once in **Supabase SQL Editor** using your user email:
     ```sql
     update public.profiles
     set role = 'admin', full_name = 'Dharti Owner'
     where id = (select id from auth.users where email = 'you@example.com');
     ```

## 4. Environment Variables (`.env`)

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
VITE_BUSINESS_PHONE=+919826012345
VITE_BUSINESS_WHATSAPP=919826012345
```

## 5. KhetTrack Live GPS, Realtime & Routing Setup

1. **Migration:** Run `supabase/migrations/20261226000005_khettrack_realtime_and_journey.sql` (already applied on project `gksfqkppdcdkarwyekla`).
2. **Supabase Realtime:** In **Database → Publications → `supabase_realtime`**, confirm `gps_tracking_points` and `job_timeline_events` are toggled ON (migration enables both automatically).
3. **Mobile GPS Testing (HTTPS required):** Modern mobile browsers require HTTPS for `navigator.geolocation`. Test Operator live GPS either on `localhost` or on your deployed Vercel HTTPS URL. Keep the browser tab active — background tracking is not guaranteed by mobile browsers.
4. **Maps & Routing:** Map tiles use OpenStreetMap via Leaflet (no API key required). Driving route/ETA uses the public OSRM endpoint (`router.project-osrm.org`). If OSRM is unavailable or rate-limited, KHETPILOT automatically falls back to straight-line distance with **no invented ETA**.
5. **Demo Mode for Hackathon Judging:** When live Supabase env keys are unset, Farmer tracking (`/farmer/track/:id`) and Operator mode show a permanent **`DEMO MODE`** badge and let you step through predefined Indore → Sanwer coordinates without touching real GPS tables.
