import { HttpError } from '../utils/httpError.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const relationships = ['child', 'spouse', 'parent', 'other'] as const;
const genders = ['female', 'male', 'nonbinary', 'self_described', 'prefer_not_to_say'] as const;
const windows = ['morning', 'afternoon', 'evening'] as const;

function fields(input: unknown, keys: string[]): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input) ||
        Object.keys(input).some(key => !keys.includes(key))) {
        throw new HttpError(400, 'Unexpected or invalid request fields.');
    }
    return input as Record<string, unknown>;
}

function string(input: unknown, min: number, max: number, message: string) {
    if (typeof input !== 'string' || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(input) ||
        input.trim().length < min || input.trim().length > max) {
        throw new HttpError(400, message);
    }
    return input.trim();
}

function choice<T extends string>(input: unknown, options: readonly T[], label: string): T {
    const match = options.find(option => option === input);
    if (match === undefined) throw new HttpError(400, 'Choose a valid ' + label + '.');
    return match;
}

export function id(input: unknown) {
    if (typeof input !== 'string' || !uuidPattern.test(input)) throw new HttpError(400, 'Invalid identifier.');
    return input.toLowerCase();
}

function date(input: unknown, label: string) {
    if (typeof input !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input)) {
        throw new HttpError(400, 'Enter a valid ' + label + '.');
    }
    const value = new Date(input + 'T00:00:00Z');
    if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== input || input < '1900-01-01') {
        throw new HttpError(400, 'Enter a valid ' + label + '.');
    }
    return input;
}

export function adultCutoff() {
    const today = new Date();
    today.setUTCFullYear(today.getUTCFullYear() - 18);
    return today.toISOString().slice(0, 10);
}

export function dependentInput(input: unknown) {
    const value = fields(input, ['fullName', 'relationship', 'birthDate', 'gender', 'contact', 'guardianAttested']);
    const birthDate = date(value.birthDate, 'date of birth');
    const relationship = choice(value.relationship, relationships, 'relationship');
    if (birthDate > new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'Date of birth must be today or earlier.');
    if (typeof value.guardianAttested !== 'boolean' || (value.guardianAttested &&
        (relationship !== 'child' || birthDate <= adultCutoff()))) {
        throw new HttpError(400, 'Guardian attestation is available for children under 18.');
    }
    return {
        fullName: string(value.fullName, 2, 120, 'Enter a full name between 2 and 120 characters.'),
        relationship,
        birthDate,
        gender: choice(value.gender, genders, 'gender'),
        contact: value.contact == null || value.contact === '' ? null : string(value.contact, 3, 160, 'Enter a valid contact.'),
        guardianAttested: value.guardianAttested,
    };
}

export function labRequestInput(input: unknown) {
    const value = fields(input, ['dependentId', 'preferredDate', 'preferredWindow', 'collectionAddress', 'requestKey']);
    const preferredDate = date(value.preferredDate, 'preferred date');
    if (preferredDate < new Date().toISOString().slice(0, 10)) throw new HttpError(400, 'Choose today or a future date.');
    return {
        dependentId: value.dependentId === null ? null : id(value.dependentId),
        preferredDate,
        preferredWindow: choice(value.preferredWindow, windows, 'time preference'),
        collectionAddress: string(value.collectionAddress, 8, 400, 'Enter the full sample collection address.'),
        requestKey: id(value.requestKey),
    };
}

export function historyFilters(input: unknown) {
    const value = fields(input, ['beneficiary', 'status', 'service', 'from', 'to', 'q', 'offset']);
    const from = value.from === undefined ? null : date(value.from, 'start date');
    const to = value.to === undefined ? null : date(value.to, 'end date');
    if (from && to && from > to) throw new HttpError(400, 'The end date must follow the start date.');
    if (value.offset !== undefined && (typeof value.offset !== 'string' || !/^\d{1,6}$/.test(value.offset))) {
        throw new HttpError(400, 'Invalid result offset.');
    }
    return {
        dependentId: value.beneficiary === undefined || value.beneficiary === 'self' ? null : id(value.beneficiary),
        status: value.status === undefined ? null : choice(value.status, ['pending_confirmation', 'confirmed', 'upcoming', 'ongoing', 'completed', 'cancelled', 'failed'], 'status'),
        service: value.service === undefined ? null : choice(value.service, ['teleconsultation', 'lab-tests', 'wellness', 'ambulance', 'care-programs', 'dental', 'eye-care', 'health-insurance', 'sponsored-services', 'smart-ring'], 'service'),
        from, to,
        query: value.q === undefined ? null : string(value.q, 0, 120, 'Search must be 120 characters or fewer.'),
        offset: Number(value.offset ?? 0),
    };
}

export type DependentInput = ReturnType<typeof dependentInput>;
export type LabRequestInput = ReturnType<typeof labRequestInput>;
export type HistoryFilters = ReturnType<typeof historyFilters>;
