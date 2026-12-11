import type { Request, Router } from 'express';
import type { PoolClient } from 'pg';
import { CareError, endpoint, event, respond, scopedAdminId, transaction } from './core.js';

type Kind = 'doctor' | 'store' | 'inventory' | 'health_provider' | 'health_package' | 'care_program' | 'partner' | 'lens' | 'nri_package';

interface Rule {
    label: string;
    table: string;
    /** SQL returning the locked record (id, name) for $1 = id, $2 = admin scope, $3 = extra key (store or service). */
    locate: string;
    /** Rows here mean the record has history, so it is archived rather than deleted. */
    history: string[];
    /** Rows here mean a live workflow depends on the record, so neither delete nor archive is allowed. */
    live: string;
    liveMessage: string;
    purge: string[];
    archive: string;
}

const rules: Record<Kind, Rule> = {
    doctor: {
        label: 'doctor', table: 'care_doctors',
        locate: 'SELECT id,name FROM care_doctors WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_consultations WHERE doctor_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_consultations WHERE doctor_id=$1 AND status IN ('pending','accepted','in_progress') LIMIT 1",
        liveMessage: 'This doctor has an active consultation. Resolve it first.',
        purge: ['DELETE FROM care_doctor_files WHERE doctor_id=$1', 'DELETE FROM care_doctors WHERE id=$1'],
        archive: 'UPDATE care_doctors SET active=false,available=false,activation_digest=NULL,session_version=session_version+1,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    store: {
        label: 'medical store', table: 'care_stores',
        locate: 'SELECT id,name FROM care_stores WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_orders WHERE store_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_orders WHERE store_id=$1 AND status NOT IN ('delivered','cancelled') LIMIT 1",
        liveMessage: 'This store has open medicine orders. Complete or cancel them first.',
        purge: ['DELETE FROM care_inventory WHERE store_id=$1', 'DELETE FROM care_stores WHERE id=$1'],
        archive: 'UPDATE care_stores SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    inventory: {
        label: 'medicine listing', table: 'care_inventory',
        locate: `SELECT i.id,i.name FROM care_inventory i JOIN care_stores s ON s.id=i.store_id
            WHERE i.id=$1 AND ($2::integer IS NULL OR s.operator_id=$2) AND i.store_id=$3::integer AND i.archived_at IS NULL FOR UPDATE OF i`,
        history: ['SELECT 1 FROM care_order_items WHERE inventory_id=$1 LIMIT 1'],
        live: `SELECT 1 FROM care_order_items l JOIN care_orders o ON o.id=l.order_id
            WHERE l.inventory_id=$1 AND o.status NOT IN ('delivered','cancelled') LIMIT 1`,
        liveMessage: 'This medicine is part of an open order. Complete or cancel the order first.',
        purge: ['DELETE FROM care_inventory WHERE id=$1'],
        archive: 'UPDATE care_inventory SET active=false,archived_at=now(),version=version+1,updated_at=clock_timestamp() WHERE id=$1',
    },
    health_provider: {
        label: 'provider', table: 'care_providers',
        locate: 'SELECT id,name FROM care_providers WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_health_bookings WHERE provider_id=$1 LIMIT 1', 'SELECT 1 FROM care_health_package_providers WHERE provider_id=$1 LIMIT 1',
            'SELECT 1 FROM care_clinic_employees WHERE provider_id=$1 LIMIT 1', 'SELECT 1 FROM care_clinic_reports WHERE provider_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_health_bookings WHERE provider_id=$1 AND status IN ('pending','confirmed') LIMIT 1",
        liveMessage: 'This provider has pending or confirmed bookings. Complete or cancel them first.',
        purge: ['DELETE FROM care_providers WHERE id=$1'],
        archive: 'UPDATE care_providers SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    health_package: {
        label: 'health package', table: 'care_health_packages',
        locate: 'SELECT id,name FROM care_health_packages WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_health_bookings WHERE package_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_health_bookings WHERE package_id=$1 AND status IN ('pending','confirmed') LIMIT 1",
        liveMessage: 'This package has pending or confirmed bookings. Complete or cancel them first.',
        purge: ['DELETE FROM care_health_package_parameters WHERE package_id=$1', 'DELETE FROM care_health_package_providers WHERE package_id=$1', 'DELETE FROM care_health_packages WHERE id=$1'],
        archive: 'UPDATE care_health_packages SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    care_program: {
        label: 'program', table: 'care_programs',
        locate: 'SELECT id,name FROM care_programs WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND service=$3 AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_program_enrollments WHERE program_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_program_enrollments WHERE program_id=$1 AND status='active' LIMIT 1",
        liveMessage: 'This program has active participants. They must complete or leave first.',
        purge: ['DELETE FROM care_programs WHERE id=$1'],
        archive: 'UPDATE care_programs SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    partner: {
        label: 'partner', table: 'care_partners',
        locate: 'SELECT id,name FROM care_partners WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND service=$3 AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_service_requests WHERE partner_id=$1 LIMIT 1', 'SELECT 1 FROM care_optical_orders WHERE partner_id=$1 LIMIT 1'],
        live: `SELECT 1 FROM care_service_requests WHERE partner_id=$1 AND status IN ('pending','assigned','confirmed','in_progress')
            UNION ALL SELECT 1 FROM care_optical_orders WHERE partner_id=$1 AND status NOT IN ('completed','cancelled') LIMIT 1`,
        liveMessage: 'This partner has open requests or orders. Complete or cancel them first.',
        purge: ['DELETE FROM care_lenses WHERE partner_id=$1', 'DELETE FROM care_partners WHERE id=$1'],
        archive: 'UPDATE care_partners SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    lens: {
        label: 'lens', table: 'care_lenses',
        locate: `SELECT l.id,l.name FROM care_lenses l JOIN care_partners p ON p.id=l.partner_id
            WHERE l.id=$1 AND ($2::integer IS NULL OR p.operator_id=$2) AND l.archived_at IS NULL FOR UPDATE OF l`,
        history: ['SELECT 1 FROM care_optical_orders WHERE lens_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_optical_orders WHERE lens_id=$1 AND status NOT IN ('completed','cancelled') LIMIT 1",
        liveMessage: 'This lens is part of an open order. Complete or cancel the order first.',
        purge: ['DELETE FROM care_lenses WHERE id=$1'],
        archive: 'UPDATE care_lenses SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
    nri_package: {
        label: 'NRI package', table: 'care_nri_packages',
        locate: 'SELECT id,name FROM care_nri_packages WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',
        history: ['SELECT 1 FROM care_nri_requests WHERE package_id=$1 LIMIT 1'],
        live: "SELECT 1 FROM care_nri_requests WHERE package_id=$1 AND lead_status IN ('new','contacted','in_progress') LIMIT 1",
        liveMessage: 'This package has open NRI requests. Close or convert them first.',
        purge: ['DELETE FROM care_nri_packages WHERE id=$1'],
        archive: 'UPDATE care_nri_packages SET active=false,archived_at=now(),updated_at=now() WHERE id=$1',
    },
};

export interface RemovalPlan {
    action: 'delete' | 'archive' | 'blocked';
    name: string;
    label: string;
    message: string;
}

async function plan(db: PoolClient, kind: Kind, id: number, admin: number | null, extra: string | number | null) {
    const rule = rules[kind];
    const { rows } = await db.query(rule.locate, rule.locate.includes('$3') ? [id, admin, extra] : [id, admin]);
    if (!rows[0]) throw new CareError(404, `The ${rule.label} was not found or is already archived.`);
    const name = String(rows[0].name);
    const base = { name, label: rule.label };
    if ((await db.query(rule.live, [id])).rowCount) return { ...base, action: 'blocked' as const, message: rule.liveMessage };
    for (const sql of rule.history) {
        if ((await db.query(sql, [id])).rowCount) {
            return { ...base, action: 'archive' as const,
                message: `This ${rule.label} is linked to existing records. It will be archived: hidden from active lists and unavailable for new use, while its history stays unchanged.` };
        }
    }
    return { ...base, action: 'delete' as const, message: `This ${rule.label} has no linked records and will be permanently deleted. This cannot be undone.` };
}

/** Registers `GET <path>/removal` (what would happen) and `DELETE <path>` (do it) for one entity. */
export function removalRoutes(router: Router, kind: Kind, path: string, locate: (req: Request) => { id: number; extra: string | number | null }) {
    router.get(path + '/removal', endpoint(async (req, res) => {
        const { id, extra } = locate(req);
        const result = await transaction(db => plan(db, kind, id, scopedAdminId(req.user), extra));
        respond(res, result);
    }));
    router.delete(path, endpoint(async (req, res) => {
        const { id, extra } = locate(req);
        const outcome = await transaction(async db => {
            const decided = await plan(db, kind, id, scopedAdminId(req.user), extra);
            if (decided.action === 'blocked') throw new CareError(409, decided.message);
            for (const sql of decided.action === 'delete' ? rules[kind].purge : [rules[kind].archive]) await db.query(sql, [id]);
            await event(db, req.user, kind, id, decided.action === 'delete' ? 'deleted' : 'archived');
            return decided;
        });
        respond(res, { id, action: outcome.action, name: outcome.name, message: outcome.action === 'delete' ? 'Deleted.' : 'Archived.' });
    }));
}


