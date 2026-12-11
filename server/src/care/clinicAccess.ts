import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import { CareError } from './core.js';

/** Columns shown in lists and the Clinic Overview. Binary files are never selected here. */
export const clinicList = `v.id,v.name,v.provider_type,v.registration,v.contact_person,v.mobile,v.email,v.city,v.state,v.pin,v.locality,v.district,
    v.active,v.verified_at,v.accepting_bookings,v.created_at,(v.image_file IS NOT NULL) AS has_image`;
export const clinicDetail = clinicList + `,v.description,v.designation,v.alt_mobile,v.website,v.address,v.country,v.latitude::float8 AS latitude,v.longitude::float8 AS longitude,
    v.operating_days,v.opening_time,v.closing_time,v.clinic_visit,v.supports_home_collection,v.operator_id,v.updated_at,(v.document_file IS NOT NULL) AS has_document`;

/** Loads one non-archived clinic inside the caller's authorized scope, or fails with 404. */
export async function ownClinic(db: PoolClient | typeof pool, id: number, admin: number | null, lock = false) {
    const {rows} = await db.query('SELECT '+clinicDetail+` FROM care_providers v WHERE v.id=$1 AND ($2::integer IS NULL OR v.operator_id=$2) AND v.archived_at IS NULL${lock?' FOR UPDATE':''}`,[id,admin]);
    if (!rows[0]) throw new CareError(404,'Medical center not found.');
    return rows[0];
}


/** Spreadsheet applications run cells that start with these characters as formulas. */
export const formulaSafe = (value: string) => /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
