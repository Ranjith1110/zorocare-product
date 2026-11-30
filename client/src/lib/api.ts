function apiUrl(path: string) {
    try {
        const base = new URL(import.meta.env.VITE_API_URL || 'http://localhost:5000', window.location.origin);
        if (['http:', 'https:'].includes(base.protocol) && !base.username && !base.password &&
            !base.search && !base.hash && (window.location.protocol !== 'https:' || base.protocol === 'https:')) {
            return new URL(base.pathname.replace(/\/$/, '') + path, base.origin);
        }
    } catch {
        // Invalid configuration is surfaced only to features that call the API.
    }
    throw new Error('The API base URL is not configured for this site.');
}

const tokenKey = 'zorocare.session.token';
export const authFailureEvent = 'zorocare:auth-failure';

export function getToken() {
    return sessionStorage.getItem(tokenKey);
}

export function setToken(token: string | null) {
    if (token) sessionStorage.setItem(tokenKey, token);
    else sessionStorage.removeItem(tokenKey);
}

export function clearLegacyAuth() {
    const legacyKeys = [
        'superadmin_auth', 'superadmin_token', 'superadmin_user',
        'admin_auth', 'admin_token', 'admin_user', 'admin_permissions',
        'insurance_auth', 'insurance_token', 'insurance_user', 'insurance_permissions',
        'corporate_auth', 'corporate_token', 'corporate_user', 'corporate_permissions',
        'user_auth', 'user_token', 'user_data', 'user_permissions',
    ];
    for (const storage of [sessionStorage, localStorage]) {
        for (const key of legacyKeys) storage.removeItem(key);
    }
}

export class ApiError extends Error {
    readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

interface ApiOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    authenticated?: boolean;
    signal?: AbortSignal;
    query?: Record<string, string>;
    notify?: boolean;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
    if (!/^\/api\/[a-z0-9/-]+$/.test(path)) throw new Error('Invalid API path.');
    const url = apiUrl(path);
    if (options.query) url.search = new URLSearchParams(options.query).toString();
    const token = options.authenticated === false ? null : getToken();
    const headers = new Headers({ Accept: 'application/json' });
    if (token) headers.set('Authorization', 'Bearer ' + token);
    if (options.body !== undefined) headers.set('Content-Type', 'application/json');

    let response: Response;
    try {
        response = await fetch(url, {
            method: options.method ?? 'GET',
            headers,
            body: options.body === undefined ? undefined : JSON.stringify(options.body),
            signal: options.signal,
            redirect: 'error',
            credentials: 'omit',
        });
    } catch (error) {
        if (options.signal?.aborted) throw error;
        throw new ApiError(0, 'Unable to reach the server. Please try again.');
    }
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) {
        if (token && options.notify !== false && [401, 403].includes(response.status)) {
            window.dispatchEvent(new CustomEvent(authFailureEvent, { detail: { token, status: response.status } }));
        }
        const message = result && typeof result === 'object' && 'message' in result && typeof result.message === 'string'
            ? result.message
            : response.status === 403 ? 'You do not have permission for this operation.' : 'The request failed.';
        throw new ApiError(response.status, message);
    }
    if (!result || typeof result !== 'object') throw new ApiError(response.status, 'The server returned an invalid response.');
    return result as T;
}
