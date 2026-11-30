import pg from 'pg';
import { databaseConfig } from './env.js';

const pool = new pg.Pool({ ...databaseConfig(), connectionTimeoutMillis: 5000 });

pool.on('error', () => {
    console.error('An idle PostgreSQL connection failed. The pool discarded the connection.');
});

export default pool;
