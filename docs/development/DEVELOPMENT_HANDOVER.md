# ZoroCare — Development Handover

State as of commit `6f3135c` (2026-12-10), working tree clean at analysis start. Written after a read-only re-analysis. This file is the baton between agents. Update the "Log" section whenever you finish work.

## 1. Where things stand

| Area | State |
|---|---|
| Care services (consultation, prescription, order medicine) | Implemented and integration-tested on a disposable PostgreSQL 16. Not verified in a deployed environment, on real networks, or in real browsers by this analysis |
| Legacy portals | Functional. Authentication was hardened (ZC-01 and ZC-02 resolved). Many P1 and P2 items remain |
| Type-check | 0 errors (client, client node config, server) |
| Lint | 35 errors, 3 warnings, all in legacy hubs, navbars, user components and auth pages |
| Build | Passes on a scratch copy. Main JS 1,734.10 kB (gzip 360.65) |
| Tests | 8 of 8 server integration groups pass. No client tests. No CI |

## 2. Work history relevant to the next agent

| Commits | Summary |
|---|---|
| `3508334` | Earlier baseline analysed by the first audit |
| `6156e54`, `70882dd` (2026-12-07) | Guided Tour committed |
| `6f3135c` (2026-12-10) | "working on service module": care module, migrations, doctor portal, user consultation and medicine pages, shared validation, audit docs, Codex implementation guide |

Attribution: the Guided Tour and earlier UI work came from Claude sessions. The care module and its docs came from Codex. This is based on the commit history and `docs/implementation/CARE_SERVICES.md`, not on per-file proof.

## 3. How to run and verify (isolated)

```
# client (from client/)
npx tsc -b && npx eslint . && npm run build
# server (from server/)
npx tsc --noEmit
# care integration test: requires an isolated disposable PostgreSQL. Read the guards at the top of
# server/test/care.integration.test.ts and use CARE_TEST_RUN=1. Never point it at a real database.
npm run test:care
# health, care-program and wellness integration test (same isolation rules as above):
#   npm run test:health

# care migrations (explicit, not at startup):
npm run build && npm run migrate:care
```

Note: `node_modules` in the repo folder are macOS builds. A `vite build` on a different OS fails on the rolldown binding until dependencies are reinstalled for that OS.

## 4. Open work, by priority

### Blockers before production use of care services

1. Verify TURN and HTTPS end to end (calls across NAT, camera and microphone permission on a secure origin). Signalling is HTTP polling.
2. Decide the doctor invitation channel (today the one-hour code is handed over manually).
3. Decide payment and fulfilment (no gateway, no settlement, no notifications).
4. Set `trust proxy` appropriately (N-01), or IP-keyed limits will group all users behind a proxy.
5. Database TLS verification (ZC-04).
6. Decide on MedPlus. Nothing is integrated and its availability is unknown.

### Highest remaining findings

ZC-14 (contact form logs raw fields), ZC-11 (dead corporate links, no not-found route), ZC-09 (legacy subscription and dependent races), ZC-06 (client-trusted booking price and payment), ZC-07 (legacy FKs), ZC-03 (legacy token revocation), ZC-05 (global 50 MB parsers, no security headers), ZC-22 (client advisories, including `react-router` and `vite`). See `LATEST_CODEBASE_ANALYSIS.md` §7 and §8 for the full reconciliation and N-01 to N-13.

## 5. Gotchas

- The client imports `server/src/care/validationRules.ts` and `uploadRules.ts` by relative path. Keep those files free of server-only imports (the client build breaks otherwise).
- Care migrations require the legacy tables (`admins`, `platform_users`, `user_dependents`, `user_service_bookings`) to exist. Start the server once on a fresh database before `migrate:care`.
- `admin_activities` is created lazily on first use.
- Superadmins do **not** get clinical or pharmacy-verification privileges automatically. Their IDs must be in the env lists.
- The Doctor portal is not in `pages/` and `layouts/`.
- A stale `doctor_auth` localStorage flag can show the doctor shell without a token.
- Do not edit an applied migration. Add `003_…sql`.
- `git stash list` has one pre-existing entry ("Save local changes before rebase"). Leave it unless its owner says otherwise.

## 6. What this analysis did not verify

Real-browser behavior, screen readers, contrast or WCAG, performance or load, TURN and HTTPS, device `vite build`, anything on a deployed database, PostgreSQL 18 (Codex used 18, this analysis used 16), and the line-by-line behavior of files outside the detailed-read list in `LATEST_CODEBASE_ANALYSIS.md` §1.

