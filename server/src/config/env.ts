import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const production = process.env.NODE_ENV === 'production';

function integer(name: string, fallback: number): number {
    const value = Number(process.env[name] ?? fallback);
    if (!Number.isInteger(value) || value < 1 || value > 65535) {
        throw new Error(name + ' must be an integer between 1 and 65535.');
    }
    return value;
}

export function jwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret.trim()) < 32) {
        throw new Error('JWT_SECRET must contain at least 32 bytes. Use a randomly generated secret.');
    }
    return secret;
}

export function allowedOrigins(): string[] {
    const configured = (process.env.FRONTEND_URL ?? '').split(',').map(value => value.trim()).filter(Boolean);
    if (production && !configured.length) throw new Error('FRONTEND_URL is required in production.');
    return [...new Set([
        ...configured.map(value => {
            let url: URL;
            try { url = new URL(value); } catch { throw new Error('FRONTEND_URL must contain HTTP origins.'); }
            if (!['http:', 'https:'].includes(url.protocol) || url.origin !== value.replace(/\/$/, '') ||
                (production && url.protocol !== 'https:')) {
                throw new Error('FRONTEND_URL must contain only allowed origins, using HTTPS in production.');
            }
            return url.origin;
        }),
        ...(!production ? ['http://localhost:5173', 'http://localhost:5174'] : []),
    ])];
}

export const port = integer('PORT', 5000);
export const host = process.env.HOST || '0.0.0.0';
const dbHost = process.env.DB_HOST ?? '';
export const initializeSchema = process.env.DB_INITIALIZE === 'true';
if (initializeSchema && (production || process.env.DATABASE_URL ||
    (!['localhost', '127.0.0.1', '::1'].includes(dbHost) && !dbHost.startsWith('/')))) {
    throw new Error('DB_INITIALIZE is only supported for non-production databases on a local host or Unix socket.');
}
export const trustProxy = process.env.TRUST_PROXY?.split(',').map(value => value.trim()).filter(Boolean) ?? [];

export function databaseConfig() {
    const connectionString = process.env.DATABASE_URL;
    if (connectionString) {
        let url: URL;
        try { url = new URL(connectionString); } catch { throw new Error('DATABASE_URL is invalid.'); }
        if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username) {
            throw new Error('DATABASE_URL must be a PostgreSQL connection URL.');
        }
        for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl', 'uselibpqcompat']) {
            if (url.searchParams.has(key)) throw new Error('Configure database TLS via DB_SSL and DB_SSL_CA.');
        }
        return { connectionString, ssl: databaseTls(true) };
    }
    for (const name of ['DB_USER', 'DB_HOST', 'DB_NAME']) {
        if (!process.env[name]?.trim()) throw new Error(name + ' is required when DATABASE_URL is absent.');
    }
    if (production && !process.env.DB_PASSWORD) throw new Error('DB_PASSWORD is required in production.');
    return {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: integer('DB_PORT', 5432),
        ssl: databaseTls(production),
    };
}

function databaseTls(defaultTls: boolean) {
    const configured = process.env.DB_SSL;
    if (configured !== undefined && configured !== 'true' && configured !== 'false') {
        throw new Error('DB_SSL must be true or false.');
    }
    if (production && configured === 'false') throw new Error('Database TLS is required in production.');
    if (configured === 'false' || (!defaultTls && configured !== 'true')) return false;
    const ca = process.env.DB_SSL_CA?.replace(/\\n/g, '\n');
    return { rejectUnauthorized: true, ...(ca ? { ca } : {}) };
}
