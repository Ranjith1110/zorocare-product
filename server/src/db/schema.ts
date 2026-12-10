import type { Pool, PoolClient } from 'pg';
import { DatabaseInitError } from './errors.js';
import { legacySchema, migrationSchemas } from './schemaManifest.js';
import type { SchemaObjects } from './schemaManifest.js';

type Db = Pool | PoolClient;

/** Returns the objects from `expected` that are absent from the public schema (as `table.column`, `index:name` or `constraint:name`). */
export async function missingObjects(db: Db, expected: SchemaObjects): Promise<string[]> {
    const tables = Object.keys(expected.tables);
    const [columns, indexes, constraints] = await Promise.all([
        db.query('SELECT table_name, column_name FROM information_schema.columns WHERE table_schema=\'public\' AND table_name = ANY($1)', [tables]),
        db.query('SELECT indexname FROM pg_indexes WHERE schemaname=\'public\' AND indexname = ANY($1)', [expected.indexes]),
        db.query(`SELECT DISTINCT conname FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
            WHERE n.nspname='public' AND contype IN ('p','u','f','c','x') AND conname = ANY($1)`, [expected.constraints]),
    ]);
    const haveColumns = new Set(columns.rows.map((row: { table_name: string; column_name: string }) => `${row.table_name}.${row.column_name}`));
    const haveIndexes = new Set(indexes.rows.map((row: { indexname: string }) => row.indexname));
    const haveConstraints = new Set(constraints.rows.map((row: { conname: string }) => row.conname));
    return [
        ...tables.flatMap(table => expected.tables[table].map(column => `${table}.${column}`)).filter(name => !haveColumns.has(name)),
        ...expected.indexes.filter(name => !haveIndexes.has(name)).map(name => `index:${name}`),
        ...expected.constraints.filter(name => !haveConstraints.has(name)).map(name => `constraint:${name}`),
    ];
}

/** Whether every object of a migration is present, none is, or only some are (a partial or foreign state). */
export async function presence(db: Db, name: string): Promise<'complete' | 'absent' | 'partial' | 'unknown'> {
    const expected = migrationSchemas[name];
    if (!expected) return 'unknown';
    const total = Object.values(expected.tables).reduce((sum, columns) => sum + columns.length, 0) + expected.indexes.length + expected.constraints.length;
    const missing = (await missingObjects(db, expected)).length;
    return missing === 0 ? 'complete' : missing === total ? 'absent' : 'partial';
}

/**
 * Post-start readiness check. Confirms the known tables, columns, indexes and constraints exist and that no
 * constraint or index is left unvalidated. Throws without touching data.
 */
export async function verifyDatabaseSchema(db: Db): Promise<number> {
    const problems: string[] = [];
    let tableCount = 0;
    for (const [label, expected] of [['legacy', legacySchema], ...Object.entries(migrationSchemas)] as [string, SchemaObjects][]) {
        tableCount += Object.keys(expected.tables).length;
        const missing = await missingObjects(db, expected);
        problems.push(...missing.map(name => `${label}: ${name}`));
    }
    const unvalidated = await db.query(`SELECT conname FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='public' AND NOT convalidated`);
    problems.push(...unvalidated.rows.map((row: { conname: string }) => `unvalidated constraint: ${row.conname}`));
    const invalid = await db.query(`SELECT i.relname FROM pg_index x JOIN pg_class i ON i.oid=x.indexrelid JOIN pg_namespace n ON n.oid=i.relnamespace WHERE n.nspname='public' AND NOT x.indisvalid`);
    problems.push(...invalid.rows.map((row: { relname: string }) => `invalid index: ${row.relname}`));
    if (problems.length) {
        const shown = problems.slice(0, 15).join(', ');
        throw new DatabaseInitError(`Database schema verification failed: ${problems.length} problem(s): ${shown}${problems.length > 15 ? ', ...' : ''}.`, 'schema verification');
    }
    return tableCount;
}
