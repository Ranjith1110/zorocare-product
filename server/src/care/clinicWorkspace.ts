import { Router } from 'express';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import { CareError, choice, download, endpoint, event, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { clinicBookingFilters, checkupLabels, checkupStatuses, checkupTransitions, employeeFields, employeeStatuses, settingsFields } from './clinicRules.js';
import { formulaSafe, ownClinic } from './clinicAccess.js';
import { bookingTypeLabels, bookingTypes } from './healthRules.js';
import { setStatus } from './health.js';
import { asset } from './uploadValidation.js';
import { FieldError, checkField, dateRule } from './validationRules.js';

export const workspace = Router({ mergeParams: true });
const clinicId = (req: CareRequest) => integer(req.params.id,'Medical center ID');
const today = () => new Date(Date.now() + 330*60000).toISOString().slice(0,10);
const clinic = (req: CareRequest, db: typeof pool = pool) => ownClinic(db,clinicId(req),scopedAdminId(req.user));

/* ----------------------------------------------------------------------------- dashboard */
workspace.get('/dashboard',endpoint(async(req,res)=>{
    const id = clinicId(req); await clinic(req);
    const day = today();
    const [counts,todayRows,upcoming,recentCheckups,recentReports,services,activity,employees,packages] = await Promise.all([
        pool.query(`SELECT count(*)::integer AS total,count(*) FILTER(WHERE appointment_date=$2::date AND status<>'cancelled')::integer AS today,
            count(*) FILTER(WHERE appointment_date>$2::date AND status IN ('pending','confirmed'))::integer AS upcoming,
            count(*) FILTER(WHERE status='completed')::integer AS completed,count(*) FILTER(WHERE status='pending')::integer AS pending,
            count(*) FILTER(WHERE status='confirmed')::integer AS confirmed,count(*) FILTER(WHERE status='cancelled')::integer AS cancelled
            FROM care_health_bookings WHERE provider_id=$1`,[id,day]),
        pool.query(`SELECT b.id,lb.booking_code,b.patient_name,b.package_name,b.appointment_slot,b.status FROM care_health_bookings b JOIN user_service_bookings lb ON lb.id=b.booking_id
            WHERE b.provider_id=$1 AND b.appointment_date=$2::date AND b.status<>'cancelled' ORDER BY b.appointment_slot,b.id LIMIT 10`,[id,day]),
        pool.query(`SELECT b.id,lb.booking_code,b.patient_name,b.package_name,b.appointment_date::text AS appointment_date,b.appointment_slot,b.status FROM care_health_bookings b
            JOIN user_service_bookings lb ON lb.id=b.booking_id WHERE b.provider_id=$1 AND b.appointment_date>$2::date AND b.status IN ('pending','confirmed')
            ORDER BY b.appointment_date,b.id LIMIT 10`,[id,day]),
        pool.query(`SELECT c.id,c.reference,c.status,b.patient_name,b.package_name,b.appointment_date::text AS appointment_date FROM care_clinic_checkups c JOIN care_health_bookings b ON b.id=c.booking_id
            WHERE c.provider_id=$1 ORDER BY c.updated_at DESC,c.id DESC LIMIT 5`,[id]),
        pool.query(`SELECT r.id,r.reference,r.status,r.version,r.uploaded_at,b.patient_name,b.package_name FROM care_clinic_reports r JOIN care_health_bookings b ON b.id=r.booking_id
            WHERE r.provider_id=$1 ORDER BY r.id DESC LIMIT 5`,[id]),
        pool.query(`SELECT package_name AS label,count(*)::integer AS count,count(*) FILTER(WHERE status='completed')::integer AS completed FROM care_health_bookings
            WHERE provider_id=$1 GROUP BY package_name ORDER BY count DESC,package_name LIMIT 10`,[id]),
        pool.query(`SELECT entity_type,action,created_at FROM care_events WHERE entity_type='health_provider' AND entity_id=$1 AND action<>'document_accessed' ORDER BY id DESC LIMIT 8`,[id]),
        pool.query("SELECT count(*)::integer AS active FROM care_clinic_employees WHERE provider_id=$1 AND status='active' AND archived_at IS NULL",[id]),
        pool.query(`SELECT count(*)::integer AS active FROM care_health_package_providers pp JOIN care_health_packages p ON p.id=pp.package_id WHERE pp.provider_id=$1 AND pp.active AND p.active AND p.archived_at IS NULL`,[id]),
    ]);
    const checkups = await pool.query(`SELECT count(*) FILTER(WHERE status IN ('pending','scheduled','sample_collected','in_progress'))::integer AS pending,
        count(*) FILTER(WHERE status='completed')::integer AS completed FROM care_clinic_checkups WHERE provider_id=$1`,[id]);
    const reports = await pool.query("SELECT count(*)::integer AS total FROM care_clinic_reports WHERE provider_id=$1 AND status IN ('draft','released')",[id]);
    respond(res,{ bookings:counts.rows[0], checkups:checkups.rows[0], reports:reports.rows[0].total, activeEmployees:employees.rows[0].active, activeServices:packages.rows[0].active,
        today:todayRows.rows, upcoming:upcoming.rows, recentCheckups:recentCheckups.rows, recentReports:recentReports.rows, services:services.rows, activity:activity.rows });
}));

/* ------------------------------------------------------------------------------ bookings */
const bookingColumns = `b.id,lb.booking_code,b.patient_name,b.package_id,b.package_name,b.booking_type,b.appointment_date::text AS appointment_date,b.appointment_slot,
    b.status,b.created_at,b.provider_id`;
const bookingJoin = 'FROM care_health_bookings b JOIN user_service_bookings lb ON lb.id=b.booking_id';
function bookingFilter(req: CareRequest) {
    const values: unknown[] = [clinicId(req)];
    const where = ['b.provider_id=$1'];
    const add = (sql: (n: string) => string, value: unknown) => { values.push(value); where.push(sql('$'+values.length)); };
    const view = choice(req.query.view ?? 'all',clinicBookingFilters,'Booking view','view');
    if (view === 'upcoming') add(n=>`b.appointment_date>=${n}::date AND b.status IN ('pending','confirmed')`,today());
    else if (view !== 'all') add(n=>`b.status=${n}`,view);
    const q = text(req.query.q,'Search',100,true,'q');
    if (q) add(n=>`(lb.booking_code ILIKE ${n} OR b.patient_name ILIKE ${n})`,'%'+q+'%');
    if (req.query.packageId) add(n=>`b.package_id=${n}`,integer(req.query.packageId,'Service',1,2147483647,'packageId'));
    const type = choice(req.query.bookingType ?? '',['',...bookingTypes],'Booking type','bookingType');
    if (type) add(n=>`b.booking_type=${n}`,type);
    const from = checkField('from',dateRule('start date'),req.query.from);
    const to = checkField('to',dateRule('end date'),req.query.to);
    if (from && to && from > to) throw new FieldError({ to:'End date cannot be before the start date.' });
    if (from) add(n=>`b.appointment_date>=${n}::date`,from);
    if (to) add(n=>`b.appointment_date<=${n}::date`,to);
    return { where:where.join(' AND '), values };
}
const bookingView = (row: Record<string,unknown>) => ({ ...row, booking_type_label:bookingTypeLabels[row.booking_type as 'clinic_visit'] });

workspace.get('/bookings',endpoint(async(req,res)=>{
    await clinic(req);
    const f = bookingFilter(req); const p = page(req);
    const [{rows},count] = await Promise.all([
        pool.query(`SELECT ${bookingColumns} ${bookingJoin} WHERE ${f.where} ORDER BY b.appointment_date DESC,b.id DESC LIMIT ${p.limit+1} OFFSET ${p.offset}`,f.values),
        pool.query(`SELECT count(*)::integer AS total ${bookingJoin} WHERE ${f.where}`,f.values),
    ]);
    respond(res,{ items:rows.slice(0,p.limit).map(bookingView), hasMore:rows.length>p.limit, total:count.rows[0].total });
}));
workspace.get('/bookings/:bookingId',endpoint(async(req,res)=>{
    await clinic(req);
    const {rows} = await pool.query(`SELECT ${bookingColumns},b.parameters,b.address,b.pin,b.fasting_confirmed,b.confirmed_at,b.completed_at,b.cancelled_at,c.id AS checkup_id,c.reference AS checkup_reference,c.status AS checkup_status
        ${bookingJoin} LEFT JOIN care_clinic_checkups c ON c.booking_id=b.id WHERE b.id=$1 AND b.provider_id=$2`,[integer(req.params.bookingId,'Booking ID'),clinicId(req)]);
    if (!rows[0]) throw new CareError(404,'Booking not found.');
    respond(res,bookingView(rows[0]));
}));
workspace.post('/bookings/:bookingId/status',limited(120,60000),endpoint(async(req,res)=>{
    const bookingId = integer(req.params.bookingId,'Booking ID');
    const status = choice(input(req.body).status,['confirmed','completed','cancelled'],'Booking status','status');
    await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rows} = await db.query('SELECT 1 FROM care_health_bookings WHERE id=$1 AND provider_id=$2',[bookingId,clinicId(req)]);
        if (!rows[0]) throw new CareError(404,'Booking not found.');
        await setStatus(db,req.user,bookingId,status);
    });
    respond(res,{ id:bookingId, status });
}));

