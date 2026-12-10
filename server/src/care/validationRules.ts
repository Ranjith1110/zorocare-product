/* Shared by the care API and SPA. Keep this module free of platform-specific imports. */
export type Rule<T = unknown> = (value: unknown) => T;
export type Rules = Record<string, Rule>;
export type FieldErrors = Record<string,string>;

export class FieldError extends Error {
    readonly fields: FieldErrors;
    readonly status: number;
    constructor(fields: FieldErrors, status = 400) {
        super(Object.values(fields)[0] ?? 'Check the highlighted fields.');
        this.fields=fields;
        this.status=status;
    }
}

export function checkField<T>(key: string, rule: Rule<T>, value: unknown): T {
    try {
        return rule(value);
    } catch (error) {
        if (!(error instanceof Error)) throw error;
        throw new FieldError({ [key]: error.message });
    }
}

export function checkFields<T extends Rules>(rules: T, values: Record<string,unknown>,
    prefix = ''): { [K in keyof T]: ReturnType<T[K]> } {
    const fields: FieldErrors = {};
    const normalized: Record<string,unknown> = {};
    for (const [key,rule] of Object.entries(rules)) {
        try { normalized[key] = rule(values[key]); }
        catch (error) { fields[prefix+key] = (error as Error).message; }
    }
    if (Object.keys(fields).length) throw new FieldError(fields);
    return normalized as { [K in keyof T]: ReturnType<T[K]> };
}

export function textRule(label: string, max = 160, optional = false, options?: {
    multiline?: boolean; meaningful?: boolean; min?: number;
}): Rule<string> {
    return value => {
        if (value == null || (typeof value === 'string' && !value.trim())) {
            if (typeof value === 'string' && hasControl(value, options?.multiline)) throw new Error(label+' contains unsupported characters.');
            if (optional) return '';
            throw new Error(label+' is required.');
        }
        if (typeof value !== 'string' || hasControl(value, options?.multiline)) throw new Error(label+' contains unsupported characters.');
        const result = value.trim();
        if (result.length > max) throw new Error(label+' must be at most '+max+' characters.');
        if (result.length < (options?.min ?? 1) || (options?.meaningful && !/[\p{L}\p{N}]/u.test(result))) {
            throw new Error('Enter a valid '+label.toLowerCase()+'.');
        }
        return result;
    };
}

function hasControl(value: string, multiline = false) {
    const text = multiline ? value.replace(/[\t\r\n]/g,'') : value;
    return /\p{Cc}/u.test(text) || /[\u202A-\u202E\u2066-\u2069]/u.test(text);
}

export function intRule(label: string, min=1, max=2147483647): Rule<number> {
    return value => {
        const integer = typeof value === 'string' && /^-?\d+$/.test(value.trim()) ? Number(value.trim()) : value;
        if (typeof integer !== 'number' || !Number.isSafeInteger(integer) || integer<min || integer>max) {
            throw new Error(label+' must be a whole number between '+min.toLocaleString('en-IN')+' and '+max.toLocaleString('en-IN')+'.');
        }
        return integer;
    };
}

export function optionalId(value: unknown): number|null {
    return value == null || value === '' ? null : intRule('Selection')(value);
}

export function oneOf<T extends string>(choices: readonly T[], label: string, optional = false): Rule<T> {
    return value => {
        const selected = textRule(label,160,optional)(value);
        if (optional && !selected) return '' as T;
        if (!choices.includes(selected as T)) throw new Error('Select a valid '+label.toLowerCase()+'.');
        return selected as T;
    };
}

