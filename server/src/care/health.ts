import { Router } from 'express';
import type { PoolClient } from 'pg';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import { removalRoutes } from './lifecycle.js';
import { asset } from './uploadValidation.js';
import { adminPermission } from './access.js';
import { CareError, choice, download, endpoint, event, flag, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { assignedOperator } from './access.js';
import { documentTable, makePdf } from './pdf.js';
import { FieldError, boolRule, checkField, checkFields, dateRule, deliveryAddressRule, indianStates, oneOf, pinRule, textRule } from './validationRules.js';
import {
    appointmentDate, appointmentSlots, bookingTypeLabels, bookingTypes, customizedPackageFields, healthStatuses, providerRules,
    medicalCenterTypes, providerTypes, settingDefinitions, settingsServices, sponsoredPackageFields, sponsorKinds,
} from './healthRules.js';
import type { SettingsService } from './healthRules.js';
import type { Principal } from '../middleware/authMiddleware.js';

const money = (paise: number | null) => paise == null ? null : (paise / 100).toFixed(2);

async function sponsorVisibility(who: Principal) {
    if (who.kind === 'superadmin') return { corporate:true, insurance:true };
    const [corporate,insurance] = await Promise.all([adminPermission(who,'manageCorporate'),adminPermission(who,'manageInsurance')]);
    return { corporate, insurance };
}

/* ------------------------------------------------------------------ settings */
export async function settingValues(service: SettingsService, db: PoolClient | typeof pool = pool) {
    const {rows} = await db.query('SELECT key,enabled FROM care_service_settings WHERE service=$1',[service]);
    const saved = new Map<string,boolean>(rows.map((row: {key:string;enabled:boolean}) => [row.key,row.enabled]));
    return settingDefinitions[service].map(item => ({ key:item.key, title:item.title, desc:item.desc, effect:item.effect,
        enabled:saved.get(item.key) ?? item.on }));
}

export const serviceSettings = Router();
serviceSettings.get('/:service',endpoint(async(req,res)=>{
    const service = choice(req.params.service,settingsServices,'Service','service');
    respond(res,{ items:await settingValues(service) });
}));
serviceSettings.put('/:service',limited(60,60000),endpoint(async(req,res)=>{
    const service = choice(req.params.service,settingsServices,'Service','service');
    const body = input(req.body);
    const values = input(body.values);
    const known: readonly string[] = settingDefinitions[service].map(item => item.key);
    const extra = Object.keys(values).filter(key => !known.includes(key));
    if (extra.length) throw new FieldError({ values:'Unknown setting.' });
    const fields: Record<string,string> = {};
    const next: [string,boolean][] = [];
    for (const key of Object.keys(values)) {
        try { next.push([key,boolRule(key)(values[key])]); } catch { fields[key] = 'Choose On or Off.'; }
    }
    if (Object.keys(fields).length) throw new FieldError(fields);
    if (!next.length) throw new FieldError({ values:'There are no changes to save.' });
    await transaction(async db=>{
        for (const [key,enabled] of next) {
            await db.query(`INSERT INTO care_service_settings(service,key,enabled,updated_by_kind,updated_by_id) VALUES($1,$2,$3,$4,$5)
                ON CONFLICT (service,key) DO UPDATE SET enabled=EXCLUDED.enabled,updated_by_kind=EXCLUDED.updated_by_kind,
                updated_by_id=EXCLUDED.updated_by_id,updated_at=now()`,[service,key,enabled,req.user.kind,req.user.id]);
        }
    });
    respond(res,{ items:await settingValues(service) });
}));

/* ----------------------------------------------------------------- providers */
export const providerFields = 'id,name,provider_type,city,state,pin,address,supports_home_collection,active,created_at';

export const healthProviders = Router();
healthProviders.get('/',endpoint(async(req,res)=>{
    const p = page(req);
    const type = choice(req.query.type ?? '',['',...medicalCenterTypes],'Provider type','type');
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const location = text(req.query.location,'Location',80,true,'location');
    const {rows} = await pool.query('SELECT '+providerFields+`,(SELECT count(*)::integer FROM care_health_package_providers x WHERE x.provider_id=v.id) AS packages
        FROM care_providers v WHERE ($1::integer IS NULL OR operator_id=$1) AND archived_at IS NULL AND (name ILIKE $2 OR address ILIKE $2)
        AND concat_ws(' ',city,state,pin) ILIKE $3 AND ($4='' OR provider_type=$4)
        AND ($5='' OR ($5='active' AND active) OR ($5='inactive' AND NOT active))
        ORDER BY active DESC,name,id LIMIT $6 OFFSET $7`,
        [scopedAdminId(req.user),p.search,'%'+location+'%',type,status,p.limit+1,p.offset]);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));

const saveProvider = (editing: boolean) => endpoint(async(req,res)=>{
    const fields = input(req.body);
    const id = editing ? integer(req.params.id,'Provider ID') : null;
    const clean = checkFields({ ...providerRules, pin:pinRule,
        state:oneOf(indianStates,'State'), supportsHomeCollection:boolRule('Home sample collection') },fields);
    const result = await transaction(async db=>{
        if (id) {
            const {rowCount} = await db.query('SELECT 1 FROM care_providers WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',[id,scopedAdminId(req.user)]);
            if (!rowCount) throw new CareError(404,'Provider not found.');
            await db.query(`UPDATE care_providers SET name=$1,provider_type=$2,city=$3,state=$4,pin=$5,address=$6,supports_home_collection=$7,updated_at=now() WHERE id=$8`,
                [clean.name,clean.providerType,clean.city,clean.state,clean.pin,clean.address,clean.supportsHomeCollection,id]);
            await event(db,req.user,'health_provider',id,'updated');
            return id;
        }
        const {rows} = await db.query(`INSERT INTO care_providers(name,provider_type,city,state,pin,address,supports_home_collection,operator_id)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
            [clean.name,clean.providerType,clean.city,clean.state,clean.pin,clean.address,clean.supportsHomeCollection,await assignedOperator(db,req.user,fields.operatorId)]);
        await event(db,req.user,'health_provider',rows[0].id,'created');
        return rows[0].id as number;
    });
    const {rows} = await pool.query('SELECT '+providerFields+' FROM care_providers WHERE id=$1',[result]);
    respond(res,rows[0],editing?200:201);
});
healthProviders.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Provider ID');
    const {rows} = await pool.query('SELECT '+providerFields+`,updated_at,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name) ORDER BY p.name) FROM care_health_package_providers x JOIN care_health_packages p ON p.id=x.package_id
            WHERE x.provider_id=v.id AND p.archived_at IS NULL),'[]') AS assigned_packages,
        (SELECT count(*)::integer FROM care_health_bookings b WHERE b.provider_id=v.id) AS bookings
        FROM care_providers v WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL`,[id,scopedAdminId(req.user)]);
    if (!rows[0]) throw new CareError(404,'Provider not found.');
    respond(res,rows[0]);
}));
healthProviders.post('/',saveProvider(false));
healthProviders.put('/:id',saveProvider(true));
healthProviders.post('/:id/status',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Provider ID');
    const active = flag(input(req.body).active,'Provider status');
    await transaction(async db=>{
        const {rowCount} = await db.query('UPDATE care_providers SET active=$1,updated_at=now() WHERE id=$2 AND ($3::integer IS NULL OR operator_id=$3) AND archived_at IS NULL',[active,id,scopedAdminId(req.user)]);
        if (!rowCount) throw new CareError(404,'Provider not found.');
        await event(db,req.user,'health_provider',id,active?'activated':'deactivated');
    });
    respond(res,{ id, active });
}));

/* ------------------------------------------------------------- organizations */
export const healthOrganizations = Router();
healthOrganizations.get('/',endpoint(async(req,res)=>{
    const kind = choice(req.query.kind,sponsorKinds,'Assigned to','kind');
    const visible = await sponsorVisibility(req.user);
    if (!visible[kind]) throw new CareError(403,'Your account cannot list these organizations.');
    const p = page(req);
    const table = kind === 'corporate' ? 'corporates' : 'insurance_brokers';
    const {rows} = await pool.query(`SELECT id,name,location,status FROM ${table} WHERE name ILIKE $1 ORDER BY (status='Active') DESC,name LIMIT 50`,[p.search]);
    respond(res,{ items:rows });
}));

/* ------------------------------------------------------------------ packages */
const packageList = `p.id,p.kind,p.name,p.actual_paise,p.offer_paise,p.booking_type,p.active,p.created_at,p.updated_at,p.version,
    (p.image_file IS NOT NULL) AS has_image,p.corporate_id,p.broker_id,
    (SELECT count(*)::integer FROM care_health_package_parameters x WHERE x.package_id=p.id) AS parameter_count,
    COALESCE((SELECT jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'type',v.provider_type,'city',v.city,'active',v.active) ORDER BY v.name)
        FROM care_health_package_providers pp JOIN care_providers v ON v.id=pp.provider_id WHERE pp.package_id=p.id),'[]') AS providers,
    COALESCE(c.name,b.name) AS sponsor_name`;
const packageFrom = `FROM care_health_packages p LEFT JOIN corporates c ON c.id=p.corporate_id LEFT JOIN insurance_brokers b ON b.id=p.broker_id`;

function presentPackage(row: Record<string,unknown>, visible: { corporate:boolean; insurance:boolean }) {
    const { actual_paise,offer_paise,corporate_id,broker_id,sponsor_name,...rest } = row as Record<string,unknown> & { actual_paise:number|null; offer_paise:number|null;
        corporate_id:number|null; broker_id:number|null; sponsor_name:string|null };
    const kind = corporate_id ? 'corporate' : broker_id ? 'insurance' : null;
    const allowed = kind ? visible[kind] : false;
    return { ...rest, actual_price:money(actual_paise), offer_price:money(offer_paise),
        sponsor: kind ? { kind, id:allowed ? (corporate_id ?? broker_id) : null, name:allowed ? sponsor_name : null, restricted:!allowed } : null };
}

async function managedPackage(db: PoolClient | typeof pool, id: number, admin: number | null, lock = false) {
    const {rows} = await db.query('SELECT '+packageList+' '+packageFrom+' WHERE p.id=$1 AND ($2::integer IS NULL OR p.operator_id=$2) AND p.archived_at IS NULL'+(lock?' FOR UPDATE OF p':''),[id,admin]);
    if (!rows[0]) throw new CareError(404,'Package not found.');
    return rows[0];
}

export const healthPackages = Router();
healthPackages.get('/',endpoint(async(req,res)=>{
    const p = page(req);
    const kind = choice(req.query.kind ?? '',['','customized','sponsored'],'Package type','kind');
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const {rows} = await pool.query('SELECT '+packageList+' '+packageFrom+` WHERE ($1::integer IS NULL OR p.operator_id=$1) AND p.archived_at IS NULL AND p.name ILIKE $2
        AND ($3='' OR p.kind=$3) AND ($4='' OR ($4='active' AND p.active) OR ($4='inactive' AND NOT p.active))
        ORDER BY p.id DESC LIMIT $5 OFFSET $6`,[scopedAdminId(req.user),p.search,kind,status,p.limit+1,p.offset]);
    const visible = await sponsorVisibility(req.user);
    respond(res,{ items:rows.slice(0,p.limit).map(row=>presentPackage(row,visible)), hasMore:rows.length>p.limit });
}));

healthPackages.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const row = await managedPackage(pool,id,scopedAdminId(req.user));
    const {rows:parameters} = await pool.query('SELECT name FROM care_health_package_parameters WHERE package_id=$1 ORDER BY position',[id]);
    respond(res,{ ...presentPackage(row,await sponsorVisibility(req.user)), parameters:parameters.map((item: {name:string})=>item.name) });
}));

healthPackages.get('/:id/image',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const {rows} = await pool.query('SELECT image_mime,image_file FROM care_health_packages WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2)',[id,scopedAdminId(req.user)]);
    if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
    download(res,rows[0].image_mime,'package-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
}));

async function checkProviders(db: PoolClient, who: Principal, ids: number[], packageId: number | null, bookingType: string | null) {
    const {rows} = await db.query(`SELECT v.id,v.name,v.active,v.supports_home_collection,
        EXISTS(SELECT 1 FROM care_health_package_providers pp WHERE pp.package_id=$3 AND pp.provider_id=v.id) AS assigned
        FROM care_providers v WHERE v.id=ANY($1::integer[]) AND ($2::integer IS NULL OR v.operator_id=$2) AND v.archived_at IS NULL FOR KEY SHARE OF v`,[ids,scopedAdminId(who),packageId]);
    if (rows.length !== ids.length) throw new FieldError({ providerIds:'Select valid hospitals or diagnostic centres.' });
    const inactive = rows.filter((row: {active:boolean;assigned:boolean}) => !row.active && !row.assigned);
    if (inactive.length) throw new FieldError({ providerIds:'Inactive providers cannot be newly assigned: '+inactive.map((row: {name:string})=>row.name).join(', ')+'.' });
    if (bookingType === 'home_collection') {
        const unsupported = rows.filter((row: {supports_home_collection:boolean}) => !row.supports_home_collection);
        if (unsupported.length) throw new FieldError({ providerIds:'These providers do not offer home sample collection: '+unsupported.map((row: {name:string})=>row.name).join(', ')+'.' });
    }
}

const savePackage = (editing: boolean) => endpoint(async(req,res)=>{
    const body = input(req.body);
    const id = editing ? integer(req.params.id,'Package ID') : null;
    const prior = id ? await managedPackage(pool,id,scopedAdminId(req.user)) : null;
    const kind = prior ? prior.kind as string : choice(body.kind,['customized','sponsored'],'Package type','kind');
    const image = Object.hasOwn(body,'image') && body.image != null ? await asset('packageImage',body.image) : null;
    const visible = await sponsorVisibility(req.user);
    const saved = await transaction(async db=>{
        if (id) await managedPackage(db,id,scopedAdminId(req.user),true);
        let name: string; let providers: number[]; let parameters: string[];
        let actual: number | null = null, offer: number | null = null, bookingType: string | null = null;
        let corporate: number | null = null, broker: number | null = null;
        let held: number[] = [];
        if (kind === 'customized') {
            const clean = customizedPackageFields(body);
            ({ name,providers,parameters } = clean); actual = clean.actual; offer = clean.offer;
        } else {
            const clean = sponsoredPackageFields(body);
            ({ name,providers,parameters } = clean); bookingType = clean.bookingType;
            if (!visible[clean.sponsorKind]) throw new FieldError({ sponsorKind:'Your account cannot assign this organization type.' });
            const table = clean.sponsorKind === 'corporate' ? 'corporates' : 'insurance_brokers';
            const current = prior ? (clean.sponsorKind === 'corporate' ? prior.corporate_id : prior.broker_id) : null;
            const {rows} = await db.query(`SELECT status FROM ${table} WHERE id=$1 FOR KEY SHARE`,[clean.organizationId]);
            if (!rows[0]) throw new FieldError({ organizationId:'Select a valid organization.' });
            if (rows[0].status !== 'Active' && current !== clean.organizationId) throw new FieldError({ organizationId:'Select an active organization.' });
            if (clean.sponsorKind === 'corporate') corporate = clean.organizationId; else broker = clean.organizationId;
        }
        await checkProviders(db,req.user,providers,id,bookingType);
        let packageId: number;
        if (id) {
            await db.query(`UPDATE care_health_packages SET name=$1,actual_paise=$2,offer_paise=$3,booking_type=$4,corporate_id=$5,broker_id=$6,
                image_name=COALESCE($7,image_name),image_mime=COALESCE($8,image_mime),image_file=COALESCE($9,image_file),
                version=version+1,updated_at=now() WHERE id=$10`,
                [name,actual,offer,bookingType,corporate,broker,image ? 'package' : null,image?.mime ?? null,image?.content ?? null,id]);
            packageId = id;
            await db.query('DELETE FROM care_health_package_parameters WHERE package_id=$1',[id]);
            held = (await db.query('SELECT provider_id FROM care_health_package_providers WHERE package_id=$1 AND NOT active',[id])).rows.map((row: {provider_id:number})=>row.provider_id);
            await db.query('DELETE FROM care_health_package_providers WHERE package_id=$1',[id]);
        } else {
            const {rows} = await db.query(`INSERT INTO care_health_packages(kind,name,actual_paise,offer_paise,booking_type,corporate_id,broker_id,
                image_name,image_mime,image_file,operator_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
                [kind,name,actual,offer,bookingType,corporate,broker,image ? 'package' : null,image?.mime ?? null,image?.content ?? null,
                    await assignedOperator(db,req.user,body.operatorId)]);
            packageId = rows[0].id;
        }
        await db.query(`INSERT INTO care_health_package_parameters(package_id,position,name) SELECT $1,ordinality,value FROM unnest($2::text[]) WITH ORDINALITY AS t(value,ordinality)`,[packageId,parameters]);
        await db.query('INSERT INTO care_health_package_providers(package_id,provider_id,active) SELECT $1,p,NOT (p=ANY($3::integer[])) FROM unnest($2::integer[]) AS p',[packageId,providers,held]);
        await event(db,req.user,'health_package',packageId,id?'updated':'created');
        return packageId;
    });
    const row = await managedPackage(pool,saved,scopedAdminId(req.user));
    const {rows:parameters} = await pool.query('SELECT name FROM care_health_package_parameters WHERE package_id=$1 ORDER BY position',[saved]);
    respond(res,{ ...presentPackage(row,visible), parameters:parameters.map((item: {name:string})=>item.name) },editing?200:201);
});
healthPackages.post('/',limited(60,60000),savePackage(false));
healthPackages.put('/:id',limited(60,60000),savePackage(true));
healthPackages.post('/:id/status',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const active = flag(input(req.body).active,'Package status');
    await transaction(async db=>{
        await managedPackage(db,id,scopedAdminId(req.user),true);
        if (active) {
            const {rowCount} = await db.query(`SELECT 1 FROM care_health_package_providers pp JOIN care_providers v ON v.id=pp.provider_id AND v.active AND v.accepting_bookings WHERE pp.package_id=$1 AND pp.active`,[id]);
            if (!rowCount) throw new CareError(409,'Assign at least one active hospital or diagnostic centre before activating the package.');
        }
        await db.query('UPDATE care_health_packages SET active=$1,updated_at=now() WHERE id=$2',[active,id]);
        await event(db,req.user,'health_package',id,active?'activated':'deactivated');
    });
    respond(res,{ id, active });
}));

