# Additional Healthcare Services — Ambulance, NRI, Dental Care, Eye Care, Optical

Status: implemented 2026-12-10, **uncommitted**. Scope is limited to these five services and the shared pieces they need.

## 1. Why this exists

The Service Catalog work (`SERVICE_CATALOG_ENHANCEMENTS.md`) deleted the fixture screens for these five services because they only showed dummy data. That removed the user and admin entry points as well. This change rebuilds all five on real PostgreSQL data, with real workflows, and keeps View/Edit/Delete/Archive, the automatic database initialization and the typed-principal auth model.

Nothing was rolled back. The old fixture components were **not** restored as production code; the historical files in git HEAD (`client/src/components/common/service-management/details/*`) were used only as a reference for tab names and layout.

## 2. Restored and new components

Admin and Super Admin: Service Management → each service card → Manage. Tabs (all five details components are in `client/src/components/common/service-management/details/`):

| Service | Tabs |
|---|---|
| Ambulance | Overview, Ambulance Partner, Ambulance Request, History, Settings |
| NRI | Overview, NRI Request, NRI Package, History, Settings |
| Dental | Overview, Dental Clinic Partner, Dental Clinic Request, History, Settings |
| Eye | Overview, Eye Clinic Partner, Eye Clinic Request, History, Settings |
| Optical | Overview, Optical Partner, Optical Request, History, Settings |

Shared components in `client/src/components/care/`: `PartnerManagement` (one manager for all four partner types), `ServiceRequests` (open + history, assign, status, export), `NriManagement`, `nriFormat`, `OpticalManagement`, `ServiceTabs` (overview and rules panel), `UserPartnerServices`, `ListInput`, `partnerTypes`.

User routes: `/user/ambulance`, `/user/dental`, `/user/eye`, `/user/optical`, `/user/nri`. The User Dashboard service cards route to them; Optical and NRI cards were added. Fixture prices on the ambulance, dental and eye cards were replaced by "Request via partners" because the real price is set by the partner.

No partner dashboards were added; partners are managed by Admin and Super Admin only.

## 3. Workflows and lifecycles

* **Partner eligibility** (all four types): a partner is shown to users and assignable only when it is registered, verified (`verified_at`) and active, with availability satisfied for ambulances. The database enforces `NOT active OR verified_at IS NOT NULL`. Verify and Activate are explicit actions; there is no free Status field in the form.
* **Ambulance**: Pending → Assigned → Confirmed → In Progress → Completed, plus Cancel and Reject. Invalid transitions return 409. A request can only be assigned once and only to an eligible partner of the right type and area; a user may hold one open request. There is no live tracking and no ETA; the user page carries an emergency disclaimer telling people to call the national emergency number.
* **Dental and Eye clinics**: Pending → Confirmed → Completed, plus Cancel and Reject. A requested slot is shown as a request, never as a guaranteed booking until confirmed.
* **NRI**: lead lifecycle New → Contacted → In Progress → Converted / Closed, separate from service completion. Follow-up notes and assignment (admins "Assign to me"; Super Admin can clear an assignment).
* **Optical**: order lifecycle Pending → Confirmed → Processing → Ready → Completed, plus Cancel. Stock is reserved inside the order transaction and released on cancel. The lens and price are snapshotted on the order. Prescription OD/OS SPH/CYL/AXIS/ADD and PD are stored exactly as entered; the system never calculates or recommends anything, and an admin with `manageServices` must verify the prescription before fulfilment.

## 4. NRI dual currency

Each package has a country currency price and an INR price, both typed by an admin (2 decimals, > 0, currency from a fixed list of 14 countries). No exchange rate exists anywhere. Both prices are snapshotted on each lead. History exports keep the two currencies in separate columns, and quoted prices are never summed as revenue.

## 5. Schema

