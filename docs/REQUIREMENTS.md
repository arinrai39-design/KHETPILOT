# KHETPILOT — Functional & Non-Functional Requirements

**Business:** Dharti Agri Rentals  
**Location:** Near Indore, Madhya Pradesh, India  
**Tagline:** *From First Booking to Final Payment.*  
**Platform Version:** 1.0.0

> [!NOTE]
> **Source Transparency:** No external PDF file was attached to the workspace or conversation during build time. All business requirements below are derived directly from the detailed problem statement provided in the KHETPILOT master specification. When you upload the original PDF, cross-check line items against `docs/REQUIREMENT_TRACEABILITY.md`.

## 1. Business Scale & Context

| Dimension | Baseline Scope |
|---|---|
| Farmers served | ~1,200 farmers (returning profiles reused) |
| Service coverage | 40 villages around Indore, Madhya Pradesh |
| Main crop seasons | Kharif / Monsoon (**Soybean**), Rabi / Winter (**Wheat**) |
| Tractors | 8 tractors |
| Seed drills | 5 seed drills |
| Combine harvesters | 2 combine harvesters |
| Straw reapers | 2 straw reapers |
| Small tools | Battery sprayers, water pumps, accessories |
| Operators | 10 trained machine operators |

## 2. Initial Rental Pricing (Admin Configurable, Historical Snapshots Preserved)

| Equipment Category | Default Rate | Unit | Inclusions | Refundable Deposit |
|---|---|---|---|---|
| Tractor + Rotavator | ₹1,000 | per hour | Tractor, rotavator, operator, diesel | — |
| Seed Drill | ₹900 | per acre | Seed drill, tractor, operator | — |
| Combine Harvester | ₹2,000 | per acre | Combine harvester, operator | — |
| Straw Reaper | Configurable (e.g., ₹1,200) | per acre | Straw reaper, tractor, operator | — |
| Small Tools (Battery Sprayer / Water Pump) | ₹300 | per day | Tool unit | ₹1,000 |

All historical bookings store a `rate_snapshot` at confirmation time so future Admin price edits never rewrite old bills or ledger history.

## 3. Core Functional Requirements

### FR-01: Identity, Auth & RBAC
- Four roles: `admin` (Owner), `staff` (Office Staff), `operator`, `farmer`.
- Supabase Auth with email/password, session persistence, forgot/reset password, and protected routes.
- Self-signup creates only a `farmer` profile (enforced by database trigger + RLS). Privileged roles (`admin`, `staff`, `operator`) can only be assigned by an authorized administrator via `app_metadata` / DB administration.

### FR-02: Farmer-First Multilingual Experience (Hindi + English)
- Full Hindi (default for farmer mode) and English localization across navigation, buttons, forms, errors, statuses, receipts, invoices, notifications, and help pages.
- Persistent language preference via `localStorage` and synced to farmer profile when authenticated.
- Fonts: `Noto Sans Devanagari` for Hindi Unicode + `Inter` / `Manrope` for English.

### FR-03: One-Tap Calling & WhatsApp Integration
- Reusable `CallButton` using `<a href="tel:+91XXXXXXXXXX">` for mobile dialers and copy-number fallback on desktop.
- Indian phone validation (`+91` normalization, 10-digit mobile starting with 6–9).
- Click-to-WhatsApp (`https://wa.me/91XXXXXXXXXX?text=...`) with pre-filled Hindi booking details.
- Voice note audio upload & playback linked to booking requests, plus manual written summary by staff (no fake automatic transcription claims).
- No claim of automated calling or WhatsApp Business API delivery unless explicitly configured.

### FR-04: Farmer 360 & Village / Field Management
- Manage 40 villages with configurable `bigha_to_acre_factor` per village (no hardcoded universal bigha conversion), travel time minutes from hub/cluster, availability, and agreed group rates.
- Farmer fields store canonical `area_acres`, `reported_area`, `reported_unit` (`bigha` | `acre`), current crop, and optional GPS coordinates.
- Returning farmers reuse saved fields, village, group, and contact details.

### FR-05: Booking Requests, Sources & Fair Queue Engine
- Intake sources: `phone_call`, `missed_call`, `whatsapp`, `walk_in`, `farmer_group`, `website`.
- Statuses: `new`, `under_review`, `queued`, `confirmed`, `assigned`, `in_progress`, `completed`, `cancelled`, `delayed`.
- Rainfall-spike scenario support (e.g., 100 mm rain → 20 seed-drill requests in 5 days with 8 tractors).
- Transparent queue scoring based on request timestamp, preferred date, machine/operator availability, travel time, village clustering, crop season, and approved group rate.
- Mandatory reason & audit log for any Admin queue override.

### FR-06: Smart Scheduling & Conflict Prevention
- Day, Week, Season, Machine Calendar, and Operator Calendar views.
- Database-level exclusion/overlap prevention for machine and operator double booking, maintenance windows, and unreasonable travel gaps.

