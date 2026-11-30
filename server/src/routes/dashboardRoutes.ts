import { Router } from 'express';
import { dashboard } from '../controllers/dashboardController.js';
import { authenticateJWT } from '../middleware/authMiddleware.js';

export const dashboardRoutes = Router().get('/dashboard', authenticateJWT, dashboard);
