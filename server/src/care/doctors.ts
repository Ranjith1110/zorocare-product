import { asset } from './uploadValidation.js';
import { FieldError, activationCodeRule, checkFields, doctorRules, emailRule, passwordRule } from './validationRules.js';
import { assignedOperator } from './access.js';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import { removalRoutes } from './lifecycle.js';
import { issueAccountToken } from '../middleware/authMiddleware.js';
import { CareError, choice, download, endpoint, event, flag, input, integer, limited, page, respond, scopedAdminId, transaction } from './core.js';
import { specialties } from './specialties.js';

const fileTypes = ['photo','certificate','signature'] as const;
const publicFields = 'id,name,mobile,email,specialty,registration,active,available,verified_at,created_at';
const digest = (token: string) => createHash('sha256').update(token).digest();

async function checkDoctor(db: PoolClient, id: number, admin: number | null) {
    const { rows } = await db.query(
        "SELECT id,registration,email,mobile,active, verified_at FROM care_doctors WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL FOR UPDATE",
        [id,admin]);
    if (!rows[0]) throw new CareError(404,'Doctor not found.');
    return rows[0] as { id: number; registration: string; email: string; mobile:string; active: boolean; verified_at: string | null };
}

async function ensureIdle(db: PoolClient, id: number) {
    const { rowCount } = await db.query(
        "SELECT 1 FROM care_consultations WHERE doctor_id=$1 AND status IN ('pending','accepted','in_progress')", [id]);
    if (rowCount) throw new CareError(409,'Resolve the doctor’s active consultation before changing account access.');
}

export const managementDoctors = Router();

