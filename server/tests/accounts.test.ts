import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { ManagementDashboard } from '../src/types/dashboard.js';
import { accountInput, recordId } from '../src/validators/accounts.js';

test('account validation preserves case-normalized identity, optional updates and known permissions', () => {
    const row = accountInput('user', {
        name: 'Fixture Member', email: ' MEMBER@example.test ', phone: '555-0100', dependent_type: 'Self',
        status: 'Blocked', permissions: { viewDashboard: true },
    }, false);
    assert.equal(row.email, 'member@example.test');
    assert.equal(row.password, undefined);
    assert.deepEqual(row.permissions, { viewDashboard: true });
    assert.throws(() => recordId('2147483648'));
    assert.throws(() => recordId('-1'));
    assert.equal(recordId('12'), '12');
});

test('account validation rejects reserved assignments, invalid statuses and non-image logos', () => {
    const base = { name: 'Fixture Account', email: 'account@example.test', password: 'fixture-password' };
    assert.throws(() => accountInput('admin', { ...base, role: 'superadmin' }, true));
    assert.throws(() => accountInput('corporate', { ...base, role: 'admin' }, true));
    assert.throws(() => accountInput('corporate', { ...base, status: 'unknown' }, true));
    assert.throws(() => accountInput('corporate', { ...base, permissions: { manageCorporate: true } }, true));
    assert.throws(() => accountInput('corporate', { ...base, logo_url: 'data:image/png;base64,dGVzdA==' }, true));
    assert.throws(() => accountInput('corporate', { ...base, password: 'ét'.repeat(30) }, true));
});

const socketDirectory = process.env.ZOROCARE_TEST_PG_SOCKET;
const testPort = Number(process.env.ZOROCARE_TEST_PG_PORT ?? '55469');
const fixturePassword = 'fixture-password-01';
const jwtSecret = 'isolated-test-key-not-used-outside-this-suite';