/* ------------------------------------------------------------------------------ checkups */
const checkupColumns = `c.id,c.reference,c.status,c.booking_id,lb.booking_code,b.patient_name,b.package_name,b.parameters,b.booking_type,b.appointment_date::text AS appointment_date,
    b.appointment_slot,c.employee_id,e.name AS employee_name,c.completed_at,
    (SELECT r.status FROM care_clinic_reports r WHERE r.checkup_id=c.id AND r.status IN ('released','draft') ORDER BY r.version DESC LIMIT 1) AS report_status`;
const checkupFrom = `FROM care_clinic_checkups c JOIN care_health_bookings b ON b.id=c.booking_id JOIN user_service_bookings lb ON lb.id=b.booking_id
    LEFT JOIN care_clinic_employees e ON e.id=c.employee_id`;
const checkupView = (row: Record<string,unknown>) => ({ ...row, status_label:row.report_status === 'released' && row.status === 'completed' ? 'Report available' : checkupLabels[row.status as 'pending'],
    booking_type_label:bookingTypeLabels[row.booking_type as 'clinic_visit'], parameter_count:Array.isArray(row.parameters) ? row.parameters.length : 0 });

workspace.get('/checkups',endpoint(async(req,res)=>{
    await clinic(req);
    const p = page(req);
    const status = choice(req.query.status ?? '',['',...checkupStatuses,'report_available'],'Checkup status','status');
    const q = text(req.query.q,'Search',100,true,'q');
    const values = [clinicId(req),status,'%'+q+'%'];
    const where = `c.provider_id=$1 AND ($2='' OR ($2='report_available' AND c.status='completed' AND EXISTS(SELECT 1 FROM care_clinic_reports r WHERE r.checkup_id=c.id AND r.status='released'))
        OR ($2<>'report_available' AND c.status=$2)) AND (lb.booking_code ILIKE $3 OR b.patient_name ILIKE $3 OR c.reference ILIKE $3)`;
    const {rows} = await pool.query(`SELECT ${checkupColumns} ${checkupFrom} WHERE ${where} ORDER BY c.id DESC LIMIT ${p.limit+1} OFFSET ${p.offset}`,values);
    respond(res,{ items:rows.slice(0,p.limit).map(checkupView), hasMore:rows.length>p.limit });
}));
workspace.post('/checkups/:checkupId/status',limited(120,60000),endpoint(async(req,res)=>{
    const checkupId = integer(req.params.checkupId,'Checkup ID');
    const body = input(req.body);
    const status = choice(body.status,['sample_collected','in_progress','completed'],'Checkup status','status');
    await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rows} = await db.query(`SELECT c.*,b.booking_type FROM care_clinic_checkups c JOIN care_health_bookings b ON b.id=c.booking_id WHERE c.id=$1 AND c.provider_id=$2 FOR UPDATE OF c`,[checkupId,clinicId(req)]);
        const row = rows[0];
        if (!row) throw new CareError(404,'Checkup not found.');
        if (!checkupTransitions[row.booking_type as 'clinic_visit'][row.status as 'pending'].includes(status)) {
            throw new CareError(409,row.status === 'pending' ? 'Confirm the booking before starting the checkup.' : 'This checkup cannot move from '+checkupLabels[row.status as 'pending']+' to '+checkupLabels[status]+'.');
        }
        let employee: number | null = row.employee_id;
        if (body.employeeId != null && body.employeeId !== '') {
            employee = integer(body.employeeId,'Employee',1,2147483647,'employeeId');
            const found = await db.query("SELECT 1 FROM care_clinic_employees WHERE id=$1 AND provider_id=$2 AND status='active' AND archived_at IS NULL",[employee,clinicId(req)]);
            if (!found.rowCount) throw new FieldError({ employeeId:'Select an active employee of this medical center.' });
        }
        if (status === 'completed') await setStatus(db,req.user,row.booking_id,'completed');
        await db.query(`UPDATE care_clinic_checkups SET status=$1,employee_id=$2,
            sample_collected_at=CASE WHEN $1='sample_collected' THEN now() ELSE sample_collected_at END,started_at=CASE WHEN $1='in_progress' THEN now() ELSE started_at END,updated_at=now() WHERE id=$3`,[status,employee,checkupId]);
        await event(db,req.user,'clinic_checkup',checkupId,status);
    });
    const {rows} = await pool.query(`SELECT ${checkupColumns} ${checkupFrom} WHERE c.id=$1`,[checkupId]);
    respond(res,checkupView(rows[0]));
}));

