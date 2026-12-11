/* Shared by the API and the SPA for Medical Centers (clinic management).
   Keep this module free of platform-specific imports. */
import { FieldError, checkFields, coordinate, emailRule, indianStates, oneOf, phoneRule, pinRule, reference, textRule } from './validationRules.js';
import type { Rule } from './validationRules.js';
import { medicalCenterTypes } from './healthRules.js';

export const clinicTypes = medicalCenterTypes;
export type ClinicType = (typeof clinicTypes)[number];
export const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] as const;
export const clinicCountries = ['India'] as const;
export const clinicBookingFilters = ['all','upcoming','pending','confirmed','completed','cancelled'] as const;

export const checkupStatuses = ['pending','scheduled','sample_collected','in_progress','completed','cancelled'] as const;
export type CheckupStatus = (typeof checkupStatuses)[number];
export const checkupLabels: Record<CheckupStatus,string> = {
    pending:'Pending', scheduled:'Scheduled', sample_collected:'Sample collected', in_progress:'In progress', completed:'Completed', cancelled:'Cancelled',
};
/** Manual moves from the Checkups tab. Pending→Scheduled and the cancelled/completed ends follow the booking itself. */
export const checkupTransitions: Record<'clinic_visit'|'home_collection',Record<CheckupStatus,CheckupStatus[]>> = {
    clinic_visit:{ pending:[], scheduled:['in_progress'], sample_collected:[], in_progress:['completed'], completed:[], cancelled:[] },
    home_collection:{ pending:[], scheduled:['sample_collected'], sample_collected:['in_progress'], in_progress:['completed'], completed:[], cancelled:[] },
};
export const reportStatuses = ['draft','released','superseded'] as const;
export const designations = ['Clinic Manager','Receptionist','Lab Technician','Nurse','Sample Collection Executive','Doctor','Other'] as const;
export const registrationRequiredFor: readonly string[] = ['Doctor','Nurse'];
export const employeeStatuses = ['active','inactive'] as const;

const optionalPhone: Rule<string> = value => (typeof value === 'string' && !value.trim()) || value == null ? '' : phoneRule(value);
const optionalText = (label: string, max: number, multiline = false): Rule<string> => value => textRule(label,max,true,{multiline})(value);

export const websiteRule: Rule<string> = value => {
    const raw = textRule('Website',200,true)(value);
    if (!raw) return '';
    let url: URL;
    try { url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw); } catch { throw new Error('Enter a valid website address.'); }
    if (!['http:','https:'].includes(url.protocol) || !url.hostname.includes('.') || /\s/.test(raw)) throw new Error('Enter a valid website address.');
    return url.toString().replace(/\/$/,'');
};

export const timeOfDay: Rule<string> = value => {
    const time = textRule('Time',5)(value);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Use 24-hour time such as 09:00.');
    return time;
};

/** "Mon,Tue,Wed", "Mon-Sat" or an array. Returns weekdays in calendar order. */
export const operatingDaysRule: Rule<string[]> = value => {
    let tokens: string[];
    if (Array.isArray(value)) tokens = value.map(item => String(item).trim());
    else if (typeof value === 'string') tokens = value.split(/[,;/]/).map(item => item.trim()).filter(Boolean);
    else throw new Error('Select at least one operating day.');
    const chosen = new Set<string>();
    const named = (name: string) => weekdays.find(day => day.toLowerCase() === name.slice(0,3).toLowerCase() && /^[A-Za-z]{3,9}$/.test(name));
    for (const token of tokens) {
        const range = /^([A-Za-z]{3,9})\s*[-–]\s*([A-Za-z]{3,9})$/.exec(token);
        if (range) {
            const from = named(range[1]); const to = named(range[2]);
            if (!from || !to) throw new Error('Use weekday names such as Mon or Mon-Sat.');
            let i = weekdays.indexOf(from);
            for (let guard = 0; guard < 8; guard++, i = (i + 1) % 7) { chosen.add(weekdays[i]); if (weekdays[i] === to) break; }
        } else {
            const day = named(token);
            if (!day) throw new Error('Use weekday names such as Mon or Mon-Sat.');
            chosen.add(day);
        }
    }
    if (!chosen.size) throw new Error('Select at least one operating day.');
    return weekdays.filter(day => chosen.has(day));
};

