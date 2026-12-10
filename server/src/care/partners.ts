import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import type { Principal } from '../middleware/authMiddleware.js';
import { assignedOperator } from './access.js';
import { CareError, choice, download, endpoint, event, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { removalRoutes } from './lifecycle.js';
import { documentTable, makePdf } from './pdf.js';
import {
    addressRule, ambulanceTypes, notesRule, partnerFields, partnerLabels, partnerServices, reasonRule, requestKeyRule,
    requestServices, requestStatuses, requestTransitions, statusLabel,
} from './partnerRules.js';
import type { PartnerService, RequestService, RequestStatus } from './partnerRules.js';
import { appointmentDate, appointmentSlots } from './healthRules.js';
import { asset } from './uploadValidation.js';
import { FieldError, checkFields, coordinate, dateRange, intRule, oneOf, phoneRule, pinRule, textRule } from './validationRules.js';

export const partnerColumns = `id,service,name,contact_person,mobile,alt_mobile,email,registration,address,locality,city,district,state,pin,latitude,longitude,
    hours,ambulance_types,availability,coverage,services,verified_at,active,created_at,(image_file IS NOT NULL) AS has_image,(document_file IS NOT NULL) AS has_document`;

const serviceOf = (req: { params: Record<string,unknown> }) => choice(req.params.service,partnerServices,'Service','service') as PartnerService;
const requestServiceOf = (req: { params: Record<string,unknown> }) => choice(req.params.service,requestServices,'Service','service') as RequestService;

/* ============================================================== management: partners */
export const partnerAdmin = Router({ mergeParams:true });

partnerAdmin.get('/',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const p = page(req);
    const status = choice(req.query.status ?? '',['','active','inactive','unverified'],'Status','status');
    const location = text(req.query.location,'Location',80,true,'location');
    const offering = text(req.query.offering,'Type or service',80,true,'offering');
    const availability = choice(req.query.availability ?? '',['','available','busy','offline'],'Availability','availability');
    const {rows} = await pool.query(`SELECT ${partnerColumns},operator_id,(SELECT count(*)::integer FROM care_service_requests r WHERE r.partner_id=v.id) AS requests,
        (SELECT count(*)::integer FROM care_lenses l WHERE l.partner_id=v.id AND l.archived_at IS NULL) AS lenses
        FROM care_partners v WHERE service=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL
        AND (name ILIKE $3 OR registration ILIKE $3 OR contact_person ILIKE $3 OR mobile ILIKE $3)
        AND concat_ws(' ',pin,locality,city,district,state) ILIKE $4
        AND ($5='' OR EXISTS(SELECT 1 FROM unnest(ambulance_types||services) x WHERE x=$5))
        AND ($6='' OR availability=$6)
        AND ($7='' OR ($7='active' AND active) OR ($7='inactive' AND NOT active) OR ($7='unverified' AND verified_at IS NULL))
        ORDER BY id DESC LIMIT $8 OFFSET $9`,
        [service,scopedAdminId(req.user),p.search,'%'+location+'%',offering,availability,status,p.limit+1,p.offset]);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));

async function ownPartner(db: PoolClient | typeof pool, id: number, service: PartnerService, admin: number | null, lock = false) {
    const {rows} = await db.query(`SELECT ${partnerColumns},operator_id,updated_at FROM care_partners
        WHERE id=$1 AND service=$2 AND ($3::integer IS NULL OR operator_id=$3) AND archived_at IS NULL${lock?' FOR UPDATE':''}`,[id,service,admin]);
    if (!rows[0]) throw new CareError(404,'The ' + partnerLabels[service].partner + ' was not found.');
    return rows[0];
}