managementDoctors.get('/',endpoint(async (req,res) => {
    const p = page(req);
    const specialty = choice(req.query.specialty??'',['',...specialties],'Specialization','specialty');
    const status = choice(req.query.status ?? '',['','active','inactive','unverified'],'Account status','status');
    const { rows } = await pool.query(
        'SELECT ' + publicFields + ",(password_hash IS NOT NULL) AS activated, " +
        '(SELECT count(*)::integer FROM care_consultations c WHERE c.doctor_id=d.id) AS consultation_count ' +
        "FROM care_doctors d WHERE ($1::integer IS NULL OR operator_id=$1) AND archived_at IS NULL " +
        "AND (name ILIKE $2 OR email ILIKE $2 OR mobile ILIKE $2 OR registration ILIKE $2 OR id::text ILIKE $2) " +
        "AND ($3='' OR specialty=$3) AND ($4='' OR ($4='active' AND active) OR ($4='inactive' AND NOT active) OR ($4='unverified' AND verified_at IS NULL)) " +
        'ORDER BY id DESC LIMIT $5 OFFSET $6',[scopedAdminId(req.user),p.search,specialty,status,p.limit+1,p.offset]);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));

managementDoctors.get('/:id',endpoint(async (req,res) => {
    const id = integer(req.params.id,'Doctor ID');
    const { rows } = await pool.query(
        'SELECT ' + publicFields + ",(password_hash IS NOT NULL) AS activated,operator_id,updated_at," +
        "(SELECT a.name FROM admins a WHERE a.id=d.operator_id) AS operator_name," +
        "(SELECT count(*)::integer FROM care_consultations c WHERE c.doctor_id=d.id) AS consultation_count," +
        "(SELECT count(*)::integer FROM care_consultations c WHERE c.doctor_id=d.id AND c.status='completed') AS completed_count," +
        "COALESCE((SELECT array_agg(f.kind ORDER BY f.kind) FROM care_doctor_files f WHERE f.doctor_id=d.id),'{}') AS files " +
        'FROM care_doctors d WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL',[id,scopedAdminId(req.user)]);
    if (!rows[0]) throw new CareError(404,'Doctor not found.');
    respond(res,rows[0]);
}));

managementDoctors.post('/',endpoint(async (req,res) => {
    const id = await saveDoctor(req.user, null, input(req.body));
    respond(res,{ id },201);
}));

managementDoctors.put('/:id',endpoint(async (req,res) => {
    const id = await saveDoctor(req.user,integer(req.params.id,'Doctor ID'),input(req.body));
    respond(res,{ id });
}));

async function saveDoctor(who: Parameters<typeof scopedAdminId>[0], id: number | null, fields: ReturnType<typeof input>) {
    if(id) {
        const owned=await pool.query('SELECT 1 FROM care_doctors WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL',[id,scopedAdminId(who)]);
        if(!owned.rowCount) throw new CareError(404,'Doctor not found.');
    }
    const doctor=checkFields(doctorRules,fields);
    const values=[doctor.name,doctor.mobile,doctor.email,doctor.specialty,doctor.registration];
    const files:({kind:typeof fileTypes[number]}&Awaited<ReturnType<typeof asset>>)[]=[];
    for (const kind of fileTypes) {
        if(id && !Object.hasOwn(fields,kind)) continue;
        files.push({kind,...await asset(kind,fields[kind])});
    }
    return transaction(async db => {
        let target = id;
        const variants=/^[6-9][0-9]{9}$/.test(doctor.mobile)?[doctor.mobile,'91'+doctor.mobile]:[doctor.mobile];
        await db.query('SELECT pg_advisory_xact_lock(hashtext($1),710342)',[doctor.mobile]);
        const duplicate=await db.query(`SELECT 1 FROM care_doctors WHERE mobile=ANY($1::text[]) AND id IS DISTINCT FROM $2
            AND NOT EXISTS (SELECT 1 FROM care_doctors edited WHERE edited.id=$2 AND edited.mobile=ANY($1::text[])) LIMIT 1`,[variants,id]);
        if(duplicate.rowCount) throw new FieldError({mobile:'This mobile number is already registered.'},409);

        if (id) {
            const old = await checkDoctor(db,id,scopedAdminId(who));
            if(variants.includes(old.mobile)) values[1]=old.mobile;
            const changedCredentials = old.registration !== doctor.registration || old.email !== values[2] ||
                files.some(file => file.kind === 'certificate');
            if (changedCredentials) await ensureIdle(db,id);
            await db.query(`UPDATE care_doctors SET name=$1,mobile=$2,email=$3,specialty=$4,registration=$5,
                verified_at=CASE WHEN $6 THEN NULL ELSE verified_at END, active=active AND NOT $6,
                available=available AND NOT $6, password_hash=CASE WHEN $6 THEN NULL ELSE password_hash END,
                session_version=session_version+CASE WHEN $6 THEN 1 ELSE 0 END,
                activation_digest=CASE WHEN $6 THEN NULL ELSE activation_digest END,updated_at=now() WHERE id=$7`,
            [...values,changedCredentials,id]);
        } else {
            const { rows } = await db.query(
                'INSERT INTO care_doctors(name,mobile,email,specialty,registration,operator_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
                [...values,await assignedOperator(db,who,fields.operatorId)]);
            target = Number(rows[0].id);
        }
        if (!target) throw new CareError(500,'Unable to save doctor.');
        for (const f of files) await db.query(
            'INSERT INTO care_doctor_files(doctor_id,kind,mime,content) VALUES($1,$2,$3,$4) ON CONFLICT(doctor_id,kind) DO UPDATE SET mime=excluded.mime,content=excluded.content',
            [target,f.kind,f.mime,f.content]);
        await event(db,who,'doctor',target,id?'updated':'onboarded');
        return target;
    });
}

managementDoctors.post('/:id/status',endpoint(async (req,res) => {
    const id = integer(req.params.id,'Doctor ID');
    const action = choice(input(req.body).action,['verify','activate','deactivate'],'Account action');
    await transaction(async db => {
        const doctor = await checkDoctor(db,id,scopedAdminId(req.user));
        if (action === 'verify') {
            await db.query('UPDATE care_doctors SET verified_at=COALESCE(verified_at,now()),updated_at=now() WHERE id=$1',[id]);
        } else if (action === 'activate') {
            if (!doctor.verified_at) throw new CareError(409,'Review and verify the medical certificate first.');
            await db.query('UPDATE care_doctors SET active=true,updated_at=now() WHERE id=$1',[id]);
        } else {
            await ensureIdle(db,id);
            await db.query('UPDATE care_doctors SET active=false,available=false,activation_digest=NULL,session_version=session_version+1,updated_at=now() WHERE id=$1',[id]);
        }
        await event(db,req.user,'doctor',id,action);
    });
    respond(res,{ id });
}));

managementDoctors.post('/:id/activation',limited(12,60000),endpoint(async (req,res) => {
    const id = integer(req.params.id,'Doctor ID');
    const code = randomBytes(32).toString('base64url');
    await transaction(async db => {
        const doctor = await checkDoctor(db,id,scopedAdminId(req.user));
        if (!doctor.active || !doctor.verified_at) throw new CareError(409,'Verify and activate the doctor before issuing an invitation.');
        const {rowCount} = await db.query(
            "UPDATE care_doctors SET activation_digest=$1,activation_expires=now()+interval '1 hour' WHERE id=$2 AND password_hash IS NULL",
            [digest(code),id]);
        if (!rowCount) throw new CareError(409,'The doctor has already set a password.');
        await event(db,req.user,'doctor',id,'invitation_issued');
    });
    respond(res,{ code, expiresInMinutes:60 });
}));

managementDoctors.get('/:id/file/:kind',endpoint(async (req,res) => {
    const kind = choice(req.params.kind,['certificate','photo'],'Document');
    const id = integer(req.params.id,'Doctor ID');
    const {rows} = await pool.query(
        'SELECT f.mime,f.content FROM care_doctor_files f JOIN care_doctors d ON d.id=f.doctor_id WHERE d.id=$1 AND f.kind=$2 AND ($3::integer IS NULL OR d.operator_id=$3)',
        [id,kind,scopedAdminId(req.user)]);
    if (!rows[0]) throw new CareError(404,'File not found.');
    if(kind==='certificate') await transaction(db=>event(db,req.user,'doctor',id,'certificate_accessed'));
    const extension = rows[0].mime === 'application/pdf' ? 'pdf' : rows[0].mime === 'image/png' ? 'png' : 'jpg';
    download(res,rows[0].mime,'doctor-'+kind+'.'+extension,rows[0].content,kind==='photo');
}));

export const doctorAuth = Router();
doctorAuth.use(limited(12,60000));
doctorAuth.post('/activate',endpoint(async (req,res) => {
    const fields = input(req.body);
    const {code,password}=checkFields({code:activationCodeRule,password:passwordRule(true)},fields);
    const hashed = await bcrypt.hash(password,12);
    await transaction(async db => {
        const {rows} = await db.query(
            'UPDATE care_doctors SET password_hash=$1, activation_digest=NULL, activation_expires=NULL,updated_at=now() ' +
            'WHERE activation_digest=$2 AND activation_expires>now() AND active AND verified_at IS NOT NULL AND password_hash IS NULL RETURNING id',
            [hashed,digest(code)]);
        if (!rows[0]) throw new FieldError({code:'The activation code is invalid or expired.'});
        await event(db,{kind:'doctor',id:rows[0].id},'doctor',rows[0].id,'password_set');
    });
    respond(res,{ activated:true });
}));

const dummyHash = bcrypt.hash(randomBytes(32).toString('hex'),12);
doctorAuth.post('/login',endpoint(async (req,res) => {
    const fields = input(req.body);
    const {password,email}=checkFields({email:emailRule,password:passwordRule(false)},fields);
    const {rows} = await pool.query(
        'SELECT id,name,email,password_hash,session_version FROM care_doctors WHERE email=$1 AND active AND verified_at IS NOT NULL',
        [email]);
    const row = rows[0];
    const valid = await bcrypt.compare(password,row?.password_hash ?? await dummyHash);
    if (!row?.password_hash || !valid) throw new CareError(401,'Invalid email or password.');
    respond(res,{ token:issueAccountToken({ kind:'doctor',id:row.id,version:row.session_version }), user:{ id:row.id,name:row.name,email:row.email } });
}));

export const ownDoctor = Router();
ownDoctor.get('/',endpoint(async (req,res) => {
    const {rows} = await pool.query('SELECT '+publicFields+' FROM care_doctors WHERE id=$1',[req.user.id]);
    respond(res,rows[0]);
}));
ownDoctor.put('/availability',endpoint(async (req,res) => {
    const available = flag(input(req.body).available,'Availability');
    await transaction(async db => {
        const result = await db.query('UPDATE care_doctors SET available=$1,updated_at=now() WHERE id=$2 AND active AND session_version=$3',
            [available,req.user.id,req.user.version]);
        if (!result.rowCount) throw new CareError(403,'Doctor account is unavailable.');
        await event(db,req.user,'doctor',req.user.id,available?'available':'unavailable');
    });
    respond(res,{ available });
}));

removalRoutes(managementDoctors,'doctor','/:id',req=>({ id:integer(req.params.id,'Doctor ID'), extra:null }));
