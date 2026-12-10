export interface Provider {
    id:number; name:string; provider_type:'Hospital'|'Diagnostic Centre'; city:string; state:string; pin:string; address:string;
    supports_home_collection:boolean; active:boolean; packages?:number;
}
export interface PackageProvider { id:number; name:string; type:string; city:string; active:boolean }
export interface HealthPackage {
    id:number; kind:'customized'|'sponsored'; name:string; actual_price:string|null; offer_price:string|null;
    booking_type:'clinic_visit'|'home_collection'|null; active:boolean; created_at:string; version:number; has_image:boolean;
    parameter_count:number; providers:PackageProvider[]; parameters?:string[];
    sponsor:{kind:'corporate'|'insurance';id:number|null;name:string|null;restricted:boolean}|null;
}
export interface HealthBooking {
    id:number; booking_code:string; user_name?:string; patient_name:string; package_id:number; package_name:string; package_kind:'customized'|'sponsored';
    provider_name:string; provider_city:string; booking_type:'clinic_visit'|'home_collection'; booking_type_label:string; appointment_date:string;
    appointment_slot:string; status:'pending'|'confirmed'|'completed'|'cancelled'; charged_amount:string; created_at:string;
    confirmed_at?:string|null; completed_at?:string|null; cancelled_at?:string|null; parameters?:string[]; address?:string|null; pin?:string|null;
    actual_price?:string|null; offer_price?:string|null; fasting_confirmed?:boolean;
    sponsor?:{kind:string;name:string|null;restricted:boolean}|null;
}
export interface Organization { id:number; name:string; location:string|null; status:string }
export interface Program {
    id:number; service:'care'|'wellness'; name:string; services:string; price:string; billing_cycle:'Monthly'|'Quarterly'|'Annually';
    active:boolean; version:number; has_image:boolean; enrollments:number; active_enrollments:number;
}
export interface Enrollment {
    id:number; reference:string; user_name:string; program_name:string; organization:string|null; status:'active'|'completed'|'cancelled';
    enrolled_at:string; starts_on:string|null; completed_at:string|null;
}
export interface SettingItem { key:string; title:string; desc:string; effect:string; enabled:boolean }
