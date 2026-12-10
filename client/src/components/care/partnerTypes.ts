import type { PartnerService, RequestService } from '../../../../server/src/care/partnerRules';

export type { PartnerService, RequestService };

export interface Partner {
    id: number; service: PartnerService; name: string; contact_person: string; mobile: string; alt_mobile: string | null; email: string; registration: string;
    address: string; locality: string; city: string; district: string; state: string; pin: string; latitude: string | null; longitude: string | null;
    hours: string | null; ambulance_types: string[]; availability: string; coverage: string[]; services: string[]; verified_at: string | null; active: boolean;
    created_at: string; has_image: boolean; has_document: boolean; requests?: number; lenses?: number;
}

/** What a signed-in user may see of a partner: no contact or registration data. */
export interface PublicPartner {
    id: number; name: string; locality: string; city: string; state: string; pin: string; hours: string | null;
    ambulance_types: string[]; availability: string; services: string[]; coverage: string[]; has_image: boolean;
}

export interface ServiceRequest {
    id: number; reference: string; service: RequestService; patient_name: string; contact: string; partner_id: number | null; partner_name: string | null; partner_city: string | null;
    service_name: string; pickup_address: string | null; pickup_city: string | null; pickup_pin: string | null; destination: string | null;
    preferred_date: string | null; preferred_time: string | null; notes: string | null; status: string; status_reason: string | null;
    created_at: string; updated_at: string; assigned_at: string | null; confirmed_at: string | null; started_at: string | null; completed_at: string | null; closed_at: string | null;
    user_name?: string;
    partner_address?: string; partner_mobile?: string; partner_availability?: string; partner_coverage?: string[]; account_phone?: string;
    log?: { from: string | null; to: string; note: string | null; at: string; actor: string }[];
}

export interface NriPackage {
    id: number; name: string; description: string | null; category: string; smart_ring: boolean; country: string; currency: string;
    country_price: string; inr_price: string; services: string[]; duration: string; active: boolean; has_image: boolean; requests?: number; created_at: string;
}

export interface NriRequest {
    id: number; reference: string; customer_name: string; country: string; mobile: string; email: string; contact_method: string; requested_service: string;
    package_id: number | null; package_name: string | null; package_currency: string | null; package_country_price: string | null; package_inr_price: string | null;
    beneficiary_name: string; beneficiary_relation: string; beneficiary_age: number | null; service_city: string; service_pin: string; message: string | null;
    lead_status: string; service_status: string; service_date: string | null; assigned_admin_id: number | null; assigned_admin: string | null;
    created_at: string; updated_at: string; closed_at: string | null;
    activity?: { kind: string; note: string | null; from?: string | null; to?: string | null; at: string; actor?: string }[];
    timeline?: { kind: string; to: string | null; at: string }[];
}

export interface Lens {
    id: number; partner_id: number; partner_name: string; partner_city: string; name: string; lens_type: string; brand: string; manufacturer: string | null;
    material: string | null; coating: string | null; specification: string | null; actual_price: string; offer_price: string; quantity: number;
    description: string | null; requires_prescription: boolean; active: boolean; has_image: boolean;
}

export interface OpticalOrder {
    id: number; reference: string; patient_name: string; contact: string; partner_id: number; partner_name: string; partner_city: string; lens_id: number | null;
    lens_name: string; lens_type: string; lens_brand: string; lens_specification: string | null; quantity: number; unit_price: string; total_amount: string;
    requires_prescription: boolean; prescription_status: string; has_prescription_file: boolean; rx_verified_at: string | null; fulfilment: string; address: string | null;
    pin: string | null; status: string; created_at: string; user_name?: string; prescription?: Prescription | null; confirmed_at?: string | null; completed_at?: string | null;
}

export interface Dependent { id: number; name: string; relation: string }
export interface Profile { name: string; phone: string | null; pincode: string | null; location: string | null; email?: string }

export interface Prescription { od?: Record<string, string>; os?: Record<string, string>; pd?: string }
