import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import { dependentHasRequests, getDependent, getRequest, getRequestByKey, insertCatalogueRequest, insertLabRequest, listDependents, listRequests, saveDependent, summarizeRequests } from '../models/memberPortalModel.js';
import { availableSlots, lockFutureSlot, offeringService, publishedOffering, publishedOfferings } from '../models/memberCatalogueModel.js';
import { catalogueBookingInput, cataloguePermissions, catalogueService, type CatalogueService } from '../validators/memberCatalogue.js';
import type { Session } from '../types/auth.js';
import { HttpError } from '../utils/httpError.js';
import { adultCutoff, dependentInput, historyFilters, id, labRequestInput } from '../validators/memberPortal.js';

function requirePermission(session: Session, permission: string) {
    if (session.user.permissions?.[permission] !== true) throw new HttpError(403, 'This service is unavailable for your account.');
}

async function transaction<T>(callback: (client: PoolClient) => Promise<T>) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

async function verifyBeneficiary(client: PoolClient, session: Session, dependentId: string | null) {
    if (dependentId === null) return;
    requirePermission(session, 'dependent');
    const dependent = await getDependent(client, session.user.id, dependentId, 'share');
    if (!dependent || !dependent.guardianAttested || dependent.birthDate <= adultCutoff()) {
        throw new HttpError(404, 'An authorized beneficiary could not be found.');
    }
}

export function labRequestAvailable(session: Session) {
    return session.user.permissions?.healthcheckups === true && process.env.MEMBER_LAB_REQUESTS_ENABLED === 'true';
}

export async function memberDependents(session: Session) {
    requirePermission(session, 'dependent');
    return (await listDependents(session.user.id)).map(dependent => ({
        ...dependent,
        canBook: dependent.guardianAttested && dependent.birthDate > adultCutoff(),
    }));
}

export async function updateDependent(session: Session, body: unknown, dependentId?: string) {
    requirePermission(session, 'dependent');
    const input = dependentInput(body);
    const memberId = session.user.id;
    const dependent = dependentId === undefined ? await saveDependent(pool, memberId, input) : await transaction(async client => {
        const dependentIdValue = id(dependentId);
        const existing = await getDependent(client, memberId, dependentIdValue, 'update');
        if (!existing) throw new HttpError(404, 'Dependent profile could not be found.');
        if ((input.fullName !== existing.fullName || input.birthDate !== existing.birthDate || input.relationship !== existing.relationship) &&
            await dependentHasRequests(client, memberId, dependentIdValue)) {
            throw new HttpError(409, 'Name, birth date and relationship require a verified correction once a request is linked.');
        }
        return saveDependent(client, memberId, input, dependentIdValue);
    });
    return { ...dependent, canBook: dependent.guardianAttested && dependent.birthDate > adultCutoff() };
}

export async function submitLabRequest(session: Session, body: unknown) {
    requirePermission(session, 'healthcheckups');
    if (!labRequestAvailable(session)) throw new HttpError(503, 'Home sample collection requests are currently unavailable.');
    const input = labRequestInput(body);
    return transaction(async client => {
        await verifyBeneficiary(client, session, input.dependentId);
        const request = await insertLabRequest(client, session.user.id, input);
        if (request) return { request, created: true };

        const replay = await getRequestByKey(client, session.user.id, input.requestKey);
        if (replay && replay.dependentId === input.dependentId && replay.preferredDate === input.preferredDate &&
            replay.preferredWindow === input.preferredWindow && replay.collectionAddress === input.collectionAddress) {
            return { request: replay, created: false };
        }
        throw new HttpError(409, 'A request already exists for this preference or submission. Check Service History before trying again.');
    });
}

function requireCatalogueAccess(session: Session, service: CatalogueService) {
    const permissions = cataloguePermissions[service];
    if (permissions.length && !permissions.some(permission => session.user.permissions?.[permission] === true)) {
        throw new HttpError(403, 'This service is unavailable for your account.');
    }
}

export function memberOfferings(session: Session, value: unknown) {
    const service = catalogueService(value);
    requireCatalogueAccess(session, service);
    return publishedOfferings(service);
}

export async function memberOfferingSlots(session: Session, value: string) {
    const offeringId = id(value);
    const service = await offeringService(offeringId);
    if (!service) throw new HttpError(404, 'This offering is unavailable.');
    requireCatalogueAccess(session, service);
    return availableSlots(offeringId, service);
}

export function submitCatalogueRequest(session: Session, value: unknown) {
    const input = catalogueBookingInput(value);
    return transaction(async client => {
        await verifyBeneficiary(client, session, input.dependentId);
        const memberId = session.user.id;
        const replay = async () => {
            const previous = await getRequestByKey(client, memberId, input.requestKey);
            if (!previous) return undefined;
            requireCatalogueAccess(session, previous.service);
            if (previous.mode !== 'catalogue' || previous.offeringId !== input.offeringId || previous.slotId !== input.slotId ||
                previous.dependentId !== input.dependentId || previous.amountMinor !== input.expectedAmountMinor) {
                throw new HttpError(409, 'This submission key belongs to a different request.');
            }
            return { request: previous, created: false };
        };
        const previous = await replay();
        if (previous) return previous;

        const offer = await publishedOffering(client, input.offeringId);
        if (!offer) throw new HttpError(404, 'This offering is unavailable.');
        requireCatalogueAccess(session, offer.service);
        if (offer.amountMinor !== input.expectedAmountMinor) throw new HttpError(409, 'The quoted price changed. Refresh the offering and review the new price.');
        if (offer.bookingPolicy === 'payment_required') throw new HttpError(503, 'Online payment is currently unavailable for this offering.');
        const slot = await lockFutureSlot(client, offer.id, input.slotId);
        if (!slot) throw new HttpError(409, 'This time is no longer available.');
        const request = await insertCatalogueRequest(client, memberId, input, offer, slot.startsAt);
        if (request) return { request, created: true };
        const concurrent = await replay();
        if (concurrent) return concurrent;
        throw new HttpError(409, 'This time is no longer available. Choose a different time.');
    });
}

export function memberHistory(session: Session, query: unknown) {
    const filter = historyFilters(query);
    return transaction(async client => {
        await verifyBeneficiary(client, session, filter.dependentId);
        return listRequests(client, session.user.id, filter);
    });
}

export function memberRequest(session: Session, reference: string) {
    const requestId = id(reference);
    return transaction(async client => {
        const request = await getRequest(client, session.user.id, requestId);
        if (!request) throw new HttpError(404, 'Service request could not be found.');
        await verifyBeneficiary(client, session, request.dependentId);
        return request;
    });
}

export function memberReports(session: Session, query: unknown) {
    const filter = historyFilters(query);
    return transaction(async client => {
        await verifyBeneficiary(client, session, filter.dependentId);
        return { availability: 'unavailable' as const };
    });
}

export function memberHistorySummary(session: Session, query: unknown) {
    const filter = historyFilters(query);
    return transaction(async client => {
        await verifyBeneficiary(client, session, filter.dependentId);
        return summarizeRequests(client, session.user.id, filter.dependentId);
    });
}
