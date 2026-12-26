# KHETPILOT — Project Architecture

## 1. System Overview (Simple Hinglish Summary)

KHETPILOT ek modular React + Supabase SaaS platform hai jo Dharti Agri Rentals ke poore workflow ko handle karta hai:
- **Frontend (`React 19 + Vite + Tailwind CSS`)**: Do alag experiences ek hi app mein — gaon ke kisano ke liye bilkul simple Hindi-first mobile UI (`/farmer`), aur owner/staff/operator ke liye dedicated portals (`/admin`, `/staff`, `/operator`).
- **Dual-Mode Data Layer (`src/services/dataClient.js`)**: Agar `.env` mein live Supabase credentials configured hain (`VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY`), toh app direct Supabase PostgreSQL + Auth + Storage se chalta hai. Agar credentials abhi set nahi kiye gaye hain, toh app clearly labeled **Interactive Demo Sandbox** mode (`localStorage` persisted, realistic Dharti Agri Rentals dataset) mein chalta hai taaki aap bina ruke har workflow test kar sakein — aur UI mein hamesha saaf dikhta hai ki abhi Demo Mode active hai ya Live Supabase.
- **Backend (`Supabase`)**: Normalized PostgreSQL schema (41+ tables), RLS policies har table par, database-level overlap prevention triggers/constraints, immutable `farmer_ledger`, aur private Storage buckets (`field-photos`, `voice-notes`, `receipts`, `subsidy-docs`).

## 2. Folder Structure

```text
src/
  assets/               # Brand mark & agricultural vector artwork
  components/
    common/             # BrandLogo, CallButton, WhatsAppButton, LanguageSwitcher, ThemeToggle, StatusBadge, KpiCard, EmptyState, Skeleton, Modal, Toast
    layout/             # DashboardShell, FarmerShell, OperatorShell, PublicNavbar, PublicFooter
    farmer/             # Farmer-specific booking wizard & quick action cards
    operator/           # Operator job execution & meter steppers
    admin/              # Fleet, queue, finance, maintenance & analytics cards
    staff/              # Missed-call & voice-note intake helpers
    forms/              # Validated React Hook Form + Zod forms
    tables/             # Responsive search/filter tables
    charts/             # Recharts visualizations styled for light/dark themes
  contexts/
    AuthContext.jsx     # Supabase auth session + role resolution + demo role switcher (clearly labeled)
    ThemeContext.jsx    # Light/Dark/System theme with no white flash
    ToastContext.jsx    # Accessible notifications/toasts
    DataContext.jsx     # Reactive state synchronization & notifications
  hooks/
    useDebounce.js
    useOnlineStatus.js
  i18n/
    index.js            # i18next setup with localStorage persistence
    locales/
      hi.js             # Complete natural Hindi translations
      en.js             # Complete English translations
  lib/
    supabase.js         # Safe Supabase client factory (publishable key only)
    brand.js            # Centralized KHETPILOT / Dharti Agri Rentals branding config
  services/
    demoStore.js        # Realistic Indore / Dharti Agri Rentals seed & localStorage engine
    dataService.js      # Unified service layer (Supabase OR clearly labeled Demo Mode)
    queueEngine.js      # Transparent fair queue scoring & rainfall surge simulation
    billingEngine.js    # Rate snapshots, idle-time rules, deposit refund math
    storageService.js   # Supabase Storage upload helpers + validation
  utils/
    phone.js            # Indian +91 validation, formatting, tel: & wa.me link builders
    units.js            # Village-configurable Bigha <-> Acre conversion
    format.js           # INR currency, Hindi/English dates, safe CSV export
    cn.js               # clsx helper
  pages/
    public/             # LandingPage, LoginPage, RegisterPage, ForgotPasswordPage, ContactPage
    farmer/             # FarmerHome, FarmerBook, FarmerBookings, FarmerFields, FarmerPayments, FarmerAccount, FarmerHelp
    operator/           # OperatorJobs, OperatorJobDetail, OperatorBreakdown
    admin/              # AdminDashboard, FarmersPage, VillagesPage, FleetPage, BookingsPage, QueuePage, SchedulePage, FuelPage, ToolsPage, MaintenancePage, KhataPage, FinancePage, AnalyticsPage, NotificationsPage, SettingsPage
  routes/
    AppRoutes.jsx       # Role-guarded routes with lazy-loaded modules
    ProtectedRoute.jsx  # Auth + RBAC gate
supabase/
  migrations/
    20261226000001_initial_schema.sql
    20261226000002_rls_and_security.sql
  seed.sql
docs/
  REQUIREMENTS.md
  REQUIREMENT_TRACEABILITY.md
  PROJECT_ARCHITECTURE.md
  DATABASE_SCHEMA.md
  ROLE_PERMISSION_MATRIX.md
  SETUP.md
  TESTING.md
  DEPLOYMENT.md
```

## 3. Architecture Diagram

```mermaid
flowchart TB
  subgraph Users["Users & Devices"]
    F["Farmer (Hindi-first Android)"]
    O["Operator (Field Mobile Mode)"]
    S["Office Staff (Intake & Ops)"]
    A["Admin / Owner (Command Center)"]
  end

  subgraph Frontend["KHETPILOT Web App (React + Vite + Tailwind)"]
    UI["Role Portals + i18next (HI/EN) + Theme Engine"]
    SVC["Unified Services (dataService, queueEngine, billingEngine)"]
    DEMO["Labeled Demo Store (when env keys unset)"]
  end

  subgraph Backend["Supabase Hosted Backend"]
    AUTH["Supabase Auth (JWT + app_metadata role)"]
    DB["PostgreSQL (41+ tables, RLS, Conflict Triggers)"]
    STG["Private Storage (field-photos, voice-notes, receipts, subsidy-docs)"]
  end

  F --> UI
  O --> UI
  S --> UI
  A --> UI
  UI --> SVC
  SVC -->|Live Env Configured| AUTH
  SVC -->|Live Env Configured| DB
  SVC -->|Live Env Configured| STG
  SVC -.->|No Env Fallback| DEMO
```

## 4. Key Engineering Decisions (Hinglish Explanation)

1. **Dual-experience UX:** Kisano ke phone par bhari dashboard bilkul confusing hota hai. Isliye `/farmer` routes alag `FarmerShell` use karte hain (bade buttons, simple Hindi, max 5-step booking, direct `Call Now` button).
2. **Bigha conversion village-level par:** Indore ke aas-paas aur MP ke alag-alag ilakon mein bigha ka size alag hota hai. Isliye database mein canonical `area_acres` store hota hai aur conversion factor `villages.bigha_to_acre_factor` se aata hai.
3. **Rate snapshots:** Agar owner kal seed drill ka rate ₹900 se ₹1,000 kare, toh purane bills nahi badalne chahiye. Isliye `bookings.agreed_rate` aur `invoice_items.unit_rate` booking ke waqt snapshot ho jaate hain.
4. **Immutable Digital Khata:** `farmer_ledger` mein koi bhi purani entry edit ya delete nahi hoti. Correction ke liye hamesha adjustment entry daali jaati hai (accounting best practice).
5. **Security-first RLS:** Frontend mein sirf publishable key jaati hai. Self-registration se user sirf `farmer` ban sakta hai — `admin`, `staff`, ya `operator` role assign karne ka haq sirf authorized admin ko database level par hai.