## 7. Checklist for the next agent

- [ ] `git status` and read the last commits.
- [ ] Read `DEVELOPMENT_RULES.md`.
- [ ] Make only the requested change.
- [ ] Run the gates in the rules (types, lint, build, care tests where relevant) and report what you ran.
- [ ] Update `FEATURE_INVENTORY.md` and the log below.
- [ ] Do not commit unless asked.

## 8. Log (append, newest last)

| Date | Agent | Commit or state | Change | Verification |
|---|---|---|---|---|
| 2026-12-10 | Claude | `6f3135c`, clean tree | Read-only re-analysis. Added `docs/development/` (5 files). No application files changed | Types 0 errors. Lint 35 errors and 3 warnings. Scratch build passes. 8 of 8 integration groups on disposable PG 16 |
| 2026-12-10 | Claude | `6f3135c` plus uncommitted changes | Health Checkup Booking, Care Programs and Wellness Programs made database-backed: migration `003`, `server/src/care/{healthRules,health,programs}.ts`, new client components, user page `/user/health-checkups`, tour text. Docs: `docs/implementation/HEALTH_PROGRAM_SERVICES.md` | Server and client types 0 errors. Lint unchanged (35 and 3). Build passes. `test:care` 8 of 8, `test:health` 6 of 6 on disposable PG 16. Browser-checked on a scratch build at 320 to 1920 px, light and dark |

### Open items from the health and programs work

1. Migration `003` has not been applied anywhere except disposable databases. Apply to staging first.
2. No producer of `care_program_enrollments`: Care and Wellness Reports and Overview stay empty until an enrollment flow exists.
3. Sponsored packages need users linked to a corporate or broker (Eligible Members dialog, or `PUT /api/care/management/health/sponsorship/users/:id`).
4. Server-side subscription quota for checkups is not implemented (the quota text is client demo logic).
5. Settings that only store values (WhatsApp reports, all Care and Wellness toggles) need workflows before they mean anything.
6. Decide whether hospitals and centres need their own management screen or images.

### 2026-12-10 Automatic database initialization

- Added `server/src/db/` (initialize, lock, migrations, schema, manifest, errors, legacyInit); `server.ts` rewired; `care/migrate.ts` is a thin wrapper; `admin_activities` creation moved out of request handlers into startup.
- Tests: `npm run test:db` (10 tests), plus `test:care` and `test:health`, which now call `initializeDatabase()`.
- Open items: `DB_AUTO_MIGRATE=verify` is advisable for production; no `CLAUDE.md` or `AGENTS.md` exists in the repo, so the rule lives in `DEVELOPMENT_RULES.md`.

### 2026-12-10 Service Catalog enhancements
View, safe delete/archive and real overview stats for doctors, stores, inventory, providers, packages and programs. See `docs/implementation/SERVICE_CATALOG_ENHANCEMENTS.md`. New migration 004, new `lifecycle.ts`, `catalog.ts`, `npm run test:catalog`. Uncommitted. Security follow-up: `server/.env` holds commented-out database URLs with a credential; rotate it and delete the lines.

### 2026-12-10 Restore Ambulance, NRI, Dental, Eye, Optical
Rebuilt on real data after the catalog work removed their fixtures. New migration 005 (auto-applied, manifest entry added), `partnerRules/partners/nri/optical.ts`, five details components, user pages and `npm run test:partners`. Uncommitted. Remaining: Guided Tour check for the new tabs, rotate the credential in `server/.env`, optional Super Admin NRI lead assignment UI. See `docs/implementation/ADDITIONAL_HEALTHCARE_SERVICES.md`.

### 2026-12-11 Medical Centers module
Full-stack Clinic Management: onboarding, bulk upload, list/overview, and seven tabs, all on real data. Migration 006 (auto-applied), new `clinicRules/clinicAccess/clinics/clinicImport/clinicWorkspace/clinicUser/workbookSafety.ts`, client `components/medical-centers/`, `npm run test:medical-centers`. Uncommitted. Remaining: Admin-role browser check, optional User Dashboard UI for released reports, Excel dropdown validation, rotate the credential in `server/.env`. Operating hours do not affect booking slots; no reschedule; no clinic-specific pricing. See `docs/implementation/MEDICAL_CENTERS_MODULE.md`.
