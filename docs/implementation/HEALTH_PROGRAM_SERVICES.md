# Health Checkup Booking, Care Programs and Wellness Programs

Implementation record, 2026-12-10. Applies to the Super Admin and Admin **Service Management** screens and to the User Dashboard. Written for the next engineer or agent. No real patient data, credentials or production systems were used. Nothing here has been committed, deployed or migrated on a production database.

## 1. Scope and what was reviewed first

Before this work the three services were sample-data screens:

- `HealthCheckupDetails.tsx` rendered fixture packages, sponsors and reports. Its create and edit buttons did nothing.
- `ProgramServiceDetails.tsx` with `CareProgramsDetails.tsx` and `WellnessProgramsDetails.tsx` rendered fixture programs, KPIs and reports. Creating a program only changed React state.
- The User Dashboard "Preventive Health Checkup" tile created a legacy `user_service_bookings` row with a client-computed quota and no package, provider or slot.
- There was no relationship in the database between a user and a corporate or insurance broker (`platform_users.type` and `organization` are never written by the create-user API).

Left untouched by design: public website, other dashboards, Instant Doctor Consultation, Order Medicine, Doctor dashboard, authentication architecture, subscription plans, payment, existing Care and Wellness business rules.

## 2. Database (migration `server/migrations/003_health_programs.sql`)

Additive and idempotent. Run explicitly with `npm run migrate:care` (ledger with checksums). It must be applied to staging first; it was only run on disposable test databases.

| Object | Purpose |
|---|---|
| `care_events` check | Allows entity types `health_provider`, `health_package`, `health_booking`, `health_sponsorship`, `care_program` for the audit trail |
| `platform_users.corporate_id`, `insurance_broker_id` | Verified sponsor link, nullable FKs, mutually exclusive (`platform_users_one_sponsor`). Backfilled only where the legacy organization name matched exactly one active corporate or broker |
| `care_providers` | Hospitals and diagnostic centres: type, city, state, PIN, address, `supports_home_collection`, `active`, `operator_id` |
| `care_health_packages` | `kind` customized or sponsored; prices in integer paise (customized only); `booking_type` and sponsor (sponsored only); image bytea; `active`; `version`; shape CHECK constraint |
| `care_health_package_parameters` | Ordered parameter list |
| `care_health_package_providers` | Package to provider links |
| `care_health_bookings` | Authoritative booking. Snapshots package name, parameters, prices, provider name and city, sponsor name. Status check pending, confirmed, completed, cancelled. Unique `request_key` (idempotency) and a partial unique index preventing a duplicate active booking for the same person, package and date |
| `care_programs` | Care or wellness program: name, services text, price in paise, billing cycle, image, `active`, `version` |
| `care_program_enrollments` | Enrollment history with program name snapshot |
| `care_service_settings` | Persisted toggles per service and key |

Historical bookings are never deleted. Deactivating a provider or package only stops new bookings. Editing a package does not change existing bookings because they hold snapshots.

## 3. Backend

New files in `server/src/care/`: `healthRules.ts` (validation shared with the client), `health.ts`, `programs.ts`. Registered in `routes.ts`. All management routes sit behind the existing `requireRole('admin'|'superadmin')`, `manage('manageServices')` and rate limiters. Admins see only rows they own (`operator_id`); Super Admin sees all.

Management (`/api/care/management`):

| Endpoint | Notes |
|---|---|
| `GET/POST/PUT /health/providers`, `POST /health/providers/:id/status` | Provider directory |
| `GET /health/organizations?kind=corporate\|insurance` | Visible only with the matching `manageCorporate` or `manageInsurance` permission |
| `GET/POST/PUT /health/packages`, `GET /health/packages/:id`, `GET .../image`, `POST .../status` | Customized and sponsored packages |
| `GET /health/bookings` (filters, summary), `GET /health/bookings/export/xlsx\|pdf`, `GET /health/bookings/:id`, `POST /health/bookings/:id/status` | Reports and status changes |
| `GET /health/overview` | Overview counts and charts |
| `GET /health/sponsorship/users`, `PUT /health/sponsorship/users/:id` | Links a user to a sponsor. Needs `manageUsers` plus the organization permission |
| `GET/PUT /settings/:service` | `health_checkup`, `care_program`, `wellness_program` |
| `GET/POST/PUT /programs/:service`, `.../:id/image`, `.../:id/status`, `.../overview`, `.../enrollments`, `.../enrollments/export/xlsx` | Care and Wellness |

