import { activeStatus, adminRoles, assignablePermissions } from '../constants/access.js';
import type { AccountRole, Permissions } from '../types/auth.js';
import { HttpError } from '../utils/httpError.js';

type ManagedRole = Exclude<AccountRole, 'superadmin'>;
const logoBytes = 5 * 1024 * 1024;

export function objectBody(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Invalid request body.');
    return value as Record<string, unknown>;
}

function readText(value: unknown, label: string, max: number, required = false): string {
    if (value != null && typeof value !== 'string') throw new HttpError(400, label + ' must be text.');
    const result = typeof value === 'string' ? value.trim() : '';
    if ((required && !result) || result.length > max || result.includes('\0')) {
        throw new HttpError(400, 'Invalid ' + label + '.');
    }
    return result;
}

export function emailAddress(value: unknown): string {
    const email = readText(value, 'email address', 255, true).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
    return email;
}

export function passwordInput(value: unknown, minimum: number): string {
    if (typeof value !== 'string' || value.trim().length < minimum || Buffer.byteLength(value) > 72 ||
        value.includes('\0')) {
        throw new HttpError(400, 'Password must contain at least ' + minimum + ' characters and at most 72 UTF-8 bytes.');
    }
    return value;
}

export function recordId(value: unknown): string {
    if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2147483647) {
        throw new HttpError(400, 'Invalid record ID.');
    }
    return value;
}

function readPermissions(value: unknown, role: ManagedRole): Permissions | undefined {
    if (value === undefined) return undefined;
    const allowed: readonly string[] = assignablePermissions[role];
    const entries = Object.entries(objectBody(value));
    if (entries.some(([key, enabled]) => !allowed.includes(key) || typeof enabled !== 'boolean')) {
        throw new HttpError(400, 'One or more permissions are invalid for this account type.');
    }
    return Object.fromEntries(entries) as Permissions;
}

function readLogo(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') return '';
    if (typeof value !== 'string' || value.length > Math.ceil(logoBytes / 3) * 4 + 30) {
        throw new HttpError(400, 'Logo must be 5 MB or smaller.');
    }

    const match = /^data:image\/(png|jpeg|gif|webp|avif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
    if (!match) throw new HttpError(400, 'Use a PNG, JPEG, GIF, WebP or AVIF logo.');
    const [, type, encoded] = match;
    const bytes = Buffer.from(encoded, 'base64');
    const prefix = bytes.subarray(0, 12).toString('hex');
    const formatMatches =
        (type === 'png' && prefix.startsWith('89504e470d0a1a0a')) ||
        (type === 'jpeg' && prefix.startsWith('ffd8ff')) ||
        (type === 'gif' && /^47494638(37|39)61/.test(prefix)) ||
        (type === 'webp' && prefix.startsWith('52494646') && prefix.endsWith('57454250')) ||
        (type === 'avif' && /66747970617669(66|73)$/.test(prefix));
    if (!formatMatches || bytes.length > logoBytes || bytes.toString('base64') !== encoded) {
        throw new HttpError(400, 'Invalid logo image.');
    }
    return value;
}

export function accountInput(role: ManagedRole, raw: unknown, creating: boolean) {
    const body = objectBody(raw);
    const reserved = ['id', 'accountRole', 'actorId', 'broker_assigned', 'organization', 'type', 'dependents', 'premium'];
    if (reserved.some(key => Object.hasOwn(body, key)) || (role !== 'admin' && Object.hasOwn(body, 'role'))) {
        throw new HttpError(400, 'The request includes a restricted field.');
    }
    const text = (key: string, max: number, required = false) => readText(body[key], key, max, required);
    const status = body.status === undefined && creating ? activeStatus : text('status', 20, true);
    if (![activeStatus, role === 'admin' ? 'Inactive' : 'Blocked'].includes(status)) throw new HttpError(400, 'Invalid account status.');
    const password = creating || (body.password !== undefined && body.password !== '')
        ? passwordInput(body.password, 8)
        : undefined;
    const title = role === 'admin' ? text('role', 50, !creating) || 'Admin' : 'Admin';
    if (role === 'admin' && !(adminRoles as readonly string[]).includes(title)) {
        throw new HttpError(400, 'Select Admin, Staff, or Editor as the platform role.');
    }
    const employeeCount = role === 'corporate' ? text('employee_count', 50) || '0' : '0';
    const dependentType = role === 'user' ? text('dependent_type', 100, true) : 'Self';
    if (role === 'user' && !['Self', 'Mom', 'Dad', 'Spouse', 'Child', 'Other'].includes(dependentType)) {
        throw new HttpError(400, 'Invalid dependent type.');
    }

    return {
        name: text('name', role === 'admin' ? 100 : 255, true),
        email: emailAddress(body.email),
        status,
        password,
        role: title,
        permissions: readPermissions(body.permissions, role),
        phone: text('phone', role === 'admin' ? 20 : 50, role === 'user'),
        employee_id: text('employee_id', 100),
        dependent_type: dependentType,
        spoc_name: text('spoc_name', 255),
        contact: text('contact', 50),
        location: text('location', 255),
        pincode: text('pincode', 20),
        irdia_number: text('irdia_number', 100),
        employee_count: employeeCount,
        logo_url: role === 'corporate' || role === 'insurance' ? readLogo(body.logo_url) : undefined,
    };
}
