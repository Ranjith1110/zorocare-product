import { Router } from 'express';
import { login, session } from '../controllers/authController.js';
import { authenticateJWT } from '../middleware/authMiddleware.js';
import { loginLimit } from '../middleware/loginLimit.js';

export function authRoutes() {
    const router = Router();
    const limit = loginLimit();

    router.post('/auth/super-admin/login', limit, login('superadmin'));
    router.post('/admin/auth/login', limit, login('admin'));
    router.post('/insurance/auth/login', limit, login('insurance'));
    router.post('/corporate/auth/login', limit, login('corporate'));
    router.post('/user/auth/login', limit, login('user'));
    router.get('/auth/session', authenticateJWT, session);

    return router;
}
