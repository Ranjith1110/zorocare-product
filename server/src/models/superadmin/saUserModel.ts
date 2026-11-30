import type { PoolClient } from 'pg';
import type { Permissions } from '../../types/auth.js';
import pool from '../../config/db.js';

export interface UserPayload {
    name: string;
    employee_id?: string;
    phone: string;
    email: string;
    dependent_type: string;
    location: string;
    pincode: string;
    password?: string;
    status: string;
    permissions?: Permissions;
}

export const getAllUsersDb = async () => {
    const query = `
        SELECT id, name, employee_id, phone, email, dependent_type, location, pincode,
               status, type, organization, dependents, permissions, created_at
        FROM platform_users
        ORDER BY id DESC
    `;
    const result = await pool.query(query);
    return result.rows;
};

export const getUserByEmailDb = async (email: string, excludeId?: string | number) => {
    let query = 'SELECT id FROM platform_users WHERE LOWER(email) = $1';
    const params: (string | number)[] = [email];

    if (excludeId) {
        query += ' AND id != $2';
        params.push(excludeId);
    }

    const result = await pool.query(query, params);
    return result.rows;
};

export const createUserDb = async (client: PoolClient, data: UserPayload, hashedPassword: string) => {
    const query = `
        INSERT INTO platform_users
        (name, employee_id, phone, email, dependent_type, location, pincode, password, status, permissions)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id, name, email, phone, status, created_at
    `;
    const values = [
        data.name,
        data.employee_id || '',
        data.phone,
        data.email,
        data.dependent_type || 'Self',
        data.location || '',
        data.pincode || '',
        hashedPassword,
        data.status || 'Active',
        JSON.stringify(data.permissions || {})
    ];
    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const updateUserDb = async (client: PoolClient, id: string, data: UserPayload, hashedPassword?: string) => {
    let query: string;
    let values: (string | null)[];

    if (hashedPassword) {
        query = `
            UPDATE platform_users
            SET name=$1, employee_id=$2, phone=$3, email=$4, dependent_type=$5, location=$6, pincode=$7,
                status=$8, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($9, '{}'::jsonb), password=$10
            WHERE id=$11 RETURNING id, name, email
        `;
        values = [
            data.name, data.employee_id || '', data.phone, data.email, data.dependent_type || 'Self',
            data.location || '', data.pincode || '', data.status || 'Active',
            data.permissions ? JSON.stringify(data.permissions) : null, hashedPassword, id
        ];
    } else {
        query = `
            UPDATE platform_users
            SET name=$1, employee_id=$2, phone=$3, email=$4, dependent_type=$5, location=$6, pincode=$7,
                status=$8, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($9, '{}'::jsonb)
            WHERE id=$10 RETURNING id, name, email
        `;
        values = [
            data.name, data.employee_id || '', data.phone, data.email, data.dependent_type || 'Self',
            data.location || '', data.pincode || '', data.status || 'Active',
            data.permissions ? JSON.stringify(data.permissions) : null, id
        ];
    }

    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const deleteUserDb = async (client: PoolClient, id: string) => {
    const query = 'DELETE FROM platform_users WHERE id = $1 RETURNING id, name, email';
    const result = await client.query<{ id: number }>(query, [id]);
    return result.rows[0];
};