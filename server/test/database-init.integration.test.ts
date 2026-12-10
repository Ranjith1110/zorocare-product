import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, copyFileSync, writeFileSync, readdirSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { test } from 'node:test';
import pg from 'pg';

const host = process.env.DB_HOST ?? '';
const disposableSocket = /^(\/private)?\/tmp\/zorocare-care-db\.[A-Za-z0-9]+\/socket$/;
if (process.env.CARE_TEST_RUN !== '1' || process.env.DATABASE_URL || !disposableSocket.test(host) || !disposableSocket.test(realpathSync(host)) ||
    process.env.DB_USER !== 'zoro_test' || process.env.DB_PORT !== '55432' || !/^zoro_care_test_[a-z0-9]+$/.test(process.env.DB_NAME ?? '')) {
    throw new Error('Use a dedicated disposable Unix-socket database for database initialization tests.');
}
process.chdir(host);
process.env.DATABASE_URL = '';
process.env.JWT_SECRET = randomUUID() + randomUUID();
const { default: pool } = await import('../src/config/db.js');
const { initializeDatabase } = await import('../src/db/initialize.js');
const serverDir = new URL('..', import.meta.url).pathname;
const migrationsDir = join(serverDir, 'migrations');

const connection = (database: string) => ({ host, port: 55432, user: 'zoro_test', database });
const admin = new pg.Client(connection('postgres'));
await admin.connect();
const created: string[] = [];
const newDatabase = async () => {
    const name = 'zoro_care_test_' + randomBytes(5).toString('hex');
    await admin.query(`CREATE DATABASE ${name}`);
    created.push(name);
    return name;
};
const open = async (name: string) => { const c = new pg.Client(connection(name)); await c.connect(); return c; };

interface Boot { code: number | null; out: string; listening: boolean; stop: () => void }
const boot = (name: string, env: Record<string, string> = {}): Promise<Boot> => new Promise(resolve => {
    const port = String(20000 + Math.floor(Math.random() * 20000));
    const child = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
        cwd: serverDir, env: { ...process.env, ...env, DB_NAME: name, PORT: port, CARE_TEST_RUN: '1' },
    });
    let out = '';
    let settled = false;
    const finish = (listening: boolean, code: number | null) => {
        if (settled) return; settled = true;
        resolve({ code, out, listening, stop: () => child.kill('SIGTERM') });
    };
    const onData = (d: Buffer) => { out += d; if (out.includes('[Server] ZoroCare server started')) finish(true, null); };
    child.stdout.on('data', onData); child.stderr.on('data', onData);
    child.on('exit', code => finish(false, code));
    setTimeout(() => { child.kill('SIGKILL'); finish(false, null); }, 90000).unref();
});
const waitExit = (b: Boot) => new Promise<void>(r => { b.stop(); setTimeout(r, 300); });

const tables = async (c: pg.Client) => (await c.query(`SELECT count(*)::int n FROM information_schema.tables WHERE table_schema='public'`)).rows[0].n as number;
const ledger = async (c: pg.Client) => (await c.query(`SELECT name, version, baselined, duration_ms FROM care_schema_migrations ORDER BY version`)).rows;
const sqlFiles = readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

