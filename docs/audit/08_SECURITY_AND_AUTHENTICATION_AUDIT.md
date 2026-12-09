# 08 — Security and authentication

The review used static evidence and ordinary browser navigation with test fixtures. The API trusts role-specific login handlers, a shared JWT secret, independent role tables and the limited guard in user routers. There is no tracked account recovery, refresh, revocation, public registration or credential-cookie flow. CSRF controls should be evaluated if cookies become part of the authentication contract. [OWASP API Security Top 10](https://api-security.owasp.org/editions/2023/en/0x11-t10/)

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

## ZC-08 — Activity rows lack attributable and durable audit events

**P1 · Privacy · Administrative activity**

Admin mutations write separate activity rows with a fixed actor label and free-text account names/email. Activity logging catches its own failure. Other business controllers do not use this logger.

**Impact.** Poor incident attribution and incomplete oversight. Activity feed itself contains contact identifiers.

**Expected behavior and remediation.** Use authenticated immutable actor, action, scope, target and outcome, with redaction and durable event recording for sensitive actions. Cover read/access auditing where required.

**Complexity** High · **Regression risk** Medium · **Verification** Source verified · **Related** ZC-01, ZC-03, ZC-16

[server/src/controllers/superadmin/saAdminController.ts:62](../../server/src/controllers/superadmin/saAdminController.ts#L62) · [server/src/controllers/superadmin/saAdminController.ts:114](../../server/src/controllers/superadmin/saAdminController.ts#L114) · [server/src/models/superadmin/saAdminModel.ts:14](../../server/src/models/superadmin/saAdminModel.ts#L14)

## ZC-14 — Submission logs raw form fields and has no delivery workflow

**P1 · Privacy · Public contact**

The submit handler prevents default and writes name, email, phone, subject and free text to the browser console. It has no sender or meaningful completion feedback.

**Impact.** Users could disclose sensitive details locally while believing they contacted a care provider.

**Expected behavior and remediation.** Remove value logging and expose an honest availability state until an authorized and minimized intake contract exists.

**Complexity** Low · **Regression risk** Low · **Verification** Source verified · **Related** ZC-08

[client/src/components/website/contact/ContactForm.tsx:47](../../client/src/components/website/contact/ContactForm.tsx#L47) · [client/src/components/website/contact/ContactForm.tsx:61](../../client/src/components/website/contact/ContactForm.tsx#L61) · [server/src/server.ts:48](../../server/src/server.ts#L48)

## ZC-21 — Fulfillment details are retained in browser session storage

**P2 · Privacy · Smart Ring**

This-device orders keep recipient, phone, email and address fields in session storage, and a compatibility read merges a browser-global legacy order. No server fulfillment or retention rule is implemented.

**Impact.** Shared-device or same-origin script exposure of contact/address information and uncertainty about whether an order was placed.

**Expected behavior and remediation.** Minimize data retained on-device and scope legacy reads safely. If a real fulfillment flow is introduced, use an authorized transport, defined retention and least-privilege retrieval.

**Complexity** Medium · **Regression risk** Medium · **Verification** Source verified. Live retention unverified · **Related** ZC-03, ZC-07

[client/src/components/user/smartRingBooking.ts:48](../../client/src/components/user/smartRingBooking.ts#L48) · [client/src/components/user/smartRingBooking.ts:185](../../client/src/components/user/smartRingBooking.ts#L185) · [client/src/components/user/smartRingBooking.ts:198](../../client/src/components/user/smartRingBooking.ts#L198) · [client/src/components/user/SmartRingBookingModal.tsx:334](../../client/src/components/user/SmartRingBookingModal.tsx#L334)

## ZC-22 — Public registry flags advisories in both locked dependency trees

**P1 · Security · Dependencies**

Live npm audit reports 17 affected client package entries and 2 server entries. Client includes a critical transitive tooling finding. Server includes a high parser finding relevant to the configured middleware. Registry severity alone does not establish deployed reachability.

**Impact.** Production parser exposure and tooling/build risks remain uncertain until versions, usage and release artifacts are verified.

**Expected behavior and remediation.** Review affected dependency paths. Prioritize the server parser and browser runtime packages, then dev/build tooling. Update within supported lines and re-run lockfile audit and builds.

**Complexity** Medium · **Regression risk** Medium · **Verification** Public registry result verified. Application reachability unverified · **Related** ZC-05, ZC-12, ZC-18

[client/package-lock.json:1](../../client/package-lock.json#L1) · [server/package-lock.json:1](../../server/package-lock.json#L1) · [server/src/server.ts:45](../../server/src/server.ts#L45)

## Existing controls and remaining verification

- The five login implementations use bcrypt verification, and provisioning uses bcrypt with a declared cost of 10. Signed tokens expire after one day. Four portal login handlers also check account status. Post-login middleware does not revalidate account state. Invalid tokens receive 403, while missing tokens receive 401. Typed issuer, audience and an explicit allowed algorithm policy are absent from verification. [Admin login](../../server/src/controllers/admin/adminAuthController.ts#L31) · [User login](../../server/src/controllers/user/userAuthController.ts#L31) · [JWT guard](../../server/src/middleware/authMiddleware.ts#L12)
- SQL model values are generally passed through PostgreSQL parameters. The audit identified no broad direct interpolation of client data into SQL text. That practice only addresses injection and cannot provide principal or tenant isolation. Directory responses generally project selected fields. Booking and dependent reads use full row projections. [Admin projection](../../server/src/models/superadmin/saAdminModel.ts#L49) · [Dependent read](../../server/src/models/user/userDependentModel.ts#L38)
- No multer/multipart route or server-side media processor was identified. The crop flow produces a browser data URL and relevant forms pass images in JSON. Verify MIME, decoded size, dimensions, storage isolation and request limits before accepting uploads at scale. [Cropper](../../client/src/components/common/ProfileImageCropper.tsx) · [Server parsers](../../server/src/server.ts#L45)
- The standard sandbox denied registry DNS. A public-registry retry returned 17 client and 2 server affected package entries. Package-level registry severity does not establish application exploitability. Credential-bearing files and infrastructure were excluded. See the verification report for the package inventory and results. [Verification](14_TESTING_BUILD_AND_VERIFICATION.md)
