import { FieldError, checkField, dateRange, optionalId } from './validationRules.js';
import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { Principal } from '../middleware/authMiddleware.js';
import { explicitPrivilege } from './access.js';
import { CareError, choice, endpoint, event, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { specialties } from './specialties.js';

export const consultationStatuses = ['pending','accepted','in_progress','completed','declined','cancelled','missed'] as const;
type ConsultationStatus = typeof consultationStatuses[number];
type Consultation = { id: number; user_id: number; doctor_id: number; booking_id: number; status: ConsultationStatus; mode: 'voice' | 'video' };
const fields = `c.id,c.reference,c.mode,c.status,c.specialty,c.requested_at,c.accepted_at,c.started_at,c.completed_at,
    d.name AS doctor_name,c.patient_name,c.patient_age,c.patient_gender,
    CASE WHEN r.submitted_at IS NOT NULL THEN 'generated'
        WHEN c.status='completed' THEN 'pending' ELSE 'not_generated' END AS prescription_status`;
const from = ' FROM care_consultations c JOIN care_doctors d ON d.id=c.doctor_id LEFT JOIN care_prescriptions r ON r.consultation_id=c.id';

const legacySpecialties: Record<string, string> = {
    Gynecology:'Gynecologist', Cardiology:'Cardiologist', Orthopedics:'Orthopedic Specialist',
    Dermatology:'Dermatologist', ENT:'ENT Specialist', Gastroenterology:'Gastroenterologist',
};
function bookedSpecialty(service: string,specialty: string|null) {
    if(specialty&&specialties.some(value=>value===specialty)) return specialty;
    if(specialty&&Object.hasOwn(legacySpecialties,specialty)) return legacySpecialties[specialty];
    return service==='tele-consultation'?'General Physician':null;
}

export const consultations = Router();

consultations.get('/options',endpoint(async (req,res) => {
    if (req.user.kind !== 'user') throw new CareError(403,'This service is for users.');
    const [bookings,dependents,doctors] = await Promise.all([
        pool.query(`SELECT b.id,b.booking_code,b.patient_name,b.booking_date,b.booking_time,b.service_title,b.service_id,b.speciality,b.care_dependent_id
            FROM user_service_bookings b WHERE b.user_id=$1 AND b.status='Confirmed'
            AND b.service_id IN ('tele-consultation','specialist-consult')
            AND NOT EXISTS (SELECT 1 FROM care_consultations c WHERE c.booking_id=b.id)
            ORDER BY b.id DESC LIMIT 100`,[req.user.id]),
        pool.query('SELECT id,name,relation FROM user_dependents WHERE user_id=$1 ORDER BY name',[req.user.id]),
        pool.query(`SELECT d.id,d.name,d.specialty FROM care_doctors d WHERE d.active AND d.available AND d.verified_at IS NOT NULL
            AND NOT EXISTS(SELECT 1 FROM care_consultations c WHERE c.doctor_id=d.id AND c.status IN ('pending','accepted','in_progress'))
            ORDER BY d.name LIMIT 200`),
    ]);
    respond(res,{ bookings:bookings.rows.map(({service_id,speciality,...row})=>({
        ...row,booked_specialty:bookedSpecialty(service_id,speciality),
    })),dependents:dependents.rows,doctors:doctors.rows,specialties });
}));

consultations.post('/',limited(12,60000),endpoint(async (req,res) => {
    if (req.user.kind !== 'user') throw new CareError(403,'This service is for users.');
    const user = req.user.id;
    const body = input(req.body);
    const booking = integer(body.bookingId,'Booking',1,2147483647,'bookingId');
    const dependent = checkField('dependentId',optionalId,body.dependentId);
    const requested = checkField('doctorId',optionalId,body.doctorId);
    const specialty = choice(body.specialty,specialties,'Specialization','specialty');
    const mode = choice(body.mode,['voice','video'],'Consultation type','mode');
    const result = await transaction(async db => {
        const b = (await db.query(`SELECT b.id,b.patient_name,b.service_id,b.speciality,b.care_dependent_id,u.name FROM user_service_bookings b JOIN platform_users u ON u.id=b.user_id
            WHERE b.id=$1 AND b.user_id=$2 AND b.status='Confirmed'
            AND b.service_id IN ('tele-consultation','specialist-consult') FOR UPDATE OF b`,[booking,user])).rows[0];
        if (!b) throw new FieldError({bookingId:'An eligible booking was not found.'},404);
        if (b.care_dependent_id != null && b.care_dependent_id !== dependent) throw new FieldError({dependentId:'Use the dependent selected when booking.'});
        const reserved = bookedSpecialty(b.service_id,b.speciality);
        if(reserved && reserved!==specialty) throw new FieldError({specialty:'Choose the specialization covered by the booking.'});
        const previous = (await db.query('SELECT id,reference,status FROM care_consultations WHERE booking_id=$1',[booking])).rows[0];
        if (previous) return { value:previous, created:false };
        const patient = dependent
            ? (await db.query('SELECT name,age,gender FROM user_dependents WHERE id=$1 AND user_id=$2 FOR KEY SHARE',[dependent,user])).rows[0]
            : { name:b.name,age:null,gender:null };
        const bookedName = typeof b.patient_name === 'string' ? b.patient_name.trim().toLowerCase() : '';
        if (!patient || (b.care_dependent_id == null && bookedName !== patient.name.trim().toLowerCase() && (dependent || bookedName !== 'self'))) {
            throw new FieldError({dependentId:'Select the patient from the booked consultation.'});
        }
        const doctor = (await db.query(`SELECT d.id FROM care_doctors d WHERE d.specialty=$1 AND d.active AND d.available
            AND d.verified_at IS NOT NULL AND d.password_hash IS NOT NULL AND ($2::integer IS NULL OR d.id=$2)
            AND NOT EXISTS(SELECT 1 FROM care_consultations c WHERE c.doctor_id=d.id AND c.status IN ('pending','accepted','in_progress'))
            ORDER BY d.id LIMIT 1 FOR UPDATE OF d SKIP LOCKED`,[specialty,requested])).rows[0];
        if (!doctor) throw new CareError(409,'No verified doctor in this specialization is available. Try again shortly.');
        const value = (await db.query(`INSERT INTO care_consultations
            (user_id,dependent_id,booking_id,doctor_id,patient_name,patient_age,patient_gender,specialty,mode)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id,reference,status`,
            [user,dependent,booking,doctor.id,patient.name,patient.age,patient.gender,specialty,mode])).rows[0];
        await event(db,req.user,'consultation',value.id,'pending');
        return { value, created:true };
    });
    respond(res,result.value,result.created?201:200);
}));

function visibility(who: Principal) {
    switch (who.kind) {
        case 'admin': return 'd.operator_id=$1';
        case 'doctor': return 'c.doctor_id=$1';
        case 'user': return 'c.user_id=$1';
        default: return '$1::integer IS NOT NULL';
    }
}

consultations.get('/summary',endpoint(async (req,res) => {
    const {rows} = await pool.query(`SELECT count(*)::integer AS total,
        count(*) FILTER (WHERE c.requested_at::date=current_date)::integer AS today,
        count(*) FILTER (WHERE c.status='pending')::integer AS pending,
        count(*) FILTER (WHERE c.status='accepted')::integer AS accepted,
        count(*) FILTER (WHERE c.status='in_progress')::integer AS in_progress,
        count(*) FILTER (WHERE c.status='completed')::integer AS completed,
        count(*) FILTER (WHERE r.submitted_at IS NOT NULL)::integer AS generated,
        count(*) FILTER (WHERE c.status='completed' AND r.submitted_at IS NULL)::integer AS prescription_pending` +
        from + ' WHERE ' + visibility(req.user), [req.user.id]);
    const trends = await pool.query(`SELECT c.requested_at::date::text AS day,count(*)::integer AS count` + from +
        ' WHERE ' + visibility(req.user) + " AND c.requested_at>=current_date-interval '29 days' GROUP BY c.requested_at::date ORDER BY day",[req.user.id]);
    const doctors = ['admin','superadmin'].includes(req.user.kind)
        ? (await pool.query(`SELECT count(*)::integer AS doctors,
            count(*) FILTER (WHERE active)::integer AS active_doctors,
            count(*) FILTER (WHERE active AND available AND NOT EXISTS (
                SELECT 1 FROM care_consultations c WHERE c.doctor_id=d.id AND c.status IN ('pending','accepted','in_progress')
            ))::integer AS available_doctors
            FROM care_doctors d WHERE ($1::integer IS NULL OR operator_id=$1) AND archived_at IS NULL`,[scopedAdminId(req.user)])).rows[0] : {};
    respond(res,{...rows[0], ...doctors, trends:trends.rows});
}));

async function canSeePatient(who: Principal) {
    return who.kind === 'doctor' || who.kind === 'user' || await explicitPrivilege(who,'clinicalAccess');
}

consultations.get('/',endpoint(async (req,res) => {
    const p=page(req);
    const view=await canSeePatient(req.user);
    const status=choice(req.query.status??'', ['' as const,...consultationStatuses],'Status');
    const prescription=choice(req.query.prescription??'', ['','not_generated','pending','generated'],'Prescription status');
    const mode=choice(req.query.mode??'', ['','voice','video'],'Consultation type');
    const specialty=choice(req.query.specialty??'',['',...specialties],'Specialization','specialty');
    const {start,end}=dateRange(req.query.start,req.query.end);
    const {rows}=await pool.query('SELECT * FROM (SELECT '+fields+from+' WHERE '+visibility(req.user)+`) records
        WHERE (reference::text ILIKE $2 OR doctor_name ILIKE $2 OR ($3 AND patient_name ILIKE $2))
          AND ($4='' OR status=$4) AND ($5='' OR prescription_status=$5) AND ($6='' OR mode=$6) AND ($7='' OR specialty=$7)
          AND ($8::date IS NULL OR requested_at >= $8) AND ($9::date IS NULL OR requested_at < $9 + interval '1 day')
        ORDER BY id DESC LIMIT $10 OFFSET $11`,
        [req.user.id,p.search,view,status,prescription,mode,specialty,start,end,p.limit+1,p.offset]);
    const items=rows.slice(0,p.limit).map(row => view ? row : {...row,patient_name:null,patient_age:null,patient_gender:null});
    respond(res,{items,hasMore:rows.length>p.limit});
}));

consultations.get('/:id',endpoint(async (req,res) => {
    const id=integer(req.params.id,'Consultation ID');
    const {rows}=await pool.query('SELECT '+fields+from+' WHERE '+visibility(req.user)+' AND c.id=$2',[req.user.id,id]);
    const record=rows[0];
    if (!record) throw new CareError(404,'Consultation not found.');
    const history=await pool.query("SELECT action,created_at FROM care_events WHERE entity_type='consultation' AND entity_id=$1 ORDER BY id",[id]);
    const view=await canSeePatient(req.user);
    respond(res,{...record, ...(view?{}:{patient_name:null,patient_age:null,patient_gender:null}), history:history.rows});
}));

const transitions: Record<'doctor'|'user',Partial<Record<ConsultationStatus,readonly ConsultationStatus[]>>> = {
    doctor: { pending:['accepted','declined'], accepted:['in_progress','missed'], in_progress:['completed'] },
    user: { pending:['cancelled'], accepted:['cancelled'] },
};

async function participant(who: Principal,id: number,db: PoolClient | typeof pool = pool,lock=false) {
    if (who.kind!=='doctor' && who.kind!=='user') throw new CareError(403,'Only consultation participants can do this.');
    const column=who.kind==='doctor'?'c.doctor_id':'c.user_id';
    const {rows}=await db.query<Consultation>(
        'SELECT c.id,c.user_id,c.doctor_id,c.status,c.mode,c.booking_id FROM care_consultations c WHERE c.id=$1 AND '+
        column+'=$2'+(lock?' FOR UPDATE OF c':''),[id,who.id]);
    if (!rows[0]) throw new CareError(404,'Consultation not found.');
    return rows[0];
}

consultations.put('/:id/status',endpoint(async (req,res) => {
    const id=integer(req.params.id,'Consultation ID');
    const next=choice(input(req.body).status,consultationStatuses,'Status');
    const who=req.user;
    if (who.kind!=='doctor' && who.kind!=='user') throw new CareError(403,'Only consultation participants can update status.');
    const kind=who.kind;
    await transaction(async db => {
        const item=await participant(who,id,db,true);
        if (!transitions[kind][item.status]?.includes(next)) throw new CareError(409,'This consultation cannot move to that status.');
        if (next==='accepted' || next==='in_progress') {
            const b=await db.query("SELECT 1 FROM user_service_bookings WHERE id=$1 AND status='Confirmed' FOR UPDATE",[item.booking_id]);
            if (!b.rowCount) throw new CareError(409,'The original booking is unavailable.');
        }
        await db.query(`UPDATE care_consultations SET status=$1,
            accepted_at=CASE WHEN $1='accepted' THEN now() ELSE accepted_at END,
            started_at=CASE WHEN $1='in_progress' THEN now() ELSE started_at END,
            completed_at=CASE WHEN $1='completed' THEN now() ELSE completed_at END WHERE id=$2`,[next,id]);
        if (['completed','cancelled','declined','missed'].includes(next)) {
            await db.query('DELETE FROM care_call_signals WHERE consultation_id=$1',[id]);
        }
        if (next==='cancelled') await db.query("UPDATE user_service_bookings SET status='Cancelled' WHERE id=$1",[item.booking_id]);
        await event(db,who,'consultation',id,next);
    });
    respond(res,{id,status:next});
}));

function roomSecret() {
    if (!process.env.JWT_SECRET) throw new CareError(503,'Consultation rooms are unavailable.');
    return process.env.JWT_SECRET;
}

function requireOpen(item: Consultation) {
    if (!['accepted','in_progress'].includes(item.status)) throw new CareError(409,'This consultation room is closed.');
}

function iceServers(who: Principal) {
    const urls=(process.env.CARE_STUN_URLS??'').split(',').map(s=>s.trim()).filter(s=>s.startsWith('stun:'));
    const turn=(process.env.CARE_TURN_URLS??'').split(',').map(s=>s.trim()).filter(s=>/^turns?:/.test(s));
    const secret=process.env.CARE_TURN_SECRET;
    const ice: {urls:string[];username?:string;credential?:string}[]=[];
    if (urls.length) ice.push({urls});
    if (turn.length && secret) {
        const username=Math.floor(Date.now()/1000+3600)+':'+who.kind+'-'+who.id;
        ice.push({urls:turn,username,credential:createHmac('sha1',secret).update(username).digest('base64')});
    }
    return ice;
}

consultations.post('/:id/room',limited(30,60000),endpoint(async (req,res) => {
    const item=await participant(req.user,integer(req.params.id,'Consultation ID'));
    requireOpen(item);
    const token=jwt.sign({ consultationId:item.id,kind:req.user.kind,id:req.user.id },roomSecret(),
        { algorithm:'HS256',audience:'zorocare-room',expiresIn:120 });
    const {rows}=await pool.query('SELECT COALESCE(max(id),0) AS cursor FROM care_call_signals WHERE consultation_id=$1',[item.id]);
    respond(res,{ token, mode:item.mode, iceServers:iceServers(req.user), cursor:rows[0].cursor });
}));

function authorizeRoom(req: CareRequest,id: number) {
    try {
        const token=req.get('X-Care-Room')??'';
        const claims=jwt.verify(token,roomSecret(),{algorithms:['HS256'],audience:'zorocare-room'});
        if (typeof claims==='string' || claims.consultationId!==id || claims.kind!==req.user.kind || claims.id!==req.user.id) throw new Error();
    } catch {
        throw new CareError(401,'Consultation room access expired. Rejoin the call.');
    }
}

consultations.get('/:id/signals',limited(180,60000),endpoint(async (req,res) => {
    const id=integer(req.params.id,'Consultation ID');
    authorizeRoom(req,id);
    requireOpen(await participant(req.user,id));
    const cursor=integer(req.query.after??0,'Signal cursor',0);
    const {rows}=await pool.query(`SELECT id,message FROM care_call_signals WHERE consultation_id=$1 AND sender<>$2
        AND id>$3 AND created_at > now()-interval '3 minutes' ORDER BY id LIMIT 100`,[id,req.user.kind,cursor]);
    respond(res,rows);
}));

consultations.post('/:id/signals',limited(180,60000),endpoint(async (req,res) => {
    const id=integer(req.params.id,'Consultation ID');
    authorizeRoom(req,id);
    const body=input(req.body);
    const type=choice(body.type,['hello','ready','offer','answer','candidate','leave'],'Signal');
    let signal: object = { type };
    if(type==='offer' || type==='answer') {
        text(body.sdp,'Session description',40000,false,'sdp',true);
        signal={type,sdp:body.sdp};
    }
    if(type==='candidate') {
        const c=input(body.candidate);
        signal={type,candidate:{candidate:text(c.candidate,'Candidate',1800),
            sdpMid:c.sdpMid==null?null:text(c.sdpMid,'Media ID',50),
            sdpMLineIndex:c.sdpMLineIndex==null?null:integer(c.sdpMLineIndex,'Media index',0,20)}};
    }
    await transaction(async db => {
        requireOpen(await participant(req.user,id,db,true));
        await db.query("DELETE FROM care_call_signals WHERE created_at<now()-interval '3 minutes'");
        await db.query('INSERT INTO care_call_signals(consultation_id,sender,message) VALUES($1,$2,$3)',[id,req.user.kind,signal]);
    });
    respond(res,null,201);
}));
