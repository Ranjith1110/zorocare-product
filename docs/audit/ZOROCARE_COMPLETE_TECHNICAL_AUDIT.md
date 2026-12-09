# ZoroCare complete technical audit

**Audit date:** 2026-12-09 (Asia/Kolkata). **Baseline:** main at \`70882dd7d7248982c1f60d8b3b95afdd723b5182\`. The working tree already contained a tracked \`.DS_Store\` modification. Code inspection and verification used local assets, synthetic browser state and public package advisories. Reports are under \`docs/audit/\`.

## Overall assessment

**Hold production healthcare release.** Management access is unguarded and User API ownership assumes that a verified numeric claim belongs to a User. Those flaws block the safe handling of real account and dependent/booking data. The frontend and server are independently buildable, data access commonly uses bound parameters, and the shell/design system includes useful common components. Dashboard fixtures and partial care workflows should be labeled as such until underlying contracts exist. [Executive summary](01_EXECUTIVE_TECHNICAL_SUMMARY.md) · [Security findings](08_SECURITY_AND_AUTHENTICATION_AUDIT.md)

## Repository metrics

| Metric | Result | Method or limitation |
|---|---|---|
| Tracked project files | 248 | Git index baseline. Includes manifests, configs, assets and one tracked OS metadata file. |
| Relevant source files | 220 | 179 frontend and 41 backend tracked files under src. |
| Structurally reviewed source files | 220 | 100% inventory pass. Focused detailed review by module; no claim of exhaustive manual coverage. |
| Unscanned relevant source files | 0 | Manual review totals were not measured. See individual evidence and limitations. |
| All text or structured inventory items | 235 | Text and structured manifests/lockfiles were parsed by the inventory pass. |
| Tracked binary content exclusions | 13 | 12 binary public assets and tracked OS metadata. SVG source and usage indexed. |
| Source physical LOC | 40262 | Frontend 37,387; backend 2,875, includes blanks and comments. |
| React component declarations | 207 | Heuristic top-level named PascalCase TSX declarations. See inventory index. |
| Custom hooks | 4 | Source declarations named useX with React hook usage. |
| Frontend URLs | 48 | 42 renderable pages + 6 redirects. Parent layouts share the index URL. |
| Dashboard portals | 5 | Super Admin, Admin, Insurance Broker, Corporate, User. |
| Portal module placements | 27 | Nested feature pages without five dashboards or root redirects; repeats count per portal. |
| API endpoints | 33 | Explicit method+path including health, excluding implicit Express methods. |
| PostgreSQL table definitions | 9 | Source CREATE statements, with no runtime schema inspection. |
| Versioned migrations | 0 | Three embedded ALTER statements are not versioned migrations. |
| Direct manifest dependencies | 15 | Nine frontend and six backend runtime declarations. |
| Direct dev dependencies | 21 | Twelve frontend and nine backend dev declarations. |
| Duplicate-code comparison clusters | 10 | Selected source pairs, not repository-wide clone count. |
| Entry-unreachable source candidates | 0 | Literal static and lazy graph. Separate asset/export/tooling review needed. |
| Security / privacy findings | 9 | Six Security and three Privacy debt records. Registry affected-package counts tracked separately. |
| UI/UX findings | 3 | Issues ZC-11, ZC-19 and ZC-20. The source finds additional interface observations within those categories. |
| Performance findings | 3 | Issues ZC-12, ZC-13, ZC-23. |
| Total technical debt findings | 23 | 2 P0, 13 P1, 8 P2. |
| ESLint errors / warnings | 36 / 3 | Client lint command; no backend lint command. |
| TypeScript errors | 0 | Two client configurations and backend checked separately. |
| Application test results | 0 run | No tracked suites or test scripts discovered. |
| Production JS and CSS | 1,883.72 kB minified; 380.20 kB gzip | Build reporter sizes, excludes HTML and public assets. |
| Chromium page/viewport renders | 147 | 42 paths, nine widths in aggregate. All external assets blocked. |
| Registry affected package entries | Client 17; server 2 | Package counts, not distinct advisory or exploitable application finding counts. |

## Coverage and validation

Source findings derive from tracked text, comprehensive static inventory and import analysis, targeted manual tracing across all five roles, and isolated builds and UI checks. Sources were not exhaustively reviewed line by line. Every source file has a structural assessment. Partial coverage includes browser interactions beyond representative screens, permission permutations, screen readers, clinical/partner persistence, installed PostgreSQL schema, database concurrency and live deployment controls. Environment file values were excluded from inspection and reporting. The public npm registry was contacted for locked dependencies only. [File coverage](03_FILE_LEVEL_ANALYSIS.md) · [Verification](14_TESTING_BUILD_AND_VERIFICATION.md)

## Highest-priority work

1. **ZC-01 and ZC-02** — require authenticated, typed principals and explicit action/owner policy at server ingress. Preserve allowed management workflows in Super Admin and Admin and give Corporate a scoped profile endpoint.
2. **ZC-06, ZC-07 and ZC-09** — establish canonical ownership, explicit data lifecycles, atomic constraints, and honest billing/booking status.
3. **ZC-04, ZC-16, ZC-18 and ZC-22** — verify DB TLS, ordered migrations, readiness, auditability, advisory disposition, and isolated release gates.
4. **ZC-10, ZC-11 and ZC-14** — resolve visible workflow gaps and dead routes without changing the portal shell and brand.

[Findings and evidence](16_TECHNICAL_DEBT_REGISTER.md) · [Implementation roadmap](17_TECHNICAL_IMPROVEMENT_ROADMAP.md)

## Portal assessment

| Portal | Current condition |
|---|---|
| Super Admin | Account-management and activity views are API-wired, but server enforcement is absent. Service and clinic management remain fixture-led. |
| Admin | Shares management APIs and catalog. Permission checks in navigation are weaker than a server role policy. |
| Insurance Broker | Authentication is wired; partner programs, directory and history remain mostly fixture-led without dedicated backend scope. |
| Corporate | Authentication is wired; navbar loads a global profile directory and has three dead navigation destinations. Partner activity is largely fixture-led. |
| User | Dependents, bookings and plan history are wired; User JWT role is unenforced. Smart Ring state is device-only and real payment/fulfillment is unverified. |

[Role matrix and workflows](09_PORTALS_AND_BUSINESS_WORKFLOWS.md)

## Code cleanup and UI/UX

Ten reviewed duplicate clusters cover platform hubs, partner views, shells and handlers. All 220 source files were reachable under static and literal-lazy imports. No source file qualifies for deletion based on this evidence. Shared mobile navigation, service detail shells, theme, profile cropping and the tour engine are already useful reuse. Corporate nav/tour discoverability, densely presented tables, fixture wording and accessible semantics are higher value than visual redesign. [Cleanup](11_CODE_DUPLICATION_AND_CLEANUP.md) · [UI audit](10_UI_UX_RESPONSIVE_AUDIT.md)

## Project health score

Scoring rubric uses 0–24 for blocked or unreliable, 25–49 for material gaps, 50–74 for functional with material debt, and 75–100 for higher confidence on reviewed evidence. Scores are engineering judgment within these bands, shown with their supporting observation type. Each category contributes score × weight, divided by the sum of weights for scored categories. Weights total 100 before N/A exclusions, with 97 included. Priority is weighted toward healthcare access, data integrity, privacy and production controls. **Weighted result: 38.8/100.** A passing aggregate would not clear a P0 finding.

| Category | Score /100 | Weight | Evidence confidence | Rationale |
|---|---|---|---|---|
| System Architecture | 65 | 6 | Source | Separate client/server and domain boundaries; inconsistent service and policy layering. [Report](02_SYSTEM_ARCHITECTURE.md) |
| Frontend Code Quality | 58 | 5 | Source + tools | Typed build and shared primitives; lint failures and oversized feature components. [Report](04_FRONTEND_ANALYSIS.md) |
| Backend Code Quality | 49 | 5 | Source + build | Parameterized model SQL and recognizable layering; weak validation and common policy gaps. [Report](05_BACKEND_ANALYSIS.md) |
| Database Architecture | 35 | 7 | Static DDL only | PK/unique constraints and some transactions; missing enforced relationships and migrations. [Report](06_POSTGRESQL_DATABASE_ANALYSIS.md) |
| Authentication | 35 | 7 | Source + partial UI | Bcrypt and expiring tokens; mutable UI restoration and incomplete session lifecycle. [Report](08_SECURITY_AND_AUTHENTICATION_AUDIT.md) |
| Application Security | 19 | 10 | Source + registry | Authorization release blockers, TLS trust issue and flagged dependencies. [Report](08_SECURITY_AND_AUTHENTICATION_AUDIT.md) |
| Tenant Isolation | 15 | 9 | Source | Owner filtering uses untyped principals. Partner workflows lack a scoped backend. [Report](09_PORTALS_AND_BUSINESS_WORKFLOWS.md) |
| Business Logic Reliability | 40 | 7 | Source only | Some complete UI-to-SQL plumbing; core clinical, booking and billing transitions are partial. [Report](09_PORTALS_AND_BUSINESS_WORKFLOWS.md) |
| UI/UX Consistency | 67 | 4 | Source + browser | Shared navigation and primitives; dead Corporate links and fixture actions. [Report](10_UI_UX_RESPONSIVE_AUDIT.md) |
| Mobile Responsiveness | 77 | 4 | Browser snapshots | No page overflow in 147 snapshots; populated records/nested overlays only lightly exercised. [Report](10_UI_UX_RESPONSIVE_AUDIT.md) |
| Accessibility | 58 | 4 | Limited browser + source | Keyboard/ARIA patterns exist; incomplete assistive tech, contrast and focus verification. [Report](10_UI_UX_RESPONSIVE_AUDIT.md) |
| Performance | 48 | 4 | Build + source | Measured oversized eager entry and unpaged/list duplication; latency unmeasured. [Report](12_PERFORMANCE_AND_SCALABILITY.md) |
| Scalability | N/A | 3 | Insufficient runtime data | No capacity data, load tests, DB plans or target configuration. [Report](12_PERFORMANCE_AND_SCALABILITY.md) |
| Maintainability | 52 | 5 | Source + tooling | Explicit modules, but duplicate portal families and repeated fetch/effects. [Report](11_CODE_DUPLICATION_AND_CLEANUP.md) |
| Testing Coverage | 20 | 5 | Tools + repository | Build/type checks are available. No trackable suite or CI was found and lint fails. [Report](14_TESTING_BUILD_AND_VERIFICATION.md) |
| Healthcare Data Privacy | 29 | 7 | Source | Auditability, data minimization, scope and lifecycle controls are incomplete. [Report](13_HEALTHCARE_DATA_PRIVACY_AUDIT.md) |
| Production Readiness | 23 | 8 | Source + tools | Release gates fail for authorization, data ownership, readiness and verification. [Report](15_PRODUCTION_READINESS.md) |

## Source integrity

Integrity was verified after generating the reports. The tracked working-tree contents and ignored env files were checked against the initial SHA-256 baseline, while Git state was checked independently. Verification artifacts were written in temporary storage. No app code, data, dependency manifests, environment configuration or production infrastructure was changed. No database or real identity was accessed. Running and validating existing features against real data was outside this review.

## Reports

- [01_EXECUTIVE_TECHNICAL_SUMMARY.md](01_EXECUTIVE_TECHNICAL_SUMMARY.md)
- [02_SYSTEM_ARCHITECTURE.md](02_SYSTEM_ARCHITECTURE.md)
- [03_FILE_LEVEL_ANALYSIS.md](03_FILE_LEVEL_ANALYSIS.md)
- [04_FRONTEND_ANALYSIS.md](04_FRONTEND_ANALYSIS.md)
- [05_BACKEND_ANALYSIS.md](05_BACKEND_ANALYSIS.md)
- [06_POSTGRESQL_DATABASE_ANALYSIS.md](06_POSTGRESQL_DATABASE_ANALYSIS.md)
- [07_API_INVENTORY_AND_ANALYSIS.md](07_API_INVENTORY_AND_ANALYSIS.md)
- [08_SECURITY_AND_AUTHENTICATION_AUDIT.md](08_SECURITY_AND_AUTHENTICATION_AUDIT.md)
- [09_PORTALS_AND_BUSINESS_WORKFLOWS.md](09_PORTALS_AND_BUSINESS_WORKFLOWS.md)
- [10_UI_UX_RESPONSIVE_AUDIT.md](10_UI_UX_RESPONSIVE_AUDIT.md)
- [11_CODE_DUPLICATION_AND_CLEANUP.md](11_CODE_DUPLICATION_AND_CLEANUP.md)
- [12_PERFORMANCE_AND_SCALABILITY.md](12_PERFORMANCE_AND_SCALABILITY.md)
- [13_HEALTHCARE_DATA_PRIVACY_AUDIT.md](13_HEALTHCARE_DATA_PRIVACY_AUDIT.md)
- [14_TESTING_BUILD_AND_VERIFICATION.md](14_TESTING_BUILD_AND_VERIFICATION.md)
- [15_PRODUCTION_READINESS.md](15_PRODUCTION_READINESS.md)
- [16_TECHNICAL_DEBT_REGISTER.md](16_TECHNICAL_DEBT_REGISTER.md)
- [17_TECHNICAL_IMPROVEMENT_ROADMAP.md](17_TECHNICAL_IMPROVEMENT_ROADMAP.md)
