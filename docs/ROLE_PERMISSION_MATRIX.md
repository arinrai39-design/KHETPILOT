# KHETPILOT — Role Permission Matrix

Authorization is enforced both in the React router (`ProtectedRoute.jsx`) and at the database layer via PostgreSQL Row Level Security (RLS) using a helper function backed by `public.profiles` (never user-editable `user_metadata`).

| Capability / Module | Admin (Owner) | Office Staff | Operator | Farmer |
|---|:---:|:---:|:---:|:---:|
| Public Landing, Contact, Language Switch | ✅ | ✅ | ✅ | ✅ |
| Register Self | N/A | N/A | N/A | ✅ (Farmer only) |
| Manage User Roles | ✅ | ❌ | ❌ | ❌ |
| Manage Equipment Rates (`machine_rates`) | ✅ | View | View | View |
| Villages & Bigha Factors | Full | View / Edit fields | View assigned | View own village |
| Farmers & Farmer 360 | Full | Create / View / Edit | Assigned only | Own profile only |
| Fields | Full | Full | Assigned job field | Own fields only |
| Booking Requests (Calls, Missed, Voice Notes) | Full | Full | ❌ | Create / View own |
| Fair Queue View | Full | View | ❌ | Own position |
| Fair Queue Override (with reason) | ✅ | ❌ | ❌ | ❌ |
| Smart Scheduling & Assignments | Full | Full | View own | View own |
| Operator Job Execution & Hour Meters | Full | View / Assist | Assigned jobs only | Confirm own job |
| Field Photo Upload | Full | Full | Assigned jobs only | View own |
| Diesel Logs | Full | Full | Insert for own job | ❌ |
| Small Tools, Deposits, Deductions | Full | Full | ❌ | View own checkouts |
| Maintenance & Spare Parts | Full | View / Create breakdown | Report breakdown | ❌ |
| Breakdown Clearance | ✅ | ❌ | ❌ | ❌ |
| Invoices & Payments | Full | Create / Record | ❌ | View own |
| Digital Khata (`farmer_ledger`) | Read + Append | Read + Append | ❌ | Read own |
| Operator Wages, Loans, EMIs, Subsidies | Full | ❌ | View own wages | ❌ |
| Command Center Analytics | Full | Operational KPIs | ❌ | ❌ |
| Audit Logs | Read | ❌ | ❌ | ❌ |
| Phone Call / WhatsApp Actions | Authorized contacts | Authorized contacts | Assigned farmer & office | Office / Support only |
| KhetTrack Live Ops Map (`/admin/live`) | Full | Operational view | ❌ | ❌ |
| KhetTrack Farmer Map (`/farmer/track/:id`) | Full | View | Assigned job only | Own booking only |
| Insert GPS Coordinates (`gps_tracking_points`) | Full | Assist | Active assigned job only | ❌ |
| Pin Field GPS Location (`fields`) | Full | Full | ❌ | Own fields only |
| Report Breakdown / Delay | Full | Full | Assigned job | ❌ |
