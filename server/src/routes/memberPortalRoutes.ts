import express, { Router } from 'express';
import { createCatalogueRequest, getMemberOfferingSlots, getMemberOfferings, createDependent, createLabRequest, editDependent, getDependents, getHistory, getHistorySummary, getReportAvailability, getServiceRequest, memberCapabilities, searchHistory } from '../controllers/memberPortalController.js';
import { authenticateJWT, currentSession } from '../middleware/authMiddleware.js';
import { HttpError } from '../utils/httpError.js';

const parseBody = express.json({ limit: '8kb', inflate: false });

export const memberPortalRoutes = Router();
memberPortalRoutes.use(authenticateJWT, (req, _res, next) => {
    if (currentSession(req).accountRole !== 'user') throw new HttpError(403, 'This endpoint is available to members.');
    next();
});
memberPortalRoutes.get('/offerings', getMemberOfferings);
memberPortalRoutes.get('/offerings/:id/slots', getMemberOfferingSlots);
memberPortalRoutes.post('/catalogue-requests', parseBody, createCatalogueRequest);
memberPortalRoutes.get('/capabilities', memberCapabilities);
memberPortalRoutes.get('/dependents', getDependents);
memberPortalRoutes.post('/dependents', parseBody, createDependent);
memberPortalRoutes.put('/dependents/:id', parseBody, editDependent);
memberPortalRoutes.post('/lab-requests', parseBody, createLabRequest);
memberPortalRoutes.get('/history', getHistory);
memberPortalRoutes.post('/history/search', parseBody, searchHistory);
memberPortalRoutes.get('/history/summary', getHistorySummary);
memberPortalRoutes.get('/history/:reference', getServiceRequest);
memberPortalRoutes.get('/reports', getReportAvailability);
