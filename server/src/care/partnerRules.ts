/* Shared by the API and the SPA for Ambulance, NRI, Dental Care, Eye Care and Optical services.
   Keep this module free of platform-specific imports. */
import { FieldError, checkFields, coordinate, emailRule, hoursRule, indianStates, intRule, oneOf, phoneRule, pinRule, reference, textRule } from './validationRules.js';
import type { Rule } from './validationRules.js';
import { billingCycles, moneyRule } from './healthRules.js';

export const partnerServices = ['ambulance','dental','eye','optical'] as const;
export type PartnerService = (typeof partnerServices)[number];
export const requestServices = ['ambulance','dental','eye'] as const;
export type RequestService = (typeof requestServices)[number];

export const partnerLabels: Record<PartnerService,{ title:string; partner:string; noun:string; registration:string }> = {
    ambulance:{ title:'Ambulance Partner', partner:'ambulance partner', noun:'ambulance request', registration:'Registration / licence number' },
    dental:{ title:'Dental Clinic Partner', partner:'dental clinic', noun:'dental request', registration:'Clinic registration number' },
    eye:{ title:'Eye Clinic Partner', partner:'eye clinic', noun:'eye care request', registration:'Clinic registration number' },
    optical:{ title:'Optical Partner', partner:'optical partner', noun:'optical order', registration:'Business registration number' },
};

export const ambulanceTypes = ['Basic Life Support','Advanced Life Support','Patient Transport Ambulance','ICU Ambulance'] as const;
export const ambulanceAvailability = ['available','busy','offline'] as const;
/** Suggestions only. Administrators maintain the real list per partner. */
export const serviceSuggestions: Record<Exclude<PartnerService,'ambulance'>,string[]> = {
    dental:['Dental Consultation','Teeth Cleaning','Dental Checkup','Root Canal Treatment','Orthodontic Consultation','Tooth Extraction'],
    eye:['General Eye Consultation','Vision Checkup','Comprehensive Eye Examination','Retina Consultation','Cataract Consultation','Glaucoma Consultation'],
    optical:['Eye Testing','Spectacle Fitting','Contact Lens Fitting','Frame Adjustment'],
};

export function listRule(label: string, max: number, itemMax: number, required: boolean): Rule<string[]> {
    return value => {
        if (value == null || (Array.isArray(value) && !value.length)) {
            if (required) throw new Error('Add at least one ' + label + '.');
            return [];
        }
        if (!Array.isArray(value)) throw new Error('Enter a list of ' + label + 's.');
        if (value.length > max) throw new Error('Add at most ' + max + ' ' + label + 's.');
        const seen = new Set<string>();
        return value.map(item => {
            const entry = textRule(label,itemMax,false,{meaningful:true})(item).replace(/\s+/g,' ');
            if (seen.has(entry.toLowerCase())) throw new Error('Each ' + label + ' can be added only once.');
            seen.add(entry.toLowerCase());
            return entry;
        });
    };
}

/** Coverage entries are city names or PIN codes / PIN prefixes (3 to 6 digits). Stored lowercase for matching. */
export const coverageRule: Rule<string[]> = value => {
    const entries = listRule('coverage area',40,60,true)(value).map(item => item.toLowerCase());
    for (const entry of entries) {
        if (/^\d+$/.test(entry) && !/^[1-9]\d{2,5}$/.test(entry)) throw new Error('A PIN code area must be 3 to 6 digits, for example 560 or 560001.');
    }
    return entries;
};

const optionalPhone: Rule<string> = value => (typeof value === 'string' && !value.trim()) || value == null ? '' : phoneRule(value);

