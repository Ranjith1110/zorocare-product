import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import { emailAddress, passwordInput } from '../validators/accounts.js';
import { HttpError } from '../utils/httpError.js';
import { prompt, reportCliFailure } from '../utils/superAdminCli.js';

async function updateSuperAdmin() {
    try {
        const email = emailAddress(process.argv[2] || await prompt('Super Admin email: '));
        const account = await pool.query<{ id: number }>('SELECT id FROM super_admins WHERE LOWER(email) = $1', [email]);
        if (account.rows.length !== 1) throw new HttpError(404, 'No unique Super Admin matches this email.');
        const password = passwordInput(process.argv[3] || await prompt('New password: ', true), 8);
        const hash = await bcrypt.hash(password, 10);
        const updated = await pool.query('UPDATE super_admins SET password = $1 WHERE id = $2', [hash, account.rows[0].id]);
        if (!updated.rowCount) throw new HttpError(404, 'The Super Admin account no longer exists.');
        console.log('Super Admin password updated.');
    } catch (error) {
        reportCliFailure(error, 'Could not update the Super Admin password. Check database configuration and schema.');
    } finally {
        await pool.end();
    }
}

void updateSuperAdmin();
