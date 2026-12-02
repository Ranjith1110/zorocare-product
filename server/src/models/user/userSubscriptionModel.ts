import pool from '../../config/db.js';

export type SubscriptionPlanId = 'base' | 'standard' | 'premium' | 'ring_care';
export type SubscriptionStatus = 'Active' | 'Scheduled' | 'Upgraded' | 'Expired' | 'Cancelled';

export interface UserSubscription {
    id: number;
    invoice_id: string;
    user_id: number;
    plan_id: SubscriptionPlanId;
    plan_name: string;
    family_access: string;
    original_amount: number;
    credit_applied: number;
    amount: number;
    billing_cycle: string;
    payment_status: 'Paid' | 'Pending';
    status: SubscriptionStatus;
    start_date: string;
    end_date: string;
    created_at?: string;
}

export const initUserSubscriptionsDb = async (): Promise<void> => {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS user_subscriptions (
            id SERIAL PRIMARY KEY,
            invoice_id VARCHAR(40) UNIQUE NOT NULL,
            user_id INTEGER NOT NULL,
            plan_id VARCHAR(30) NOT NULL,
            plan_name VARCHAR(80) NOT NULL,
            family_access VARCHAR(60) NOT NULL,
            original_amount INTEGER,
            credit_applied INTEGER DEFAULT 0,
            amount INTEGER NOT NULL,
            billing_cycle VARCHAR(30) DEFAULT 'Annual',
            payment_status VARCHAR(20) DEFAULT 'Paid',
            status VARCHAR(20) DEFAULT 'Active',
            start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            end_date TIMESTAMP WITH TIME ZONE NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
    `;
    await pool.query(createTableQuery);

    // Safe auto-migration for existing tables
    await pool.query(`
        ALTER TABLE user_subscriptions
        ADD COLUMN IF NOT EXISTS original_amount INTEGER;
    `);
    await pool.query(`
        ALTER TABLE user_subscriptions
        ADD COLUMN IF NOT EXISTS credit_applied INTEGER DEFAULT 0;
    `);
};

/**
 * Automatically expires finished Active plans and promotes due Scheduled plans to Active.
 */
export const syncUserSubscriptionStatusesDb = async (userId: number): Promise<void> => {
    await pool.query(
        `UPDATE user_subscriptions
         SET status = 'Expired'
         WHERE user_id = $1 AND status = 'Active' AND end_date <= CURRENT_TIMESTAMP`,
        [userId]
    );

    const activeCheck = await pool.query(
        `SELECT id FROM user_subscriptions WHERE user_id = $1 AND status = 'Active' LIMIT 1`,
        [userId]
    );

    if (activeCheck.rows.length === 0) {
        await pool.query(
            `UPDATE user_subscriptions
             SET status = 'Active', payment_status = 'Paid'
             WHERE id = (
                 SELECT id FROM user_subscriptions
                 WHERE user_id = $1 AND status = 'Scheduled' AND start_date <= CURRENT_TIMESTAMP
                 ORDER BY start_date ASC
                 LIMIT 1
             )`,
            [userId]
        );
    }
};

export const getActiveSubscriptionByUserIdDb = async (
    userId: number
): Promise<UserSubscription | null> => {
    const result = await pool.query(
        `SELECT * FROM user_subscriptions
         WHERE user_id = $1 AND status = 'Active'
         ORDER BY created_at DESC
         LIMIT 1`,
        [userId]
    );
    return result.rows[0] || null;
};

export const getScheduledSubscriptionByUserIdDb = async (
    userId: number
): Promise<UserSubscription | null> => {
    const result = await pool.query(
        `SELECT * FROM user_subscriptions
         WHERE user_id = $1 AND status = 'Scheduled'
         ORDER BY start_date ASC
         LIMIT 1`,
        [userId]
    );
    return result.rows[0] || null;
};

export const getSubscriptionHistoryByUserIdDb = async (
    userId: number
): Promise<UserSubscription[]> => {
    const result = await pool.query(
        `SELECT * FROM user_subscriptions
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [userId]
    );
    return result.rows;
};

export const createImmediateSubscriptionDb = async (
    userId: number,
    data: {
        invoice_id: string;
        plan_id: SubscriptionPlanId;
        plan_name: string;
        family_access: string;
        original_amount: number;
        credit_applied: number;
        amount: number;
        billing_cycle: string;
        start_date: Date;
        end_date: Date;
    }
): Promise<UserSubscription> => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Mark existing active plan as Upgraded (with end_date = now)
        await client.query(
            `UPDATE user_subscriptions
             SET status = 'Upgraded', end_date = CURRENT_TIMESTAMP
             WHERE user_id = $1 AND status = 'Active'`,
            [userId]
        );

        // Cancel any previously scheduled future plan since user upgraded immediately
        await client.query(
            `UPDATE user_subscriptions
             SET status = 'Cancelled'
             WHERE user_id = $1 AND status = 'Scheduled'`,
            [userId]
        );

        const insertResult = await client.query(
            `INSERT INTO user_subscriptions
                (invoice_id, user_id, plan_id, plan_name, family_access, original_amount, credit_applied, amount, billing_cycle, payment_status, status, start_date, end_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Paid', 'Active', $10, $11)
             RETURNING *`,
            [
                data.invoice_id,
                userId,
                data.plan_id,
                data.plan_name,
                data.family_access,
                data.original_amount,
                data.credit_applied,
                data.amount,
                data.billing_cycle,
                data.start_date.toISOString(),
                data.end_date.toISOString(),
            ]
        );

        await client.query('COMMIT');
        return insertResult.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

export const createScheduledSubscriptionDb = async (
    userId: number,
    data: {
        invoice_id: string;
        plan_id: SubscriptionPlanId;
        plan_name: string;
        family_access: string;
        original_amount: number;
        amount: number;
        billing_cycle: string;
        start_date: Date;
        end_date: Date;
    }
): Promise<UserSubscription> => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Replace any existing scheduled plan with the new choice
        await client.query(
            `UPDATE user_subscriptions
             SET status = 'Cancelled'
             WHERE user_id = $1 AND status = 'Scheduled'`,
            [userId]
        );

        const insertResult = await client.query(
            `INSERT INTO user_subscriptions
                (invoice_id, user_id, plan_id, plan_name, family_access, original_amount, credit_applied, amount, billing_cycle, payment_status, status, start_date, end_date)
             VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, 'Pending', 'Scheduled', $9, $10)
             RETURNING *`,
            [
                data.invoice_id,
                userId,
                data.plan_id,
                data.plan_name,
                data.family_access,
                data.original_amount,
                data.amount,
                data.billing_cycle,
                data.start_date.toISOString(),
                data.end_date.toISOString(),
            ]
        );

        await client.query('COMMIT');
        return insertResult.rows[0];
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};

export const cancelScheduledSubscriptionDb = async (userId: number): Promise<boolean> => {
    const result = await pool.query(
        `UPDATE user_subscriptions
         SET status = 'Cancelled'
         WHERE user_id = $1 AND status = 'Scheduled'
         RETURNING id`,
        [userId]
    );
    return result.rows.length > 0;
};