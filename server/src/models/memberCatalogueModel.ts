import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { CatalogueService } from '../validators/memberCatalogue.js';

const columns = `o.id, o.service, o.option_label AS "optionLabel", o.title, o.description, o.provider, o.location,
    o.amount_minor AS "amountMinor", o.currency, o.booking_policy AS "bookingPolicy"`;

export interface Offering {
    id: string;
    service: CatalogueService;
    optionLabel: string;
    title: string;
    description: string;
    provider: string;
    location: string;
    amountMinor: number;
    currency: 'INR';
    bookingPolicy: 'request_only' | 'payment_required';
}

const unreserved = `NOT EXISTS (SELECT 1 FROM member_service_requests r WHERE r.slot_id = s.id
    AND r.status NOT IN ('cancelled', 'failed'))`;

export async function publishedOfferings(service: CatalogueService) {
    return (await pool.query<Offering>(`SELECT ${columns} FROM member_offerings o
        WHERE o.published AND o.service = $1 ORDER BY o.title, o.id LIMIT 100`, [service])).rows;
}

export async function availableSlots(offeringId: string, service: CatalogueService) {
    return (await pool.query<{ id: string; startsAt: Date }>(`SELECT s.id, s.starts_at AS "startsAt"
        FROM member_offering_slots s JOIN member_offerings o ON o.id = s.offering_id
        WHERE s.offering_id = $1 AND o.service = $2 AND o.published AND s.enabled AND s.starts_at > now()
        AND ${unreserved} ORDER BY s.starts_at, s.id LIMIT 90`, [offeringId, service])).rows;
}

export async function publishedOffering(client: PoolClient, offeringId: string) {
    return (await client.query<Offering>(`SELECT ${columns} FROM member_offerings o
        WHERE o.id = $1 AND o.published FOR SHARE`, [offeringId])).rows[0];
}

export async function lockFutureSlot(client: PoolClient, offeringId: string, slotId: string) {
    return (await client.query<{ id: string; startsAt: Date }>(`SELECT s.id, s.starts_at AS "startsAt"
        FROM member_offering_slots s WHERE s.id = $1 AND s.offering_id = $2
        AND s.enabled AND s.starts_at > clock_timestamp() FOR UPDATE`, [slotId, offeringId])).rows[0];
}

export async function offeringService(offeringId: string) {
    return (await pool.query<{ service: CatalogueService }>(`SELECT service FROM member_offerings
        WHERE id = $1 AND published`, [offeringId])).rows[0]?.service;
}
