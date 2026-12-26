# KHETPILOT — Testing & Verification Guide

## 1. Automated Build & Sanity Checks

```bash
npm run build
```

Verify that:
- Zero bundler or JSX errors occur.
- `dist/` contains `index.html`, CSS, and JS bundles.
- No `service_role` keys or hardcoded passwords exist in `src/`.

## 2. Functional Test Checklist

| Area | Test Case | Expected Result |
|---|---|---|
| Language | Switch `हिन्दी | English`, reload page | Selected language persists, Hindi Devanagari renders cleanly |
| Theme | Toggle Light / Dark / System, reload page | No white flash, all contrast readable |
| Call Now | Click `कॉल करें` on mobile / desktop | `href="tel:+91..."` on mobile; copy-number fallback + toast on desktop |
| WhatsApp | Click WhatsApp button on a booking | Opens `wa.me/91...` with URL-encoded Hindi booking details |
| Bigha Conversion | Enter 4 bigha in village A (factor 0.625) vs village B (factor 0.5) | Canonical `area_acres` saves as `2.50` vs `2.00` acres |
| Farmer Booking | Complete 5-step Hindi wizard | Booking appears with status `new`, Hindi confirmation shown |
| Fair Queue | Trigger 100 mm rainfall surge simulation | Requests ranked transparently with reason text; override requires reason and logs audit |
| Scheduling | Attempt overlapping assignment for same tractor/operator | Blocked by conflict validator (UI + Postgres trigger) |
| Operator Mode | Start meter `1240.5`, end meter `1243.5`, idle `0.5` | Engine hrs = `3.0`, billable hrs exclude disputed idle time |
| Tools & Deposit | Return sprayer 2 days late with ₹150 damage | Late fee + damage deducted from ₹1,000 deposit; net refund shown |
| Breakdown | Report breakdown on TR-04 | Status changes to `breakdown`, unavailable for scheduling, linked jobs highlighted |
| Digital Khata | Record partial UPI payment | Ledger appends credit entry; historical debit rows stay intact |
| Straw Reaper | Complete combine harvester job with follow-up checked | Linked straw reaper booking request created |
| Security (RLS) | Login as `farmer`, try querying another farmer's ledger | Returns 0 rows / denied |
| Security (Role) | Signup via public registration form | Profile created strictly with `role = 'farmer'` |
| KhetTrack Timeline | Progress booking from Request → Confirmed → Assigned → Journey → Work → Completed | All completed dots turn green with timestamps; no duplicates; upcoming grey |
| KhetTrack GPS | Operator starts/stops location sharing on mobile HTTPS | Coordinates persist in `gps_tracking_points`; stop button clears watcher; stops on completion |
| KhetTrack Permission Denied | Deny browser geolocation prompt | Clear Hindi/English error banner shown; no fake live movement |
| KhetTrack Stale/Offline | Disconnect internet or stop updates > 3 min | Stale warning or offline banner shown with last known timestamp |
| KhetTrack Breakdown | Submit Breakdown or Delay from Operator mode | Timeline warning banner appears; machine locked for breakdown; Admin can assign replacement preserving history |
| KhetTrack RLS Privacy | Unauthenticated or other farmer queries `gps_tracking_points` / `job_timeline_events` | Returns 0 rows / denied |

## 3. Supabase Security SQL Verification

After running migrations in Supabase SQL Editor, verify RLS coverage:

```sql
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;
```

Every row must show `rowsecurity = true`.

## 4. Unauthorized Role Escalation Check

Ensure a logged-in `farmer` cannot update their own role:

```sql
-- Execute as authenticated farmer JWT — must fail via RLS / trigger:
update public.profiles set role = 'admin' where id = auth.uid();
```
