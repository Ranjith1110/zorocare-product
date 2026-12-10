import { pathToFileURL } from 'node:url';
import pool from '../config/db.js';
import { initializeDatabase } from '../db/initialize.js';

/** Kept for `npm run migrate:care` and the tests. The backend now does this automatically at startup. */
export async function migrateCare() {
    await initializeDatabase();
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    migrateCare().then(() => console.log('Database is up to date.'), error => {
        console.error(error instanceof Error ? error.message : 'Database initialization failed.');
        process.exitCode = 1;
    }).finally(() => pool.end());
}
