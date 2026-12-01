import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { CatalogueBookingInput, CatalogueService } from '../validators/memberCatalogue.js';
import type { Offering } from './memberCatalogueModel.js';
import type { DependentInput, HistoryFilters, LabRequestInput } from '../validators/memberPortal.js';

const dependentColumns = `id, full_name AS "fullName", relationship, birth_date::text AS "birthDate", gender, contact,
    (guardian_attested_at IS NOT NULL) AS "guardianAttested",
    created_at AS "createdAt", updated_at AS "updatedAt"`;

type Dependent = Omit<DependentInput, 'guardianAttested'> & {
    id: string; guardianAttested: boolean; createdAt: Date; updatedAt: Date;
};

const requestColumns = `r.reference, r.dependent_id AS "dependentId", r.service, r.mode,
    r.preferred_date::text AS "preferredDate",
    r.preferred_window AS "preferredWindow", r.status, r.payment_status AS "paymentStatus",
    r.offering_id AS "offeringId", r.slot_id AS "slotId", r.scheduled_at AS "scheduledAt",
    r.offering_title AS "offeringTitle", r.provider, r.location, r.amount_minor AS "amountMinor", r.currency,
    r.created_at AS "createdAt", r.updated_at AS "updatedAt"`;

type ServiceRequest = {
    reference: string; dependentId: string | null; service: CatalogueService; mode: 'home-collection' | 'catalogue';
    status: string; paymentStatus: string; createdAt: Date; updatedAt: Date;
    preferredDate: string | null; preferredWindow: string | null; offeringId: string | null; slotId: string | null;
    scheduledAt: Date | null; offeringTitle: string | null; provider: string | null; location: string | null;
    amountMinor: number | null; currency: 'INR' | null;
};

export async function listDependents(memberId: number) {
    const result = await pool.query<Dependent>(`SELECT ${dependentColumns} FROM member_dependents
        WHERE member_id = $1 ORDER BY created_at, id`, [memberId]);
    return result.rows;
}

export async function getDependent(client: PoolClient, memberId: number, id: string, lock: 'share' | 'update') {
    const result = await client.query<Dependent>(`SELECT ${dependentColumns} FROM member_dependents
        WHERE member_id = $1 AND id = $2 ${lock === 'share' ? 'FOR SHARE' : 'FOR UPDATE'}`, [memberId, id]);
    return result.rows[0];
}

export async function saveDependent(client: PoolClient | typeof pool, memberId: number, input: DependentInput, id?: string) {
    const values = [memberId, input.fullName, input.relationship, input.birthDate, input.gender, input.contact, input.guardianAttested];
    const result = id
        ? await client.query<Dependent>(`UPDATE member_dependents SET full_name = $2::varchar, relationship = $3::text, birth_date = $4::date,
            gender = $5, contact = $6, guardian_attested_at = CASE WHEN $7 THEN
                CASE WHEN full_name = $2::varchar AND relationship = $3::text AND birth_date = $4::date THEN COALESCE(guardian_attested_at, now()) ELSE now() END
                ELSE NULL END, updated_at = now()
            WHERE member_id = $1 AND id = $8 RETURNING ${dependentColumns}`, [...values, id])
        : await client.query<Dependent>(`INSERT INTO member_dependents
            (member_id, full_name, relationship, birth_date, gender, contact, guardian_attested_at)
            VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7 THEN now() ELSE NULL END)
            RETURNING ${dependentColumns}`, values);
    return result.rows[0];
}

export async function dependentHasRequests(client: PoolClient, memberId: number, dependentId: string) {
    const result = await client.query<{ linked: boolean }>(`SELECT EXISTS (
        SELECT 1 FROM member_service_requests WHERE member_id = $1 AND dependent_id = $2
    ) AS linked`, [memberId, dependentId]);
    return result.rows[0].linked;
}

