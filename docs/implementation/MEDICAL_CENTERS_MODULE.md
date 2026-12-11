# Medical Centers Module (Clinic Management)

Status: implemented 2026-12-11, uncommitted. Route `/super-admin/medical-centers` (Super Admin) and the Admin equivalent, both rendering one shared page. Real data only.

## 1. Architecture

A clinic is an existing `care_providers` row, extended additively (migration 006). There is no second clinic architecture.

- Services reuse `care_health_package_providers` (new `active` flag per assignment).
- Bookings reuse `care_health_bookings` and the existing booking lifecycle (`setStatus` in `health.ts`).
- Archive/delete reuses `removalRoutes('health_provider')` and `RemovalDialog`.
- Access and audit entries go to `care_events` (new entity types `medical_center`, `clinic_employee`, `clinic_checkup`, `clinic_report`, `clinic_import`).
- No clinic login, no new portal or sidebar. The page keeps the existing navbar, tokens and light/dark/system themes.

Server files: `clinicRules.ts` (shared with the client), `clinicAccess.ts`, `clinics.ts`, `clinicImport.ts`, `clinicWorkspace.ts`, `clinicUser.ts`, `workbookSafety.ts`. Client: `client/src/components/medical-centers/` (page, form, view dialog, bulk upload, tabs).

## 2. Workflows

- **Onboarding**: form validated on the client and server with the same rules (`clinicFields`). Duplicate submits are blocked while a request is pending. A registration number and registration document are required to onboard. The clinic is created `active=false`, unverified, and is auto-selected with every tab live.
- **Verification and activation**: only a Super Admin verifies (needs registration number and document). A clinic with a registration cannot be activated until verified. Editing the registration number or replacing the document resets verification and activation. Legacy providers (no registration) stay active and unverified.
- **Eligibility for bookings**: clinic must be active, `accepting_bookings`, the assignment `active`, and support the booking type (clinic visit or home collection).
- **Edit**: onboarding form reused. The document is required only when onboarding; clinics created by bulk import can be edited without one but cannot be verified until a document is added.
- **Delete**: archive when history exists, block while live workflows (pending/confirmed bookings, open checkups) exist, hard delete otherwise.
- **Bookings**: list, detail, status changes through the existing lifecycle. Reschedule is not supported by that lifecycle and is not offered.
- **Checkups**: one row per booking (`care_clinic_checkups`, reference `CK-nnnnnn`). Statuses scheduled → (sample collected for home) → in progress → completed, or cancelled. A confirmed booking never completes a checkup by itself. An employee can be assigned.
- **Reports**: PDF/JPG/PNG up to 2 MB per checkup. Upload creates or replaces a draft. Release makes it visible to the user and supersedes the previous released version. Released reports cannot be edited or deleted; a correction is a new version. Only drafts can be discarded. File access is logged.
- **User side**: released reports only, via `GET /api/care/user/health/reports` and `/:id/file` (ownership checked). No User Dashboard UI was added.
- **Employees**: simple staff directory (name, designation, qualification, registration for Doctor/Nurse, image, status). Not an HRMS; no logins.
- **Services**: assign existing health packages, activate/deactivate per clinic, remove. Pricing stays central. Removal blocked while live bookings exist or if it would leave a package with no provider.
- **Settings**: accepting bookings, clinic visit, home collection, operating days and hours.

## 3. Bulk upload

Template `ZoroCare_Clinic_Bulk_Upload_Template.xlsx`, three sheets: Instructions, Clinic Data, Reference Values. It is generated from `clinicColumns` (23 columns), the same config the importer reads. Preview saves nothing. Import needs explicit confirmation, never overwrites, imports valid rows only and is idempotent (`requestKey`, `ON CONFLICT DO NOTHING`). Failed rows download as `ZoroCare_Clinic_Import_Errors.xlsx`.

Limits: 2 MB, 1,000 rows (`BULK_MAX_ROWS`), `.xlsx` only. Formula cells are rejected. Duplicates are detected in the file and in the database (registration number, and name + city + PIN). Imported clinics are inactive and unverified.

## 4. Validation rules

Name, type (Hospital, Diagnostic Centre, Clinic, Health Checkup Centre, Home Sample Collection Provider), registration, contact person, 10-digit Indian mobile (leading 0 rejected), email, address, locality, city, district, state, PIN (6 digits), country, operating days (lists or ranges such as Mon-Sat), opening before closing time, optional website, optional latitude/longitude (both or neither). At least one of clinic visit or home collection. Registration must be unique.