partnerAdmin.get('/:id',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const id = integer(req.params.id,'Partner ID');
    const row = await ownPartner(pool,id,service,scopedAdminId(req.user));
    const {rows} = await pool.query(`SELECT (SELECT a.name FROM admins a WHERE a.id=$2) AS operator_name,
        (SELECT count(*)::integer FROM care_service_requests r WHERE r.partner_id=$1) AS requests,
        (SELECT count(*)::integer FROM care_service_requests r WHERE r.partner_id=$1 AND r.status='completed') AS completed,
        (SELECT count(*)::integer FROM care_lenses l WHERE l.partner_id=$1 AND l.archived_at IS NULL) AS lenses,
        (SELECT count(*)::integer FROM care_optical_orders o WHERE o.partner_id=$1) AS optical_orders`,[id,row.operator_id]);
    respond(res,{ ...row, ...rows[0] });
}));

const savePartner = (editing: boolean) => endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const fields = input(req.body);
    const id = editing ? integer(req.params.id,'Partner ID') : null;
    if (id) await ownPartner(pool,id,service,scopedAdminId(req.user));
    const partner = partnerFields(service,fields);
    const needDocument = !id && service !== 'optical';
    const document = needDocument || (Object.hasOwn(fields,'partnerDocument') && fields.partnerDocument != null)
        ? await asset('partnerDocument',fields.partnerDocument) : null;
    const image = Object.hasOwn(fields,'partnerImage') && fields.partnerImage != null ? await asset('partnerImage',fields.partnerImage) : null;
    const values = [partner.name,partner.contactPerson,partner.mobile,partner.altMobile,partner.email,partner.registration,partner.address,partner.locality,
        partner.city,partner.district,partner.state,partner.pin,partner.latitude,partner.longitude,partner.hours,partner.ambulanceTypes,partner.availability,
        partner.coverage,partner.services];
    const result = await transaction(async db=>{
        if (id) {
            const prior = await ownPartner(db,id,service,scopedAdminId(req.user),true);
            const reverify = !!document || prior.registration !== partner.registration;
            await db.query(`UPDATE care_partners SET name=$1,contact_person=$2,mobile=$3,alt_mobile=$4,email=$5,registration=$6,address=$7,locality=$8,city=$9,
                district=$10,state=$11,pin=$12,latitude=$13,longitude=$14,hours=$15,ambulance_types=$16,availability=$17,coverage=$18,services=$19,
                document_mime=COALESCE($20,document_mime),document_file=COALESCE($21,document_file),image_mime=COALESCE($22,image_mime),image_file=COALESCE($23,image_file),
                verified_at=CASE WHEN $24 THEN NULL ELSE verified_at END,active=active AND NOT $24,updated_at=now() WHERE id=$25`,
                [...values,document?.mime??null,document?.content??null,image?.mime??null,image?.content??null,reverify,id]);
            await event(db,req.user,'partner',id,'updated');
            return id;
        }
        const {rows} = await db.query(`INSERT INTO care_partners(service,name,contact_person,mobile,alt_mobile,email,registration,address,locality,city,district,state,pin,
            latitude,longitude,hours,ambulance_types,availability,coverage,services,document_mime,document_file,image_mime,image_file,operator_id)
            VALUES($20,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$21,$22,$23,$24,$25) RETURNING id`,
            [...values,service,document?.mime??null,document?.content??null,image?.mime??null,image?.content??null,await assignedOperator(db,req.user,fields.operatorId)]);
        await event(db,req.user,'partner',rows[0].id,'onboarded');
        return rows[0].id as number;
    });
    respond(res,{ id:result },editing?200:201);
});
partnerAdmin.post('/',savePartner(false));
partnerAdmin.put('/:id',savePartner(true));

partnerAdmin.post('/:id/status',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const id = integer(req.params.id,'Partner ID');
    const action = choice(input(req.body).action,['verify','activate','deactivate'],'Partner action');
    await transaction(async db=>{
        const row = await ownPartner(db,id,service,scopedAdminId(req.user),true);
        if (action === 'activate' && !row.verified_at) throw new CareError(409,'Review and verify the registration details before activating this partner.');
        if (action === 'verify') await db.query('UPDATE care_partners SET verified_at=COALESCE(verified_at,now()),updated_at=now() WHERE id=$1',[id]);
        else await db.query('UPDATE care_partners SET active=$1,updated_at=now() WHERE id=$2',[action==='activate',id]);
        await event(db,req.user,'partner',id,action);
    });
    respond(res,{ id });
}));

