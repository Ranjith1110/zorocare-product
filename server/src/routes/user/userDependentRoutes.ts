import { Router } from 'express';
import { authenticateJWT, requireRole } from '../../middleware/authMiddleware.js';
import {
    getUserDependents,
    addUserDependent,
    updateUserDependent,
    deleteUserDependent,
} from '../../controllers/user/userDependentController.js';

const router = Router();

router.use(authenticateJWT, requireRole('user'));

router.get('/', getUserDependents);
router.post('/', addUserDependent);
router.put('/:id', updateUserDependent);
router.delete('/:id', deleteUserDependent);

export default router;