import type { PoolClient } from 'pg';
import type { Permissions } from '../../types/auth.js';
import pool from '../../config/db.js';

export interface BrokerPayload {
    name: string;
    spoc_name: string;
    email: string;
    contact: string;
    location: string;
    pincode: string;
    irdia_number: string;
    logo_url?: string;
    password?: string;
    status: string;
    permissions?: Permissions;
}

export const getAllBrokersDb = async () => {
    const query = `
        SELECT id, name, spoc_name, email, contact, location, pincode, irdia_number, logo_url,
               status, policies_sold, corporates_count, total_users, total_premium, permissions, created_at
        FROM insurance_brokers
        ORDER BY id DESC
    `;
    const result = await pool.query(query);
    return result.rows;
};

export const getBrokerByEmailDb = async (email: string, excludeId?: string | number) => {
    let query = 'SELECT id FROM insurance_brokers WHERE LOWER(email) = $1';
    const params: (string | number)[] = [email];

    if (excludeId) {
        query += ' AND id != $2';
        params.push(excludeId);
    }

    const result = await pool.query(query, params);
    return result.rows;
};

export const createBrokerDb = async (client: PoolClient, data: BrokerPayload, hashedPassword: string) => {
    const query = `
        INSERT INTO insurance_brokers
        (name, spoc_name, email, contact, location, pincode, irdia_number, logo_url, password, status, permissions)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id, name, email, contact, location, status, created_at
    `;
    const values = [
        data.name, data.spoc_name, data.email, data.contact, data.location,
        data.pincode, data.irdia_number, data.logo_url || '', hashedPassword,
        data.status, JSON.stringify(data.permissions || {})
    ];
    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const updateBrokerDb = async (client: PoolClient, id: string, data: BrokerPayload, hashedPassword?: string) => {
    let query: string;
    let values: (string | null)[];

    // FIXED: Mapped logo_url correctly in both UPDATE statements
    if (hashedPassword) {
        query = `
            UPDATE insurance_brokers
            SET name=$1, spoc_name=$2, email=$3, contact=$4, location=$5, pincode=$6,
                irdia_number=$7, status=$8, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($9, '{}'::jsonb), password=$10, logo_url = COALESCE($11, logo_url)
            WHERE id=$12 RETURNING id, name, email
        `;
        values = [
            data.name, data.spoc_name, data.email, data.contact, data.location,
            data.pincode, data.irdia_number, data.status, data.permissions ? JSON.stringify(data.permissions) : null,
            hashedPassword, data.logo_url ?? null, id
        ];
    } else {
        query = `
            UPDATE insurance_brokers
            SET name=$1, spoc_name=$2, email=$3, contact=$4, location=$5, pincode=$6,
                irdia_number=$7, status=$8, permissions = COALESCE(permissions, '{}'::jsonb) || COALESCE($9, '{}'::jsonb), logo_url = COALESCE($10, logo_url)
            WHERE id=$11 RETURNING id, name, email
        `;
        values = [
            data.name, data.spoc_name, data.email, data.contact, data.location,
            data.pincode, data.irdia_number, data.status, data.permissions ? JSON.stringify(data.permissions) : null,
            data.logo_url ?? null, id
        ];
    }

    const result = await client.query<{ id: number }>(query, values);
    return result.rows[0];
};

export const deleteBrokerDb = async (client: PoolClient, id: string) => {
    const query = 'DELETE FROM insurance_brokers WHERE id = $1 RETURNING id, name, email';
    const result = await client.query<{ id: number }>(query, [id]);
    return result.rows[0];
};