export const emailRule: Rule<string> = value => {
    const address = textRule('Email address',254)(value).toLowerCase();
    const match = /^([^@\s]+)@([^@\s]+)$/.exec(address);
    const local = match?.[1];
    const domain = match?.[2];
    if (!local || !domain || local.length>64 || local.startsWith('.') || local.endsWith('.') || local.includes('..') ||
        /[<>()\[\]\\",;:]/.test(local) || !domain.includes('.') ||
        !domain.split('.').every(part=>/^[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?$/u.test(part))) {
        throw new Error('Enter a valid email address.');
    }
    return address;
};

export const phoneRule: Rule<string> = value => {
    const source = textRule('Mobile number',30)(value);
    if (!/^\+?[0-9 ()-]+$/.test(source)) throw new Error('Enter a valid mobile number.');
    const compact = source.replace(/[ ()-]/g,'');
    if (/^\+?91[6-9]\d{9}$/.test(compact)) return compact.slice(-10);
    if (!compact.startsWith('+') && compact.length===10) {
        if (/^[6-9]\d{9}$/.test(compact)) return compact;
        throw new Error('Enter a valid 10-digit Indian mobile number.');
    }
    if (/^\+?91\d{10}$/.test(compact) || !/^\+?[1-9]\d{9,14}$/.test(compact)) {
        throw new Error('Enter a valid mobile number with its country code.');
    }
    return compact.replace(/^\+/,'');
};

export const pinRule: Rule<string> = value => {
    const pin = textRule('PIN code',6)(value);
    if (!/^[1-9][0-9]{5}$/.test(pin)) throw new Error('Enter a valid six-digit Indian PIN code.');
    return pin;
};

export function dateRule(label: string, optional = true): Rule<string|null> {
    return value => {
        const date = textRule(label,10,optional)(value);
        if (!date) return null;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000') || !Number.isFinite(Date.parse(date)) ||
            new Date(date).toISOString().slice(0,10)!==date) throw new Error('Enter a valid '+label.toLowerCase()+'.');
        return date;
    };
}

export const timeRule: Rule<string> = value => {
    const time = textRule('Preferred time',8)(value);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Enter a valid preferred time.');
    return time;
};

export function dateRange(start: unknown, end: unknown) {
    const values = checkFields({start:dateRule('start date'),end:dateRule('end date')},{start,end});
    if (values.start && values.end && values.start>values.end) throw new FieldError({end:'End date must be on or after the start date.'});
    return values;
}

export function reference(label: string, max: number): Rule<string> {
    return value => {
        const reference = textRule(label,max,false,{meaningful:true})(value).toUpperCase();
        if (!/[\p{N}]/u.test(reference) && !/^\p{L}[\p{L}\p{M}. /_:#()-]*\p{L}$/u.test(reference)) {
            throw new Error('Enter the '+label.toLowerCase()+' as shown on the credential.');
        }
        if (!/^[\p{L}\p{M}\p{N} ._/#():&+\p{Pd}]+$/u.test(reference) || reference.length>max) {
            throw new Error('Enter the '+label.toLowerCase()+' as shown on the credential.');
        }
        return reference;
    };
}
function gstRule(value: unknown) {
    const gst = textRule('GSTIN',15,true)(value).toUpperCase();
    if (gst&&!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[A-Z0-9]$/.test(gst)) throw new Error('Enter a valid 15-character GSTIN.');
    return gst;
}

export function coordinate(label: string, limit: number): Rule<number|null> {
    return value=>{
        if (value==null || (typeof value==='string' && !value.trim())) return null;
        const numeric = typeof value==='string' && /^-?\d+(?:\.\d{1,6})?$/.test(value.trim())?Number(value.trim()):value;
        if (typeof numeric!=='number'||!Number.isFinite(numeric)||Math.abs(numeric)>limit) {
            throw new Error(label+' must be between −'+limit+' and '+limit+', with up to six decimal places.');
        }
        return numeric;
    };
}

export function hoursRule(value: unknown) {
    const hours=textRule('Operating hours',160,false,{meaningful:true})(value);
    for (const match of hours.matchAll(/\b(\d+):(\d+)(?:\s*(am|pm)\b)?/gi)) {
        const hour=Number(match[1]);
        if (match[1].length>2 || match[2].length!==2 || Number(match[2])>59 ||
            (match[3]?hour<1||hour>12:hour>23)) throw new Error('Use valid times in operating hours, such as 09:00–18:00.');
    }
    for (const match of hours.matchAll(/\b(\d+)\s*[-–—]\s*(\d+)(?![\d:])/g)) {
        if (Number(match[1])>23 || Number(match[2])>23) throw new Error('Use valid times in operating hours, such as 09:00–18:00.');
    }
    return hours;
}

function priceRule(label: string): Rule<number> {
    return value => {
        const string=typeof value==='number'||typeof value==='string'?String(value).trim():'';
        if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(string) || Number(string)<=0) {
            throw new Error(label+' must be positive with up to two decimal places.');
        }
        return Math.round(Number(string)*100);
    };
}

export const specialties = [
    'General Physician', 'Gynecologist', 'Cardiologist', 'Neurologist', 'Pulmonologist', 'Dermatologist',
    'Pediatrician', 'Orthopedic Specialist', 'ENT Specialist', 'Ophthalmologist', 'Psychiatrist',
    'Endocrinologist', 'Urologist', 'Gastroenterologist', 'Nephrologist', 'Other',
] as const;

export const indianStates = [
    'Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh',
    'Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir',
    'Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya',
    'Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura',
    'Uttar Pradesh','Uttarakhand','West Bengal',
] as const;

export const doctorRules = {
    name:textRule('Doctor name',160,false,{meaningful:true,min:2}),mobile:phoneRule,email:emailRule,
    specialty:oneOf(specialties,'Specialization'),registration:reference('Medical registration number',40),
};

export const storeRules = {
    name:textRule('Medical store name',160,false,{meaningful:true,min:2}),contact:textRule('Contact person',160,false,{meaningful:true,min:2}),
    mobile:phoneRule,email:emailRule,licence:reference('Pharmacy licence number',80),gst:gstRule,
    address:textRule('Store address',440,false,{meaningful:true,multiline:true,min:4}),
    locality:textRule('Locality',160,false,{meaningful:true}),city:textRule('City',160,false,{meaningful:true}),
    district:textRule('District',160,false,{meaningful:true}),state:textRule('State',160,false,{meaningful:true}),
    pin:pinRule,latitude:coordinate('Latitude',90),longitude:coordinate('Longitude',180),hours:hoursRule,
};

export function boolRule(label: string): Rule<boolean> {
    return value=>{
        if(typeof value!=='boolean')throw new Error(label+' must be true or false.');
        return value;
    };
}

export const inventoryRules = {
    name:textRule('Medicine name',160,false,{meaningful:true}),generic:textRule('Generic name',160,true),
    brand:textRule('Brand',160,true),category:textRule('Category',100,false,{meaningful:true}),
    manufacturer:textRule('Manufacturer',160,false,{meaningful:true}),strength:textRule('Strength',80),
    form:textRule('Dosage form',80),pack:textRule('Pack size',80),batch:textRule('Batch',80,true),
    expiry:dateRule('expiry date'),mrp:priceRule('MRP'),price:priceRule('Selling price'),
    stock:intRule('Stock quantity',0,10000000),requiresRx:boolRule('Prescription classification'),active:boolRule('Medicine status'),
};

export function inventoryFields(input: Record<string,unknown>) {
    const result=checkFields(inventoryRules,input);
    if(result.price>result.mrp) throw new FieldError({price:'Selling price cannot exceed MRP.'});
    return result;
}

export function prescriptionRules(final: boolean) {
    return {
        assessment:textRule('Clinical assessment',3000,!final,{multiline:true}),
        notes:textRule('Clinical notes',3000,true,{multiline:true}),
        advice:textRule('Advice',3000,true,{multiline:true}),
        followUp:textRule('Follow-up instructions',2000,true,{multiline:true}),
    };
}
export function medicineRules(final: boolean) {
    return {
        name:textRule('Medicine name',120,!final),strength:textRule('Strength',70,true),
        dosage:textRule('Dosage',70,!final),frequency:textRule('Frequency',70,!final),duration:textRule('Duration',70,!final),
        route:textRule('Administration route',70,true),instructions:textRule('Instructions',240,true,{multiline:true}),
    };
}

export const deliveryAddressRule=textRule('Delivery address',600,false,{meaningful:true,multiline:true,min:4});
export const orderQuantityRule=intRule('Quantity',1,100);
export const activationCodeRule: Rule<string> = value=>{
    const code=textRule('Activation code',43)(value);
    if(!/^[A-Za-z0-9_-]{43}$/.test(code)) throw new Error('Enter the activation code from your invitation.');
    return code;
};
export function passwordRule(activate: boolean): Rule<string> {
    return value => {
        if(typeof value!=='string'||!value.trim()||hasControl(value)) throw new Error('Enter your password.');
        const length=new TextEncoder().encode(value).length;
        if(length>72||(activate&&length<12)) throw new Error(activate?'Use a password between 12 and 72 UTF-8 bytes.':'Password exceeds 72 UTF-8 bytes.');
        return value;
    };
}

export const bookingRules = {
    bookingDate:dateRule('preferred date',false),
    bookingTime:timeRule,
    dependentId:optionalId,
};
