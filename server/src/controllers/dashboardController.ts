import type { RequestHandler } from 'express';
import { currentSession } from '../middleware/authMiddleware.js';
import { loadDashboard } from '../services/dashboardService.js';
import { HttpError } from '../utils/httpError.js';

export const dashboard: RequestHandler = async (req, res) => {
    const { days } = req.query;
    if (Object.keys(req.query).some(key => key !== 'days') || (days !== undefined && days !== '7' && days !== '30')) {
        throw new HttpError(400, 'Use a registration window of 7 or 30 days.');
    }
    res.json({ success: true, data: await loadDashboard(currentSession(req), days === '7' ? 7 : 30) });
};
