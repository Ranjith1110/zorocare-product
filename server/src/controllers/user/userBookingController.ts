import { FieldError, checkFields, dateRule, intRule, oneOf, optionalId, textRule, timeRule } from '../../care/validationRules.js';
import pool from '../../config/db.js';
import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import {
    createUserBookingDb,
    getUserBookingsByUserIdDb,
    cancelUserBookingDb,
    BookingLinkedError,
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

// The existing sponsored-benefit path supplies locale-formatted date/time values.
function consultationDate(value:unknown) {
    const date=textRule('Preferred date',40)(value);
    if(!/^[A-Za-z]{3}, [A-Za-z]{3} \d{1,2}, \d{4}$/.test(date)) return dateRule('preferred date',false)(date);
    const match=/^([A-Za-z]{3}), ([A-Za-z]{3}) (\d{1,2}), (\d{4})$/.exec(date);
    const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    if(!match||!months.includes(match[2]))throw new Error('Enter a valid preferred date.');
    dateRule('preferred date',false)(match[4]+'-'+String(months.indexOf(match[2])+1).padStart(2,'0')+'-'+match[3].padStart(2,'0'));
    return date;
}

function consultationTime(value:unknown) {
    const time=textRule('Preferred time',30)(value);
    if(/^(?:0?[1-9]|1[0-2]):[0-5]\d (?:AM|PM)$/i.test(time))return time;
    return timeRule(time);
}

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
            dependentId,
            bookingDate,
            bookingTime,
            mode,
            paymentType,
            paymentMethod,
            amount,
        } = req.body;

        if (!serviceId || (!['tele-consultation','specialist-consult'].includes(serviceId) && (!serviceTitle || !consultationType || !bookingDate || !bookingTime))) {
            res.status(400).json({
                success: false,
                message: 'Service details, consultation type, date, and time are required.',
            });
            return;
        }

        if (serviceId==='full-body-checkup') {
            res.status(409).json({ success:false, message:'Book health checkups from the Health Checkup page.' });
            return;
        }
        const isConsultation=serviceId==='tele-consultation'||serviceId==='specialist-consult';
        const validated=isConsultation?checkFields({
            serviceTitle:textRule('Consultation title',150),consultationType:textRule('Consultation type',80),
            speciality:textRule('Specialization',100,true),patientName:textRule('Patient name',120,true,{meaningful:true}),
            dependentId:optionalId,bookingDate:consultationDate,bookingTime:consultationTime,
            mode:textRule('Consultation mode',60,true),paymentType:oneOf(['Paid','Sponsored'],'Payment type'),
            paymentMethod:textRule('Payment method',50,true),amount:intRule('Amount',0,2147483647),
        },{
            serviceTitle,consultationType,speciality,patientName,dependentId,bookingDate,bookingTime,mode,paymentMethod,
            paymentType:paymentType??'Paid',amount:amount??0,
        }):null;
        let verifiedDependentId: number|undefined;
        let patient = typeof patientName === 'string' ? patientName.trim() || 'Self' : 'Self';
        if (validated ? validated.dependentId!==null : dependentId!==undefined) {
            const id = validated?.dependentId ?? (typeof dependentId === 'string' && /^\d+$/.test(dependentId) ? Number(dependentId) : dependentId);
            if (!Number.isSafeInteger(id) || Number(id) < 1 || Number(id) > 2147483647) {
                res.status(400).json({ success: false, message: 'Invalid dependent.' });
                return;
            }
            const { rows } = await pool.query('SELECT name FROM user_dependents WHERE id=$1 AND user_id=$2', [id, userId]);
            if (!rows[0]) {
                res.status(404).json({ success: false, message: 'Dependent not found.', fields:{dependentId:'Select one of your dependents.'} });
                return;
            }
            patient = rows[0].name;
            verifiedDependentId = Number(id);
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
            patient_name: patient,
            dependent_id: verifiedDependentId,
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
        if(error instanceof FieldError) {
            res.status(error.status).json({success:false,message:error.message,fields:error.fields});
            return;
        }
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
        if (error instanceof BookingLinkedError) {
            res.status(409).json({ success:false, message:'Manage this booking from its online consultation.' });
            return;
        }
        console.error('Cancel User Booking Error:', error);
        res.status(500).json({ success: false, message: 'Failed to cancel booking.' });
    }
};
