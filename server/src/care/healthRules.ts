/* Shared by the API and the SPA for Health Checkup, Care Program and Wellness Program. Keep this module free of platform-specific imports. */
import { FieldError, dateRule, intRule, oneOf, textRule } from './validationRules.js';
import type { Rule } from './validationRules.js';

export const providerTypes = ['Hospital','Diagnostic Centre'] as const;
/** Every kind of medical center stored in care_providers; the original two remain valid for the Health Checkup provider form. */
export const medicalCenterTypes = ['Hospital','Diagnostic Centre','Clinic','Health Checkup Centre','Home Sample Collection Provider'] as const;
export const bookingTypes = ['clinic_visit','home_collection'] as const;
export const bookingTypeLabels: Record<(typeof bookingTypes)[number],string> = { clinic_visit:'Clinic Visit', home_collection:'Home Sample Collection' };
export const healthStatuses = ['pending','confirmed','completed','cancelled'] as const;
export const appointmentSlots = ['09:00 AM','10:00 AM','11:00 AM','12:00 PM','02:00 PM','03:00 PM','04:00 PM','05:00 PM'] as const;
export const maxBookingDays = 90;
export const maxParameters = 60;
export const billingCycles = ['Monthly','Quarterly','Annually'] as const;
export const programServices = ['care','wellness'] as const;
export const sponsorKinds = ['corporate','insurance'] as const;

/** Rupees entered as "2499" or "2499.50" become integer paise. Floats are rejected so no precision is lost. */
export const moneyRule = (label: string): Rule<number> => value => {
    const raw = typeof value === 'number' ? (Number.isFinite(value) ? String(value) : '') : typeof value === 'string' ? value.trim() : '';
    if (!raw) throw new Error(label + ' is required.');
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(raw)) throw new Error('Enter a valid ' + label.toLowerCase() + ' in rupees, up to two decimal places.');
    const [rupees,paise=''] = raw.split('.');
    return Number(rupees) * 100 + Number(paise.padEnd(2,'0'));
};

export const packageNameRule = textRule('Package name',120,false,{meaningful:true,min:3});
export const programNameRule = textRule('Program name',120,false,{meaningful:true,min:2});
export const programServicesRule = textRule('Included services',600,false,{meaningful:true,multiline:true,min:2});
export const providerRules = {
    name:textRule('Provider name',120,false,{meaningful:true,min:2}),
    providerType:oneOf(providerTypes,'Provider type'),
    city:textRule('City',80,false,{meaningful:true,min:2}),
    address:textRule('Address',300,true,{multiline:true}),
};

const normalizeParameter = (value: string) => value.replace(/\s+/g,' ').trim().toLowerCase();

/** Returns cleaned parameters. Errors are keyed `parameters` and `parameters.<row>` so forms can mark individual rows. */
export function parametersRule(value: unknown): string[] {
    if (!Array.isArray(value)) throw new FieldError({ parameters:'Add at least one health checkup parameter.' });
    if (value.length > maxParameters) throw new FieldError({ parameters:'A package can have at most '+maxParameters+' parameters.' });
    const errors: Record<string,string> = {};
    const cleaned: string[] = [];
    const seen = new Map<string,number>();
    value.forEach((item,index) => {
        try {
            const name = textRule('Parameter',100,false,{meaningful:true})(item).replace(/\s+/g,' ');
            const key = normalizeParameter(name);
            if (seen.has(key)) throw new Error('This parameter is already in the list.');
            seen.set(key,index);
            cleaned.push(name);
        } catch (error) { errors['parameters.'+index] = (error as Error).message; }
    });
    if (Object.keys(errors).length) throw new FieldError(errors);
    if (!cleaned.length) throw new FieldError({ parameters:'Add at least one health checkup parameter.' });
    return cleaned;
}

export function idListRule(label: string, max = 50): Rule<number[]> {
    return value => {
        if (!Array.isArray(value) || !value.length) throw new Error('Select at least one ' + label + '.');
        if (value.length > max) throw new Error('Select at most ' + max + ' ' + label + 's.');
        const ids = value.map(item => intRule(label,1)(item));
        if (new Set(ids).size !== ids.length) throw new Error('Each ' + label + ' can be selected only once.');
        return ids;
    };
}

export function customizedPackageFields(values: Record<string,unknown>) {
    const fields: Record<string,string> = {};
    const out: { name:string; actual:number; offer:number; parameters:string[]; providers:number[] } = { name:'',actual:0,offer:0,parameters:[],providers:[] };
    const attempt = (key: string, work: () => void) => {
        try { work(); } catch (error) {
            if (error instanceof FieldError) Object.assign(fields,error.fields); else fields[key] = (error as Error).message;
        }
    };
    attempt('name',()=>{ out.name = packageNameRule(values.name); });
    attempt('actual',()=>{ out.actual = moneyRule('Actual price')(values.actualPrice); });
    attempt('offer',()=>{ out.offer = moneyRule('Offer price')(values.offerPrice); });
    attempt('parameters',()=>{ out.parameters = parametersRule(values.parameters); });
    attempt('providers',()=>{ out.providers = idListRule('hospital or diagnostic centre')(values.providerIds); });
    if (!fields.actual && !fields.offer && out.offer > out.actual) fields.offer = 'Offer price cannot exceed the actual price.';
    renameKeys(fields,{ actual:'actualPrice', offer:'offerPrice', providers:'providerIds' });
    if (Object.keys(fields).length) throw new FieldError(fields);
    return out;
}

