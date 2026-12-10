import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import type { Principal } from '../middleware/authMiddleware.js';
import { assignedOperator } from './access.js';
import { CareError, choice, download, endpoint, event, flag, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { removalRoutes } from './lifecycle.js';
import { documentTable, makePdf } from './pdf.js';
import {
    internationalMobile, leadStatuses, leadTransitions, nriCountries, nriPackageFields, nriRequestRules, nriServiceStatuses, serviceTransitions, statusLabel,
} from './partnerRules.js';
import { asset } from './uploadValidation.js';
import { FieldError, checkFields, dateRange, dateRule, intRule, oneOf, textRule } from './validationRules.js';

const amount = (minor: number | string | null) => minor == null ? null : (Number(minor) / 100).toFixed(2);
const packageColumns = `id,name,description,category,smart_ring,country,currency,country_price_minor,inr_paise,services,duration,active,created_at,updated_at,operator_id,
    (image_file IS NOT NULL) AS has_image`;
const presentPackage = (row: Record<string,unknown>) => {
    const { country_price_minor,inr_paise,...rest } = row as Record<string,unknown> & { country_price_minor:string; inr_paise:string };
    return { ...rest, country_price:amount(country_price_minor), inr_price:amount(inr_paise) };
};

/* ================================================================== management */
export const nriAdmin = Router();
export const nriPackages = Router();
nriAdmin.use('/packages',nriPackages);

nriPackages.get('/',endpoint(async(req,res)=>{
    const p = page(req);
    const country = text(req.query.country,'Country',60,true,'country');
    const currency = text(req.query.currency,'Currency',3,true,'currency').toUpperCase();
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const {rows} = await pool.query(`SELECT ${packageColumns},(SELECT count(*)::integer FROM care_nri_requests r WHERE r.package_id=k.id) AS requests FROM care_nri_packages k
        WHERE ($1::integer IS NULL OR operator_id=$1) AND archived_at IS NULL AND (name ILIKE $2 OR description ILIKE $2)
        AND ($3='' OR country=$3) AND ($4='' OR currency=$4) AND ($5='' OR ($5='active' AND active) OR ($5='inactive' AND NOT active))
        ORDER BY id DESC LIMIT $6 OFFSET $7`,[scopedAdminId(req.user),p.search,country,currency,status,p.limit+1,p.offset]);
    respond(res,{ items:rows.slice(0,p.limit).map(presentPackage), hasMore:rows.length>p.limit });
}));

nriPackages.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const {rows} = await pool.query(`SELECT ${packageColumns},(SELECT a.name FROM admins a WHERE a.id=k.operator_id) AS operator_name,
        (SELECT count(*)::integer FROM care_nri_requests r WHERE r.package_id=k.id) AS requests FROM care_nri_packages k
        WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL`,[id,scopedAdminId(req.user)]);
    if (!rows[0]) throw new CareError(404,'NRI package not found.');
    respond(res,presentPackage(rows[0]));
}));

