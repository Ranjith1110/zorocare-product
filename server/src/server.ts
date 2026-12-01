import { createApp } from './app.js';
import pool from './config/db.js';
import { host, initializeSchema, jwtSecret, port } from './config/env.js';
import { initializeLocalSchema } from './models/schemaModel.js';

async function startServer() {
    jwtSecret();
    const app = createApp();
    if (initializeSchema) await initializeLocalSchema();
    const result = await pool.query<{ ready: boolean }>(`
        SELECT to_regclass('super_admins') IS NOT NULL AND to_regclass('admins') IS NOT NULL
            AND to_regclass('insurance_brokers') IS NOT NULL AND to_regclass('corporates') IS NOT NULL
            AND to_regclass('platform_users') IS NOT NULL AND to_regclass('admin_activities') IS NOT NULL
            AND to_regclass('member_dependents') IS NOT NULL AND to_regclass('member_service_requests') IS NOT NULL
            AND to_regclass('member_offerings') IS NOT NULL AND to_regclass('member_offering_slots') IS NOT NULL AS ready
    `);
    if (!result.rows[0]?.ready) throw new Error('Database schema is incomplete. Apply the account and member portal migrations before starting.');
    const server = app.listen(port, host, () => console.log('API listening on port ' + port));
    server.on('error', () => {
        console.error('Unable to listen on the configured API port.');
        void pool.end().finally(() => { process.exitCode = 1; });
    });
}

startServer().catch(async error => {
    const message = error instanceof Error && (
        error.message.startsWith('JWT_SECRET') || error.message.startsWith('FRONTEND_URL') ||
        error.message.startsWith('Database schema')
    ) ? error.message : 'Database startup check failed. Check the schema, credentials, network and TLS configuration.';
    console.error(message);
    await pool.end();
    process.exitCode = 1;
});