/* ------------------------------------------------------------ sponsorship link */
export const healthSponsorship = Router();
healthSponsorship.use(async(req,res,next)=>{
    if (!await adminPermission((req as CareRequest).user,'manageUsers')) {
        res.status(403).json({ success:false, message:'This operation requires user management access.' });
        return;
    }
    next();
});
healthSponsorship.get('/users',endpoint(async(req,res)=>{
    const p = page(req);
    const {rows} = await pool.query(`SELECT u.id,u.name,u.email,u.type,u.corporate_id,c.name AS corporate_name,u.insurance_broker_id,b.name AS broker_name
        FROM platform_users u LEFT JOIN corporates c ON c.id=u.corporate_id LEFT JOIN insurance_brokers b ON b.id=u.insurance_broker_id
        WHERE u.name ILIKE $1 OR u.email ILIKE $1 ORDER BY u.id DESC LIMIT 25`,[p.search]);
    respond(res,{ items:rows });
}));
healthSponsorship.put('/users/:id',limited(60,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'User ID');
    const body = input(req.body);
    const kind = choice(body.sponsorKind,['none',...sponsorKinds],'Sponsor type','sponsorKind');
    let organization: number | null = null;
    if (kind !== 'none') {
        organization = integer(body.organizationId,'Organization',1,2147483647,'organizationId');
        const visible = await sponsorVisibility(req.user);
        if (!visible[kind as 'corporate' | 'insurance']) throw new CareError(403,'Your account cannot assign this organization type.');
        const {rowCount} = await pool.query(`SELECT 1 FROM ${kind === 'corporate' ? 'corporates' : 'insurance_brokers'} WHERE id=$1 AND status='Active'`,[organization]);
        if (!rowCount) throw new FieldError({ organizationId:'Select an active organization.' });
    }
    await transaction(async db=>{
        const {rowCount} = await db.query('UPDATE platform_users SET corporate_id=$1,insurance_broker_id=$2 WHERE id=$3',
            [kind==='corporate'?organization:null,kind==='insurance'?organization:null,id]);
        if (!rowCount) throw new CareError(404,'User not found.');
        await event(db,req.user,'health_sponsorship',id,kind==='none'?'cleared':'assigned');
    });
    respond(res,{ id, sponsorKind:kind, organizationId:organization });
}));

