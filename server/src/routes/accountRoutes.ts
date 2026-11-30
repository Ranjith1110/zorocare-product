import express, { Router } from 'express';
import { accountController, activities } from '../controllers/accountController.js';
import { authenticateJWT, requireManagement } from '../middleware/authMiddleware.js';
import type { ManagedAccount } from '../services/accountService.js';

const collections = {
    admin: { path: 'admins', permissions: [] },
    insurance: { path: 'insurance-brokers', permissions: ['manageInsurance'] },
    corporate: { path: 'corporates', permissions: ['manageCorporate'] },
    user: { path: 'users', permissions: ['manageUsers'] },
} satisfies Record<ManagedAccount, { path: string; permissions: string[] }>;

export function accountRoutes() {
    const router = Router();
    const parseAccount = express.json({ limit: '32kb', inflate: false });
    const parseOrganization = express.json({ limit: '7mb', inflate: false });

    router.use(authenticateJWT);
    router.get('/admins/activities', requireManagement(), activities);
    for (const [role, collection] of Object.entries(collections)) {
        const controller = accountController(role as ManagedAccount);
        const path = '/' + collection.path;
        const authorize = requireManagement(...collection.permissions);
        const authorizeCreate = role === 'user' ? requireManagement('manageUsers', 'onboardUsers') : authorize;
        const parse = role === 'insurance' || role === 'corporate' ? parseOrganization : parseAccount;
        router.get(path, authorize, controller.list);
        router.post(path, authorizeCreate, parse, controller.create);
        router.put(path + '/:id', authorize, parse, controller.update);
        router.delete(path + '/:id', authorize, controller.remove);
    }
    return router;
}
