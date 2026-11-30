import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { jwtSecret } from '../config/env.js';
import { accountTables, activeStatus } from '../constants/access.js';
import { findAccountByEmail, findAccountById, updateAdminLastLogin } from '../models/authModel.js';
import type { AccountRole, Session } from '../types/auth.js';
import { HttpError } from '../utils/httpError.js';

const tokenOptions = { issuer: 'zorocare-api', audience: 'zorocare-portal' };
const defaultRoleNames = {
    superadmin: 'superadmin', admin: 'Admin', insurance: 'Insurance Broker', corporate: 'Corporate', user: 'User',
};
// Compare even for a missing account so lookups do not skip the bcrypt work.
const dummyHash = bcrypt.hash('unused-account-lookup', 10);

function serialize(role: AccountRole, row: NonNullable<Awaited<ReturnType<typeof findAccountById>>>, expiresAt: number): Session {
    const { id, name, email, permissions, spoc_name, logo_url, phone, type, organization } = row;
    return {
        accountRole: role,
        expiresAt,
        user: {
            id, name: name || defaultRoleNames[role], email, role: row.role || defaultRoleNames[role],
            ...(role !== 'superadmin' && { permissions: permissions ?? {} }),
            ...(role === 'insurance' || role === 'corporate' ? { spoc_name, logo_url } : {}),
            ...(role === 'user' && { phone, type, organization }),
        },
    };
}

function requireActive(role: AccountRole, status: string | undefined) {
    if (role !== 'superadmin' && status !== activeStatus) {
        throw new HttpError(403, 'This account is inactive. Please contact your administrator.');
    }
}

export async function signIn(role: AccountRole, email: string, password: string) {
    const row = await findAccountByEmail(role, email);
    const matches = await bcrypt.compare(password, row?.password ?? await dummyHash);
    if (!row?.password || !matches) throw new HttpError(401, 'Invalid email or password.');
    requireActive(role, row.status);
    if (role === 'admin') await updateAdminLastLogin(row.id);

    const expiresAt = Math.floor(Date.now() / 1000) + 86400;
    const token = jwt.sign({ accountRole: role, exp: expiresAt }, jwtSecret(), {
        ...tokenOptions, algorithm: 'HS256', subject: String(row.id),
    });
    return { ...serialize(role, row, expiresAt), token };
}

export async function verifySession(token: string): Promise<Session> {
    let payload: string | jwt.JwtPayload;
    try {
        payload = jwt.verify(token, jwtSecret(), { ...tokenOptions, algorithms: ['HS256'] });
    } catch {
        throw new HttpError(401, 'Invalid or expired session.');
    }
    if (typeof payload === 'string' || typeof payload.accountRole !== 'string' ||
        !Object.hasOwn(accountTables, payload.accountRole) || typeof payload.exp !== 'number' ||
        !payload.sub || !/^[1-9]\d{0,9}$/.test(payload.sub) || Number(payload.sub) > 2147483647) {
        throw new HttpError(401, 'Invalid session.');
    }
    const role = payload.accountRole as AccountRole;
    const row = await findAccountById(role, Number(payload.sub));
    if (!row) throw new HttpError(401, 'This account no longer exists.');
    requireActive(role, row.status);
    return serialize(role, row, payload.exp);
}