/* ------------------------------------------------------------ booking reports */
const bookingSelect = `b.id,b.booking_id,lb.booking_code,b.user_id,u.name AS user_name,b.patient_name,b.package_id,b.package_name,b.package_kind,
    b.provider_id,b.provider_name,b.provider_city,b.booking_type,b.appointment_date::text AS appointment_date,b.appointment_slot,b.status,
    b.charged_paise,b.created_at,b.confirmed_at,b.completed_at,b.cancelled_at,b.sponsor_name,b.corporate_id,b.broker_id`;
const bookingFrom = `FROM care_health_bookings b JOIN user_service_bookings lb ON lb.id=b.booking_id JOIN platform_users u ON u.id=b.user_id
    JOIN care_health_packages p ON p.id=b.package_id`;

function bookingFilters(req: CareRequest, visible: { corporate:boolean; insurance:boolean }) {
    const values: unknown[] = [scopedAdminId(req.user)];
    const conditions = ['($1::integer IS NULL OR p.operator_id=$1)'];
    const add = (sql: (placeholder: string) => string, value: unknown) => { values.push(value); conditions.push(sql('$'+values.length)); };
    const q = text(req.query.q,'Search',100,true,'q');
    if (q) add(n=>`(lb.booking_code ILIKE ${n} OR u.name ILIKE ${n})`,'%'+q+'%');
    const packageId = req.query.packageId ? integer(req.query.packageId,'Package',1,2147483647,'packageId') : null;
    if (packageId) add(n=>`b.package_id=${n}`,packageId);
    const packageName = text(req.query.package,'Package',120,true,'package');
    if (packageName) add(n=>`b.package_name ILIKE ${n}`,'%'+packageName+'%');
    const providerName = text(req.query.provider,'Hospital or diagnostic centre',120,true,'provider');
    if (providerName) add(n=>`b.provider_name ILIKE ${n}`,'%'+providerName+'%');
    const kind = choice(req.query.kind ?? '',['','customized','sponsored'],'Package type','kind');
    if (kind) add(n=>`b.package_kind=${n}`,kind);
    const providerId = req.query.providerId ? integer(req.query.providerId,'Provider',1,2147483647,'providerId') : null;
    if (providerId) add(n=>`b.provider_id=${n}`,providerId);
    const type = choice(req.query.bookingType ?? '',['',...bookingTypes],'Booking type','bookingType');
    if (type) add(n=>`b.booking_type=${n}`,type);
    const status = choice(req.query.status ?? '',['',...healthStatuses],'Status','status');
    if (status) add(n=>`b.status=${n}`,status);
    const dateField = choice(req.query.dateField ?? 'booked',['booked','appointment'],'Date type','dateField');
    const from = checkField('from',dateRule('start date'),req.query.from);
    const to = checkField('to',dateRule('end date'),req.query.to);
    if (from && to && from > to) throw new FieldError({ to:'End date cannot be before the start date.' });
    const column = dateField === 'booked' ? "(b.created_at AT TIME ZONE 'Asia/Kolkata')::date" : 'b.appointment_date';
    if (from) add(n=>`${column}>=${n}::date`,from);
    if (to) add(n=>`${column}<=${n}::date`,to);
    const sponsorKind = choice(req.query.sponsorKind ?? '',['',...sponsorKinds],'Sponsor type','sponsorKind');
    if (sponsorKind) {
        if (!visible[sponsorKind as 'corporate' | 'insurance']) throw new CareError(403,'Your account cannot filter by this organization type.');
        add(n=>sponsorKind==='corporate'?`b.corporate_id IS NOT NULL AND (${n}::integer IS NULL OR b.corporate_id=${n})`:`b.broker_id IS NOT NULL AND (${n}::integer IS NULL OR b.broker_id=${n})`,
            req.query.organizationId ? integer(req.query.organizationId,'Organization',1,2147483647,'organizationId') : null);
    }
    return { where:conditions.join(' AND '), values };
}

