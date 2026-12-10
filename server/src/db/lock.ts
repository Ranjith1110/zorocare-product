import type { Pool, PoolClient } from 'pg';
import { DatabaseInitError } from './errors.js';

/** Same key the earlier `migrate:care` command used, so old and new runners exclude each other. */
export const MIGRATION_LOCK_KEY = 64931847;
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Runs `work` while holding a session-level PostgreSQL advisory lock. Other backend processes wait for the lock
 * (up to `timeoutMs`), then find nothing left to do. The lock is released on success, on failure, and by PostgreSQL
 * itself if the process dies.
 */
export async function withMigrationLock<T>(pool: Pool, timeoutMs: number, work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    let broken = false;
    try {
        const deadline = Date.now() + timeoutMs;
        let announced = false;
        for (;;) {
            const { rows } = await client.query('SELECT pg_try_advisory_lock($1) AS locked', [MIGRATION_LOCK_KEY]);
            if (rows[0].locked) break;
            if (!announced) { console.log('[Migration] Another process is migrating the database. Waiting...'); announced = true; }
            if (Date.now() >= deadline) throw new DatabaseInitError(`Timed out after ${Math.round(timeoutMs / 1000)}s waiting for another process to finish migrating the database.`, 'lock timeout');
            await sleep(400);
        }
        try {
            return await work(client);
        } finally {
            try { await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_KEY]); }
            catch { broken = true; }
        }
    } finally {
        client.release(broken);
    }
}