## 5. Selection mechanism

The selected clinic and tab live in the URL: `?clinic=ID&tab=KEY`. Tab content is keyed by clinic id and uses abortable requests, so a slow response for a previous clinic cannot replace the current one. Refresh keeps clinic and tab. If the clinic becomes inaccessible (archived, outside scope) the selection is cleared. A `rev` query counter invalidates data after changes.

## 6. Tabs

Clinic Dashboard (real counts only), Bookings (All/Upcoming/Completed/Cancelled chips, date range, Filter), Checkups, Reports, Employees, Services, Settings. Stat cards show growth only when the previous period has data; otherwise "Comparison unavailable". Month boundaries use IST.

## 7. Schema changes (migration 006, additive)

`care_providers`: description, registration, contact_person, designation, mobile, alt_mobile, email, website, locality, district, country, latitude, longitude, operating_days, opening_time, closing_time, clinic_visit, accepting_bookings, verified_at, document and image mime/file; unique index on registration; widened provider_type and `care_events` entity checks. `care_health_package_providers.active`. New tables `care_clinic_employees`, `care_clinic_checkups` (backfilled from existing bookings), `care_clinic_reports`, `care_clinic_imports`. A `schemaManifest.ts` entry was added.

## 8. Migration behavior

Migration 006 is applied automatically at startup like 001–005, recorded once and idempotent. No applied migration was edited and no database was reset. Verified on a fresh database, on restart, and as an upgrade of a 005-level database with data (the legacy provider stayed active and unverified; an existing confirmed booking got a scheduled checkup). The upgrade path was checked manually, not by an automated test.

## 9. Endpoints (under `/api/care/management/medical-centers`)

`GET /overview`, `GET /`, `GET /export`, `POST /`, `GET|PUT /:id`, `POST /:id/status`, `GET /:id/file/:kind`, removal routes on `/:id`; `GET /bulk/template`, `POST /bulk/preview`, `POST /bulk/import`, `GET /bulk/imports/:id/errors`; under `/:id`: `dashboard`, `bookings`, `checkups`, `reports`, `employees`, `services`, `settings` (list, create, status, file and export routes as applicable). User: `/api/care/user/health/reports`.

## 10. Authorization

Typed-principal auth is unchanged. Super Admin sees all clinics; an Admin only clinics with `operator_id` equal to their id. Every nested route resolves the clinic through `ownClinic` (404 outside scope or when archived), so there is no cross-clinic access. Verification is Super Admin only. Users see only their own released reports.

## 11. Upload standards

Shown on screen as helper text: logo, employee and service images 512×512; clinic image 1200×800; registration document and reports PDF/JPG/JPEG/PNG up to 2 MB. Bulk file: .xlsx, 2 MB.

## 12. Verification (synthetic data, disposable PostgreSQL)

- Server `tsc` exit 0. Client `tsc -b` exit 0. ESLint 35 errors / 3 warnings, the unchanged baseline. Client `vite build` succeeds.
- Integration tests: medical-centers 6/6 (new), care 8/8, health 6/6, catalog 5/5, partners 8/8, database-init 10/10.
- Browser (Chromium, real backend): onboarding with validation errors, template download, bulk preview/import/error report, selection and refresh persistence, rapid clinic switching, verify/activate, edit, view, search, filter, export, archive/delete, every tab (booking confirm, checkup start/complete, report upload/release, employee create, services, settings). Responsive widths 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 in light, dark and system themes with no page-level horizontal overflow. Screenshots reviewed for the main flows.
- Not verified in the browser: the Admin-role view of the page (the same component; admin scoping is covered by the two-admin integration test), and the Release step as seen by a signed-in user in the UI (checked through the API only).
- A bug found in verification and fixed: the edit form demanded a registration document for bulk-imported clinics.

## 13. Limitations

- No Excel dropdown validation in the template (no extra dependency); allowed values are listed on the Reference Values sheet.
- Operating days and hours are saved and shown but do not change booking slots.
- No booking reschedule; no clinic-specific pricing.
- Legacy providers lack the new profile fields.
- Clinics imported in bulk have no document, so they cannot be verified until one is added by Edit.
- No User Dashboard UI for released reports (API exists).
- `npm run build` fails in the device VM ("Cannot find native binding", pre-existing); it succeeds elsewhere.
- Security follow-up: `server/.env` contains commented-out database URLs with a credential. Rotate it and delete those lines.
