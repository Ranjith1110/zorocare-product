# 02 — System architecture

ZoroCare is a Vite-built React SPA and a separate Express API connected to PostgreSQL with parameterized pg queries. Two manifests and lockfiles define the installs. There is no tracked workspace orchestrator or ORM. Dashboards share a browser origin and a route tree. Some portals have live authentication and management workflows, while clinical management and much of both partner dashboards are fixture-driven. [Client entry](../../client/src/main.tsx) · [Frontend root](../../client/src/App.tsx) · [Backend composition](../../server/src/server.ts) · [Pool](../../server/src/config/db.ts)

## Runtime and technology

The client uses React 19.2, React Router 7.18, Vite 8.2, Tailwind 4.3 and TypeScript 6.0. GSAP handles selected motion, React Icons and Lucide supply icons, and react-easy-crop drives photo editing. Forms are local React state plus native controls and hand-coded validation. Fetch, Web Storage and one tour context cover network/state concerns. No centralized data or form library is declared. The API uses Express 5.2, pg 8.23, bcrypt 6, JWT 9 and dotenv 18, with TypeScript in NodeNext mode and tsx for development. Node 24.18.1 successfully built both projects. Declared engine policy is absent. Client and server use different TypeScript and Node type-package lines. The declared and locked package lists below do not establish runtime deployment versions. [Client manifest](../../client/package.json) · [API manifest](../../server/package.json)

## Overall system

```mermaid
flowchart LR
  Browser["Browser · public website and five portals"] --> SPA["React SPA via Vite"]
  SPA --> Storage["Web Storage · auth, theme, tours, ring state"]
  SPA -->|Native fetch on implemented modules| API["Express JSON API"]
  SPA --> Media["Remote image and font hosts"]
  API --> Pool["pg Pool"]
  Pool --> PG["PostgreSQL"]
```

## Frontend composition

```mermaid
flowchart TD
  Entry["main.tsx · theme and React"] --> App["App · BrowserRouter and global helpers"]
  App --> Routes["AppRoutes"]
  App --> Tour["GuidedTourProvider · lazy GuidedTourRoot"]
  Routes --> Public["Marketing and login pages"]
  Routes --> Guard["ProtectedRoute · local role flag"]
  Guard --> Layout["Portal layout · desktop navbar and MobileAppNav"]
  Layout --> Page["Outlet · route page · module component"]
  Page --> Common["Shared UI and service catalog"]
  Page --> Fetch["Inline fetch, browser state and fixtures"]
```

## Backend composition

```mermaid
flowchart TD
  Main["server.ts"] --> Start["Sequential startup DDL"]
  Start --> Listen["Express listener"]
  Listen --> Before["CORS and body parsing"]
  Before --> Login["Five login handlers"]
  Before --> Management["Four management routers"]
  Before --> Guard["JWT middleware on three User routers"]
  Before --> Health["Health liveness"]
  Guard --> Handler["User controllers"]
  Login --> Model["Controller or domain model SQL"]
  Handler --> Model
  Management --> Model
  Model --> Pg["Shared pg Pool"]
```

## Authentication and authorization

```mermaid
flowchart TD
  Entry["Role login form"] --> Lookup["Role account table and bcrypt"]
  Lookup --> JWT["One-day signed JWT and profile"]
  JWT --> Storage["Session Storage + Local Storage"]
  Storage --> Flag["ProtectedRoute reads Local Storage flag"]
  Flag --> Portal["Portal shell and filtered navigation"]
  Storage --> Verify["Bearer on User API calls"]
  Verify --> Owner["Verify signature and expiry · use numeric claim ID"]
  Portal --> Management["Management fetches · no server guard"]
```

## Request lifecycle

```mermaid
sequenceDiagram
  participant Page as Route component
  participant Express as Express
  participant Guard as User JWT guard
  participant Handler as Controller
  participant Model as Data model and pool
  participant DB as PostgreSQL
  Page->>Express: JSON or GET with bearer for User API
  Express->>Guard: Mounted User router
  Guard->>Handler: Signature accepted, attach claims
  Handler->>Model: Validate fields and pass owner ID
  Model->>DB: Parameterized SQL
  DB-->>Model: Rows or error
  Model-->>Handler: Domain row/result
  Handler-->>Page: Status and JSON
  Page->>Page: Local state, toast or error
```

## Portal hierarchy