/* ------------------------------------------------------------------------------- reports */
const reportColumns = `r.id,r.reference,r.checkup_id,c.reference AS checkup_reference,r.booking_id,lb.booking_code,r.version,r.status,r.file_name,r.file_mime,octet_length(r.file_content) AS file_size,
    r.notes,r.uploaded_at,r.released_at,b.patient_name,b.package_name,b.appointment_date::text AS appointment_date,
    CASE r.uploaded_by_kind WHEN 'admin' THEN (SELECT name FROM admins WHERE id=r.uploaded_by_id) ELSE 'Super Admin' END AS uploaded_by`;
const reportFrom = `FROM care_clinic_reports r JOIN care_clinic_checkups c ON c.id=r.checkup_id JOIN care_health_bookings b ON b.id=r.booking_id JOIN user_service_bookings lb ON lb.id=b.booking_id`;
function reportFilter(req: CareRequest) {
    const values: unknown[] = [clinicId(req)];
    const where = ['r.provider_id=$1'];
    const add = (sql: (n: string) => string, value: unknown) => { values.push(value); where.push(sql('$'+values.length)); };
    const status = choice(req.query.status ?? '',['','draft','released','superseded'],'Report status','status');
    if (status) add(n=>`r.status=${n}`,status);
    const q = text(req.query.q,'Search',100,true,'q');
    if (q) add(n=>`(lb.booking_code ILIKE ${n} OR b.patient_name ILIKE ${n} OR r.reference ILIKE ${n} OR b.package_name ILIKE ${n})`,'%'+q+'%');
    const from = checkField('from',dateRule('start date'),req.query.from);
    const to = checkField('to',dateRule('end date'),req.query.to);
    if (from && to && from > to) throw new FieldError({ to:'End date cannot be before the start date.' });
    if (from) add(n=>`(r.uploaded_at AT TIME ZONE 'Asia/Kolkata')::date>=${n}::date`,from);
    if (to) add(n=>`(r.uploaded_at AT TIME ZONE 'Asia/Kolkata')::date<=${n}::date`,to);
    return { where:where.join(' AND '), values };
}
// admins is the existing administrator table; fall back gracefully if the name column differs.
workspace.get('/reports',endpoint(async(req,res)=>{
    await clinic(req);
    const f = reportFilter(req); const p = page(req);
    const {rows} = await pool.query(`SELECT ${reportColumns} ${reportFrom} WHERE ${f.where} ORDER BY r.id DESC LIMIT ${p.limit+1} OFFSET ${p.offset}`,f.values);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));
workspace.get('/reports/export',limited(10,60000),endpoint(async(req,res)=>{
    await clinic(req);
    const f = reportFilter(req);
    const {rows} = await pool.query(`SELECT ${reportColumns} ${reportFrom} WHERE ${f.where} ORDER BY r.id DESC LIMIT 5000`,f.values);
    const head = ['Report ID','Booking ID','Patient','Package','Version','Status','Uploaded On','Released On','Uploaded By'];
    const cells = rows.map((r: Record<string,any>)=>[r.reference,r.booking_code,r.patient_name,r.package_name,String(r.version),r.status,new Date(r.uploaded_at).toISOString().slice(0,10),
        r.released_at ? new Date(r.released_at).toISOString().slice(0,10) : '',r.uploaded_by ?? ''].map(value=>formulaSafe(String(value))));
    download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-clinic-reports.xlsx',await writeXlsx([{ sheet:'Reports', data:[head,...cells] }]).toBuffer());
}));
workspace.post('/reports',limited(60,60000),endpoint(async(req,res)=>{
    const body = input(req.body);
    const checkupId = integer(body.checkupId,'Checkup',1,2147483647,'checkupId');
    const notes = text(body.notes,'Notes',300,true,'notes',true);
    const file = await asset('clinicReport',body.file);
    const fileName = text((body.file as Record<string,unknown>).name,'File name',120,false,'file').replace(/[^\p{L}\p{N} ._-]/gu,'_');
    const saved = await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rows} = await db.query(`SELECT c.id,c.status,c.booking_id,b.user_id FROM care_clinic_checkups c JOIN care_health_bookings b ON b.id=c.booking_id WHERE c.id=$1 AND c.provider_id=$2 FOR UPDATE OF c`,[checkupId,clinicId(req)]);
        const checkup = rows[0];
        if (!checkup) throw new CareError(404,'Checkup not found.');
        if (!['in_progress','completed'].includes(checkup.status)) throw new CareError(409,'A report can be uploaded once the checkup is in progress or completed.');
        const draft = await db.query("SELECT id FROM care_clinic_reports WHERE checkup_id=$1 AND status='draft' FOR UPDATE",[checkupId]);
        if (draft.rows[0]) {
            await db.query('UPDATE care_clinic_reports SET file_name=$1,file_mime=$2,file_content=$3,notes=$4,uploaded_by_kind=$5,uploaded_by_id=$6,uploaded_at=now(),updated_at=now() WHERE id=$7',
                [fileName,file.mime,file.content,notes,req.user.kind,req.user.id,draft.rows[0].id]);
            await event(db,req.user,'clinic_report',draft.rows[0].id,'replaced');
            return draft.rows[0].id as number;
        }
        const version = (await db.query('SELECT COALESCE(max(version),0)+1 AS v FROM care_clinic_reports WHERE checkup_id=$1',[checkupId])).rows[0].v;
        const inserted = await db.query(`INSERT INTO care_clinic_reports(checkup_id,provider_id,booking_id,user_id,version,file_name,file_mime,file_content,notes,uploaded_by_kind,uploaded_by_id)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,[checkupId,clinicId(req),checkup.booking_id,checkup.user_id,version,fileName,file.mime,file.content,notes,req.user.kind,req.user.id]);
        await event(db,req.user,'clinic_report',inserted.rows[0].id,'uploaded');
        return inserted.rows[0].id as number;
    });
    const {rows} = await pool.query(`SELECT ${reportColumns} ${reportFrom} WHERE r.id=$1`,[saved]);
    respond(res,rows[0],201);
}));
workspace.post('/reports/:reportId/release',limited(60,60000),endpoint(async(req,res)=>{
    const reportId = integer(req.params.reportId,'Report ID');
    await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rows} = await db.query(`SELECT r.id,r.status,r.checkup_id,c.status AS checkup_status FROM care_clinic_reports r JOIN care_clinic_checkups c ON c.id=r.checkup_id
            WHERE r.id=$1 AND r.provider_id=$2 FOR UPDATE OF r,c`,[reportId,clinicId(req)]);
        const row = rows[0];
        if (!row) throw new CareError(404,'Report not found.');
        if (row.status !== 'draft') throw new CareError(409,'Only an unreleased report can be released.');
        if (row.checkup_status !== 'completed') throw new CareError(409,'Complete the checkup before releasing its report.');
        await db.query("UPDATE care_clinic_reports SET status='superseded',updated_at=now() WHERE checkup_id=$1 AND status='released'",[row.checkup_id]);
        await db.query("UPDATE care_clinic_reports SET status='released',released_at=now(),updated_at=now() WHERE id=$1",[reportId]);
        await event(db,req.user,'clinic_report',reportId,'released');
    });
    const {rows} = await pool.query(`SELECT ${reportColumns} ${reportFrom} WHERE r.id=$1`,[reportId]);
    respond(res,rows[0]);
}));
workspace.delete('/reports/:reportId',limited(60,60000),endpoint(async(req,res)=>{
    const reportId = integer(req.params.reportId,'Report ID');
    await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rows} = await db.query('SELECT status FROM care_clinic_reports WHERE id=$1 AND provider_id=$2 FOR UPDATE',[reportId,clinicId(req)]);
        if (!rows[0]) throw new CareError(404,'Report not found.');
        if (rows[0].status !== 'draft') throw new CareError(409,'Released reports are protected. Upload a corrected version instead.');
        await db.query('DELETE FROM care_clinic_reports WHERE id=$1',[reportId]);
        await event(db,req.user,'clinic_report',reportId,'discarded');
    });
    respond(res,{ id:reportId });
}));
workspace.get('/reports/:reportId/file',endpoint(async(req,res)=>{
    const reportId = integer(req.params.reportId,'Report ID');
    await clinic(req);
    const {rows} = await pool.query('SELECT file_name,file_mime,file_content FROM care_clinic_reports WHERE id=$1 AND provider_id=$2',[reportId,clinicId(req)]);
    if (!rows[0]) throw new CareError(404,'Report not found.');
    await transaction(db=>event(db,req.user,'clinic_report',reportId,'accessed'));
    download(res,rows[0].file_mime,rows[0].file_name,rows[0].file_content,req.query.download !== '1');
}));

/* ---------------------------------------------------------------------------- employees */
const employeeColumns = `e.id,e.employee_code,e.name,e.designation,e.department,e.mobile,e.email,e.joining_date::text AS joining_date,e.status,e.registration,e.package_ids,
    (e.image_file IS NOT NULL) AS has_image,(e.document_file IS NOT NULL) AS has_document,e.created_at`;
async function employeeOptions(db: typeof pool, id: number, ids: number[]) {
    if (!ids.length) return;
    const {rowCount} = await db.query('SELECT 1 FROM care_health_package_providers WHERE provider_id=$1 AND package_id=ANY($2::integer[]) AND active',[id,ids]);
    if (rowCount !== ids.length) throw new FieldError({ packageIds:'Assign only services that are active at this medical center.' });
}
workspace.get('/employees',endpoint(async(req,res)=>{
    await clinic(req);
    const q = '%'+text(req.query.q,'Search',100,true,'q')+'%';
    const status = choice(req.query.status ?? '',['',...employeeStatuses],'Status','status');
    const designation = text(req.query.designation,'Designation',80,true,'designation');
    const p = page(req);
    const {rows} = await pool.query(`SELECT ${employeeColumns} FROM care_clinic_employees e WHERE e.provider_id=$1 AND e.archived_at IS NULL AND ($2='' OR e.status=$2)
        AND ($3='' OR e.designation=$3) AND (e.name ILIKE $4 OR e.employee_code ILIKE $4 OR e.mobile ILIKE $4) ORDER BY e.name,e.id LIMIT ${p.limit+1} OFFSET ${p.offset}`,[clinicId(req),status,designation,q]);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));
const saveEmployee = (editing: boolean) => endpoint(async(req,res)=>{
    const body = input(req.body);
    const id = clinicId(req);
    const employeeId = editing ? integer(req.params.employeeId,'Employee ID') : null;
    await clinic(req);
    const clean = employeeFields(body);
    const image = Object.hasOwn(body,'image') && body.image != null ? await asset('employeeImage',body.image) : null;
    const document = Object.hasOwn(body,'document') && body.document != null ? await asset('qualification',body.document) : null;
    const saved = await transaction(async db=>{
        await ownClinic(db,id,scopedAdminId(req.user),true);
        await employeeOptions(db as unknown as typeof pool,id,clean.packageIds);
        if (employeeId) {
            const {rowCount} = await db.query(`UPDATE care_clinic_employees SET employee_code=$1,name=$2,designation=$3,department=$4,mobile=$5,email=$6,joining_date=$7,status=$8,registration=$9,
                package_ids=$10,image_mime=COALESCE($11,image_mime),image_file=COALESCE($12,image_file),document_mime=COALESCE($13,document_mime),document_file=COALESCE($14,document_file),updated_at=now()
                WHERE id=$15 AND provider_id=$16 AND archived_at IS NULL`,
                [clean.employeeCode,clean.name,clean.designation,clean.department,clean.mobile,clean.email,clean.joiningDate,clean.status,clean.registration,clean.packageIds,
                    image?.mime ?? null,image?.content ?? null,document?.mime ?? null,document?.content ?? null,employeeId,id]);
            if (!rowCount) throw new CareError(404,'Employee not found.');
            await event(db,req.user,'clinic_employee',employeeId,'updated');
            return employeeId;
        }
        const {rows} = await db.query(`INSERT INTO care_clinic_employees(provider_id,employee_code,name,designation,department,mobile,email,joining_date,status,registration,package_ids,
            image_mime,image_file,document_mime,document_file) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
            [id,clean.employeeCode,clean.name,clean.designation,clean.department,clean.mobile,clean.email,clean.joiningDate,clean.status,clean.registration,clean.packageIds,
                image?.mime ?? null,image?.content ?? null,document?.mime ?? null,document?.content ?? null]);
        await event(db,req.user,'clinic_employee',rows[0].id,'created');
        return rows[0].id as number;
    });
    const {rows} = await pool.query(`SELECT ${employeeColumns} FROM care_clinic_employees e WHERE e.id=$1`,[saved]);
    respond(res,rows[0],editing ? 200 : 201);
});
workspace.post('/employees',limited(120,60000),saveEmployee(false));
workspace.put('/employees/:employeeId',limited(120,60000),saveEmployee(true));
workspace.post('/employees/:employeeId/status',limited(120,60000),endpoint(async(req,res)=>{
    const employeeId = integer(req.params.employeeId,'Employee ID');
    const status = choice(input(req.body).status,employeeStatuses,'Status','status');
    await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rowCount} = await db.query('UPDATE care_clinic_employees SET status=$1,updated_at=now() WHERE id=$2 AND provider_id=$3 AND archived_at IS NULL',[status,employeeId,clinicId(req)]);
        if (!rowCount) throw new CareError(404,'Employee not found.');
        await event(db,req.user,'clinic_employee',employeeId,status === 'active' ? 'activated' : 'deactivated');
    });
    respond(res,{ id:employeeId, status });
}));
workspace.delete('/employees/:employeeId',limited(120,60000),endpoint(async(req,res)=>{
    const employeeId = integer(req.params.employeeId,'Employee ID');
    await transaction(async db=>{
        await ownClinic(db,clinicId(req),scopedAdminId(req.user));
        const {rowCount} = await db.query("UPDATE care_clinic_employees SET archived_at=now(),status='inactive',updated_at=now() WHERE id=$1 AND provider_id=$2 AND archived_at IS NULL",[employeeId,clinicId(req)]);
        if (!rowCount) throw new CareError(404,'Employee not found.');
        await event(db,req.user,'clinic_employee',employeeId,'archived');
    });
    respond(res,{ id:employeeId });
}));
workspace.get('/employees/:employeeId/file/:kind',endpoint(async(req,res)=>{
    const kind = choice(req.params.kind,['image','document'],'File');
    await clinic(req);
    const {rows} = await pool.query(`SELECT ${kind}_mime AS mime,${kind}_file AS content FROM care_clinic_employees WHERE id=$1 AND provider_id=$2 AND archived_at IS NULL`,
        [integer(req.params.employeeId,'Employee ID'),clinicId(req)]);
    if (!rows[0]?.content) throw new CareError(404,'File not found.');
    download(res,rows[0].mime,'employee-'+kind+(rows[0].mime === 'application/pdf' ? '.pdf' : rows[0].mime === 'image/png' ? '.png' : rows[0].mime === 'image/webp' ? '.webp' : '.jpg'),rows[0].content,kind === 'image');
}));