function presentBooking(row: Record<string,unknown>, visible: { corporate:boolean; insurance:boolean }) {
    const { charged_paise,corporate_id,broker_id,sponsor_name,...rest } = row as Record<string,unknown> & { charged_paise:number; corporate_id:number|null; broker_id:number|null; sponsor_name:string|null };
    const kind = corporate_id ? 'corporate' : broker_id ? 'insurance' : null;
    return { ...rest, booking_type_label:bookingTypeLabels[row.booking_type as 'clinic_visit'], charged_amount:money(charged_paise),
        sponsor: kind ? { kind, name:visible[kind] ? sponsor_name : null, restricted:!visible[kind] } : null };
}

async function bookingReport(req: CareRequest, paged: boolean) {
    const visible = await sponsorVisibility(req.user);
    const f = bookingFilters(req,visible);
    const p = page(req);
    const summary = await pool.query(`SELECT count(*)::integer AS total,
        count(*) FILTER(WHERE b.status='pending')::integer AS pending,count(*) FILTER(WHERE b.status='confirmed')::integer AS confirmed,
        count(*) FILTER(WHERE b.status='completed')::integer AS completed,count(*) FILTER(WHERE b.status='cancelled')::integer AS cancelled,
        count(*) FILTER(WHERE b.package_kind='customized')::integer AS customized,count(*) FILTER(WHERE b.package_kind='sponsored')::integer AS sponsored
        ${bookingFrom} WHERE ${f.where}`,f.values);
    const {rows} = await pool.query(`SELECT ${bookingSelect} ${bookingFrom} WHERE ${f.where} ORDER BY b.id DESC ${paged ? `LIMIT ${p.limit+1} OFFSET ${p.offset}` : 'LIMIT 5000'}`,f.values);
    return { visible, summary:summary.rows[0], rows, p };
}