```mermaid
flowchart TD
  Routes["BrowserRouter"] --> Public["Public website and three login screens"]
  Routes --> SA["Super Admin"]
  Routes --> Admin["Admin"]
  Routes --> Broker["Insurance Broker"]
  Routes --> Corp["Corporate"]
  Routes --> User["User"]
  SA --> AdminDir["Administration"]
  SA --> Shared["Platform hubs and service catalog"]
  Admin --> Shared
  Broker --> Partner["Partner directory and service views"]
  Corp --> Partner
  User --> Care["Dependents, bookings, subscription, history and ring"]
```

This is the routing and feature hierarchy. The API permission inventory documents the actual enforcement separately.

## Cross-module dependencies

```mermaid
flowchart TD
  Platform["Admin and Super Admin"] --> Hub["Common ServiceManagementHub"]
  Hub --> Fixture["Catalog data and detail variants"]
  Platform --> Directories["Management API"]
  Corporate["Corporate navbar"] --> Directories
  Corporate --> Partner["Shared checkups and sponsored service views"]
  Insurance["Insurance"] --> Partner
  UserServices["User Services and consultation modal"] --> Bookings["Booking API"]
  History["User History"] --> Bookings
  History --> Dependents["Dependents API"]
  Ring["Ring booking"] --> Dependents
  Ring --> Orders["Browser ring orders"]
  Nav["All authenticated navbars"] --> Guide["Tour role/route registry"]
```

The [database report](06_POSTGRESQL_DATABASE_ANALYSIS.md) supplies the eighth Mermaid diagram and distinguishes logical ownership from schema constraints.

## Configuration and integration boundaries

