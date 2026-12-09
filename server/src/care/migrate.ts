import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import pool from '../config/db.js';

export async function migrateCare() {
    const dir = new URL('../../migrations/', import.meta.url);
    const files = (await readdir(dir)).filter(file => /^\d+_[a-z_]+\.sql$/.test(file)).sort();
    if (!files.length) throw new Error('No care migrations found');
    const connection = await pool.connect();
    try {
        await connection.query('BEGIN');
        await connection.query('SELECT pg_advisory_xact_lock($1)', [64931847]);
        await connection.query(`CREATE TABLE IF NOT EXISTS care_schema_migrations
            (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
        for (const name of files) {
            const sql = await readFile(new URL(name, dir), 'utf8');
            const checksum = createHash('sha256').update(sql).digest('hex');
            const previous = await connection.query('SELECT checksum FROM care_schema_migrations WHERE name=$1', [name]);
            if (previous.rowCount) {
                if (previous.rows[0].checksum !== checksum) throw new Error('Applied care migration checksum has changed');
                continue;
            }
            await connection.query(sql);
            await connection.query('INSERT INTO care_schema_migrations(name,checksum) VALUES($1,$2)', [name,checksum]);
        }
        await connection.query('COMMIT');
    } catch (error) {
        await connection.query('ROLLBACK');
        throw error;
    } finally {
        connection.release();
    }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    migrateCare().then(() => console.log('Care migrations applied.'), () => {
        console.error('Care migration failed. Verify that the existing account and booking schema is present and the migration role has DDL permissions.');
        process.exitCode = 1;
    }).finally(() => pool.end());
}
