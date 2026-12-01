import type { RequestHandler } from 'express';
import { currentSession } from '../middleware/authMiddleware.js';
import { labRequestAvailable, memberOfferingSlots, memberOfferings, submitCatalogueRequest, memberDependents, memberHistory, memberHistorySummary, memberReports, memberRequest, submitLabRequest, updateDependent } from '../services/memberPortalService.js';
import { HttpError } from '../utils/httpError.js';

export const memberCapabilities: RequestHandler = (req, res) => {
    res.json({ success: true, data: { homeLabRequests: labRequestAvailable(currentSession(req)) } });
};

export const getDependents: RequestHandler = async (req, res) => {
    res.json({ success: true, data: await memberDependents(currentSession(req)) });
};

export const createDependent: RequestHandler = async (req, res) => {
    res.status(201).json({ success: true, data: await updateDependent(currentSession(req), req.body) });
};

export const editDependent: RequestHandler<{ id: string }> = async (req, res) => {
    res.json({ success: true, data: await updateDependent(currentSession(req), req.body, req.params.id) });
};

export const createLabRequest: RequestHandler = async (req, res) => {
    const { request, created } = await submitLabRequest(currentSession(req), req.body);
    res.status(created ? 201 : 200).json({ success: true, data: request });
};

export const getHistory: RequestHandler = async (req, res) => {
    if (Object.hasOwn(req.query, 'q')) throw new HttpError(400, 'Submit search text in the history search body.');
    res.json({ success: true, data: await memberHistory(currentSession(req), req.query) });
};

export const searchHistory: RequestHandler = async (req, res) => {
    res.json({ success: true, data: await memberHistory(currentSession(req), req.body) });
};

export const getServiceRequest: RequestHandler<{ reference: string }> = async (req, res) => {
    res.json({ success: true, data: await memberRequest(currentSession(req), req.params.reference) });
};

export const getReportAvailability: RequestHandler = async (req, res) => {
    if (Object.keys(req.query).some(key => key !== 'beneficiary')) throw new HttpError(400, 'Use the beneficiary filter.');
    res.json({ success: true, data: await memberReports(currentSession(req), req.query) });
};

export const getMemberOfferings: RequestHandler = async (req, res) => {
    if (Object.keys(req.query).some(key => key !== 'service')) throw new HttpError(400, 'Choose a service.');
    res.json({ success: true, data: await memberOfferings(currentSession(req), req.query.service) });
};

export const getMemberOfferingSlots: RequestHandler<{ id: string }> = async (req, res) => {
    res.json({ success: true, data: await memberOfferingSlots(currentSession(req), req.params.id) });
};

export const createCatalogueRequest: RequestHandler = async (req, res) => {
    const { request, created } = await submitCatalogueRequest(currentSession(req), req.body);
    res.status(created ? 201 : 200).json({ success: true, data: request });
};

export const getHistorySummary: RequestHandler = async (req, res) => {
    if (Object.keys(req.query).some(key => key !== 'beneficiary')) throw new HttpError(400, 'Use the beneficiary filter.');
    res.json({ success: true, data: await memberHistorySummary(currentSession(req), req.query) });
};
