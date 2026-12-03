# Zorocare Product — Complete Technical Analysis Report

**Repository:** `zorocare-product` (local folder `/Users/mac/AVG/Demo/zorocare-product`)
**Branch / HEAD:** `main` @ `f524878` ("feat : updated", committed 2 Dec 2026)
**Audit date:** 3 Dec 2026
**Mode:** Analysis only. No source, config, dependency, lockfile, Git or database changes were made.

> **Evidence labels used in this report**
> - **[Verified]**: read directly in the code, or confirmed by a command that ran (tsc, eslint, npm audit).
> - **[Inferred]**: follows from the code, but was not exercised at runtime.
> - **[Unverified]**: could not be confirmed in this environment (for example the production build or browser rendering).
>
> No browser testing and no live API calls were done. Every UI/UX observation comes from reading source.

---

## 0. Executive Summary

Zorocare is a two-folder monorepo:

- `client/`: a React 19 + Vite + Tailwind v4 single-page app containing a marketing website and five role portals (Super Admin, Admin, Insurance Broker, Corporate, User).
- `server/`: an Express 5 + PostgreSQL (`pg`) REST API.

**Overall verdict: not production-ready.** The UI is extensive (about 43k lines of TS/TSX), but most of it is static or mock data. Only two areas are wired to a real backend:

1. **Super Admin / Admin onboarding**: CRUD for admins, insurance brokers, corporates and platform users.
2. **The User portal**: dependents, bookings and subscriptions.

**The five issues that matter most:**

| # | Issue | Severity |
|---|---|---|
| 1 | **Every `/api/superadmin/*` endpoint (17 routes) has no authentication or authorization.** Anyone on the internet can list all users and admins, create admin accounts, reset any account's password, or delete records. | **Critical** |
| 2 | Frontend "auth" is a `localStorage` flag (`superadmin_auth === 'true'`). Together with #1, the whole admin console works for anyone who sets one key in their browser. | **Critical** |
| 3 | User endpoints check that a JWT is valid but never check its **role**. IDs from four separate tables overlap, so a Corporate, Broker or Admin token with `id = N` reads and writes **User N's** dependents, bookings and subscriptions. | **High** |
| 4 | Subscriptions are activated and stored as `payment_status = 'Paid'` **with no payment step anywhere**. Bookings accept a client-supplied `paymentType: 'Sponsored'` and `amount`, so any service can be booked for ₹0 without limit. | **High** |
| 5 | Stored XSS: the invoice generator writes unescaped user data into a same-origin iframe with `document.write`. Because of #1, an attacker can set a victim's name and steal their token from `localStorage`. | **High** |

**Validation results:**

| Check | Result |
|---|---|
| Client type-check | Passes |
| Server type-check | Passes |
| ESLint | **175 errors, 3 warnings** |
| `npm audit` (client) | 5 issues (4 high) |
| `npm audit` (server) | 2 issues (1 high) |
| Automated tests | **None** |
| Production build | Could not be run here (macOS-native binaries in `node_modules`) |

---

## 1. Inspection Coverage Report

| Category | Discovered | Inspected | Excluded (reason) |
|---|---|---|---|
| Server source (`server/src`) | 41 | **41, read in full** | none |
| Client source (`client/src`) | 149 | **149** (see note) | none |
| Config / docs (package.json, tsconfig, vite, eslint, index.html, README, .gitignore) | 12 | 12 | none |
| Lockfiles | 2 | Audited with `npm audit --package-lock-only` | Not read line by line |
| `.env` files | 2 | **Key names only.** Values redacted, never printed | Secret values |
| Binary assets (png/svg/avif/otf) | 13 | Size and dimensions only | Binary |
| `.DS_Store` | 6 | Noted (one is tracked in Git) | OS metadata |
| **Total** | **225** | **225 accounted for** | none remaining |

Excluded from discovery: `node_modules/`, `.git/`, `dist/`.

Total TS/TSX/CSS lines analysed: **43,471**.

**Note on client coverage:**
- Fully read: every file that touches the API, auth, routing or storage, plus all layouts, navbars, the common components and the core user module.
- The roughly 60 large presentational files (detailed-service screens, website sections, corporate and insurance screens) were checked three ways:
  1. A per-file scan for handlers, effects, fetch calls, hardcoded arrays, timers, `any`, `dangerouslySetInnerHTML` and TODOs.
  2. Targeted reads of their state and handlers.
  3. Whitespace-insensitive **diffs** against their duplicates.

  Their findings are recorded in §15. Their JSX markup was not read line by line, because it holds no logic beyond static layout.

**Git working tree.** Checked before and after the audit:
- `git status --porcelain` → **0 changes** both times.
- No project file had a modification time inside the audit window.
- One stash already existed before the audit (`stash@{0}: On main: Save local changes before rebase`). It was left untouched.
- Scratch output (the ESLint JSON) was written only to a session folder outside the project.

---

## 2. Complete Project Structure

```
zorocare-product/
├── .DS_Store                      (tracked in Git, should be ignored)
├── client/                        React SPA (Vite)
│   ├── .env                       VITE_API_URL (not tracked ✔)
│   ├── index.html                 title "Zorocare Product", favicon /web.png
│   ├── package.json, vite.config.ts, eslint.config.js, tsconfig*.json
│   ├── README.md                  default Vite template (no project docs)
│   ├── public/
│   │   ├── fonts/sfpro.otf        SF Pro (Apple-licensed font)
│   │   ├── home/hero/1-5.png      ~1.8–2.3 MB each (2.png & 4.png unused)
│   │   ├── home/ecosystem-features/*.png  ~1.9–2.2 MB each
│   │   ├── logo-stright.png (805 KB), web.png (1.46 MB)
│   │   └── IndiGo-logo.avif, star-logo.svg  (both unused)
│   └── src/
│       ├── main.tsx, App.tsx, index.css
│       ├── routes/  AppRoutes.tsx, ProtectedRoute.tsx
│       ├── layouts/ SuperAdmin|Admin|Insurance|Corporate|User Layout.tsx
│       ├── pages/   auth/(3) superadmin/(7) admin/(6) insurance/(7) corporate/(6) user/(6) website/(7)
│       └── components/
│           ├── common/       Button, Input, Select, ToggleSwitch
│           ├── superadmin/   8 screens + detailed-services/(10)
│           ├── admin/        8 screens + detailed-services/(10)   ← near-copies of superadmin
│           ├── insurance/    8 screens + other-services/(5)
│           ├── corporate/    7 screens + other-services/(5)       ← near-copies of insurance
│           ├── user/         8 screens (incl. TeleConsultationFlowModal)
│           └── website/      Navbar, Footer, home/ about/ service/ family-care/ smart-ring/ packages/ contact/
└── server/                        Express API
    ├── .env                       FRONTEND_URL, JWT_SECRET, PORT, DB_*, EMAIL_USER/PASS (not tracked ✔)
    ├── package.json, tsconfig.json
    └── src/
        ├── server.ts              entry point: CORS, body parsers, routes, DB init, listen
        ├── config/db.ts           pg Pool (local vs DATABASE_URL/"Railway")
        ├── middleware/authMiddleware.ts   authenticateJWT, requireRole (requireRole is unused)
        ├── routes/      superadmin/(5) admin/(1) insurance/(1) corporate/(1) user/(4)
        ├── controllers/ superadmin/(5) admin/(1) insurance/(1) corporate/(1) user/(4)
        ├── models/      superadmin/(5) admin/(1) insurance/(1) corporate/(1) user/(4)
        └── scripts/     createSuperAdmin.ts, updateSuperAdmin.ts
```

---

## 3. Technology Stack Analysis

| Layer | Technology | Version (package.json) | How it is used here |
|---|---|---|---|
| Frontend framework | React + ReactDOM | ^19.2.8 | Function components and hooks. `StrictMode` is on. |
| Language | TypeScript | client ~6.0.2, server ^5.6.3 | `strict` is on in the server, but the client tsconfig does **not** set `strict`. 38 `any` usages flagged. |
| Build | Vite (rolldown) + @vitejs/plugin-react | ^8.2.0 / ^6.0.4 | Default config, with no aliases, code splitting or env checks. |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` | ^4.3.3 | Utility classes inline. `@theme` defines only `--font-heading`. No design tokens. |
| Routing | react-router-dom | ^7.18.2 | `BrowserRouter` + `Routes`, nested layouts, eager imports. |
| State management | Local `useState` only | — | No Context, Redux, Zustand or React Query. Session data lives in `localStorage`/`sessionStorage`. |
| API communication | Native `fetch` | — | `API_URL` is redefined in 16 files. No shared client, interceptors or 401 handling. |
| Animation | GSAP | ^3.15.0 | 6 website hero components, each with correct `gsap.context()` cleanup. Tailwind `animate-in` classes are used too (see note). |
| Icons | react-icons (73 files) **and** lucide-react (17 files) | ^5.7 / ^1.41 | Two icon libraries doing the same job. |
| Image crop | react-easy-crop | ^6.2.5 | Dependent avatar cropping (output is a base64 JPEG). |
| Backend | Express | ^5.2.1 | JSON API in MVC-style folders. |
| Database | PostgreSQL via `pg` | ^8.23.0 | Raw parameterised SQL. Schema is created at startup. |
| Auth | jsonwebtoken + bcrypt | ^9.0.3 / ^6.0.0 | HS256 JWT valid for 1 day. bcrypt cost 10. |
| Config | dotenv | ^18.0.3 | Loaded in `server.ts` **after** imports, and also inside `db.ts`. |
| Dev runtime | tsx | ^4.23.15 | `npm run dev` → `tsx watch`. `ts-node` is installed but unused. |
| Testing | **None** | — | No test runner, test files or CI. |
| Deployment | **None in repo** | — | No Dockerfile, CI, Procfile or proxy config. `db.ts` comments and logs mention **Railway** PostgreSQL. |
| Third-party integrations | Google Fonts (DM Sans), Unsplash hotlinks (234 references) | — | No payment gateway, email, SMS, video or wearable SDK. `EMAIL_USER`/`EMAIL_PASS` exist in `.env` but are **never used** in code. |

**Note on `animate-in` classes [Inferred]:** names like `animate-in`, `fade-in` and `slide-in-from-*` come from the `tailwindcss-animate` / `tw-animate-css` plugin. That plugin is **not installed or imported**, so these classes probably do nothing. Confirm visually.

**How the pieces fit:**
1. The SPA calls the Express API at `VITE_API_URL` (default `http://localhost:5000`).
2. Login endpoints return a JWT. The SPA stores it in both `localStorage` and `sessionStorage`, next to a `<role>_auth = 'true'` flag.
3. Route guards check only that flag.
4. Only `/api/user/*` routes verify the JWT.