export const healthBookings = Router();
healthBookings.get('/',endpoint(async(req,res)=>{
    const { visible,summary,rows,p } = await bookingReport(req,true);
    respond(res,{ summary, items:rows.slice(0,p.limit).map(row=>presentBooking(row,visible)), hasMore:rows.length>p.limit });
}));
healthBookings.get('/export/:format',limited(10,60000),endpoint(async(req,res)=>{
    const format = choice(req.params.format,['xlsx','pdf'],'Format');
    const { visible,rows } = await bookingReport(req,false);
    const items = rows.map(row=>presentBooking(row,visible)) as unknown as Array<Record<string,any>>;
    const head = ['Booking ID','User','Patient','Package','Package type','Hospital / Diagnostic Centre','Booking type','Booked on','Appointment date','Status'];
    const cells = items.map(item=>[item.booking_code,item.user_name,item.patient_name,item.package_name,item.package_kind,item.provider_name+', '+item.provider_city,
        item.booking_type_label,new Date(item.created_at).toISOString().slice(0,10),item.appointment_date+' '+item.appointment_slot,item.status].map(String));
    if (format === 'xlsx') {
        const data = await writeXlsx([{ sheet:'Health checkup bookings', data:[head,...cells] }]).toBuffer();
        download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-health-checkup-bookings.xlsx',data);
        return;
    }
    const data = await makePdf('Health checkup booking report',doc=>{
        doc.fontSize(9).text('Filtered booking records. Clinical results are not part of this report.').moveDown();
        documentTable(doc,['Booking ID','Package','Provider','Appointment','Status'],
            cells.map(c=>[c[0],c[3],c[5],c[8],c[9]]),[85,130,130,100,62]);
    });
    download(res,'application/pdf','ZoroCare-health-checkup-bookings.pdf',data);
}));

const legacyStatus = { pending:'Confirmed', confirmed:'Confirmed', completed:'Completed', cancelled:'Cancelled' } as const;
const transitions: Record<string,string[]> = { pending:['confirmed','cancelled'], confirmed:['completed','cancelled'], completed:[], cancelled:[] };

