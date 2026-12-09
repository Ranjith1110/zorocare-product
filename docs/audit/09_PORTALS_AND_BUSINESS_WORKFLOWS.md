# 09 — Portals, roles and business workflows

## Portal assessment

| Portal | Entry and navigation | Metrics and workflow status | API and data boundary |
|---|---|---|---|
| Super Admin | Dedicated login. Dashboard, Administration, Insurance Hub, Corporate Hub, User Hub, Medical Centers, Service Hub | Platform KPI dashboard is fixture-driven. Account administration and directories are API-wired. Medical Centers and Service Hub show local sample operations. | Super Admin login and four management route families. Management routes lack server enforcement. |
| Admin | Dedicated login. Dashboard, Insurance Hub, Corporate Hub, User Hub, Medical Centers, Service Hub, filtered by permission flags | Similar dashboard and management UI, with no dedicated Administration page. Shares Service Hub and repeats directory code. | Admin login and three management route families. Current server provides no Admin action-level policy for them. |
| Insurance Broker | Common role login. Dashboard, Corporate Management, User Management, Sponsored Services, Healthcheckups, Other Services and History | Dashboard/partner metrics, lists, service utilization and history are mainly local fixtures or page-level state. Navigation uses stored permissions. | Login is wired. No scoped Corporate Management, member directory, utilization or history API for this role. |
| Corporate | Common role login. Dashboard, User Management, Sponsored Services, Healthcheckups, History, plus unregistered Wellness, Care Programs and Dental nav URLs. Other Services is directly routed. | Partner metrics/management, benefits, checkups and history largely show local fixtures. Corporate nav profile attempts API refresh by matching account email against global corporate list. | Corporate login and global directory read from navbar. No scoped tenant/member/service backend for this portal. |
| User | Common role login. Dashboard, Dependents, Smart Ring, Services, Subscription, History | Dashboard is sample-led. Dependents, bookings and plan history are API-wired. Smart Ring health metrics and order lifecycle are device-only. Paid flows lack external payment confirmation. | User login plus three User router families. Owner filters assume the numeric JWT ID belongs to a User account. |

