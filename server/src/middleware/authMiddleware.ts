import type { Request, RequestHandler } from 'express';
import { verifySession } from '../services/authService.js';
import type { Session } from '../types/auth.js';
import { HttpError } from '../utils/httpError.js';

export interface AuthenticatedRequest extends Request {
    session?: Session;
}

export function currentSession(req: AuthenticatedRequest): Session {
    if (!req.session) throw new HttpError(401, 'Sign in to continue.');
    return req.session;
}

export const authenticateJWT: RequestHandler = async (req: AuthenticatedRequest, _res, next) => {
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') ?? '');
    if (!match || match[1].length > 4096) throw new HttpError(401, 'Sign in to continue.');
    req.session = await verifySession(match[1]);
    next();
};

export function requireManagement(...permissions: string[]): RequestHandler {
    return (req, _res, next) => {
        const session = currentSession(req);
        if (session.accountRole === 'superadmin' ||
            (session.accountRole === 'admin' && permissions.length > 0 &&
                permissions.every(key => session.user.permissions?.[key] === true))) {
            next();
            return;
        }
        next(new HttpError(403, 'You do not have permission to perform this operation.'));
    };
}
