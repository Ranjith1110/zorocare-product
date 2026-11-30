import { api } from '../lib/api';
import type { AccountRole, Session } from '../types/auth';

const loginPaths: Record<AccountRole, string> = {
    superadmin: '/api/auth/super-admin/login',
    admin: '/api/admin/auth/login',
    insurance: '/api/insurance/auth/login',
    corporate: '/api/corporate/auth/login',
    user: '/api/user/auth/login',
};

function readSession(value: unknown): Session {
    if (value && typeof value === 'object') {
        const data = value as Partial<Session>;
        if (typeof data.accountRole === 'string' && Object.hasOwn(loginPaths, data.accountRole) &&
            typeof data.expiresAt === 'number' && Number.isSafeInteger(data.expiresAt) && data.expiresAt > Math.floor(Date.now() / 1000) &&
            data.user && Number.isSafeInteger(data.user.id) && typeof data.user.name === 'string' &&
            typeof data.user.email === 'string' && typeof data.user.role === 'string') {
            const { accountRole, expiresAt, user } = data;
            return { accountRole, expiresAt, user };
        }
    }
    throw new Error('The server returned an invalid session.');
}

export async function signIn(role: AccountRole, email: string, password: string) {
    const result = await api<{ token?: unknown }>(loginPaths[role], {
        method: 'POST', body: { email, password }, authenticated: false,
    });
    if (typeof result.token !== 'string' || !result.token) throw new Error('The server returned an invalid session.');
    return { ...readSession(result), token: result.token };
}

export async function getSession(signal?: AbortSignal) {
    const result = await api<{ data: unknown }>('/api/auth/session', { signal, notify: false });
    return readSession(result.data);
}
