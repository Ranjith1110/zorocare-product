import { Router } from 'express';
import { authenticateJWT } from '../../middleware/authMiddleware.js';
import {
    getUserBookings,
    createUserBooking,
    cancelUserBooking,
} from '../../controllers/user/userBookingController.js';

const router = Router();

router.use(authenticateJWT);

router.get('/', getUserBookings);
router.post('/', createUserBooking);
router.put('/:id/cancel', cancelUserBooking);

export default router;