Migration `server/migrations/005_partner_services.sql` (auto-applied by `npm run dev`, recorded in `schemaManifest.ts`): `care_partners`, `care_service_requests`, `care_service_request_log`, `care_nri_packages`, `care_nri_requests`, `care_nri_activity`, `care_lenses`, `care_optical_orders`, plus an extended `care_events` entity_type check. No manual SQL, no seed rows. An empty database yields empty states and zero statistics.

## 6. Endpoints

Management (`/api/care/management`, Admin and Super Admin with `manageServices`; admins scoped by `operator_id`, Super Admin unscoped): `/partners/:service` (list, create, `/:id` read/update, `/:id/status`, `/:id/file/:kind`, `/:id/image`, removal plan and delete/archive), `/requests/:service` (list, `/export/:format`, `/:id`, `/:id/eligible`, `/:id/assign`, `/:id/status`), `/nri/packages`, `/nri/requests` (with `/:id/lead-status`, `/:id/service-status`, `/:id/notes`, `/:id/assign`, `/export/:format`), `/optical/lenses` (with `/:id/price`, `/:id/availability`), `/optical/orders` (with `/:id/status`, `/:id/verify-prescription`, `/:id/prescription`, `/export/:format`).

User (`/api/care/user`, user principal only): `/ambulance|dental|eye/{partners,options,requests,requests/:id,requests/:id/cancel}`, `/nri/{packages,requests,…}`, `/optical/{partners,lenses,orders,orders/:id,orders/:id/cancel,orders/:id/prescription}`. Users read only their own requests and prescriptions (404 otherwise). Partner contact details are hidden from users.

## 7. Authorization

Typed principals are unchanged. Management routes require Admin or Super Admin plus the `manageServices` permission and a rate limit. Admins see and change only their own partners and the requests assigned to or eligible for them; Super Admin has global visibility. Partner documents and prescriptions are served only through authenticated routes and each access is written to `care_events`.

## 8. Uploads

Central config in `uploadRules.ts`. Images JPG/JPEG/PNG/WEBP, 2 MB (partner, clinic, store and package 1200×800 guidance; lens 800×800). Partner documents and prescriptions PDF/JPG/JPEG/PNG, 2 MB. Content is sniffed server-side; helper text on every upload field comes from the same config.

## 9. Delete / archive

All removals go through `RemovalDialog` and the lifecycle plan. A partner, lens or package with history is archived, never hard-deleted; an unused one is deleted. A partner with open requests cannot be removed (409). Request history is never deleted and keeps the partner and lens names recorded at the time.

## 10. Verification

Runtime (disposable PostgreSQL, real server, Chromium):

* `test:partners` 8/8, `test:care` 8/8, `test:health` 6/6, `test:catalog` 5/5, `test:db` 10/10.
* Cover: unauthenticated and cross-user access, other-tenant admin access, protected documents, invalid uploads, invalid transitions, duplicate assignment, concurrent stock, archive vs delete, empty DB statistics, history filters and exports.
* Real server boot on an empty DB applied migrations 001–005; a second start applied none (persistence and restart).
* Browser: empty states, inline validation, partner onboarding and verify/activate, then admin tabs and user pages for all five services at the nine required widths in Light, Dark and System, checking horizontal overflow.

Static: server `tsc` clean; client `tsc -b` clean; ESLint equals the baseline of 35 errors and 3 warnings.

Source-only (not exercised in a browser): the remaining dialogs' edge states and the Guided Tour step highlighting for the five new tabs.

## 11. Limitations

* Partner forms have no Status field (Verify/Activate actions replace it).
* Prescription verification is by an admin with `manageServices`; there is no separate professional verifier role.
* Super Admin cannot choose a specific admin for an NRI lead in the UI (API supports `adminId`).
* The 512×512 logo is folded into the single partner image field.
* Location uses latitude/longitude inputs; no map selector.
* No payment gateway, tracking, ETA or exchange-rate integration exists, by design.
* `server/.env` contains commented-out connection lines with a production-style credential. Rotate it and delete the lines.
