import pool from '../config/db.js';
import { accountTables, activeStatus } from '../constants/access.js';
import type { AccountGroup, PersonalDashboard } from '../types/dashboard.js';

interface AggregateRow {
    group_name: AccountGroup;
    bucket: 'status' | 'day' | 'memberType';
    label: string;
    count: string;
}

export async function readDashboardAggregates(groups: AccountGroup[], from: string, until: string) {
    if (!groups.length) return [];
    // Identifiers and literals come from the server's fixed account group allowlist.
    const sources = groups.map(group => `
        SELECT '${group}' AS group_name, status, created_at, ${group === 'user' ? "NULLIF(BTRIM(type), '')" : 'NULL::text'} AS member_type
        FROM ${accountTables[group]}
    `).join(' UNION ALL ');

    const { rows } = await pool.query<AggregateRow>(`
        WITH accounts AS (${sources})
        SELECT group_name, 'status' AS bucket,
            CASE WHEN status = $3 THEN 'active'
                WHEN status IN ('Inactive', 'Blocked') THEN 'inactive'
                ELSE 'other' END AS label,
            COUNT(*) AS count
        FROM accounts GROUP BY group_name, label
        UNION ALL
        SELECT group_name, 'day',
            TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS label, COUNT(*)
        FROM accounts WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz
        GROUP BY group_name, label
        UNION ALL
        SELECT group_name, 'memberType',
            CASE WHEN member_type IN ('Direct', 'Corporate', 'Insurance') THEN member_type
                ELSE 'Other or unspecified' END AS label, COUNT(*)
        FROM accounts WHERE group_name = 'user'
        GROUP BY group_name, label
    `, [from + 'T00:00:00Z', until + 'T00:00:00Z', activeStatus]);
    return rows;
}

export async function readDashboardActivity() {
    const { rows } = await pool.query<{ id: number; action: string; created_at: Date | null }>(
        'SELECT id, action, created_at FROM admin_activities ORDER BY created_at DESC NULLS LAST, id DESC LIMIT 10',
    );
    return rows;
}

export async function readOwnDashboardAccount(role: PersonalDashboard['role'], id: number) {
    const fields = role === 'corporate' ? 'status, created_at, employee_count' : 'status, created_at';
    const { rows } = await pool.query<{ status: string; created_at: Date | null; employee_count?: string }>(
        `SELECT ${fields} FROM ${accountTables[role]} WHERE id = $1 AND status = $2`,
        [id, activeStatus],
    );
    return rows[0];
}
