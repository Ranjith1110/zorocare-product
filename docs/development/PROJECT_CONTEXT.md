# ZoroCare — Project Context

Shared orientation for any developer or AI agent working on this repository. Analyzed commit `6f3135c` (2026-12-10). Sources: the repository itself, `docs/audit/`, `docs/implementation/CARE_SERVICES.md`. Read `LATEST_CODEBASE_ANALYSIS.md` for evidence and limits.

## What ZoroCare is

A healthcare benefits and care-services platform with a public website and six role-based portals. Corporate and insurance partners sponsor services for platform users. The latest work added two live, database-backed services: **Instant Doctor Consultation** (voice or video) and **Order Medicine**.

## Stack

| Layer | Technology |
|---|---|
| Client | React 19, TypeScript ~6.0, Vite 8, Tailwind v4, React Router 7 (client-side routing) |
| Server | Express 5, `pg`, JWT (HS256), bcrypt, sharp, pdf-lib, pdfkit, read-excel-file, write-excel-file, yauzl, csv-parse |
| Database | PostgreSQL. Legacy tables from startup DDL. Care tables from versioned migrations |
| Tests | One server integration suite (`server/test/care.integration.test.ts`), run with `npm run test:care` against an isolated database |
| Tour | In-house Guided Tour (`components/common/guided-tour`), lazy chunk |

## Repository layout

```
client/src/
  routes/            AppRoutes.tsx, ProtectedRoute.tsx
  pages/, layouts/   portal pages and layouts (not used by the Doctor portal)
  components/
    admin|superadmin|insurance|corporate|user/   portal components
    care/            doctor, consultation, prescription, pharmacy components (17 files)
    common/          shared UI, MobileAppNav, service-management/, guided-tour/
    website/         public site
server/src/
  app.ts, server.ts  express app, startup DDL then listen
  care/              care services module (16 files), mounted at /api/care
  controllers|models|routes/   legacy API
server/migrations/   001_care_services.sql, 002_booking_patient.sql
server/test/         care.integration.test.ts
docs/audit/          18 audit reports (original, preserve)
docs/implementation/ CARE_SERVICES.md (Codex implementation guide)
docs/development/    this folder (shared context for all agents)
```

## Portals

Super Admin, Admin, Insurance, Corporate, User, Doctor. See the permission matrix in `LATEST_CODEBASE_ANALYSIS.md` §4.

## Authentication model

- Login routes are public and issue a JWT `{kind, id}` with audience `zorocare-account` and 1-day expiry. `kind` is one of `superadmin | admin | corporate | insurance | user | doctor`.
- `authenticateJWT` validates kind and id. `requireRole(...)` enforces kinds. `manage(permission)` (in `care/access.ts`) enforces management permissions: any super-admin row for superadmin, `status='Active'` and `permissions[perm]=true` for admins.
- Care clinical and pharmacy-verification privileges are separate and explicit. For admins they come from the permissions JSON. For superadmins only from env lists `CARE_CLINICAL_SUPERADMIN_IDS` and `CARE_PHARMACY_SUPERADMIN_IDS`.
- Client route guards (`ProtectedRoute`) read a localStorage flag. They are convenience only. The server enforces access.
- Doctors: invited by an operator, activated with a one-hour, hash-stored code that is handed over manually (there is no email service). `session_version` invalidates sessions on credential changes.

## Care services in one view

- **Consultations:** statuses pending, accepted, in_progress, completed, declined, cancelled, missed. Assignment uses `FOR UPDATE SKIP LOCKED`. One open consultation per doctor (partial unique index). Calls are WebRTC with **HTTP polling signalling** (`care_call_signals`, 1.3 s). Room tokens last 120 s. STUN/TURN come from env.
- **Prescriptions:** draft, preview, submit. Submit snapshots doctor and signature, becomes immutable, and is unique per consultation. The patient PDF excludes internal notes.
- **Orders:** stock reserved at placement, idempotent by `request_key`, server-authoritative price. Prescription-required medicines need an issued, owned prescription and a pharmacy review before Confirmed. Cancel restores stock once.
- **Inventory:** CSV or XLSX import (≤500 rows, ≤1 MiB, zip checks). `version` column for optimistic concurrency.
- **Uploads:** base64 in JSON. Photo and signature ≤1 MiB, certificate and licence ≤2 MiB. Structural validation with sharp and pdf-lib.
- **Validation:** `server/src/care/validationRules.ts` and `uploadRules.ts` are shared by client and server (the client imports them by relative path).
- **Health checkups, Care Programs, Wellness Programs (added 2026-12-10):** database-backed, see `docs/implementation/HEALTH_PROGRAM_SERVICES.md`. Tables `care_providers`, `care_health_packages` (+ parameters, providers), `care_health_bookings` (snapshots, idempotent, lifecycle pending, confirmed, completed, cancelled), `care_programs`, `care_program_enrollments`, `care_service_settings`. Sponsored eligibility comes from the new `platform_users.corporate_id` / `insurance_broker_id` link. Prices are integer paise. Images are bytea, 2 MB, JPG, JPEG, PNG, WEBP. Code: `server/src/care/{healthRules,health,programs}.ts`, client `components/care/{HealthManagement,HealthPackageForm,ProgramManagement,UserHealth,...}`. Care and Wellness enrollments have no producer yet.

