# ZoroCare — Feature Inventory

Analyzed commit `6f3135c`, 2026-12-10. Status vocabulary:

- **Implemented**: present in source and wired end to end.
- **Partial**: present with known gaps.
- **Sample data**: UI exists but renders fixtures. No backend.
- **Not implemented**.
- **n/a**: not applicable.

Verification vocabulary:

- **Integration-tested**: exercised by `server/test/care.integration.test.ts` on a disposable PostgreSQL 16 (synthetic data).
- **Type-checked**: compiled only.
- **Source-reviewed**: read, not executed.
- **Not verified**: no check in this analysis.

"Database Status" is based on source DDL and, for care tables, on schema introspection of a disposable database. No deployed database was inspected. "Backend Status" and "Frontend Status" reflect source inspection. Where a row was not read in detail it says so.

| Portal | Module | Feature | Frontend Status | Backend Status | Database Status | Verification Status |
|---|---|---|---|---|---|---|
| Public | Website | Marketing pages, contact form | Implemented | Not implemented (form only logs to console, ZC-14) | n/a | Source-reviewed |
| All | Auth | Role logins (superadmin, admin, insurance, corporate, user) | Implemented | Implemented, typed `kind`/`id` tokens | Legacy tables | Integration-tested (role gates). Login handlers type-checked |
| All | Routing | Not-found page | Not implemented (no `*` route) | n/a | n/a | Source-reviewed |
| Doctor | Auth | Activation by one-time code, login, session version | Implemented | Implemented | `care_doctors` | Integration-tested |
| Doctor | Dashboard | Totals, incoming requests, availability toggle | Implemented | Implemented | `care_consultations`, `care_doctors` | Integration-tested (API). UI source-reviewed |
| Doctor | Consultations | Accept, decline, join voice or video, complete | Implemented | Implemented | `care_consultations`, `care_call_signals` | Integration-tested (API with synthetic signalling). Not tested on real networks |
| Doctor | Prescriptions | Draft, preview, submit, PDF | Implemented | Implemented | `care_prescriptions`, `care_prescription_items` | Integration-tested |
| Doctor | Profile | Registration and verification details | Implemented | Implemented | `care_doctors`, `care_doctor_files` | Integration-tested |
| Doctor | Guided Tour | Overview tour | Implemented | n/a | n/a | Type-checked. Traversal not re-run |
| Super Admin | Administration | Admin accounts, permissions, activity log | Implemented | Implemented | `admins`, `admin_activities` (lazy) | Type-checked. Gate integration-tested |
| Super Admin | Hubs | Users, corporates, insurance | Implemented | Implemented, authenticated | `platform_users`, `corporates`, `insurance_brokers` | Gate integration-tested. CRUD not tested |
| Super Admin / Admin | Service Management | Catalog and hub | Implemented | Counts for two live services only | n/a | Source-reviewed |
| Super Admin / Admin | Instant Doctor Consultation | Doctors (onboard, documents, verify, activate, deactivate) | Implemented | Implemented | `care_doctors`, `care_doctor_files` | Integration-tested |
| Super Admin / Admin | Instant Doctor Consultation | Consultations list, prescription history, settings | Implemented | Implemented. Clinical access is a separate privilege | `care_consultations`, `care_prescriptions` | Integration-tested |
| Super Admin / Admin | Instant Doctor Consultation | Prescription template preview | Implemented (one standard layout) | Implemented | n/a | Integration-tested |
| Super Admin / Admin | Order Medicine | Medical stores, licences | Implemented | Implemented | `care_stores` | Integration-tested |
| Super Admin / Admin | Order Medicine | Inventory, CSV/XLSX import | Implemented | Implemented | `care_inventory` | Integration-tested |
| Super Admin / Admin | Order Medicine | Medicine orders, pharmacy review, status flow, cancel | Implemented | Implemented | `care_orders`, `care_order_items` | Integration-tested |
| Super Admin / Admin | Order Medicine | Reports and XLSX/PDF export | Implemented | Implemented | aggregates | Integration-tested |
| Super Admin / Admin | Order Medicine | Settings tab (delivery fee, radius, toggles) | Sample data (inert controls) | Not implemented | none | Source-reviewed |
| Super Admin / Admin | Other services (dental, eye, ambulance, NRI, optical, clinic) | Detail workspaces | Sample data | Not implemented | none | Source-reviewed (sampled) |
| Admin | Hubs | Users, corporates, insurance hubs | Implemented | Implemented (shared management routes) | legacy tables | Gate integration-tested |
| Insurance | Portal | Dashboard, management pages | Implemented (7 routes) | Login only. Data views not verified | `insurance_brokers` | Type-checked |
| Corporate | Portal | Dashboard, users, sponsored services, history | Implemented (6 routes) | Login and profile only. Data views not verified | `corporates` | Type-checked |
| Corporate | Navigation | Wellness Services, Care Programs, Dental links | Broken: no routes | n/a | n/a | Source-reviewed |
| User | Instant Doctor Consultation | Request with dependent and mode (voice/video), live status, call, history | Implemented (`/user/consultations`) | Implemented | `care_consultations`, `user_service_bookings` | Integration-tested (API). UI not browser-tested here |
| User | Prescriptions | View, download PDF (owner and dependents) | Implemented | Implemented | `care_prescriptions` | Integration-tested |
| User | Order Medicine | Browse medicines, place orders, track, cancel (`/user/medicine-orders`) | Implemented | Implemented | `care_orders`, `care_inventory` | Integration-tested (API) |
| User | Bookings | Service bookings and cancel | Implemented | Implemented. Consultation path validated. Others trust client fields | `user_service_bookings` | Source-reviewed. Cancel-with-linked-consultation guard covered indirectly |
| User | Dependents | CRUD, limit of 10 | Implemented | Implemented. Cap check not atomic | `user_dependents` | Not tested |
| User | Subscriptions | Activate, view, cancel scheduled | Implemented | Implemented. No payment gateway. GET mutates state | `user_subscriptions` | Not tested |
| User | Smart Ring booking | Booking request | Implemented (browser sessionStorage only) | Not implemented | none | Source-reviewed |
| All | Guided Tour | Role-based tours, launcher, Service Management and Doctor tours | Implemented | n/a | local storage | Type-checked, lint-clean. Full traversal not re-run |
| All | Dark theme and mobile navigation | Tokens, `MobileAppNav` | Implemented | n/a | n/a | Type-checked. Not re-measured |
| Platform | Migrations | Versioned runner with ledger | n/a | Implemented (`npm run migrate:care`) | `care_schema_migrations` | Applied on disposable DB |
| Platform | Notifications (email, SMS, push) | Doctor invitations, order updates | Not implemented | Not implemented | none | n/a |
| Platform | Payments | Gateway and settlement | Not implemented | Not implemented | none | n/a |
| Platform | MedPlus integration | Partner pharmacy | Not implemented (disabled boundary only) | Not implemented | `source` CHECK allows only `'zorocare'` | n/a |
| Platform | TURN relay, HTTPS | Call connectivity | Configuration notice in UI | Env-driven credentials | n/a | Not verified |
| Platform | CI, client tests | Automation | Not implemented | One server suite, not in CI | n/a | n/a |

