# Database Initialization

Starting the backend with `cd server && npm run dev` prepares the whole PostgreSQL schema before Express listens. No SQL file and no `migrate` command has to be run by hand.

## Rule for every future change

Every future feature requiring database schema changes must include a compatible version-controlled migration that is automatically discovered and executed during backend startup. Manual table creation and mandatory manual migration execution are not acceptable for normal development.

## Architecture (`server/src/db/`)

| File | Responsibility |
| --- | --- |
| `initialize.ts` | `initializeDatabase(options?)`: connect, lock, legacy initializers, migrations, verification. Reads the env policy. |
| `lock.ts` | Session-level PostgreSQL advisory lock (key 64931847, the same key `migrate:care` always used) with polling and a timeout. Always released. |
| `legacyInit.ts` | Ordered, frozen list of the idempotent `init*Db` functions for tables that predate the SQL migrations (including `admin_activities`, which used to be created inside request handlers). |
| `migrations.ts` | Discovers `server/migrations/NNN_name.sql`, validates the history, baselines, applies, and records. |
| `schema.ts` | Introspection helpers and `verifyDatabaseSchema()`. |
| `schemaManifest.ts` | Frozen list of the tables, columns, indexes and constraints that the legacy initializers and migrations 001 to 003 create. Used for baselining and verification only. New migrations need no entry. |
| `errors.ts` | Sanitized errors: SQLSTATE and object names only, never SQL text, row values or connection strings. |

`server.ts` only does: `initializeDatabase()` then `app.listen()`. On failure it prints a sanitized `[Server] Startup aborted:` line and exits with code 1, so the server never serves requests on an incompatible schema. No migration runs in a controller or request path.

## Startup flow

1. `[Database]` connect with a 15 s timeout.
2. Acquire the advisory lock (waits up to `DB_MIGRATION_LOCK_TIMEOUT_MS_WAIT`, default 120 s).
3. Run the legacy idempotent initializers (they add later columns to old databases).
4. Ensure the ledger, validate history, apply or baseline pending migrations in version order.
5. Verify tables, columns, indexes and constraints, and that none is unvalidated or invalid.
6. Release the lock, then Express listens.

## Writing a migration

Add `server/migrations/004_short_description.sql` (lowercase, digits, underscores; the number must be higher than every applied one). It is discovered and run on the next start. Rules:

- Runs in one transaction with `lock_timeout` set; any error rolls everything back and nothing is recorded.
- Prefer additive, idempotent-friendly changes (`ADD COLUMN`, new tables). If existing data would violate a new constraint the migration fails safely and the error names the category and constraint, not the data.
- Statements that cannot run in a transaction (`CREATE INDEX CONCURRENTLY`): put `-- zc:no-transaction` on its own line. Keep such a file to those statements only, because a failure cannot be rolled back.
- `DROP TABLE/COLUMN/SCHEMA/DATABASE/TYPE`, `TRUNCATE` and `DELETE FROM` are blocked unless the file has `-- zc:allow-destructive` AND the environment sets `DB_ALLOW_DESTRUCTIVE_MIGRATIONS=true`. Take a backup first.
- Never edit an applied migration; add a new one.

## Tracking table

`care_schema_migrations` is reused (the name is kept for compatibility). Columns: `name` (primary key), `checksum` (SHA-256 of the LF-normalized file), `applied_at`, `version`, `duration_ms`, `baselined`. Rows are written in the same transaction as the migration, so a failed migration is never recorded. The runner rejects: a modified applied file, an applied migration whose file is missing, duplicate versions, and a pending file numbered below the latest applied version.

## Existing databases and baselining

A database built by earlier startup code plus a manual `migrate:care` has ledger rows with only three columns; `version` is backfilled from the file name. A database with no ledger row for a migration is baselined only if every object in that migration's manifest entry actually exists (`baselined = true`). If none exist the migration runs; if only some exist startup stops with a "partly present" error for manual reconciliation. A table name alone never counts as applied.

## Concurrency

Several backends may start together. One holds the lock and migrates; the others log `Another process is migrating the database. Waiting...`, then find nothing pending and verify. PostgreSQL releases the lock if the holder dies.

## Environment policy

| Variable | Default | Meaning |
| --- | --- | --- |
| `DB_AUTO_MIGRATE` | `true` | `verify` (or `false`) never changes the schema; startup fails if migrations are pending. Recommended for production deployments that apply migrations in a controlled step. |
| `DB_ALLOW_DESTRUCTIVE_MIGRATIONS` | unset | Needed in addition to the file header for destructive migrations. |
| `DB_MIGRATION_LOCK_TIMEOUT_MS_WAIT` | `120000` | How long to wait for another migrating process. |
| `DB_MIGRATION_LOCK_TIMEOUT_MS` | `15000` | `lock_timeout` inside a migration transaction. |

Only files inside the repository's `server/migrations/` directory are executed.

## Failure recovery

1. Read the `[Migration]` / `[Server]` lines; the message names the file and the category (for example "existing data conflicts with the change").
2. A failed transactional migration left nothing behind. Fix the data or add a corrective new migration (never edit an applied one), then restart.
3. A "partly present" or "modified after it was applied" error means the schema or history was changed outside the migration system; reconcile deliberately. Do not delete ledger rows to force a pass unless the schema is verified to match.
4. `npm run build && npm run migrate:care` still works as a diagnostic that runs the same initializer and exits.

## Production considerations

Back up before deploying a release that adds migrations; the runner never drops or truncates data but cannot undo a committed change. Back up and test against a restored copy first. Rotate any credential that was ever stored in a committed or shared `.env` file.

## Tests

`npm run test:db` (disposable PostgreSQL only): fresh start through the real `src/server.ts`, repeat starts, upgrade of an earlier schema with synthetic rows, baselining without a ledger, modified-history and partial-schema blocking, rollback and discovery, guards, four concurrent processes, and an unreachable database.