**Unnecessary or overlapping dependencies:**
- `ts-node`: unused.
- `lucide-react`: overlaps with `react-icons`.
- `Select.tsx`: used by 3 files only.
- `@types/node` versions differ between client (^24) and server (^26).

---

## 4. System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (SPA – React 19 / Vite)"]
        WS[Public website<br/>/, /about, /service, /family-care,<br/>/smart-ring, /packages, /contact]
        LG[Login pages<br/>/login, /admin-login, /super-admin-login]
        SA[Super Admin portal]
        AD[Admin portal]
        IB[Insurance portal<br/>STATIC / MOCK]
        CO[Corporate portal<br/>STATIC / MOCK]
        US[User portal]
        LS[(localStorage +<br/>sessionStorage)]
    end
    subgraph API["Express 5 API (server/)"]
        AUTH[5 login endpoints]
        SAAPI["/api/superadmin/* (17 routes)<br/>NO AUTH"]
        UAPI["/api/user/* (10 routes)<br/>JWT required, role not checked"]
        H["/health"]
    end
    DB[(PostgreSQL<br/>9 tables)]
    EXT[Unsplash CDN /<br/>Google Fonts]

    LG -->|POST credentials| AUTH --> DB
    LG -->|token + flags| LS
    SA -->|fetch, no token| SAAPI --> DB
    AD -->|fetch, no token| SAAPI
    CO -->|fetch all corporates, no token| SAAPI
    US -->|Bearer token| UAPI --> DB
    WS --> EXT
    US --> EXT
```

---

## 5. Frontend Architecture

```mermaid
flowchart TD
    main[main.tsx<br/>StrictMode] --> App[App.tsx<br/>BrowserRouter] --> R[AppRoutes.tsx]
    R --> PW[Website pages<br/>Navbar + sections + Footer]
    R --> PL[Auth pages]
    R --> D["/dashboard redirector<br/>(reads localStorage at render)"]
    R --> PR{ProtectedRoute<br/>localStorage[authKey]==='true'}
    PR --> L1[SuperAdminLayout] --> SAN[SuperAdminNavbar] & SAP[7 SA pages → *Com components]
    PR --> L2[AdminLayout] --> ADN[AdminNavbar<br/>filters links by admin_permissions] & ADP[6 Admin pages]
    PR --> L3[InsuranceLayout] --> INN[InsuranceNavbar] & INP[7 Insurance pages]
    PR --> L4[CorporateLayout] --> CON[CorporateNavbar<br/>fetches ALL corporates] & COP[6 Corporate pages]
    PR --> L5[UserLayout] --> USN[UserNavbar] & USP[6 User pages]
    SAP & ADP --> CMN[common/Button, Input, Select, ToggleSwitch]
