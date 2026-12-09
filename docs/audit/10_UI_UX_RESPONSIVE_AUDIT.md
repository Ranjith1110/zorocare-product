# 10 — UI/UX, responsive behavior and Guided Tours

## Browser verification

Local production assets were rendered in Chromium via intercepted requests, with synthetic role state and API fixtures. External requests were blocked. The pass checked 42 routable pages at 320 and 1440 px. Nine representative pages were also tested at 375, 390, 430, 768, 1024, 1280 and 1920 px. The total is 147 page/viewport renders. No document or body horizontal overflow or uncaught page exception was observed in those snapshots. All five portal dashboards showed bottom navigation at 320 px. Empty mocked response lists, external media, long labels, nested overlays and loading states can change what users see.

At 390 px, Super Admin More opened a dialog labeled Menu, and Escape dismissed it. The consultation Manage screen responded to ArrowRight from Overview by activating Doctors, with zero measured document overflow. A clean browser context visiting the Admin dashboard redirected to its login. Initial theme tests yielded light and dark when explicitly selected, and followed the emulated system scheme in System mode. This run did not exercise credentials, data writes or production APIs. [Verification](14_TESTING_BUILD_AND_VERIFICATION.md)

## Visual consistency and responsive behavior

- The five portal shells share a 1,600 px max content wrapper and horizontal desktop navigation. Mobile uses a related top appbar, bottom destinations and More. This provides a consistent layout axis. Corporate route drift is visible in both navigation systems, and More derives overflow destinations from the same filtered list. [Portal layout](../../client/src/layouts/SuperAdminLayout.tsx#L12) · [Shared nav](../../client/src/components/common/MobileAppNav.tsx#L102) · [Corporate links](../../client/src/components/corporate/CorporateNavbar.tsx#L33)
- Marketing intentionally uses larger sections and wider gutters than the portal. Contact uses a one-column then two-column grid with large vertical section padding. Dense Service Management sections use smaller headings, 11–13 px supporting text and compact KPI panels. Visual density under unusually long labels or populated datasets was not measured. [Contact layout](../../client/src/components/website/contact/ContactForm.tsx#L68) · [KPI cards](../../client/src/components/common/service-management/ServiceManagementHub.tsx#L55)
- Shared buttons, inputs, filters, modals, status badges and service detail sections improve consistency. Forms, feedback and tables remain duplicated across platform hubs and partner screens. ResponsiveTables derives card labels from table headings, so long/empty labels and virtualized or dynamically inserted rows need semantic verification. [Shared controls](../../client/src/components/common/Button.tsx) · [Responsive labels](../../client/src/components/common/ResponsiveTables.tsx#L17)
- The booking-flow UI uses staged modal state and local success/error messages. Preserve clear distinction between a booking record, actual payment, and confirmed clinical fulfillment. The catalog includes inert settings, prescription export and onboarding actions, and the public contact form gives no delivery feedback. [Consultation actions](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L61) · [Contact submit](../../client/src/components/website/contact/ContactForm.tsx#L61)

## Light, Dark and System

Initial preference is read from local storage; System delegates to prefers-color-scheme. Boot logic sets the root dark class and color scheme, updates the theme-color meta, and listens for system and storage changes. One preference is shared across portals, and sign-in clearing preserves the theme and guide keys. The dark palette carries the existing #16002C undertone and provides brighter semantic text/focus tokens. Legacy colors coexist with shared Tailwind variables, compatibility selectors, fixed chart colors and explicit image treatments. [Theme code](../../client/src/components/common/theme.ts#L8) · [Bootstrap](../../client/index.html) · [Palette](../../client/src/index.css#L40) · [Legacy overrides](../../client/src/index.css#L615)

Calculated contrast from the CSS hex tokens gives about 16.3:1 for dark base text on dark surface, 6.7:1 for dark brand text/focus tint, and about 1.7:1 for official purple as a standalone foreground against the dark surface. The last combination needs inspection wherever hardcoded purple conveys meaning, particularly selected-tab outline styling and chart marks. Filled controls with light labels are a different color pair. Rendered contrast across inputs, disabled states, dropdowns, notifications, charts, modals and images was not measured exhaustively. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/). [Dark colors](../../client/src/index.css#L69) · [Tab classes](../../client/src/components/common/service-management/ServiceDetailShell.tsx#L108)

## Guided Tour coverage and behavior

| Portal | Source-defined guided coverage | Reachability and caveats |
|---|---|---|
| Super Admin | Overview, Administration, Insurance/Corporate/User Hubs, Medical Centers, Service Management overview and ten service detail tours | Registration includes all navbar destinations. Some clinical copy describes live actions despite fixture implementation. |
| Admin | Overview, Insurance/Corporate/User Hubs, Medical Centers, Service Management and ten details | Module and step availability depends on stored permissions and visible nav paths. |
| Insurance Broker | Overview, Corporate Management, User Management, Sponsored Services, Healthcheckups, Other Services and History | Per-account filtering and feature UI state influence target readiness. |
| Corporate | Overview, User Management, Sponsored Services, Healthcheckups, Other Services and History source configs | Other Services lacks a matching registered nav item, so the launcher filters it out. |
| User | Overview, Services, Dependents, Smart Ring, Subscription and History | Some steps have permission gates, modal open/close actions and conditional targets. |

[Platform configs](../../client/src/components/common/guided-tour/tours/platform.ts#L537) · [Service configs](../../client/src/components/common/guided-tour/tours/services.ts#L217) · [Partner configs](../../client/src/components/common/guided-tour/tours/partner.ts#L324) · [User configs](../../client/src/components/common/guided-tour/tours/user.ts#L413)

The provider offers an intro after nav registration, stores progress by role and identity, and lazy-loads the overlay/dialog layer. The launcher supports restart. Step handling changes routes, resolves data-tour selectors and waits for visible targets. Overlay positioning tracks scrolling/resize/orientation. On mobile it recognizes pinned top/bottom controls and can drive More or nested UI. It has explicit reduced-motion behavior, key handling, target fallback and cleanup. A dynamically missing target uses a fallback presentation. A 390 px Super Admin browser check in dark, reduced-motion mode opened the intro, advanced from welcome to nav, skipped the guide, reloaded, reopened it through More and displayed persisted Skipped status. Other portal traversals, profile permutations, route transitions and full completion/restart remain unverified. [Provider](../../client/src/components/common/guided-tour/GuidedTourProvider.tsx#L60) · [Resolver](../../client/src/components/common/guided-tour/tourConfig.ts#L25) · [Storage](../../client/src/components/common/guided-tour/tourStorage.ts#L80) · [Overlay](../../client/src/components/common/guided-tour/GuidedTourOverlay.tsx#L124)

Guide language for Doctor Onboarding, consultations and issued prescriptions should reflect the existing fixture state. The tour config is centralized, with some repeated steps across similar workspaces. Selector strings, exact display names and demo role profiles need a verified coverage matrix so a UI move does not silently remove a step. [Service tour definitions](../../client/src/components/common/guided-tour/tours/services.ts#L31) · [Doctor workspace](../../client/src/components/common/service-management/details/DoctorConsultationDetails.tsx#L61)

## WCAG 2.2 AA engineering checks

- Keyboard and focus, SC 2.1.1, 2.4.7 and 2.4.11. The More keyboard dismissal and service tab arrow behavior worked in the browser. The service detail tab scroll effects explicitly use smooth scrolling. Check whether this overrides reduced-motion intent, and verify dialog focus restoration, sticky bars and all modal variants. [Tabs](../../client/src/components/common/service-management/ServiceDetailShell.tsx#L34) · [Modal helper](../../client/src/components/common/ModalA11y.tsx#L21)
- Name, role and value, SC 4.1.2. The shared tablist has roving tab index, selected state and labeled panel. Mobile nav indicates the current page. Some modal and icon actions supply explicit accessible names. Audit custom div/click activation individually and assess button affordances that have no functional handler. [Tabs](../../client/src/components/common/service-management/ServiceDetailShell.tsx#L98) · [Keyboard helper](../../client/src/components/common/KeyboardActivation.tsx)
- Info and relationships, SC 1.3.1. Mobile table presentation uses labels derived into data attributes. Verify heading/cell relationships and reading order with VoiceOver or another screen reader. Chart figures and SVGs have labels but dense content needs readable data equivalents. [Responsive tables](../../client/src/components/common/ResponsiveTables.tsx#L17) · [Chart helpers](../../client/src/components/common/service-management/serviceUi.tsx#L214)
- Contrast and target size, SC 1.4.3, 1.4.11 and 2.5.8. Semantic focus/color tokens and generous bottom-nav height are present. Verify icon-only row actions, dense contact controls and disabled states at actual rendered sizes. The token calculation above is narrower than a full component audit. [Nav hit area](../../client/src/components/common/MobileAppNav.tsx#L151) · [WCAG](https://www.w3.org/TR/WCAG22/)

## Page-by-page browser results

Measurements describe initial markup with fixtures. Functional and persistence classifications appear in the portal and route reports.

| Route | Browser widths (px) | Document/body overflow, page errors | Page-specific note |
|---|---|---|---|
| / | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Marketing hero and commercial service panels. Remote images were blocked. |
| /about | 320, 1440 | 0 / 0 | Story and positioning layout. Marketing typography differs intentionally from dashboards. |
| /service | 320, 1440 | 0 / 0 | Service marketing cards. Catalog source is distinct from the operations catalog. |
| /family-care | 320, 1440 | 0 / 0 | Family-care marketing and sample dashboard. No live data used. |
| /smart-ring | 320, 1440 | 0 / 0 | Marketing device sections. Static demo content. |
| /packages | 320, 1440 | 0 / 0 | Pricing display. Transactional plan state is a separate user module. |
| /contact | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Large section gap and no delivery feedback. Raw form logging is ZC-14. |
| /login | 320, 1440 | 0 / 0 | Role selector and common auth form. Credentials were not entered. |
| /super-admin-login | 320, 1440 | 0 / 0 | Dedicated form. Real authentication was outside the browser fixture. |
| /admin-login | 320, 1440 | 0 / 0 | Dedicated form. Real authentication was outside the browser fixture. |
| /super-admin/dashboard | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Sample KPIs and charts; authenticated shell renders. |
| /super-admin/administration | 320, 1440 | 0 / 0 | Directory/form shell. Populated rows and writes were outside the browser fixture. |
| /super-admin/insurance-hub | 320, 1440 | 0 / 0 | Directory search and local form layout; fixture contains no real accounts. |
| /super-admin/corporate-hub | 320, 1440 | 0 / 0 | Directory search and local form layout; fixture contains no real accounts. |
| /super-admin/user-hub | 320, 1440 | 0 / 0 | Directory/search and workspace shell; real member cards require data. |
| /super-admin/medical-centers | 320, 1440 | 0 / 0 | Demo clinic table/workspace; verify long names in stacked row form. |
| /super-admin/service-hub | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Ten-service sample catalog. More and keyboard tests cover selected surfaces. |
| /admin/dashboard | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Sample KPIs and charts; authenticated shell renders. |
| /admin/insurance-hub | 320, 1440 | 0 / 0 | Directory search and local form layout; fixture contains no real accounts. |
| /admin/corporate-hub | 320, 1440 | 0 / 0 | Directory search and local form layout; fixture contains no real accounts. |
| /admin/user-hub | 320, 1440 | 0 / 0 | Directory/search and workspace shell; real member cards require data. |
| /admin/medical-centers | 320, 1440 | 0 / 0 | Demo clinic table/workspace; verify long names in stacked row form. |
| /admin/service-hub | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Ten-service sample catalog. More and keyboard tests cover selected surfaces. |
| /user/dashboard | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Sample KPIs and charts; authenticated shell renders. |
| /user/dependents | 320, 1440 | 0 / 0 | Owner-dependent form and empty/list shell. Populated cards require fixtures. |
| /user/smart-ring | 320, 1440 | 0 / 0 | Device and order surface. Actual sync/fulfillment is unavailable. |
| /user/services | 320, 1440 | 0 / 0 | Local benefits catalog. Complex booking modal was outside this matrix. |
| /user/subscription | 320, 1440 | 0 / 0 | Plan card and history layout. No activation/payment occurred. |
| /user/history | 320, 1440 | 0 / 0 | Responsive filters and record shell. Long or populated results were not measured. |
| /insurance/dashboard | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Sample KPIs and charts; authenticated shell renders. |
| /insurance/corporate-management | 320, 1440 | 0 / 0 | Broker partner list with demo interactions. No tenant backend. |
| /insurance/user-management | 320, 1440 | 0 / 0 | Partner member list with demo interactions. No tenant backend. |
| /insurance/sponsored-services | 320, 1440 | 0 / 0 | Partner service and utilization cards use fixture values. |
| /insurance/healthcheckups | 320, 1440 | 0 / 0 | Shared partner checkup views and KPI cards. Responsive treatment observed only. |
| /insurance/other-services | 320, 1440 | 0 / 0 | Service category grid. Corporate path has independent nav drift. |
| /insurance/history | 320, 1440 | 0 / 0 | Responsive filters and record shell. Long or populated results were not measured. |
| /corporate/dashboard | 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 | 0 / 0 | Sample KPIs and charts; authenticated shell renders. |
| /corporate/user-management | 320, 1440 | 0 / 0 | Partner member list with demo interactions. No tenant backend. |
| /corporate/sponsored-services | 320, 1440 | 0 / 0 | Partner service and utilization cards use fixture values. |
| /corporate/healthcheckups | 320, 1440 | 0 / 0 | Shared partner checkup views and KPI cards. Responsive treatment observed only. |
| /corporate/other-services | 320, 1440 | 0 / 0 | Service category grid. Corporate path has independent nav drift. |
| /corporate/history | 320, 1440 | 0 / 0 | Responsive filters and record shell. Long or populated results were not measured. |
