import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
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
