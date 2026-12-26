# KHETPILOT — Agricultural Equipment Rental Management Platform

**Business:** Dharti Agri Rentals (Near Indore, Madhya Pradesh, India)  
**Tagline:** *From First Booking to Final Payment.*

KHETPILOT is a full-stack, bilingual (**Hindi + English**) agricultural equipment rental SaaS platform built with **React, Vite, Tailwind CSS, Recharts, i18next, and Supabase (PostgreSQL + Auth + Storage + RLS)**.

## Key Highlights
- **Farmer-First Simple Portal (`/farmer`)**: Hindi-default mobile experience with 6 large action cards, 5-step booking wizard, Bigha↔Acre conversion, bills/khata, and one-tap **Call Now** (`tel:+91...`).
- **Operator Field Mode (`/operator`)**: Today's jobs, Call Farmer, start/end hour meter readings, separate idle/stuck time tracking, diesel logs, field photo upload, farmer confirmation, straw reaper follow-up, and instant breakdown reporting.
- **Dharti Command Center (`/admin`)**: Full fleet (8 tractors, 5 seed drills, 2 combine harvesters, 2 straw reapers), 10 operators, missed-call & WhatsApp voice-note intake, **Fair Queue Engine** (with 100 mm rain surge simulation + audited overrides), conflict-free scheduling, **₹1,000 small-tool deposit settlements**, maintenance & spare parts, immutable **Digital Khata**, tractor loan **EMIs**, **40% harvester subsidy tracking**, and Recharts analytics.
- **Light / Dark / System Themes**: Agricultural SaaS palette with zero flash on load and `Noto Sans Devanagari` Hindi font support.
- **Supabase Security-Ready**: 41 normalized tables, PostgreSQL conflict-prevention triggers, breakdown lockout triggers, strict RLS policies, private Storage buckets, and `SECURITY INVOKER` balance views.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

Without Supabase credentials in `.env`, KHETPILOT runs in a clearly labeled **Interactive Demo Sandbox** mode (`localStorage` persisted) so every portal can be explored immediately. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to connect your live Supabase backend.

## Documentation
- [Requirements](docs/REQUIREMENTS.md)
- [Requirement Traceability](docs/REQUIREMENT_TRACEABILITY.md)
- [Project Architecture](docs/PROJECT_ARCHITECTURE.md)
- [Database Schema & ER Diagram](docs/DATABASE_SCHEMA.md)
- [Role Permission Matrix](docs/ROLE_PERMISSION_MATRIX.md)
- [Setup Guide](docs/SETUP.md)
- [Testing Checklist](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)

## Database Migrations & Seed
- `supabase/migrations/20261226000001_initial_schema.sql`
- `supabase/migrations/20261226000002_rls_and_security.sql`
- `supabase/seed.sql`
