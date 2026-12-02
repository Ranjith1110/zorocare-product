import pool from '../../config/db.js';

export interface UserDependent {
    id: number;
    user_id: number;
    name: string;
    relation: string;
    age: number;
    gender: string;
    phone: string;
    email?: string | null;
    blood_group?: string | null;
    location?: string | null;
    avatar?: string | null;
    created_at?: string;
}

export const initUserDependentsDb = async (): Promise<void> => {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS user_dependents (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            name VARCHAR(120) NOT NULL,
            relation VARCHAR(50) NOT NULL,
            age INTEGER NOT NULL,
            gender VARCHAR(20) NOT NULL,
            phone VARCHAR(30) NOT NULL,
            email VARCHAR(255),
            blood_group VARCHAR(10),
            location VARCHAR(255),
            avatar TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
    `;
    await pool.query(createTableQuery);
};

export const getDependentsByUserIdDb = async (userId: number): Promise<UserDependent[]> => {
    const result = await pool.query(
        'SELECT * FROM user_dependents WHERE user_id = $1 ORDER BY created_at ASC',
        [userId]
    );
    return result.rows;
};

export const countDependentsByUserIdDb = async (userId: number): Promise<number> => {
    const result = await pool.query(
        'SELECT COUNT(*)::int AS total FROM user_dependents WHERE user_id = $1',
        [userId]
    );
    return result.rows[0]?.total || 0;
};

export const createDependentDb = async (
    userId: number,
    data: {
        name: string;
        relation: string;
        age: number;
        gender: string;
        phone: string;
        email?: string | null;
        blood_group?: string | null;
        location?: string | null;
        avatar?: string | null;
    }
): Promise<UserDependent> => {
    const result = await pool.query(
        `INSERT INTO user_dependents
            (user_id, name, relation, age, gender, phone, email, blood_group, location, avatar)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
            userId,
            data.name,
            data.relation,
            data.age,
            data.gender,
            data.phone,
            data.email || null,
            data.blood_group || null,
            data.location || null,
            data.avatar || null,
        ]
    );
    return result.rows[0];
};

export const updateDependentDb = async (
    id: number,
    userId: number,
    data: {
        name: string;
        relation: string;
        age: number;
        gender: string;
        phone: string;
        email?: string | null;
        blood_group?: string | null;
        location?: string | null;
        avatar?: string | null;
    }
): Promise<UserDependent | null> => {
    const result = await pool.query(
        `UPDATE user_dependents
         SET name = $1,
             relation = $2,
             age = $3,
             gender = $4,
             phone = $5,
             email = $6,
             blood_group = $7,
             location = $8,
             avatar = $9
         WHERE id = $10 AND user_id = $11
         RETURNING *`,
        [
            data.name,
            data.relation,
            data.age,
            data.gender,
            data.phone,
            data.email || null,
            data.blood_group || null,
            data.location || null,
            data.avatar || null,
            id,
            userId,
        ]
    );
    return result.rows[0] || null;
};

export const deleteDependentDb = async (id: number, userId: number): Promise<boolean> => {
    const result = await pool.query(
        'DELETE FROM user_dependents WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId]
    );
    return result.rows.length > 0;
};