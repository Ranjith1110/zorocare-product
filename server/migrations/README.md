# PostgreSQL baseline

Use `001_account_baseline.sql` with the existing six account and activity tables or an empty development database. It creates missing tables and applies the same missing member-column additions as the previous startup initializer. It keeps existing rows and contains no destructive DDL. It does not reconcile manual changes to existing column types, defaults, constraints, or indexes.

1. Back up the target database. Confirm the host, database and schema with `psql`; rehearse on an isolated clone first.
2. Check for case-insensitive duplicate emails in each account table using `GROUP BY lower(email) HAVING count(*) > 1`. Resolve collisions with the account owner before rollout. Authentication fails closed on ambiguous email matches. New writes normalize email and rely on the existing per-table unique constraint for normalized email races.
3. Apply with a migration role from `server/` using `psql -v ON_ERROR_STOP=1 -f migrations/001_account_baseline.sql`. Supply connection settings using protected PostgreSQL client configuration. Use the same schema search path as the application. The file runs in one transaction and takes a transaction-level advisory lock.
4. Record the applied version in the deployment log. Later numbered migrations should be applied in order. The baseline is idempotent for the supported schema. The runtime database role can be limited to application DML and sequence access.

The production server validates table presence at startup and performs no schema DDL. For local development, either run the migration or enable `DB_INITIALIZE=true` with discrete local connection settings. The optional local startup initializer and the Super Admin creation command read the same baseline and use its advisory lock. Set `DB_INITIALIZE=false` for ordinary startup after setup.

## Schema boundaries

- `super_admins` and `admins` hold platform credentials. `admins` also holds a display role, account status, a JSONB permissions object and last sign-in timestamp.
- `insurance_brokers` and `corporates` hold partner credentials, business details and permissions. Broker assignment and premium fields are text and do not enforce relationships.
- `platform_users` holds member credentials, an organization name and dependent metadata, with no foreign key to a tenant or dependent entity.
- `admin_activities` holds actor name, role label, action and timestamp. New actions include actor and target IDs in the existing text; historical entries are kept.
- Tenant ownership, dependent relationships, foreign keys, and stronger email constraints require a separately approved data model and existing-data review.
