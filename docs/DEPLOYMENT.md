# KHETPILOT — Production Deployment Guide (GitHub + Vercel + Supabase)

> [!IMPORTANT]
> Never pretend deployment succeeded without checking the live URL, auth flow, and database read/write directly. This repository is ready for Vercel + Supabase deployment once you add your project credentials.

## 1. Push Code to GitHub

```bash
git add .
git commit -m "Build KHETPILOT agricultural equipment rental platform"
git branch -M main
git remote add origin https://github.com/<your-username>/khetpilot.git
git push -u origin main
```

Confirm `.env` is ignored by `.gitignore` and never committed.

## 2. Hosted Supabase Setup

1. Create a Supabase project (region: **Mumbai `ap-south-1`** recommended for Indore latency).
2. Run SQL scripts in SQL Editor:
   - `supabase/migrations/20261226000001_initial_schema.sql`
   - `supabase/migrations/20261226000002_rls_and_security.sql`
   - `supabase/seed.sql` (optional initial inventory & demo records)
3. Verify private Storage buckets (`field-photos`, `voice-notes`, `receipts`, `subsidy-docs`).
4. Copy **Project URL** and **Publishable Key**.
5. Configure Auth Redirect URLs for your Vercel domain.

## 3. Vercel Frontend Deployment

1. Go to [Vercel](https://vercel.com/new) and import your GitHub repository.
2. Settings:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_BUSINESS_PHONE`
   - `VITE_BUSINESS_WHATSAPP`
4. `vercel.json` is already included with SPA rewrite rules so direct links like `/farmer/book` and `/admin/khata` work properly on reload.
5. Click **Deploy**.

## 4. Post-Deployment Verification Checklist

- [ ] Landing page loads over HTTPS with zero console errors.
- [ ] Language switcher (`हिन्दी | English`) works on live site.
- [ ] Farmer registration creates a `farmer` profile in Supabase `profiles`.
- [ ] Login persists session across refresh.
- [ ] Creating a booking request writes a row to `booking_requests`.
- [ ] Admin dashboard reads real rows from Supabase (`Live Supabase` badge visible).
- [ ] Mobile `tel:` dialer link opens properly on Android Chrome.