/* ------------------------------------------------------------------------------ services */
const serviceSelect = `p.id,p.name,p.kind,p.booking_type,p.active AS package_active,pp.active AS clinic_active,p.actual_paise,p.offer_paise,
    (SELECT count(*)::integer FROM care_health_package_parameters x WHERE x.package_id=p.id) AS parameter_count`;
const money = (paise: number | null) => paise == null ? null : (paise / 100).toFixed(2);
const serviceView = (row: Record<string,any>) => { const { actual_paise,offer_paise,...rest } = row; return { ...rest, actual_price:money(actual_paise), offer_price:money(offer_paise), booking_type_label:bookingTypeLabels[row.booking_type as 'clinic_visit'] }; };
workspace.get('/services',endpoint(async(req,res)=>{
    const id = clinicId(req); const row = await clinic(req);
    const q = '%'+text(req.query.q,'Search',100,true,'q')+'%';
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const category = choice(req.query.kind ?? '',['','customized','sponsored'],'Category','kind');
    const assigned = await pool.query(`SELECT ${serviceSelect} FROM care_health_package_providers pp JOIN care_health_packages p ON p.id=pp.package_id
        WHERE pp.provider_id=$1 AND p.archived_at IS NULL AND p.name ILIKE $2 AND ($3='' OR ($3='active' AND pp.active) OR ($3='inactive' AND NOT pp.active)) AND ($4='' OR p.kind=$4) ORDER BY p.name`,[id,q,status,category]);
    const available = await pool.query(`SELECT p.id,p.name,p.kind,p.booking_type FROM care_health_packages p WHERE p.archived_at IS NULL AND ($2::integer IS NULL OR p.operator_id=$2)
        AND NOT EXISTS(SELECT 1 FROM care_health_package_providers pp WHERE pp.package_id=p.id AND pp.provider_id=$1)
        AND (p.booking_type IS NULL OR (p.booking_type='home_collection' AND $3::boolean) OR (p.booking_type='clinic_visit' AND $4::boolean)) ORDER BY p.name LIMIT 200`,
        [id,scopedAdminId(req.user),row.supports_home_collection,row.clinic_visit]);
    respond(res,{ items:assigned.rows.map(serviceView), available:available.rows });
}));
workspace.post('/services',limited(120,60000),endpoint(async(req,res)=>{
    const id = clinicId(req);
    const packageId = integer(input(req.body).packageId,'Service',1,2147483647,'packageId');
    await transaction(async db=>{
        const row = await ownClinic(db,id,scopedAdminId(req.user),true);
        const {rows} = await db.query('SELECT id,booking_type,name FROM care_health_packages WHERE id=$1 AND archived_at IS NULL AND ($2::integer IS NULL OR operator_id=$2) FOR SHARE',[packageId,scopedAdminId(req.user)]);
        if (!rows[0]) throw new CareError(404,'Service not found.');
        if (rows[0].booking_type === 'home_collection' && !row.supports_home_collection) throw new FieldError({ packageId:'This service requires home sample collection, which this medical center does not offer.' });
        if (rows[0].booking_type === 'clinic_visit' && !row.clinic_visit) throw new FieldError({ packageId:'This service is a clinic visit, which this medical center does not offer.' });
        const added = await db.query('INSERT INTO care_health_package_providers(package_id,provider_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING package_id',[packageId,id]);
        if (!added.rowCount) throw new CareError(409,'This service is already assigned to the medical center.');
        await event(db,req.user,'health_package',packageId,'provider_assigned');
    });
    respond(res,{ packageId },201);
}));
/** A package that is on sale must keep at least one other active, bookable medical center. */
async function requireAnother(db: any, id: number, packageId: number) {
    const {rows} = await db.query('SELECT active FROM care_health_packages WHERE id=$1 FOR UPDATE',[packageId]);
    if (!rows[0]?.active) return;
    const other = await db.query(`SELECT 1 FROM care_health_package_providers pp JOIN care_providers v ON v.id=pp.provider_id AND v.active AND v.accepting_bookings
        WHERE pp.package_id=$1 AND pp.provider_id<>$2 AND pp.active`,[packageId,id]);
    if (!other.rowCount) throw new CareError(409,'This is the only active medical center for an active package. Assign another one or deactivate the package first.');
}
workspace.post('/services/:packageId/status',limited(120,60000),endpoint(async(req,res)=>{
    const id = clinicId(req); const packageId = integer(req.params.packageId,'Service ID');
    const active = input(req.body).active;
    if (typeof active !== 'boolean') throw new FieldError({ active:'Choose active or inactive.' });
    await transaction(async db=>{
        await ownClinic(db,id,scopedAdminId(req.user));
        if (!active) await requireAnother(db,id,packageId);
        const {rowCount} = await db.query('UPDATE care_health_package_providers SET active=$1 WHERE package_id=$2 AND provider_id=$3',[active,packageId,id]);
        if (!rowCount) throw new CareError(404,'This service is not assigned to the medical center.');
        await event(db,req.user,'health_package',packageId,active ? 'provider_enabled' : 'provider_disabled');
    });
    respond(res,{ packageId, active });
}));
workspace.delete('/services/:packageId',limited(120,60000),endpoint(async(req,res)=>{
    const id = clinicId(req); const packageId = integer(req.params.packageId,'Service ID');
    await transaction(async db=>{
        await ownClinic(db,id,scopedAdminId(req.user));
        const live = await db.query("SELECT 1 FROM care_health_bookings WHERE provider_id=$1 AND package_id=$2 AND status IN ('pending','confirmed') LIMIT 1",[id,packageId]);
        if (live.rowCount) throw new CareError(409,'This service has pending or confirmed bookings at this medical center. Complete or cancel them first.');
        await requireAnother(db,id,packageId);
        const {rowCount} = await db.query('DELETE FROM care_health_package_providers WHERE package_id=$1 AND provider_id=$2',[packageId,id]);
        if (!rowCount) throw new CareError(404,'This service is not assigned to the medical center.');
        await db.query('UPDATE care_clinic_employees SET package_ids=array_remove(package_ids,$1) WHERE provider_id=$2',[packageId,id]);
        await event(db,req.user,'health_package',packageId,'provider_removed');
    });
    respond(res,{ packageId });
}));

