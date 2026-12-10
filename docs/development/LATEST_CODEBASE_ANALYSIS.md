# ZoroCare — Latest Codebase Analysis

| Item | Value |
|---|---|
| Analyzed commit | `6f3135cc7df1d7531d8647dbad0852881a182749` (branch `main`, 2026-12-10 00:03 +0530, "feat : working on service module") |
| Working-tree state at analysis start | Clean: 0 modified, 0 staged, 0 untracked. 1 pre-existing stash entry (not created or touched by this analysis) |
| Verification date | 2026-12-10 |
| Previous Claude baseline | commit `3508334` (audit of 248 tracked files) |
| Nature of this analysis | Read-only. No application source, dependency, configuration, database or git state was changed. Only `docs/development/` was added |

This is a read-only re-analysis after development continued with another coding agent (Codex). It records what was inspected, what was executed, and what was **not** verified. Treat "Structural" coverage as inspection by tooling (type-check, lint, build, grep), not as a manual line-by-line review.

---

## 1. Verification methodology and limits

| Check | Where it ran | Result | Limits |
|---|---|---|---|
| `tsc --noEmit` (client app, client node config, server) | The user's repo (device) | 0 errors in all three | Type-check only |
| `eslint .` (client) | The user's repo (device) | **35 errors, 3 warnings**. 26 `react-hooks/set-state-in-effect`, 7 `no-explicit-any`, 3 `exhaustive-deps` (warnings), 2 `react-hooks/purity`. 0 diagnostics in `components/care` and `guided-tour` | The server has no lint script |
| Client production build (`vite build`) | **Scratch copy in the cloud sandbox** with Linux `node_modules` (hash-identical sources, 198 client files, 58 server files) | Passes | The device's `node_modules` are macOS builds, so `vite build` does not run there. Installing packages is forbidden, so the build was not run in the repo |
| Server integration test `npm run test:care` | Scratch copy, **disposable PostgreSQL 16.15** (Unix socket, own data directory, synthetic accounts only) | **8 of 8 groups pass** (about 5.5 s) | Codex reported PostgreSQL 18. No existing database was touched. No HTTPS, TURN, real browsers or payment gateway involved |
| Schema introspection | Same disposable database after the migrations and tests | 20 tables, 17 FKs, 53 indexes, 29 checks, 17 unique, 20 PKs | This is not a deployed database. The source-defined `admin_activities` table is created lazily and was not created in the run |
| `npm audit` | Scratch copy, lockfiles as committed | Server 4 moderate. Client 17 (1 critical, 6 high, 10 moderate) | Registry result at the verification date. Reachability not assessed |
| Static counts (routes, endpoints, LOC) | Scratch copy and repo | See §3 | Counts come from grep and scripts over route files |

Not performed: real-browser or E2E testing, screen-reader testing, contrast or WCAG measurement, performance or load profiling, TURN or HTTPS verification, device `vite build`, execution of any migration against an existing database.