```

**Patterns observed:**
- Every page file (`pages/**`) is a 10–11 line wrapper that renders one `*Com` component. There are 41 of these, adding indirection without value.
- Each layout has the same shell: a `#eef1f6` background, `max-w-[1600px]`, a navbar, then `<Outlet/>`.
- Data flows `fetch` → `useState` → JSX. There are no hooks, services or context, and no caching. Each screen refetches on mount and on every `viewMode` change back to `list`.
- Permission-based UI only hides navbar links ([Verified] `AdminNavbar.tsx:75`, `UserNavbar.tsx`, `CorporateNavbar.tsx`, `InsuranceNavbar.tsx`). Routes stay reachable by URL, and the backend does not enforce any of these permission keys.
- No error boundary, no 404 route and no lazy loading.

---

## 6. Backend Architecture

```mermaid
flowchart LR
    REQ[HTTP request] --> CORS[cors: FRONTEND_URL,<br/>localhost:5173, :5174] --> BP[express.json 50mb<br/>urlencoded 50mb]
    BP --> RT{Router}
    RT -->|/api/auth, /api/admin/auth,<br/>/api/insurance/auth, /api/corporate/auth,<br/>/api/user/auth| LC[Login controllers] --> M1[*AuthModel] --> PG[(pg Pool)]
    RT -->|/api/superadmin/*| SC[SA controllers<br/>NO middleware] --> M2[sa*Model] --> PG
    SC --> ACT[logActivityDb → admin_activities]
    RT -->|/api/user/*| JW[authenticateJWT] --> UC[user controllers] --> M3[user*Model] --> PG
```

- **Startup** [Verified] (`server.ts:71-87`):
  1. Seven `init*Db()` calls run `CREATE TABLE IF NOT EXISTS` (plus some `ALTER TABLE ADD COLUMN IF NOT EXISTS`).
  2. Then `app.listen`.
  3. If init fails, the process exits.
- **No migration tool.** `admin_activities` is not created at startup. It is created lazily on **every** `logActivityDb` and `getRecentActivitiesDb` call (`saAdminModel.ts:14-47`).
- **Errors:** each controller has its own `try/catch` returning `{success:false,message}` with a 500. There is no central error handler and no request logging. Logs go to `console.*` only.
- **Env loading order** [Inferred, fragile]:
  - `server.ts` calls `dotenv.config()` *after* its ES-module imports.
  - Each controller reads `process.env.JWT_SECRET` when its module loads.
  - It works today only because `config/db.ts` (which calls `dotenv.config()` itself) happens to be evaluated first, via the first import chain (`saAuthRoutes → saAuthController → db.ts`).
  - Reordering imports could silently break every login (they would return 500 "Server configuration error").
- **DB pool** (`db.ts:24-35`): `pool.on('error')` calls `process.exit(-1)`, so any idle-client error kills the server. Production uses `ssl: { rejectUnauthorized: false }` (`db.ts:12`).

---

## 7. Database Architecture

### 7.1 Tables (all created in code, at startup or lazily)

| Table | Defined in | Key columns | Notes |
|---|---|---|---|
| `super_admins` | `saAuthModel.ts:4-13` | id PK, email UNIQUE, password, name, role='superadmin' | Rows created only by a CLI script |
| `admins` | `saAuthModel.ts:15-28` | id PK, email UNIQUE, password, role, status, permissions JSONB, last_login | |
| `admin_activities` | `saAdminModel.ts:14-25` | id, admin_name, action, role, created_at | `admin_name` is always the literal `'Super Admin'` |
| `insurance_brokers` | `saInsuranceBrokerModel.ts:17-40` | id, email UNIQUE, password, irdia_number, logo_url TEXT, status, permissions, policies_sold, corporates_count, total_users, total_premium VARCHAR | Counters are never updated by any code |
| `corporates` | `saCorporateModel.ts:16-36` | id, email UNIQUE, password, logo_url TEXT, status, broker_assigned VARCHAR='Not Assigned', premium VARCHAR='₹0', permissions | `broker_assigned` is free text, not an FK |
| `platform_users` | `saUserModel.ts:16-51` | id, email UNIQUE, phone, password, dependent_type, status, type='Direct', organization='Individual', dependents INT, permissions | `type` and `organization` are **never written** by any endpoint |
| `user_dependents` | `userDependentModel.ts:18-36` | id, user_id INT, name, relation, age, gender, phone, email, blood_group, location, avatar TEXT | `avatar` holds a base64 JPEG |
| `user_service_bookings` | `userBookingModel.ts:22-44` | id, booking_code UNIQUE, user_id INT, service_id, service_title, consultation_type, patient_name, booking_date **VARCHAR**, booking_time **VARCHAR**, payment_type, amount INT, status | Dates stored as display strings, e.g. "Thu, Nov 14, 2026" |
| `user_subscriptions` | `userSubscriptionModel.ts:24-55` | id, invoice_id UNIQUE, user_id INT, plan_id, amounts INT, payment_status, status, start_date, end_date | |

### 7.2 ER diagram (as implemented)

```mermaid
erDiagram
    super_admins { int id PK; varchar email UK; varchar role }
    admins { int id PK; varchar email UK; jsonb permissions; varchar status }
    admin_activities { int id PK; varchar admin_name; varchar action }
    insurance_brokers { int id PK; varchar email UK; text logo_url; jsonb permissions }
    corporates { int id PK; varchar email UK; varchar broker_assigned "free text, no FK"; text logo_url }
    platform_users { int id PK; varchar email UK; varchar type "always Direct"; varchar organization }
    user_dependents { int id PK; int user_id "NO FK" }
    user_service_bookings { int id PK; int user_id "NO FK"; varchar booking_code UK }
    user_subscriptions { int id PK; int user_id "NO FK"; varchar invoice_id UK }
    platform_users ||..o{ user_dependents : "logical only"
    platform_users ||..o{ user_service_bookings : "logical only"
    platform_users ||..o{ user_subscriptions : "logical only"
```

There are **no foreign keys, no indexes beyond PK/UNIQUE, and no CHECK constraints anywhere.** Users have no relationship to corporates or brokers.

### 7.3 Database issues

| Issue | Evidence | Impact |
|---|---|---|
| No FKs on `user_id` | all `user_*` tables | Deleting a user (`deleteUserDb`) leaves orphan dependents, bookings and subscriptions. A recreated row with a reused id is impossible, but orphans pile up. |
| No index on `user_id` | same | Every user query is a sequential scan as data grows. |
| No partial unique index for one Active subscription per user | `userSubscriptionModel.ts` | Two concurrent POSTs can create two `Active` rows (the transaction does not lock existing rows). [Inferred race] |
| Dependent limit check is not atomic | `userDependentController.ts:35-39` | Count-then-insert race can exceed 10. |
| Random codes with a UNIQUE constraint | `userBookingController.ts:55`, `userSubscriptionController.ts:85` | `ZC-` plus 6 random digits (900k values). Collisions raise a 500 instead of retrying. The chance grows with volume. |
| Dates stored as text | `booking_date VARCHAR(40)` | No sorting, range queries or validation by date. |
| Money as INT / VARCHAR | `total_premium VARCHAR '₹0'`, `amount INTEGER` | Mixed representations. Cannot aggregate premiums. |
| Status / role as free VARCHAR | all | Any string accepted. An `UPDATE` with `status` undefined stores `NULL`, which locks the account out (login requires `'Active'`). |
| Schema changes in app code | `initUsersDb`, `initUserSubscriptionsDb` | No migration history, rollback or versioning. |
| Super admin email casing | `scripts/createSuperAdmin.ts:36,44-46` stores the email as typed; login lowercases (`saAuthController.ts:26`) | A super admin created with capital letters can never log in. |
| Write-on-read | `syncUserSubscriptionStatusesDb` runs on every `GET /api/user/subscriptions` | Extra UPDATEs per read. It also auto-marks scheduled plans `payment_status='Paid'` (`userSubscriptionModel.ts:76`). |
| Large blobs in rows | `logo_url TEXT`, `avatar TEXT` (base64) | List endpoints return every logo inline, which bloats responses. |

---

## 8. Complete API Endpoint Documentation

Base: `${VITE_API_URL}`.

All responses are shaped `{ success: boolean, message?, data?, token?, user? }`.

### 8.1 Auth (public)

| Method | Path | Body | Validation | Flow | Response | Issues |
|---|---|---|---|---|---|---|
| POST | `/api/auth/super-admin/login` | email, password | presence only | `saAuthController.superAdminLogin` → `SELECT * FROM super_admins` → bcrypt → JWT `{id,email,role}` 1d | token, user | No rate limit. No status check. |
| POST | `/api/admin/auth/login` | email, password | presence | `adminLogin` → `getAdminForAuthDb` → **status check before password** → bcrypt → `last_login` update → JWT `{id,email,role,permissions}` | token, user | Status leak (403 vs 401) reveals which accounts exist and are inactive. |
| POST | `/api/insurance/auth/login` | email, password | presence | `insuranceLogin` → `insurance_brokers` → JWT role `'Insurance Broker'` | token, user (incl. logo_url) | Same leak |
| POST | `/api/corporate/auth/login` | email, password | presence | `corporateLogin` → `corporates` → JWT role `'Corporate'` | token, user | Same leak |
| POST | `/api/user/auth/login` | email, password | presence | `userLogin` → `platform_users` → JWT role `'User'`, type, permissions | token, user | Same leak |

### 8.2 Super Admin management (**no auth on any route**)

| Method | Path | Body | Controller → Model | DB op | Issues |
|---|---|---|---|---|---|
| GET | `/api/superadmin/admins/activities` | — | `getSecurityActivities` → `getRecentActivitiesDb` | CREATE IF NOT EXISTS + SELECT 10 | Public audit log |
| GET | `/api/superadmin/admins` | — | `getAdmins` | SELECT all admins (no password) | Public PII, no pagination |
| POST | `/api/superadmin/admins` | name, email, phone, password, role, status, permissions | `createAdmin` | INSERT | **Anyone can create an admin.** `role` is any string (mass assignment). No password policy. |
| PUT | `/api/superadmin/admins/:id` | same (password optional) | `updateAdmin` | UPDATE | **Anyone can reset any admin's password.** Missing role/status → NULL. Non-numeric id → 500. |
| DELETE | `/api/superadmin/admins/:id` | — | `deleteAdmin` | DELETE | Anyone can delete |
| GET | `/api/superadmin/insurance-brokers` | — | `getBrokers` | SELECT all + logos | Public |
| POST | `/api/superadmin/insurance-brokers` | name, spoc_name, email, contact, location, pincode, irdia_number, logo_url, password, status, permissions | `createBroker` | INSERT | No auth. logo_url unbounded base64. |
| PUT | `/api/superadmin/insurance-brokers/:id` | same | `updateBroker` | UPDATE | Password reset without auth |
| DELETE | `/api/superadmin/insurance-brokers/:id` | — | `deleteBroker` | DELETE | |
| GET | `/api/superadmin/corporates` | — | `getCorporates` | SELECT all | Public. Also called by the Corporate portal. |
| POST | `/api/superadmin/corporates` | name, spoc_name, email, contact, location, employee_count, logo_url, password, status, permissions | `createCorporate` | INSERT | |
| PUT | `/api/superadmin/corporates/:id` | same | `updateCorporate` | UPDATE | |
| DELETE | `/api/superadmin/corporates/:id` | — | `deleteCorporate` | DELETE | |
| GET | `/api/superadmin/users` | — | `getUsers` | SELECT all users | **Public list of every user's name, phone, email, location** |
| POST | `/api/superadmin/users` | name, email, password, phone, dependent_type (required), employee_id, location, pincode, status, permissions | `createUser` | INSERT | |
| PUT | `/api/superadmin/users/:id` | same | `updateUser` | UPDATE | Account takeover via password reset |
| DELETE | `/api/superadmin/users/:id` | — | `deleteUser` | DELETE (orphans child rows) | |

Every create, update and delete also writes `admin_activities('Super Admin', …)`, even when the caller is anonymous or a regular Admin.

### 8.3 User module (`authenticateJWT`, role **not** checked)

| Method | Path | Body | Validation | DB | Issues |
|---|---|---|---|---|---|
| GET | `/api/user/dependents` | — | token | SELECT by user_id | Cross-role id confusion |
| POST | `/api/user/dependents` | name, relation, age, gender, phone, email?, bloodGroup?, location?, avatar? | required fields, age > 0, max 10 | INSERT | No length/format checks. avatar unbounded. Race on limit. |
| PUT | `/api/user/dependents/:id` | same | same | UPDATE … WHERE id AND user_id ✔ | Ownership enforced ✔ |
| DELETE | `/api/user/dependents/:id` | — | numeric id | DELETE … WHERE id AND user_id ✔ | |
| GET | `/api/user/bookings` | — | — | SELECT by user_id | |
| POST | `/api/user/bookings` | serviceId, serviceTitle, consultationType, speciality?, patientName?, bookingDate, bookingTime, mode?, paymentType, paymentMethod?, amount | presence of 5 fields | INSERT status 'Confirmed' | **Price and sponsorship are client-controlled.** No quota, entitlement, date or slot validation. patientName is not checked against dependents. |
| PUT | `/api/user/bookings/:id/cancel` | — | numeric id | UPDATE … WHERE id AND user_id ✔ | Can "cancel" Completed or already-cancelled bookings |
| GET | `/api/user/subscriptions` | — | — | sync UPDATEs + 3 SELECTs | Write-on-read |
| POST | `/api/user/subscriptions` | planId, switchMode | planId in server catalog ✔ | Transaction: mark Active → Upgraded, cancel Scheduled, INSERT `'Paid','Active'` | **No payment.** Prices are server-side ✔ |
| DELETE | `/api/user/subscriptions/scheduled` | — | — | UPDATE Scheduled → Cancelled | |

### 8.4 System

| GET | `/health` | public | `{status:'healthy', timestamp}`. Does **not** check the database. |
|---|---|---|---|

### 8.5 Request lifecycle (example: add dependent)

```mermaid
sequenceDiagram
    participant U as UserDependentsCom
    participant API as Express
    participant MW as authenticateJWT
    participant C as addUserDependent
    participant DB as PostgreSQL
    U->>U: crop image → base64 (react-easy-crop)
    U->>API: POST /api/user/dependents (Bearer token from session/localStorage)
    API->>MW: verify HS256 with JWT_SECRET
    MW-->>API: req.user = {id, role, ...} (role ignored)
    API->>C: handler
    C->>DB: SELECT COUNT(*) WHERE user_id
    C->>DB: INSERT ... RETURNING *
    DB-->>C: row
    C-->>U: 201 {success, data}
    U->>U: refetch list, toast
```

---

## 9. Authentication & Authorization Analysis

```mermaid
sequenceDiagram
    participant B as Browser
    participant L as Login page
    participant S as API
    participant P as ProtectedRoute
    L->>L: localStorage.clear(); sessionStorage.clear()
    L->>S: POST /api/<role>/auth/login {email,password}
    S->>S: lookup by lower(email) → status check → bcrypt.compare
    S-->>L: {token (1d), user{..., permissions}}
    L->>B: set <role>_auth='true', <role>_token, <role>_user/_data, <role>_permissions in BOTH storages
    B->>P: navigate /<role>/dashboard
    P->>P: localStorage.getItem('<role>_auth') === 'true' ? render : redirect
    Note over P: No token validation, no expiry check, no role check
```

| Aspect | Implementation | Assessment |
|---|---|---|
| Registration | None (accounts are created by Super Admin; super admins by CLI script) | OK for B2B, but there is no self-signup |
| Password hashing | bcrypt, cost 10 | Acceptable |
| Password policy | None (client checks match only) | Weak |
| Token | HS256 JWT, 1 day, signed with `JWT_SECRET` | No refresh, no revocation, no `iss/aud` |
| Token storage | `localStorage` **and** `sessionStorage` | Readable by any XSS. The duplicate copies cause stale-token bugs. |
| Route guard | `ProtectedRoute.tsx:15` checks a string flag | Trivially bypassed (devtools) |
| Expiry handling | None. After 24h, user API calls return 403 and screens show a generic error, but the UI stays "logged in" | Poor UX |
| Logout | Partial (see §18). `SuperAdminNavbar.tsx:28` removes only the flag and leaves the token. User/Corporate/Insurance logouts leave the `sessionStorage` copies, which user components read first. | Incomplete |
| Backend RBAC | `requireRole` exists (`authMiddleware.ts:38`) but is **never used** | Missing |
| Permissions JSON | Stored per account and embedded in the JWT. Used **only to hide navbar links.** | Not enforced server-side |
| Account status | Checked at login only | A blocked or deleted user keeps API access until the token expires |
| Password reset | "Forgot Password?" is `href="#"` (`CommonLogin.tsx:238`). No backend flow. | Missing |
| Tenant isolation | Not applicable yet: corporate and insurance portals don't read real data, and users aren't linked to tenants | Future design gap |
| Concurrent sessions | Login pages block if another role's flag is set ("Session Conflict") | UX feature only. Not a security control. |

**Privilege-escalation paths [Inferred from code]:**
1. `POST /api/superadmin/admins` (no auth) → log in at `/admin-login` → full Admin portal.
2. Set `localStorage.superadmin_auth='true'` → the Super Admin UI loads, and every action works because the APIs are open.
3. Any non-User JWT (Admin, Corporate, Broker, Super Admin) on `/api/user/*` acts as `platform_users.id = token.id`.

---

## 10. User Role & Permission Matrix (actual implementation)

| Capability | Anonymous | User | Corporate | Insurance Broker | Admin | Super Admin |
|---|---|---|---|---|---|---|
| Public website | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Log in | — | `/login` (User tab) | `/login` (Corporate tab) | `/login` (Broker tab) | `/admin-login` | `/super-admin-login` |
| Frontend portal | (✅ via localStorage flag) | `/user/*` 6 pages | `/corporate/*` 6 pages (static) | `/insurance/*` 7 pages (static) | `/admin/*` 6 pages, links filtered by permissions | `/super-admin/*` 7 pages |
| Admin CRUD API | **✅ (no auth)** | ✅ | ✅ | ✅ | ✅ | ✅ |
| Broker / Corporate / User CRUD API | **✅** | ✅ | ✅ | ✅ | ✅ | ✅ |
| Read all users' PII | **✅** | ✅ | ✅ | ✅ | ✅ | ✅ |
| `/api/user/*` own data | ❌ (401) | ✅ | ⚠️ as User with the same numeric id | ⚠️ same | ⚠️ same | ⚠️ same |
| Admin "Administration" tab | — | — | — | — | Not in nav (route absent) but the API is open | ✅ |
| Medical Centers / Service Hub config | UI only, nothing persists | — | — | — | UI only | UI only |
| Corporate/broker data scoped to own tenant | — | — | ❌ not implemented (mock) | ❌ not implemented (mock) | — | — |

**Permission keys defined in the UI (none enforced on the backend):**
- **Admin:** viewDashboard, manageUsers, onboardUsers, manageInsurance, manageCorporate, manageServices, createClinic, clinicDashboard, clinicBookings, clinicCheckups, clinicReports, clinicSettings.
- **Broker / Corporate:** viewDashboard, createCorporate, listCorporates, uploadUser, allUsers, sponsoredServices, healthcheckups, wellnessServices, carePrograms, dental, eye, optical, ambulance, subscription.
- **User:** viewDashboard, dependent, smartRing, sponsoredServices, healthcheckups, wellnessServices, carePrograms, dental, eye, optical, ambulance, subscription.

**Inconsistencies:**
- `CorporateNavbar` links to `/corporate/wellness-services`, `/corporate/care-programs` and `/corporate/dental`. **None of these routes exist** (`AppRoutes.tsx`), and there is no catch-all, so they render a blank layout.
- The existing route `/corporate/other-services` has no nav link.
- "History" is always visible regardless of permissions.

---

## 11. Module-by-Module Functional Analysis

Legend: 🟢 Fully functional (real API + DB) · 🟡 Partial · 🔴 Static UI / mock · ⚫ Missing

| Module | Status | Frontend | Backend / DB | Notes |
|---|---|---|---|---|
| Public website (7 pages) | 🔴 Static marketing | `components/website/**` | — | Contact form only does `console.log` (`ContactForm.tsx:61-64`). Website pricing (Essential ₹499/Complete ₹999…) **doesn't match** the in-app plans (Base ₹1,999 / Standard ₹2,999 / Premium ₹4,999 / Ring Care ₹12,999). |
| Auth (5 portals) | 🟡 | `pages/auth/*` | 5 login endpoints | Works. Lacks reset, refresh, revocation and rate limits. |
| SA Administration (admins) | 🟢 *(insecure)* | `SuperAdminAdministrationCom` | admins + activities | CRUD + activity log + "share credentials" modal (copies the password to the clipboard) |
| SA/Admin Insurance Hub | 🟡 | `*InsuranceHubCom` | insurance_brokers CRUD | Broker list/CRUD is live. Per-broker drill-down KPIs and counters are static. |
| SA/Admin Corporate Hub | 🟡 | `*CorporateHubCom` | corporates CRUD | CRUD live. "Employees", "Bulk upload" and "Upload history" are **hardcoded dummy data** (`SuperAdminCorporateHubCom.tsx:343-353`). "Total Premium ₹12.85 Cr" is hardcoded (`:340`). |
| SA/Admin User Hub | 🟡 | `*UserHubCom` | platform_users CRUD | Manual create/edit/delete live. **Bulk upload is faked** with `setTimeout` plus a success toast (`SuperAdminUserHubCom.tsx:225-237`). The user workspace tabs (dashboard, dependents, health records, smart ring, settings) are static. "Corporate Users" KPI is always 0 because `type` is never set. |
| SA/Admin Dashboard | 🔴 | `*DashbaordCom` | — | Static numbers and charts |
| Medical Centers | 🔴 | `*MedicalCentersCom` | ⚫ | Hardcoded `clinics` array (`:95`). Forms and "Save" buttons don't persist. |
| Service Hub + 10 detailed services | 🔴 | `*ServiceHubCom`, `*ManageServiceDetails`, `detailed-services/*` | ⚫ | Large configuration UIs (doctors, prescriptions, pricing, settings) with no save |
| Insurance Broker portal (7 pages) | 🔴 | `components/insurance/**` | ⚫ | All static |
| Corporate portal (6 pages) | 🔴 (navbar 🟡) | `components/corporate/**` | ⚫ | Navbar fetches **all** corporates to find its own name/logo |
| User Dashboard | 🔴 | `UserDashboardCom` | — | Name from storage. Reminders and cards are hardcoded. |
| User Dependents | 🟢 | `UserDependentsCom` | user_dependents | Full CRUD, crop avatar, max 10 |
| User Services / Benefits | 🟡 | `UserServicesCom`, `TeleConsultationFlowModal` | user_service_bookings, user_subscriptions (read) | Booking creation is live. Quotas, entitlements and insurance linking are **client-side only**. Payment is simulated. |
| User Subscription | 🟡 | `UserSubscriptionCom` | user_subscriptions | Activate, prorated upgrade, scheduled downgrade and cancel-scheduled are real in the DB. **No payment.** Invoice "PDF" is built via an iframe print. |
| User History | 🟢 | `UserHistoryCom` | bookings + dependents | List, filter, cancel. Reports and recommendations are generated defaults. |
| Smart Ring | 🔴 | `UserSmartRingCom` | ⚫ | Device ID and orders saved in browser storage. Vitals hardcoded. Sync simulated with `setTimeout`. |
| Notifications, email, SMS, video consult, payments, file storage | ⚫ | — | — | `EMAIL_*` env vars are unused |

### 11.1 Key business workflows

**Subscription state machine** [Verified, `userSubscriptionController.ts`, `userSubscriptionModel.ts`]:

```mermaid
stateDiagram-v2
    [*] --> Active: POST plan, no active sub<br/>(full price, payment_status Paid — no payment taken)
    Active --> Upgraded: POST higher plan (immediate)<br/>credit = remainingDays/365 × old price
    Upgraded --> [*]
    Active --> Expired: GET sync when end_date <= now
    [*] --> Scheduled: POST lower plan or switchMode=schedule_after_current<br/>start = active.end_date, payment Pending
    Scheduled --> Cancelled: DELETE /scheduled, or new schedule, or immediate upgrade
    Scheduled --> Active: GET sync when start_date <= now and no Active<br/>(payment auto-set Paid)
```

Notes:
- Proration credit uses the catalog price of the old plan, not what was actually paid.
- A user who already received credit can upgrade again and get credit on the full catalog price. [Inferred]

**Booking flow** [Verified]:
1. **Sponsored or included services** (`UserServicesCom.tsx:546-615`): POST with `paymentType:'Sponsored', amount:0`. The remaining quota is decremented in React state only (`:602`), so it resets on reload.
2. **Paid services:** a modal "payment" step with no gateway → POST `paymentType:'Paid', amount: <client computed>`.
3. **Tele-consult** (`TeleConsultationFlowModal.tsx:195-245`): the same POST, with fee and sponsorship from props.

The date for generic paid services defaults to the hardcoded `'Thu, Nov 14, 2026'` (`UserServicesCom.tsx:422`). That date has already passed. Unpaid bookings always use `'10:30 AM'` today (`:559`).

**Insurance coverage detection** (`UserServicesCom.tsx:466`): reads `onboarding_type`, `insurance_partner` and `policy_number` from the stored user object. The login API never returns these fields, so insurance is never detected. "Link insurance" (`:695-720`) sets React state only, yet it unlocks "sponsored" bookings that the server accepts at ₹0.

---

## 12. UI/UX & Design System Analysis (source-inferred; no browser testing)

| Area | Observation |
|---|---|
| Color palette | Brand purple `#5301ab` (1,739 uses), hover `#43008a`, accent orange `#fd5800` (323), dark `#16002c`, plus gray/emerald/sky/amber/pink Tailwind colors. **53 distinct hex values** hardcoded inline. No theme tokens. |
| Typography | Body: DM Sans (Google Fonts `@import`, render-blocking). Headings: **SF Pro** served from `/fonts/sfpro.otf` (only weight 600 declared). SF Pro's licence restricts use to Apple platforms, so web redistribution is a legal risk *(Informational)*. **22 arbitrary font sizes**, including `text-[7px]` and `text-[9px]`, which are below readable minimums. |
| Spacing / radius | Arbitrary values everywhere (`rounded-[2.5rem]`, `rounded-[2rem]`, `p-8 sm:p-10`). No spacing scale beyond Tailwind defaults. |
| Layout | All portals share one shell: horizontal top navbar, `max-w-[1600px]`, background `#eef1f6`. Consistent across portals. |
| Components | Only 4 shared primitives (Button, Input, Select, ToggleSwitch). Cards, tables, modals, KPI tiles, tabs, toasts and badges are re-implemented inline in every screen, which is the main source of visual drift. |
| Tables | Hand-built. No sorting or pagination. Horizontal overflow handling varies. |
| Modals | Inline `fixed inset-0` overlays. No focus trap, no Esc handling (not observed), no `role="dialog"`. |
| Charts | Static or hand-drawn (no chart library). |
| Icons | Two libraries (react-icons, lucide-react) with different visual weights. |
| Animation | GSAP heroes are fine. `animate-in`/`fade-in` utility classes are probably inert (plugin missing). |
| Responsive | Responsive classes (`sm:`, `lg:`) are used widely. Navbars have mobile menus that lock body scroll. |
| Dark mode | **Not implemented** (0 `dark:` classes) |
| Accessibility | ~30 `aria-*` attributes across 43k lines. Many icon-only buttons rely on `title`. Light gray text on white (`text-gray-400` at 10–11px) is likely to fail WCAG AA contrast. `alt` is present on images (124 `alt` attributes for 122 `<img>` tags). |
| Copy / typos | "Your **Benifits**" (UserNavbar). File and component names: `Dashbaord`, `Dasboard`, `DetalCheckup`, `logo-stright`. |
| Images | Hero and feature PNGs are 1.8–2.3 MB each at about 1,250–1,536 px. 234 hotlinked Unsplash photos (an external dependency with privacy and licensing implications, and they can break). |

**Relevance to your goal ("change complete UI"):** the absence of a component library and design tokens means a redesign will touch nearly every file. Building a shared component layer (KPI card, DataTable, Modal, Tabs, PageHeader, Badge, Toast) and tokens first, then migrating screen by screen, will cost far less than editing about 100 files inline. The ~10k lines of Admin/Super Admin duplication (§16) should be merged before restyling, or every change has to be made twice.

---

## 13. Security Audit

All line numbers refer to the current HEAD.

| ID | Title | Severity | Location | Evidence | Root cause | Impact | Recommendation |
|---|---|---|---|---|---|---|---|
| S-01 | Unauthenticated Super Admin API | **Critical** | `server/src/server.ts:50-53`; `routes/superadmin/saAdminRoutes.ts:13-17`, `saCorporateRoutes.ts:11-14`, `saInsuranceBrokerRoutes.ts:11-14`, `saUserRoutes.ts:11-14` | Routers mounted with no `authenticateJWT`/`requireRole`. The frontend sends no `Authorization` header (`SuperAdminCorporateHubCom.tsx:131,197,276` etc.). | Auth never applied | Full PII disclosure, account creation, password reset of any user/admin/broker/corporate, mass deletion | Add `authenticateJWT` + `requireRole(['superadmin', …])` per router. Enforce per-action admin permissions. Send the token from the UI. |
| S-02 | Client-side-only route protection | **Critical** (with S-01) | `client/src/routes/ProtectedRoute.tsx:15`; `AppRoutes.tsx:82-91` | `localStorage.getItem(authKey)==='true'` | Flag instead of a verified session | Anyone opens any portal | Validate the token with a `/me` endpoint. Keep auth state in context. Treat UI guards as UX only. |
| S-03 | Role not enforced on user APIs (cross-table IDOR) | **High** | `middleware/authMiddleware.ts:38-46` (unused `requireRole`); `routes/user/*Routes.ts:11` | `router.use(authenticateJWT)` only. Controllers use `req.user.id`. | IDs from 5 tables share one JWT secret and are not namespaced | A Corporate/Broker/Admin/SA token with id N reads/modifies User N's health data and bookings | `requireRole(['User'])` on user routers. Consider `sub: 'user:N'`. |
| S-04 | Subscription activation without payment | **High** | `controllers/user/userSubscriptionController.ts:96-121`; `models/user/userSubscriptionModel.ts:164,76` | INSERT with `'Paid','Active'`. Scheduled plans flip to Paid. | No payment integration | Free paid plans | Add a payment gateway. Activate only on a verified webhook. Status `Pending` until paid. |
| S-05 | Client-controlled booking price and sponsorship | **High** | `controllers/user/userBookingController.ts:56-57,74` | `paymentType === 'Sponsored'` → amount 0. Otherwise `Number(amount)` from the client. | Business rules on the client | Unlimited free services. Arbitrary prices recorded. | Look up price and entitlement server-side (service catalog, plan quotas, insurance link). Ignore client amount. |
| S-06 | Stored XSS in invoice iframe | **High** (chain) / Medium alone | `client/src/components/user/UserSubscriptionCom.tsx:383-389, 405-497, 527-528` | `${customerName}`, `${inv.*}` interpolated into HTML and passed to `doc.write`, same origin | No escaping | A name set via open `PUT /api/superadmin/users/:id` runs script when the victim downloads an invoice, and can read `localStorage` tokens | HTML-escape all values, or render with React. Use a sandboxed iframe or server-generated PDF. |
| S-07 | JWTs in Web Storage | Medium | `pages/auth/*Login.tsx` (e.g. `CommonLogin.tsx:74-124`) | Tokens in both storages | Design | Any XSS leads to token theft | Use httpOnly, Secure, SameSite cookies (then add CSRF protection), or short-lived access tokens with refresh |
| S-08 | No brute-force protection | Medium | all 5 login controllers | No rate limiting or lockout | Missing middleware | Credential stuffing | `express-rate-limit`, per-account backoff, CAPTCHA after failures |
| S-09 | Account-state enumeration | Low | `adminAuthController.ts:31-34`, `corporateAuthController.ts:31-34`, `insuranceAuthController.ts:31-34`, `userAuthController.ts:31-34` | 403 "blocked" returned **before** the password check | Order of checks | Confirms which emails exist and are blocked | Compare the password first and return a generic message |
| S-10 | Tokens survive block/delete | Medium | `authMiddleware.ts:28-34`; user controllers | Status not rechecked | Stateless JWT with no revocation | Blocked users keep access for up to 24h | Recheck user status per request (or cache it), add a token version |
| S-11 | Mass assignment of role/status/permissions | Medium | `saAdminController.ts:35,52-59`; other SA controllers | `role` accepted verbatim | No allow-list | Arbitrary role strings (relevant once RBAC exists) | Validate with an enum schema (zod/joi) |
| S-12 | Oversized request bodies / base64 blobs | Medium | `server.ts:45-46` (50 MB); `logo_url`, `avatar` TEXT | Unbounded image payloads stored in rows | No upload pipeline | Memory/DB DoS, slow list endpoints | Limit JSON to ~100 KB. Use multipart upload to object storage with type/size checks. |
| S-13 | Corporate portal pulls all corporates | Medium | `components/corporate/CorporateNavbar.tsx:54-58` | `GET /api/superadmin/corporates` then `.find(email)` | No `/me` endpoint | Every corporate's data sent to every corporate login | `GET /api/corporate/me` scoped by token |
| S-14 | Missing security headers | Low | `server.ts` | No helmet, `x-powered-by` on | — | Clickjacking/MIME issues, fingerprinting | `helmet()`, `app.disable('x-powered-by')`. Add a CSP on the SPA host. |
| S-15 | CORS allows localhost in all environments | Low | `server.ts:38-43` | Hardcoded `localhost:5173/5174` | — | Minor | Env-driven allow-list |
| S-16 | DB TLS verification disabled | Low/Medium | `config/db.ts:12` | `rejectUnauthorized:false` | Convenience | MITM on the DB link | Use the provider CA certificate |
| S-17 | No input validation layer | Medium | all controllers | Presence checks only. No email/phone format or length checks (DB VARCHAR overflow → 500). | — | Bad data, 500s, info leakage in logs | Schema validation middleware |
| S-18 | Incomplete logout | Low | `SuperAdminNavbar.tsx:28-31`; `UserNavbar.tsx:88-95`; `CorporateNavbar.tsx:110`; `InsuranceNavbar.tsx:82` | Tokens left in storage | Inconsistent key handling | A shared device keeps a valid token | Central `logout()` clearing both storages. Server-side revocation. |
| S-19 | Credentials shown and copied in plain text | Low | `SuperAdmin*HubCom.tsx` share modals | Initial password displayed and copied to the clipboard | Design | Passwords leak via chat/clipboard | Invite-link or forced-reset-on-first-login flow |
| S-20 | Vulnerable dependencies | High (per audit) | `client/package-lock.json`, `server/package-lock.json` | `npm audit --package-lock-only`: client → nanoid, react-router, source-map-js, vite (high), react-router-dom (moderate). Server → body-parser (high), qs (moderate). | Outdated transitive versions | Depends on advisory, not individually triaged here | Run `npm audit` with details and update within semver |
| S-21 | Secrets handling | Informational | `.env` files | Not tracked in Git ✔. Server `.env` also holds commented "Live" values, including `DATABASE_URL`/`JWT_SECRET`/`EMAIL_PASS` keys (values not inspected). | — | Production secrets sitting in a dev file on disk | Keep production secrets only in the host's secret manager. Rotate them if this file was ever shared. |
| S-22 | SQL injection | Not found ✔ | all models | All queries are parameterised (`$1…`) | — | — | Keep it that way |
| S-23 | CSRF | Not applicable currently | — | Bearer header, not cookies | — | — | Re-assess if moving to cookies |
| S-24 | `.DS_Store` tracked | Informational | repo root | `git ls-files` | — | Leaks directory names | `git rm --cached`, ignore globally |

---

## 14. Performance Analysis

All items below come from static analysis; nothing was measured (the build could not run in this environment).

| Area | Finding | Evidence | Recommendation |
|---|---|---|---|
| Bundle | No code splitting. All ~148 modules, including 20 large detailed-service screens and 5 portals, are eagerly imported. | `AppRoutes.tsx` static imports, 0 `lazy()` | `React.lazy` per portal/route + `Suspense` |
| Images | ~19 MB in `public/`. Hero PNGs ~2 MB at up to 1,536 px. Logo 805 KB. Favicon 1.46 MB PNG. | `du`, PNG headers | WebP/AVIF, responsive `srcset`, 64 px favicon |
| Fonts | Google Fonts `@import` inside CSS (render-blocking chain). 335 KB OTF. | `index.css:1,5-11` | `<link rel=preconnect/preload>`, woff2 subset |
| Re-mounting components | 100 `react-hooks/static-components` errors: components like `RenderOverview` are declared inside the parent render and used as `<RenderOverview/>`, so they remount every render, losing inner state/focus and doing extra work. | e.g. `SADoctorConsultationDetails.tsx:427-432` | Hoist them, or call as functions `{renderOverview()}` |
| Effects | 20 `set-state-in-effect`. Navbars recompute on every `location.pathname` and parse storage each navigation. | ESLint | Derive with `useMemo`. Read session once via context. |
| API payloads | List endpoints return every row and base64 logo, unpaginated | `getAll*Db` | Pagination, separate logo URLs |
| Duplicate requests | Lists refetch on every return to `viewMode==='list'`. No cache. `StrictMode` doubles effects in dev. | Hub components | React Query/SWR |
| DB | No `user_id` indexes. Sync UPDATE on every subscription GET. Activity table `CREATE IF NOT EXISTS` on each log. | §7.3 | Indexes, migrations, cron for expiry |
| Server | `pool.on('error') → exit`. Single process. No compression. | `db.ts:32-35` | Log and keep running. `compression()`. |

---

## 15. File-by-File Inspection Report

Risk: **C**ritical / **H**igh / **M**edium / **L**ow / **I**nfo / — (none)

### 15.1 Server (41 source + 3 config)

| File | Purpose | Dependencies | Status | Issues | Risk |
|---|---|---|---|---|---|
| `server/package.json` | deps & scripts | — | OK | `ts-node` unused. No `test`/`lint` scripts. | L |
| `server/tsconfig.json` | NodeNext, strict | — | OK | — | — |
| `server/.gitignore` | ignores .env, node_modules, dist | — | OK | — | — |
| `server/.env` | runtime config (keys only reviewed) | — | — | Commented live values in a dev file. `EMAIL_*` unused. | I |
| `src/server.ts` | entry: CORS, parsers, routes, DB init | all routes, init fns | Functional | No auth on SA routers. 50 MB body. dotenv after imports. No helmet/error handler. | **C** |
| `src/config/db.ts` | pg Pool | pg, dotenv | Functional | TLS verify off. Exit on idle error. | M |
| `src/middleware/authMiddleware.ts` | JWT verify, requireRole | jsonwebtoken | Partial | `requireRole` unused. `user: any`. Secret read at module load. | H |
| `routes/superadmin/saAuthRoutes.ts` | SA login route | controller | Functional | — | L |
| `routes/superadmin/saAdminRoutes.ts` | admin CRUD + activities | controller | Functional | **No auth** | **C** |
| `routes/superadmin/saCorporateRoutes.ts` | corporate CRUD | controller | Functional | **No auth** | **C** |
| `routes/superadmin/saInsuranceBrokerRoutes.ts` | broker CRUD | controller | Functional | **No auth** | **C** |
| `routes/superadmin/saUserRoutes.ts` | user CRUD | controller | Functional | **No auth** | **C** |
| `routes/admin/adminAuthRoutes.ts` | admin login | controller | Functional | — | L |
| `routes/insurance/insuranceAuthRoutes.ts` | broker login | controller | Functional | — | L |
| `routes/corporate/corporateAuthRoutes.ts` | corporate login | controller | Functional | — | L |
| `routes/user/userAuthRoutes.ts` | user login | controller | Functional | — | L |
| `routes/user/userDependentRoutes.ts` | dependents CRUD | authenticateJWT | Functional | No role check | H |
| `routes/user/userBookingRoutes.ts` | bookings | authenticateJWT | Functional | No role check | H |
| `routes/user/userSubscriptionRoutes.ts` | subscriptions | authenticateJWT | Functional | No role check | H |
| `controllers/superadmin/saAuthController.ts` | SA login | bcrypt, jwt, db | Functional | No rate limit | M |
| `controllers/superadmin/saAdminController.ts` | admin CRUD + activity | saAdminModel | Functional | Role mass-assignment. Undefined role/status → NULL. Activity always "Super Admin". | H |
| `controllers/superadmin/saCorporateController.ts` | corporate CRUD | model | Functional | Unbounded logo. Status NULL on omit. | M |
| `controllers/superadmin/saInsuranceBrokerController.ts` | broker CRUD | model | Functional | same | M |
| `controllers/superadmin/saUserController.ts` | user CRUD | model | Functional | Never sets type/organization. No corporate link. | M |
| `controllers/admin/adminAuthController.ts` | admin login | model | Functional | Status enumeration | L |
| `controllers/corporate/corporateAuthController.ts` | corporate login | model | Functional | Status enumeration | L |
| `controllers/insurance/insuranceAuthController.ts` | broker login | model | Functional | Status enumeration | L |
| `controllers/user/userAuthController.ts` | user login | model | Functional | Status enumeration | L |
| `controllers/user/userBookingController.ts` | bookings | model | Functional | Client-controlled price. Code collisions. No date validation. | H |
| `controllers/user/userDependentController.ts` | dependents | model | Functional | Limit race. No field length/format checks. | M |
| `controllers/user/userSubscriptionController.ts` | plans, proration | model | Functional | No payment. Repeated-credit logic. | H |
| `models/superadmin/saAuthModel.ts` | super_admins + admins DDL | db | Functional | — | L |
| `models/superadmin/saAdminModel.ts` | admins CRUD, activities | db | Functional | Lazy DDL per call | L |
| `models/superadmin/saCorporateModel.ts` | corporates DDL + CRUD | db | Functional | Free-text broker/premium | M |
| `models/superadmin/saInsuranceBrokerModel.ts` | brokers DDL + CRUD | db | Functional | Counters never maintained | L |
| `models/superadmin/saUserModel.ts` | platform_users DDL/ALTER + CRUD | db | Functional | Delete orphans children | M |
| `models/admin/adminAuthModel.ts` | lookup + last_login | db | Functional | `SELECT *` | L |
| `models/corporate/corporateAuthModel.ts` | lookup | db | Functional | — | — |
| `models/insurance/insuranceAuthModel.ts` | lookup | db | Functional | — | — |
| `models/user/userAuthModel.ts` | lookup | db | Functional | — | — |
| `models/user/userBookingModel.ts` | bookings DDL + CRUD | db | Functional | VARCHAR dates. No FK/index. | M |
| `models/user/userDependentModel.ts` | dependents DDL + CRUD | db | Functional | No FK/index. Base64 avatar. | M |
| `models/user/userSubscriptionModel.ts` | subscriptions + transactions | db | Functional | Auto-Paid. No single-Active constraint. | H |
| `scripts/createSuperAdmin.ts` | CLI create SA | db, bcrypt | Functional | Email not lowercased. Password via argv lands in shell history. | M |
| `scripts/updateSuperAdmin.ts` | CLI reset SA password | db, bcrypt | Functional | Case-sensitive lookup | L |

### 15.2 Client: config, core, routing, layouts

| File | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `client/package.json` | deps/scripts | OK | No test script. Two icon libs. | L |
| `client/vite.config.ts` | react + tailwind plugins | OK | No chunking/aliases | L |
| `client/tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | TS config | OK | `strict` not enabled for the app | M |
| `client/eslint.config.js` | flat config (react-hooks v7) | OK | Lint currently fails | L |
| `client/index.html` | shell | OK | Favicon is a 1.46 MB PNG with type `image/png+xml` (invalid MIME). No meta description. | L |
| `client/README.md` | Vite template | Outdated | No project docs | I |
| `client/.gitignore` | ignores | OK | — | — |
| `client/.env` | `VITE_API_URL` | — | — | — |
| `src/main.tsx` | root render | OK | — | — |
| `src/App.tsx` | BrowserRouter | OK | No error boundary/providers | L |
| `src/index.css` | fonts, Tailwind, heading font | OK | Render-blocking `@import`. SF Pro licensing. | L |
| `src/routes/AppRoutes.tsx` | all routes | Functional | No 404. No lazy loading. `/dashboard` reads storage at render. | M |
| `src/routes/ProtectedRoute.tsx` | guard | Functional | Flag-only check | **C** |
| `src/layouts/SuperAdminLayout.tsx` | shell | OK | Unused `children` prop path | — |
| `src/layouts/AdminLayout.tsx`, `InsuranceLayout.tsx`, `CorporateLayout.tsx`, `UserLayout.tsx` | shells | OK | 4 identical files | L |

### 15.3 Client: pages (thin wrappers)

All of the following are 10–23-line wrappers rendering one component. Status: OK. Issue: unnecessary indirection, plus typo'd names (`Dashbaord`, `Dasboard`). Risk: —.

- `pages/admin/`: AdminCorporateHub, AdminDashbaord, AdminInsuranceHub, AdminMedicalCenters, AdminServiceHub, AdminUserHub
- `pages/corporate/`: CorporateDashboard, CorporateHealthcheckups, CorporateHistory, CorporateOtherServices, CorporateSponsoredServices, CorporateUserManagement
- `pages/insurance/`: InsuranceCorporateManagement, InsuranceDasboard, InsuranceHealthcheckups, InsuranceHistory, InsuranceOtherServices, InsuranceSponsoredServices, InsuranceUserManagement
- `pages/superadmin/`: SuperAdminAdministration, SuperAdminCorporateHub, SuperAdminDashbaord, SuperAdminInsuranceHub, SuperAdminMedicalCenters, SuperAdminServiceHub, SuperAdminUserHub
- `pages/user/`: UserDashboard, UserDependents, UserHistory, UserServices, UserSmartRing, UserSubscription
- `pages/website/`: About, Contact, FamilyCare, Index, Package, Service, SmartRing (compose Navbar + sections + Footer)

| File | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `pages/auth/CommonLogin.tsx` | User/Broker/Corporate login | Functional | Double storage. Forgot-password dead link. `localStorage.clear()` wipes unrelated keys (e.g. smart-ring id). | M |
| `pages/auth/AdminLogin.tsx` | Admin login | Functional | Same patterns | M |
| `pages/auth/SuperAdminLogin.tsx` | SA login | Functional | Same patterns | M |

### 15.4 Client: shared components

| File | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `components/common/Button.tsx` | variant button | OK | Callers override with many `!important` classes | L |
| `components/common/Input.tsx` | labelled input with icons/theme | OK | — | — |
| `components/common/Select.tsx` | select | OK | Used in 3 files only | — |
| `components/common/ToggleSwitch.tsx` | permission toggles | OK | Check `role="switch"`/aria | L |

### 15.5 Client: Super Admin & Admin

| File(s) | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `superadmin/SuperAdminNavbar.tsx` | nav + logout | Functional | Logout removes only the flag and redirects to `/login` | M |
| `admin/AdminNavbar.tsx` | nav filtered by permissions | Functional | UI-only permission filter | M |
| `superadmin/SuperAdminAdministrationCom.tsx` | admin CRUD + activity log | 🟢 | No token sent. Password in share modal. | H |
| `superadmin/SuperAdminInsuranceHubCom.tsx`, `admin/AdminInsuranceHubCom.tsx` | broker CRUD + drill-down | 🟡 | No token. Static KPIs. ~370 lines of differences between the two. | H |
| `superadmin/SuperAdminCorporateHubCom.tsx`, `admin/AdminCorporateHubCom.tsx` | corporate CRUD + employees | 🟡 | Dummy employees/uploads. Hardcoded premium. No token. | H |
| `superadmin/SuperAdminUserHubCom.tsx`, `admin/AdminUserHubCom.tsx` | user CRUD + workspace | 🟡 | Fake bulk upload. Static workspace. Admin version lacks "Share"/"Deactivate". | H |
| `superadmin/SuperAdminDashbaordCom.tsx`, `admin/AdminDashbaordCom.tsx` | KPI dashboard | 🔴 | Static. Near-identical. | L |
| `superadmin/SuperAdminMedicalCentersCom.tsx`, `admin/AdminMedicalCentersCom.tsx` | clinics | 🔴 | Hardcoded clinics. Save does nothing. | L |
| `superadmin/SuperAdminServiceHubCom.tsx`, `admin/AdminServiceHubCom.tsx` | service catalog | 🔴 | **Identical** apart from names | L |
| `superadmin/SuperAdminManageServiceDetails.tsx`, `admin/AdminManageServiceDetails.tsx` | switch by service name | 🔴 | Matches on display-name strings | L |
| `superadmin/detailed-services/SA*.tsx` (10) and `admin/detailed-services/Admin*.tsx` (10): Ambulance, CarePrograms, Dental, DoctorConsultation, EyeCare, HealthCheckup, NRI, Optical, OrderMedicine, WellnessPrograms | service config UIs | 🔴 | **Pairs identical (2–10 diff lines)** after whitespace and prefix normalisation. 100 static-component lint errors. No persistence. | M (maintainability) |

### 15.6 Client: Insurance & Corporate

| File(s) | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `insurance/InsuranceNavbar.tsx` | nav, logo from storage | Functional | UI-only permissions | L |
| `corporate/CorporateNavbar.tsx` | nav, fetches all corporates | Functional | S-13. 3 links to non-existent routes. No link to `/corporate/other-services`. | H |
| `insurance/InsuranceDasboardCom.tsx`, `corporate/CorporateDashboardCom.tsx` | dashboards | 🔴 | Static | L |
| `insurance/InsuranceCorporateManagementCom.tsx` | broker → corporates | 🔴 | Static | L |
| `insurance/InsuranceUserManagementCom.tsx`, `corporate/CorporateUserManagementCom.tsx` | employee mgmt | 🔴 | Static. ~188 diff lines between them. | L |
| `insurance/InsuranceSponsoredServicesCom.tsx`, `corporate/CorporateSponsoredServicesCom.tsx` | sponsored services | 🔴 | 11 diff lines (near-duplicates) | L |
| `insurance/InsuranceHealthcheckupsCom.tsx`, `corporate/CorporateHealthcheckupsCom.tsx` | checkups | 🔴 | 28 diff lines | L |
| `insurance/InsuranceOtherServicesCom.tsx`, `corporate/CorporateOtherServicesCom.tsx` | other services hub | 🔴 | ~109 diff lines | L |
| `insurance/InsuranceHistoryCom.tsx`, `corporate/CorporateHistoryCom.tsx` | history | 🔴 | ~73 diff lines | L |
| `insurance/other-services/ID*.tsx` (5), `corporate/other-services/CD*.tsx` (5) | wellness/care/dental/eye/ambulance | 🔴 | Ambulance files are 33-line stubs. "Detal" typo. | L |

### 15.7 Client: User

| File | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `user/UserNavbar.tsx` | nav + logout | Functional | Logout leaves sessionStorage token. "Benifits" typo. | M |
| `user/UserDashboardCom.tsx` | home | 🔴 | Default name "Arjun". Hardcoded reminders. Unsplash images. | L |
| `user/UserDependentsCom.tsx` | dependents CRUD + crop | 🟢 | 5 MB image check client-side only | L |
| `user/UserServicesCom.tsx` (1,621 lines) | benefits, quotas, bookings | 🟡 | Client-side quotas. Fake insurance link. Hardcoded past date. Impure `Math.random`. | H |
| `user/TeleConsultationFlowModal.tsx` | consult booking wizard | 🟡 | Client sets price/sponsorship. Simulated payment. | H |
| `user/UserSubscriptionCom.tsx` | plans, invoices | 🟡 | S-06 XSS. No payment. | H |
| `user/UserHistoryCom.tsx` | bookings history, cancel | 🟢 | Generated recommendations. Impure render (`purity` lint). | L |
| `user/UserSmartRingCom.tsx` | ring device & orders | 🔴 | Storage-only mock. Hardcoded Chennai address. | L |

### 15.8 Client: Website

| File(s) | Purpose | Status | Issues | Risk |
|---|---|---|---|---|
| `website/Navbar.tsx`, `website/Footer.tsx` | site chrome | Static | Footer social `href="#"`, placeholder phone `1800 123 4567` | L |
| `website/home/Hero.tsx`, `Services.tsx`, `EcosystemFeatures.tsx`, `TrustAndPartners.tsx`, `HealthTips.tsx` | home sections | Static | 2 MB images. Unsplash hotlinks. | L |
| `website/about/AboutHero.tsx`, `OurStory.tsx`, `VisionMission.tsx`, `WhatWeBelieve.tsx` | about | Static | GSAP cleanup ✔ | — |
| `website/service/ServiceHero.tsx`, `HealthcareServices.tsx` | services | Static | — | — |
| `website/family-care/FamilyCareHero.tsx`, `FamilyDashboard.tsx` | family care | Static | — | — |
| `website/smart-ring/SmartRingHero.tsx`, `SmartRingFeatures.tsx`, `SmartRingDashboard.tsx` | smart ring | Static | — | — |
| `website/packages/PackageHero.tsx`, `PricingPackages.tsx`, `CompleteCareCTA.tsx` | pricing | Static | Prices don't match the in-app catalog. CTAs don't lead to purchase. | M (business) |
| `website/contact/ContactHero.tsx`, `ContactForm.tsx` | contact | Static | Submit only does `console.log` | M |

### 15.9 Assets

| File | Status | Issues |
|---|---|---|
| `public/home/hero/1,3,5.png` | used | ~2 MB each |
| `public/home/hero/2.png`, `4.png` | **unused** | ~3.9 MB dead weight |
| `public/home/ecosystem-features/*.png` (3) | used | ~2 MB each |
| `public/logo-stright.png` | used (navbars, footer) | 805 KB for a logo |
| `public/web.png` | favicon | 1.46 MB |
| `public/fonts/sfpro.otf` | used | Licensing (Informational) |
| `public/IndiGo-logo.avif`, `public/star-logo.svg` | **unused** | Third-party airline logo in the repo |

---

## 16. Code Quality & Technical Debt

| Issue | Where | Detail |
|---|---|---|
| Massive duplication | `components/admin/**` vs `components/superadmin/**` | 10 detailed-service pairs + ServiceHub + MedicalCenters + Dashboard differ by 0–13 lines (≈ **10k duplicated lines**). Hubs differ by 280–370 lines (mostly the same logic with drift). |
| Duplication | `corporate/**` vs `insurance/**` | 5 screen pairs + 5 other-service pairs, 11–188 lines different |
| No data layer | 16 files define `API_URL` | Each screen does its own fetch, parsing, error and loading handling. Storage keys are string literals spread over ~20 files. |
| Very large components | `UserServicesCom` 1,621 lines, `UserSubscriptionCom` 1,181, `UserSmartRingCom` 1,088, `AdminCorporateHubCom` 1,073, `UserDependentsCom` 1,066 | Mixed concerns: data, business rules, layout and modals |
| Business logic in UI | Quotas, pricing, discount %, insurance detection | Belongs on the server |
| Type safety | Client lacks `strict`. 38 `any`. `req.user: any`. Permissions typed `any` everywhere. | |
| Naming | `Dashbaord`, `Dasboard`, `Detal`, `Subcription` (import alias in AppRoutes), `logo-stright`, "Benifits" | |
| Dead code / assets | `requireRole`, `ts-node`, unused images, `SuperAdminLayout.children`, `EMAIL_*` | |
| Comments as history | `// FIXED:` comments in controllers/models | Use VCS history instead |
| Error handling | Generic 500s. Client often swallows errors (`console.error` only on fetch-list failures, so the user sees an empty list with no message). | |
| Docs | README is the Vite template. No API docs. No env example (`.env.example` missing). | |
| Commit hygiene | Messages like "feat : updated", "feat : old code" | Hard to trace changes |

---

## 17. Testing & Stability Report

| Check | Command | Result |
|---|---|---|
| Client type-check | `tsc -p tsconfig.app.json --noEmit` and `tsconfig.node.json` | ✅ 0 errors [Verified] |
| Server type-check | `tsc --noEmit` | ✅ 0 errors [Verified] |
| Client lint | `eslint .` | ❌ **175 errors, 3 warnings** [Verified] (see breakdown below) |
| Client build | `vite build` (outDir redirected outside the project) | ⚠️ **Not verifiable here.** Rolldown's native binary for Linux is absent because `node_modules` was installed on macOS. This is not a project defect. `tsc` passes, so the build will likely succeed on your Mac [Unverified]. |
| Server build | `npm run build` | Not run (it writes `dist/`). The type-check above is equivalent for errors. |
| Tests | — | ❌ **No test framework or test files**: 0 unit, integration, e2e, API, auth or RBAC tests |
| Dependency audit | `npm audit --package-lock-only --omit=dev` | Client 5 (4 high, 1 moderate). Server 2 (1 high, 1 moderate). [Verified] |

**ESLint breakdown:**

| Rule | Count |
|---|---|
| `react-hooks/static-components` | 100 |
| `@typescript-eslint/no-explicit-any` | 38 |
| `react-hooks/set-state-in-effect` | 20 |
| `react-hooks/immutability` | 8 (functions called in effects before their declaration) |
| `no-unused-vars` | 7 |
| `exhaustive-deps` | 3 |
| `react-hooks/purity` | 2 (`Math.random`/`Date.now` during render in `UserServicesCom.tsx:598`, `UserHistoryCom.tsx:305`) |

**Highest-value missing tests:**
1. Auth/RBAC per route.
2. Subscription proration and state transitions.
3. Booking entitlement.
4. Dependent ownership.
5. Login status/lockout.

---

## 18. Broken & Incomplete Functionality

| # | Item | Evidence |
|---|---|---|
| B-1 | Corporate nav → blank pages | `CorporateNavbar.tsx:34-36` vs `AppRoutes.tsx` |
| B-2 | No 404 route | `AppRoutes.tsx` |
| B-3 | Bulk user upload pretends to succeed | `SuperAdminUserHubCom.tsx:225-237` (and Admin copy) |
| B-4 | Corporate employees / upload history are dummy data | `SuperAdminCorporateHubCom.tsx:343-353` |
| B-5 | Users never linked to corporates/brokers; `type`/`organization` constant | `saUserModel.ts:77-98` |
| B-6 | Insurance coverage never detected; "Link insurance" is session-only | `UserServicesCom.tsx:466, 695-720` |
| B-7 | Service quotas reset on reload | `UserServicesCom.tsx:602` |
| B-8 | Default booking date is in the past | `UserServicesCom.tsx:422` |
| B-9 | Contact form does nothing | `ContactForm.tsx:61-64` |
| B-10 | Forgot password dead link | `CommonLogin.tsx:238` |
| B-11 | Smart ring, medical centers, service hub, insurance & corporate portals are mock | §11 |
| B-12 | Logout leaves tokens | §9 |
| B-13 | Super admin with uppercase email can't log in | `createSuperAdmin.ts:36,44-46` |
| B-14 | Edit without role/status sets NULL and locks the account | `saAdminModel.ts:91-131` etc. |
| B-15 | Payments simulated everywhere | no gateway |
| B-16 | `EMAIL_USER/PASS` configured but no email feature | grep |
| B-17 | Website pricing ≠ app pricing | `PricingPackages.tsx` vs `userSubscriptionController.ts:18-21` |
| B-18 | "Cancel" allowed on completed/cancelled bookings | `userBookingModel.ts:96-107` |
| B-19 | `animate-in` utility classes probably inert | No plugin installed [Inferred] |

---

## 19. Deployment & Production Readiness

| Aspect | Finding |
|---|---|
| Hosting configs | None in the repo. `db.ts` logs "Live PostgreSQL database (Railway)" whenever `DATABASE_URL` is set. Frontend host unknown. |
| SPA routing | Needs a history-API fallback on the host (no config present) [Inferred] |
| Env management | Commented live values in the dev `.env`. No `.env.example`. `VITE_API_URL` is baked in at build time. |
| CI/CD | None |
| Migrations / backups | None. Schema changes happen at boot. No backup or restore procedures documented. |
| Logging / monitoring | `console.*` only. `/health` doesn't check the DB. No APM or error tracking. |
| Reliability | Process exits on pool error. No graceful shutdown. No process manager config. |
| HTTPS | Not addressed in code. Depends on the host. |
| Scalability | Stateless JWT (good). Large payloads, no pagination, no indexes. |

**Verdict:** **Not production-ready.** Blocking items are S-01 to S-06, the missing payment integration, the missing tests, and the missing migrations and backups.

```mermaid
flowchart LR
    Dev[Developer Mac<br/>npm run dev] -.-> GH[(GitHub repo<br/>no CI)]
    subgraph Inferred_Prod["Production (inferred from code/comments only)"]
        FE[Static SPA host<br/>unknown] --> BE[Node/Express<br/>host unknown]
        BE --> RW[(Railway PostgreSQL<br/>via DATABASE_URL, TLS verify off)]
    end
    User((Browser)) --> FE
    User --> BE
```

---

## 20. Module Dependency & RBAC Diagrams

```mermaid
flowchart TD
    SAADM[SA Administration] -->|creates| ADM[Admin accounts]
    SAINS[SA/Admin Insurance Hub] -->|creates| BRK[Broker accounts]
    SACORP[SA/Admin Corporate Hub] -->|creates| CORP[Corporate accounts]
    SAUSR[SA/Admin User Hub] -->|creates| USR[Platform users]
    USR --> DEP[Dependents]
    USR --> SUB[Subscriptions]
    SUB -->|feeds quotas client-side| SVC[User Services]
    SVC --> BK[Bookings]
    DEP -->|names for filters| HIST[User History]
    BK --> HIST
    CORP -.->|no link| USR
    BRK -.->|no link| CORP
```

```mermaid
flowchart LR
    T[Any request] --> Q{Path}
    Q -->|/api/superadmin/*| OPEN[Allowed for everyone]
    Q -->|/api/*/auth/login| PUB[Public]
    Q -->|/api/user/*| J{Valid JWT?}
    J -->|no| R401[401/403]
    J -->|yes, ANY role| UOK[Acts as platform_users.id = token.id]
```

---

## 21. Prioritised Recommendations

### P0: Critical security / functionality (do before any production traffic)

1. Protect every `/api/superadmin/*` route with `authenticateJWT` + `requireRole`, and enforce admin permission keys per action (S-01). Send `Authorization` headers from every admin screen.
2. Add `requireRole(['User'])` to the user routers, and namespace token subjects (S-03).
3. Move pricing, entitlement and quota decisions to the server. Ignore client `amount`/`paymentType` (S-05).
4. Integrate a payment gateway. Subscriptions and bookings start `Pending` and are confirmed by a verified webhook (S-04).
5. Escape or remove the `document.write` invoice. Render it through React or a server PDF (S-06).
6. Replace the flag-based `ProtectedRoute` with token validation (`/me`) and a shared auth context. Centralise logout (S-02, S-18).
7. Rotate `JWT_SECRET` and any credentials that may have been exposed, since the admin API was open.

### P1: High-priority bugs & stability

8. Rate-limit logins. Generic error order (S-08, S-09). Recheck account status per request (S-10).
9. Add schema validation (zod) for every body. Cap the JSON limit. Move logos/avatars to object storage (S-11, S-12, S-17).
10. Add `/api/corporate/me` and `/api/insurance/me`. Stop fetching all corporates (S-13).
11. Fix the broken corporate nav routes, add a 404, and fix the super admin email casing and NULL status-on-update bugs.
12. Introduce migrations (e.g. node-pg-migrate/Prisma/Drizzle) with FKs (`ON DELETE CASCADE`), `user_id` indexes, a partial unique index for one Active subscription, CHECK constraints, and DATE/TIMESTAMP booking fields.
13. Add helmet, an env-driven CORS allow-list, DB TLS verification, graceful error handling instead of `process.exit`, and a DB-aware `/health`.
14. Patch the vulnerable dependencies reported by `npm audit`.
15. Add a test suite (Vitest + Supertest for the API, Playwright for the main flows), and CI running lint, type-check, tests and build.

### P2: Performance & maintainability (do these before the UI overhaul)

16. **Merge the Admin and Super Admin component trees** into one set, parameterised by role and permissions (removes ~10k lines). Do the same for Corporate/Insurance.
17. Build a design-system layer: tokens (colors, type scale, radius, spacing), plus shared Card, KPI, DataTable, Modal, Tabs, Badge, Toast and PageHeader. Settle on one icon library.
18. Add an API client module plus React Query, and typed DTOs shared with the server.
19. Fix the 175 lint errors, especially the 100 inline component definitions. Enable `strict` in the client tsconfig.
20. Lazy-load the portals. Compress or convert images. Self-host woff2 fonts. Remove unused assets.
21. Pagination for all list endpoints.

### P3: Enhancements

22. Real Medical Centers, Service Hub persistence, Smart Ring integration, bulk upload, email notifications (the `EMAIL_*` vars), password reset, and invite-based onboarding instead of sharing passwords.
23. Dark mode, an accessibility pass (WCAG AA contrast, dialog semantics, focus management), and pricing consistency between the website and the app.
24. Project README, `.env.example`, API documentation (OpenAPI), conventional commits.

---

## 22. Verification Statement

- **Working tree:** `git status --porcelain` returned 0 entries before and after the analysis. No project files were modified or created. The existing stash `stash@{0}` was not touched.
- **Commands executed** (all read-only, or writing only outside the project):
  - `tsc --noEmit` (client app, client node, server)
  - `eslint .` (JSON written to a session folder outside the repo)
  - `vite build --outDir <outside repo>` (failed due to platform binaries, so nothing was written)
  - `npm audit --package-lock-only`
  - `git status`, `git log`, `git ls-files`
- **Not done** (per instructions): no dependency installs, no lockfile changes, no DB access, no migrations, no destructive or live security testing, no browser testing, and no secret values read or printed.
- **Distinction:** findings marked or described as reading the code are [Verified]. Race conditions, runtime UI behaviour, the inert animation classes and build success are [Inferred]/[Unverified] as labelled.