export function sponsoredPackageFields(values: Record<string,unknown>) {
    const fields: Record<string,string> = {};
    const out = { name:'', sponsorKind:'corporate' as (typeof sponsorKinds)[number], organizationId:0, bookingType:'clinic_visit' as (typeof bookingTypes)[number],
        parameters:[] as string[], providers:[] as number[] };
    const attempt = (key: string, work: () => void) => {
        try { work(); } catch (error) {
            if (error instanceof FieldError) Object.assign(fields,error.fields); else fields[key] = (error as Error).message;
        }
    };
    attempt('name',()=>{ out.name = packageNameRule(values.name); });
    attempt('sponsorKind',()=>{ out.sponsorKind = oneOf(sponsorKinds,'Assigned to')(values.sponsorKind); });
    attempt('organizationId',()=>{ if (values.organizationId == null || values.organizationId === '') throw new Error('Select an organization.'); out.organizationId = intRule('Organization',1)(values.organizationId); });
    attempt('bookingType',()=>{ out.bookingType = oneOf(bookingTypes,'Booking type')(values.bookingType); });
    attempt('parameters',()=>{ out.parameters = parametersRule(values.parameters); });
    attempt('providerIds',()=>{ out.providers = idListRule('hospital or diagnostic centre')(values.providerIds); });
    renameKeys(fields,{ providers:'providerIds' });
    if (Object.keys(fields).length) throw new FieldError(fields);
    return out;
}

function renameKeys(fields: Record<string,string>, map: Record<string,string>) {
    for (const [from,to] of Object.entries(map)) if (Object.hasOwn(fields,from)) { fields[to] = fields[from]; delete fields[from]; }
}

export const healthBookingRules = {
    packageId: intRule('Package',1),
    providerId: (value: unknown) => value == null || value === '' ? null : intRule('Hospital or diagnostic centre',1)(value),
    bookingType: oneOf(bookingTypes,'Booking type'),
    slot: oneOf(appointmentSlots,'Appointment slot'),
    date: dateRule('appointment date',false),
};

export function istToday(now = new Date()) {
    return new Date(now.getTime() + 330*60000).toISOString().slice(0,10);
}

export function appointmentDate(value: unknown, now = new Date()) {
    let date: string;
    try { date = dateRule('appointment date',false)(value) as string; }
    catch (error) { const text = (error as Error).message; throw new Error(text.charAt(0).toUpperCase() + text.slice(1)); }
    const today = istToday(now);
    if (date < today) throw new Error('Choose today or a future date.');
    const limit = new Date(Date.parse(today + 'T00:00:00Z') + maxBookingDays*86400000).toISOString().slice(0,10);
    if (date > limit) throw new Error('Choose a date within the next ' + maxBookingDays + ' days.');
    return date;
}

/** Fixed setting keys per service. `effect` documents whether the system acts on the value today. */
export const settingDefinitions = {
    health_checkup:[
        { key:'requireFasting', title:'Require Fasting Confirmation', desc:'For blood tests & lipid profiles', on:true, effect:'Bookings must confirm fasting guidance.' },
        { key:'autoAssign', title:'Auto-Assign Nearest Center', desc:'Based on user location / pin-code', on:true, effect:'A provider is chosen from the package providers when the user does not choose one.' },
        { key:'allowHomeCollection', title:'Allow Home Sample Collection', desc:'If supported by the medical center', on:true, effect:'Home Sample Collection bookings are accepted only when enabled and the provider supports it.' },
        { key:'whatsappReports', title:'Digital Reports via WhatsApp', desc:'Auto-send reports upon generation', on:true, effect:'Stored only. No messaging integration exists.' },
    ],
    care_program:[
        { key:'autoRenewal', title:'Auto-Renewal of Programs', desc:'Enable automatic billing cycle', on:true, effect:'Stored only. No enrollment or billing flow exists.' },
        { key:'mandatoryInitialConsult', title:'Mandatory Initial Consultation', desc:'Require doctor clearance first', on:true, effect:'Stored only. No enrollment flow exists.' },
        { key:'monthlyProgressReports', title:'Send Monthly Progress Reports', desc:'Email updates to users automatically', on:true, effect:'Stored only. No email service exists.' },
        { key:'allowPlanPausing', title:'Allow Plan Pausing', desc:'Users can pause plan for 30 days', on:false, effect:'Stored only. No enrollment flow exists.' },
    ],
    wellness_program:[
        { key:'requireHealthAssessment', title:'Require Health Assessment', desc:'Mandatory before joining', on:true, effect:'Stored only. No enrollment flow exists.' },
        { key:'flexibleScheduling', title:'Flexible Session Scheduling', desc:'Users can pick their batch', on:true, effect:'Stored only. No scheduling flow exists.' },
        { key:'groupClasses', title:'Enable Group Classes', desc:'Allow up to 50 users per session', on:true, effect:'Stored only. No session flow exists.' },
        { key:'weeklyReminders', title:'Weekly Wellness Reminders', desc:'Send push notifications to users', on:true, effect:'Stored only. No notification service exists.' },
    ],
} as const;
export type SettingsService = keyof typeof settingDefinitions;
export const settingsServices = Object.keys(settingDefinitions) as SettingsService[];