- **Ambulance, NRI, Dental, Eye, Optical (2026-12-10):** `care_partners` (one table for four partner types, `verified_at` required to be active), `care_service_requests` + log, `care_nri_packages/requests/activity`, `care_lenses`, `care_optical_orders`. Code `server/src/care/{partnerRules,partners,nri,optical}.ts`; client `components/care/{PartnerManagement,ServiceRequests,NriManagement,OpticalManagement,UserPartnerServices}`. See `docs/implementation/ADDITIONAL_HEALTHCARE_SERVICES.md`.

## Environment variables (names only, never commit values)

`DATABASE_URL` or discrete DB settings, `JWT_SECRET`, `CARE_STUN_URLS`, `CARE_TURN_URLS`, `CARE_TURN_SECRET`, `CARE_CLINICAL_SUPERADMIN_IDS`, `CARE_PHARMACY_SUPERADMIN_IDS`, client `VITE_API_URL`. See `docs/implementation/CARE_SERVICES.md` for the full table.

## External integration status

| Item | Status |
|---|---|
| TURN relay | Optional env config. Not verified in any environment. Needed for reliable calls across NAT and firewalls |
| HTTPS | Deployment concern. Required for camera and microphone off localhost. Not verified |
| Doctor invitations | Manual hand-off of a one-hour code. No email or SMS delivery |
| Payment settlement | None. No gateway. Order totals are not revenue |
| Notifications | None |
| MedPlus | Not integrated. Order `source` is CHECK-constrained to `'zorocare'`. No adapter. Availability of a MedPlus API is unknown |

## Baseline quality (2026-12-10, commit 6f3135c)

Type-check: 0 errors. ESLint: 35 errors, 3 warnings (none in care or tour code). Build passes (verified on a scratch copy). 8 of 8 integration groups pass on a disposable PostgreSQL 16. No client tests, no CI. Details and limits in `LATEST_CODEBASE_ANALYSIS.md`.

## Quality after the health and programs work (2026-12-10, uncommitted)

Server and client type-check 0 errors. ESLint unchanged at 35 errors and 3 warnings. Build passes. Integration: `test:care` 8 of 8, `test:health` 6 of 6, on a disposable PostgreSQL 16.

## Where history lives

`docs/audit/` (technical audit and debt register ZC-01 to ZC-23), `docs/implementation/CARE_SERVICES.md` (care implementation), git log (`6f3135c`, `70882dd`, `6156e54` etc.).

## Automatic database initialization (2026-12-10)

`npm run dev` now prepares the full schema before Express listens: `server/src/server.ts` calls `initializeDatabase()` (`server/src/db/`), which takes a PostgreSQL advisory lock, runs the frozen legacy `init*Db` functions, then applies or baselines `server/migrations/*.sql` tracked in `care_schema_migrations`, and verifies the schema. The earlier "Care services are awaiting a database update" error came from migrations 001 to 003 never running at startup. `npm run migrate:care` remains as an optional diagnostic. See `docs/implementation/DATABASE_INITIALIZATION.md`.

## Service Catalog data rules (2026-12-10)
The hub and service screens contain no fixture data. Removal of catalog records goes through `server/src/care/lifecycle.ts`; archived rows carry `archived_at` and every active query filters on it.

## Medical Centers module (2026-12-11, uncommitted)
Super Admin/Admin "Clinic Management" page on real data. A clinic is a `care_providers` row extended by migration 006 (auto-applied, manifest entry added). Clinics are created inactive and must be verified (Super Admin) before activation and bookings. Workspace tabs: dashboard, bookings, checkups, reports, employees, services, settings. Bulk Excel import (2 MB / 1,000 rows). Selection is held in `?clinic=&tab=`. Details: `docs/implementation/MEDICAL_CENTERS_MODULE.md`.