export const boolText: Rule<boolean> = value => {
    if (typeof value === 'boolean') return value;
    const word = String(value ?? '').trim().toLowerCase();
    if (['yes','true','1','y'].includes(word)) return true;
    if (['no','false','0','n'].includes(word)) return false;
    throw new Error('Use Yes or No.');
};

/** One rule set for the onboarding form, the edit form and every bulk-import row. */
export const clinicRules = {
    name:textRule('Clinic name',120,false,{meaningful:true,min:2}),
    providerType:oneOf(clinicTypes,'Medical center type'),
    registration:reference('Registration number',80),
    description:optionalText('Clinic description',600,true),
    contactPerson:textRule('Contact person name',120,false,{meaningful:true,min:2}),
    designation:optionalText('Designation',80),
    mobile:phoneRule, altMobile:optionalPhone, email:emailRule, website:websiteRule,
    address:textRule('Address',300,false,{meaningful:true,multiline:true,min:4}),
    locality:textRule('Area / locality',120,false,{meaningful:true}),
    city:textRule('City',80,false,{meaningful:true,min:2}),
    district:textRule('District',120,false,{meaningful:true}),
    state:oneOf(indianStates,'State'),
    country:oneOf(clinicCountries,'Country'),
    pin:pinRule, latitude:coordinate('Latitude',90), longitude:coordinate('Longitude',180),
    operatingDays:operatingDaysRule, openingTime:timeOfDay, closingTime:timeOfDay,
    clinicVisit:boolText, homeCollection:boolText,
};

export function clinicFields(values: Record<string,unknown>) {
    const clean = checkFields(clinicRules,values);
    const errors: Record<string,string> = {};
    if ((clean.latitude == null) !== (clean.longitude == null)) errors[clean.latitude == null ? 'latitude' : 'longitude'] = 'Enter both latitude and longitude, or leave both empty.';
    if (clean.openingTime >= clean.closingTime) errors.closingTime = 'Closing time must be after the opening time.';
    if (!clean.clinicVisit && !clean.homeCollection) errors.clinicVisit = 'Offer clinic visits, home sample collection, or both.';
    if (clean.providerType === 'Home Sample Collection Provider' && !clean.homeCollection) errors.homeCollection = 'A home sample collection provider must offer home sample collection.';
    if (Object.keys(errors).length) throw new FieldError(errors);
    return clean;
}

/** Operational settings that can be edited from the clinic Settings tab. */
export function settingsFields(values: Record<string,unknown>, type: string) {
    const clean = checkFields({
        operatingDays:operatingDaysRule, openingTime:timeOfDay, closingTime:timeOfDay,
        clinicVisit:boolText, homeCollection:boolText, acceptingBookings:boolText,
    },values);
    const errors: Record<string,string> = {};
    if (clean.openingTime >= clean.closingTime) errors.closingTime = 'Closing time must be after the opening time.';
    if (!clean.clinicVisit && !clean.homeCollection) errors.clinicVisit = 'Offer clinic visits, home sample collection, or both.';
    if (type === 'Home Sample Collection Provider' && !clean.homeCollection) errors.homeCollection = 'A home sample collection provider must offer home sample collection.';
    if (Object.keys(errors).length) throw new FieldError(errors);
    return clean;
}

export function employeeFields(values: Record<string,unknown>) {
    const clean = checkFields({
        name:textRule('Employee name',120,false,{meaningful:true,min:2}),
        employeeCode:reference('Employee ID',40),
        designation:textRule('Designation',80,false,{meaningful:true,min:2}),
        department:optionalText('Department',80),
        mobile:phoneRule,
        email:(value: unknown) => (typeof value === 'string' && !value.trim()) || value == null ? '' : emailRule(value),
        joiningDate:(value: unknown) => {
            const date = textRule('Joining date',10,true)(value);
            if (!date) return null;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0,10) !== date) throw new Error('Enter a valid joining date.');
            if (date > new Date(Date.now() + 330*60000).toISOString().slice(0,10)) throw new Error('The joining date cannot be in the future.');
            return date;
        },
        status:oneOf(employeeStatuses,'Employment status'),
        registration:(value: unknown) => (typeof value === 'string' && !value.trim()) || value == null ? '' : reference('Professional registration number',60)(value),
        packageIds:(value: unknown) => {
            if (value == null) return [] as number[];
            if (!Array.isArray(value) || value.length > 50) throw new Error('Select the assigned services again.');
            const ids = value.map(item => Number(item));
            if (ids.some(id => !Number.isInteger(id) || id < 1) || new Set(ids).size !== ids.length) throw new Error('Select each service only once.');
            return ids;
        },
    },values);
    if (registrationRequiredFor.includes(clean.designation) && !clean.registration) {
        throw new FieldError({ registration:'A professional registration number is required for this designation.' });
    }
    return clean;
}

