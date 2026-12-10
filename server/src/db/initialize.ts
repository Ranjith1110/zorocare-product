import pool from '../config/db.js';
import { DatabaseInitError, describeDatabaseError } from './errors.js';
import { legacyInitializers } from './legacyInit.js';
import { withMigrationLock } from './lock.js';
import { runMigrations } from './migrations.js';
import type { MigrationOptions } from './migrations.js';
import { verifyDatabaseSchema } from './schema.js';

export type { MigrationOptions } from './migrations.js';

const CONNECT_TIMEOUT_MS = 15000;

/** Policy from the environment. `DB_AUTO_MIGRATE` is `true` (default) or `verify`/`false` (check only, never change the schema). */
export function migrationPolicy(): Pick<MigrationOptions, 'mode' | 'allowDestructive' | 'lockTimeoutMs'> {
    const setting = (process.env.DB_AUTO_MIGRATE ?? 'true').toLowerCase();
    return {
        mode: setting === 'true' ? 'apply' : 'verify',
        allowDestructive: process.env.DB_ALLOW_DESTRUCTIVE_MIGRATIONS === 'true',
        lockTimeoutMs: Number(process.env.DB_MIGRATION_LOCK_TIMEOUT_MS_WAIT) || 120000,
    };
}

export async function connectDatabase() {
    console.log('[Database] Connecting to PostgreSQL...');
    try {
        await Promise.race([
            pool.query('SELECT 1'),
            new Promise((_, reject) => setTimeout(() => reject(new DatabaseInitError(`Could not reach PostgreSQL within ${CONNECT_TIMEOUT_MS / 1000}s. Check DB_HOST, DB_PORT and that the server is running.`, 'connection error')), CONNECT_TIMEOUT_MS).unref()),
        ]);
    } catch (error) {
        throw describeDatabaseError(error, 'Connecting to PostgreSQL');
    }
    console.log('[Database] Connection established successfully.');
}

/**
 * Brings the database to the schema the code expects, then verifies it. Safe to call from any number of processes at once:
 * one holds the advisory lock and migrates, the others wait, then find nothing pending.
 * Never drops, truncates or rewrites existing data.
 */
export async function initializeDatabase(options: MigrationOptions = {}): Promise<void> {
    const policy = { ...migrationPolicy(), ...options };
    await connectDatabase();
    await withMigrationLock(pool, policy.lockTimeoutMs ?? 120000, async client => {
        console.log('[Migration] Checking database schema...');
        if (policy.mode !== 'verify') {
            for (const [label, init] of legacyInitializers) {
                try { await init(); }
                catch (error) { throw describeDatabaseError(error, `Initializing ${label}`); }
            }
        }
        await runMigrations(client, policy);
        const tables = await verifyDatabaseSchema(client);
        console.log(`[Database] Schema verification completed (${tables} tables checked).`);
    });
    console.log('[Database] All required tables are ready.');
}
