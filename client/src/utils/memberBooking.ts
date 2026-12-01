import type { ServiceRequest } from '../types/memberPortal';
import { shortDate } from './memberDates';

export const statuses: Record<ServiceRequest['status'], string> = {
    pending_confirmation: 'Pending Confirmation', confirmed: 'Confirmed', upcoming: 'Upcoming',
    ongoing: 'Ongoing', completed: 'Completed', cancelled: 'Cancelled', failed: 'Failed',
};

export const paymentStatuses: Record<ServiceRequest['paymentStatus'], string> = {
    not_requested: 'Payment not requested', pending: 'Payment pending', paid: 'Paid', failed: 'Payment failed', refunded: 'Refunded',
};

export function appointmentTime(iso: string) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'long' }).format(new Date(iso));
}

export function requestTime(request: Omit<ServiceRequest, 'collectionAddress'>) {
    if (request.scheduledAt) return appointmentTime(request.scheduledAt);
    if (request.preferredDate && request.preferredWindow) return `${shortDate(request.preferredDate)} · ${request.preferredWindow} preferred`;
    return 'Time to be arranged';
}

export function amountLabel(amountMinor: number, currency: 'INR') {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amountMinor / 100);
}

export function localAppointmentDate(iso: string) {
    const date = new Date(iso);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}