partnerAdmin.get('/:id/file/:kind',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const kind = choice(req.params.kind,['document','image'],'File');
    const id = integer(req.params.id,'Partner ID');
    const {rows} = await pool.query(`SELECT ${kind}_mime AS mime,${kind}_file AS content FROM care_partners
        WHERE id=$1 AND service=$2 AND ($3::integer IS NULL OR operator_id=$3) AND archived_at IS NULL`,[id,service,scopedAdminId(req.user)]);
    if (!rows[0]?.content) throw new CareError(404,'File not found.');
    if (kind === 'document') await transaction(db=>event(db,req.user,'partner',id,'document_accessed'));
    const extension = rows[0].mime === 'application/pdf' ? 'pdf' : rows[0].mime === 'image/png' ? 'png' : rows[0].mime === 'image/webp' ? 'webp' : 'jpg';
    download(res,rows[0].mime,'partner-'+kind+'.'+extension,rows[0].content,kind==='image');
}));

removalRoutes(partnerAdmin,'partner','/:id',req=>({ id:integer(req.params.id,'Partner ID'), extra:serviceOf(req) }));

/* ======================================================== requests: shared SQL pieces */
const IST_DATE = "(r.created_at AT TIME ZONE 'Asia/Kolkata')::date";
/** True when partner `e` can serve request `r` right now: verified, active, not archived, offers the requested type or service, and covers the pickup area. */
const eligible = `e.service=r.service AND e.active AND e.verified_at IS NOT NULL AND e.archived_at IS NULL AND (
    (r.service='ambulance' AND e.availability='available' AND r.service_name=ANY(e.ambulance_types)
        AND (e.coverage && ARRAY[r.pickup_pin,left(r.pickup_pin,3),lower(r.pickup_city)]::text[] OR lower(e.city)=lower(r.pickup_city) OR left(e.pin,3)=left(r.pickup_pin,3)))
    OR (r.service<>'ambulance' AND r.service_name=ANY(e.services)))`;

const requestColumns = `r.id,r.reference,r.service,r.patient_name,r.contact,r.partner_id,r.partner_name,r.partner_city,r.service_name,r.pickup_address,r.pickup_city,r.pickup_pin,
    r.pickup_latitude,r.pickup_longitude,r.destination,r.preferred_date::text AS preferred_date,r.preferred_time,r.notes,r.status,r.status_reason,r.created_at,r.updated_at,
    r.assigned_at,r.confirmed_at,r.started_at,r.completed_at,r.closed_at,u.name AS user_name`;
export const requestFrom = 'FROM care_service_requests r JOIN platform_users u ON u.id=r.user_id LEFT JOIN care_partners p ON p.id=r.partner_id';
/** $1 is the admin scope (null for Super Admin). Unassigned ambulance requests are visible to admins who own an eligible partner. */
export const requestVisible = `($1::integer IS NULL OR (p.id IS NOT NULL AND p.operator_id=$1) OR (r.partner_id IS NULL AND EXISTS(
    SELECT 1 FROM care_partners e WHERE e.operator_id=$1 AND ${eligible})))`;

function filters(req: CareRequest, service: RequestService, values: unknown[]) {
    const where: string[] = [];
    const add = (sql: string, value: unknown) => { values.push(value); where.push(sql.replaceAll('?','$'+values.length)); };
    const q = text(req.query.q,'Search',100,true,'q');
    const status = choice(req.query.status ?? '',['',...requestStatuses],'Status','status');
    const scope = choice(req.query.scope ?? '',['','open','history'],'Scope','scope');
    const partner = req.query.partner ? integer(req.query.partner,'Partner',1,2147483647,'partner') : null;
    const location = text(req.query.location,'Location',80,true,'location');
    const offering = text(req.query.offering,'Type or service',80,true,'offering');
    const range = dateRange(req.query.from,req.query.to);
    add('r.service=?',service);
    if (q) add("(r.reference ILIKE ? OR u.name ILIKE ? OR r.patient_name ILIKE ? OR r.contact ILIKE ? OR coalesce(r.partner_name,'') ILIKE ?)",'%'+q+'%');
    if (status) add('r.status=?',status);
    if (scope === 'open') where.push("r.status IN ('pending','assigned','confirmed','in_progress')");
    if (scope === 'history') where.push("r.status IN ('completed','cancelled','rejected')");
    if (partner) add('r.partner_id=?',partner);
    if (location) add("concat_ws(' ',r.pickup_address,r.pickup_city,r.pickup_pin,r.partner_city) ILIKE ?",'%'+location+'%');
    if (offering) add('r.service_name=?',offering);
    if (range.start) add(IST_DATE+'>=?::date',range.start);
    if (range.end) add(IST_DATE+'<=?::date',range.end);
    return where.length ? ' AND ' + where.join(' AND ') : '';
}