const requestDetailColumns = requestColumns + ', r.collection_address AS "collectionAddress"';
type ServiceRequestDetail = ServiceRequest & { collectionAddress: string | null };

export async function insertLabRequest(client: PoolClient, memberId: number, input: LabRequestInput) {
    const result = await client.query<ServiceRequestDetail>(`INSERT INTO member_service_requests AS r
        (member_id, dependent_id, service, mode, collection_address, preferred_date, preferred_window, request_key)
        VALUES ($1, $2, 'lab-tests', 'home-collection', $3, $4, $5, $6)
        ON CONFLICT DO NOTHING RETURNING ${requestDetailColumns}`,
    [memberId, input.dependentId, input.collectionAddress, input.preferredDate, input.preferredWindow, input.requestKey]);
    return result.rows[0];
}

export async function insertCatalogueRequest(client: PoolClient, memberId: number, input: CatalogueBookingInput,
    offer: Offering, startsAt: Date) {
    const result = await client.query<ServiceRequestDetail>(`INSERT INTO member_service_requests AS r
        (member_id, dependent_id, service, mode, offering_id, slot_id, scheduled_at, offering_title,
         provider, location, amount_minor, currency, request_key)
        VALUES ($1, $2, $3, 'catalogue', $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT DO NOTHING RETURNING ${requestDetailColumns}`,
    [memberId, input.dependentId, offer.service, offer.id, input.slotId, startsAt, offer.title,
        offer.provider, offer.location, offer.amountMinor, offer.currency, input.requestKey]);
    return result.rows[0];
}

export async function getRequestByKey(client: PoolClient, memberId: number, key: string) {
    const result = await client.query<ServiceRequestDetail>(`SELECT ${requestDetailColumns} FROM member_service_requests r
        WHERE r.member_id = $1 AND r.request_key = $2`, [memberId, key]);
    return result.rows[0];
}

export async function listRequests(client: PoolClient, memberId: number, filter: HistoryFilters) {
    const result = await client.query<ServiceRequest>(`SELECT ${requestColumns}
        FROM member_service_requests r WHERE r.member_id = $1 AND r.dependent_id IS NOT DISTINCT FROM $2::uuid
        AND ($3::text IS NULL OR r.status = $3) AND ($4::text IS NULL OR r.service = $4)
        AND ($5::date IS NULL OR r.created_at >= ($5::date::timestamp AT TIME ZONE 'UTC'))
        AND ($6::date IS NULL OR r.created_at < (($6::date + 1)::timestamp AT TIME ZONE 'UTC'))
        AND ($7::text IS NULL OR strpos(lower(concat_ws(' ', r.service, CASE WHEN r.mode = 'home-collection' THEN 'Book Lab Test Home Sample Collection' END,
            r.reference::text, r.collection_address, r.offering_title, r.provider, r.location)), lower($7)) > 0)
        ORDER BY r.created_at DESC, r.reference DESC LIMIT 21 OFFSET $8`,
    [memberId, filter.dependentId, filter.status, filter.service, filter.from, filter.to, filter.query, filter.offset]);
    return { items: result.rows.slice(0, 20), nextOffset: result.rows.length === 21 ? filter.offset + 20 : null };
}

export async function getRequest(client: PoolClient, memberId: number, reference: string) {
    const result = await client.query<ServiceRequestDetail>(`SELECT ${requestDetailColumns} FROM member_service_requests r
        WHERE r.member_id = $1 AND r.reference = $2`, [memberId, reference]);
    return result.rows[0];
}

export async function summarizeRequests(client: PoolClient, memberId: number, dependentId: string | null) {
    const result = await client.query<{ status: string; count: number }>(`SELECT status, count(*)::int AS count
        FROM member_service_requests WHERE member_id = $1 AND dependent_id IS NOT DISTINCT FROM $2::uuid
        GROUP BY status`, [memberId, dependentId]);
    return Object.fromEntries(result.rows.map(row => [row.status, row.count]));
}
