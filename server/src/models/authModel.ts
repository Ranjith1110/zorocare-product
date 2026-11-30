import pool from '../config/db.js';
import { accountTables } from '../constants/access.js';
import type { AccountProfile, AccountRole } from '../types/auth.js';

interface AccountRow extends AccountProfile {
    password?: string;
    status?: string;
}

const profileColumns = {
    superadmin: 'id, name, email, role',
    admin: 'id, name, email, role, status, permissions',
    insurance: 'id, name, email, spoc_name, logo_url, status, permissions',
    corporate: 'id, name, email, spoc_name, logo_url, status, permissions',
    user: 'id, name, email, phone, type, organization, status, permissions',
};

export async function findAccountByEmail(role: AccountRole, email: string) {
    const result = await pool.query<AccountRow>(
        'SELECT ' + profileColumns[role] + ', password FROM ' + accountTables[role] + ' WHERE LOWER(email) = $1 LIMIT 2',
        [email],
    );
    return result.rows.length === 1 ? result.rows[0] : undefined;
}

export async function findAccountById(role: AccountRole, id: number) {
    const result = await pool.query<AccountRow>(
        'SELECT ' + profileColumns[role] + ' FROM ' + accountTables[role] + ' WHERE id = $1',
        [id],
    );
    return result.rows[0];
}

export async function updateAdminLastLogin(id: number) {
    await pool.query('UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [id]);
}
