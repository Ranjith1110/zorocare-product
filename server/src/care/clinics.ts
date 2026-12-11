import { Router } from 'express';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import { assignedOperator } from './access.js';
import { CareError, choice, download, endpoint, event, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { clinicFields, clinicTypes } from './clinicRules.js';
import { bulk } from './clinicImport.js';
import { clinicList, formulaSafe, ownClinic } from './clinicAccess.js';
import { removalRoutes } from './lifecycle.js';
import { workspace } from './clinicWorkspace.js';
import { asset } from './uploadValidation.js';
import { FieldError } from './validationRules.js';

function listFilters(req: CareRequest) {
    const p = page(req);
    const type = choice(req.query.type ?? '',['',...clinicTypes],'Medical center type','type');
    const verification = choice(req.query.verification ?? '',['','verified','pending'],'Verification','verification');
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const location = text(req.query.location,'Location',80,true,'location');
    const where = `($1::integer IS NULL OR v.operator_id=$1) AND v.archived_at IS NULL
        AND (v.name ILIKE $2 OR v.registration ILIKE $2 OR v.contact_person ILIKE $2)
        AND concat_ws(' ',v.locality,v.city,v.district,v.state,v.pin) ILIKE $3
        AND ($4='' OR v.provider_type=$4)
        AND ($5='' OR ($5='verified' AND v.verified_at IS NOT NULL) OR ($5='pending' AND v.verified_at IS NULL))
        AND ($6='' OR ($6='active' AND v.active) OR ($6='inactive' AND NOT v.active))`;
    return { p, where, values:[scopedAdminId(req.user),p.search,'%'+location+'%',type,verification,status] };
}

export const medicalCenters = Router();

/* ------------------------------------------------------------------ overview statistics */
const monthStart = "date_trunc('month',(now() AT TIME ZONE 'Asia/Kolkata'))::date";
medicalCenters.get('/overview',endpoint(async(req,res)=>{
    const {rows} = await pool.query(`WITH clinics AS (SELECT id FROM care_providers v WHERE ($1::integer IS NULL OR v.operator_id=$1) AND v.archived_at IS NULL),
        checkups AS (SELECT c.status,b.appointment_date FROM care_clinic_checkups c JOIN care_health_bookings b ON b.id=c.booking_id
            WHERE c.provider_id IN (SELECT id FROM clinics) AND c.status<>'cancelled')
        SELECT (SELECT count(*)::integer FROM clinics) AS total_clinics,
        (SELECT count(*)::integer FROM care_providers v WHERE ($1::integer IS NULL OR v.operator_id=$1) AND v.archived_at IS NULL AND v.active) AS active_clinics,
        (SELECT count(*)::integer FROM checkups WHERE appointment_date>=${monthStart} AND appointment_date<${monthStart}+interval '1 month') AS checkups_this_month,
        (SELECT count(*)::integer FROM checkups WHERE appointment_date>=${monthStart}-interval '1 month' AND appointment_date<${monthStart}) AS checkups_last_month,
        (SELECT count(*)::integer FROM care_clinic_reports r WHERE r.provider_id IN (SELECT id FROM clinics) AND r.status IN ('draft','released')) AS reports_generated,
        (SELECT count(*)::integer FROM care_clinic_reports r WHERE r.provider_id IN (SELECT id FROM clinics) AND r.status IN ('draft','released')
            AND (r.uploaded_at AT TIME ZONE 'Asia/Kolkata')::date>=${monthStart} AND (r.uploaded_at AT TIME ZONE 'Asia/Kolkata')::date<${monthStart}+interval '1 month') AS reports_this_month,
        (SELECT count(*)::integer FROM care_clinic_reports r WHERE r.provider_id IN (SELECT id FROM clinics) AND r.status IN ('draft','released')
            AND (r.uploaded_at AT TIME ZONE 'Asia/Kolkata')::date>=${monthStart}-interval '1 month' AND (r.uploaded_at AT TIME ZONE 'Asia/Kolkata')::date<${monthStart}) AS reports_last_month,
        (SELECT count(*)::integer FROM care_clinic_checkups c WHERE c.provider_id IN (SELECT id FROM clinics) AND c.status='completed') AS checkups_completed,
        (SELECT count(*)::integer FROM care_clinic_checkups c WHERE c.provider_id IN (SELECT id FROM clinics) AND c.status='completed'
            AND (c.completed_at AT TIME ZONE 'Asia/Kolkata')::date>=${monthStart} AND (c.completed_at AT TIME ZONE 'Asia/Kolkata')::date<${monthStart}+interval '1 month') AS completed_this_month,
        (SELECT count(*)::integer FROM care_clinic_checkups c WHERE c.provider_id IN (SELECT id FROM clinics) AND c.status='completed'
            AND (c.completed_at AT TIME ZONE 'Asia/Kolkata')::date>=${monthStart}-interval '1 month' AND (c.completed_at AT TIME ZONE 'Asia/Kolkata')::date<${monthStart}) AS completed_last_month`,
        [scopedAdminId(req.user)]);
    respond(res,rows[0]);
}));

/* ---------------------------------------------------------------------------------- list */
medicalCenters.get('/',endpoint(async(req,res)=>{
    const {p,where,values} = listFilters(req);
    const [{rows},count] = await Promise.all([
        pool.query('SELECT '+clinicList+` FROM care_providers v WHERE ${where} ORDER BY v.id DESC LIMIT $7 OFFSET $8`,[...values,p.limit,p.offset]),
        pool.query(`SELECT count(*)::integer AS total FROM care_providers v WHERE ${where}`,values),
    ]);
    respond(res,{ items:rows, total:count.rows[0].total, page:p.page, pageSize:p.limit, hasMore:p.offset+rows.length<count.rows[0].total });
}));

medicalCenters.get('/export',limited(10,60000),endpoint(async(req,res)=>{
    const {where,values} = listFilters(req);
    const {rows} = await pool.query(`SELECT ${clinicList} FROM care_providers v WHERE ${where} ORDER BY v.id DESC LIMIT 5000`,values);
    const head = ['Clinic Name','Type','Registration Number','Contact Person','Mobile','Email','City','State','PIN Code','Verification','Status','Onboarded On'];
    const cells = rows.map((row: Record<string,unknown>)=>[row.name,row.provider_type,row.registration??'',row.contact_person??'',row.mobile??'',row.email??'',row.city,row.state,row.pin,
        row.verified_at?'Verified':'Pending verification',row.active?'Active':'Inactive',new Date(row.created_at as string).toISOString().slice(0,10)].map(value=>formulaSafe(String(value))));
    const data = await writeXlsx([{ sheet:'Medical centers', data:[head,...cells] }]).toBuffer();
    download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-medical-centers.xlsx',data);
}));


/* ------------------------------------------------------------------------- create / edit */
const fileOptions = async(fields: Record<string,unknown>, needDocument: boolean) => {
    const document = needDocument || (Object.hasOwn(fields,'document') && fields.document != null) ? await asset('clinicDocument',fields.document) : null;
    const image = Object.hasOwn(fields,'image') && fields.image != null ? await asset('clinicImage',fields.image) : null;
    return { document, image };
};

const save = (editing: boolean) => endpoint(async(req,res)=>{
    const fields = input(req.body);
    const id = editing ? integer(req.params.id,'Medical center ID') : null;
    if (id) await ownClinic(pool,id,scopedAdminId(req.user));
    const clean = clinicFields(fields);
    const { document,image } = await fileOptions(fields,!id);
    const result = await transaction(async db=>{
        if (id) {
            const prior = await ownClinic(db,id,scopedAdminId(req.user),true);
            if (!clean.homeCollection && prior.supports_home_collection) {
                const {rowCount} = await db.query(`SELECT 1 FROM care_health_package_providers pp JOIN care_health_packages p ON p.id=pp.package_id
                    WHERE pp.provider_id=$1 AND p.booking_type='home_collection' AND p.archived_at IS NULL`,[id]);
                if (rowCount) throw new FieldError({ homeCollection:'Sponsored packages assigned to this center require home sample collection. Remove them first.' });
            }
            const reverify = !!document || (!!prior.registration && prior.registration !== clean.registration);
            await db.query(`UPDATE care_providers SET name=$1,provider_type=$2,registration=$3,description=$4,contact_person=$5,designation=$6,mobile=$7,alt_mobile=$8,email=$9,
                website=$10,address=$11,locality=$12,city=$13,district=$14,state=$15,country=$16,pin=$17,latitude=$18,longitude=$19,operating_days=$20,opening_time=$21,
                closing_time=$22,clinic_visit=$23,supports_home_collection=$24,
                document_mime=COALESCE($25,document_mime),document_file=COALESCE($26,document_file),image_mime=COALESCE($27,image_mime),image_file=COALESCE($28,image_file),
                verified_at=CASE WHEN $29 THEN NULL ELSE verified_at END,active=active AND NOT $29,updated_at=now() WHERE id=$30`,
                [clean.name,clean.providerType,clean.registration,clean.description,clean.contactPerson,clean.designation,clean.mobile,clean.altMobile,clean.email,clean.website,
                    clean.address,clean.locality,clean.city,clean.district,clean.state,clean.country,clean.pin,clean.latitude,clean.longitude,clean.operatingDays,clean.openingTime,
                    clean.closingTime,clean.clinicVisit,clean.homeCollection,document?.mime??null,document?.content??null,image?.mime??null,image?.content??null,reverify,id]);
            await event(db,req.user,'health_provider',id,'updated');
            return id;
        }
        const {rows} = await db.query(`INSERT INTO care_providers(name,provider_type,registration,description,contact_person,designation,mobile,alt_mobile,email,website,address,
            locality,city,district,state,country,pin,latitude,longitude,operating_days,opening_time,closing_time,clinic_visit,supports_home_collection,
            document_mime,document_file,image_mime,image_file,operator_id,active)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,false) RETURNING id`,
            [clean.name,clean.providerType,clean.registration,clean.description,clean.contactPerson,clean.designation,clean.mobile,clean.altMobile,clean.email,clean.website,
                clean.address,clean.locality,clean.city,clean.district,clean.state,clean.country,clean.pin,clean.latitude,clean.longitude,clean.operatingDays,clean.openingTime,
                clean.closingTime,clean.clinicVisit,clean.homeCollection,document?.mime??null,document?.content??null,image?.mime??null,image?.content??null,
                await assignedOperator(db,req.user,fields.operatorId)]);
        await event(db,req.user,'health_provider',rows[0].id,'onboarded');
        return rows[0].id as number;
    });
    respond(res,await ownClinic(pool,result,scopedAdminId(req.user)),editing?200:201);
});
medicalCenters.post('/',limited(60,60000),save(false));

medicalCenters.use('/bulk',bulk);
medicalCenters.get('/:id',endpoint(async(req,res)=>{
    respond(res,await ownClinic(pool,integer(req.params.id,'Medical center ID'),scopedAdminId(req.user)));
}));
medicalCenters.put('/:id',limited(60,60000),save(true));
medicalCenters.post('/:id/status',limited(60,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Medical center ID');
    const action = choice(input(req.body).action,['verify','activate','deactivate'],'Action');
    if (action === 'verify' && req.user.kind !== 'superadmin') throw new CareError(403,'Only a Super Admin can verify a medical center.');
    await transaction(async db=>{
        const row = await ownClinic(db,id,scopedAdminId(req.user),true);
        if (action === 'activate' && !row.verified_at && row.registration) throw new CareError(409,'Review and verify the registration details before activating this medical center.');
        if (action === 'verify') {
            if (!row.registration || !row.has_document) throw new CareError(409,'A registration number and registration document are required before verification.');
            await db.query('UPDATE care_providers SET verified_at=COALESCE(verified_at,now()),updated_at=now() WHERE id=$1',[id]);
        } else await db.query('UPDATE care_providers SET active=$1,updated_at=now() WHERE id=$2',[action==='activate',id]);
        await event(db,req.user,'health_provider',id,action==='verify'?'verified':action==='activate'?'activated':'deactivated');
    });
    respond(res,await ownClinic(pool,id,scopedAdminId(req.user)));
}));
medicalCenters.get('/:id/file/:kind',endpoint(async(req,res)=>{
    const kind = choice(req.params.kind,['document','image'],'File');
    const id = integer(req.params.id,'Medical center ID');
    await ownClinic(pool,id,scopedAdminId(req.user));
    const {rows} = await pool.query(`SELECT ${kind}_mime AS mime,${kind}_file AS content FROM care_providers WHERE id=$1`,[id]);
    if (!rows[0]?.content) throw new CareError(404,'File not found.');
    if (kind === 'document') await transaction(db=>event(db,req.user,'health_provider',id,'document_accessed'));
    const extension = rows[0].mime === 'application/pdf' ? 'pdf' : rows[0].mime === 'image/png' ? 'png' : rows[0].mime === 'image/webp' ? 'webp' : 'jpg';
    download(res,rows[0].mime,'medical-center-'+kind+'.'+extension,rows[0].content,kind==='image');
}));
removalRoutes(medicalCenters,'health_provider','/:id',req=>({ id:integer(req.params.id,'Medical center ID'), extra:null }));
medicalCenters.use('/:id',workspace);