Synthetic-media browser tests (Codex's reports of voice and video rooms) do not establish production call reliability. This analysis did not repeat them.

### Review coverage (honest statement)

The repo has 307 tracked files. **The analysis is not a complete manual review of every file.**

| Group | Files | Detailed manual read | Structural only |
|---|---|---|---|
| `server/src/care/*` (16) | 16 | 15 fully. `validationRules.ts` lines 1–120 of 278 only | — |
| Server core (`app.ts`, `server.ts`, `middleware/authMiddleware.ts`, `config/db.ts`) | 4 | 4 | — |
| Server legacy diff-reviewed (`userBookingController`, `userBookingModel`, `userAuthController`, `corporateAuthRoutes`, `saAdminModel` activities code) | 5 | 5 (diff or section) | — |
| Server other legacy (controllers, models, routes) | about 34 | Route files grepped for verbs and middleware. Subscription and dependent models grepped for the ZC-09 patterns | Remainder |
| `server/migrations` (2), `server/test` (1) | 3 | Migrations in full. Test: header and test names (373 lines) | Test bodies |
| Client care components (17) | 17 | `careApi`, `careHooks`, `DoctorPortal`, `ConsultationList`, `PrescriptionEditor`, `CallRoom`, `formValidation`, `ServiceOperations` | `UserCare`, `ManagementRecords`, `PharmacyInventory`, `OrderList`, `PharmacyReports`, `CareUi`, `UploadField`, `careTypes`, `display` |
| Client routing and auth (`AppRoutes`, `ProtectedRoute`, `accountFetch`, `vite.config.ts`, `package.json`) | 5 | 5 | — |
| Guided Tour (18 files) | 18 | Own prior work, plus `tours/doctor.ts`, and diffs of `tourConfig`, `tourStorage`, `tourTypes`, `tours/services.ts`, `MobileAppNav` | The rest, unchanged from my earlier session |
| Service Management hub, shell, `DoctorConsultationDetails`, `OrderMedicineDetails` | 4 | 4 (hub partially: lines 1–60) | `ServiceDetailShell` diff and other `details/*` |
| `TeleConsultationFlowModal`, `UserServicesCom`, `UserHistoryCom`, `CommonLogin` | 4 | grep only | Not diff-reviewed |
| All other client files (about 110) | about 110 | — | Type-check, lint, build and grep only |
| `docs/audit` (18) | 18 | `01` and `16` in full. The other 16 were not read; their IDs and claims were taken from `16` | |
| `docs/implementation/CARE_SERVICES.md` | 1 | Full | |

Attribution of changes between this tool and Codex rests on commit history, the implementation doc and the diff. Per-file authorship proof is not available except for the Guided Tour and earlier UI work done in my own sessions.

---

## 2. Repository metrics

Methodology: tracked files from `git ls-files`; "source" means `.ts/.tsx/.css/.sql` excluding `.d.ts`; LOC is physical lines (`cat | wc -l`), comments and blanks included. The earlier baseline used a different counting script, so small differences are expected.

| Metric | Previous baseline (3508334) | Now (6f3135c) | Notes |
|---|---|---|---|
| Tracked files | 248 | **307** | +59 net (+76 added, −24 deleted old `Claude outputs/*`, other changes) |
| Source files | 220 | **260** | client/src 198, server/src 58, migrations 2, test 1, config 1 |
| Source LOC, total | 40,262 | **44,241** | client/src 38,754, server/src 4,918, test 373, migrations 196 |
| Frontend LOC / files | — | 38,754 / 198 (169 `.tsx`, 28 `.ts`, 1 `.css`) | |
| Backend LOC / files | — | 5,487 / 61 (src + test + migrations) | |
| Care server module | none | 2,025 LOC / 16 files | |
| Care client module | none | 1,816 LOC / 17 files | |
| Guided Tour | — | 2,983 LOC / 18 files | |
| React components (`.tsx` files) | — | 169 (components 118, pages 42, layouts 5, other 4) | `.tsx` file count, not a component-symbol count |
| Shared components (`components/common`) | — | 41 `.tsx` (63 files) | |
| Portals | 5 | **6** (adds Doctor) | |
| Frontend route elements | 48 URLs | 62 `<Route>` elements (56 with `path`, 6 index redirects) | Counting method differs |
| Wildcard / not-found route | none | **none** | ZC-11 |
| API handlers, legacy | 33 | **34** (+ corporate profile) | |
| API handlers, care | — | 48 distinct handlers, about 82 mounted (method, path, role-prefix) pairs | Same handler is mounted under several role prefixes |
| Database tables (source-defined) | 9 | **21** | 9 legacy + 11 care + ledger (`care_schema_migrations`) |
| Migrations | 0 | 2 (`001_care_services.sql`, `002_booking_patient.sql`) | Versioned runner with checksum ledger |
| Dependencies | — | Client 9 + 11 dev. Server 13 + 11 dev | |
| Test files | 0 | 1 (`server/test/care.integration.test.ts`, 8 groups) | No client tests, no CI |
| TypeScript errors | 0 | 0 | |
| ESLint | 36 errors, 3 warnings | **35 errors, 3 warnings** | |
| Build | passes | passes (scratch copy) | |
| Main JS bundle | 1,661.16 kB (gzip 337.29) | **1,734.10 kB (gzip 360.65)** | +72.9 kB. Care and doctor code is eager |
| CSS | — | 160.38 kB (gzip 26.39) | |
| Tour chunk (lazy) | — | 58.26 kB (gzip 16.21) | |
| Debt findings | 23 (2 P0, 13 P1, 8 P2) | See §10 | Re-assessed against current code |
| Health score | 38.8/100 | **Not recalculated** | The previous weights are not reproduced here, so no number is carried forward or invented |

Largest source files: `UserServicesCom.tsx` 1,633 lines, `UserSubscriptionCom.tsx` 1,181, `AdminCorporateHubCom.tsx` 1,073, `AdminInsuranceHubCom.tsx` 1,055, `SuperAdminUserHubCom.tsx` 1,048.

---

## 3. Architecture

```mermaid
flowchart LR
  subgraph Browser["React 19 SPA (Vite 8, Tailwind 4, Router 7)"]
    Pub[Public website]
    Portals[Portals: SuperAdmin, Admin, Insurance, Corporate, User, Doctor]
    Care[components/care + careApi]
    Tour[Guided Tour lazy chunk]
  end
  subgraph API["Express 5 (server/src/app.ts)"]
    CareR["/api/care (mounted BEFORE the 50 MB parser)"]
    Legacy["/api/auth, /api/superadmin/*, /api/admin|insurance|corporate|user/auth, /api/user/*"]
    MW[authenticateJWT, requireRole, manage]
  end
  DB[(PostgreSQL)]
  Portals --> Care --> CareR
  Portals --> Legacy
  CareR --> MW
  Legacy --> MW
  CareR --> DB
  Legacy --> DB
  Browser -. shared validation by relative import .-> API
```

Notes:
- The care router has per-prefix body limits (management 6 MB, doctor 128 KB, user 96 KB, doctor auth 16 KB). The legacy parsers stay at 50 MB.
- The client imports `server/src/care/validationRules.ts` and `uploadRules.ts` by relative path, and `vite.config.ts` has `server.fs.allow` for them. The client build depends on the `server/` folder being present.
- Legacy tables are created by startup DDL in `server.ts`. Care tables are created by `npm run migrate:care`, which is not run at startup, and which depends on legacy tables existing first.

### Authentication and authorization

```mermaid
sequenceDiagram
  participant C as Client
  participant L as Login route
  participant M as authenticateJWT
  participant R as requireRole / manage
  participant H as Handler
  C->>L: credentials
  L-->>C: JWT {kind, id} (audience zorocare-account, 1 day)
  C->>M: Authorization: Bearer
  M->>M: verify signature, kind in allowed set, integer id
  M->>R: req.user = {kind, id}
  R->>R: requireRole(kind) and manage(permission) (admins: status Active and permissions JSON)
  R->>H: allowed
```

Doctor sessions add a `session_version` check and `requireActiveCareAccount`. User accounts get an active-status check on care routes only.

### Consultation lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending: user requests
  pending --> accepted: doctor accepts (SKIP LOCKED assignment)
  pending --> declined: doctor declines
  pending --> cancelled: user cancels
  pending --> missed
  accepted --> in_progress: room opened
  accepted --> cancelled
  in_progress --> completed: doctor completes
  completed --> [*]
  declined --> [*]
  cancelled --> [*]
  missed --> [*]
```

A unique partial index permits one open consultation per doctor. Exact allowed transitions per actor are in the transition table in `care/consultations.ts`.

### Prescription and order lifecycle

```mermaid
flowchart LR
  A[Completed consultation] --> B[Draft] --> C[Preview PDF] --> D[Submit: snapshot, immutable, one per consultation]
  D --> E[Patient PDF without internal notes]
  O1[Pending] --> O2[Confirmed] --> O3[Processing] --> O4[Ready] --> O5[Out for delivery] --> O6[Delivered]
  O1 -. prescription-required: owned issued prescription + pharmacy review .-> O2
  O1 --> X[Cancelled: stock restored once]
```

### Portal hierarchy

```mermaid
flowchart TD
  SA[Super Admin: all management; clinical/pharmacy privileges only via env ID lists] --> AD[Admin: permission JSON; owns doctors and stores by operator_id]
  AD --> DR[Doctor: own consultations and prescriptions]
  AD --> IN[Insurance]
  AD --> CO[Corporate]
  IN --> US[Users]
  CO --> US
  AD --> US
```

### Database (care ERD, from the disposable database)

```mermaid
erDiagram
  admins ||--o{ care_doctors : operator_id_SET_NULL
  admins ||--o{ care_stores : operator_id_SET_NULL
  care_doctors ||--o{ care_doctor_files : has
  care_doctors ||--o{ care_consultations : assigned
  platform_users ||--o{ care_consultations : requests
  user_dependents ||--o{ care_consultations : dependent_SET_NULL
  user_service_bookings ||--o{ care_consultations : booking
  user_dependents ||--o{ user_service_bookings : care_dependent_id_SET_NULL
  care_consultations ||--o{ care_call_signals : signals
  care_consultations ||--o| care_prescriptions : one_per_consultation
  care_prescriptions ||--o{ care_prescription_items : items
  care_stores ||--o{ care_inventory : stocks
  care_stores ||--o{ care_orders : fulfils
  platform_users ||--o{ care_orders : places
  care_prescriptions ||--o{ care_orders : referenced
  care_orders ||--o{ care_order_items : lines
  care_inventory ||--o{ care_order_items : sold
```

All care FKs are NO ACTION except `operator_id` and the two dependent links (SET NULL). `care_events` has no FK. `user_dependents`, `user_subscriptions` and `user_service_bookings.user_id` still have **no** FK to `platform_users` (ZC-07).

---

## 4. Portals and permission matrix

Basis: backend enforcement read in source, and integration test group 1 (role and permission gates) on the disposable database. UI visibility is not treated as enforcement.

| Portal | Frontend routes | Auth guard (client) | Backend principal | Care or management APIs reachable |
|---|---|---|---|---|
| Super Admin | `/super-admin-login`, 7 `/super-admin/*` | `ProtectedRoute`, localStorage flag | `superadmin` | `/api/superadmin/*` (needs matching `manage(...)`), `/api/care/management/*` with `manageServices`. Clinical and pharmacy privileges only via env ID lists |
| Admin | `/admin-login`, 6 `/admin/*` | same | `admin` (status Active) | `/api/care/management/*` with `permissions.manageServices`. Clinical access and pharmacy verification need explicit permission flags |
| Insurance | 7 `/insurance/*` | same | `insurance` | Legacy login only. No care APIs |
| Corporate | 6 `/corporate/*` | same | `corporate` | Legacy login plus `GET /api/corporate/auth/profile`. No care APIs |
| User | 8 `/user/*` including `/user/consultations`, `/user/medicine-orders` | same | `user` | `/api/user/{dependents,bookings,subscriptions}`, `/api/care/user/*` (needs active status) |
| Doctor | `/doctor-login`, 4 `/doctor/*` | `ProtectedRoute` with `doctor_auth` flag | `doctor` | `/api/care/doctor/*` (needs active, verified account). `/api/care/doctor/auth/{activate,login}` public |

The client guard is a localStorage flag only. Server-side enforcement is the real control. Doctor tokens are in `sessionStorage`; other portals' tokens can be in either storage scope.

---

## 5. API inventory

Auth: **Public** = none. **JWT+role** = `authenticateJWT` then `requireRole`. **Mgmt** = `/api/care/management` with `requireRole(admin|superadmin)`, `manage('manageServices')` and a 240/min limiter. Privilege gates *inside* handlers (clinical access, pharmacy verification) are noted.

### Legacy (34)

| Method | Endpoint | Module | Authentication | Authorized roles | Validation | DB entities | Frontend consumer |
|---|---|---|---|---|---|---|---|
| GET | `/health` | Platform | Public | any | none | none | none (ops) |
| POST | `/api/auth/super-admin/login` | Auth | Public | — | controller-level | `super_admins` | CommonLogin |
| POST | `/api/admin/auth/login` | Auth | Public | — | controller | `admins` | CommonLogin |
| POST | `/api/insurance/auth/login` | Auth | Public | — | controller | `insurance_brokers` | CommonLogin |
| POST | `/api/corporate/auth/login` | Auth | Public | — | controller | `corporates` | CommonLogin |
| GET | `/api/corporate/auth/profile` | Auth | JWT+role | corporate | none (id from token) | `corporates` | Corporate layout |
| POST | `/api/user/auth/login` | Auth | Public | — | controller | `platform_users` | CommonLogin |
| GET, POST | `/api/superadmin/admins`, `PUT, DELETE …/:id` | Administration | JWT + `requireRole(superadmin)` + `manage('administration')` | superadmin | untyped body (ZC-15) | `admins` | SuperAdminAdministrationCom |
| GET | `/api/superadmin/admins/activities` | Administration | same | superadmin | none | `admin_activities` (lazy DDL) | SuperAdmin |
| GET, POST, PUT/:id, DELETE/:id | `/api/superadmin/insurance-brokers` | Insurance | JWT + `manage('manageInsurance')` | superadmin, admin with flag | controller | `insurance_brokers` | hubs |
| GET, POST, PUT/:id, DELETE/:id | `/api/superadmin/corporates` | Corporate | JWT + `manage('manageCorporate')` | same | controller | `corporates` | hubs |
| GET, POST, PUT/:id, DELETE/:id | `/api/superadmin/users` | Users | JWT + `manage('manageUsers')` | same | controller | `platform_users` | hubs |
| GET, POST, PUT/:id, DELETE/:id | `/api/user/dependents` | Dependents | JWT+role | user | controller, cap of 10 non-atomic | `user_dependents` | UserDependentsCom |
| GET, POST, PUT/:id/cancel | `/api/user/bookings` | Bookings | JWT+role | user | consultation path uses shared rules. Other services trust client fields | `user_service_bookings`, `care_consultations` (cancel check) | UserServicesCom, UserHistoryCom, TeleConsultationFlowModal |
| GET, POST, DELETE/scheduled | `/api/user/subscriptions` | Subscriptions | JWT+role | user | controller | `user_subscriptions` | UserSubscriptionCom |

### Care (48 handlers, mounted under role prefixes)

| Method | Endpoint (under `/api/care/…`) | Module | Authentication | Authorized roles | Validation | DB entities | Frontend consumer |
|---|---|---|---|---|---|---|---|
| POST | `/doctor/auth/activate` | Doctors | Public, 16 KB, per-IP limiter | doctor (one-time code) | shared rules, hashed code, 1 h expiry | `care_doctors` | DoctorLogin |
| POST | `/doctor/auth/login` | Doctors | Public, per-IP limiter | doctor | bcrypt, dummy hash for timing | `care_doctors` | DoctorLogin |
| GET | `/doctor/profile` | Doctors | JWT+role | doctor | — | `care_doctors` | DoctorProfile |
| PUT | `/doctor/profile/availability` | Doctors | JWT+role | doctor | enum | `care_doctors` | DoctorLayout |
| GET, POST | `/management/doctors` | Doctors | Mgmt | admin, superadmin | shared doctor rules, upload rules | `care_doctors`, `care_doctor_files` | ManagementRecords |
| PUT, POST status, POST activation | `/management/doctors/:id…` | Doctors | Mgmt | operator scope | shared rules | same | ManagementRecords |
| GET | `/management/doctors/:id/file/:kind` | Doctors | Mgmt | operator scope | kind enum, safe headers | `care_doctor_files` | ManagementRecords |
| GET | `/management/{operators,specialties,consultation-settings,prescription-template}` | Settings | Mgmt | admin, superadmin | — | `admins` | ServiceOperations |
| GET | `/{user,management}/consultations/options` | Consultations | JWT+role (user), Mgmt | user | — | `user_dependents`, `care_doctors` | TeleConsultationFlowModal |
| POST | `/user/consultations` | Consultations | user, active | user | shared rules, ownership of dependent and booking | `care_consultations`, `user_service_bookings` | TeleConsultationFlowModal |
| GET | `/{role}/consultations`, `/summary`, `/:id` | Consultations | doctor, user, Mgmt (clinical privilege for management detail) | per prefix, scoped by owner | id validation | `care_consultations` | ConsultationList, UserCare |
| PUT | `/{role}/consultations/:id/status` | Consultations | doctor, user | transition table per actor | enum plus transition rules | `care_consultations` | DoctorPortal, UserCare |
| POST | `/{doctor,user}/consultations/:id/room` | Calls | doctor, user | participants only | room JWT 120 s, header `X-Care-Room` | `care_consultations` | CallRoom |
| GET, POST | `/{doctor,user}/consultations/:id/signals` | Calls | room token | participants | payload size and type checks | `care_call_signals` | CallRoom (HTTP polling) |
| GET | `/{doctor,user,management}/prescriptions`, `/:id`, `/:id/pdf` | Prescriptions | per prefix | doctor (own), user (own and dependents), management (clinical privilege) | id checks. View events logged | `care_prescriptions`, `care_prescription_items`, `care_events` | PrescriptionEditor, UserCare |
| POST | `/doctor/prescriptions/:id/preview` | Prescriptions | doctor | own | shared prescription rules | same | PrescriptionEditor |
| PUT | `/doctor/prescriptions/:id` | Prescriptions | doctor | own, completed consultation | shared rules, immutable after submit | same | PrescriptionEditor |
| GET, POST, PUT, POST status, GET licence | `/management/stores…` | Pharmacy | Mgmt | operator scope | shared store rules, upload rules | `care_stores` | ManagementRecords |
| GET, POST (+`/:store/upload`), PUT | `/management/inventory…` | Pharmacy | Mgmt | operator scope | CSV/XLSX ≤500 rows, ≤1 MiB, zip checks. `version` for concurrency | `care_inventory` | PharmacyInventory |
| GET | `/user/pharmacy` | Pharmacy | user | user | — | `care_inventory`, `care_stores` | UserCare |
| GET, POST, GET/:id | `/{user,management}/orders` | Orders | user, Mgmt | user (own), management | `request_key` idempotency, server price | `care_orders`, `care_order_items`, `care_inventory` | OrderList, UserMedicineOrders |
| GET/:id/review, POST/:id/verify-prescription | `/management/orders/:id…` | Orders | Mgmt + pharmacy verification privilege | privileged admins and env-listed superadmins | — | `care_orders`, `care_prescriptions` | OrderList |
| PUT | `/{user,management}/orders/:id/status` | Orders | per prefix | transition table | enum plus transitions. Cancel restores stock once | `care_orders` | OrderList |
| GET | `/management/orders/overview` | Orders | Mgmt | admin, superadmin | — | aggregates | ServiceOperations |
| GET | `/management/reports`, `/export/:format` | Reports | Mgmt | admin, superadmin | date and format validation | aggregates | PharmacyReports |

Rows with `{role}` expand to more than one mounted pair, which is why the mounted count (about 82) exceeds the handler count (48). Handlers were checked at route-file level, and the integration test exercises most of them. Not every handler body was read line by line.

---

## 6. Care services status

| Capability | Source | Runtime evidence (this analysis) | Not verified |
|---|---|---|---|
| Instant Doctor Consultation (request, assign, accept, voice/video room, complete) | Implemented | Integration groups 3–4 pass on disposable DB | Real browsers, TURN/HTTPS, network traversal, load |
| Doctor onboarding, documents, activation | Implemented | Group 2 pass | Invitation delivery (no email service. Code handed over manually) |
| Prescription draft, preview, issue, PDF | Implemented | Group 5 pass | Visual rendering on devices |
| Order Medicine (stores, inventory, orders, reports) | Implemented | Groups 6–8 pass | Fulfilment, payment, delivery logistics |
| MedPlus | **Not integrated.** `source` is CHECK-constrained to `'zorocare'`. No adapter | — | Availability of any MedPlus API is unknown and not assumed |
| Payment settlement | None. No gateway. Order amounts are not revenue | — | |
| Notifications | None | — | |
| TURN | Optional env config (`CARE_TURN_URLS` + `CARE_TURN_SECRET`, HMAC time-limited credentials). The UI shows a configuration notice | Not tested | Needs a deployed relay. Without it, some NAT or firewall pairs will fail |
| HTTPS | Not part of the app. Provided by the deployment | Not tested | Browsers require a secure context for camera and microphone off localhost |

Validation and upload standards (shared client and server): doctor, store, inventory, prescription, medicine, delivery-address rules (`validationRules.ts`), upload rules (`uploadRules.ts`), and structural validators (`uploadValidation.ts`: sharp and pdf-lib, size and pixel caps, MIME and extension checks, safe download headers). Status: **fully implemented** in care routes and in the consultation-booking path; **not implemented** in legacy controllers; **partially verified** here (rules read lines 1–120 of 278; behavior covered by integration groups 2 and 7).

---

## 7. Reconciliation of the previous 23 findings

Statuses: **RV** Resolved and verified · **IR** Implemented, runtime verification pending · **PR** Partially resolved · **UN** Unresolved · **UV** Unable to verify. Original priorities come from the headers in `docs/audit/16` (2 P0, 13 P1, 8 P2 overall).

| ID | Original issue | Priority | Status | Current evidence | Remaining risk |
|---|---|---|---|---|---|
| ZC-01 | Management routers omitted all authentication | P0 | **RV** | All four `/api/superadmin/*` mounts use `authenticateJWT` + `manage(...)`. Admins also `requireRole('superadmin')`. Integration group 1 passes on a disposable DB | Verified at the integration level only, not on a deployed environment. Pre-existing records and fine-grained permission keys were not reviewed |
| ZC-02 | Untyped principal namespace across roles | P0 | **RV** | Tokens carry `kind` and `id`, audience `zorocare-account`. `requireRole` enforces kind. User routers use `requireRole('user')`. Group 1 passes | Tokens issued before the change are not individually checked here. Secret rotation is not covered |
| ZC-03 | Route entry on mutable storage flags, no revocation | P1 | **PR** | Doctors: `session_version` and active check on each request. Care user routes check account status. Legacy tokens have no revocation. `ProtectedRoute` still reads localStorage | Stolen legacy tokens live up to 1 day. Client flag trivially spoofable (server still enforces) |
| ZC-04 | DB TLS does not verify certificate | P1 | **UN** | `config/db.ts` still sets `rejectUnauthorized:false` for URL mode | Man-in-the-middle exposure on untrusted network paths. Deployment not inspected |
| ZC-05 | Broad limits, no abuse controls | P1 | **PR** | Care routes have per-prefix body limits and in-memory limiters. Legacy parsers still 50 MB. No security headers. No trust-proxy setting (see N-01) | Limiter is process-local. IP keys may all collapse behind a proxy |
| ZC-06 | Paid and clinical actions lack authoritative verification | P1 | **PR** | Care orders use server prices. Consultation booking now validates fields and dependent ownership. Booking `amount` and `paymentType` are still client-supplied. No payment integration. Subscription activation not re-reviewed | Misleading paid status. Billing integrity not established |
| ZC-07 | Schema lacks ownership and lifecycle constraints | P1 | **PR** | 17 FKs in the care schema and `care_dependent_id`. Legacy `user_id` columns in dependents, subscriptions and bookings still have no FK. User delete unchanged | Orphans in legacy tables. Care FKs are NO ACTION, so deletion paths need design |
| ZC-08 | Activity rows not attributable or durable | P1 | **PR** | `care_events` records `actor_kind` and `actor_id`, including document and PDF access. Legacy `admin_activities` unchanged (lazy DDL) | Legacy admin actions remain weakly attributed |
| ZC-09 | State invariants span separate queries | P1 | **UN** (legacy scope) | Subscription GET still mutates expiry and promotion. Dependent cap counts then inserts. No unique index on active or scheduled subscription. Care workflows use row locks, `SKIP LOCKED`, a partial unique index and idempotency keys | Races on subscriptions and the dependent cap |
| ZC-10 | Service workspaces render fixtures | P1 | **PR** | Instant Doctor Consultation and Order Medicine are DB-backed (`live` shell). Other service details still use sample data with a "sample data" badge | Other services remain demo content |
| ZC-11 | Corporate links not matching routes, no not-found | P1 | **UN** | Navbar still lists `/corporate/wellness-services`, `/care-programs`, `/dental`, which have no route. No `*` route exists | Dead navigation. Blank page on unknown URL |
| ZC-12 | Eager composition, large entry chunk | P2 | **UN** (worsened) | Main JS 1,661 → 1,734 kB. Care and doctor components are imported eagerly in `AppRoutes` | Slower first load |
| ZC-13 | Read payloads and DB paths scale with records | P2 | **UN** | Legacy list endpoints unchanged. Corporate bootstrap and indexes not re-examined. Care list pagination not confirmed | Growth |
| ZC-14 | Contact form logs raw fields, no delivery | P1 | **UN** | `ContactForm.tsx` line 64 still `console.log('Form submitted:', formData)` | Personal details in browser console and no delivery |
| ZC-15 | Validation varies by controller | P2 | **PR** | Care and consultation booking use shared typed rules and field errors. Other legacy controllers unchanged | Generic 500s on malformed legacy input |
| ZC-16 | Schema changes at startup, no migration pipeline | P1 | **PR** | Versioned runner with advisory lock and checksum ledger for care. Legacy startup DDL remains. `/health` is liveness only. Pool error handler still exits the process | Two schema mechanisms. Migrations need legacy tables to exist first |
| ZC-17 | Repeated management screens and request patterns | P2 | **UN** | Hub and navbar pairs and five login handlers remain. Care introduced a shared client pattern (`careApi`, `useCare`) | Policy drift |
| ZC-18 | Lint fails, no test suites | P1 | **PR** | One server integration suite (8 groups, passing). Lint 35 errors, 3 warnings. No client tests, no CI | Regression risk on the client and legacy server |
| ZC-19 | Tour depends on runtime targets | P2 | **IR** | Doctor and Service Management tours added. `data-tour` targets exist for the doctor workspace and the service shell | Full traversal not re-run here |
| ZC-20 | Dense views and weaker semantics | P2 | **UV** | Not measured in this analysis. Codex reports responsive renders but they were not repeated | No WCAG result |
| ZC-21 | Fulfilment details in session storage | P2 | **UN** | `smartRingBooking.ts` still persists to `sessionStorage` | Shared-device exposure |
| ZC-22 | Dependency advisories | P1 | **PR** | Server: 4 moderate (transitive via `write-excel-file`/`archiver-node` → `minimatch`), no high. Client: 17 (1 critical transitive `cross-spawn`, 6 high, 10 moderate), mostly dev tooling plus `react-router` and `vite` | Client runtime exposure of `react-router` (high) unassessed |
| ZC-23 | DOM-wide table relabelling observer | P2 | **UN** | `ResponsiveTables.tsx` still uses `MutationObserver` | Cost on large tables |

Counts: RV 2 · IR 1 · PR 10 · UN 9 · UV 1 (total 23). (The IR and RV labels apply to implemented work, not to deployed behavior.)

---

## 8. New findings (not in the previous register)

| ID | Priority | Finding | Evidence |
|---|---|---|---|
| N-01 | P1 | No `trust proxy` setting. The IP-keyed limiters (for example 12/min on doctor auth) would key on the proxy address in a proxied deployment and throttle all users together | grep of `server/src` finds no `trust proxy` |
| N-02 | P2 | Client build imports server source by relative path (`../../../../server/src/care/...`), coupling the two packages | `components/care/*`, `vite.config.ts` `server.fs.allow` |
| N-03 | P2 | Doctor shell stays visible when the `sessionStorage` token is gone but `doctor_auth` remains in localStorage. Only a manual "Return to sign in" recovers | `DoctorPortal.tsx`, `ProtectedRoute.tsx` |
| N-04 | P2 | `window.confirm` gates prescription issue and consultation completion, so it is not accessible or testable | `PrescriptionEditor.tsx`, `DoctorPortal.tsx` |
| N-05 | P2 | Store deactivation does not check for open orders (doctor deactivation does) | `stores.ts` vs `doctors.ts` `ensureIdle` |
| N-06 | P2 | Call signalling is HTTP polling at about 46 requests/min per participant, and works without TURN only on friendly networks | `CallRoom.tsx`, `consultations.ts` |
| N-07 | P2 | Opening a prescription writes a `viewed` event row on each GET (write amplification) | `prescriptions.ts` |
| N-08 | P2 | The `care_call_signals` cleanup is a table-wide `DELETE` on every signal POST | `consultations.ts` |
| N-09 | P2 | Management users with `manageServices` can see order customer names and addresses | `orders.ts` management scope |
| N-10 | P2 | `admin_activities` is created lazily inside request-time functions rather than at startup or in a migration | `saAdminModel.ts` |
| N-11 | P2 | Care migrations require legacy tables created by startup DDL, so a fresh database needs the server started before `migrate:care` | migrations and `server.ts` |
| N-12 | P2 | Doctor portal does not follow the `pages/` and `layouts/` convention of the other portals, with an inline header | `components/care/DoctorPortal.tsx` |
| N-13 | P2 | Test coverage is a single DB-backed suite and runs only with an isolated database guard. It is not wired to CI | `server/test`, `package.json` |

Priorities are my assessment on the same scale as the register, not a score.

---

## 9. Dependencies and audit summary

| Package | Dependencies | Dev dependencies | `npm audit` (verification date) |
|---|---|---|---|
| client | 9 | 11 | 17 total: 1 critical, 6 high, 10 moderate |
| server | 13 | 11 | 4 moderate, 0 high |

No dependency was installed, updated or removed in the repo. `npm ci` was run only in the scratch copy.

---

## 10. Readiness and caveats

- The repo type-checks, builds (scratch) and passes the 8 integration groups on a disposable PostgreSQL 16.
- Lint, client tests, CI, and legacy-server hardening remain open.
- Known hard blockers before production use of the care services: a verified TURN and HTTPS path, an invitation delivery channel for doctors, a payment and fulfilment decision, a trust-proxy decision, database TLS verification, and a decision about MedPlus.
- This document does not claim a complete file-by-file review.
