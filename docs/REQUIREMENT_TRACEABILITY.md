# KHETPILOT — Requirement Traceability Matrix

> [!NOTE]
> No external PDF attachment was present in the workspace. Traceability maps every mandatory scenario from the original Dharti Agri Rentals problem statement (as provided in the master prompt) to database tables, services, UI modules, and verification checks.

| ID | Problem Statement Requirement | Database Table(s) | Service / Utility | UI Route / Component | Verification |
|---|---|---|---|---|---|
| RT-01 | Farmer registration & returning profile reuse | `profiles`, `farmers`, `farmer_groups` | `farmerService.js` | `/admin/farmers`, `/farmer/account` | Create + reuse farmer |
| RT-02 | Calls, missed calls & WhatsApp voice-note enquiries | `booking_requests` | `bookingService.js`, `whatsapp.js` | `/staff/bookings`, `VoiceNoteUploader.jsx` | Log missed call + upload audio |
| RT-03 | Village & field management (40 villages) | `villages`, `fields` | `villageService.js` | `/admin/villages`, `/farmer/fields` | Add field in village |
| RT-04 | Configurable bigha-to-acre conversion | `villages.bigha_to_acre_factor`, `fields` | `units.js` | Field forms (Admin/Farmer) | Unit conversion test |
| RT-05 | Fair booking queues & rainfall demand spike | `booking_queue`, `rainfall_records`, `audit_logs` | `queueEngine.js` | `/admin/queue` | 100 mm spike recalculation + override audit |
| RT-06 | Machine & operator availability + conflict prevention | `machines`, `operators`, `operator_shifts`, `booking_assignments` | `scheduleService.js` | `/admin/schedule` | Overlap exclusion constraint / validation |
| RT-07 | Travel time between villages | `villages.travel_time_mins` | `queueEngine.js` | `/admin/schedule`, `/admin/villages` | Queue score + schedule gap |
| RT-08 | Group bookings & agreed rates | `farmer_groups`, `booking_requests`, `bookings` | `bookingService.js` | `/admin/bookings` | Rate snapshot saved |
| RT-09 | Operator job recording & hour meters | `jobs`, `job_measurements` | `jobService.js` | `/operator/jobs/:id` | Start/end meter & idle split |
| RT-10 | Finished field photos | `job_photos`, Storage `field-photos` | `storageService.js` | `/operator/jobs/:id` | Upload & signed preview |
| RT-11 | Farmer job confirmation | `farmer_confirmations` | `jobService.js` | `/operator/jobs/:id`, `/farmer/bookings` | Confirmation recorded |
| RT-12 | Diesel tracking (per machine/job/hour) | `fuel_logs` | `fuelService.js` | `/admin/fuel`, `/operator/jobs/:id` | Fuel KPI rollups |
| RT-13 | Small tools checkout/return & ₹1,000 deposit | `tools`, `tool_checkouts`, `tool_returns`, `tool_deposits`, `tool_damage_records` | `toolService.js` | `/admin/tools` | Deposit refund math |
| RT-14 | Late return & damage deduction | `tool_returns`, `tool_deposits`, `tool_damage_records` | `toolService.js` | `/admin/tools` | Net refund = deposit − late − damage |
| RT-15 | Engine-hour-based servicing | `maintenance_records`, `machines` | `maintenanceService.js` | `/admin/maintenance` | Service due alert |
| RT-16 | Breakdown management & fleet rescue | `breakdown_reports`, `bookings`, `notifications` | `maintenanceService.js` | `/admin/maintenance`, `/operator/breakdown` | Machine locked → jobs reassigned → cleared |
| RT-17 | Spare parts stock & low-stock alerts | `spare_parts`, `spare_part_movements` | `maintenanceService.js` | `/admin/maintenance` | Stock decrement & alert |
| RT-18 | Straw reaper follow-up after combine harvest | `booking_requests.linked_booking_id`, `bookings` | `bookingService.js` | `/operator/jobs/:id`, `/admin/bookings` | Follow-up linked to harvest |
| RT-19 | Farmer bills & historical rates | `invoices`, `invoice_items`, `machine_rates` | `billingService.js` | `/admin/billing`, `/farmer/payments` | Printable HI/EN bill |
| RT-20 | Cash, UPI & partial payments | `payments`, `farmer_ledger` | `billingService.js` | `/admin/billing`, `/farmer/payments` | Balance update without overwrite |
| RT-21 | Digital farmer credit ledger (Khata) | `farmer_ledger` | `billingService.js` | `/admin/khata`, `/farmer/payments` | Immutable running balance |
| RT-22 | Operator wages & work logs | `operator_work_logs`, `operator_payments` | `financeService.js` | `/admin/finance` | Hours & payout tracking |
| RT-23 | Tractor loan EMIs | `loans`, `emi_payments` | `financeService.js` | `/admin/finance` | EMI reminder & payment log |
| RT-24 | 40% harvester subsidy tracking | `subsidy_claims` | `financeService.js` | `/admin/finance` | Document ref + pending/received tracking |
| RT-25 | Machine income, running costs & utilization | `jobs`, `fuel_logs`, `maintenance_records`, `invoices` | `analyticsService.js` | `/admin`, `/admin/analytics` | Dynamic charts |
| RT-26 | Village-wise outstanding dues | `farmer_ledger`, `farmers`, `villages` | `analyticsService.js` | `/admin/khata`, `/admin/analytics` | Village rollups |
| RT-27 | Seasonal business analytics (Soybean/Wheat) | `seasons`, `rainfall_records`, `bookings`, `invoices` | `analyticsService.js` | `/admin/analytics` | Season filter charts |
| RT-28 | One-tap Call Now (`tel:+91...`) | `farmers`, `operators`, `profiles` | `CallButton.jsx`, `phone.js` | All authorized views | Mobile `tel:` + desktop copy |
| RT-29 | Hindi + English complete localization | `farmers.preferred_language`, `profiles.preferred_language` | `src/i18n/*` | Global `LanguageSwitcher` | Reload persistence + Devanagari font |
| RT-30 | Role-based security & RLS | All `public` tables | `supabase/migrations/*` | `ProtectedRoute.jsx` | Cross-role denial tests |
