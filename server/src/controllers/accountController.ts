import type { RequestHandler } from 'express';
import { currentSession } from '../middleware/authMiddleware.js';
import { getRecentActivitiesDb } from '../models/superadmin/saAdminModel.js';
import { accountModels, changeAccount } from '../services/accountService.js';
import type { ManagedAccount } from '../services/accountService.js';
import { HttpError } from '../utils/httpError.js';
import { accountInput, recordId } from '../validators/accounts.js';

export function accountController(role: ManagedAccount) {
    const model = accountModels[role];

    const list: RequestHandler = async (_req, res) => {
        res.json({ success: true, data: await model.list() });
    };
    const create: RequestHandler = async (req, res) => {
        const { password, ...data } = accountInput(role, req.body, true);
        if (!password) throw new HttpError(400, 'Password is required.');
        const record = await changeAccount(role, currentSession(req), { operation: 'Created', data: { ...data, password } });
        res.status(201).json({ success: true, message: model.label + ' created successfully', data: record });
    };
    const update: RequestHandler = async (req, res) => {
        const record = await changeAccount(role, currentSession(req), {
            operation: 'Updated', id: recordId(req.params.id), data: accountInput(role, req.body, false),
        });
        res.json({ success: true, message: model.label + ' updated successfully', data: record });
    };
    const remove: RequestHandler = async (req, res) => {
        await changeAccount(role, currentSession(req), { operation: 'Deleted', id: recordId(req.params.id) });
        res.json({ success: true, message: model.label + ' deleted successfully' });
    };
    return { list, create, update, remove };
}

export const activities: RequestHandler = async (_req, res) => {
    res.json({ success: true, data: await getRecentActivitiesDb() });
};
