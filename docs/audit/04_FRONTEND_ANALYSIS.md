# 04 — Frontend analysis

The SPA root configures BrowserRouter, route effects and global helpers. Route files eagerly import public and portal pages. Thin route wrappers render feature components, while each protected layout renders a horizontal navbar and Outlet. There is no external data cache or store. The guided tour context is shared across portal routes. [App](../../client/src/App.tsx) · [Routes](../../client/src/routes/AppRoutes.tsx#L1) · [Tour context](../../client/src/components/common/guided-tour/tourContext.ts)

- Shared Button, Input, profile crop, modal enhancement, responsive table helpers, mobile navigation and theme logic provide reuse. Large screens still combine domain types, request state, validation, forms, tables and dashboard widgets. The file index flags files of at least 700 physical lines. [User Hub](../../client/src/components/admin/AdminUserHubCom.tsx#L109) · [User Services](../../client/src/components/user/UserServicesCom.tsx#L480)
- Effects mirror account and permission storage and often re-run on navigation. Corporate re-downloads a directory and scans for its own identity without per-effect abort. Other modules use local loading and error state instead of deduplication. Ring's dependent picker cancels its request on cleanup. [Corporate navbar](../../client/src/components/corporate/CorporateNavbar.tsx#L45) · [Ring picker](../../client/src/components/user/SmartRingBookingModal.tsx#L195)
- Booking history gathers bookings and dependents in parallel and applies client-side navigation, filters and search. The platform Hub forms similarly handle search/filters, loading and errors against whole lists. Shared service details have explicit empty states but fixture input does not need network loading. [History](../../client/src/components/user/UserHistoryCom.tsx#L141) · [Corporate Hub](../../client/src/components/admin/AdminCorporateHubCom.tsx#L128) · [Consultation table](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L85)
- Both client type checks pass with unused locals/parameters enabled. ESLint identifies explicit any, effect-state dependencies and render impurity. Structural scan found no unresolved relative imports or static entry graph cycles. Page wrappers and dashboard duplicates should be judged on behavior before removal. [Type settings](../../client/tsconfig.app.json) · [Lint and build findings](14_TESTING_BUILD_AND_VERIFICATION.md)
- Login state and module permissions are reconstructed from Web Storage. The top-level dashboard redirect uses fixed role precedence, the route guard reads only a flag and menus apply additional permissions. URL access, visible nav and API permissions can therefore diverge. [Redirect](../../client/src/routes/AppRoutes.tsx#L80) · [Guard](../../client/src/routes/ProtectedRoute.tsx#L15)

## Complete route inventory

The 48 distinct paths include five portal index redirects and one conditional cross-role dashboard redirect. Parent layouts share their index URLs. The router has no wildcard or page-level dynamic parameters, and Service Management detail tabs are local state.

| Path | Element | Role | Client gate | Implementation | Registration |
|---|---|---|---|---|---|
| / | Index | Public | Public | Marketing page | [72](../../client/src/routes/AppRoutes.tsx#L72) |
| /about | About | Public | Public | Marketing page | [73](../../client/src/routes/AppRoutes.tsx#L73) |
| /service | Service | Public | Public | Marketing page | [74](../../client/src/routes/AppRoutes.tsx#L74) |
| /family-care | FamilyCare | Public | Public | Marketing page | [75](../../client/src/routes/AppRoutes.tsx#L75) |
| /smart-ring | SmartRing | Public | Public | Marketing page | [76](../../client/src/routes/AppRoutes.tsx#L76) |
| /packages | Packages | Public | Public | Marketing page | [77](../../client/src/routes/AppRoutes.tsx#L77) |
| /contact | Contact | Public | Public | Client-only contact form | [78](../../client/src/routes/AppRoutes.tsx#L78) |
| /dashboard | Navigate | Public | Public | Redirect | [82](../../client/src/routes/AppRoutes.tsx#L82) |
| /login | CommonLogin | Public | Public | Login form | [94](../../client/src/routes/AppRoutes.tsx#L94) |
| /super-admin-login | SuperAdminLogin | Public | Public | Login form | [95](../../client/src/routes/AppRoutes.tsx#L95) |
| /admin-login | AdminLogin | Public | Public | Login form | [96](../../client/src/routes/AppRoutes.tsx#L96) |
| /super-admin | Navigate | Super Admin | Role storage flag | Redirect | [107](../../client/src/routes/AppRoutes.tsx#L107) |
| /super-admin/dashboard | SuperAdminDashbaord | Super Admin | Role storage flag | Static metrics and widgets | [108](../../client/src/routes/AppRoutes.tsx#L108) |
| /super-admin/administration | SuperAdminAdministration | Super Admin | Role storage flag | API-backed management | [109](../../client/src/routes/AppRoutes.tsx#L109) |
| /super-admin/insurance-hub | SuperAdminInsuranceHub | Super Admin | Role storage flag | API-backed management | [110](../../client/src/routes/AppRoutes.tsx#L110) |
| /super-admin/corporate-hub | SuperAdminCorporateHub | Super Admin | Role storage flag | API-backed management | [111](../../client/src/routes/AppRoutes.tsx#L111) |
| /super-admin/user-hub | SuperAdminUserHub | Super Admin | Role storage flag | API-backed management | [112](../../client/src/routes/AppRoutes.tsx#L112) |
| /super-admin/medical-centers | SuperAdminMedicalCenters | Super Admin | Role storage flag | Local/sample module | [113](../../client/src/routes/AppRoutes.tsx#L113) |
| /super-admin/service-hub | SuperAdminServiceHub | Super Admin | Role storage flag | Local/sample module | [114](../../client/src/routes/AppRoutes.tsx#L114) |
| /admin | Navigate | Admin | Role storage flag | Redirect | [126](../../client/src/routes/AppRoutes.tsx#L126) |
| /admin/dashboard | AdminDashbaord | Admin | Role storage flag | Static metrics and widgets | [127](../../client/src/routes/AppRoutes.tsx#L127) |
| /admin/insurance-hub | AdminInsuranceHub | Admin | Role storage flag | API-backed management | [128](../../client/src/routes/AppRoutes.tsx#L128) |
| /admin/corporate-hub | AdminCorporateHub | Admin | Role storage flag | API-backed management | [129](../../client/src/routes/AppRoutes.tsx#L129) |
| /admin/user-hub | AdminUserHub | Admin | Role storage flag | API-backed management | [130](../../client/src/routes/AppRoutes.tsx#L130) |
| /admin/medical-centers | AdminMedicalCenters | Admin | Role storage flag | Local/sample module | [131](../../client/src/routes/AppRoutes.tsx#L131) |
| /admin/service-hub | AdminServiceHub | Admin | Role storage flag | Local/sample module | [132](../../client/src/routes/AppRoutes.tsx#L132) |
| /user | Navigate | User | Role storage flag | Redirect | [144](../../client/src/routes/AppRoutes.tsx#L144) |
| /user/dashboard | UserDashboard | User | Role storage flag | Static metrics and widgets | [145](../../client/src/routes/AppRoutes.tsx#L145) |
| /user/dependents | UserDependents | User | Role storage flag | API-backed user workflow | [146](../../client/src/routes/AppRoutes.tsx#L146) |
| /user/smart-ring | UserSmartRing | User | Role storage flag | Local device/order, dependents API | [147](../../client/src/routes/AppRoutes.tsx#L147) |
| /user/services | UserServices | User | Role storage flag | Fixture catalog, booking API | [148](../../client/src/routes/AppRoutes.tsx#L148) |
| /user/subscription | UserSubcription | User | Role storage flag | API-backed user workflow | [149](../../client/src/routes/AppRoutes.tsx#L149) |
| /user/history | UserHistory | User | Role storage flag | API-backed user workflow | [150](../../client/src/routes/AppRoutes.tsx#L150) |
| /insurance | Navigate | Insurance Broker | Role storage flag | Redirect | [162](../../client/src/routes/AppRoutes.tsx#L162) |
| /insurance/dashboard | InsuranceDasboard | Insurance Broker | Role storage flag | Static metrics and widgets | [163](../../client/src/routes/AppRoutes.tsx#L163) |
| /insurance/corporate-management | InsuranceCorporateManagement | Insurance Broker | Role storage flag | Local/sample module | [164](../../client/src/routes/AppRoutes.tsx#L164) |
| /insurance/user-management | InsuranceUserManagement | Insurance Broker | Role storage flag | Local/sample module | [165](../../client/src/routes/AppRoutes.tsx#L165) |
| /insurance/sponsored-services | InsuranceSponsoredServices | Insurance Broker | Role storage flag | Local/sample module | [166](../../client/src/routes/AppRoutes.tsx#L166) |
| /insurance/healthcheckups | InsuranceHealthcheckups | Insurance Broker | Role storage flag | Local/sample module | [167](../../client/src/routes/AppRoutes.tsx#L167) |
| /insurance/other-services | InsuranceOtherServices | Insurance Broker | Role storage flag | Local/sample module | [168](../../client/src/routes/AppRoutes.tsx#L168) |
| /insurance/history | InsuranceHistory | Insurance Broker | Role storage flag | Local/sample module | [169](../../client/src/routes/AppRoutes.tsx#L169) |
| /corporate | Navigate | Corporate | Role storage flag | Redirect | [181](../../client/src/routes/AppRoutes.tsx#L181) |
| /corporate/dashboard | CorporateDashboard | Corporate | Role storage flag | Static metrics and widgets | [182](../../client/src/routes/AppRoutes.tsx#L182) |
| /corporate/user-management | CorporateUserManagement | Corporate | Role storage flag | Local/sample module | [183](../../client/src/routes/AppRoutes.tsx#L183) |
| /corporate/sponsored-services | CorporateSponsoredServices | Corporate | Role storage flag | Local/sample module | [184](../../client/src/routes/AppRoutes.tsx#L184) |
| /corporate/healthcheckups | CorporateHealthcheckups | Corporate | Role storage flag | Local/sample module | [185](../../client/src/routes/AppRoutes.tsx#L185) |
| /corporate/other-services | CorporateOtherServices | Corporate | Role storage flag | Local/sample module | [186](../../client/src/routes/AppRoutes.tsx#L186) |
| /corporate/history | CorporateHistory | Corporate | Role storage flag | Local/sample module | [187](../../client/src/routes/AppRoutes.tsx#L187) |

## Navigation and state integrity

Corporate Wellness, Care Programs and Dental links point to unregistered URLs. Other Services has a route but does not appear in that navbar list, which excludes its module from nav-based tour discovery. Mobile inherits those same links. Some active states use prefix matching. Preserve the horizontal desktop shell and shared bottom navigation when reconciling route metadata. [Corporate links](../../client/src/components/corporate/CorporateNavbar.tsx#L33) · [Corporate routes](../../client/src/routes/AppRoutes.tsx#L181) · [Mobile active state](../../client/src/components/common/MobileAppNav.tsx#L102)

Public navigation uses route-aware links in the header. Footer resource lists render their labels as anchor placeholders with the same # target, so those entries do not lead to distinct pages. Add them to the same link-integrity check as the Corporate menu. [Website header](../../client/src/components/website/Navbar.tsx#L29) · [Footer](../../client/src/components/website/Footer.tsx#L112)
