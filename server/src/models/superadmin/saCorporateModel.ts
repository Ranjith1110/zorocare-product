import type { PoolClient } from 'pg';
import type { Permissions } from '../../types/auth.js';
import pool from '../../config/db.js';

export interface CorporatePayload {
    name: string;
    spoc_name: string;
    email: string;
    contact: string;
    location: string;
    employee_count: string;
    logo_url?: string;
    password?: string;
    status: string;
    permissions?: Permissions;
}

export const getAllCorporatesDb = async () => {
    const query = `
        SELECT id, name, spoc_name, email, contact, location, employee_count, logo_url,
               status, broker_assigned, premium, permissions, created_at
        FROM corporates
        ORDER BY id DESC
    `;
    const result = await pool.query(query);
    return result.rows;
};

export const getCorporateByEmailDb = async (email: string, excludeId?: string | number) => {
    let query = 'SELECT id FROM corporates WHERE LOWER(email) = $1';
    const params: (string | number)[] = [email];

    if (excludeId) {
        query += ' AND id != $2';
        params.push(excludeId);
    }

    const result = await pool.query(query, params);
    return result.rows;
};

export const createCorporateDb = async (client: PoolClient, data: CorporatePayload, hashedPassword: string) => {
    const query = `
        INSERT INTO corporates
        (name, spoc_name, email, contact, location, employee_count, logo_url, password, status, permissions)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING id, name, email, contact, location, status, created_at
    `;
    const values = [
        data.name, data.spoc_name, data.email, data.contact, data.location,
        data.employee_count, data.logo_url || '', hashedPassword,
        data.status, JSON.stringify(data.permissions || {})
    ];
    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const updateCorporateDb = async (client: PoolClient, id: string, data: CorporatePayload, hashedPassword?: string) => {
    let query: string;
    let values: (string | null)[];

    // FIXED: Now mapping logo_url correctly in both UPDATE statements
    if (hashedPassword) {
        query = `
            UPDATE corporates
            SET name=$1, spoc_name=$2, email=$3, contact=$4, location=$5, employee_count=$6,
                status=$7, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($8, '{}'::jsonb), password=$9, logo_url = COALESCE($10, logo_url)
            WHERE id=$11 RETURNING id, name, email
        `;
        values = [
            data.name, data.spoc_name, data.email, data.contact, data.location,
            data.employee_count, data.status, data.permissions ? JSON.stringify(data.permissions) : null,
            hashedPassword, data.logo_url ?? null, id
        ];
    } else {
        query = `
            UPDATE corporates
            SET name=$1, spoc_name=$2, email=$3, contact=$4, location=$5, employee_count=$6,
                status=$7, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($8, '{}'::jsonb), logo_url = COALESCE($9, logo_url)
            WHERE id=$10 RETURNING id, name, email
        `;
        values = [
            data.name, data.spoc_name, data.email, data.contact, data.location,
            data.employee_count, data.status, data.permissions ? JSON.stringify(data.permissions) : null,
            data.logo_url ?? null, id
        ];
    }

    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const deleteCorporateDb = async (client: PoolClient, id: string) => {
    const query = 'DELETE FROM corporates WHERE id = $1 RETURNING id, name, email';
    const result = await client.query<{ id: number }>(query, [id]);
    return result.rows[0];
};