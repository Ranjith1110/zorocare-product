export interface Doctor {
    id:number; name:string; mobile:string; email:string; specialty:string; registration:string;
    active:boolean; available:boolean; activated:boolean; verified_at:string|null; consultation_count:number;
}
export interface Consultation {
    id:number; reference:string; doctor_name:string; patient_name:string|null; patient_age:number|null; patient_gender:string|null;
    specialty:string; mode:'voice'|'video'; status:string; prescription_status:string;
    requested_at:string; accepted_at:string|null; started_at:string|null; completed_at:string|null; history?: Timeline[];
}
export interface Timeline { action:string; created_at:string }
export interface PrescriptionRow {
    id:number; reference:string; consultation_id:number; consultation_reference:string; patient_name:string|null;
    doctor_name:string; specialty:string; submitted_at:string|null;
}
export interface Medicine {
    name:string; strength:string; dosage:string; frequency:string; duration:string; route:string; instructions:string;
}
export interface Draft {
    assessment:string; notes:string; advice:string; followUp:string; medicines:Medicine[];
}
export interface Store {
    id:number;name:string;contact:string;mobile:string;email:string;licence:string;gst:string;address:string;
    locality:string;city:string;district:string;state:string;pin:string;latitude:string|null;longitude:string|null;
    hours:string;active:boolean;verified_at:string|null;listings:number;orders:number;
}
export interface InventoryItem {
    id:number;store_id:number;store_name?:string;name:string;generic:string;brand:string;category:string;manufacturer:string;
    strength:string;form:string;pack:string;batch:string;expiry:string|null;mrp:number;price:number;stock:number;
    requires_rx:boolean;active:boolean;version:number;
}
export interface Order {
    id:number;reference:string;status:string;source:string;store_id:number;store_name:string;customer_name:string;
    total:string;created_at:string;quantity:number;medicine_count:number;requires_rx:boolean;rx_verified_at:string|null;
    pin:string;address?:string;store_address?:string;timeline?:Timeline[];
    lines?:{medicine_name:string;strength:string;category:string;batch:string;unit_price:number;quantity:number}[];
}
