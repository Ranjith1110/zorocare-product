# ZoroCare — Development Rules for All Agents and Developers

These rules apply to every contributor, human or AI (Claude, Codex or others). They are derived from the repository's current conventions and from the audit. They are working agreements, not a security guarantee.

## 1. Before you start

1. Run `git status` and `git log -5`. Do not start on top of unknown uncommitted changes. If the tree is dirty, ask whose changes they are.
2. Read `PROJECT_CONTEXT.md`, `DEVELOPMENT_HANDOVER.md` and the relevant part of `LATEST_CODEBASE_ANALYSIS.md`.
3. Check for an existing component, rule or endpoint before creating a new one.
4. Update `FEATURE_INVENTORY.md` and `DEVELOPMENT_HANDOVER.md` when you finish a change.

## 2. Git

- Never use `reset --hard`, `checkout .`, `restore`, `clean`, `stash drop` or force-push to discard another agent's work.
- Commit only when asked. Keep commits focused. Do not commit `.env`, credentials, `.DS_Store` or real patient data.
- Note in the commit message or handover which agent made the change.

## 3. Security and authorization

- Every non-public route must use `authenticateJWT` and `requireRole(...)`. Management routes must also use `manage(permission)`.
- Authorization is decided on the server. A hidden button or a client route guard is not access control.
- Scope queries by owner (user id, operator id, doctor id). Check ownership of every id received from the client (dependent, booking, prescription, order).
- Clinical access (consultation details, prescriptions) and pharmacy verification are **separate privileges**. Do not widen them to every admin.
- Never change authentication, token claims, or role semantics without an explicit requirement and an integration test.
- Do not trust client prices, statuses or patient identifiers. Derive them on the server.
- Tokens must not be logged. Do not put personal data in URLs.

## 4. Validation and uploads

- Reuse `server/src/care/validationRules.ts` and `uploadRules.ts` (shared with the client) for any care input. Add field-level errors (`fields:{...}`), not only a message.
- Uploads: validate size, MIME and extension, and structure on the server (`uploadValidation.ts`). Serve downloads with `nosniff` and a sandbox CSP.
- Keep per-route body limits small. Do not raise global limits.
- Legacy controllers lack typed validation (ZC-15). Fix them only as an explicit task.

## 5. Database

- Care schema changes go in a **new numbered file** in `server/migrations/` (never edit an applied migration; checksums are recorded). Run via `npm run migrate:care` after `npm run build`.
- Do not add to the legacy startup DDL. Do not run migrations against a shared or production database without approval and a backup.
- Use transactions and row locks for state transitions (see `consultations.ts`, `orders.ts`). Make writes idempotent where retries are possible.
- Tests that need PostgreSQL run only against an isolated, disposable database. Never point tests at a real database. `CARE_TEST_RUN=1` and the guards in the test file exist for this reason.

## 6. Frontend conventions

- Tailwind v4 with semantic tokens (`bg-surface`, `text-fg-muted`, `border-line`, `text-brand`). No hard-coded colors; the dark theme depends on tokens.
- Use the shared pieces: `components/common` (Button, Input, ToggleSwitch, ResponsiveTables, ModalA11y), `service-management/serviceUi`, `components/care/CareUi`, `useCare` and `useCareAction` for care API access, `useFormValidation` for field errors.
- Portals follow `pages/` + `layouts/`. The Doctor portal is the exception (`components/care/DoctorPortal.tsx`). Do not copy that pattern further.
- Mobile first. Every new page needs a responsive layout and mobile navigation entry (`MobileAppNav`).
- Accessibility: labelled controls, focus management in dialogs, no `window.confirm` for new work.
- Add `data-tour` attributes and a tour step for any new module visible to a role, and keep tour definitions in `guided-tour/tours/`.
- Do not use `any`. New lint errors are not acceptable. The existing 35 errors and 3 warnings are legacy and listed in the analysis.

## 7. Dependencies and configuration

- Do not install, update or remove packages without approval. If you must, update the lockfile and re-run build, type-check, lint and `npm audit`.
- Do not change `.env` files, `tsconfig`, Vite or deployment config as a side effect of a feature.
- Env variable names go in docs. Values never do.

## 8. Quality gates before saying "done"

| Gate | Command (from `client/` or `server/`) |
|---|---|
| Client types | `npx tsc -b` (or `-p tsconfig.app.json --noEmit`) |
| Client lint | `npx eslint .` (must not add errors) |
| Client build | `npm run build` (on a machine whose `node_modules` match its OS) |
| Server types | `npx tsc --noEmit` |
| Server care tests | `npm run test:care` against a disposable DB |

Report exactly what you ran, what passed, and what you could not run. Do not claim runtime, browser, TURN/HTTPS, accessibility or performance verification you did not perform. Synthetic-media browser tests do not prove production call reliability.

## 9. Documentation

- Never include credentials, tokens, secrets or real patient data in docs, tests or screenshots. Use synthetic data.
- Preserve `docs/audit/` and `docs/implementation/` originals. Add new analysis files rather than rewriting history.
- Keep `docs/development/` current (see the handover checklist). State the commit and date of any analysis.

## 10. Out-of-scope defaults

Unless explicitly requested: do not refactor unrelated code, remove "unused" code, restyle existing pages, or fix bugs you happen to find. Record findings in the handover instead.

## Database schema changes (mandatory)

Every future feature requiring database schema changes must include a compatible version-controlled migration that is automatically discovered and executed during backend startup. Manual table creation and mandatory manual migration execution are not acceptable for normal development.

- Add `server/migrations/NNN_description.sql`; it is applied at startup by `server/src/db/`. Do not add new tables or columns to the legacy `init*Db` functions, and never run DDL in a controller or request path.
- Never edit an applied migration. Destructive statements need `-- zc:allow-destructive` plus `DB_ALLOW_DESTRUCTIVE_MIGRATIONS=true`.
- Test against an isolated disposable PostgreSQL only (`npm run test:db`). Details: `docs/implementation/DATABASE_INITIALIZATION.md`.

## Catalog records: removal and fixtures
- Remove catalog records only through `lifecycle.ts` (delete unused, archive with history, block with live workflows). Never cascade-delete healthcare data.
- Every list, lookup, selector and count must exclude `archived_at IS NOT NULL`.
- No hardcoded stats or sample data in production screens. Services without a backend are shown as Not Connected.
- Use `RemovalDialog`; never `window.confirm` for delete.
