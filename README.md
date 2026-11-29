# CIVIX — AI-Assisted City Infrastructure Issue Reporting & Resolution Tracking System

CIVIX is a full-stack **Next.js 15 (App Router) + Supabase + Generative AI (Google Gemini)** web application built for **IT 415 — Application Development and Emerging Technologies** at **Davao del Norte State College (Institute of Computing)** by **Jerlyn P. Corpuz, Christian J. Misal, and Jojie G. Rodriguez**.

CIVIX centralizes public infrastructure reporting in **Panabo City** across three strictly role-scoped workspaces (**City Residents**, **City Administrators**, and **Maintenance Personnel**) plus a public **Completed Works Transparency Feed**.

---

## Core Features

1. **Infrastructure Issue Reporting (`/report`):** Authenticated residents submit a location (with GPS + click-to-pin Panabo City map), problem description, and optional live camera/uploaded photo evidence with a visible non-emergency disclaimer (`911`). Residents can **Create, Read, Update, and Delete (CRUD)** their own reports while status is `Submitted`.
2. **AI-Assisted Multimodal Classification & Prioritization (`POST /api/ai/classify`, `POST /api/reports/[id]/reclassify`):** Server-side **Google Gemini Vision API** (`gemini-3.1-flash-lite` with automatic fallback models and optional OpenAI fallback) recommends one of 5 official categories (`Road and Sidewalk`, `Street Lighting`, `Drainage`, `Public Facilities`, `General Maintenance`) and 3 priority levels (`Low`, `Medium`, `High`) with a factual rationale.
   - **Privacy (RA 10173):** Only location, problem description, and damage photo are sent to the AI service — personal resident account data is excluded.
   - **Mandatory Human Verification:** AI suggestions remain preliminary until an authorized City Administrator verifies or overrides them.
   - **Graceful AI Fallback:** If the AI service times out or is unavailable, reports still save cleanly for manual admin review (with 1-click **Retry AI Triage** for admins).
3. **City Administrator Command Center (`/admin`, `/admin/reports`, `/admin/teams`, `/admin/map`):**
   - Live KPIs, 7-day charts, searchable & filterable reports table, photo evidence inspection, Accept/Decline verification workflow with mandatory reasons, team leader role promotion, and an interactive Panabo City dispatch map with category/status/single-issue filters and slide-over preview drawer.
4. **Issue Resolution Tracking (`/dashboard`, `/my-reports`, `/reports/[id]`):** Full lifecycle tracking (`Submitted` → `Under Review` → `Assigned` → `In Progress` → `Resolved` / `Declined`) with chronological `status_history` and live Notifications Center.
5. **Maintenance Task Management (`/maintenance`, `/maintenance/reports`):** Dedicated field dashboard with Mapbox Directions shortest-path routing from **Panabo City Hall HQ**, turn-by-turn steps, animated route preview, status updates, completion notes, and **Before/After Proof of Completion photo upload** (locked automatically once marked `Resolved`).
6. **Reports & Analytics (`/analytics`):** Tracks total submitted/pending/resolved counts, category distribution, report counts by location, average recorded resolution time, **AI–Admin Category Agreement %** (target ≥ 85%), and **48-Hour Status Update Coverage %** (target ≥ 95%).
7. **Public Completed Works Feed (`/feed`) & Accessibility:** Privacy-safe transparency feed featuring an interactive draggable **Before/After Photo Comparison Slider**, Light/Dark mode, and a global **System Animations On/Off** toggle in `/settings`.

---

## Tech Stack

- **Frontend & Server API Routes:** Next.js 15 (App Router, React 19, TypeScript, Tailwind CSS v4)
- **Database, Auth, Storage & RLS:** Supabase (PostgreSQL, Supabase Auth, Row Level Security, Storage bucket `report-images`)
- **Generative AI:** Google Gemini API (`gemini-3.1-flash-lite`, server-side only; OpenAI fallback supported)
- **Mapping & Routing:** Leaflet + Mapbox Streets/Dark Tiles & Mapbox Directions API (OSRM fallback)
- **Version Control & Deployment:** Git, GitHub, and Vercel

---

## Database Schema (Supabase PostgreSQL)

Defined in [`supabase/schema.sql`](supabase/schema.sql) with **5 related tables**, custom enums, `SECURITY DEFINER` RLS helper functions, and Row Level Security:

1. `profiles` — Linked to `auth.users(id)`; stores display name and role (`Resident`, `Administrator`, `Maintenance Personnel`). Self-registration always defaults to `Resident`.
2. `infrastructure_reports` — Stores `reporter_id`, `location`, `description`, `image_url`, `latitude`, `longitude`, preliminary AI fields (`suggested_category`, `suggested_priority`, `ai_reason`, `ai_status`), admin-verified fields (`verified_category`, `verified_priority`, `decline_reason`), `status`, and timestamps (`created_at`, `updated_at`, `resolved_at`).
3. `maintenance_assignments` — Links verified reports (`report_id`) to assigned `Maintenance Personnel` (`assigned_to`, `assigned_by`) with `assigned_at`, `completion_notes`, and `completion_image_url`.
4. `status_history` — Chronological audit log of every status transition (`report_id`, `changed_by`, `previous_status`, `new_status`, `notes`, `changed_at`).
5. `notifications` — Per-user real-time alerts (`user_id`, `report_id`, `title`, `message`, `is_read`, `created_at`).

---

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```env
# Required — Supabase (supports either PUBLISHABLE_KEY or ANON_KEY)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key-here

# Server-side only (NEVER prefix with NEXT_PUBLIC_)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.1-flash-lite

# Optional OpenAI fallback (server-side only)
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini

# Optional — Mapbox tiles & shortest-path driving directions
NEXT_PUBLIC_MAPBOX_TOKEN=pk.your-mapbox-public-token
```

---

## Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Set up Supabase:**
   - Create a project at [supabase.com](https://supabase.com).
   - Open **SQL Editor** and run the full contents of `supabase/schema.sql` (creates tables, RLS policies, triggers, grants, and the `report-images` storage bucket).
   - Add your Supabase URL and key to `.env.local`.
3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
4. **Promote your first Administrator:**
   - Register via `/register`.
   - In Supabase SQL Editor:
     ```sql
     update public.profiles
     set role = 'Administrator'
     where user_id = '<YOUR-USER-UUID>';
     ```
   - Use **Team Leaders (`/admin/teams`)** inside the Admin dashboard to promote additional `Maintenance Personnel` or `Administrator` accounts.

---

## Deploying to Vercel

1. Initialize Git, commit across feature branches (`feature/*` → `dev` → `main`), and push to your `CIVIX` GitHub repository.
2. Import the GitHub repository in [Vercel](https://vercel.com).
3. Configure the environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
4. Deploy and test live authentication, CRUD, RLS, AI classification, and maintenance completion proof!