/* ------------------------------------------------------------------------------ settings */
const settingsOf = (row: Record<string,any>) => ({ id:row.id, operatingDays:row.operating_days, openingTime:row.opening_time, closingTime:row.closing_time,
    clinicVisit:row.clinic_visit, homeCollection:row.supports_home_collection, acceptingBookings:row.accepting_bookings, verified:!!row.verified_at, active:row.active });
workspace.get('/settings',endpoint(async(req,res)=>respond(res,settingsOf(await clinic(req)))));
workspace.put('/settings',limited(120,60000),endpoint(async(req,res)=>{
    const id = clinicId(req);
    const body = input(req.body);
    await transaction(async db=>{
        const row = await ownClinic(db,id,scopedAdminId(req.user),true);
        const clean = settingsFields({ ...{ operatingDays:row.operating_days, openingTime:row.opening_time, closingTime:row.closing_time, clinicVisit:row.clinic_visit,
            homeCollection:row.supports_home_collection, acceptingBookings:row.accepting_bookings }, ...body },row.provider_type);
        if (!clean.homeCollection && row.supports_home_collection) {
            const live = await db.query(`SELECT 1 FROM care_health_package_providers pp JOIN care_health_packages p ON p.id=pp.package_id WHERE pp.provider_id=$1 AND p.booking_type='home_collection' AND p.archived_at IS NULL
                UNION ALL SELECT 1 FROM care_health_bookings WHERE provider_id=$1 AND booking_type='home_collection' AND status IN ('pending','confirmed') LIMIT 1`,[id]);
            if (live.rowCount) throw new FieldError({ homeCollection:'Remove home-collection services and settle pending home collection bookings first.' });
        }
        if (!clean.clinicVisit && row.clinic_visit) {
            const live = await db.query("SELECT 1 FROM care_health_bookings WHERE provider_id=$1 AND booking_type='clinic_visit' AND status IN ('pending','confirmed') LIMIT 1",[id]);
            if (live.rowCount) throw new FieldError({ clinicVisit:'Settle pending clinic visit bookings first.' });
        }
        await db.query(`UPDATE care_providers SET operating_days=$1,opening_time=$2,closing_time=$3,clinic_visit=$4,supports_home_collection=$5,accepting_bookings=$6,updated_at=now() WHERE id=$7`,
            [clean.operatingDays,clean.openingTime,clean.closingTime,clean.clinicVisit,clean.homeCollection,clean.acceptingBookings,id]);
        await event(db,req.user,'health_provider',id,'settings_updated');
    });
    respond(res,settingsOf(await clinic(req)));
}));
