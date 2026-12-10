# Service Catalog Enhancements (2026-12-10, uncommitted)

Scope: Super Admin / Admin -> Service Management -> Service Catalog. Real data everywhere, View and safe Delete/Archive, no fixtures.

## Removal strategy (single mechanism)
Implemented once in `server/src/care/lifecycle.ts` and used by doctors, stores, inventory, providers, health packages and care/wellness programs.

| Record state | Outcome |
|---|---|
| No history | Permanent delete (children such as parameters, links, doctor files, store inventory go with it) |
| Has history, no live workflow | Archive: `archived_at` set, `active=false`. Hidden from lists, selectors, counts. History untouched |
| Live workflow (open consultations/orders/bookings, active enrollments) | Blocked with an explanation |

Endpoints per kind: `GET <path>/removal` (plan) and `DELETE <path>` (re-evaluates the plan in a transaction with `FOR UPDATE`; repeat or concurrent calls get 404). Admin scoping via `operator_id`; Super Admin sees all. Audit goes to `care_events` (`deleted` / `archived`), no patient data. Consultations, prescriptions, orders and bookings are historical and are not deletable.

## Detail endpoints
`GET /doctors/:id`, `/stores/:id`, `/inventory/:store/:id`, `/health/providers/:id` (new); package and program GET by id already existed. Views fetch the latest record, never list cache.

## Overview
`GET /api/care/management/catalog` returns live counts, this/previous month transaction counts, booked value in paise (orders and bookings, explicitly not revenue) and the five most recent changes from `care_events`. The hub polls it every 30 s. Failure shows an error panel with Retry and "—", never fallback numbers.

## Schema
Migration `server/migrations/004_archive_records.sql` adds `archived_at` to `care_doctors`, `care_stores`, `care_inventory`, `care_providers`, `care_health_packages`, `care_programs`. Applied automatically at startup; registered in `schemaManifest.ts`.

## Dummy data removed
Hub KPIs, per-service stats, Recently Updated list, and the fixture screens for Ambulance, NRI, Dental, Eye Care, Optical, Clinic (files deleted). These five services now show "Not Connected" with a single Overview tab. Order Medicine Settings was an unsaved form; it is now a read-only list of enforced rules (no delivery-fee/radius settings exist in the backend). Unused simulated upload and identity helpers removed from `serviceUi.tsx`.

## Client
Shared: `RemovalDialog.tsx`, `CatalogDetails.tsx` (Package/Provider/Program detail), `Facts` in `CareUi.tsx`. Super Admin and Admin share all of it.

## Tests
`npm run test:catalog` (5 tests): overview, doctor detail/delete/archive/block, auth (401/403/404 cross-tenant/400 invalid id), stores and inventory with open orders, providers/packages/programs for both services, concurrent delete. Run only on a disposable database.

## Limitations
- The five unconnected services have no backend.
- Care/Wellness enrollment counts are real but 0 until an enrollment workflow exists.
- `recent` timestamps are not admin-scoped for the three core services (names and times only).
- Remaining `window.confirm` calls are on non-delete actions.