User (`/api/care/user/health`): `GET /options`, `GET /packages`, `GET /packages/:id`, `GET /packages/:id/image`, `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `POST /bookings/:id/cancel`.

Rules enforced on the server:

- **Prices** are integers in paise; floats and more than two decimals are rejected; offer price must not exceed actual price. The charged amount at booking comes from the database, never from the client. Sponsored bookings charge 0.
- **Parameters**: at least one, at most 60, no empty and no duplicate rows (case and spacing insensitive). Errors are keyed `parameters` and `parameters.<row>`.
- **Providers**: at least one per package. Inactive providers cannot be newly assigned and cannot receive new bookings (already-assigned inactive providers stay visible for editing). Home collection packages accept only providers that support it.
- **Sponsored eligibility** is computed in SQL from `platform_users.corporate_id` / `insurance_broker_id` and the active package. A user can neither see nor book another organization's package; direct requests get the same 404 as a missing package.
- **Booking lifecycle**: pending to confirmed or cancelled; confirmed to completed or cancelled; completed and cancelled are final. Transitions run in a transaction with row locks and write timestamps and an audit event.
- **Booking creation** is one transaction: idempotent by `request_key`, locks the package, checks eligibility, setting flags, slot and date (today to +90 days, IST), dependent ownership, then writes the legacy `user_service_bookings` mirror and `care_health_bookings`.
- **Images**: JPG, JPEG, PNG, WEBP, at most 2 MB, structurally decoded with sharp. The old image is kept until the replacement is validated and the transaction commits. Images are served only through authenticated endpoints.
- Errors use the existing `CareError` and field-error format. Unique violations map to field errors; raw database errors are not returned.

## 4. Settings

The existing toggles are persisted. No new settings were added.

| Service | Setting | Effect today |
|---|---|---|
| Health Checkup | Require Fasting Confirmation | **Enforced**: booking needs fasting confirmation |
| Health Checkup | Auto-Assign Nearest Center | **Enforced**: provider chosen by PIN, then city, when the user does not pick one |
| Health Checkup | Allow Home Sample Collection | **Enforced**: home collection bookings rejected when off |
| Health Checkup | Digital Reports via WhatsApp | **Stored only.** There is no messaging integration |
| Care | Auto-Renewal, Mandatory Initial Consultation, Monthly Progress Reports, Allow Plan Pausing | **Stored only.** No enrollment, billing or email flow exists |
| Wellness | Health Assessment, Flexible Scheduling, Group Classes, Weekly Reminders | **Stored only.** No enrollment, scheduling or notification flow exists |

The settings screen shows a note listing the stored-only toggles.

## 5. Frontend

All new UI reuses the existing design system (`serviceUi`, `CareUi`, `ServiceDetailShell` in live mode, Button, theme tokens, shared validation and `UploadField`). New files in `client/src/components/care/`:

`HealthManagement`, `HealthPackageForm`, `ParameterList`, `ProviderPicker` (searchable multi-select, add-provider dialog, provider manager), `SponsorMembers`, `ServiceSettingsPanel`, `ProgramManagement`, `UserHealth`, `AuthImage`, `authImageHooks`, `healthTypes`.

Changed: `HealthCheckupDetails`, `ProgramServiceDetails`, `CareProgramsDetails`, `WellnessProgramsDetails`, `programServiceTypes` (fixtures removed, tabs and labels kept), `serviceUi` (`SettingToggle` and `SaveBar` accept controlled and disabled props), `UploadField` (WebP signature), `AppRoutes` (`/user/health-checkups`), `UserServicesCom` (the Preventive Health Checkup tile opens the new page), tour descriptions in `tours/services.ts`.

Admin Health Checkup tabs: Overview, Health Packages, Sponsored Health Checkups, Reports, Settings. The customized form has name, actual price, offer price, parameters, provider multi-select and image. The sponsored form has name, Assigned To, organization, booking type, parameters, providers and image; it has no price fields. The image field shows the formats, 2 MB limit and the 1200 × 800 px recommendation, supports click and drop, preview, replace and removing a selected file, shows the existing image on edit and does not require re-upload.

User page `/user/health-checkups`: package list (customized, plus sponsored when eligible), package detail with parameters, patient (self or dependent), booking type, centre (or automatic assignment), date, slot, home-collection address and PIN, fasting confirmation when required, review step, confirmation, tracking timeline, history and cancellation.

Care and Wellness keep the existing Overview, Programs, Reports and Settings layout, now backed by the API. Reports became an enrollment history table with filters and Excel export.

## 6. Assumptions and decisions to confirm

1. Customized packages: the user chooses clinic visit or home collection (home collection gated by the setting and by the provider). The spec only fixed the booking type for sponsored packages.
2. Payment: no gateway exists, so customized bookings record the price and are marked "Not collected online". Nothing is charged.
3. Sponsor link: there was no existing user-to-sponsor relationship, so one was added (section 2). Admins link users with the **Eligible Members** dialog. Until users are linked, no one sees sponsored packages.
4. The legacy `user_service_bookings` row is kept as a mirror so existing history screens still show the booking. Status mapping: pending and confirmed show as Confirmed. `care_health_bookings` is authoritative.
5. The legacy `POST /api/user/bookings` rejects `full-body-checkup` (409). Legacy cancel of a pending or confirmed health booking is also rejected (409); users cancel from the new page.
6. Package and program images are optional. A stored image can be replaced but not cleared.
7. Care and Wellness price and billing cycle are stored as entered; the existing "price per cycle" rule is unchanged.
8. Upload table: package, program and hospital images 2 MB (hospital images are not implemented: providers have no image field in the specification). The 5 MB supporting-document limit was not adopted: existing doctor and pharmacy documents keep the stricter 2 MB limit to avoid loosening a security limit.

## 7. Limitations

- **Care and Wellness enrollments have no producer.** The Reports and the Overview read `care_program_enrollments`, but no user-facing enrollment flow exists (and none was specified), so these screens are empty until a producer is built. The fixture "Total Revenue" and "Avg Rating" metrics were removed because they cannot be derived honestly.
- Subscription quotas for health checkups (the "1 Checkup / Year" text) are client-side demo logic in `UserServicesCom.tsx`. They are not enforced on the server.
- No payments, refunds, notifications, WhatsApp or email.
- Service catalog headline figures on the hub screen (Total Services, Partners, Revenue) are still fixtures and are outside this task.
- Hospital and diagnostic centre records are managed inside Health Checkup only; there is no separate hospital dashboard (excluded by the spec).
- Provider selection by PIN or city is a simple prefix and substring match, not distance based.
- Reports export up to 5,000 rows.
- Tests ran on PostgreSQL 16 (the production version is 18). Not run: client unit tests (none exist), cross-browser tests, assistive-technology tests, load tests.

## 8. Verification (see handover for commands)

Run on a disposable PostgreSQL 16 with synthetic data: `npm run test:health` 6 of 6 groups, `npm run test:care` 8 of 8 (regression). Server `tsc` 0 errors. Client `tsc` 0 errors, ESLint 35 errors and 3 warnings (identical to the baseline, none in new code), production build passes (JS 1,768 kB against 1,734 kB before). Browser-verified on a built copy with Chromium against a disposable API: admin package create, validation, image rejection, edit; sponsored create and eligibility link; user booking and confirmation; report, confirm, export, settings persistence; Care and Wellness tabs. Layouts were checked at 320, 375, 768 and 1920 px in light and dark themes with no horizontal overflow. Not browser-tested: package edit with image replace failure, the provider manager dialog, program create and edit forms, WebKit and Firefox.