- Frontend API uses `VITE_API_URL` or loopback fallback repeatedly. Vite has no configured proxy or route chunk policy. Public and portal assets are delivered together. [Vite](../../client/vite.config.ts) · [Auth frontend](../../client/src/pages/auth/CommonLogin.tsx#L9)
- API process references `PORT`, `FRONTEND_URL` and `JWT_SECRET`. The pool selects `DATABASE_URL` or `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD` and `DB_PORT`. Report evidence records names only. [Backend](../../server/src/server.ts#L32) · [DB](../../server/src/config/db.ts#L7)
- Direct external resources include Google Fonts, Unsplash, Iconscout, Pravatar and UI Avatars. There is no server SDK for payments, notifications, clinical records or wearables in the manifests. [CSS](../../client/src/index.css#L3) · [Public hero](../../client/src/components/website/home/Hero.tsx#L4) · [Manifests](../../server/package.json)

## Declared and resolved dependencies

| Project | Group | Package | Declared | Locked | Representative imports |
|---|---|---|---|---|---|
| client | dependencies | @tailwindcss/vite | ^4.3.3 | 4.3.3 | client/vite.config.ts |
| client | dependencies | gsap | ^3.15.0 | 3.15.0 | components/website/about/AboutHero.tsx, components/website/contact/ContactHero.tsx, components/website/family-care/FamilyCareHero.tsx, components/website/packages/Pa |
| client | dependencies | lucide-react | ^1.41.0 | 1.41.0 | components/website/Footer.tsx, components/website/about/AboutHero.tsx, components/website/about/OurStory.tsx, components/website/about/VisionMission.tsx, components/ |
| client | dependencies | react | ^19.2.8 | 19.2.8 | App.tsx, components/admin/AdminCorporateHubCom.tsx, components/admin/AdminDashbaordCom.tsx, components/admin/AdminInsuranceHubCom.tsx, components/admin/AdminMedicalC |
| client | dependencies | react-dom | ^19.2.8 | 19.2.8 | components/common/ProfileImageField.tsx, components/common/guided-tour/GuidedTourOverlay.tsx, components/common/guided-tour/GuidedTourRoot.tsx, main.tsx |
| client | dependencies | react-easy-crop | ^6.2.5 | 6.2.5 | components/common/ProfileImageCropper.tsx, components/common/profileImage.ts |
| client | dependencies | react-icons | ^5.7.0 | 5.7.0 | components/admin/AdminCorporateHubCom.tsx, components/admin/AdminInsuranceHubCom.tsx, components/admin/AdminNavbar.tsx, components/admin/AdminUserHubCom.tsx, compone |
| client | dependencies | react-router-dom | ^7.18.2 | 7.18.2 | App.tsx, components/admin/AdminNavbar.tsx, components/common/MobileAppNav.tsx, components/common/guided-tour/GuidedTourOverlay.tsx, components/common/guided-tour/Gui |
| client | dependencies | tailwindcss | ^4.3.3 | 4.3.3 | index.css |
| client | devDependencies | @eslint/js | ^10.0.1 | 10.0.1 | client/eslint.config.js |
| client | devDependencies | @types/node | ^24.13.3 | 24.13.3 | Tooling/types or no direct import |
| client | devDependencies | @types/react | ^19.2.17 | 19.2.18 | Tooling/types or no direct import |
| client | devDependencies | @types/react-dom | ^19.2.3 | 19.2.4 | Tooling/types or no direct import |
| client | devDependencies | @vitejs/plugin-react | ^6.0.4 | 6.0.5 | client/vite.config.ts |
| client | devDependencies | eslint | ^10.8.0 | 10.8.0 | client/eslint.config.js |
| client | devDependencies | eslint-plugin-react-hooks | ^7.1.1 | 7.1.1 | client/eslint.config.js |
| client | devDependencies | eslint-plugin-react-refresh | ^0.5.3 | 0.5.3 | client/eslint.config.js |
| client | devDependencies | globals | ^17.7.0 | 17.9.0 | client/eslint.config.js |
| client | devDependencies | typescript | ~6.0.2 | 6.0.3 | Tooling/types or no direct import |
| client | devDependencies | typescript-eslint | ^8.65.0 | 8.66.0 | client/eslint.config.js |
| client | devDependencies | vite | ^8.2.0 | 8.2.0 | client/vite.config.ts |
| server | dependencies | bcrypt | ^6.0.0 | 6.0.0 | controllers/admin/adminAuthController.ts, controllers/corporate/corporateAuthController.ts, controllers/insurance/insuranceAuthController.ts, controllers/superadmin/ |
| server | dependencies | cors | ^2.8.6 | 2.8.6 | server.ts |
| server | dependencies | dotenv | ^18.0.3 | 18.0.3 | config/db.ts, server.ts |
| server | dependencies | express | ^5.2.1 | 5.2.1 | controllers/admin/adminAuthController.ts, controllers/corporate/corporateAuthController.ts, controllers/insurance/insuranceAuthController.ts, controllers/superadmin/ |
| server | dependencies | jsonwebtoken | ^9.0.3 | 9.0.3 | controllers/admin/adminAuthController.ts, controllers/corporate/corporateAuthController.ts, controllers/insurance/insuranceAuthController.ts, controllers/superadmin/ |
| server | dependencies | pg | ^8.23.0 | 8.23.0 | config/db.ts |
| server | devDependencies | @types/bcrypt | ^6.0.0 | 6.0.0 | Tooling/types or no direct import |
| server | devDependencies | @types/cors | ^2.8.19 | 2.8.19 | Tooling/types or no direct import |
| server | devDependencies | @types/express | ^5.0.6 | 5.0.6 | Tooling/types or no direct import |
| server | devDependencies | @types/jsonwebtoken | ^9.0.10 | 9.0.10 | Tooling/types or no direct import |
| server | devDependencies | @types/node | ^26.6.2 | 26.6.2 | Tooling/types or no direct import |
| server | devDependencies | @types/pg | ^8.23.1 | 8.23.1 | Tooling/types or no direct import |
| server | devDependencies | ts-node | ^10.9.2 | 10.9.2 | Tooling/types or no direct import |
| server | devDependencies | tsx | ^4.23.15 | 4.23.15 | Tooling/types or no direct import |
| server | devDependencies | typescript | ^5.6.3 | 5.9.3 | Tooling/types or no direct import |

## Dependency compatibility and duplication

The client lockfile has 218 non-root package entries, and the server lockfile has 165. Counts include platform-specific and transitive records. Client resolves multiple versions of Lightning CSS and its native variants, eslint-visitor-keys, ignore and semver. Server resolves content-type 1.0.5 and 2.1.0. These nested versions reflect dependency resolution and do not establish browser duplication or runtime breakage. Both builds passed. Vite plugin and package upgrades should be assessed in the owning project. Node is not pinned in a tracked engines field or version file. [Client lock](../../client/package-lock.json) · [Server lock](../../server/package-lock.json) · [Verification](14_TESTING_BUILD_AND_VERIFICATION.md)

No broad framework replacement is supported by these findings. The key compatibility debt is dependency patching, a documented Node/runtime matrix, and consistency between the separate frontend and server TypeScript toolchains.