Added 2026-12-10 (uncommitted work, see `docs/implementation/HEALTH_PROGRAM_SERVICES.md`):

| Portal | Module | Feature | Frontend Status | Backend Status | Database Status | Verification Status |
|---|---|---|---|---|---|---|
| Super Admin / Admin | Health Checkup | Providers (hospitals, diagnostic centres): create, edit, activate | Implemented | Implemented | `care_providers` | Integration-tested, browser-checked (create via package form) |
| Super Admin / Admin | Health Checkup | Customized packages: price, parameters, providers, image | Implemented | Implemented | `care_health_packages` and children | Integration-tested, browser-checked |
| Super Admin / Admin | Health Checkup | Sponsored packages (corporate or insurance broker, booking type, no price) | Implemented | Implemented, eligibility from verified link | `care_health_packages`, `platform_users.corporate_id`, `insurance_broker_id` | Integration-tested, browser-checked |
| Super Admin / Admin | Health Checkup | Eligible Members (link user to sponsor) | Implemented (dialog) | Implemented | `platform_users` | Integration-tested (API). Dialog browser-checked |
| Super Admin / Admin | Health Checkup | Overview, booking Reports, status actions, Excel and PDF export | Implemented | Implemented | `care_health_bookings` | Integration-tested, browser-checked (report, confirm, Excel) |
| Super Admin / Admin | Health Checkup | Settings | Implemented | Implemented. Fasting, auto-assign and home collection enforced. WhatsApp reports stored only | `care_service_settings` | Integration-tested, browser-checked |
| User | Health Checkup | Package list, detail, booking (dependent, date, slot, home address, PIN), tracking, history, cancel | Implemented (`/user/health-checkups`) | Implemented | `care_health_bookings`, legacy mirror row | Integration-tested, browser-checked |
| User | Health Checkup | Subscription quota for checkups | Sample data (client-side) | Not implemented | none | Source-reviewed |
| Super Admin / Admin | Care Programs | Programs CRUD with image, activate, Overview, enrollment history Reports, Settings | Implemented | Implemented. Settings stored only | `care_programs`, `care_program_enrollments`, `care_service_settings` | Integration-tested. Programs list, Reports and Settings browser-checked. Create and edit form not browser-checked |
| Super Admin / Admin | Wellness Programs | Same as Care Programs | Implemented | Implemented. Settings stored only | same | Same as Care Programs |
| User | Care and Wellness | Enrollment into a program | Not implemented | Not implemented (no producer of enrollments) | `care_program_enrollments` has no writers | n/a |

## Service Catalog (2026-12-10)
Overview from `GET /api/care/management/catalog` (live, 30 s poll). View dialogs fetch fresh records. Delete is delete / archive / blocked, decided by the backend (`lifecycle.ts`). Details: `docs/implementation/SERVICE_CATALOG_ENHANCEMENTS.md`. (Ambulance, NRI, Dental, Eye Care and Optical were Not Connected here; they are connected again, see below.)

## Additional Healthcare Services (2026-12-10, uncommitted)
Ambulance, NRI, Dental Care, Eye Care and Optical are Connected again on real data (migration 005). Admin: partner, request, history and settings tabs per service; NRI has packages and leads; Optical has a per-partner lens catalogue and orders. User: `/user/ambulance|dental|eye|optical|nri`. Partners need registration, verification and activation before users see them. NRI prices are admin-entered country currency plus INR, never converted. No tracking, ETA, payment or exchange rates. Details and limitations: `docs/implementation/ADDITIONAL_HEALTHCARE_SERVICES.md`.

## Medical Centers (2026-12-11, uncommitted)
Clinic onboarding with verification and activation policy; bulk Excel upload with preview, confirmation and error report; clinics list with search, filter and export; clinic overview with quick actions; per-clinic Dashboard, Bookings, Checkups, Reports (draft, release, versions), Employees, Services and Settings tabs. Archive-or-block deletion. User access to released reports through the API. See `docs/implementation/MEDICAL_CENTERS_MODULE.md`.
