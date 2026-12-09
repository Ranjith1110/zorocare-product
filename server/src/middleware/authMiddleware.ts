import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export type PrincipalKind = 'superadmin' | 'admin' | 'corporate' | 'insurance' | 'user' | 'doctor';
export interface Principal {
    kind: PrincipalKind;
    id: number;
    version?: number;
}
export interface AuthenticatedRequest extends Request {
    user?: Principal;
}

const accountKinds = new Set<string>(['superadmin', 'admin', 'corporate', 'insurance', 'user', 'doctor']);

export function issueAccountToken(principal: Principal): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT signing is not configured');
    return jwt.sign(principal, secret, { algorithm: 'HS256', audience: 'zorocare-account', expiresIn: '1d' });
}

export function authenticateJWT(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    const secret = process.env.JWT_SECRET;
    if (!token || !secret) {
        res.status(token ? 503 : 401).json({ success: false, message: 'Sign in to continue.' });
        return;
    }

    try {
        const claims = jwt.verify(token, secret, { algorithms: ['HS256'], audience: 'zorocare-account' });
        if (typeof claims === 'string' || !accountKinds.has(claims.kind) ||
            !Number.isSafeInteger(claims.id) || claims.id < 1) throw new Error('Invalid account claims');
        req.user = { kind: claims.kind, id: claims.id, version: claims.version };
    } catch {
        res.status(401).json({ success: false, message: 'Your session expired. Sign in again.' });
        return;
    }
    next();
}

export function requireRole(...allowed: PrincipalKind[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
        if (!req.user || !allowed.includes(req.user.kind)) {
            res.status(403).json({ success: false, message: 'You do not have access to this operation.' });
            return;
        }
        next();
    };
}
