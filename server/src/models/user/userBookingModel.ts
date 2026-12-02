import pool from '../../config/db.js';

export interface UserServiceBooking {
    id: number;
    booking_code: string;
    user_id: number;
    service_id: string;
    service_title: string;
    consultation_type: string;
    speciality?: string | null;
    patient_name: string;
    booking_date: string;
    booking_time: string;
    mode: string;
    payment_type: 'Sponsored' | 'Paid';
    payment_method: string;
    amount: number;
    status: 'Confirmed' | 'Completed' | 'Cancelled';
    created_at?: string;
}

export const initUserBookingsDb = async (): Promise<void> => {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS user_service_bookings (
            id SERIAL PRIMARY KEY,
            booking_code VARCHAR(30) UNIQUE NOT NULL,
            user_id INTEGER NOT NULL,
            service_id VARCHAR(60) NOT NULL,
            service_title VARCHAR(150) NOT NULL,
            consultation_type VARCHAR(80) NOT NULL,
            speciality VARCHAR(100),
            patient_name VARCHAR(120) NOT NULL,
            booking_date VARCHAR(40) NOT NULL,
            booking_time VARCHAR(30) NOT NULL,
            mode VARCHAR(60) DEFAULT 'Online (Video Call)',
            payment_type VARCHAR(20) NOT NULL,
            payment_method VARCHAR(50) NOT NULL,
            amount INTEGER DEFAULT 0,
            status VARCHAR(30) DEFAULT 'Confirmed',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
    `;
    await pool.query(createTableQuery);
};

export const createUserBookingDb = async (
    userId: number,
    data: {
        booking_code: string;
        service_id: string;
        service_title: string;
        consultation_type: string;
        speciality?: string | null;
        patient_name: string;
        booking_date: string;
        booking_time: string;
        mode: string;
        payment_type: 'Sponsored' | 'Paid';
        payment_method: string;
        amount: number;
    }
): Promise<UserServiceBooking> => {
    const result = await pool.query(
        `INSERT INTO user_service_bookings
            (booking_code, user_id, service_id, service_title, consultation_type, speciality,
             patient_name, booking_date, booking_time, mode, payment_type, payment_method, amount, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'Confirmed')
         RETURNING *`,
        [
            data.booking_code,
            userId,
            data.service_id,
            data.service_title,
            data.consultation_type,
            data.speciality || null,
            data.patient_name,
            data.booking_date,
            data.booking_time,
            data.mode,
            data.payment_type,
            data.payment_method,
            data.amount,
        ]
    );
    return result.rows[0];
};

export const getUserBookingsByUserIdDb = async (userId: number): Promise<UserServiceBooking[]> => {
    const result = await pool.query(
        'SELECT * FROM user_service_bookings WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
    );
    return result.rows;
};

export const cancelUserBookingDb = async (
    bookingId: number,
    userId: number
): Promise<UserServiceBooking | null> => {
    const result = await pool.query(
        `UPDATE user_service_bookings
         SET status = 'Cancelled'
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [bookingId, userId]
    );
    return result.rows[0] || null;
};