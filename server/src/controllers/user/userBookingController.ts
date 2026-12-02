import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import {
    createUserBookingDb,
    getUserBookingsByUserIdDb,
    cancelUserBookingDb,
} from '../../models/user/userBookingModel.js';

export const getUserBookings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        const bookings = await getUserBookingsByUserIdDb(userId);
        res.status(200).json({ success: true, data: bookings });
    } catch (error) {
        console.error('Get User Bookings Error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch bookings.' });
    }
};

export const createUserBooking = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        const {
            serviceId,
            serviceTitle,
            consultationType,
            speciality,
            patientName,
            bookingDate,
            bookingTime,
            mode,
            paymentType,
            paymentMethod,
            amount,
        } = req.body;

        if (!serviceId || !serviceTitle || !consultationType || !bookingDate || !bookingTime) {
            res.status(400).json({
                success: false,
                message: 'Service details, consultation type, date, and time are required.',
            });
            return;
        }

        const bookingCode = `ZC-${Math.floor(100000 + Math.random() * 900000)}`;
        const resolvedPaymentType: 'Sponsored' | 'Paid' =
            paymentType === 'Sponsored' ? 'Sponsored' : 'Paid';

        const booking = await createUserBookingDb(userId, {
            booking_code: bookingCode,
            service_id: String(serviceId),
            service_title: String(serviceTitle).trim(),
            consultation_type: String(consultationType).trim(),
            speciality: speciality ? String(speciality).trim() : null,
            patient_name: patientName?.trim() || 'Self',
            booking_date: String(bookingDate).trim(),
            booking_time: String(bookingTime).trim(),
            mode: mode?.trim() || 'Online (Video Call)',
            payment_type: resolvedPaymentType,
            payment_method:
                resolvedPaymentType === 'Sponsored'
                    ? 'Insurance Sponsored'
                    : paymentMethod?.trim() || 'UPI',
            amount: resolvedPaymentType === 'Sponsored' ? 0 : Number(amount) || 0,
        });

        res.status(201).json({
            success: true,
            message: 'Consultation booked successfully.',
            data: booking,
        });
    } catch (error) {
        console.error('Create User Booking Error:', error);
        res.status(500).json({ success: false, message: 'Failed to create booking.' });
    }
};

export const cancelUserBooking = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        const bookingId = Number(req.params.id);

        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        if (!bookingId || Number.isNaN(bookingId)) {
            res.status(400).json({ success: false, message: 'Invalid booking ID.' });
            return;
        }

        const cancelled = await cancelUserBookingDb(bookingId, userId);
        if (!cancelled) {
            res.status(404).json({ success: false, message: 'Booking not found.' });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Booking cancelled successfully.',
            data: cancelled,
        });
    } catch (error) {
        console.error('Cancel User Booking Error:', error);
        res.status(500).json({ success: false, message: 'Failed to cancel booking.' });
    }
};