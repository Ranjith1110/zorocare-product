export interface Clinic {
    id: number; name: string; provider_type: string; registration: string | null; contact_person: string | null; mobile: string | null; email: string | null;
    city: string; state: string; pin: string; locality: string | null; district: string | null; active: boolean; verified_at: string | null;
    accepting_bookings: boolean; created_at: string; has_image: boolean;
    description?: string; designation?: string | null; alt_mobile?: string | null; website?: string | null; address?: string; country?: string;
    latitude?: number | null; longitude?: number | null; operating_days?: string[] | null; opening_time?: string | null; closing_time?: string | null;
    clinic_visit?: boolean; supports_home_collection?: boolean; has_document?: boolean; updated_at?: string;
}
export interface ClinicPage { items: Clinic[]; total: number; page: number; pageSize: number; hasMore: boolean }
export interface Overview {
    total_clinics: number; active_clinics: number; checkups_this_month: number; checkups_last_month: number;
    reports_generated: number; reports_this_month: number; reports_last_month: number; checkups_completed: number; completed_this_month: number; completed_last_month: number;
}
export interface BookingRow {
    id: number; booking_code: string; patient_name: string; package_id: number; package_name: string; booking_type: string; booking_type_label: string;
    appointment_date: string; appointment_slot: string; status: 'pending' | 'confirmed' | 'completed' | 'cancelled'; created_at: string;
    parameters?: string[]; address?: string | null; pin?: string | null; fasting_confirmed?: boolean; checkup_reference?: string | null; checkup_status?: string | null;
}
export interface CheckupRow {
    id: number; reference: string; status: string; status_label: string; booking_id: number; booking_code: string; patient_name: string; package_name: string;
    parameter_count: number; booking_type: string; booking_type_label: string; appointment_date: string; appointment_slot: string; employee_id: number | null;
    employee_name: string | null; completed_at: string | null; report_status: string | null;
}
export interface ReportRow {
    id: number; reference: string; checkup_id: number; checkup_reference: string; booking_code: string; version: number; status: 'draft' | 'released' | 'superseded';
    file_name: string; file_mime: string; file_size: number; notes: string; uploaded_at: string; released_at: string | null; patient_name: string; package_name: string;
    appointment_date: string; uploaded_by: string | null;
}
export interface Employee {
    id: number; employee_code: string; name: string; designation: string; department: string; mobile: string; email: string; joining_date: string | null;
    status: 'active' | 'inactive'; registration: string; package_ids: number[]; has_image: boolean; has_document: boolean;
}
export interface ServiceRow {
    id: number; name: string; kind: string; booking_type: string | null; booking_type_label: string | null; package_active: boolean; clinic_active: boolean;
    actual_price: string | null; offer_price: string | null; parameter_count: number;
}
export interface ClinicSettings {
    id: number; operatingDays: string[]; openingTime: string; closingTime: string; clinicVisit: boolean; homeCollection: boolean;
    acceptingBookings: boolean; verified: boolean; active: boolean;
}
export interface DashboardData {
    bookings: { total: number; today: number; upcoming: number; completed: number; pending: number; confirmed: number; cancelled: number };
    checkups: { pending: number; completed: number }; reports: number; activeEmployees: number; activeServices: number;
    today: { id: number; booking_code: string; patient_name: string; package_name: string; appointment_slot: string; status: string }[];
    upcoming: { id: number; booking_code: string; patient_name: string; package_name: string; appointment_date: string; appointment_slot: string; status: string }[];
    recentCheckups: { id: number; reference: string; status: string; patient_name: string; package_name: string; appointment_date: string }[];
    recentReports: { id: number; reference: string; status: string; version: number; uploaded_at: string; patient_name: string; package_name: string }[];
    services: { label: string; count: number; completed: number }[];
    activity: { action: string; created_at: string }[];
}
export type TabKey = 'dashboard' | 'bookings' | 'checkups' | 'reports' | 'employees' | 'services' | 'settings';
export const tabs: { key: TabKey; label: string }[] = [
    { key: 'dashboard', label: 'Clinic Dashboard' }, { key: 'bookings', label: 'Bookings' }, { key: 'checkups', label: 'Checkups' }, { key: 'reports', label: 'Reports' },
    { key: 'employees', label: 'Employees' }, { key: 'services', label: 'Services' }, { key: 'settings', label: 'Settings' },
];
export interface Scope { role: 'admin' | 'superadmin'; clinic: Clinic; rev: number; bump: () => void }

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || '?';
export const standing = (clinic: Pick<Clinic, 'active' | 'verified_at' | 'registration'>) =>
    clinic.active ? 'Active' : !clinic.verified_at && clinic.registration ? 'Pending verification' : 'Inactive';
export const location = (clinic: Pick<Clinic, 'city' | 'state'>) => clinic.city + ', ' + clinic.state;
export const day = (value: string) => new Date(value + (value.length === 10 ? 'T00:00:00' : '')).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
