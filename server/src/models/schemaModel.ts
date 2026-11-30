import { readFile } from 'node:fs/promises';
import pool from '../config/db.js';

export async function initializeLocalSchema() {
    const sql = await readFile(new URL('../../migrations/001_account_baseline.sql', import.meta.url), 'utf8');
    const client = await pool.connect();
    try {
        await client.query(sql);
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}