test('fresh database: npm run dev equivalent creates every table and starts listening', async () => {
    const name = await newDatabase();
    const b = await boot(name);
    try {
        assert.equal(b.listening, true, b.out);
        for (const line of ['[Database] Connecting', '[Migration] Applying 001_care_services.sql', '[Migration] Applying 003_health_programs.sql', 'Schema verification completed', '[Database] All required tables are ready.']) {
            assert.ok(b.out.includes(line), `missing log line: ${line}\n${b.out}`);
        }
        assert.ok(!/password|postgres(ql)?:\/\//i.test(b.out), 'log must not contain credentials');
    } finally { await waitExit(b); }
    const c = await open(name);
    try {
        const rows = await ledger(c);
        assert.deepEqual(rows.map(r => r.name), sqlFiles);
        assert.ok(rows.every(r => r.baselined === false && r.version > 0));
        assert.ok(await tables(c) >= 29);
        const settings = (await c.query(`SELECT to_regclass('public.care_health_bookings') t, to_regclass('public.admin_activities') a`)).rows[0];
        assert.ok(settings.t && settings.a);
    } finally { await c.end(); }
});

test('restart: second and third start change nothing', async () => {
    const name = await newDatabase();
    let b = await boot(name); assert.equal(b.listening, true, b.out); await waitExit(b);
    const c = await open(name);
    const before = { ledger: await ledger(c), tables: await tables(c) };
    await c.query(`INSERT INTO admin_activities(admin_name, action) VALUES ('synthetic', 'restart-check')`);
    for (let i = 0; i < 2; i++) {
        b = await boot(name); assert.equal(b.listening, true, b.out);
        assert.ok(b.out.includes('[Migration] No pending migrations.'), b.out);
        assert.ok(!b.out.includes('Applying'), b.out);
        await waitExit(b);
    }
    assert.deepEqual(await ledger(c), before.ledger);
    assert.equal(await tables(c), before.tables);
    assert.equal((await c.query(`SELECT count(*)::int n FROM admin_activities`)).rows[0].n, 1);
    await c.end();
});

test('upgrade: earlier schema with synthetic data keeps its rows and gains the new tables', async () => {
    const name = await newDatabase();
    const old = spawn(process.execPath, ['--import', 'tsx', 'test/support/oldSchema.ts'], { cwd: serverDir, env: { ...process.env, DB_NAME: name } });
    let oldOut = ''; old.stderr.on('data', d => { oldOut += d; });
    const [code] = await once(old, 'exit'); assert.equal(code, 0, oldOut);
    const c = await open(name);
    assert.equal((await c.query(`SELECT to_regclass('public.care_health_bookings') t`)).rows[0].t, null, 'precondition: old schema lacks 003');
    const snapshot = async () => JSON.stringify([(await c.query('SELECT * FROM admin_activities ORDER BY id')).rows, (await c.query('SELECT id,name,mobile,email,specialty,registration,active,created_at FROM care_doctors ORDER BY id')).rows]);
    const before = await snapshot();
    const b = await boot(name); await waitExit(b);
    assert.equal(b.listening, true, b.out);
    assert.ok(!b.out.includes('Applying 001') && !b.out.includes('Applying 002'), b.out);
    assert.ok(b.out.includes('Applying 003_health_programs.sql'), b.out);
    assert.equal(await snapshot(), before, 'existing records must be unchanged');
    const rows = await ledger(c);
    assert.deepEqual(rows.map(r => r.name), sqlFiles);
    assert.deepEqual(rows.map(r => r.version), sqlFiles.map((_, i) => i + 1), 'versions backfilled for old ledger rows');
    assert.ok(await c.query(`SELECT to_regclass('public.care_health_bookings') t`).then(r => r.rows[0].t));
    await c.end();
});

test('manual baseline: schema applied by hand with no ledger is baselined, not re-run', async () => {
    const name = await newDatabase();
    const first = await boot(name); assert.equal(first.listening, true, first.out); await waitExit(first);
    const c = await open(name);
    await c.query(`INSERT INTO admin_activities(admin_name, action) VALUES ('synthetic', 'baseline-check')`);
    await c.query('DROP TABLE care_schema_migrations');            // simulates a database built before the ledger existed
    const b = await boot(name);
    await waitExit(b);
    assert.equal(b.listening, true, b.out);
    assert.ok(b.out.includes('recorded as baseline'), b.out);
    assert.ok(!b.out.includes('Applying'), b.out);
    const rows = await ledger(c);
    assert.deepEqual(rows.map(r => r.name), sqlFiles);
    assert.ok(rows.every(r => r.baselined === true));
    assert.equal((await c.query(`SELECT count(*)::int n FROM admin_activities`)).rows[0].n, 1);
    await c.end();
});

test('modified applied migration is detected and the server does not start', async () => {
    const name = await newDatabase();
    const first = await boot(name); await waitExit(first);
    const c = await open(name);
    await c.query(`UPDATE care_schema_migrations SET checksum='deadbeef' WHERE name='002_booking_patient.sql'`);
    const b = await boot(name);
    assert.equal(b.listening, false);
    assert.equal(b.code, 1, b.out);
    assert.ok(b.out.includes('was modified after it was applied'), b.out);
    assert.ok(!/deadbeef/.test(b.out));
    await c.end();
});

test('partial schema blocks startup instead of being baselined', async () => {
    const name = await newDatabase();
    const first = await boot(name); await waitExit(first);
    const c = await open(name);
    await c.query('DROP TABLE care_schema_migrations');
    await c.query('ALTER TABLE care_health_bookings DROP COLUMN patient_name');
    const b = await boot(name);
    assert.equal(b.listening, false);
    assert.equal(b.code, 1, b.out);
    assert.ok(b.out.includes('only partly present') || b.out.includes('partial'), b.out);
    await c.end();
});

test('failed migration rolls back, is not recorded, and a retry after fixing succeeds', async () => {
    const name = process.env.DB_NAME!;
    await initializeDatabase();
    const dir = mkdtempSync(join(tmpdir(), 'zc-mig-'));
    for (const f of sqlFiles) copyFileSync(join(migrationsDir, f), join(dir, f));
    writeFileSync(join(dir, '900_broken_probe.sql'),
        `CREATE TABLE zc_probe_ok (id integer);\nINSERT INTO zc_probe_ok VALUES (1);\nCREATE TABLE zc_probe_fail (id integer, id integer);\n`);
    const c = await open(name);
    const before = await ledger(c);
    const mod = { initializeDatabase };
    await assert.rejects(() => mod.initializeDatabase({ dir: new URL(`file://${dir}/`) }), (error: unknown) => {
        assert.ok(error instanceof Error && /Migration 900_broken_probe.sql failed/.test(error.message), String(error));
        assert.ok(!/zc_probe/.test(error.message), 'error must not echo SQL');
        return true;
    });
    assert.equal((await c.query(`SELECT to_regclass('public.zc_probe_ok') t`)).rows[0].t, null, 'partial statements must be rolled back');
    assert.deepEqual(await ledger(c), before);
    assert.equal((await c.query(`SELECT pg_try_advisory_lock(64931847) ok`)).rows[0].ok, true, 'lock must be released');
    await c.query('SELECT pg_advisory_unlock(64931847)');
    // discovery of a fixed new file needs no registration
    writeFileSync(join(dir, '900_broken_probe.sql'), `CREATE TABLE zc_probe_ok (id integer);\nINSERT INTO zc_probe_ok VALUES (1);\n`);
    await mod.initializeDatabase({ dir: new URL(`file://${dir}/`) });
    assert.equal((await c.query(`SELECT count(*)::int n FROM zc_probe_ok`)).rows[0].n, 1);
    assert.equal((await ledger(c)).length, before.length + 1);
    await mod.initializeDatabase({ dir: new URL(`file://${dir}/`) });
    assert.equal((await c.query(`SELECT count(*)::int n FROM zc_probe_ok`)).rows[0].n, 1, 'must not re-run');
    rmSync(dir, { recursive: true, force: true });
    await c.end();
});

test('guards: destructive SQL, duplicate versions, out-of-order and verify-only policy', async () => {
    const name = process.env.DB_NAME!;
    await pool.query(`DELETE FROM care_schema_migrations WHERE version >= 4`);   // reset the probe state left by the previous test
    await pool.query('DROP TABLE IF EXISTS zc_probe_ok');
    await initializeDatabase();
    const mod = { initializeDatabase };
    const make = (files: Record<string, string>) => {
        const dir = mkdtempSync(join(tmpdir(), 'zc-guard-'));
        for (const f of sqlFiles) copyFileSync(join(migrationsDir, f), join(dir, f));
        for (const [f, sql] of Object.entries(files)) writeFileSync(join(dir, f), sql);
        return { dir: new URL(`file://${dir}/`), clean: () => rmSync(dir, { recursive: true, force: true }) };
    };
    const c = await open(process.env.DB_NAME!);
    let m = make({ '910_drop_things.sql': 'DROP TABLE care_stores;' });
    await assert.rejects(() => mod.initializeDatabase({ dir: m.dir }), /destructive/);
    await assert.rejects(() => mod.initializeDatabase({ dir: m.dir, allowDestructive: true }), /destructive/, 'env flag alone is not enough');
    assert.ok((await c.query(`SELECT to_regclass('public.care_stores') t`)).rows[0].t, 'table must survive'); m.clean();
    m = make({ '004_a.sql': 'SELECT 1;', '004_b.sql': 'SELECT 2;' });
    await assert.rejects(() => mod.initializeDatabase({ dir: m.dir }), /Duplicate migration version 4/); m.clean();
    m = make({ '920_ok_probe.sql': 'CREATE TABLE zc_order_probe (id integer);' });
    await mod.initializeDatabase({ dir: m.dir }); m.clean();
    m = make({ '920_ok_probe.sql': 'CREATE TABLE zc_order_probe (id integer);', '910_late.sql': 'SELECT 1;' });
    await assert.rejects(() => mod.initializeDatabase({ dir: m.dir }), /older than the latest applied/); m.clean();
    m = make({ '930_pending.sql': 'SELECT 1;', '920_ok_probe.sql': 'CREATE TABLE zc_order_probe (id integer);' });
    await assert.rejects(() => mod.initializeDatabase({ dir: m.dir, mode: 'verify' }), /DB_AUTO_MIGRATE=verify/); m.clean();
    m = make({});
    await assert.rejects(() => mod.initializeDatabase({ dir: m.dir }), /was applied to this database but its file is missing/); m.clean();
    await c.end();
});

test('concurrent start: four processes, one applies, the rest wait, nothing duplicated', async () => {
    const name = await newDatabase();
    const boots = await Promise.all([1, 2, 3, 4].map(() => boot(name)));
    try {
        for (const b of boots) assert.equal(b.listening, true, b.out);
        const appliers = boots.filter(b => b.out.includes('[Migration] Applying 001_care_services.sql'));
        assert.equal(appliers.length, 1, boots.map(b => b.out).join('\n----\n'));
        assert.ok(boots.filter(b => b !== appliers[0]).every(b => b.out.includes('No pending migrations') && !b.out.includes('Applying')));
    } finally { await Promise.all(boots.map(waitExit)); }
    const c = await open(name);
    assert.deepEqual((await ledger(c)).map(r => r.name), sqlFiles);
    await c.end();
});

test('unreachable database: sanitized message and exit code 1', async () => {
    const b = await boot('zoro_care_test_doesnotexist');
    assert.equal(b.listening, false);
    assert.equal(b.code, 1, b.out);
    assert.ok(b.out.includes('[Server] Startup aborted'), b.out);
    assert.ok(!b.out.includes(host), 'socket path should not be echoed');
});

test.after(async () => {
    for (const name of created) await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`).catch(() => undefined);
    await admin.end();
    await pool.end();
});