export async function setStatus(db: PoolClient, who: Principal, id: number, status: string, owner?: number) {
    const {rows} = await db.query(`SELECT b.*,b.appointment_date::text AS appt,p.operator_id FROM care_health_bookings b JOIN care_health_packages p ON p.id=b.package_id WHERE b.id=$1 FOR UPDATE OF b`,[id]);
    const row = rows[0];
    if (!row || (owner !== undefined && row.user_id !== owner) || (who.kind === 'admin' && row.operator_id !== who.id)) throw new CareError(404,'Booking not found.');
    if (!transitions[row.status].includes(status)) throw new CareError(409,'This booking cannot move from '+row.status+' to '+status+'.');
    if (status === 'completed') {
        const today = new Date(Date.now()+330*60000).toISOString().slice(0,10);
        if (row.appt > today) {
            throw new CareError(409,'A booking cannot be completed before its appointment date.');
        }
    }
    await db.query(`UPDATE care_health_bookings SET status=$1,updated_at=now(),
        confirmed_at=CASE WHEN $1='confirmed' THEN now() ELSE confirmed_at END,completed_at=CASE WHEN $1='completed' THEN now() ELSE completed_at END,
        cancelled_at=CASE WHEN $1='cancelled' THEN now() ELSE cancelled_at END WHERE id=$2`,[status,id]);
    await db.query('UPDATE user_service_bookings SET status=$1 WHERE id=$2',[legacyStatus[status as keyof typeof legacyStatus],row.booking_id]);
    /* The clinic checkup follows its booking; clinic staff move it through the intermediate steps. */
    await db.query(`UPDATE care_clinic_checkups SET status=CASE WHEN $1='confirmed' AND status='pending' THEN 'scheduled' WHEN $1='completed' THEN 'completed' WHEN $1='cancelled' THEN 'cancelled' ELSE status END,
        completed_at=CASE WHEN $1='completed' THEN now() ELSE completed_at END,updated_at=now() WHERE booking_id=$2`,[status,id]);
    await event(db,who,'health_booking',id,status);
}

healthBookings.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Booking ID');
    const {rows} = await pool.query(`SELECT ${bookingSelect},b.parameters,b.actual_paise,b.offer_paise,b.address,b.pin,b.fasting_confirmed ${bookingFrom}
        WHERE b.id=$1 AND ($2::integer IS NULL OR p.operator_id=$2)`,[id,scopedAdminId(req.user)]);
    if (!rows[0]) throw new CareError(404,'Booking not found.');
    const {actual_paise,offer_paise,...rest} = rows[0];
    respond(res,{ ...presentBooking(rest,await sponsorVisibility(req.user)), actual_price:money(actual_paise), offer_price:money(offer_paise) });
}));
healthBookings.post('/:id/status',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Booking ID');
    const status = choice(input(req.body).status,['confirmed','completed','cancelled'],'Booking status','status');
    await transaction(db=>setStatus(db,req.user,id,status));
    respond(res,{ id, status });
}));

export const healthOverview = Router();
healthOverview.get('/',endpoint(async(req,res)=>{
    const admin = scopedAdminId(req.user);
    const {rows} = await pool.query(`WITH scope AS (SELECT b.* FROM care_health_bookings b JOIN care_health_packages p ON p.id=b.package_id WHERE ($1::integer IS NULL OR p.operator_id=$1))
        SELECT (SELECT count(*)::integer FROM care_providers WHERE active AND archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)) AS providers,
        (SELECT count(*)::integer FROM care_health_packages WHERE active AND archived_at IS NULL AND ($1::integer IS NULL OR operator_id=$1)) AS active_packages,
        (SELECT count(*)::integer FROM scope WHERE created_at>=date_trunc('month',now())) AS bookings_this_month,
        (SELECT count(*)::integer FROM scope WHERE package_kind='sponsored') AS sponsored_bookings,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('label',week,'count',n) ORDER BY week) FROM
            (SELECT to_char(date_trunc('week',created_at),'DD Mon') AS week,date_trunc('week',created_at) AS ord,count(*)::integer AS n FROM scope
             WHERE created_at>=now()-interval '6 weeks' GROUP BY 1,2) t),'[]') AS trend,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('label',provider_name,'count',n) ORDER BY n DESC) FROM
            (SELECT provider_name,count(*)::integer AS n FROM scope GROUP BY provider_name ORDER BY n DESC LIMIT 5) t),'[]') AS top_providers`,[admin]);
    respond(res,rows[0]);
}));

/* ----------------------------------------------------------------- user side */
export const userHealth = Router();
const eligible = `SELECT p.* FROM care_health_packages p, (SELECT corporate_id,insurance_broker_id FROM platform_users WHERE id=$1) me
    WHERE p.active AND (p.kind='customized'
        OR (p.corporate_id IS NOT NULL AND p.corporate_id=me.corporate_id AND EXISTS(SELECT 1 FROM corporates c WHERE c.id=p.corporate_id AND c.status='Active'))
        OR (p.broker_id IS NOT NULL AND p.broker_id=me.insurance_broker_id AND EXISTS(SELECT 1 FROM insurance_brokers b WHERE b.id=p.broker_id AND b.status='Active')))
    AND EXISTS(SELECT 1 FROM care_health_package_providers pp JOIN care_providers v ON v.id=pp.provider_id AND v.active AND v.accepting_bookings WHERE pp.package_id=p.id AND pp.active)`;

async function visiblePackage(db: PoolClient | typeof pool, user: number, id: number, lock = false) {
    if (lock) await db.query('SELECT 1 FROM care_health_packages WHERE id=$1 FOR SHARE',[id]);
    const {rows} = await db.query(`SELECT * FROM (${eligible}) e WHERE e.id=$2`,[user,id]);
    if (!rows[0]) throw new CareError(404,'This package is not available.');
    return rows[0];
}

const userPackage = (row: Record<string,unknown>) => {
    const { actual_paise,offer_paise,image_file,image_mime,image_name,corporate_id,broker_id,operator_id,...rest } = row as Record<string,unknown> & {
        actual_paise:number|null; offer_paise:number|null; corporate_id:number|null; broker_id:number|null };
    void image_file; void image_mime; void image_name; void operator_id; void corporate_id; void broker_id;
    return { ...rest, actual_price:money(actual_paise), offer_price:money(offer_paise), has_image:!!image_file };
};

