// Test helper: builds the database as it was before automatic migrations existed
// (startup initializers + migrations 001 and 002, recorded in the original three-column ledger), plus synthetic rows.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pool from '../../src/config/db.js';
import { legacyInitializers } from '../../src/db/legacyInit.js';

if (process.env.CARE_TEST_RUN !== '1' || !/^zoro_care_test_[a-z0-9]+$/.test(process.env.DB_NAME ?? '')) throw new Error('Disposable test database required.');
for (const [, init] of legacyInitializers) await init();
await pool.query('CREATE TABLE care_schema_migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz DEFAULT now())');
for (const name of ['001_care_services.sql', '002_booking_patient.sql']) {
    const sql = readFileSync(fileURLToPath(new URL(`../../migrations/${name}`, import.meta.url)), 'utf8');
    await pool.query(sql);
    await pool.query('INSERT INTO care_schema_migrations(name, checksum) VALUES($1,$2)', [name, createHash('sha256').update(sql).digest('hex')]);
}
await pool.query(`INSERT INTO admin_activities(admin_name, action) VALUES ('synthetic-admin', 'synthetic-action')`);
await pool.query(`INSERT INTO care_doctors(name, mobile, email, specialty, registration) VALUES ('Synthetic Doctor', '9000000001', 'synthetic.doctor@example.test', 'General', 'SYN-0001')`);
await pool.end();
