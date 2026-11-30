import type { RequestHandler } from 'express';
import { currentSession } from '../middleware/authMiddleware.js';
import { signIn } from '../services/authService.js';
import type { AccountRole } from '../types/auth.js';
import { emailAddress, objectBody, passwordInput } from '../validators/accounts.js';

export function login(role: AccountRole): RequestHandler {
    return async (req, res) => {
        const body = objectBody(req.body);
        const result = await signIn(role, emailAddress(body.email), passwordInput(body.password, 1));
        res.json({ success: true, message: 'Login successful', ...result });
    };
}

export const session: RequestHandler = (req, res) => {
    res.json({ success: true, data: currentSession(req) });
};