/** Validated partner fields for one service. Image and document files are validated separately. */
export function partnerFields(service: PartnerService, values: Record<string,unknown>) {
    const l = partnerLabels[service];
    const common = checkFields({
        name:textRule('Partner name',160,false,{meaningful:true,min:2}),
        contactPerson:textRule('Contact person name',160,false,{meaningful:true,min:2}),
        mobile:phoneRule, altMobile:optionalPhone, email:emailRule,
        registration:reference(l.registration,80),
        address:textRule('Address',440,false,{meaningful:true,multiline:true,min:4}),
        locality:textRule('Area / locality',160,false,{meaningful:true}),
        city:textRule('City',160,false,{meaningful:true}),
        district:textRule('District',160,false,{meaningful:true}),
        state:oneOf(indianStates,'State'),
        pin:pinRule, latitude:coordinate('Latitude',90), longitude:coordinate('Longitude',180),
    },values);
    if ((common.latitude == null) !== (common.longitude == null)) {
        throw new FieldError({ [common.latitude == null ? 'latitude' : 'longitude']:'Enter both latitude and longitude, or leave both empty.' });
    }
    const extra = service === 'ambulance'
        ? checkFields({
            ambulanceTypes:(value: unknown) => {
                const types = listRule('ambulance type',4,60,true)(value);
                for (const type of types) if (!(ambulanceTypes as readonly string[]).includes(type)) throw new Error('Select valid ambulance types.');
                return types;
            },
            availability:oneOf(ambulanceAvailability,'Availability'), coverage:coverageRule,
        },values)
        : checkFields({ services:listRule(service === 'optical' ? 'optical service' : 'service',30,80,true), hours:hoursRule },values);
    return { ...common, ambulanceTypes:[] as string[], availability:'available' as string, coverage:[] as string[], services:[] as string[], hours:'', ...extra };
}

/* ------------------------------------------------- ambulance, dental and eye requests */
export const requestStatuses = ['pending','assigned','confirmed','in_progress','completed','cancelled','rejected'] as const;
export type RequestStatus = (typeof requestStatuses)[number];
export const requestTransitions: Record<RequestService,Record<RequestStatus,RequestStatus[]>> = {
    ambulance:{ pending:['assigned','rejected','cancelled'], assigned:['confirmed','rejected','cancelled'], confirmed:['in_progress','cancelled'],
        in_progress:['completed'], completed:[], cancelled:[], rejected:[] },
    dental:{ pending:['confirmed','rejected','cancelled'], assigned:[], confirmed:['completed','cancelled'], in_progress:[], completed:[], cancelled:[], rejected:[] },
    eye:{ pending:['confirmed','rejected','cancelled'], assigned:[], confirmed:['completed','cancelled'], in_progress:[], completed:[], cancelled:[], rejected:[] },
};
export const openStatuses: readonly RequestStatus[] = ['pending','assigned','confirmed','in_progress'];
export const statusLabel = (status: string) => status.replace('_',' ').replace(/^./,c=>c.toUpperCase());

export const addressRule = textRule('Address',440,false,{meaningful:true,multiline:true,min:4});
export const notesRule = textRule('Notes',600,true,{multiline:true});
export const requestKeyRule = textRule('Request key',80,false,{min:8});
export const reasonRule = textRule('Reason',300,true,{multiline:true});

/* ----------------------------------------------------------------------------- NRI */
/** Two-decimal currencies only, so one validation rule covers every entry. */
export const nriCountries: { country:string; currency:string; symbol:string; dialCode:string }[] = [
    { country:'United States', currency:'USD', symbol:'$', dialCode:'1' },
    { country:'United Kingdom', currency:'GBP', symbol:'£', dialCode:'44' },
    { country:'United Arab Emirates', currency:'AED', symbol:'AED ', dialCode:'971' },
    { country:'Canada', currency:'CAD', symbol:'CA$', dialCode:'1' },
    { country:'Australia', currency:'AUD', symbol:'A$', dialCode:'61' },
    { country:'Singapore', currency:'SGD', symbol:'S$', dialCode:'65' },
    { country:'Saudi Arabia', currency:'SAR', symbol:'SAR ', dialCode:'966' },
    { country:'Qatar', currency:'QAR', symbol:'QAR ', dialCode:'974' },
    { country:'Germany', currency:'EUR', symbol:'€', dialCode:'49' },
    { country:'France', currency:'EUR', symbol:'€', dialCode:'33' },
    { country:'Ireland', currency:'EUR', symbol:'€', dialCode:'353' },
    { country:'Netherlands', currency:'EUR', symbol:'€', dialCode:'31' },
    { country:'New Zealand', currency:'NZD', symbol:'NZ$', dialCode:'64' },
    { country:'Malaysia', currency:'MYR', symbol:'RM ', dialCode:'60' },
];
export const nriCategories = ['Basic','Premium','Elite'] as const;
export const nriContactMethods = ['call','whatsapp','email'] as const;
export const leadStatuses = ['new','contacted','in_progress','converted','closed'] as const;
export const nriServiceStatuses = ['not_started','scheduled','in_progress','completed','cancelled'] as const;
export const leadTransitions: Record<(typeof leadStatuses)[number],(typeof leadStatuses)[number][]> = {
    new:['contacted','closed'], contacted:['in_progress','converted','closed'], in_progress:['converted','closed'], converted:['closed'], closed:[],
};
export const serviceTransitions: Record<(typeof nriServiceStatuses)[number],(typeof nriServiceStatuses)[number][]> = {
    not_started:['scheduled','cancelled'], scheduled:['in_progress','cancelled'], in_progress:['completed','cancelled'], completed:[], cancelled:[],
};

