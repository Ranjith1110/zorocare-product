import type { RequestHandler } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { AuthenticatedRequest, Principal } from '../middleware/authMiddleware.js';
import { CareError, integer } from './core.js';

export async function adminPermission(who: Principal, permission: string) {
    if (who.kind === 'superadmin') {
        const { rowCount } = await pool.query('SELECT 1 FROM super_admins WHERE id=$1', [who.id]);
        return !!rowCount;
    }
    if (who.kind !== 'admin') return false;
    const { rowCount } = await pool.query(
        "SELECT 1 FROM admins WHERE id=$1 AND status='Active' AND permissions -> $2 = 'true'::jsonb",
        [who.id,permission]);
    return !!rowCount;
}

export function manage(permission: string): RequestHandler {
    return async (req: AuthenticatedRequest,res,next) => {
        if (!req.user || !await adminPermission(req.user,permission)) {
            res.status(403).json({success:false,message:'This operation requires an assigned management permission.'});
            return;
        }
        next();
    };
}

export async function explicitPrivilege(who: Principal, permission: 'clinicalAccess' | 'verifyPharmacyOrders') {
    if (who.kind === 'admin') return adminPermission(who, permission);
    if (who.kind !== 'superadmin') return false;
    const key = permission === 'clinicalAccess' ? 'CARE_CLINICAL_SUPERADMIN_IDS' : 'CARE_PHARMACY_SUPERADMIN_IDS';
    return (process.env[key] ?? '').split(',').map(value => value.trim()).includes(String(who.id));
}

export const requireActiveCareAccount: RequestHandler = async (req: AuthenticatedRequest,res,next) => {
    const who = req.user;
    if (who?.kind === 'doctor') {
        const check = await pool.query(
            'SELECT 1 FROM care_doctors WHERE id=$1 AND active AND verified_at IS NOT NULL AND password_hash IS NOT NULL AND session_version=$2',
            [who.id,who.version]);
        if (!check.rowCount) throw new CareError(403,'Doctor account is unavailable.');
    }
    if (who?.kind === 'user') {
        const check = await pool.query("SELECT 1 FROM platform_users WHERE id=$1 AND status='Active'", [who.id]);
        if (!check.rowCount) throw new CareError(403,'User account is unavailable.');
    }
    next();
};

export async function assignedOperator(db:PoolClient,who:Principal,value:unknown) {
    if(who.kind==='admin') return who.id;
    if(who.kind!=='superadmin') throw new CareError(403,'Only management may assign an operator.');
    if(value==null||value==='') return null;
    const id=integer(value,'Assigned admin');
    const {rowCount}=await db.query("SELECT 1 FROM admins WHERE id=$1 AND status='Active' AND permissions->'manageServices'='true'::jsonb FOR KEY SHARE",[id]);
    if(!rowCount) throw new CareError(400,'Select an active Admin with Service Management access.');
    return id;
}
