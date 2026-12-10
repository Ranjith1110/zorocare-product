/** A database initialization failure that is safe to print: no SQL text, row values, connection strings or credentials. */
export class DatabaseInitError extends Error {
    readonly category: string;
    readonly sqlState?: string;
    constructor(message: string, category: string, sqlState?: string) {
        super(message);
        this.name = 'DatabaseInitError';
        this.category = category;
        this.sqlState = sqlState;
    }
}

function categoryOf(code: string | undefined) {
    if (!code) return 'database error';
    if (code.startsWith('23')) return 'existing data conflicts with the change';
    if (code === '42501') return 'insufficient database privileges';
    if (code === '55P03') return 'lock timeout';
    if (code === '57014') return 'statement timeout';
    if (['42P07', '42710', '42701', '42P06'].includes(code)) return 'object already exists (schema was changed outside migrations)';
    if (code.startsWith('42')) return 'schema or syntax error';
    if (code.startsWith('08') || code.startsWith('57P')) return 'connection error';
    return 'database error';
}

/** Describes a driver error using only its SQLSTATE and object names, never the server's detail text (which can quote data). */
export function describeDatabaseError(error: unknown, context: string): DatabaseInitError {
    if (error instanceof DatabaseInitError) return error;
    const e = (error ?? {}) as { code?: unknown; table?: unknown; constraint?: unknown; column?: unknown };
    const code = typeof e.code === 'string' && /^[0-9A-Z]{5}$/.test(e.code) ? e.code : undefined;
    const object = [e.table, e.constraint, e.column].filter((value): value is string => typeof value === 'string' && /^[\w$]+$/.test(value)).join('/');
    return new DatabaseInitError(`${context} failed: ${categoryOf(code)}${code ? ` (SQLSTATE ${code})` : ''}${object ? ` [${object}]` : ''}.`, categoryOf(code), code);
}