export const requestAdmin = Router({ mergeParams:true });

async function listRequests(req: CareRequest, service: RequestService, paged: boolean) {
    const values: unknown[] = [scopedAdminId(req.user)];
    const where = filters(req,service,values);
    const p = paged ? page(req) : { limit:5000, offset:0 };
    values.push(p.limit+1,p.offset);
    const {rows} = await pool.query(`SELECT ${requestColumns} ${requestFrom} WHERE ${requestVisible}${where} ORDER BY r.id DESC LIMIT $${values.length-1} OFFSET $${values.length}`,values);
    return { rows, p };
}

requestAdmin.get('/',endpoint(async(req,res)=>{
    const { rows,p } = await listRequests(req,requestServiceOf(req),true);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));

requestAdmin.get('/export/:format',limited(10,60000),endpoint(async(req,res)=>{
    const service = requestServiceOf(req);
    const format = choice(req.params.format,['xlsx','pdf'],'Format');
    const { rows } = await listRequests(req,service,false);
    const label = partnerLabels[service];
    const head = ['Request ID','User','Patient','Contact',service==='ambulance'?'Ambulance type':'Service','Partner','Pickup / preferred date','Destination','Requested on','Completed on','Status'];
    const cells = rows.map((r: Record<string,any>)=>[r.reference,r.user_name,r.patient_name,r.contact,r.service_name,r.partner_name??'Unassigned',
        service==='ambulance'?r.pickup_address+', '+r.pickup_city+' '+r.pickup_pin:r.preferred_date+(r.preferred_time?' '+r.preferred_time:''),r.destination??'',
        new Date(r.created_at).toISOString().slice(0,10),r.completed_at?new Date(r.completed_at).toISOString().slice(0,10):'',statusLabel(r.status)].map(String));
    const base = 'ZoroCare-'+service+'-requests';
    if (format === 'xlsx') {
        const data = await writeXlsx([{ sheet:label.noun.slice(0,31), data:[head,...cells] }]).toBuffer();
        download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',base+'.xlsx',data);
        return;
    }
    const data = await makePdf(label.title.replace(' Partner','').replace('Clinic','')+' request report',doc=>{
        doc.fontSize(9).text('Filtered request records. Contact details are included for authorised staff only.').moveDown();
        documentTable(doc,['Request ID','Patient','Partner','Requested on','Status'],cells.map(c=>[c[0],c[2],c[5],c[8],c[10]]),[95,120,140,85,67]);
    });
    download(res,'application/pdf',base+'.pdf',data);
}));

async function requestRow(db: PoolClient | typeof pool, id: number, service: RequestService, admin: number | null, lock = false) {
    const {rows} = await db.query(`SELECT r.*,r.preferred_date::text AS preferred_day,u.name AS user_name ${requestFrom}
        WHERE r.id=$2 AND r.service=$3 AND ${requestVisible}${lock?' FOR UPDATE OF r':''}`,[admin,id,service]);
    if (!rows[0]) throw new CareError(404,'Request not found.');
    return rows[0];
}

requestAdmin.get('/:id',endpoint(async(req,res)=>{
    const service = requestServiceOf(req);
    const id = integer(req.params.id,'Request ID');
    await requestRow(pool,id,service,scopedAdminId(req.user));
    const {rows} = await pool.query(`SELECT ${requestColumns},p.address AS partner_address,p.locality AS partner_locality,p.pin AS partner_pin,p.coverage AS partner_coverage,
        p.mobile AS partner_mobile,p.availability AS partner_availability,u.phone AS account_phone,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('from',l.from_status,'to',l.to_status,'note',l.note,'at',l.created_at,'actor',l.actor_kind) ORDER BY l.id)
            FROM care_service_request_log l WHERE l.request_id=r.id),'[]') AS log ${requestFrom} WHERE r.id=$1`,[id]);
    respond(res,rows[0]);
}));

requestAdmin.get('/:id/eligible',endpoint(async(req,res)=>{
    const service = requestServiceOf(req);
    const id = integer(req.params.id,'Request ID');
    await requestRow(pool,id,service,scopedAdminId(req.user));
    const {rows} = await pool.query(`SELECT e.id,e.name,e.city,e.pin,e.availability,e.ambulance_types,e.services FROM care_partners e JOIN care_service_requests r ON r.id=$1
        WHERE ($2::integer IS NULL OR e.operator_id=$2) AND ${eligible} ORDER BY (e.id=r.partner_id) DESC,e.name,e.id LIMIT 100`,[id,scopedAdminId(req.user)]);
    respond(res,{ items:rows });
}));

async function logChange(db: PoolClient, who: Principal, id: number, from: string | null, to: string, note = '') {
    await db.query('INSERT INTO care_service_request_log(request_id,from_status,to_status,note,actor_kind,actor_id) VALUES($1,$2,$3,$4,$5,$6)',[id,from,to,note,who.kind,who.id]);
    await event(db,who,'service_request',id,to);
}

requestAdmin.post('/:id/assign',limited(120,60000),endpoint(async(req,res)=>{
    const service = requestServiceOf(req);
    const id = integer(req.params.id,'Request ID');
    const partnerId = checkFields({ partnerId:intRule('Partner',1) },input(req.body)).partnerId;
    await transaction(async db=>{
        const request = await requestRow(db,id,service,scopedAdminId(req.user),true);
        if (request.status !== 'pending' && !(service === 'ambulance' && request.status === 'assigned')) {
            throw new CareError(409,'A partner can be assigned only before the request is confirmed.');
        }
        if (request.partner_id === partnerId) throw new CareError(409,'This partner is already assigned to the request.');
        const {rows} = await db.query(`SELECT e.id,e.name,e.city FROM care_partners e JOIN care_service_requests r ON r.id=$1
            WHERE e.id=$2 AND ($3::integer IS NULL OR e.operator_id=$3) AND ${eligible} FOR UPDATE OF e`,[id,partnerId,scopedAdminId(req.user)]);
        if (!rows[0]) throw new FieldError({ partnerId:'Select an active, verified partner that serves this request.' },409);
        const to: RequestStatus = service === 'ambulance' ? 'assigned' : request.status;
        await db.query(`UPDATE care_service_requests SET partner_id=$1,partner_name=$2,partner_city=$3,status=$4,assigned_at=now(),updated_at=now() WHERE id=$5`,
            [rows[0].id,rows[0].name,rows[0].city,to,id]);
        await logChange(db,req.user,id,request.status,to,'Assigned to '+rows[0].name);
    });
    respond(res,{ id });
}));

/** One transition function for administrators and the owning user. `owner` restricts a user to their own requests. */
export async function moveRequest(db: PoolClient, who: Principal, id: number, service: RequestService, status: RequestStatus, reason: string, owner?: number) {
    const request = owner === undefined
        ? await requestRow(db,id,service,scopedAdminId(who),true)
        : (await db.query('SELECT r.*,r.preferred_date::text AS preferred_day FROM care_service_requests r WHERE r.id=$1 AND r.service=$2 AND r.user_id=$3 FOR UPDATE',[id,service,owner])).rows[0];
    if (!request) throw new CareError(404,'Request not found.');
    if (!requestTransitions[service][request.status as RequestStatus].includes(status)) {
        throw new CareError(409,'This request cannot move from '+statusLabel(request.status)+' to '+statusLabel(status)+'.');
    }
    if (owner !== undefined && status !== 'cancelled') throw new CareError(403,'You can only cancel your own request.');
    if (status === 'confirmed') {
        if (!request.partner_id) throw new CareError(409,'Assign a partner before confirming the request.');
        const {rows} = await db.query(`SELECT 1 FROM care_partners e WHERE e.id=$1 AND e.active AND e.verified_at IS NOT NULL AND e.archived_at IS NULL`,[request.partner_id]);
        if (!rows[0]) throw new CareError(409,'The assigned partner is no longer active. Assign another partner.');
    }
    if (status === 'completed' && service !== 'ambulance' && request.preferred_day > new Date(Date.now()+330*60000).toISOString().slice(0,10)) {
        throw new CareError(409,'An appointment cannot be completed before its preferred date.');
    }
    await db.query(`UPDATE care_service_requests SET status=$1,status_reason=CASE WHEN $2<>'' THEN $2 ELSE status_reason END,updated_at=now(),
        confirmed_at=CASE WHEN $1='confirmed' THEN now() ELSE confirmed_at END,started_at=CASE WHEN $1='in_progress' THEN now() ELSE started_at END,
        completed_at=CASE WHEN $1='completed' THEN now() ELSE completed_at END,
        closed_at=CASE WHEN $1 IN ('cancelled','rejected') THEN now() ELSE closed_at END WHERE id=$3`,[status,reason,id]);
    await logChange(db,who,id,request.status,status,reason);
}

requestAdmin.post('/:id/status',limited(120,60000),endpoint(async(req,res)=>{
    const service = requestServiceOf(req);
    const id = integer(req.params.id,'Request ID');
    const body = input(req.body);
    const status = oneOf(requestStatuses,'Status')(body.status);
    const reason = reasonRule(body.reason);
    if ((status === 'rejected' || status === 'cancelled') && !reason) throw new FieldError({ reason:'Enter a reason.' });
    await transaction(db=>moveRequest(db,req.user,id,service,status,reason));
    respond(res,{ id, status });
}));

/* ======================================================================= user side */
const refPrefix: Record<RequestService,string> = { ambulance:'AMB', dental:'DEN', eye:'EYE' };

/** Partners a signed-in user may see: active, verified, not archived. Contact and registration details are never included. */
export const publicPartnerColumns = `p.id,p.name,p.city,p.state,p.pin,p.locality,p.address,p.hours,p.ambulance_types,p.availability,p.services,p.latitude,p.longitude,
    (p.image_file IS NOT NULL) AS has_image`;

/** Browse endpoints for signed-in users: only active, verified, non-archived partners; contact and registration data are never returned. */
export function partnerBrowse(router: Router, service: PartnerService) {
  router.get('/partners',endpoint(async(req,res)=>{
      const q = '%'+text(req.query.q,'Search',100,true,'q')+'%';
      const city = text(req.query.city,'City',80,true,'city');
      const pin = text(req.query.pin,'PIN code',6,true,'pin');
      const offering = text(req.query.offering,'Type or service',80,true,'offering');
      const {rows} = await pool.query(`SELECT ${publicPartnerColumns} FROM care_partners p WHERE p.service=$1 AND p.active AND p.verified_at IS NOT NULL AND p.archived_at IS NULL
          AND (p.name ILIKE $2 OR p.locality ILIKE $2) AND ($3='' OR lower(p.city)=lower($3) OR $3=ANY(p.coverage) OR lower($3)=ANY(p.coverage))
          AND ($4='' OR left(p.pin,3)=left($4,3) OR $4=ANY(p.coverage) OR left($4,3)=ANY(p.coverage))
          AND ($5='' OR $5=ANY(p.ambulance_types) OR $5=ANY(p.services)) AND ($1<>'ambulance' OR p.availability='available')
          ORDER BY p.name,p.id LIMIT 100`,[service,q,city,pin,offering]);
      respond(res,{ items:rows });
  }));

  router.get('/partners/:id/image',endpoint(async(req,res)=>{
      const id = integer(req.params.id,'Partner ID');
      const {rows} = await pool.query('SELECT image_mime,image_file FROM care_partners WHERE id=$1 AND service=$2 AND active AND verified_at IS NOT NULL AND archived_at IS NULL',[id,service]);
      if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
      download(res,rows[0].image_mime,'partner-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
  }));
}

export function userRequests(service: RequestService) {
    const router = Router();

    router.get('/options',endpoint(async(req,res)=>{
        const [dependents,profile] = await Promise.all([
            pool.query('SELECT id,name,relation FROM user_dependents WHERE user_id=$1 ORDER BY name',[req.user.id]),
            pool.query('SELECT name,phone,pincode,location FROM platform_users WHERE id=$1',[req.user.id]),
        ]);
        respond(res,{ dependents:dependents.rows, profile:profile.rows[0], slots:appointmentSlots, ambulanceTypes });
    }));

    partnerBrowse(router,service);

    router.post('/requests',limited(Number(process.env.CARE_BOOKING_RATE_LIMIT) || 12,60000),endpoint(async(req,res)=>{
        const body = input(req.body);
        const base = {
            contact:phoneRule, dependentId:(value: unknown)=>value==null||value===''?null:intRule('Patient',1)(value),
            notes:notesRule, requestKey:requestKeyRule,
        };
        const fields = service === 'ambulance'
            ? checkFields({ ...base, ambulanceType:oneOf(ambulanceTypes,'Ambulance type'), pickupAddress:addressRule,
                pickupCity:textRule('Pickup city',160,false,{meaningful:true}), pickupPin:pinRule,
                pickupLatitude:coordinate('Latitude',90), pickupLongitude:coordinate('Longitude',180),
                destination:textRule('Destination or hospital',300,true,{multiline:true}) },body)
            : checkFields({ ...base, partnerId:intRule('Clinic',1), serviceName:textRule('Service',120), date:(v: unknown)=>appointmentDate(v),
                slot:oneOf(appointmentSlots,'Preferred time') },body);
        if ('pickupLatitude' in fields && ((fields.pickupLatitude == null) !== (fields.pickupLongitude == null))) {
            throw new FieldError({ pickupLatitude:'Enter both latitude and longitude, or leave both empty.' });
        }
        const id = await transaction(async db=>{
            const existing = await db.query('SELECT id FROM care_service_requests WHERE user_id=$1 AND request_key=$2',[req.user.id,fields.requestKey]);
            if (existing.rows[0]) return existing.rows[0].id as number;
            const {rows:me} = await db.query('SELECT name FROM platform_users WHERE id=$1',[req.user.id]);
            let patient = me[0].name as string;
            let dependent: number | null = null;
            if (fields.dependentId) {
                const {rows} = await db.query('SELECT id,name FROM user_dependents WHERE id=$1 AND user_id=$2',[fields.dependentId,req.user.id]);
                if (!rows[0]) throw new FieldError({ dependentId:'Select one of your dependents.' },404);
                patient = rows[0].name; dependent = rows[0].id;
            }
            let partner: { id:number; name:string; city:string } | null = null;
            let serviceName: string;
            if ('partnerId' in fields) {
                const found = await db.query(`SELECT id,name,city,services FROM care_partners WHERE id=$1 AND service=$2 AND active AND verified_at IS NOT NULL AND archived_at IS NULL FOR SHARE`,
                    [fields.partnerId,service]);
                if (!found.rows[0]) throw new FieldError({ partnerId:'This clinic is not available.' },404);
                if (!found.rows[0].services.includes(fields.serviceName)) throw new FieldError({ serviceName:'This clinic does not offer the selected service.' });
                partner = found.rows[0]; serviceName = fields.serviceName;
                const duplicate = await db.query(`SELECT 1 FROM care_service_requests WHERE user_id=$1 AND service=$2 AND partner_id=$3 AND preferred_date=$4 AND lower(patient_name)=lower($5)
                    AND status IN ('pending','confirmed')`,[req.user.id,service,partner!.id,fields.date,patient]);
                if (duplicate.rowCount) throw new FieldError({ date:'You already have a request for this patient, clinic and date.' },409);
            } else {
                serviceName = fields.ambulanceType;
                const duplicate = await db.query(`SELECT 1 FROM care_service_requests WHERE user_id=$1 AND service='ambulance' AND lower(patient_name)=lower($2) AND status IN ('pending','assigned','confirmed','in_progress')`,
                    [req.user.id,patient]);
                if (duplicate.rowCount) throw new CareError(409,'This patient already has an open ambulance request. Cancel it or wait for it to complete.');
            }
            const common = [fields.contact,fields.notes,fields.requestKey,req.user.id,dependent,patient,serviceName,service];
            for (let attempt = 0; attempt < 5; attempt++) {
                const reference = refPrefix[service]+'-'+randomBytes(5).toString('hex').toUpperCase();
                const inserted = await db.query(`INSERT INTO care_service_requests(reference,service,user_id,dependent_id,patient_name,contact,partner_id,partner_name,partner_city,service_name,
                    pickup_address,pickup_city,pickup_pin,pickup_latitude,pickup_longitude,destination,preferred_date,preferred_time,notes,request_key)
                    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) ON CONFLICT (reference) DO NOTHING RETURNING id`,
                    [reference,common[7],common[3],common[4],common[5],common[0],partner?.id??null,partner?.name??null,partner?.city??null,common[6],
                        'pickupAddress' in fields?fields.pickupAddress:null,'pickupCity' in fields?fields.pickupCity:null,'pickupPin' in fields?fields.pickupPin:null,
                        'pickupLatitude' in fields?fields.pickupLatitude:null,'pickupLongitude' in fields?fields.pickupLongitude:null,
                        'destination' in fields?fields.destination||null:null,'date' in fields?fields.date:null,'slot' in fields?fields.slot:null,common[1],common[2]]);
                if (inserted.rows[0]) {
                    await logChange(db,req.user,inserted.rows[0].id,null,'pending','Request submitted');
                    return inserted.rows[0].id as number;
                }
            }
            throw new CareError(500,'Unable to complete the operation.');
        });
        respond(res,await ownRequest(req.user.id,id,service),201);
    }));

    router.get('/requests',endpoint(async(req,res)=>{
        const p = page(req);
        const status = choice(req.query.status ?? '',['',...requestStatuses],'Status','status');
        const {rows} = await pool.query('SELECT r.id FROM care_service_requests r WHERE r.user_id=$1 AND r.service=$2 AND ($3=\'\' OR r.status=$3) ORDER BY r.id DESC LIMIT $4 OFFSET $5',
            [req.user.id,service,status,p.limit+1,p.offset]);
        const items = await Promise.all(rows.slice(0,p.limit).map((row: {id:number})=>ownRequest(req.user.id,row.id,service)));
        respond(res,{ items, hasMore:rows.length>p.limit });
    }));
    router.get('/requests/:id',endpoint(async(req,res)=>respond(res,await ownRequest(req.user.id,integer(req.params.id,'Request ID'),service))));
    router.post('/requests/:id/cancel',limited(30,60000),endpoint(async(req,res)=>{
        const id = integer(req.params.id,'Request ID');
        await transaction(db=>moveRequest(db,req.user,id,service,'cancelled','Cancelled by user',req.user.id));
        respond(res,await ownRequest(req.user.id,id,service));
    }));
    return router;
}

async function ownRequest(user: number, id: number, service: RequestService) {
    const {rows} = await pool.query(`SELECT ${requestColumns.replace(',u.name AS user_name','')},
        COALESCE((SELECT jsonb_agg(jsonb_build_object('to',l.to_status,'at',l.created_at) ORDER BY l.id) FROM care_service_request_log l WHERE l.request_id=r.id),'[]') AS log
        FROM care_service_requests r WHERE r.id=$1 AND r.user_id=$2 AND r.service=$3`,[id,user,service]);
    if (!rows[0]) throw new CareError(404,'Request not found.');
    return rows[0];
}