[Route inventory](04_FRONTEND_ANALYSIS.md#complete-route-inventory) · [API inventory](07_API_INVENTORY_AND_ANALYSIS.md) · [Platform dashboard](../../client/src/components/common/PlatformDashboard.tsx) · [Corporate navbar](../../client/src/components/corporate/CorporateNavbar.tsx#L33)

Each layout uses a horizontal desktop navbar and shared bottom navigation/More on smaller screens. Super Admin has a dedicated navbar and other layouts derive visible links from storage. Guide coverage and viewport evidence are in the UI report. [Portal shells](../../client/src/layouts) · [Mobile navigation](../../client/src/components/common/MobileAppNav.tsx#L27) · [UI audit](10_UI_UX_RESPONSIVE_AUDIT.md)

## Role-permission matrix

Actions describe visible and wired functionality in the named portal, and the last column gives actual API policy. A local control can have an in-memory effect without a server operation. Dashboards for all roles are viewable through their storage-gated routes and contain no mutation API.

| Role | Module | View | Create | Edit | Delete | Backend enforcement |
|---|---|---|---|---|---|---|
| Super Admin | Admin accounts | Yes | Yes | Yes | Yes | None |
| Super Admin | Security activity | Yes | Implicit activity append | — | — | None on list; append only via some mutations |
| Super Admin | Insurance brokers, corporates, platform users | Yes | Yes | Yes | Yes | None |
| Super Admin | Medical Centers | Fixture | Local/demo affordance | Local/demo affordance | Local/demo affordance | No API |
| Super Admin | Service catalog, doctors and clinical tabs | Fixture | Inert onboarding for doctor workspace | Local or inert controls | — | No API |
| Admin | Insurance brokers, corporates, platform users | Permission-filtered nav | UI-supported | UI-supported | UI-supported | Shared management routes have no server enforcement |
| Admin | Administration | No route | — | — | — | Shared implementation still exposes management resources at API layer |
| Admin | Medical Centers and Service Hub | Permission-filtered fixture routes | Local/demo or inert | Local/demo or inert | Local/demo or inert | No API |
| Insurance Broker | Corporate Management | Sample | UI affordance | Local/demo affordance | — | No scoped API |
| Insurance Broker | User Management | Sample | Upload affordance | Local/demo affordance | — | No scoped API |
| Insurance Broker | Sponsored, checkups, other services and history | Sample | — | Local presentation controls | — | No scoped API |
| Corporate | User Management | Sample | Upload affordance | Local/demo affordance | — | No scoped API |
| Corporate | Sponsored, checkups, other services and history | Sample | — | Local presentation controls | — | No scoped API |
| Corporate | Account profile | Local plus broad directory fallback | — | — | — | Corporate listing has no server enforcement |
| User | Dependents | Yes | Yes | Yes | Yes | JWT, owner predicates, missing principal role gate |
| User | Service bookings and history | Yes | Yes | Cancel | — | JWT, owner predicates, missing principal role gate |
| User | Subscription | Yes | Activate/schedule | Replace/upgrade | Cancel scheduled change | JWT, owner predicates, missing principal role gate |
| User | Smart Ring | Device-only UI | Save local order/request | Device-local settings | — | Dependents picker only; no device/order backend |
| All roles | Login | Public form | Session token issued | — | Local logout | Credentials verified by role-specific handler |

The matrix reflects UI affordances and actual backend enforcement. It makes no claim that fixture-only edit/delete actions persist. [Route guard](../../client/src/routes/ProtectedRoute.tsx#L10) · [User authorization middleware](../../server/src/middleware/authMiddleware.ts#L12) · [User route example](../../server/src/routes/user/userDependentRoutes.ts#L12) · [Admin nav](../../client/src/components/admin/AdminNavbar.tsx#L62)

## End-to-end workflow traces

| Workflow and status | Implemented path and feedback | Gap or verification limit |
|---|---|---|
| Login, implemented / partially verified | Role form validates presence/format where declared → role login route → account lookup and bcrypt → one-day JWT and profile → both browser stores → redirect | No real credentials used. Expiry/revocation and permission changes do not drive a central restored session. |
| Account provisioning, implemented / partially verified | Platform hub form → fetch → required-field and duplicate email checks → bcrypt → parameterized insert/update/delete → refresh list and form/toast feedback | No server access policy. Activity append applies to admin accounts and is separate from business write. |
| Dependents, implemented / partially verified | Add/Edit form → typed UI fields → bearer request → count cap or owner check → PostgreSQL update → modal/list feedback | Auth class gap, non-atomic count and no FK. |
| Consultation booking, partially implemented | Select fixture service/person/time → paid or sponsored UI path → bearer booking request → required fields → booking row → UI confirmation/history | No canonical doctor/slot/eligible patient or clinical record; no payment provider. |
| Booking cancellation, implemented / partially verified | History selection → confirm locally → bearer request → owner-scoped update → response and refresh/state change | No separate fulfillment/refund or clinical lifecycle observed. |
| Subscription, partially implemented | Choose plan/mode → bearer request → status sync, server plan lookup and proration → transactional insert/update → plan/history presentation | GET writes, payment unverified, races remain. |
| Ring, mock/local | Device UI stores pairing ID or uses simulated metrics; booking modal loads dependents by bearer then saves order/contact info to session storage → shows local timeline | No device sync, fulfillment or order confirmation API. |
| Partner management, mock/local | Partner page uses fixture lists and client interactions → filter/status display | No scoped tenant CRUD or persisted partner history. |
| Medical Centers, mock/local | Admin or Super Admin fixture directory → search, local workspace and forms → local UI | No provider directory, booking integration or server persistence. |
| Contact, broken as a delivery workflow | Contact input → submit → browser logs entered fields | No transport, persistence or delivery feedback. |
| Notification and clinical records, implementation absent | Toasts and widgets provide in-app feedback. No dedicated prescription, notification/outbox or consent backend | No production channel, events, clinical access audit or delivery evidence. |

[Login form](../../client/src/pages/auth/CommonLogin.tsx#L58) · [Dependents controller](../../server/src/controllers/user/userDependentController.ts#L27) · [Booking](../../server/src/controllers/user/userBookingController.ts#L25) · [Subscription](../../server/src/controllers/user/userSubscriptionController.ts#L63) · [Ring storage](../../client/src/components/user/smartRingBooking.ts#L198) · [Contact](../../client/src/components/website/contact/ContactForm.tsx#L61)

## Service Management and clinical operations

Both Admin and Super Admin route wrappers render the same ServiceManagementHub. The catalog contains ten seeded services. Search, state filter, grid/list and sorting operate on a constant. A Manage action selects a record in memory and detail dispatch uses its display name. The detail shell owns responsive tabs and header affordances. A Back action clears selection. There is no creation or persistence lifecycle to trace beyond this screen state. User-facing service and booking definitions live separately and have no verified mapping to the operations catalog or provider entities. [Catalog](../../client/src/components/common/service-management/serviceCatalogData.ts#L35) · [Hub](../../client/src/components/common/service-management/ServiceManagementHub.tsx#L22) · [Dispatch](../../client/src/components/common/service-management/ManageServiceDetails.tsx#L19) · [Booking DDL](../../server/src/models/user/userBookingModel.ts#L22)

| Section | UI, state and data | Validation, permissions and persistence |
|---|---|---|
| Overview | Fixture KPIs, SVG trend and donut, static category distribution under the common shell. | Read-only sample presentation. No loading or data-source error state needed for constants. |
| Doctors | In-memory roster, search by doctor and specialty, responsive empty state. Onboard and edit affordances have no real handler. Status is an uncontrolled visual toggle. | No doctor-service ID relationship, ACL, validation or persistence. |
| Consultations | Static rows with patient, doctor, corporate and broker labels, status search/filter and responsive table. | No query ownership, state transitions, real scheduling, or linkage to user booking records. |
| Prescription Templates | Four local preview switches and configuration/layout controls, with a seeded document preview. | No versioned template storage or author role. No effective create/update contract. |
| Prescription History | Fixture list and local search. Download affordance has no download handler. | No persisted or authenticated clinical export. Hide real clinical data from this path until an access model exists. |
| Settings | Local default toggles and numeric inputs, shared SaveBar and responsive grouping. | Save has no authoritative server persistence or validation. Shows policy concepts without enforcing booking limits or pricing. |

[Overview](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L41) · [Doctors](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L61) · [Consultations](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L85) · [Templates](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L115) · [History](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L208) · [Settings](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L229)

Other service details reuse ServiceDetailShell, row/search/filter patterns and configurable clinic/program detail modules. Keep that reuse. Compare data contracts for overlapping marketing, user and management service definitions once authoritative identifiers exist. Responsive tab keyboard and clinical view coverage appear in the UI report.