userHealth.get('/options',endpoint(async(req,res)=>{
    const [dependents,profile,health] = await Promise.all([
        pool.query('SELECT id,name,relation FROM user_dependents WHERE user_id=$1 ORDER BY name',[req.user.id]),
        pool.query('SELECT name,pincode,location FROM platform_users WHERE id=$1',[req.user.id]),
        settingValues('health_checkup'),
    ]);
    const flags = Object.fromEntries(health.map(item=>[item.key,item.enabled]));
    respond(res,{ dependents:dependents.rows, profile:profile.rows[0], slots:appointmentSlots, bookingTypes:bookingTypes.map(value=>({ value, label:bookingTypeLabels[value] })),
        settings:{ requireFasting:flags.requireFasting, autoAssign:flags.autoAssign, allowHomeCollection:flags.allowHomeCollection } });
}));

userHealth.get('/packages',endpoint(async(req,res)=>{
    const kind = choice(req.query.kind ?? '',['','customized','sponsored'],'Package type','kind');
    const q = '%'+text(req.query.q,'Search',100,true,'q')+'%';
    const {rows} = await pool.query(`SELECT e.id,e.kind,e.name,e.actual_paise,e.offer_paise,e.booking_type,(e.image_file IS NOT NULL) AS has_image,
        (SELECT count(*)::integer FROM care_health_package_parameters x WHERE x.package_id=e.id) AS parameter_count,
        COALESCE(c.name,b.name) AS sponsor_name FROM (${eligible}) e LEFT JOIN corporates c ON c.id=e.corporate_id LEFT JOIN insurance_brokers b ON b.id=e.broker_id
        WHERE e.name ILIKE $2 AND ($3='' OR e.kind=$3) ORDER BY e.kind,e.name LIMIT 100`,[req.user.id,q,kind]);
    respond(res,{ items:rows.map(({actual_paise,offer_paise,...row})=>({ ...row, actual_price:money(actual_paise), offer_price:money(offer_paise) })) });
}));

userHealth.get('/packages/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const row = await visiblePackage(pool,req.user.id,id);
    const [parameters,providers,sponsor] = await Promise.all([
        pool.query('SELECT name FROM care_health_package_parameters WHERE package_id=$1 ORDER BY position',[id]),
        pool.query(`SELECT v.id,v.name,v.provider_type,v.city,v.state,v.supports_home_collection FROM care_health_package_providers pp
            JOIN care_providers v ON v.id=pp.provider_id AND v.active AND v.accepting_bookings WHERE pp.package_id=$1 AND pp.active ORDER BY v.name`,[id]),
        pool.query('SELECT COALESCE((SELECT name FROM corporates WHERE id=$1),(SELECT name FROM insurance_brokers WHERE id=$2)) AS name',[row.corporate_id,row.broker_id]),
    ]);
    respond(res,{ ...userPackage(row), sponsor_name:sponsor.rows[0].name, parameters:parameters.rows.map((item: {name:string})=>item.name), providers:providers.rows });
}));

userHealth.get('/packages/:id/image',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const row = await visiblePackage(pool,req.user.id,id);
    if (!row.image_file) throw new CareError(404,'No image is available.');
    download(res,row.image_mime,'package-'+id+'.'+String(row.image_mime).split('/')[1].replace('jpeg','jpg'),row.image_file,true);
}));

const longDate = (date: string) => new Date(date+'T00:00:00Z').toLocaleDateString('en-US',{ weekday:'short', month:'short', day:'numeric', year:'numeric', timeZone:'UTC' });

