import type { RequestHandler } from 'express';
import { HttpError } from '../utils/httpError.js';

const windowMs = 15 * 60 * 1000;
const maxRequests = 20;
const maxKeys = 10000;

function fixedWindow() {
    const attempts = new Map<string, { count: number; reset: number }>();
    // Entries arrive in expiry order. Discard expired keys before admitting new ones.
    return (key: string, now: number) => {
        for (const [oldKey, entry] of attempts) {
            if (entry.reset > now) break;
            attempts.delete(oldKey);
        }
        const existing = attempts.get(key);
        if (existing) {
            if (existing.count >= maxRequests) return existing.reset - now;
            existing.count++;
            return 0;
        }
        if (attempts.size >= maxKeys) return windowMs;
        attempts.set(key, { count: 1, reset: now + windowMs });
        return 0;
    };
}

export function loginLimit(): RequestHandler {
    const byAddress = fixedWindow();
    const byIdentity = fixedWindow();
    return (req, res, next) => {
        const now = Date.now();
        const addressWait = byAddress(req.ip ?? 'unknown', now);
        const email: unknown = req.body?.email;
        const identityWait = !addressWait && typeof email === 'string' && email.length <= 255
            ? byIdentity(req.path.toLowerCase().replace(/\/$/, '') + ':' + email.trim().toLowerCase(), now)
            : 0;
        const retryAfter = Math.max(addressWait, identityWait);
        if (retryAfter) {
            res.set('Retry-After', String(Math.ceil(retryAfter / 1000)));
            next(new HttpError(429, 'Too many sign-in attempts. Try again later.'));
            return;
        }
        next();
    };
}