const amountRule = (label: string): Rule<number> => value => {
    const raw = typeof value === 'number' ? (Number.isFinite(value) ? String(value) : '') : typeof value === 'string' ? value.trim() : '';
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(raw) || Number(raw) <= 0) throw new Error('Enter a valid ' + label.toLowerCase() + ' greater than zero, with up to two decimal places.');
    const [whole,fraction=''] = raw.split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2,'0'));
};

const positive = (rule: Rule<number>, label: string): Rule<number> => value => {
    const amount = rule(value);
    if (amount <= 0) throw new Error(label + ' must be greater than zero.');
    return amount;
};

export const nriCountryRule: Rule<string> = value => oneOf(nriCountries.map(item => item.country),'Country')(value);

export function nriPackageFields(values: Record<string,unknown>) {
    const clean = checkFields({
        name:textRule('Package name',120,false,{meaningful:true,min:3}),
        description:textRule('Package description',600,true,{multiline:true}),
        category:oneOf(nriCategories,'Category tier'),
        country:nriCountryRule,
        currency:textRule('Currency',3),
        countryPrice:amountRule('country currency price'),
        inrPrice:positive(moneyRule('Indian currency price'),'Indian currency price'),
        services:listRule('included service',30,120,true),
        duration:oneOf(billingCycles,'Package duration'),
        smartRing:(value: unknown) => { if (typeof value !== 'boolean') throw new Error('Choose whether a Smart Ring is included.'); return value; },
    },values);
    const country = nriCountries.find(item => item.country === clean.country);
    if (country && country.currency !== clean.currency) throw new FieldError({ currency:'The currency for ' + country.country + ' is ' + country.currency + '.' });
    return clean;
}

export const nriRequestRules = {
    customerName:textRule('Your name',160,false,{meaningful:true,min:2}),
    country:nriCountryRule,
    mobile:phoneRule,
    email:emailRule,
    contactMethod:oneOf(nriContactMethods,'Preferred contact method'),
    requestedService:textRule('Requested service',160,false,{meaningful:true,min:2}),
    packageId:(value: unknown) => value == null || value === '' ? null : intRule('Package',1)(value),
    beneficiaryName:textRule('Beneficiary name',160,false,{meaningful:true,min:2}),
    beneficiaryRelation:textRule('Relationship',80,false,{meaningful:true,min:2}),
    beneficiaryAge:(value: unknown) => value == null || value === '' ? null : intRule('Beneficiary age',0,120)(value),
    serviceCity:textRule('Service city in India',160,false,{meaningful:true,min:2}),
    servicePin:pinRule,
    message:textRule('Message',600,true,{multiline:true}),
    requestKey:requestKeyRule,
};

/** The international number must carry its country code. Indian numbers are not valid for an NRI inquiry. */
export function internationalMobile(value: unknown, country: string) {
    const mobile = phoneRule(value);
    const entry = nriCountries.find(item => item.country === country);
    if (/^[6-9]\d{9}$/.test(mobile)) throw new Error('Enter the mobile number with its country code' + (entry ? ', for example +' + entry.dialCode : '') + '.');
    return mobile;
}

/* -------------------------------------------------------------------------- optical */
export const lensTypes = ['Single Vision','Bifocal','Progressive','Reading','Photochromic','Contact Lens'] as const;
export const opticalStatuses = ['pending','confirmed','processing','ready','completed','cancelled'] as const;
export type OpticalStatus = (typeof opticalStatuses)[number];
export const opticalTransitions: Record<OpticalStatus,OpticalStatus[]> = {
    pending:['confirmed','cancelled'], confirmed:['processing','cancelled'], processing:['ready','cancelled'], ready:['completed','cancelled'], completed:[], cancelled:[],
};
export const fulfilments = ['collection','delivery'] as const;

