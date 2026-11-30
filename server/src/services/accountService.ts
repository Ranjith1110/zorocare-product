import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import * as admins from '../models/superadmin/saAdminModel.js';
import * as brokers from '../models/superadmin/saInsuranceBrokerModel.js';
import * as corporates from '../models/superadmin/saCorporateModel.js';
import * as users from '../models/superadmin/saUserModel.js';
import type { Session } from '../types/auth.js';
import { HttpError } from '../utils/httpError.js';
import type { accountInput } from '../validators/accounts.js';

export const accountModels = {
    admin: { label: 'Admin', list: admins.getAllAdminsDb, byEmail: admins.getAdminByEmailDb,
        create: admins.createAdminDb, update: admins.updateAdminDb, remove: admins.deleteAdminDb },
    insurance: { label: 'Insurance broker', list: brokers.getAllBrokersDb, byEmail: brokers.getBrokerByEmailDb,
        create: brokers.createBrokerDb, update: brokers.updateBrokerDb, remove: brokers.deleteBrokerDb },
    corporate: { label: 'Corporate', list: corporates.getAllCorporatesDb, byEmail: corporates.getCorporateByEmailDb,
        create: corporates.createCorporateDb, update: corporates.updateCorporateDb, remove: corporates.deleteCorporateDb },
    user: { label: 'User', list: users.getAllUsersDb, byEmail: users.getUserByEmailDb,
        create: users.createUserDb, update: users.updateUserDb, remove: users.deleteUserDb },
};

export type ManagedAccount = keyof typeof accountModels;
type AccountInput = ReturnType<typeof accountInput>;
type AccountChange =
    | { operation: 'Created'; data: AccountInput & { password: string } }
    | { operation: 'Updated'; id: string; data: AccountInput }
    | { operation: 'Deleted'; id: string };

export async function changeAccount(role: ManagedAccount, actor: Session, change: AccountChange) {
    const model = accountModels[role];
    if (change.operation !== 'Deleted') {
        const id = change.operation === 'Updated' ? change.id : undefined;
        if ((await model.byEmail(change.data.email, id)).length) {
            throw new HttpError(409, 'This email is already in use for this account type.');
        }
    }
    const password = change.operation !== 'Deleted' && change.data.password
        ? await bcrypt.hash(change.data.password, 10)
        : undefined;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        let record;
        switch (change.operation) {
            case 'Created':
                if (!password) throw new HttpError(400, 'Password is required.');
                record = await model.create(client, change.data, password);
                break;
            case 'Updated':
                record = await model.update(client, change.id, change.data, password);
                break;
            case 'Deleted':
                record = await model.remove(client, change.id);
                break;
        }
        if (!record) throw new HttpError(404, model.label + ' not found.');
        const actorRole = actor.accountRole === 'superadmin' ? 'Super Admin' : 'Platform Admin';
        await admins.logActivityDb(
            client,
            actor.user.name?.slice(0, 100) || actorRole,
            change.operation + ' ' + model.label + ' #' + record.id + ' (actor #' + actor.user.id + ')',
            actorRole,
        );
        await client.query('COMMIT');
        return record;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
