import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import type { PoolClient } from 'pg';
import { DatabaseInitError, describeDatabaseError } from './errors.js';
import { presence } from './schema.js';

export interface MigrationFile {
    version: number;
    name: string;
    sql: string;
    checksum: string;
    /** Runs inside one transaction unless the file contains `-- zc:no-transaction`. */
    transactional: boolean;
    destructive: boolean;
    allowDestructive: boolean;
}

export interface MigrationOptions {
    dir?: URL;
    /** `apply` runs pending migrations. `verify` reports them and fails if any exist. */
    mode?: 'apply' | 'verify';
    allowDestructive?: boolean;
    lockTimeoutMs?: number;
}

export const defaultMigrationsDir = new URL('../../migrations/', import.meta.url);
const FILE_PATTERN = /^(\d+)_[a-z0-9_]+\.sql$/;
const LEDGER = 'care_schema_migrations';

/** Strips comments and quoted text so keywords inside them are not mistaken for statements. */
const executableSql = (sql: string) => sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'(?:[^']|'')*'/g, "''");

/** Reads every `NNN_name.sql` in the directory in version order. Duplicate versions and misnamed files are rejected. */
export async function discoverMigrations(dir: URL = defaultMigrationsDir): Promise<MigrationFile[]> {
    const names = (await readdir(dir)).filter(name => name.endsWith('.sql'));
    const files: MigrationFile[] = [];
    for (const name of names) {
        const match = FILE_PATTERN.exec(name);
        if (!match) throw new DatabaseInitError(`Migration file "${name}" must be named like 004_short_description.sql (lowercase letters, digits, underscores).`, 'migration files');
        const sql = (await readFile(new URL(name, dir), 'utf8')).replace(/\r\n/g, '\n');
        files.push({
            version: Number(match[1]), name, sql,
            checksum: createHash('sha256').update(sql).digest('hex'),
            transactional: !/^--\s*zc:no-transaction\b/m.test(sql),
            destructive: /\b(DROP\s+(TABLE|COLUMN|SCHEMA|DATABASE|TYPE)|TRUNCATE|DELETE\s+FROM)\b/i.test(executableSql(sql)),
            allowDestructive: /^--\s*zc:allow-destructive\b/m.test(sql),
        });
    }
    files.sort((a, b) => a.version - b.version);
    for (let i = 1; i < files.length; i++) {
        if (files[i].version === files[i - 1].version) throw new DatabaseInitError(`Duplicate migration version ${files[i].version}: ${files[i - 1].name} and ${files[i].name}.`, 'migration files');
    }
    return files;
}

interface Applied { name: string; checksum: string; version: number }

export async function ensureLedger(db: PoolClient) {
    await db.query(`CREATE TABLE IF NOT EXISTS ${LEDGER}
        (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    await db.query(`ALTER TABLE ${LEDGER} ADD COLUMN IF NOT EXISTS version integer,
        ADD COLUMN IF NOT EXISTS duration_ms integer, ADD COLUMN IF NOT EXISTS baselined boolean NOT NULL DEFAULT false`);
    await db.query(`UPDATE ${LEDGER} SET version=split_part(name,'_',1)::integer WHERE version IS NULL`);
}

/**
 * Applies pending migrations in version order and records each one. Must be called while holding the migration lock.
 * Returns the names applied (or baselined).
 */
export async function runMigrations(db: PoolClient, options: MigrationOptions = {}): Promise<string[]> {
    const mode = options.mode ?? 'apply';
    const files = await discoverMigrations(options.dir);
    if (!files.length) throw new DatabaseInitError('No migration files were found.', 'migration files');
    await ensureLedger(db);
    const applied: Applied[] = (await db.query(`SELECT name, checksum, version FROM ${LEDGER} ORDER BY version`)).rows;
    const byName = new Map(files.map(file => [file.name, file]));
    for (const row of applied) {
        const file = byName.get(row.name);
        if (!file) throw new DatabaseInitError(`Migration ${row.name} was applied to this database but its file is missing from the repository.`, 'migration history');
        if (file.checksum !== row.checksum) throw new DatabaseInitError(`Migration ${row.name} was modified after it was applied. Add a new migration instead of editing an applied one.`, 'migration history');
    }
    const done = new Set(applied.map(row => row.name));
    const latest = applied.reduce((max, row) => Math.max(max, row.version), 0);
    const pending = files.filter(file => !done.has(file.name));
    for (const file of pending) {
        if (file.version < latest) throw new DatabaseInitError(`Migration ${file.name} is older than the latest applied version (${latest}). Renumber it above ${latest}.`, 'migration history');
    }
    if (!pending.length) { console.log('[Migration] No pending migrations.'); return []; }
    if (mode === 'verify') {
        throw new DatabaseInitError(`${pending.length} pending migration(s) (${pending.map(file => file.name).join(', ')}) and automatic migration is disabled (DB_AUTO_MIGRATE=verify). Apply them in a controlled deployment.`, 'pending migrations');
    }
    for (const file of pending) {
        if (file.destructive && !(file.allowDestructive && options.allowDestructive)) {
            throw new DatabaseInitError(`Migration ${file.name} contains destructive statements. It requires "-- zc:allow-destructive" in the file and DB_ALLOW_DESTRUCTIVE_MIGRATIONS=true after review and a backup.`, 'destructive migration');
        }
    }
    const result: string[] = [];
    for (const file of pending) {
        const state = await presence(db, file.name);
        if (state === 'partial') throw new DatabaseInitError(`Migration ${file.name} is only partly present in the database. Its objects were created outside the migration system; reconcile the schema manually before restarting.`, 'partial schema');
        if (state === 'complete') {
            await db.query(`INSERT INTO ${LEDGER}(name,checksum,version,duration_ms,baselined) VALUES($1,$2,$3,0,true)`, [file.name, file.checksum, file.version]);
            console.log(`[Migration] ${file.name} already present in the schema; recorded as baseline.`);
            result.push(file.name);
            continue;
        }
        console.log(`[Migration] Applying ${file.name}...`);
        const started = Date.now();
        try {
            if (file.transactional) {
                await db.query('BEGIN');
                await db.query(`SET LOCAL lock_timeout = '${Number(process.env.DB_MIGRATION_LOCK_TIMEOUT_MS) || 15000}'`);
            }
            await db.query(file.sql);
            await db.query(`INSERT INTO ${LEDGER}(name,checksum,version,duration_ms) VALUES($1,$2,$3,$4)`, [file.name, file.checksum, file.version, Date.now() - started]);
            if (file.transactional) await db.query('COMMIT');
        } catch (error) {
            if (file.transactional) await db.query('ROLLBACK').catch(() => undefined);
            throw describeDatabaseError(error, `Migration ${file.name}`);
        }
        console.log(`[Migration] ${file.name} completed in ${Date.now() - started} ms.`);
        result.push(file.name);
    }
    return result;
}