### FR-07: Operator Mobile Field Mode
- Large touch-friendly workflow: assigned jobs → Call Farmer → starting hour meter → start job → completed area → actual working hours → idle/stuck time tracked separately → diesel usage → ending hour meter → upload finished field photo → farmer confirmation → complete job.
- Optional GPS capture (never mandatory).

### FR-08: Job Verification, Billing & Diesel Tracking
- Engine hours = `end_hour_meter - start_hour_meter`.
- Idle/stuck time is separated from billable time; disputed idle time is never auto-charged without an approved billing rule.
- Diesel logs linked to machine, job, operator, hour meter, quantity (L), cost (₹), receipt image, and date.
- Analytics for fuel per machine, fuel per job, fuel per hour, weekly/seasonal fuel cost.

### FR-09: Small Tools Checkout, Return & ₹1,000 Deposit Ledger
- Checkout condition, expected return date, ₹1,000 refundable deposit.
- Return condition, automatic late day calculation, late fee, damage deduction, refund calculation, and transparent deposit ledger.

### FR-10: Maintenance, Fleet Rescue & Spare Parts
- Engine-hour-based service intervals with due/overdue alerts.
- Breakdown workflow: Operator reports → machine locked unavailable → mechanic alert with Call Mechanic button → affected bookings surfaced → staff reassigns jobs → farmers notified → repair + spare parts recorded → clearance before return to `available`.
- Spare-part inventory with stock movements and low-stock alerts.

### FR-11: Straw Reaper Follow-Up
- After combine harvest job completion, prompt whether straw reaper is required, create a linked follow-up booking request, check availability, confirm, and track completion.

### FR-12: Digital Khata (Farmer Credit Ledger)
- Append-only financial ledger: opening balance, job charges, tool charges, late fees, damage deductions, cash/UPI payments, partial payments, crop-sale credit terms, adjustments, closing balance, due date.
- Never overwrite historical ledger rows.
- Village-wise outstanding dues and Hindi payment reminder templates (WhatsApp click-to-chat / call).

### FR-13: Owner Financial Management
- Income vs running costs by machine (diesel, maintenance, spare parts, operator wages).
- Tractor loan EMI tracking with reminders and paid history.
- 40% subsidy claim tracking for the new combine harvester (documents, application ref, status workflow, claimed vs received amount — never falsely marked approved).

### FR-14: Dharti Command Center & Notifications
- Database-driven KPIs and Recharts visualizations (revenue trends, machine-wise income vs cost, utilization, village-wise dues, demand & rainfall correlation, fuel consumption, operator workload, seasonal performance).
- In-app read/unread notification center covering bookings, queue, assignments, completions, breakdowns, payments, overdue tools, maintenance due, EMIs, and straw reaper follow-ups.

### FR-15: KhetTrack — Live GPS Tracking & Flipkart-Style Booking Journey
- **Farmer tracking (`/farmer/track/:bookingId`)**: Leaflet + OpenStreetMap map showing machine marker, farmer field destination pin, OSRM route (with graceful straight-line fallback & NO invented ETA), distance remaining, last GPS update timestamp, accuracy indicator, stale/offline/completed/no-GPS states, Call Operator, and Refresh Location.
- **Flipkart-style 15-stage vertical timeline**: Request Received → Under Review → Confirmed → Operator Assigned → Machine Assigned → Job Scheduled → Started Journey → On The Way → Reached Village → Reached Field → Field Work Started → Field Work Completed → Farmer Confirmation → Invoice Generated → Payment Completed. Powered by `public.job_timeline_events` with duplicate-milestone prevention.
- **Operator Live GPS Mode (`/operator`)**: Accept Job, Start Journey, Start/Stop Location Sharing (`navigator.geolocation.watchPosition`), Reached Village/Field, Start/Complete Field Work, privacy disclosure (active assigned jobs only; browser must stay open), and Breakdown/Delay report with optional photo.
- **Admin Live Operations (`/admin/live`)**: Multi-machine authorized map, active/travelling/stale/breakdown/completed filters, booking timeline drawer, replacement machine assignment preserving history, and audited internal notes.
- **Isolated Demo Mode**: Permanently labeled `DEMO MODE` route simulator strictly disabled when live Supabase is connected.

## 4. Non-Functional Requirements
- **Accessibility & Rural UX:** Large touch targets (≥ 44px), high contrast, simple Hindi vocabulary, lightweight pages suitable for low-cost Android devices and slow connections.
- **Security:** Supabase RLS on every table in `public`, `SECURITY INVOKER` views, no `service_role` in frontend, zero `user_metadata` auth checks, parameterized queries, validated forms (Zod), private Storage buckets with signed URLs.
- **Theming:** Light (`#F7F9F5` bg, `#173F2A` primary, `#24834A` brand, `#A3D977` accent) and Dark (`#101A15` bg, `#17231C` surface, `#67C587` brand) with no white flash on reload and `prefers-reduced-motion` support.
- **Auditability:** All financial ledger entries are immutable; queue overrides, rate changes, and breakdown clearances write to `audit_logs`.