/* ------------------------------------------------------------------ bulk upload columns */
export interface ClinicColumn {
    header: string;
    key: keyof typeof clinicRules;
    required: boolean;
    note: string;
    example: string;
}
/** Single source of truth for the Excel template, the instructions sheet and the importer. */
export const clinicColumns: ClinicColumn[] = [
    { header:'Clinic Name', key:'name', required:true, note:'2 to 120 characters.', example:'Example Diagnostics' },
    { header:'Clinic Type', key:'providerType', required:true, note:'One of the supported types listed on the Reference Values sheet.', example:'Diagnostic Centre' },
    { header:'Registration Number', key:'registration', required:true, note:'As on the registration certificate. Must be unique.', example:'REG-0000' },
    { header:'Contact Person', key:'contactPerson', required:true, note:'Name of the person to contact.', example:'Example Person' },
    { header:'Designation', key:'designation', required:false, note:'Contact person designation.', example:'Manager' },
    { header:'Mobile Number', key:'mobile', required:true, note:'10-digit Indian mobile number or international number with country code. Keep the column as text.', example:'9876543210' },
    { header:'Alternate Mobile Number', key:'altMobile', required:false, note:'Same format as the mobile number.', example:'' },
    { header:'Email', key:'email', required:true, note:'Valid email address.', example:'contact@example.com' },
    { header:'Website', key:'website', required:false, note:'http or https address.', example:'www.example.com' },
    { header:'Address', key:'address', required:true, note:'4 to 300 characters.', example:'Street and building' },
    { header:'Area', key:'locality', required:true, note:'Area or locality.', example:'Example Area' },
    { header:'City', key:'city', required:true, note:'2 to 80 characters.', example:'Example City' },
    { header:'District', key:'district', required:true, note:'District name.', example:'Example District' },
    { header:'State', key:'state', required:true, note:'Indian state or union territory from the Reference Values sheet.', example:'Karnataka' },
    { header:'Country', key:'country', required:true, note:'India.', example:'India' },
    { header:'PIN Code', key:'pin', required:true, note:'Six digits, not starting with 0. Keep the column as text.', example:'560001' },
    { header:'Latitude', key:'latitude', required:false, note:'-90 to 90, up to six decimals. Provide both latitude and longitude or neither.', example:'' },
    { header:'Longitude', key:'longitude', required:false, note:'-180 to 180, up to six decimals.', example:'' },
    { header:'Operating Days', key:'operatingDays', required:true, note:'Comma-separated (Mon,Tue,Wed) or a range (Mon-Sat).', example:'Mon-Sat' },
    { header:'Opening Time', key:'openingTime', required:true, note:'24-hour HH:MM, for example 09:00. Keep the column as text.', example:'09:00' },
    { header:'Closing Time', key:'closingTime', required:true, note:'24-hour HH:MM, after the opening time.', example:'18:00' },
    { header:'Clinic Visit Available', key:'clinicVisit', required:true, note:'Yes or No.', example:'Yes' },
    { header:'Home Sample Collection Available', key:'homeCollection', required:true, note:'Yes or No. At least one of the two availability columns must be Yes.', example:'No' },
];

export const BULK_MAX_ROWS = 1000;
export const BULK_SHEET = 'Clinic Data';
export const BULK_TEMPLATE_NAME = 'ZoroCare_Clinic_Bulk_Upload_Template.xlsx';
export const BULK_ERRORS_NAME = 'ZoroCare_Clinic_Import_Errors.xlsx';