export const lensRules = {
    name:textRule('Lens name',160,false,{meaningful:true,min:2}),
    lensType:oneOf(lensTypes,'Lens type'),
    brand:textRule('Brand',120,false,{meaningful:true}),
    manufacturer:textRule('Manufacturer',120,true),
    material:textRule('Lens material',80,true),
    coating:textRule('Lens coating',120,true),
    specification:textRule('Lens specification',300,true,{multiline:true}),
    actual:positive(moneyRule('Actual price'),'Actual price'),
    offer:positive(moneyRule('Offer price'),'Offer price'),
    quantity:intRule('Available quantity',0,1000000),
    description:textRule('Description',600,true,{multiline:true}),
    requiresPrescription:(value: unknown) => { if (typeof value !== 'boolean') throw new Error('Choose whether a prescription is required.'); return value; },
};

export function lensFields(values: Record<string,unknown>) {
    const clean = checkFields(lensRules,values);
    if (clean.offer > clean.actual) throw new FieldError({ offer:'Offer price cannot exceed the actual price.' });
    return clean;
}

function diopter(label: string, min: number, max: number, optional = true): Rule<string> {
    return value => {
        const raw = value == null ? '' : String(value).trim();
        if (!raw) { if (optional) return ''; throw new Error(label + ' is required.'); }
        const number = Number(raw);
        if (!/^[+-]?\d{1,2}(\.\d{1,2})?$/.test(raw) || !Number.isFinite(number) || number < min || number > max || Math.round(number * 100) % 25 !== 0) {
            throw new Error(label + ' must be between ' + min + ' and ' + max + ' in steps of 0.25.');
        }
        return (number > 0 && !raw.startsWith('+') ? '+' : '') + number.toFixed(2).replace(/^(-?)/,'$1');
    };
}

const axisRule: Rule<string> = value => {
    const raw = value == null ? '' : String(value).trim();
    if (!raw) return '';
    if (!/^\d{1,3}$/.test(raw) || Number(raw) < 1 || Number(raw) > 180) throw new Error('Axis must be a whole number from 1 to 180.');
    return String(Number(raw));
};

export const prescriptionEyes = ['od','os'] as const;
/** The values are exactly what the customer entered or the optician's prescription shows. Nothing is calculated or suggested. */
export function prescriptionFields(value: unknown) {
    if (value == null) return null;
    if (typeof value !== 'object' || Array.isArray(value)) throw new FieldError({ prescription:'Enter the prescription values.' });
    const source = value as Record<string,unknown>;
    const errors: Record<string,string> = {};
    const out: Record<string,Record<string,string>|string> = {};
    let any = false;
    for (const eye of prescriptionEyes) {
        const raw = (source[eye] && typeof source[eye] === 'object' ? source[eye] : {}) as Record<string,unknown>;
        const row: Record<string,string> = {};
        const attempt = (key: string, rule: Rule<string>) => {
            try { row[key] = rule(raw[key]); } catch (error) { errors['prescription.' + eye + '.' + key] = (error as Error).message; }
        };
        attempt('sph',diopter('SPH',-20,20)); attempt('cyl',diopter('CYL',-10,10)); attempt('axis',axisRule); attempt('add',diopter('ADD',0.25,4));
        if (row.cyl && Number(row.cyl) !== 0 && !row.axis && !errors['prescription.' + eye + '.axis']) errors['prescription.' + eye + '.axis'] = 'Axis is required when CYL is entered.';
        if (Object.values(row).some(Boolean)) any = true;
        out[eye] = row;
    }
    try {
        const pd = source.pd == null ? '' : String(source.pd).trim();
        if (pd && (!/^\d{2}(\.\d)?$/.test(pd) || Number(pd) < 40 || Number(pd) > 80)) throw new Error('Pupillary distance must be between 40 and 80 mm.');
        out.pd = pd;
        if (pd) any = true;
    } catch (error) { errors['prescription.pd'] = (error as Error).message; }
    if (Object.keys(errors).length) throw new FieldError(errors);
    if (!any) return null;
    return out;
}

export const opticalOrderRules = {
    lensId:intRule('Lens',1),
    quantity:intRule('Quantity',1,20),
    fulfilment:oneOf(fulfilments,'Collection or delivery'),
    requestKey:requestKeyRule,
};
