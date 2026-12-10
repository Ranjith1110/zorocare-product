import { Router } from 'express';
import pool from '../config/db.js';
import { endpoint, respond, scopedAdminId } from './core.js';
import { nriRequestFrom, nriVisible } from './nri.js';
import { requestFrom, requestVisible } from './partners.js';
import { partnerServices, requestServices } from './partnerRules.js';

export const catalog = Router();

/** Entity types in `care_events`, grouped by the catalog service they belong to. */
const eventServices: Record<string, string[]> = {
    'Instant Doctor Consultation': ['doctor', 'consultation', 'prescription'],
    'Order Medicine': ['store', 'inventory', 'order'],
    'Health Checkup Booking': ['health_provider', 'health_package', 'health_booking', 'health_sponsorship'],
    'NRI Services': ['nri_package', 'nri_request'],
};
const partnerServiceNames: Record<string, string> = {
    ambulance: 'Ambulance Services', dental: 'Dental Care Services', eye: 'Eye Care Services', optical: 'Optical Services',
};

/**
 * Real figures for the Service Catalog hub, from the same tables the service screens use.
 * Admins see their own scope, Super Admin sees all. Archived records are excluded from active counts
 * but historical activity is still counted.
 */
catalog.get('/', endpoint(async (req, res) => {
    const admin = scopedAdminId(req.user);
    const { rows } = await pool.query(`
        WITH d AS (SELECT * FROM care_doctors WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)),
        s AS (SELECT * FROM care_stores WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)),
        v AS (SELECT * FROM care_providers WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)),
        p AS (SELECT * FROM care_health_packages WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)),
        pr AS (SELECT * FROM care_programs WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)),
        consultations AS (SELECT c.requested_at AS at FROM care_consultations c JOIN care_doctors dd ON dd.id=c.doctor_id WHERE ($1::integer IS NULL OR dd.operator_id=$1)),
        orders AS (SELECT o.created_at AS at,o.total*100 AS paise,o.status FROM care_orders o JOIN care_stores ss ON ss.id=o.store_id WHERE ($1::integer IS NULL OR ss.operator_id=$1)),
        bookings AS (SELECT b.created_at AS at,b.charged_paise AS paise,b.status FROM care_health_bookings b JOIN care_health_packages pp ON pp.id=b.package_id WHERE ($1::integer IS NULL OR pp.operator_id=$1)),
        enrollments AS (SELECT e.enrolled_at AS at,e.service,e.status,e.user_id FROM care_program_enrollments e JOIN care_programs q ON q.id=e.program_id WHERE ($1::integer IS NULL OR q.operator_id=$1)),
        activity AS (SELECT at FROM consultations UNION ALL SELECT at FROM orders UNION ALL SELECT at FROM bookings UNION ALL SELECT at FROM enrollments)
        SELECT
            (SELECT count(*)::integer FROM d WHERE active) AS active_doctors,
            (SELECT count(*)::integer FROM consultations) AS consultations,
            (SELECT count(*)::integer FROM s) AS stores, (SELECT count(*)::integer FROM s WHERE active) AS active_stores,
            (SELECT count(*)::integer FROM orders) AS orders,
            (SELECT count(*)::integer FROM v) AS providers, (SELECT count(*)::integer FROM v WHERE active) AS active_providers,
            (SELECT count(*)::integer FROM p WHERE active) AS active_packages,
            (SELECT count(*)::integer FROM bookings) AS bookings,
            (SELECT count(*)::integer FROM pr WHERE service='care' AND active) AS care_programs,
            (SELECT count(*)::integer FROM pr WHERE service='wellness' AND active) AS wellness_programs,
            (SELECT count(DISTINCT user_id)::integer FROM enrollments WHERE service='care' AND status='active') AS care_enrolled,
            (SELECT count(DISTINCT user_id)::integer FROM enrollments WHERE service='wellness' AND status='active') AS wellness_enrolled,
            (SELECT count(*)::integer FROM activity WHERE at>=date_trunc('month',now())) AS transactions,
            (SELECT count(*)::integer FROM activity WHERE at>=date_trunc('month',now())-interval '1 month' AND at<date_trunc('month',now())) AS previous_transactions,
            COALESCE((SELECT sum(paise) FROM (SELECT paise,at,status FROM orders UNION ALL SELECT paise,at,status FROM bookings) x
                WHERE at>=date_trunc('month',now()) AND status<>'cancelled'),0)::bigint AS booked_paise`, [admin]);
    // Ambulance, NRI, Dental, Eye Care and Optical: every figure is counted from the same tables the service screens read.
    const [partners, requests, nri, optical, moreActivity] = await Promise.all([
        pool.query(`SELECT service,count(*)::integer AS partners,count(*) FILTER (WHERE active)::integer AS active_partners FROM care_partners
            WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1) GROUP BY service`, [admin]),
        pool.query(`SELECT r.service,count(*)::integer AS requests,count(*) FILTER (WHERE r.status IN ('pending','assigned','confirmed','in_progress'))::integer AS open
            ${requestFrom} WHERE ${requestVisible} GROUP BY r.service`, [admin]),
        pool.query(`SELECT (SELECT count(*)::integer FROM care_nri_packages WHERE archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)) AS packages,
            (SELECT count(*)::integer FROM care_nri_packages WHERE archived_at IS NULL AND active AND ($1::integer IS NULL OR operator_id=$1)) AS active_packages,
            count(*)::integer AS leads,count(*) FILTER (WHERE r.lead_status IN ('new','contacted','in_progress'))::integer AS open_leads ${nriRequestFrom} WHERE ${nriVisible}`, [admin]),
        pool.query(`SELECT (SELECT count(*)::integer FROM care_lenses l JOIN care_partners p ON p.id=l.partner_id WHERE l.archived_at IS NULL AND p.archived_at IS NULL AND ($1::integer IS NULL OR p.operator_id=$1)) AS lenses,
            count(*)::integer AS orders,count(*) FILTER (WHERE o.status NOT IN ('completed','cancelled'))::integer AS open_orders
            FROM care_optical_orders o JOIN care_partners p ON p.id=o.partner_id WHERE ($1::integer IS NULL OR p.operator_id=$1)`, [admin]),
        pool.query(`WITH a AS (
                SELECT r.created_at AS at,0::bigint AS paise,r.status='cancelled' AS cancelled ${requestFrom} WHERE ${requestVisible}
                UNION ALL SELECT r.created_at,0,false ${nriRequestFrom} WHERE ${nriVisible}
                UNION ALL SELECT o.created_at,o.total_paise,o.status='cancelled' FROM care_optical_orders o JOIN care_partners p ON p.id=o.partner_id WHERE ($1::integer IS NULL OR p.operator_id=$1))
            SELECT count(*) FILTER (WHERE at>=date_trunc('month',now()))::integer AS transactions,
                count(*) FILTER (WHERE at>=date_trunc('month',now())-interval '1 month' AND at<date_trunc('month',now()))::integer AS previous_transactions,
                COALESCE(sum(paise) FILTER (WHERE at>=date_trunc('month',now()) AND NOT cancelled),0)::bigint AS booked_paise FROM a`, [admin]),
    ]);
    /** Every service always has a row, so an empty database yields zeros instead of missing keys. */
    const byService = <T extends { service: string }>(list: T[], services: readonly string[], empty: Omit<T,'service'>) =>
        Object.fromEntries(services.map(name => [name, list.find(row => row.service === name) ?? { service: name, ...empty }]));
    const services = {
        partners: byService(partners.rows, partnerServices, { partners: 0, active_partners: 0 }), requests: byService(requests.rows, requestServices, { requests: 0, open: 0 }), nri: nri.rows[0], optical: optical.rows[0],
    };
    const base = rows[0];
    base.transactions += moreActivity.rows[0].transactions;
    base.previous_transactions += moreActivity.rows[0].previous_transactions;
    base.booked_paise = Number(base.booked_paise) + Number(moreActivity.rows[0].booked_paise);
    const events = await pool.query(`SELECT entity_type,max(created_at) AS at FROM care_events GROUP BY entity_type`);
    const programEvents = await pool.query(`SELECT p.service,max(e.created_at) AS at FROM care_events e JOIN care_programs p ON p.id=e.entity_id
        WHERE e.entity_type='care_program' AND ($1::integer IS NULL OR p.operator_id=$1) GROUP BY p.service`, [admin]);
    const partnerEvents = await pool.query(`SELECT p.service,max(e.created_at) AS at FROM care_events e JOIN care_partners p ON p.id=e.entity_id
        WHERE e.entity_type='partner' AND ($1::integer IS NULL OR p.operator_id=$1) GROUP BY p.service`, [admin]);
    const requestEvents = await pool.query(`SELECT r.service,max(e.created_at) AS at FROM care_events e JOIN care_service_requests r ON r.id=e.entity_id
        WHERE e.entity_type='service_request' GROUP BY r.service`);
    const opticalEvents = await pool.query(`SELECT max(e.created_at) AS at FROM care_events e WHERE e.entity_type IN ('lens','optical_order')`);
    const latest = (types: string[]) => events.rows.filter((row: { entity_type: string }) => types.includes(row.entity_type))
        .reduce((found: Date | null, row: { at: Date }) => (!found || row.at > found ? row.at : found), null);
    const recent = [
        ...Object.entries(eventServices).map(([name, types]) => ({ name, at: latest(types) })),
        ...[...partnerEvents.rows, ...requestEvents.rows].map((row: { service: string; at: Date }) => ({ name: partnerServiceNames[row.service], at: row.at })),
        { name: 'Optical Services', at: opticalEvents.rows[0]?.at ?? null },
        ...programEvents.rows.map((row: { service: string; at: Date }) => ({ name: row.service === 'care' ? 'Care Programs' : 'Wellness Programs', at: row.at })),
    ].filter(item => item.at).sort((x, y) => Number(y.at) - Number(x.at));
    const seen = new Set<string>();
    const unique = recent.filter(item => !seen.has(item.name) && seen.add(item.name)).slice(0, 5);
    respond(res, { ...base, booked_paise: base.booked_paise, services, recent: unique });
}));