const savePackage = (editing: boolean) => endpoint(async(req,res)=>{
    const fields = input(req.body);
    const id = editing ? integer(req.params.id,'Package ID') : null;
    if (id) {
        const owned = await pool.query('SELECT 1 FROM care_nri_packages WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL',[id,scopedAdminId(req.user)]);
        if (!owned.rowCount) throw new CareError(404,'NRI package not found.');
    }
    const clean = nriPackageFields(fields);
    const image = Object.hasOwn(fields,'nriImage') && fields.nriImage != null ? await asset('nriImage',fields.nriImage) : null;
    const values = [clean.name,clean.description,clean.category,clean.smartRing,clean.country,clean.currency,clean.countryPrice,clean.inrPrice,clean.services,clean.duration];
    const result = await transaction(async db=>{
        if (id) {
            const locked = await db.query('SELECT id FROM care_nri_packages WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE',[id,scopedAdminId(req.user)]);
            if (!locked.rowCount) throw new CareError(404,'NRI package not found.');
            await db.query(`UPDATE care_nri_packages SET name=$1,description=$2,category=$3,smart_ring=$4,country=$5,currency=$6,country_price_minor=$7,inr_paise=$8,services=$9,duration=$10,
                image_mime=COALESCE($11,image_mime),image_file=COALESCE($12,image_file),updated_at=now() WHERE id=$13`,[...values,image?.mime??null,image?.content??null,id]);
            await event(db,req.user,'nri_package',id,'updated');
            return id;
        }
        const {rows} = await db.query(`INSERT INTO care_nri_packages(name,description,category,smart_ring,country,currency,country_price_minor,inr_paise,services,duration,image_mime,image_file,operator_id)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,[...values,image?.mime??null,image?.content??null,await assignedOperator(db,req.user,fields.operatorId)]);
        await event(db,req.user,'nri_package',rows[0].id,'created');
        return rows[0].id as number;
    });
    respond(res,{ id:result },editing?200:201);
});
nriPackages.post('/',savePackage(false));
nriPackages.put('/:id',savePackage(true));
nriPackages.post('/:id/status',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const active = flag(input(req.body).active,'Package status');
    await transaction(async db=>{
        const {rowCount} = await db.query('UPDATE care_nri_packages SET active=$1,updated_at=now() WHERE id=$2 AND ($3::integer IS NULL OR operator_id=$3) AND archived_at IS NULL',[active,id,scopedAdminId(req.user)]);
        if (!rowCount) throw new CareError(404,'NRI package not found.');
        await event(db,req.user,'nri_package',id,active?'activated':'deactivated');
    });
    respond(res,{ id, active });
}));
nriPackages.get('/:id/image',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const {rows} = await pool.query('SELECT image_mime,image_file FROM care_nri_packages WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL',[id,scopedAdminId(req.user)]);
    if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
    download(res,rows[0].image_mime,'nri-package-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
}));
removalRoutes(nriPackages,'nri_package','/:id',req=>({ id:integer(req.params.id,'Package ID'), extra:null }));

/* ----------------------------------------------------------------------- leads */
const requestColumns = `r.id,r.reference,r.customer_name,r.country,r.mobile,r.email,r.contact_method,r.requested_service,r.package_id,r.package_name,r.package_currency,
    r.package_country_price_minor,r.package_inr_paise,r.beneficiary_name,r.beneficiary_relation,r.beneficiary_age,r.service_city,r.service_pin,r.message,r.lead_status,r.service_status,
    r.service_date::text AS service_date,r.assigned_admin_id,a.name AS assigned_admin,r.created_at,r.updated_at,r.closed_at`;
export const nriRequestFrom = `FROM care_nri_requests r LEFT JOIN care_nri_packages k ON k.id=r.package_id LEFT JOIN admins a ON a.id=r.assigned_admin_id`;
export const nriVisible = `($1::integer IS NULL OR r.assigned_admin_id=$1 OR k.operator_id=$1 OR (r.assigned_admin_id IS NULL AND r.package_id IS NULL))`;
const presentRequest = (row: Record<string,unknown>) => {
    const { package_country_price_minor,package_inr_paise,...rest } = row as Record<string,unknown> & { package_country_price_minor:string|null; package_inr_paise:string|null };
    return { ...rest, package_country_price:amount(package_country_price_minor), package_inr_price:amount(package_inr_paise) };
};

function filters(req: CareRequest, values: unknown[]) {
    const where: string[] = [];
    const add = (sql: string, value: unknown) => { values.push(value); where.push(sql.replaceAll('?','$'+values.length)); };
    const q = text(req.query.q,'Search',100,true,'q');
    const country = text(req.query.country,'Country',60,true,'country');
    const service = text(req.query.service,'Service',160,true,'service');
    const packageId = req.query.package ? integer(req.query.package,'Package',1,2147483647,'package') : null;
    const lead = choice(req.query.lead ?? '',['',...leadStatuses],'Lead status','lead');
    const serviceStatus = choice(req.query.serviceStatus ?? '',['',...nriServiceStatuses],'Service status','serviceStatus');
    const scope = choice(req.query.scope ?? '',['','open','history'],'Scope','scope');
    const range = dateRange(req.query.from,req.query.to);
    if (q) add('(r.reference ILIKE ? OR r.customer_name ILIKE ? OR r.email ILIKE ?)','%'+q+'%');
    if (country) add('r.country=?',country);
    if (service) add('r.requested_service ILIKE ?','%'+service+'%');
    if (packageId) add('r.package_id=?',packageId);
    if (lead) add('r.lead_status=?',lead);
    if (serviceStatus) add('r.service_status=?',serviceStatus);
    if (scope === 'open') where.push("r.lead_status IN ('new','contacted','in_progress')");
    if (scope === 'history') where.push("r.lead_status IN ('converted','closed')");
    if (range.start) add("(r.created_at AT TIME ZONE 'Asia/Kolkata')::date>=?::date",range.start);
    if (range.end) add("(r.created_at AT TIME ZONE 'Asia/Kolkata')::date<=?::date",range.end);
    return where.length ? ' AND ' + where.join(' AND ') : '';
}

async function list(req: CareRequest, paged: boolean) {
    const values: unknown[] = [scopedAdminId(req.user)];
    const where = filters(req,values);
    const p = paged ? page(req) : { limit:5000, offset:0 };
    values.push(p.limit+1,p.offset);
    const {rows} = await pool.query(`SELECT ${requestColumns} ${nriRequestFrom} WHERE ${nriVisible}${where} ORDER BY r.id DESC LIMIT $${values.length-1} OFFSET $${values.length}`,values);
    return { rows, p };
}

const requests = Router();
nriAdmin.use('/requests',requests);
requests.get('/',endpoint(async(req,res)=>{
    const { rows,p } = await list(req,true);
    respond(res,{ items:rows.slice(0,p.limit).map(presentRequest), hasMore:rows.length>p.limit });
}));

requests.get('/export/:format',limited(10,60000),endpoint(async(req,res)=>{
    const format = choice(req.params.format,['xlsx','pdf'],'Format');
    const { rows } = await list(req,false);
    const items = rows.map(presentRequest) as unknown as Array<Record<string,any>>;
    // Country price and INR price are shown side by side and never added together: no verified exchange methodology exists.
    const head = ['Request ID','NRI customer','Country','Requested service','Package','Beneficiary','Country price','INR price','Received','Service date','Lead status','Service status','Assigned to'];
    const cells = items.map(r=>[r.reference,r.customer_name,r.country,r.requested_service,r.package_name??'',r.beneficiary_name+' ('+r.beneficiary_relation+')',
        r.package_currency?r.package_currency+' '+r.package_country_price:'',r.package_inr_price?'INR '+r.package_inr_price:'',
        new Date(r.created_at).toISOString().slice(0,10),r.service_date??'',statusLabel(r.lead_status),statusLabel(r.service_status),r.assigned_admin??'Unassigned'].map(String));
    if (format === 'xlsx') {
        const data = await writeXlsx([{ sheet:'NRI requests', data:[head,...cells] }]).toBuffer();
        download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-nri-requests.xlsx',data);
        return;
    }
    const data = await makePdf('NRI service request report',doc=>{
        doc.fontSize(9).text('Package prices are quoted values, not collected revenue. Amounts in different currencies are not combined.').moveDown();
        documentTable(doc,['Request ID','Customer','Country','Package','Quoted price','Lead status'],
            cells.map(c=>[c[0],c[1],c[2],c[4],[c[6],c[7]].filter(Boolean).join(' / '),c[10]]),[75,90,70,85,120,67]);
    });
    download(res,'application/pdf','ZoroCare-nri-requests.pdf',data);
}));

async function visibleRequest(db: PoolClient | typeof pool, id: number, admin: number | null, lock = false) {
    const {rows} = await db.query(`SELECT r.* ${nriRequestFrom} WHERE r.id=$2 AND ${nriVisible}${lock?' FOR UPDATE OF r':''}`,[admin,id]);
    if (!rows[0]) throw new CareError(404,'NRI request not found.');
    return rows[0];
}

async function record(db: PoolClient, who: Principal, id: number, kind: string, note: string, from: string | null = null, to: string | null = null) {
    await db.query('INSERT INTO care_nri_activity(request_id,kind,note,from_value,to_value,actor_kind,actor_id) VALUES($1,$2,$3,$4,$5,$6,$7)',[id,kind,note,from,to,who.kind,who.id]);
    await event(db,who,'nri_request',id,kind);
}

requests.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Request ID');
    await visibleRequest(pool,id,scopedAdminId(req.user));
    const {rows} = await pool.query(`SELECT ${requestColumns},
        COALESCE((SELECT jsonb_agg(jsonb_build_object('kind',l.kind,'note',l.note,'from',l.from_value,'to',l.to_value,'at',l.created_at,'actor',l.actor_kind) ORDER BY l.id DESC)
            FROM care_nri_activity l WHERE l.request_id=r.id),'[]') AS activity ${nriRequestFrom} WHERE r.id=$1`,[id]);
    respond(res,presentRequest(rows[0]));
}));

requests.put('/:id',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Request ID');
    const fields = checkFields({
        contactMethod:nriRequestRules.contactMethod, requestedService:nriRequestRules.requestedService, beneficiaryName:nriRequestRules.beneficiaryName,
        beneficiaryRelation:nriRequestRules.beneficiaryRelation, beneficiaryAge:nriRequestRules.beneficiaryAge, serviceCity:nriRequestRules.serviceCity,
        servicePin:nriRequestRules.servicePin,
    },input(req.body));
    await transaction(async db=>{
        const row = await visibleRequest(db,id,scopedAdminId(req.user),true);
        if (row.lead_status === 'closed') throw new CareError(409,'A closed request cannot be edited.');
        await db.query(`UPDATE care_nri_requests SET contact_method=$1,requested_service=$2,beneficiary_name=$3,beneficiary_relation=$4,beneficiary_age=$5,service_city=$6,service_pin=$7,updated_at=now() WHERE id=$8`,
            [fields.contactMethod,fields.requestedService,fields.beneficiaryName,fields.beneficiaryRelation,fields.beneficiaryAge,fields.serviceCity,fields.servicePin,id]);
        await record(db,req.user,id,'details','Lead details updated');
    });
    respond(res,{ id });
}));

requests.post('/:id/assign',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Request ID');
    const raw = input(req.body).adminId;
    await transaction(async db=>{
        const row = await visibleRequest(db,id,scopedAdminId(req.user),true);
        if (row.lead_status === 'closed') throw new CareError(409,'A closed request cannot be reassigned.');
        const target = req.user.kind === 'admin' ? req.user.id : (raw == null || raw === '' ? null : intRule('Administrator',1)(raw));
        if (target != null) {
            const ok = await db.query("SELECT 1 FROM admins WHERE id=$1 AND status='Active' AND permissions->'manageServices'='true'::jsonb",[target]);
            if (!ok.rowCount) throw new FieldError({ adminId:'Select an active Admin with Service Management access.' });
        }
        if ((row.assigned_admin_id ?? null) === target) throw new CareError(409,'The request is already assigned to this administrator.');
        await db.query('UPDATE care_nri_requests SET assigned_admin_id=$1,updated_at=now() WHERE id=$2',[target,id]);
        await record(db,req.user,id,'assignment',target==null?'Unassigned':'Assigned',row.assigned_admin_id==null?null:String(row.assigned_admin_id),target==null?null:String(target));
    });
    respond(res,{ id });
}));

requests.post('/:id/lead-status',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Request ID');
    const body = input(req.body);
    const status = oneOf(leadStatuses,'Lead status')(body.status);
    const note = textRule('Note',600,true,{multiline:true})(body.note);
    await transaction(async db=>{
        const row = await visibleRequest(db,id,scopedAdminId(req.user),true);
        if (!leadTransitions[row.lead_status as (typeof leadStatuses)[number]].includes(status)) {
            throw new CareError(409,'A lead cannot move from '+statusLabel(row.lead_status)+' to '+statusLabel(status)+'.');
        }
        await db.query("UPDATE care_nri_requests SET lead_status=$1,updated_at=now(),closed_at=CASE WHEN $1='closed' THEN now() ELSE closed_at END WHERE id=$2",[status,id]);
        await record(db,req.user,id,'lead_status',note,row.lead_status,status);
    });
    respond(res,{ id, status });
}));

requests.post('/:id/service-status',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Request ID');
    const body = input(req.body);
    const status = oneOf(nriServiceStatuses,'Service status')(body.status);
    const date = dateRule('service date')(body.serviceDate);
    const note = textRule('Note',600,true,{multiline:true})(body.note);
    await transaction(async db=>{
        const row = await visibleRequest(db,id,scopedAdminId(req.user),true);
        if (row.lead_status !== 'converted') throw new CareError(409,'Service delivery can be tracked only after the lead is converted.');
        if (!serviceTransitions[row.service_status as (typeof nriServiceStatuses)[number]].includes(status)) {
            throw new CareError(409,'Service cannot move from '+statusLabel(row.service_status)+' to '+statusLabel(status)+'.');
        }
        if (status === 'scheduled' && !date) throw new FieldError({ serviceDate:'Enter the service date.' });
        await db.query('UPDATE care_nri_requests SET service_status=$1,service_date=COALESCE($2::date,service_date),updated_at=now() WHERE id=$3',[status,date,id]);
        await record(db,req.user,id,'service_status',note,row.service_status,status);
    });
    respond(res,{ id, status });
}));

requests.post('/:id/notes',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Request ID');
    const { note } = checkFields({ note:textRule('Follow-up note',600,false,{multiline:true,meaningful:true}) },input(req.body));
    await transaction(async db=>{
        await visibleRequest(db,id,scopedAdminId(req.user),true);
        await record(db,req.user,id,'note',note);
    });
    respond(res,{ id },201);
}));

/* =================================================================== user side */
export const nriUser = Router();
nriUser.get('/options',endpoint(async(req,res)=>{
    const {rows} = await pool.query('SELECT name,email,phone FROM platform_users WHERE id=$1',[req.user.id]);
    respond(res,{ profile:rows[0], countries:nriCountries });
}));
const userPackage = `FROM care_nri_packages WHERE active AND archived_at IS NULL`;
nriUser.get('/packages',endpoint(async(req,res)=>{
    const q = '%'+text(req.query.q,'Search',100,true,'q')+'%';
    const country = text(req.query.country,'Country',60,true,'country');
    const {rows} = await pool.query(`SELECT ${packageColumns.replace('operator_id,','')} ${userPackage} AND (name ILIKE $1 OR description ILIKE $1) AND ($2='' OR country=$2) ORDER BY country,id DESC LIMIT 100`,[q,country]);
    respond(res,{ items:rows.map(presentPackage) });
}));
nriUser.get('/packages/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const {rows} = await pool.query(`SELECT ${packageColumns.replace('operator_id,','')} ${userPackage} AND id=$1`,[id]);
    if (!rows[0]) throw new CareError(404,'This package is not available.');
    respond(res,presentPackage(rows[0]));
}));
nriUser.get('/packages/:id/image',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Package ID');
    const {rows} = await pool.query(`SELECT image_mime,image_file ${userPackage} AND id=$1`,[id]);
    if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
    download(res,rows[0].image_mime,'nri-package-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
}));

const ownColumns = `r.id,r.reference,r.customer_name,r.country,r.mobile,r.email,r.contact_method,r.requested_service,r.package_id,r.package_name,r.package_currency,
    r.package_country_price_minor,r.package_inr_paise,r.beneficiary_name,r.beneficiary_relation,r.beneficiary_age,r.service_city,r.service_pin,r.message,r.lead_status,r.service_status,
    r.service_date::text AS service_date,r.created_at,r.updated_at,r.closed_at`;
async function ownRequest(user: number, id: number) {
    const {rows} = await pool.query(`SELECT ${ownColumns},COALESCE((SELECT jsonb_agg(jsonb_build_object('kind',l.kind,'to',l.to_value,'at',l.created_at) ORDER BY l.id)
        FROM care_nri_activity l WHERE l.request_id=r.id AND l.kind IN ('created','lead_status','service_status')),'[]') AS timeline FROM care_nri_requests r WHERE r.id=$1 AND r.user_id=$2`,[id,user]);
    if (!rows[0]) throw new CareError(404,'Request not found.');
    return presentRequest(rows[0]);
}

nriUser.post('/requests',limited(Number(process.env.CARE_BOOKING_RATE_LIMIT) || 12,60000),endpoint(async(req,res)=>{
    const body = input(req.body);
    const fields = checkFields({ ...nriRequestRules, mobile:value=>value },body);
    const mobile = (()=>{ try { return internationalMobile(body.mobile,fields.country); } catch (error) { throw new FieldError({ mobile:(error as Error).message }); } })();
    const id = await transaction(async db=>{
        const existing = await db.query('SELECT id FROM care_nri_requests WHERE user_id=$1 AND request_key=$2',[req.user.id,fields.requestKey]);
        if (existing.rows[0]) return existing.rows[0].id as number;
        let snapshot: Record<string,unknown> = {};
        if (fields.packageId) {
            const {rows} = await db.query(`SELECT id,name,currency,country_price_minor,inr_paise ${userPackage} AND id=$1 FOR SHARE`,[fields.packageId]);
            if (!rows[0]) throw new FieldError({ packageId:'This package is not available.' },404);
            snapshot = rows[0];
        }
        for (let attempt = 0; attempt < 5; attempt++) {
            const reference = 'NRI-'+randomBytes(5).toString('hex').toUpperCase();
            const inserted = await db.query(`INSERT INTO care_nri_requests(reference,user_id,request_key,customer_name,country,mobile,email,contact_method,requested_service,package_id,
                package_name,package_currency,package_country_price_minor,package_inr_paise,beneficiary_name,beneficiary_relation,beneficiary_age,service_city,service_pin,message)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) ON CONFLICT (reference) DO NOTHING RETURNING id`,
                [reference,req.user.id,fields.requestKey,fields.customerName,fields.country,mobile,fields.email,fields.contactMethod,fields.requestedService,fields.packageId,
                    snapshot.name??null,snapshot.currency??null,snapshot.country_price_minor??null,snapshot.inr_paise??null,fields.beneficiaryName,fields.beneficiaryRelation,
                    fields.beneficiaryAge,fields.serviceCity,fields.servicePin,fields.message]);
            if (inserted.rows[0]) {
                await record(db,req.user,inserted.rows[0].id,'created','Inquiry submitted');
                return inserted.rows[0].id as number;
            }
        }
        throw new CareError(500,'Unable to complete the operation.');
    });
    respond(res,await ownRequest(req.user.id,id),201);
}));
nriUser.get('/requests',endpoint(async(req,res)=>{
    const p = page(req);
    const {rows} = await pool.query('SELECT id FROM care_nri_requests WHERE user_id=$1 ORDER BY id DESC LIMIT $2 OFFSET $3',[req.user.id,p.limit+1,p.offset]);
    const items = await Promise.all(rows.slice(0,p.limit).map((row: {id:number})=>ownRequest(req.user.id,row.id)));
    respond(res,{ items, hasMore:rows.length>p.limit });
}));
nriUser.get('/requests/:id',endpoint(async(req,res)=>respond(res,await ownRequest(req.user.id,integer(req.params.id,'Request ID')))));
