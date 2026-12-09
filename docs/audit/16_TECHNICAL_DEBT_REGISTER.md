# 16 — Technical debt register

Priority reflects impact and release exposure in this checkout. P0 is a release blocker; P1 is high priority; P2 is significant quality or operational debt; P3 is minor; P4 is optional. Source evidence does not establish real-world exposure. Each ID represents one actionable root problem.

## ZC-01 — Management routers omit all authentication

**P0 · Security · Platform administration**

Seventeen account-management and activity registrations have no auth middleware. Both platform UIs share three of those route families, and the Corporate navbar uses the global directory.

**Impact.** Unrestricted management operations and personal data exposure if the service is reachable. Access changes can disrupt tenant administration and account availability.

**Expected behavior and remediation.** Authenticate and authorize every management action by role and permission. Supply a separate scoped corporate profile contract and migrate all callers.

**Complexity** High · **Regression risk** High · **Verification** Source verified, exposure unmeasured · **Related** ZC-02, ZC-03, ZC-08

[server/src/server.ts:49](../../server/src/server.ts#L49) · [server/src/routes/superadmin/saAdminRoutes.ts:13](../../server/src/routes/superadmin/saAdminRoutes.ts#L13) · [server/src/routes/superadmin/saCorporateRoutes.ts:11](../../server/src/routes/superadmin/saCorporateRoutes.ts#L11) · [server/src/routes/superadmin/saInsuranceBrokerRoutes.ts:11](../../server/src/routes/superadmin/saInsuranceBrokerRoutes.ts#L11) · [server/src/routes/superadmin/saUserRoutes.ts:11](../../server/src/routes/superadmin/saUserRoutes.ts#L11)

## ZC-02 — Signed roles share an untyped principal namespace

**P0 · Security · User healthcare APIs**

The common verifier attaches a decoded payload without requiring User type. Protected user controllers scope by numeric id. Account ids come from independently allocated role tables.

**Impact.** Identity-class collisions can cause unauthorized patient/dependent, booking and subscription access or mutation. Source establishes the policy gap. Stored overlaps were not measured.

**Expected behavior and remediation.** Validate typed principal claims and require User at all User routers before owner scoping. Cover the role/subject matrix and revocation in isolated tests.

**Complexity** High · **Regression risk** High · **Verification** Source verified, exposure unmeasured · **Related** ZC-01, ZC-03, ZC-07

[server/src/middleware/authMiddleware.ts:28](../../server/src/middleware/authMiddleware.ts#L28) · [server/src/routes/user/userBookingRoutes.ts:11](../../server/src/routes/user/userBookingRoutes.ts#L11) · [server/src/routes/user/userDependentRoutes.ts:12](../../server/src/routes/user/userDependentRoutes.ts#L12) · [server/src/routes/user/userSubscriptionRoutes.ts:11](../../server/src/routes/user/userSubscriptionRoutes.ts#L11) · [server/src/controllers/user/userBookingController.ts:11](../../server/src/controllers/user/userBookingController.ts#L11) · [server/src/controllers/corporate/corporateAuthController.ts:44](../../server/src/controllers/corporate/corporateAuthController.ts#L44)

## ZC-03 — Route entry follows mutable storage flags and sessions lack server revocation

**P1 · Security · All portals**

UI guards see only a local flag, finer permission gates vary by page and nav, and tokens/profile are stored in both Web Storage scopes. Sign-out paths differ, navigation through login triggers broad clearing, and server verifies token expiry without status or revocation lookup.

**Impact.** Inconsistent access UX and stale token utility, including when an account is disabled. Script execution on the SPA origin would expose stored bearer material.

**Expected behavior and remediation.** Centralize session restoration, expiry, logout and UI permission gating. Use server-backed permission checks and a deliberate token lifecycle. Minimize browser identity payloads and cover session storage and cross-tab behavior.

**Complexity** High · **Regression risk** High · **Verification** Source verified. Ordinary unauthenticated redirect browser checked separately · **Related** ZC-01, ZC-02

[client/src/routes/ProtectedRoute.tsx:15](../../client/src/routes/ProtectedRoute.tsx#L15) · [client/src/routes/AppRoutes.tsx:80](../../client/src/routes/AppRoutes.tsx#L80) · [client/src/pages/auth/CommonLogin.tsx:75](../../client/src/pages/auth/CommonLogin.tsx#L75) · [client/src/components/user/UserNavbar.tsx:95](../../client/src/components/user/UserNavbar.tsx#L95) · [client/src/components/superadmin/SuperAdminNavbar.tsx:35](../../client/src/components/superadmin/SuperAdminNavbar.tsx#L35) · [server/src/middleware/authMiddleware.ts:29](../../server/src/middleware/authMiddleware.ts#L29)

## ZC-04 — URL-mode database TLS does not verify server certificate

**P1 · Security · PostgreSQL connection**

DATABASE_URL selects SSL with rejectUnauthorized false. Deployment transport and external controls were not inspected.

**Impact.** Database identities and healthcare-related records lose assurance that the remote endpoint is genuine.

**Expected behavior and remediation.** Use a verified trust chain and hostname verification in deployed connection configuration, and fail closed on invalid trust.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified, deployment unverified · **Related** ZC-16

[server/src/config/db.ts:7](../../server/src/config/db.ts#L7)

## ZC-05 — Broad request limits and no in-app abuse controls

**P1 · Security · Express edge**

Both body parsers permit 50 MB globally, localhost origins are included with credentials, and application-level throttling and explicit security headers are absent from middleware assembly.

**Impact.** Costly body buffering, excessive login work and weakened browser hardening under abuse. Edge mitigations are unknown.

**Expected behavior and remediation.** Enforce per-route bounds, restrict configured origins, and configure authentication throttles and response headers at the appropriate edge/app boundary.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified, edge unverified · **Related** ZC-01, ZC-12, ZC-16

[server/src/server.ts:38](../../server/src/server.ts#L38) · [server/src/controllers/admin/adminAuthController.ts:17](../../server/src/controllers/admin/adminAuthController.ts#L17)

## ZC-06 — Paid and clinical actions lack authoritative verification

**P1 · Business logic · Bookings and subscriptions**

Booking trusts client service labels, price, sponsorship, patient and slot. Subscription activation creates state from a plan selection without a payment confirmation integration. Consultation booking is a row, with no provider appointment or clinical record relationship.

**Impact.** Misleading booking or paid-plan success and inconsistent entitlements or billing. Actual money movement and provider fulfillment were not verified.

**Expected behavior and remediation.** Resolve catalog, eligibility, patient and slot from trusted records. Model booking status and payment confirmation explicitly and make activation idempotent when payment is required.

**Complexity** High · **Regression risk** High · **Verification** Source verified · **Related** ZC-07, ZC-09, ZC-15

[server/src/controllers/user/userBookingController.ts:33](../../server/src/controllers/user/userBookingController.ts#L33) · [server/src/controllers/user/userSubscriptionController.ts:96](../../server/src/controllers/user/userSubscriptionController.ts#L96) · [client/src/components/user/TeleConsultationFlowModal.tsx:193](../../client/src/components/user/TeleConsultationFlowModal.tsx#L193) · [client/src/components/user/UserServicesCom.tsx:567](../../client/src/components/user/UserServicesCom.tsx#L567)

## ZC-07 — Schema does not enforce ownership or lifecycle relationships

**P1 · Database · User-owned records**

User-owned tables store unconstrained owner IDs. Booking service/patient attributes are unlinked. Tenant, doctor and prescription relationships are absent from source DDL. User deletion operates only on platform_users.

**Impact.** Orphan records and ambiguous clinical attribution, complicating tenant access, data lifecycle and auditability.

**Expected behavior and remediation.** Establish retention and tenant policies before explicit migrations, reconcile existing records, then enforce relevant relationships and delete/archive rules.

**Complexity** High · **Regression risk** High · **Verification** DDL verified, deployed catalog unverified · **Related** ZC-02, ZC-09, ZC-16

[server/src/models/user/userDependentModel.ts:18](../../server/src/models/user/userDependentModel.ts#L18) · [server/src/models/user/userBookingModel.ts:22](../../server/src/models/user/userBookingModel.ts#L22) · [server/src/models/user/userSubscriptionModel.ts:24](../../server/src/models/user/userSubscriptionModel.ts#L24) · [server/src/models/superadmin/saUserModel.ts:134](../../server/src/models/superadmin/saUserModel.ts#L134)

## ZC-08 — Activity rows lack attributable and durable audit events

**P1 · Privacy · Administrative activity**

Admin mutations write separate activity rows with a fixed actor label and free-text account names/email. Activity logging catches its own failure. Other business controllers do not use this logger.

**Impact.** Poor incident attribution and incomplete oversight. Activity feed itself contains contact identifiers.

**Expected behavior and remediation.** Use authenticated immutable actor, action, scope, target and outcome, with redaction and durable event recording for sensitive actions. Cover read/access auditing where required.

**Complexity** High · **Regression risk** Medium · **Verification** Source verified · **Related** ZC-01, ZC-03, ZC-16

[server/src/controllers/superadmin/saAdminController.ts:62](../../server/src/controllers/superadmin/saAdminController.ts#L62) · [server/src/controllers/superadmin/saAdminController.ts:114](../../server/src/controllers/superadmin/saAdminController.ts#L114) · [server/src/models/superadmin/saAdminModel.ts:14](../../server/src/models/superadmin/saAdminModel.ts#L14)

## ZC-09 — State invariants span separate queries and transactions

**P1 · Database · Subscriptions and dependents**

GET subscriptions mutates expiry/scheduling. Controller reads active state before write transactions. No unique constraint enforces one active/scheduled row per owner. Dependent count and insert are separate.

**Impact.** Concurrent requests can produce conflicting active or scheduled records, stale pricing decisions, and dependent cap overruns.

**Expected behavior and remediation.** Serialize transitions per typed owner and enforce invariants in database constraints. Move transitions into a defined write path. Make the dependent cap atomic.

**Complexity** High · **Regression risk** High · **Verification** Source verified structure. Race impact inferred · **Related** ZC-06, ZC-07, ZC-16

[server/src/controllers/user/userSubscriptionController.ts:41](../../server/src/controllers/user/userSubscriptionController.ts#L41) · [server/src/controllers/user/userSubscriptionController.ts:81](../../server/src/controllers/user/userSubscriptionController.ts#L81) · [server/src/models/user/userSubscriptionModel.ts:60](../../server/src/models/user/userSubscriptionModel.ts#L60) · [server/src/models/user/userSubscriptionModel.ts:126](../../server/src/models/user/userSubscriptionModel.ts#L126) · [server/src/controllers/user/userDependentController.ts:35](../../server/src/controllers/user/userDependentController.ts#L35)

## ZC-10 — Service and clinical workspaces render fixtures with inert actions

**P1 · Business logic · Service Management**

Both platform portals use one local catalog and selected-service state. Doctor onboarding/edit, prescription export and settings persistence lack live contracts. The operations catalog is disconnected from user bookings.

**Impact.** Operators can mistake mock actions and clinical previews for persisted care workflows.

**Expected behavior and remediation.** Label fixture scope and remove operational affordances for unavailable actions in production. When requirements exist, add owner/tenant-scoped contracts and authoritative service identities.

**Complexity** High · **Regression risk** High · **Verification** Source verified · **Related** ZC-01, ZC-06, ZC-07

[client/src/components/common/service-management/ServiceManagementHub.tsx:22](../../client/src/components/common/service-management/ServiceManagementHub.tsx#L22) · [client/src/components/common/service-management/details/DoctorConsultationDetails.tsx:61](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L61) · [client/src/components/common/service-management/details/DoctorConsultationDetails.tsx:115](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L115) · [client/src/components/common/service-management/details/DoctorConsultationDetails.tsx:208](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L208) · [server/src/server.ts:48](../../server/src/server.ts#L48)

## ZC-11 — Corporate links do not match registered URLs

**P1 · UI/UX · Corporate navigation**

Three corporate navigation destinations lack route definitions. Other Services is registered but absent from the nav path list used by the tour resolver. No wildcard route handles unmatched URLs.

**Impact.** Dead navigation on desktop and mobile, and a suppressed module tour.

**Expected behavior and remediation.** Make the shared nav descriptors match canonical routes and permission groupings, and add a recoverable not-found experience.

**Complexity** Low · **Regression risk** Medium · **Verification** Source verified · **Related** ZC-03, ZC-19

[client/src/components/corporate/CorporateNavbar.tsx:33](../../client/src/components/corporate/CorporateNavbar.tsx#L33) · [client/src/routes/AppRoutes.tsx:181](../../client/src/routes/AppRoutes.tsx#L181) · [client/src/components/common/guided-tour/tourConfig.ts:25](../../client/src/components/common/guided-tour/tourConfig.ts#L25)

## ZC-14 — Submission logs raw form fields and has no delivery workflow

**P1 · Privacy · Public contact**

The submit handler prevents default and writes name, email, phone, subject and free text to the browser console. It has no sender or meaningful completion feedback.

**Impact.** Users could disclose sensitive details locally while believing they contacted a care provider.

**Expected behavior and remediation.** Remove value logging and expose an honest availability state until an authorized and minimized intake contract exists.

**Complexity** Low · **Regression risk** Low · **Verification** Source verified · **Related** ZC-08

[client/src/components/website/contact/ContactForm.tsx:47](../../client/src/components/website/contact/ContactForm.tsx#L47) · [client/src/components/website/contact/ContactForm.tsx:61](../../client/src/components/website/contact/ContactForm.tsx#L61) · [server/src/server.ts:48](../../server/src/server.ts#L48)

## ZC-16 — Schema changes run during startup without an ordered migration pipeline

**P1 · Operations · Startup and release**

Listener waits for DDL. Health returns liveness without a dependency check. Idle pool failures terminate the process. No tracked migration or deployment/CI procedure exists.

**Impact.** Instance startup and scaling depend on database privileges and DDL, with recovery procedures unverified.

**Expected behavior and remediation.** Separate migration job and least-privilege runtime role. Add readiness and graceful shutdown. Document deploy, rollback, backup/restore and telemetry verification.

**Complexity** High · **Regression risk** High · **Verification** Source verified. Operational controls unverified · **Related** ZC-04, ZC-07, ZC-09

[server/src/server.ts:67](../../server/src/server.ts#L67) · [server/src/server.ts:71](../../server/src/server.ts#L71) · [server/src/config/db.ts:32](../../server/src/config/db.ts#L32) · [server/src/models/superadmin/saUserModel.ts:41](../../server/src/models/superadmin/saUserModel.ts#L41) · [server/src/models/user/userSubscriptionModel.ts:48](../../server/src/models/user/userSubscriptionModel.ts#L48)

## ZC-18 — Lint fails and no test suites are tracked

**P1 · Verification · Release gates**

Client ESLint reports 36 errors and 3 warnings. Both builds and type checks pass. No test script, suite or CI gate was identified.

**Impact.** Critical access and data regressions have no existing automated guardrail.

**Expected behavior and remediation.** Establish isolated tests for role/owner restrictions, domain concurrency and navigation before changing authorization or data. Make lint and type checking reproducible release gates.

**Complexity** Medium · **Regression risk** Low · **Verification** Commands run and manifests inspected · **Related** ZC-01, ZC-02, ZC-09, ZC-16

[client/eslint.config.js:1](../../client/eslint.config.js#L1) · [client/package.json:6](../../client/package.json#L6) · [server/package.json:10](../../server/package.json#L10)

## ZC-22 — Public registry flags advisories in both locked dependency trees

**P1 · Security · Dependencies**

Live npm audit reports 17 affected client package entries and 2 server entries. Client includes a critical transitive tooling finding. Server includes a high parser finding relevant to the configured middleware. Registry severity alone does not establish deployed reachability.

**Impact.** Production parser exposure and tooling/build risks remain uncertain until versions, usage and release artifacts are verified.

**Expected behavior and remediation.** Review affected dependency paths. Prioritize the server parser and browser runtime packages, then dev/build tooling. Update within supported lines and re-run lockfile audit and builds.

**Complexity** Medium · **Regression risk** Medium · **Verification** Public registry result verified. Application reachability unverified · **Related** ZC-05, ZC-12, ZC-18

[client/package-lock.json:1](../../client/package-lock.json#L1) · [server/package-lock.json:1](../../server/package-lock.json#L1) · [server/src/server.ts:45](../../server/src/server.ts#L45)

## ZC-12 — Eager route composition loads a large entry chunk

**P2 · Performance · Frontend delivery**

Route imports are static across marketing and five portals. Build entry is 1,661.18 kB minified and 337.35 kB gzip, triggering the Vite warning.

**Impact.** Large initial transfer and parse costs are likely on slower devices. Timing impact was not measured.

**Expected behavior and remediation.** Split by public/portal boundaries and by heavy workflows, then measure cold load under representative mobile conditions.

**Complexity** Medium · **Regression risk** Medium · **Verification** Build measurement, runtime impact inferred · **Related** ZC-17

[client/src/routes/AppRoutes.tsx:1](../../client/src/routes/AppRoutes.tsx#L1) · [client/src/App.tsx:1](../../client/src/App.tsx#L1) · [client/vite.config.ts:1](../../client/vite.config.ts#L1)

## ZC-13 — Read payloads and some DB access paths scale with accumulated records

**P2 · Performance · Lists and Corporate profile**

Global directories and common user lists return whole row sets. Corporate bootstrap downloads the directory on route changes. Source DDL declares no additional query indexes for owner and sort columns.

**Impact.** Excessive response bytes and query work as records grow, with unnecessary corporate data in the browser.

**Expected behavior and remediation.** Add scoped DTOs and pagination where needed. Measure owner/date plans before indexing. Eliminate the directory bootstrap request.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified, magnitude inferred · **Related** ZC-01, ZC-07

[client/src/components/corporate/CorporateNavbar.tsx:56](../../client/src/components/corporate/CorporateNavbar.tsx#L56) · [server/src/models/superadmin/saCorporateModel.ts:38](../../server/src/models/superadmin/saCorporateModel.ts#L38) · [server/src/models/user/userBookingModel.ts:88](../../server/src/models/user/userBookingModel.ts#L88) · [server/src/models/user/userDependentModel.ts:38](../../server/src/models/user/userDependentModel.ts#L38)

## ZC-15 — Request coercion and state validation vary by controller

**P2 · Backend · CRUD validation**

Controllers destructure untyped bodies and assume string operations. ID checks permit some noncanonical numeric values. Subscription mode is typed at compile time only and admin assignment trusts incoming role/permissions fields.

**Impact.** Generic internal errors for malformed inputs and inconsistent records or implicit transitions.

**Expected behavior and remediation.** Use typed runtime schemas, strict finite IDs and dates, explicit enum/state rules, and permission-aware field allowlists. Keep response behavior consistent across validation failures.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified · **Related** ZC-01, ZC-06, ZC-09

[server/src/controllers/user/userDependentController.ts:41](../../server/src/controllers/user/userDependentController.ts#L41) · [server/src/controllers/user/userBookingController.ts:47](../../server/src/controllers/user/userBookingController.ts#L47) · [server/src/controllers/user/userSubscriptionController.ts:71](../../server/src/controllers/user/userSubscriptionController.ts#L71) · [server/src/controllers/superadmin/saAdminController.ts:33](../../server/src/controllers/superadmin/saAdminController.ts#L33)

## ZC-17 — Management screens and request/auth patterns repeat

**P2 · Maintainability · Portal implementations**

Multiple portal pairs duplicate forms, fetch, permissions and status displays. Five login handlers repeat much of the same pipeline. Lint reports mirrored state effects and dependency issues.

**Impact.** Increases policy drift and multiplies fixes across portals.

**Expected behavior and remediation.** Extract stable workflow boundaries after role and payload contracts are verified. Preserve shared Service Management and mobile navigation as reuse exemplars.

**Complexity** Medium · **Regression risk** High · **Verification** Source and line matching · **Related** ZC-01, ZC-03, ZC-18

[client/src/components/admin/AdminUserHubCom.tsx:109](../../client/src/components/admin/AdminUserHubCom.tsx#L109) · [client/src/components/superadmin/SuperAdminUserHubCom.tsx:108](../../client/src/components/superadmin/SuperAdminUserHubCom.tsx#L108) · [client/src/components/admin/AdminCorporateHubCom.tsx:131](../../client/src/components/admin/AdminCorporateHubCom.tsx#L131) · [client/src/components/superadmin/SuperAdminCorporateHubCom.tsx:125](../../client/src/components/superadmin/SuperAdminCorporateHubCom.tsx#L125)

## ZC-19 — Tours depend on runtime target availability and nav registration

**P2 · UI/UX · Guided Tour and dialogs**

Overlay searches and waits for visibility, driven by string target keys, launch actions and registered nav paths. Legacy modal accessibility enhancement applies only to matching overlay markup.

**Impact.** Tour levels can silently become undiscoverable or skip an unavailable target. Focus behavior varies by overlay markup.

**Expected behavior and remediation.** Validate selectors, permission profiles, focus return and mobile target opening for each supported module. Keep lazy load and role-aware discovery.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified. Full traversal unverified · **Related** ZC-11, ZC-17

[client/src/components/common/guided-tour/GuidedTourOverlay.tsx:124](../../client/src/components/common/guided-tour/GuidedTourOverlay.tsx#L124) · [client/src/components/common/guided-tour/tourConfig.ts:25](../../client/src/components/common/guided-tour/tourConfig.ts#L25) · [client/src/components/common/guided-tour/GuidedTourOverlay.tsx:252](../../client/src/components/common/guided-tour/GuidedTourOverlay.tsx#L252) · [client/src/components/common/ModalA11y.tsx:21](../../client/src/components/common/ModalA11y.tsx#L21)

## ZC-20 — Some dense views use responsive cards with weaker structure or fixed styling

**P2 · UI/UX · Tables, tabs and themes**

Table-to-card adaptation and semantic colors coexist with compatibility overrides, explicit chart colors and presentation-layer tab switching. Full relationship, focus and contrast behavior varies by component.

**Impact.** Screen-reader context and focus discoverability can vary. No full WCAG result is established.

**Expected behavior and remediation.** Check card label/value associations, tab keyboard semantics and rendered contrast with the existing brand palette. Prioritize measured failures and preserve shared responsive pieces.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source review. Rendered measurements separately reported · **Related** ZC-19

[client/src/components/common/ResponsiveTables.tsx:1](../../client/src/components/common/ResponsiveTables.tsx#L1) · [client/src/components/common/service-management/serviceUi.tsx:1](../../client/src/components/common/service-management/serviceUi.tsx#L1) · [client/src/components/common/service-management/ServiceDetailShell.tsx:34](../../client/src/components/common/service-management/ServiceDetailShell.tsx#L34) · [client/src/index.css:101](../../client/src/index.css#L101) · [client/src/index.css:615](../../client/src/index.css#L615)

## ZC-21 — Fulfillment details are retained in browser session storage

**P2 · Privacy · Smart Ring**

This-device orders keep recipient, phone, email and address fields in session storage, and a compatibility read merges a browser-global legacy order. No server fulfillment or retention rule is implemented.

**Impact.** Shared-device or same-origin script exposure of contact/address information and uncertainty about whether an order was placed.

**Expected behavior and remediation.** Minimize data retained on-device and scope legacy reads safely. If a real fulfillment flow is introduced, use an authorized transport, defined retention and least-privilege retrieval.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified. Live retention unverified · **Related** ZC-03, ZC-07

[client/src/components/user/smartRingBooking.ts:48](../../client/src/components/user/smartRingBooking.ts#L48) · [client/src/components/user/smartRingBooking.ts:185](../../client/src/components/user/smartRingBooking.ts#L185) · [client/src/components/user/smartRingBooking.ts:198](../../client/src/components/user/smartRingBooking.ts#L198) · [client/src/components/user/SmartRingBookingModal.tsx:334](../../client/src/components/user/SmartRingBookingModal.tsx#L334)

## ZC-23 — DOM-wide table relabeling runs on document subtree updates

**P2 · Performance · Responsive UI**

The mounted global observer schedules a whole-document marked-table pass after subtree child-list mutations, then scans all headings and rows on each pass.

**Impact.** DOM work grows with table size and can be repeated by unrelated subtree updates.

**Expected behavior and remediation.** Profile interactions with representative rows, and move responsive metadata into component render or narrow the observation scope if costly.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified. Runtime cost unmeasured · **Related** ZC-13, ZC-20

[client/src/App.tsx:14](../../client/src/App.tsx#L14) · [client/src/components/common/ResponsiveTables.tsx:17](../../client/src/components/common/ResponsiveTables.tsx#L17) · [client/src/components/common/ResponsiveTables.tsx:38](../../client/src/components/common/ResponsiveTables.tsx#L38)

