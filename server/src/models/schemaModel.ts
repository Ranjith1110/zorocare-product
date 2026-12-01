import { readFile } from 'node:fs/promises';
import pool from '../config/db.js';

export async function initializeLocalSchema() {
    const migrations = ['001_account_baseline.sql', '002_member_portal.sql', '003_member_catalogue_booking.sql'];
    const client = await pool.connect();
    try {
        for (const migration of migrations) {
            const sql = await readFile(new URL('../../migrations/' + migration, import.meta.url), 'utf8');
            await client.query(sql);
        }
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
