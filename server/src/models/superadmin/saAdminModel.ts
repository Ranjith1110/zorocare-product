import type { PoolClient } from 'pg';
import type { Permissions } from '../../types/auth.js';
import pool from '../../config/db.js';

export interface AdminPayload {
    name: string;
    email: string;
    phone: string;
    password?: string;
    role: string;
    status: string;
    permissions?: Permissions;
}

export async function logActivityDb(client: PoolClient, actorName: string, action: string, role: string) {
    await client.query(
        'INSERT INTO admin_activities (admin_name, action, role) VALUES ($1, $2, $3)',
        [actorName, action, role],
    );
}

export const getRecentActivitiesDb = async () => {
    const query = `
        SELECT id, admin_name, action, role, created_at
        FROM admin_activities
        ORDER BY created_at DESC
        LIMIT 10
    `;
    const result = await pool.query(query);
    return result.rows;
};

export const getAllAdminsDb = async () => {
    const query = `
        SELECT id, name, email, phone, role, status, permissions, last_login, created_at
        FROM admins
        ORDER BY id DESC
    `;
    const result = await pool.query(query);
    return result.rows;
};

export const getAdminByEmailDb = async (email: string, excludeId?: string | number) => {
    let query = 'SELECT id FROM admins WHERE LOWER(email) = $1';
    const params: (string | number)[] = [email];

    if (excludeId) {
        query += ' AND id != $2';
        params.push(excludeId);
    }

    const result = await pool.query(query, params);
    return result.rows;
};

export const createAdminDb = async (client: PoolClient, data: AdminPayload, hashedPassword: string) => {
    const query = `
        INSERT INTO admins (name, email, phone, password, role, status, permissions)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, name, email, phone, role, status, permissions, created_at
    `;
    const values = [
        data.name,
        data.email,
        data.phone,
        hashedPassword,
        data.role,
        data.status,
        JSON.stringify(data.permissions || {})
    ];
    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const updateAdminDb = async (client: PoolClient, id: string, data: AdminPayload, hashedPassword?: string) => {
    let query: string;
    let values: (string | null)[];

    if (hashedPassword) {
        query = `
            UPDATE admins
            SET name = $1, email = $2, phone = $3, role = $4, status = $5, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($6, '{}'::jsonb), password = $7
            WHERE id = $8
            RETURNING id, name, email, phone, role, status, permissions
        `;
        values = [
            data.name,
            data.email,
            data.phone,
            data.role,
            data.status,
            data.permissions ? JSON.stringify(data.permissions) : null,
            hashedPassword,
            id
        ];
    } else {
        query = `
            UPDATE admins
            SET name = $1, email = $2, phone = $3, role = $4, status = $5, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($6, '{}'::jsonb)
            WHERE id = $7
            RETURNING id, name, email, phone, role, status, permissions
        `;
        values = [
            data.name,
            data.email,
            data.phone,
            data.role,
            data.status,
            data.permissions ? JSON.stringify(data.permissions) : null,
            id
        ];
    }

    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const deleteAdminDb = async (client: PoolClient, id: string) => {
    const query = 'DELETE FROM admins WHERE id = $1 RETURNING id, name, email';
    const result = await client.query<{ id: number }>(query, [id]);
    return result.rows[0];
};