userHealth.post('/bookings',limited(Number(process.env.CARE_BOOKING_RATE_LIMIT) || 12,60000),endpoint(async(req,res)=>{
    const body = input(req.body);
    const fields = checkFields({
        packageId:value=>integer(value,'Package',1,2147483647,'packageId'),
        bookingType:oneOf(bookingTypes,'Booking type'),
        date:appointmentDate, slot:oneOf(appointmentSlots,'Appointment slot'),
        requestKey:textRule('Request key',80,false,{min:8}),
        providerId:value=>value==null||value===''?null:integer(value,'Hospital or diagnostic centre',1,2147483647,'providerId'),
        dependentId:value=>value==null||value===''?null:integer(value,'Patient',1,2147483647,'dependentId'),
        fastingConfirmed:value=>value===true,
    },body);
    const booking = await transaction(async db=>{
        const existing = await db.query('SELECT id FROM care_health_bookings WHERE user_id=$1 AND request_key=$2',[req.user.id,fields.requestKey]);
        if (existing.rows[0]) return existing.rows[0].id as number;
        const pkg = await visiblePackage(db,req.user.id,fields.packageId,true);
        const settings = Object.fromEntries((await settingValues('health_checkup',db)).map(item=>[item.key,item.enabled]));
        if (pkg.kind === 'sponsored' && pkg.booking_type !== fields.bookingType) throw new FieldError({ bookingType:'This package supports '+bookingTypeLabels[pkg.booking_type as 'clinic_visit']+' only.' });
        if (fields.bookingType === 'home_collection' && !settings.allowHomeCollection) throw new FieldError({ bookingType:'Home Sample Collection is currently unavailable.' });
        if (settings.requireFasting && !fields.fastingConfirmed) throw new FieldError({ fastingConfirmed:'Confirm that you have read the fasting guidance.' });
        let address: string | null = null, pin: string | null = null;
        if (fields.bookingType === 'home_collection') {
            const home = checkFields({ address:deliveryAddressRule, pin:pinRule },{ address:body.address, pin:body.pin });
            address = home.address; pin = home.pin;
        }
        const {rows:me} = await db.query('SELECT name,pincode,location FROM platform_users WHERE id=$1',[req.user.id]);
        let patient = me[0].name as string;
        let dependent: number | null = null;
        if (fields.dependentId) {
            const {rows} = await db.query('SELECT id,name FROM user_dependents WHERE id=$1 AND user_id=$2',[fields.dependentId,req.user.id]);
            if (!rows[0]) throw new FieldError({ dependentId:'Select one of your dependents.' }, 404);
            patient = rows[0].name; dependent = rows[0].id;
        }
        const needHome = fields.bookingType === 'home_collection';
        const candidates = await db.query(`SELECT v.id,v.name,v.city,v.pin,v.supports_home_collection FROM care_health_package_providers pp
            JOIN care_providers v ON v.id=pp.provider_id AND v.active AND v.accepting_bookings WHERE pp.package_id=$1 AND pp.active AND CASE WHEN $2::boolean THEN v.supports_home_collection ELSE v.clinic_visit END
            ORDER BY (v.pin=$3) DESC,(left(v.pin,3)=left($3,3)) DESC,(position(lower(v.city) in lower($4))>0) DESC,v.id`,
            [pkg.id,needHome,String(pin ?? me[0].pincode ?? ''),String(me[0].location ?? '')]);
        let provider = fields.providerId ? candidates.rows.find((row: {id:number})=>row.id===fields.providerId) : undefined;
        if (fields.providerId && !provider) throw new FieldError({ providerId:'This provider is not available for the selected package and booking type.' });
        if (!provider) {
            if (!settings.autoAssign || !candidates.rows[0]) throw new FieldError({ providerId:'Select a hospital or diagnostic centre.' });
            provider = candidates.rows[0];
        }
        const {rows:parameters} = await db.query('SELECT name FROM care_health_package_parameters WHERE package_id=$1 ORDER BY position',[pkg.id]);
        const {rows:sponsor} = await db.query('SELECT COALESCE((SELECT name FROM corporates WHERE id=$1),(SELECT name FROM insurance_brokers WHERE id=$2)) AS name',[pkg.corporate_id,pkg.broker_id]);
        const charged = pkg.kind === 'customized' ? pkg.offer_paise as number : 0;
        let legacy: { id:number } | undefined;
        for (let attempt = 0; attempt < 5 && !legacy; attempt++) {
            const code = 'ZC-' + String(Math.floor(100000 + Math.random() * 900000));
            const inserted = await db.query(`INSERT INTO user_service_bookings(booking_code,user_id,service_id,service_title,consultation_type,speciality,patient_name,booking_date,
                booking_time,mode,payment_type,payment_method,amount,status,care_dependent_id) VALUES($1,$2,'full-body-checkup',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Confirmed',$13)
                ON CONFLICT (booking_code) DO NOTHING RETURNING id`,
                [code,req.user.id,String(pkg.name).slice(0,150),'Health Checkup',String(provider.name).slice(0,100),patient,longDate(fields.date),fields.slot,
                    bookingTypeLabels[fields.bookingType],pkg.kind === 'sponsored' ? 'Sponsored' : 'Paid','Not collected online',Math.round(charged/100),dependent]);
            legacy = inserted.rows[0];
        }
        if (!legacy) throw new CareError(500,'Unable to complete the operation.');
        const {rows} = await db.query(`INSERT INTO care_health_bookings(booking_id,user_id,dependent_id,patient_name,package_id,package_name,package_kind,parameters,actual_paise,
            offer_paise,charged_paise,provider_id,provider_name,provider_city,booking_type,corporate_id,broker_id,sponsor_name,appointment_date,appointment_slot,address,pin,
            fasting_confirmed,request_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24) RETURNING id`,
            [legacy.id,req.user.id,dependent,patient,pkg.id,pkg.name,pkg.kind,JSON.stringify(parameters.map((item: {name:string})=>item.name)),pkg.actual_paise,pkg.offer_paise,charged,
                provider.id,provider.name,provider.city,fields.bookingType,pkg.corporate_id,pkg.broker_id,sponsor[0].name,fields.date,fields.slot,address,pin,fields.fastingConfirmed,fields.requestKey]);
        await db.query("INSERT INTO care_clinic_checkups(booking_id,provider_id,status) VALUES($1,$2,'pending')",[rows[0].id,provider.id]);
        await event(db,req.user,'health_booking',rows[0].id,'created');
        return rows[0].id as number;
    });
    respond(res,await ownBooking(req.user.id,booking),201);
}));

async function ownBooking(user: number, id: number) {
    const {rows} = await pool.query(`SELECT ${bookingSelect},b.parameters,b.actual_paise,b.offer_paise,b.address,b.pin,b.fasting_confirmed ${bookingFrom} WHERE b.id=$1 AND b.user_id=$2`,[id,user]);
    if (!rows[0]) throw new CareError(404,'Booking not found.');
    const {actual_paise,offer_paise,corporate_id,broker_id,user_name,...rest} = rows[0];
    void corporate_id; void broker_id; void user_name;
    const charged = rest.charged_paise as number; delete rest.charged_paise;
    return { ...rest, booking_type_label:bookingTypeLabels[rest.booking_type as 'clinic_visit'], charged_amount:money(charged), actual_price:money(actual_paise), offer_price:money(offer_paise) };
}

userHealth.get('/bookings',endpoint(async(req,res)=>{
    const p = page(req);
    const status = choice(req.query.status ?? '',['',...healthStatuses],'Status','status');
    const {rows} = await pool.query(`SELECT b.id FROM care_health_bookings b WHERE b.user_id=$1 AND ($2='' OR b.status=$2) ORDER BY b.id DESC LIMIT $3 OFFSET $4`,
        [req.user.id,status,p.limit+1,p.offset]);
    const items = await Promise.all(rows.slice(0,p.limit).map((row: {id:number})=>ownBooking(req.user.id,row.id)));
    respond(res,{ items, hasMore:rows.length>p.limit });
}));
userHealth.get('/bookings/:id',endpoint(async(req,res)=>respond(res,await ownBooking(req.user.id,integer(req.params.id,'Booking ID')))));
userHealth.post('/bookings/:id/cancel',limited(30,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Booking ID');
    await transaction(db=>setStatus(db,req.user,id,'cancelled',req.user.id));
    respond(res,await ownBooking(req.user.id,id));
}));

removalRoutes(healthProviders,'health_provider','/:id',req=>({ id:integer(req.params.id,'Provider ID'), extra:null }));
removalRoutes(healthPackages,'health_package','/:id',req=>({ id:integer(req.params.id,'Package ID'), extra:null }));
