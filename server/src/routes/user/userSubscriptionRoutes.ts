import { Router } from 'express';
import { authenticateJWT, requireRole } from '../../middleware/authMiddleware.js';
import {
    getUserSubscription,
    activateUserSubscription,
    cancelScheduledSubscription,
} from '../../controllers/user/userSubscriptionController.js';

const router = Router();

router.use(authenticateJWT, requireRole('user'));

router.get('/', getUserSubscription);
router.post('/', activateUserSubscription);
router.delete('/scheduled', cancelScheduledSubscription);

export default router;