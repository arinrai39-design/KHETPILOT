# KHETPILOT — Database Schema & ER Diagram

All tables reside in `public`, use `UUID` primary keys (`gen_random_uuid()`), timezone-aware timestamps (`timestamptz`), `NUMERIC(12,2)` for money, and have Row Level Security (RLS) enabled.

## 1. Entity Relationship Diagram

```mermaid
erDiagram
  PROFILES ||--o| FARMERS : links
  PROFILES ||--o| OPERATORS : links
  VILLAGES ||--o{ FARMERS : home_village
  VILLAGES ||--o{ FIELDS : located_in
  FARMER_GROUPS ||--o{ FARMERS : belongs_to
  FARMERS ||--o{ FIELDS : owns
  MACHINE_TYPES ||--o{ MACHINES : classifies
  MACHINE_TYPES ||--o{ MACHINE_RATES : prices
  FARMERS ||--o{ BOOKING_REQUESTS : requests
  BOOKING_REQUESTS ||--o| BOOKINGS : converts_to
  BOOKINGS ||--o| BOOKING_QUEUE : queued_in
  BOOKINGS ||--o{ BOOKING_ASSIGNMENTS : assigns
  MACHINES ||--o{ BOOKING_ASSIGNMENTS : assigned_machine
  OPERATORS ||--o{ BOOKING_ASSIGNMENTS : assigned_operator
  BOOKINGS ||--o| JOBS : executes
  JOBS ||--o{ JOB_MEASUREMENTS : measures
  JOBS ||--o{ JOB_PHOTOS : documents
  JOBS ||--o| FARMER_CONFIRMATIONS : verified_by
  MACHINES ||--o{ FUEL_LOGS : consumes
  JOBS ||--o{ FUEL_LOGS : logs_fuel
  TOOLS ||--o{ TOOL_CHECKOUTS : checked_out
  TOOL_CHECKOUTS ||--o| TOOL_RETURNS : returned_as
  TOOL_CHECKOUTS ||--o{ TOOL_DEPOSITS : secures
  TOOL_CHECKOUTS ||--o{ TOOL_DAMAGE_RECORDS : incurs
  MACHINES ||--o{ MAINTENANCE_RECORDS : serviced_by
  MACHINES ||--o{ BREAKDOWN_REPORTS : breaks_down
  SPARE_PARTS ||--o{ SPARE_PART_MOVEMENTS : moves
  FARMERS ||--o{ INVOICES : billed_to
  INVOICES ||--o{ INVOICE_ITEMS : contains
  INVOICES ||--o{ PAYMENTS : settled_by
  FARMERS ||--o{ FARMER_LEDGER : tracks_khata
  OPERATORS ||--o{ OPERATOR_WORK_LOGS : works
  OPERATORS ||--o{ OPERATOR_PAYMENTS : paid
  MACHINES ||--o{ LOANS : financed_by
  LOANS ||--o{ EMI_PAYMENTS : repays
  MACHINES ||--o{ SUBSIDY_CLAIMS : claims
  VILLAGES ||--o{ RAINFALL_RECORDS : measures_rain
```

## 2. Table Catalog

| Domain | Tables |
|---|---|
| Identity & Access | `profiles`, `audit_logs`, `notifications` |
| Geography & Farmers | `villages`, `farmer_groups`, `farmers`, `fields`, `seasons`, `rainfall_records` |
| Fleet & Workforce | `machine_types`, `machine_rates`, `machines`, `operators`, `operator_shifts` |
| Booking & Queue | `booking_requests`, `bookings`, `booking_queue`, `booking_assignments` |
| Field Execution | `jobs`, `job_measurements`, `job_photos`, `farmer_confirmations`, `gps_tracking_points`, `job_timeline_events`, `fuel_logs` |
| Small Tools | `tools`, `tool_checkouts`, `tool_returns`, `tool_deposits`, `tool_damage_records` |
| Maintenance & Parts | `maintenance_records`, `breakdown_reports`, `spare_parts`, `spare_part_movements` |
| Billing & Digital Khata | `invoices`, `invoice_items`, `payments`, `farmer_ledger` |
| Owner Finance | `operator_work_logs`, `operator_payments`, `loans`, `emi_payments`, `subsidy_claims` |

## 3. Critical Integrity Rules
- **Booking conflict prevention:** PostgreSQL trigger `prevent_assignment_conflict()` checks overlapping `[scheduled_start, scheduled_end)` intervals for the same `machine_id` or `operator_id` where status is active, and also blocks machines with status `maintenance` or `breakdown`.
- **Immutable ledger:** `farmer_ledger` denies `UPDATE` and `DELETE` via RLS for all client roles; only `INSERT` of adjusting entries is permitted by authorized finance/staff/admin roles.
- **Canonical field area:** `fields.area_acres` stores canonical acres; `reported_area` + `reported_unit` preserve what the farmer originally told staff (e.g., `4 bigha`).
- **Rate snapshots:** `bookings.agreed_rate` and `invoice_items.unit_rate` are frozen independently of future updates to `machine_rates`.
- **Role integrity:** `handle_new_user()` trigger forces default role `farmer` for public signups and never reads role from user-editable `raw_user_meta_data`.
- **KhetTrack Realtime & Deduplication:** `supabase_realtime` publication includes `gps_tracking_points` and `job_timeline_events`. A partial unique index `uq_timeline_booking_milestone` prevents duplicate milestone stages per booking while allowing repeated operational notes, delays, and breakdown events.
- **KhetTrack GPS privacy:** Operators can insert GPS rows **only** for their own active assigned jobs (`status in ('pending', 'in_progress', 'awaiting_confirmation')`). Farmers can view tracking points & timeline rows only for their own bookings.

## 4. Storage Buckets (Private)
- `field-photos` — Completed field photos uploaded by operators/staff.
- `voice-notes` — WhatsApp / phone audio enquiries uploaded by staff.
- `receipts` — Diesel receipts and UPI payment proof.
- `subsidy-docs` — 40% combine harvester subsidy invoices, RC, and claim documents (Admin only).

See the exact SQL definitions in:
- `supabase/migrations/20261226000001_initial_schema.sql`
- `supabase/migrations/20261226000002_rls_and_security.sql`
- `supabase/seed.sql`
