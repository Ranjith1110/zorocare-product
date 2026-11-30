import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import { initializeSchema } from '../config/env.js';
import { initializeLocalSchema } from '../models/schemaModel.js';
import { emailAddress, passwordInput } from '../validators/accounts.js';
import { HttpError } from '../utils/httpError.js';
import { prompt, reportCliFailure } from '../utils/superAdminCli.js';

async function createSuperAdmin() {
    try {
        if (initializeSchema) await initializeLocalSchema();
        const email = emailAddress(process.argv[2] || await prompt('Super Admin email: '));
        const password = passwordInput(process.argv[3] || await prompt('Super Admin password: ', true), 8);
        const name = (process.argv[4] || await prompt('Name (optional): ')).trim() || 'Super Admin';
        if (name.length > 100 || name.includes('\0')) throw new HttpError(400, 'Enter a name of at most 100 characters.');
        const existing = await pool.query('SELECT id FROM super_admins WHERE LOWER(email) = $1', [email]);
        if (existing.rows.length) throw new HttpError(409, 'A Super Admin already exists for this email.');
        const hash = await bcrypt.hash(password, 10);
        await pool.query('INSERT INTO super_admins (email, password, name) VALUES ($1, $2, $3)', [email, hash, name]);
        console.log('Super Admin created.');
    } catch (error) {
        reportCliFailure(error, 'Could not create the Super Admin. Check database configuration and schema.');
    } finally {
        await pool.end();
    }
}

void createSuperAdmin();