test('isolated PostgreSQL API integration', { skip: !socketDirectory }, async t => {
    assert.ok(socketDirectory);
    const path = await realpath(socketDirectory);
    assert.match(path, /^\/(?:private\/)?tmp\/zorocare-phase1\.[A-Za-z0-9]+$/);
    assert.equal((await stat(path)).mode & 0o077, 0, 'test socket directory must be private');
    Object.assign(process.env, {
        NODE_ENV: 'test', DB_HOST: path, DB_PORT: String(testPort), DB_NAME: 'zorocare_phase1_test',
        DB_USER: 'zorocare_test', DB_PASSWORD: '', DATABASE_URL: '', DB_SSL: 'false',
        JWT_SECRET: jwtSecret, TRUST_PROXY: '', FRONTEND_URL: 'http://127.0.0.1:4179',
    });

    const { createApp } = await import('../src/app.js');
    const { default: pool } = await import('../src/config/db.js');
    t.after(() => pool.end());
    const migration = await readFile(new URL('../migrations/001_account_baseline.sql', import.meta.url), 'utf8');
    await pool.query(migration);

    await t.test('dashboard aggregates report real zeros before accounts are populated', async () => {
        const { loadDashboard } = await import('../src/services/dashboardService.js');
        const empty = await pool.query<{ empty: boolean }>(`
            SELECT NOT EXISTS (SELECT 1 FROM admins)
                AND NOT EXISTS (SELECT 1 FROM insurance_brokers)
                AND NOT EXISTS (SELECT 1 FROM corporates)
                AND NOT EXISTS (SELECT 1 FROM platform_users) AS empty
        `);
        const data = await loadDashboard({
            accountRole: 'superadmin',
            user: { id: 1, name: 'Fixture', email: 'root@example.test', role: 'Super Admin' },
            expiresAt: 0,
        }, 7) as ManagementDashboard;
        assert.equal(data.accounts.length, 4);
        assert.equal(data.trend.length, 7);
        if (empty.rows[0]?.empty) {
            assert.ok(data.accounts.every(account => account.total === 0 && account.active === 0 && account.inactive === 0));
            assert.ok(data.trend.every(day => day.count === 0));
            assert.deepEqual(data.memberTypes, []);
        }
    });

    const fixtures = [
        ['super_admins', 'root@example.test', 'Fixture Super Admin'],
        ['admins', 'admin@example.test', 'Fixture Platform Admin'],
        ['insurance_brokers', 'broker@example.test', 'Fixture Broker'],
        ['corporates', 'corp@example.test', 'Fixture Corporate'],
        ['corporates', 'other@example.test', 'Other Corporate'],
        ['platform_users', 'member@example.test', 'Fixture Member'],
    ] as const;
    const hash = await bcrypt.hash(fixturePassword, 10);
    for (const [table, email, name] of fixtures) {
        const fields = table === 'corporates' ? ", spoc_name, contact, location, employee_count" :
            table === 'platform_users' ? ', phone' : '';
        const values = table === 'corporates' ? ", 'Fixture Contact', '555-0100', 'Fixture City', '10'" :
            table === 'platform_users' ? ", '555-0100'" : '';
        await pool.query(
            'INSERT INTO ' + table + ' (name, email, password' + fields + ') VALUES ($1,$2,$3' + values +
            ') ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name, password=EXCLUDED.password',
            [name, email, hash],
        );
        if (table === 'super_admins') continue;
        const permissions = table === 'admins'
            ? { viewDashboard: true, manageInsurance: true, manageCorporate: true, manageUsers: true, onboardUsers: true }
            : { viewDashboard: true, sponsoredServices: true, wellnessServices: true };
        await pool.query('UPDATE ' + table + " SET status='Active', permissions=$1 WHERE email=$2", [JSON.stringify(permissions), email]);
    }
    const { initializeLocalSchema } = await import('../src/models/schemaModel.js');
    const before = await pool.query('SELECT id FROM corporates WHERE email=$1', ['corp@example.test']);
    await Promise.all([initializeLocalSchema(), pool.query(migration)]);
    const after = await pool.query('SELECT id FROM corporates WHERE email=$1', ['corp@example.test']);
    assert.deepEqual(after.rows, before.rows, 'applying baseline again preserves existing account IDs');

    const server = await new Promise<ReturnType<ReturnType<typeof createApp>['listen']>>((resolve, reject) => {
        const listener = createApp().listen(0, '127.0.0.1', () => resolve(listener));
        listener.on('error', reject);
    });
    t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const baseUrl = 'http://127.0.0.1:' + address.port;

    interface Payload {
        success?: boolean;
        token?: string;
        accountRole?: string;
        data?: { id?: number; user?: { name: string; email: string; permissions?: Record<string, boolean> } };
    }
    async function request(pathname: string, options: { method?: string; token?: string; body?: unknown } = {}) {
        const { method, token, body } = options;
        const response = await fetch(baseUrl + pathname, {
            method,
            headers: {
                ...(token ? { Authorization: 'Bearer ' + token } : {}),
                ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
            },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const raw = await response.text();
        assert.ok(!raw.includes(hash), 'response must not contain the fixture password hash');
        return { status: response.status, retryAfter: response.headers.get('retry-after'), body: JSON.parse(raw) as Payload, raw };
    }

    const roles = {
        superadmin: ['/api/auth/super-admin/login', 'root@example.test'],
        admin: ['/api/admin/auth/login', 'admin@example.test'],
        insurance: ['/api/insurance/auth/login', 'broker@example.test'],
        corporate: ['/api/corporate/auth/login', 'corp@example.test'],
        user: ['/api/user/auth/login', 'member@example.test'],
    } as const;
    const sessionPath = '/api/auth/session';
    const tokens = new Map<string, string>();

    await t.test('five valid login flows, identity, validation and current account status', async () => {
        assert.equal((await request('/health')).status, 200);
        const compressed = await fetch(baseUrl + roles.user[0], {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' },
            body: new Uint8Array(gzipSync(JSON.stringify({ email: roles.user[1], password: fixturePassword }))),
        });
        assert.equal(compressed.status, 415);
        for (const [role, [pathname, email]] of Object.entries(roles)) {
            const result = await request(pathname, { method: 'POST', body: { email, password: fixturePassword } });
            assert.equal(result.status, 200, result.raw);
            assert.equal(result.body.accountRole, role);
            assert.ok(result.body.token);
            tokens.set(role, result.body.token);
            const session = await request(sessionPath, { token: result.body.token });
            assert.equal(session.status, 200);
            assert.equal(session.body.data?.user?.email, email);
        }
        assert.equal((await request(roles.user[0], { method: 'POST', body: { email: roles.user[1], password: 'incorrect' } })).status, 401);
        assert.equal((await request(roles.user[0], { method: 'POST', body: { email: [] } })).status, 400);
        assert.equal((await request(sessionPath)).status, 401);
        assert.equal((await request(sessionPath, { token: 'invalid' })).status, 401);
        const expired = jwt.sign({ accountRole: 'user' }, jwtSecret, {
            algorithm: 'HS256', issuer: 'zorocare-api', audience: 'zorocare-portal', subject: '1', expiresIn: -1,
        });
        assert.equal((await request(sessionPath, { token: expired })).status, 401);
        await pool.query("UPDATE platform_users SET status='Blocked' WHERE email=$1", [roles.user[1]]);
        try {
            const inactive = await request(roles.user[0], { method: 'POST', body: { email: roles.user[1], password: fixturePassword } });
            assert.equal(inactive.status, 403);
            assert.equal((await request(sessionPath, { token: tokens.get('user') })).status, 403);
        } finally {
            await pool.query("UPDATE platform_users SET status='Active' WHERE email=$1", [roles.user[1]]);
        }
    });

    await t.test('authorization, scoped profiles, validated assignments and audited writes', async () => {
        const root = tokens.get('superadmin');
        const admin = tokens.get('admin');
        const corporate = tokens.get('corporate');
        const collections = '/api/superadmin/';
        const adminList = collections + 'admins';
        const corporateList = collections + 'corporates';
        assert.equal((await request(adminList, { token: root })).status, 200);
        assert.equal((await request(adminList, { token: admin })).status, 403);
        assert.equal((await request(adminList + '/activities', { token: admin })).status, 403);
        const profile = await request(sessionPath, { token: corporate });
        assert.equal(profile.body.data?.user?.email, roles.corporate[1]);
        assert.ok(!profile.raw.includes('other@example.test'));
        assert.equal((await request(sessionPath + '/2', { token: corporate })).status, 404);
        const queryProfile = await request(sessionPath + '?id=2', { token: corporate });
        assert.equal(queryProfile.body.data?.user?.email, roles.corporate[1]);
        for (const role of ['corporate', 'insurance', 'user']) {
            const token = tokens.get(role);
            assert.equal((await request(corporateList, { token })).status, 403);
            for (const method of ['POST', 'PUT', 'DELETE']) {
                const path = method === 'POST' ? corporateList : corporateList + '/1';
                assert.equal((await request(path, { method, token })).status, 403);
            }
        }
        assert.equal((await request(corporateList, { token: admin })).status, 200);
        await pool.query("UPDATE admins SET permissions=permissions || '{\"manageCorporate\":false}'::jsonb WHERE email=$1", [roles.admin[1]]);
        try {
            assert.equal((await request(corporateList, { token: admin })).status, 403);
            const refreshed = await request(sessionPath, { token: admin });
            assert.equal(refreshed.body.data?.user?.permissions?.manageCorporate, false);
        } finally {
            await pool.query("UPDATE admins SET permissions=permissions || '{\"manageCorporate\":true}'::jsonb WHERE email=$1", [roles.admin[1]]);
        }
        const generatedEmail = 'fixture-' + randomUUID() + '@example.test';
        const payload = { name: 'Disposable Member', email: generatedEmail, phone: '555-0100', dependent_type: 'Self',
            password: fixturePassword, status: 'Active', permissions: { viewDashboard: true } };
        const memberList = collections + 'users';
        const bad = await request(memberList, { method: 'POST', token: admin, body: { ...payload, permissions: { manageUsers: true } } });
        assert.equal(bad.status, 400);
        const escalation = await request(adminList, { method: 'POST', token: root, body: { ...payload, role: 'superadmin' } });
        assert.equal(escalation.status, 400);
        await pool.query("UPDATE admins SET permissions=permissions || '{\"onboardUsers\":false}'::jsonb WHERE email=$1", [roles.admin[1]]);
        try {
            assert.equal((await request(memberList, { method: 'POST', token: admin, body: payload })).status, 403);
        } finally {
            await pool.query("UPDATE admins SET permissions=permissions || '{\"onboardUsers\":true}'::jsonb WHERE email=$1", [roles.admin[1]]);
        }
        const created = await request(memberList, { method: 'POST', token: admin, body: payload });
        assert.equal(created.status, 201, created.raw);
        const id = created.body.data?.id;
        assert.ok(id);
        const duplicate = await request(memberList, { method: 'POST', token: admin, body: payload });
        assert.equal(duplicate.status, 409);
        const path = memberList + '/' + id;
        const signedIn = await request(roles.user[0], { method: 'POST', body: { email: generatedEmail, password: fixturePassword } });
        assert.equal(signedIn.status, 200);
        const { password: _password, ...withoutPassword } = payload;
        assert.equal((await request(path, { method: 'PUT', token: admin, body: { ...withoutPassword, name: 'Updated Fixture' } })).status, 200);
        assert.equal((await request(path, { method: 'DELETE', token: admin })).status, 200);
        assert.equal((await request(path, { method: 'DELETE', token: admin })).status, 404);
        assert.equal((await request(sessionPath, { token: signedIn.body.token })).status, 401);
        const audit = await request(adminList + '/activities', { token: root });
        assert.equal(audit.status, 200);
        assert.match(audit.raw, /Fixture Platform Admin/);
        assert.ok(audit.raw.includes('Deleted User #' + id));
        assert.ok(!audit.raw.includes(generatedEmail));
    });

    await t.test('administrator, broker and corporate CRUD preserve logos and activity', async () => {
        const root = tokens.get('superadmin');
        const admin = tokens.get('admin');
        const logo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAwABSK+kcQAAAABJRU5ErkJggg==';
        const cases = [
            { collection: 'admins', token: root, fields: { role: 'Staff', phone: '555-0100' }, disabled: 'Inactive' },
            { collection: 'insurance-brokers', token: admin, fields: { spoc_name: 'Contact', logo_url: logo }, disabled: 'Blocked' },
            { collection: 'corporates', token: admin, fields: { spoc_name: 'Contact', logo_url: logo }, disabled: 'Blocked' },
        ];
        for (const fixture of cases) {
            const base = '/api/superadmin/' + fixture.collection;
            const body = {
                ...fixture.fields,
                name: 'Disposable Account', email: randomUUID() + '@example.test', password: fixturePassword,
                status: 'Active', permissions: { viewDashboard: true },
            };
            const created = await request(base, { method: 'POST', token: fixture.token, body });
            assert.equal(created.status, 201, created.raw);
            const id = created.body.data?.id;
            assert.ok(id);
            const { password: _password, logo_url: _logo, ...fields } = body;
            const updated = await request(base + '/' + id, {
                method: 'PUT', token: fixture.token, body: { ...fields, status: fixture.disabled },
            });
            assert.equal(updated.status, 200, updated.raw);
            const listed = await request(base, { token: fixture.token });
            assert.equal(listed.status, 200);
            assert.match(listed.raw, new RegExp(body.email.replaceAll('.', '\\.')));
            if (fixture.fields.logo_url) assert.ok(listed.raw.includes(logo));
            assert.equal((await request(base + '/' + id, { method: 'DELETE', token: fixture.token })).status, 200);
        }
    });

    await t.test('dashboard UTC windows and aggregates reflect the authorized current records', async () => {
        const root = tokens.get('superadmin');
        const dashboard = '/api/dashboard';
        assert.equal((await request(dashboard)).status, 401);
        assert.equal((await request(dashboard, { token: 'invalid' })).status, 401);
        for (const query of ['?days=0', '?days=7&days=30', '?days=7x', '?role=superadmin']) {
            assert.equal((await request(dashboard + query, { token: root })).status, 400);
        }
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        const sevenStart = new Date(today);
        sevenStart.setUTCDate(sevenStart.getUTCDate() - 6);
        const beforeStart = new Date(sevenStart.getTime() - 1);
        const tomorrow = new Date(today);
        tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
        await pool.query('UPDATE corporates SET created_at=$1, employee_count=$2 WHERE email=$3',
            [sevenStart, '77', roles.corporate[1]]);
        await pool.query("UPDATE corporates SET created_at=$1, employee_count=$2, status='Blocked' WHERE email=$3",
            [beforeStart, '999', 'other@example.test']);

        const getReport = async (days: 7 | 30) => {
            const response = await request(dashboard + '?days=' + days, { token: root });
            assert.equal(response.status, 200, response.raw);
            assert.doesNotMatch(response.raw, /example\.test|password|actor #/i);
            return (JSON.parse(response.raw) as { data: ManagementDashboard }).data;
        };
        const short = await getReport(7);
        const long = await getReport(30);
        assert.deepEqual(short.period, { days: 7, from: sevenStart.toISOString().slice(0, 10),
            until: tomorrow.toISOString().slice(0, 10), timezone: 'UTC' });
        assert.equal(short.trend.length, 7);
        assert.equal(long.trend.length, 30);
        assert.equal(short.trend[0].date, short.period.from);
        assert.equal(short.trend.at(-1)?.date, today.toISOString().slice(0, 10));
        for (const report of [short, long]) {
            assert.equal(report.trend.reduce((sum, day) => sum + day.count, 0),
                report.accounts.reduce((sum, account) => sum + account.registrations, 0));
        }
        const expectedCorporate = await pool.query<{ total: number; active: number; inactive: number }>(`
            SELECT count(*)::int AS total, count(*) FILTER (WHERE status='Active')::int AS active,
                count(*) FILTER (WHERE status IN ('Inactive', 'Blocked'))::int AS inactive FROM corporates
        `);
        const corporate = short.accounts.find(account => account.group === 'corporate');
        assert.ok(corporate);
        const { total, active, inactive } = corporate;
        assert.deepEqual({ total, active, inactive }, expectedCorporate.rows[0]);
        assert.equal(long.accounts.find(account => account.group === 'corporate')!.registrations, corporate.registrations + 1);
        await pool.query("UPDATE corporates SET created_at=$1 WHERE email='other@example.test'", [tomorrow]);
        assert.equal((await getReport(30)).accounts.find(account => account.group === 'corporate')!.registrations,
            corporate.registrations);
        await pool.query("UPDATE corporates SET created_at=$1 WHERE email='other@example.test'", [beforeStart]);
        assert.equal(long.memberTypes?.reduce((sum, row) => sum + row.count, 0),
            long.accounts.find(account => account.group === 'user')?.total);
        assert.ok(short.activities?.some(entry => entry.operation === 'Created' && entry.group === 'corporate'));
    });

    await t.test('dashboard denies restricted accounts and returns tenant data only for the verified principal', async () => {
        const dashboard = '/api/dashboard';
        const admin = tokens.get('admin');
        const root = tokens.get('superadmin');
        const original = await request('/api/auth/session', { token: admin });
        const originalPermissions = original.body.data?.user?.permissions;
        try {
            await pool.query('UPDATE admins SET permissions=$1 WHERE email=$2', [
                { viewDashboard: true, manageInsurance: true }, roles.admin[1],
            ]);
            const restricted = await request(dashboard, { token: admin });
            assert.equal(restricted.status, 200);
            const report = (JSON.parse(restricted.raw) as { data: ManagementDashboard }).data;
            assert.deepEqual(report.accounts.map(account => account.group), ['insurance']);
            assert.equal(report.memberTypes, undefined);
            assert.equal(report.activities, undefined);
            const platform = await request(dashboard, { token: root });
            const full = (JSON.parse(platform.raw) as { data: ManagementDashboard }).data;
            assert.deepEqual(report.trend.map(day => day.count).reduce((a, b) => a + b, 0),
                full.accounts.find(account => account.group === 'insurance')?.registrations);

            await pool.query('UPDATE admins SET permissions=$1 WHERE email=$2', [{ viewDashboard: true }, roles.admin[1]]);
            const noModules = await request(dashboard, { token: admin });
            const empty = (JSON.parse(noModules.raw) as { data: ManagementDashboard }).data;
            assert.deepEqual(empty.accounts, []);
            assert.deepEqual(empty.trend, []);
            await pool.query('UPDATE admins SET permissions=$1 WHERE email=$2', [{ manageInsurance: true }, roles.admin[1]]);
            assert.equal((await request(dashboard, { token: admin })).status, 403);
        } finally {
            await pool.query('UPDATE admins SET permissions=$1 WHERE email=$2', [originalPermissions, roles.admin[1]]);
        }
        for (const role of ['insurance', 'corporate', 'user']) {
            const token = tokens.get(role);
            const result = await request(dashboard, { token });
            assert.equal(result.status, 200);
            const data = JSON.parse(result.raw).data;
            assert.deepEqual(Object.keys(data).sort(), ['account', 'role']);
            assert.equal(data.role, role);
            assert.equal(data.account.status, 'Active');
            assert.deepEqual(Object.keys(data.account).sort(), role === 'corporate' ?
                ['recordedEmployeeCount', 'registeredAt', 'status'] : ['registeredAt', 'status']);
            if (role === 'corporate') assert.equal(data.account.recordedEmployeeCount, '77');
            assert.equal((await request(dashboard + '?accountId=2&tenantId=2', { token })).status, 400);
            assert.doesNotMatch(result.raw, /"recordedEmployeeCount":"999"|Other Corporate|example\.test/);
        }
        await pool.query("UPDATE platform_users SET status='Blocked' WHERE email=$1", [roles.user[1]]);
        try {
            assert.equal((await request(dashboard, { token: tokens.get('user') })).status, 403);
        } finally {
            await pool.query("UPDATE platform_users SET status='Active' WHERE email=$1", [roles.user[1]]);
        }
    });

    await t.test('member profiles and lab requests enforce ownership, availability, idempotency and scope', async () => {
        const base = '/api/member';
        const memberToken = tokens.get('user');
        const secondEmail = randomUUID() + '@example.test';
        const permissions = JSON.stringify({
            viewDashboard: true, dependent: true, healthcheckups: true, sponsoredServices: true, wellnessServices: true,
            smartRing: true, carePrograms: true, dental: true, eye: true, ambulance: true, subscription: true,
        });
        await pool.query('UPDATE platform_users SET permissions=$1 WHERE email=$2', [permissions, roles.user[1]]);
        await pool.query(`INSERT INTO platform_users (name, phone, email, password, status, permissions)
            VALUES ('Second Fixture Member', '555-0101', $1, $2, 'Active', $3)`, [secondEmail, hash, permissions]);
        const second = await request(roles.user[0], { method: 'POST', body: { email: secondEmail, password: fixturePassword } });
        assert.equal(second.status, 200);
        const secondToken = second.body.token;
        assert.ok(memberToken && secondToken);
        assert.equal((await request(base + '/history')).status, 401);
        assert.equal((await request(base + '/capabilities', { token: tokens.get('superadmin') })).status, 403);

        const guardian = {
            fullName: 'Fixture Child', relationship: 'child', birthDate: new Date().toISOString().slice(0, 10),
            gender: 'prefer_not_to_say', contact: '', guardianAttested: true,
        };
        const create = await request(base + '/dependents', { method: 'POST', token: memberToken, body: guardian });
        assert.equal(create.status, 201);
        const child = JSON.parse(create.raw).data;
        assert.equal(child.canBook, true);
        const adult = { ...guardian, fullName: 'Fixture Adult', relationship: 'parent', birthDate: '1980-01-01', guardianAttested: false };
        const adultResult = await request(base + '/dependents', { method: 'POST', token: memberToken, body: adult });
        assert.equal(adultResult.status, 201);
        const adultDependent = JSON.parse(adultResult.raw).data;
        assert.equal(adultDependent.canBook, false);
        assert.equal((await request(base + '/dependents', { method: 'POST', token: memberToken, body: { ...adult, guardianAttested: true } })).status, 400);
        assert.equal((await request(base + '/dependents', { method: 'POST', token: memberToken, body: { ...guardian, memberId: 2 } })).status, 400);
        const edited = await request(base + '/dependents/' + child.id, { method: 'PUT', token: memberToken, body: { ...guardian, contact: '555-0102' } });
        assert.equal(edited.status, 200);
        assert.equal(JSON.parse(edited.raw).data.contact, '555-0102');
        assert.equal((await request(base + '/dependents/' + child.id, { method: 'PUT', token: secondToken, body: guardian })).status, 404);
        assert.deepEqual(JSON.parse((await request(base + '/dependents', { token: secondToken })).raw).data, []);

        const input = {
            dependentId: child.id,
            collectionAddress: '42 Fixture Avenue',
            preferredDate: new Date(Date.now() + 86400_000).toISOString().slice(0, 10),
            preferredWindow: 'morning',
            requestKey: randomUUID(),
        };
        const postLab = (body: object, token = memberToken) => request(base + '/lab-requests', { method: 'POST', token, body });
        const configured = process.env.MEMBER_LAB_REQUESTS_ENABLED;
        try {
            process.env.MEMBER_LAB_REQUESTS_ENABLED = 'false';
            assert.equal((await postLab(input)).status, 503);
            process.env.MEMBER_LAB_REQUESTS_ENABLED = 'true';
            assert.equal((await postLab(input, secondToken)).status, 404);
            assert.equal((await postLab({ ...input, dependentId: adultDependent.id })).status, 404);
            assert.equal((await postLab({ ...input, preferredDate: '2026-02-30' })).status, 400);
            assert.equal((await postLab({ ...input, preferredWindow: '08:00' })).status, 400);
            assert.equal((await postLab({ ...input, amount: 0, paymentStatus: 'successful' })).status, 400);
            assert.equal((await postLab({ ...input, status: 'completed' })).status, 400);

            const results = await Promise.all([postLab(input), postLab(input)]);
            assert.deepEqual(results.map(result => result.status).sort(), [200, 201]);
            const booking = JSON.parse(results[0].raw).data;
            assert.match(booking.reference, /^[a-f0-9-]{36}$/);
            assert.equal(booking.reference, JSON.parse(results[1].raw).data.reference);
            assert.equal(booking.status, 'pending_confirmation');
            assert.equal(booking.paymentStatus, 'not_requested');
            assert.equal((await postLab({ ...input, requestKey: randomUUID() })).status, 409);
            assert.equal((await postLab({ ...input, collectionAddress: '18 Changes Street' })).status, 409);
            const self = await postLab({ ...input, dependentId: null, requestKey: randomUUID() });
            assert.equal(self.status, 201);
            assert.equal((await request(base + '/history/' + booking.reference, { token: secondToken })).status, 404);
            assert.equal((await request(base + '/history/' + booking.reference, { method: 'PUT', token: memberToken, body: { status: 'completed' } })).status, 404);
            assert.equal((await request(base + '/history/' + booking.reference, { token: memberToken })).status, 200);
            assert.equal((await request(base + '/reports?beneficiary=' + child.id, { token: secondToken })).status, 404);
            assert.equal((await request(base + '/reports?beneficiary=' + adultDependent.id, { token: memberToken })).status, 404);
            assert.equal(JSON.parse((await request(base + '/reports?beneficiary=' + child.id, { token: memberToken })).raw).data.availability, 'unavailable');
            assert.equal((await request(base + '/insurance?memberId=' + child.id, { token: memberToken })).status, 404);
            assert.equal((await request('/api/superadmin/insurance-brokers', { token: memberToken })).status, 403);

            const selected = await request(base + '/history?beneficiary=' + child.id + '&service=lab-tests&status=pending_confirmation', { token: memberToken });
            assert.equal(selected.status, 200);
            assert.equal(JSON.parse(selected.raw).data.items[0].reference, booking.reference);
            assert.doesNotMatch(selected.raw, /Fixture Avenue/);
            const completed = await request(base + '/history?beneficiary=' + child.id + '&status=completed', { token: memberToken });
            assert.deepEqual(JSON.parse(completed.raw).data.items, []);
            const search = await request(base + '/history/search', {
                method: 'POST', token: memberToken,
                body: { beneficiary: child.id, q: 'fixture avenue', from: new Date().toISOString().slice(0, 10) },
            });
            assert.equal(search.status, 200);
            assert.equal(JSON.parse(search.raw).data.items[0].reference, booking.reference);
            const reassign = await request(base + '/dependents/' + child.id, {
                method: 'PUT', token: memberToken, body: { ...guardian, fullName: 'Different Child' },
            });
            assert.equal(reassign.status, 409);
            const revokeGuardian = await request(base + '/dependents/' + child.id, {
                method: 'PUT', token: memberToken, body: { ...guardian, guardianAttested: false },
            });
            assert.equal(revokeGuardian.status, 200);
            assert.equal((await request(base + '/history/' + booking.reference, { token: memberToken })).status, 404);
            assert.equal((await request(base + '/history?beneficiary=' + child.id, { token: memberToken })).status, 404);
        } finally {
            if (configured === undefined) delete process.env.MEMBER_LAB_REQUESTS_ENABLED;
            else process.env.MEMBER_LAB_REQUESTS_ENABLED = configured;
        }
    });

    await t.test('published catalogue quotes and slots support one persistent, authorized booking request', async () => {
        const token = tokens.get('user');
        const offerId = randomUUID();
        const paidId = randomUUID();
        const hiddenId = randomUUID();
        const clinicId = randomUUID();
        const slotId = randomUUID();
        const paidSlot = randomUUID();
        const clinicSlot = randomUUID();
        await pool.query(`INSERT INTO member_offerings
            (id, service, option_label, title, description, provider, location, amount_minor, currency, booking_policy, published)
            VALUES ($1, 'teleconsultation', 'General Physician', 'Fixture primary care', 'Synthetic offering', 'Fixture Provider',
                'Video consultation', 25900, 'INR', 'request_only', true),
            ($2, 'teleconsultation', 'Cardiology', 'Fixture paid appointment', 'Synthetic offering', 'Fixture Provider',
                'Video consultation', 44900, 'INR', 'payment_required', true),
            ($3, 'teleconsultation', 'General Physician', 'Unpublished fixture', 'Synthetic offering', 'Fixture Provider',
                'Video consultation', 1000, 'INR', 'request_only', false),
            ($4, 'lab-tests', 'Clinic Visit', 'Fixture lab visit', 'Synthetic offering', 'Fixture Clinic',
                'Fixture City', 0, 'INR', 'request_only', true)`, [offerId, paidId, hiddenId, clinicId]);
        await pool.query(`INSERT INTO member_offering_slots (id, offering_id, starts_at, enabled)
            VALUES ($1, $2, now() + interval '10 days', true), ($3, $4, now() + interval '10 days', true),
                ($5, $6, now() + interval '11 days', true)`, [slotId, offerId, paidSlot, paidId, clinicSlot, clinicId]);
        const catalogue = '/api/member/offerings';
        const result = await request(catalogue + '?service=teleconsultation', { token });
        assert.equal(result.status, 200);
        assert.deepEqual(new Set(JSON.parse(result.raw).data.map((offer: { id: string }) => offer.id)), new Set([offerId, paidId]));
        assert.equal((await request(catalogue + '?service=health-insurance', { token })).status, 400);
        assert.equal((await request(catalogue + '/' + hiddenId + '/slots', { token })).status, 404);
        assert.equal(JSON.parse((await request(catalogue + '/' + offerId + '/slots', { token })).raw).data[0].id, slotId);
        const input = { offeringId: offerId, slotId, dependentId: null, expectedAmountMinor: 25900, requestKey: randomUUID() };
        const submit = (body: object) => request('/api/member/catalogue-requests', { token, method: 'POST', body });
        assert.equal((await submit({ ...input, expectedAmountMinor: 1 })).status, 409);
        assert.equal((await submit({ ...input, paid: true })).status, 400);
        assert.equal((await submit({ ...input, dependentId: randomUUID() })).status, 404);
        assert.equal((await submit({ ...input, slotId: paidSlot })).status, 409);
        assert.equal((await submit({ ...input, offeringId: paidId, slotId: paidSlot, expectedAmountMinor: 44900 })).status, 503);
        const concurrent = await Promise.all([submit(input), submit(input)]);
        assert.deepEqual(concurrent.map(record => record.status).sort(), [200, 201]);
        assert.equal((await submit({ ...input, requestKey: randomUUID() })).status, 409);
        const booking = JSON.parse(concurrent[0].raw).data;
        assert.equal(booking.reference, JSON.parse(concurrent[1].raw).data.reference);
        assert.equal(booking.status, 'pending_confirmation');
        assert.equal(booking.paymentStatus, 'not_requested');
        assert.equal(booking.amountMinor, 25900);
        assert.equal(JSON.parse((await request(catalogue + '/' + offerId + '/slots', { token })).raw).data.length, 0);
        await pool.query('UPDATE member_offerings SET published=false WHERE id=$1', [offerId]);
        assert.equal((await submit(input)).status, 200);
        const lab = await submit({ ...input, offeringId: clinicId, slotId: clinicSlot, expectedAmountMinor: 0, requestKey: randomUUID() });
        assert.equal(lab.status, 201);
        assert.equal(JSON.parse(lab.raw).data.mode, 'catalogue');
        const history = await request('/api/member/history?service=teleconsultation', { token });
        assert.equal(history.status, 200);
        assert.equal(JSON.parse(history.raw).data.items[0].offeringTitle, 'Fixture primary care');
        const summary = await request('/api/member/history/summary', { token });
        assert.equal(summary.status, 200);
        assert.ok(JSON.parse(summary.raw).data.pending_confirmation >= 2);
    });

    await t.test('login rate limit returns 429 and a retry interval', async () => {
        let last;
        for (let attempt = 0; attempt < 22; attempt++) {
            last = await request(roles.user[0], { method: 'POST', body: { email: 'fixture-limit@example.test' } });
            if (last.status === 429) break;
        }
        assert.equal(last?.status, 429);
        assert.ok(Number(last?.retryAfter) > 0);
    });
});
