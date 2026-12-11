import { FieldError, checkField, intRule, oneOf, pinRule, textRule } from './validationRules.js';
import type { Request, Response, NextFunction } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { Principal, AuthenticatedRequest } from '../middleware/authMiddleware.js';

export class CareError extends Error {
    constructor(readonly status: number, message: string) { super(message); }
}

export type Input = Record<string, unknown>;
export type CareRequest = Request & { user: Principal };

export function input(value: unknown): Input {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new CareError(400, 'Expected a record.');
    return value as Input;
}

export function text(value: unknown, label: string, max = 160, optional = false, key = label, multiline = false) {
    return checkField(key,textRule(label,max,optional,{multiline}),value);
}

export function integer(value: unknown, label: string, min = 1, max = 2147483647, key = label) {
    return checkField(key,intRule(label,min,max),value);
}

export function choice<T extends string>(value: unknown, choices: readonly T[], label: string, key = label) {
    return checkField(key,oneOf(choices,label,choices.includes('' as T)),value);
}

export function flag(value: unknown, label: string) {
    if (typeof value !== 'boolean') throw new CareError(400, label + ' must be enabled or disabled.');
    return value;
}

export function pin(value: unknown) {
    return checkField('pin',pinRule,value);
}

export function page(req: Request) {
    const number = integer(req.query.page ?? 1, 'Page', 1, 100000, 'page');
    return { limit: 25, offset: (number - 1) * 25, page: number,
        search: '%' + text(req.query.q, 'Search', 100, true, 'q') + '%' };
}

export function respond(res: Response, data: unknown, status = 200) {
    res.set('Cache-Control', 'no-store').status(status).json({ success: true, data });
}

export function download(res: Response, mime: string, filename: string, content: Buffer, inline = false) {
    res.set({
        'Cache-Control': 'no-store',
        'Content-Type': mime,
        'Content-Disposition': (inline ? 'inline' : 'attachment') + '; filename="' + filename + '"',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "sandbox; default-src 'none'",
    }).send(content);
}

export function endpoint(handler: (req: CareRequest, res: Response) => Promise<unknown>) {
    return (req: Request, res: Response, next: NextFunction) => {
        handler(req as CareRequest,res).catch(next);
    };
}

export function careError(error: unknown, _req: Request, res: Response, _next: NextFunction) {
    if (error instanceof FieldError) {
        res.status(error.status).json({ success:false, message:error.message, fields:error.fields });
        return;
    }
    if (error instanceof CareError) {
        res.status(error.status).json({ success: false, message: error.message });
        return;
    }
    const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
    const type = error && typeof error === 'object' && 'type' in error ? error.type : undefined;
    if (code === '23505' && error && typeof error === 'object' && 'constraint' in error) {
        const known: Record<string,[string,string]> = {
            care_doctors_mobile_key:['mobile','This mobile number is already registered.'],
            care_doctors_email_key:['email','A doctor with this email address already exists.'],
            care_doctors_registration_key:['registration','This medical registration number is already in use.'],
            care_stores_licence_key:['licence','This pharmacy licence number is already in use.'],
            care_inventory_batch:['batch','This store already has a matching medicine and batch.'],
            care_providers_name_key:['name','A provider with this name, city and PIN code already exists.'],
            care_providers_registration_key:['registration','A medical center with this registration number already exists.'],
            care_clinic_employees_code_key:['employeeCode','This employee ID is already used in this medical center.'],
            care_health_packages_name_key:['name','A package with this name already exists.'],
            care_programs_name_key:['name','A program with this name already exists.'],
            care_partners_registration_key:['registration','A partner with this registration number already exists.'],
            care_nri_packages_name_key:['name','An NRI package with this name already exists for this country.'],
            care_lenses_name_key:['name','This partner already has a lens with this name and brand.'],
            care_health_bookings_duplicate:['date','You already have a booking for this package, patient and date.'],
        };
        const conflict=typeof error.constraint==='string' && Object.hasOwn(known,error.constraint) ? known[error.constraint] : undefined;
        if(conflict) {
            const [field,message]=conflict;
            res.status(409).json({ success:false, message, fields:{[field]:message} });
            return;
        }
    }
    if (code === '42P01' || code === '42703') {
        console.error('Care database schema is incomplete. Restart the backend (npm run dev): pending migrations are applied automatically at startup. If it persists, check the [Migration] log lines.');
        res.status(503).json({ success: false, message: 'Care services are awaiting a database update.' });
        return;
    }
    const status = code === '23505' || code === '23503' ? 409
        : type === 'entity.too.large' ? 413 : type === 'entity.parse.failed' ? 400 : 500;
    if (status === 500) {
        const sqlState = typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code) ? code : undefined;
        console.error('Care request failed', sqlState ? { sqlState } : {});
    }
    res.status(status).json({ success:false, message: ({
        409:'The requested change conflicts with an existing record.',
        413:'The upload exceeds the request limit.',
        400:'Invalid request data.',
        500:'Unable to complete the operation.',
    })[status] });
}

export async function transaction<T>(work: (db: PoolClient) => Promise<T>): Promise<T> {
    const db = await pool.connect();
    try {
        await db.query('BEGIN');
        const value = await work(db);
        await db.query('COMMIT');
        return value;
    } catch (err) {
        await db.query('ROLLBACK');
        throw err;
    } finally {
        db.release();
    }
}

export async function event(db: PoolClient, who: Principal, type: string, id: number, action: string) {
    await db.query('INSERT INTO care_events(entity_type,entity_id,action,actor_kind,actor_id) VALUES($1,$2,$3,$4,$5)',
        [type,id,action,who.kind,who.id]);
}

export function scopedAdminId(who: Principal) {
    return who.kind === 'admin' ? who.id : null;
}

export function limited(max: number, windowMs: number) {
    const entries = new Map<string, { count: number; until: number }>();
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        const now = Date.now();
        if (entries.size >= 10000) {
            for (const [key, active] of entries) if (active.until < now) entries.delete(key);
        }
        const key = req.user ? req.user.kind + ':' + req.user.id : req.ip ?? 'unknown';
        let entry = entries.get(key);
        if (!entry || entry.until < now) {
            if (entries.size >= 10000 && !entry) {
                res.status(429).json({ success:false, message:'Try again shortly.' });
                return;
            }
            entries.set(key, entry = { count: 0, until: now + windowMs });
        }
        if (++entry.count > max) {
            res.set('Retry-After', String(Math.ceil((entry.until - now) / 1000)));
            res.status(429).json({ success:false, message:'Try again shortly.' });
            return;
        }
        next();
    };
}
