import { FieldError, checkFields, dateRange, medicineRules, prescriptionRules } from './validationRules.js';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { Principal } from '../middleware/authMiddleware.js';
import { explicitPrivilege } from './access.js';
import { CareError, download, endpoint, event, input, integer, page, respond, transaction } from './core.js';
import { documentTable, makePdf } from './pdf.js';

interface Medicine {
    name: string; strength: string; dosage: string; frequency: string;
    duration: string; route: string; instructions: string;
}
interface Draft { assessment: string; notes: string; advice: string; followUp: string; medicines: Medicine[] }
type Prescriber={name:string;specialty:string;registration:string};
interface Printable {
    reference: string; consultation_reference: string; requested_at: Date; submitted_at: Date | null;
    patient_name: string; patient_age: number | null; patient_gender: string | null;
    doctor: Prescriber; signature?: Buffer;
}

function draft(value: unknown, issuing: boolean): Draft {
    const f=input(value);
    if(!Array.isArray(f.medicines)||f.medicines.length>30) throw new FieldError({medicines:'Include at most 30 medicine entries.'});
    const errors:Record<string,string>={};
    function collect<T>(operation:()=>T) {
        try {return operation();}
        catch(error) {
            if(!(error instanceof FieldError))throw error;
            Object.assign(errors,error.fields);
            return undefined;
        }
    }
    const assessment=collect(()=>checkFields(prescriptionRules(issuing),f));
    const medicines=f.medicines.map((row,i)=>collect(()=>{
        if(!row||typeof row!=='object'||Array.isArray(row))throw new FieldError({['medicines.'+i+'.name']:'Enter a valid medicine row.'});
        return checkFields(medicineRules(issuing),row as Record<string,unknown>,'medicines.'+i+'.');
    }));
    if(!assessment||Object.keys(errors).length)throw new FieldError(errors);
    return {...assessment,medicines:medicines.filter((row):row is Medicine=>!!row)};

}

export function prescriptionPdf(record: Printable, plan: Draft) {
    return makePdf(record.submitted_at?'Prescription':'Prescription review preview',doc=>{
        doc.fontSize(11).text(record.doctor.name).text(record.doctor.specialty).text('Registration: '+record.doctor.registration).moveDown();
        if(record.submitted_at) doc.text('Prescription: '+record.reference).text('Issued: '+record.submitted_at.toISOString().slice(0,10));
        else doc.fillColor('#5301ab').text('Draft for clinician review').fillColor('#241530');
        doc.text('Consultation: '+record.consultation_reference).text('Consultation date: '+record.requested_at.toISOString().slice(0,10)).moveDown();
        doc.text('Patient: '+record.patient_name);
        if(record.patient_age!=null || record.patient_gender) {
            doc.text([record.patient_age!=null?'Age '+record.patient_age:'',record.patient_gender??''].filter(Boolean).join('  |  '));
        }
        doc.moveDown().fontSize(12).text('Clinical assessment').fontSize(10).text(plan.assessment).moveDown();
        if(plan.medicines.length) documentTable(doc,['Medicine','Strength','Dose','Frequency','Duration','Route','Instructions'],
            plan.medicines.map(m=>[m.name,m.strength,m.dosage,m.frequency,m.duration,m.route,m.instructions]),[95,53,54,62,59,59,125]);
        if(plan.advice) doc.fontSize(12).text('Advice').fontSize(10).text(plan.advice).moveDown();
        if(plan.followUp) doc.fontSize(12).text('Follow-up').fontSize(10).text(plan.followUp).moveDown();
        if(doc.y>670) doc.addPage();
        if(record.submitted_at && record.signature) {
            doc.image(record.signature,{fit:[110,48]});
            doc.fontSize(8).text('Clinician signature image').moveDown(0.5);
        }
        doc.fontSize(10).text(record.doctor.name).text(record.doctor.specialty+' | '+record.doctor.registration);
    });
}

async function assigned(db: PoolClient,id:number,doctor:number) {
    const {rows}=await db.query(`SELECT c.id,c.reference AS consultation_reference,c.patient_name,c.patient_age,c.patient_gender,c.requested_at,
        d.name,d.specialty,d.registration,f.mime AS signature_mime,f.content AS signature
        FROM care_consultations c JOIN care_doctors d ON d.id=c.doctor_id
        JOIN care_doctor_files f ON f.doctor_id=d.id AND f.kind='signature'
        WHERE c.id=$1 AND c.doctor_id=$2 AND c.status='completed' AND d.active AND d.verified_at IS NOT NULL FOR UPDATE OF c`,[id,doctor]);
    if(!rows[0]) throw new CareError(404,'A completed assigned consultation was not found.');
    return rows[0];
}

function printable(row: Record<string,unknown>): Printable {
    return { reference:String(row.reference),consultation_reference:String(row.consultation_reference),
        requested_at:row.requested_at as Date,submitted_at:row.submitted_at as Date|null,
        patient_name:String(row.patient_name),patient_age:row.patient_age as number|null,patient_gender:row.patient_gender as string|null,
        doctor:row.doctor_snapshot as Prescriber ?? {name:String(row.name),specialty:String(row.specialty),registration:String(row.registration)},
        signature:row.submitted_at ? row.signature as Buffer:undefined };
}

function scope(who:Principal) {
    if(who.kind==='doctor') return 'c.doctor_id=$1';
    if(who.kind==='user') return 'c.user_id=$1 AND r.submitted_at IS NOT NULL';
    if(who.kind==='admin') return 'd.operator_id=$1 AND r.submitted_at IS NOT NULL';
    return '$1::integer IS NOT NULL AND r.submitted_at IS NOT NULL';
}

async function visible(who:Principal,id:number) {
    if((who.kind==='admin'||who.kind==='superadmin') && !await explicitPrivilege(who,'clinicalAccess')) {
        throw new CareError(403,'Clinical record access is required.');
    }
    const {rows}=await pool.query(`SELECT r.*, c.reference AS consultation_reference,c.requested_at,c.patient_name,c.patient_age,c.patient_gender,
        d.name,d.specialty,d.registration FROM care_prescriptions r JOIN care_consultations c ON c.id=r.consultation_id
        JOIN care_doctors d ON d.id=c.doctor_id WHERE `+scope(who)+' AND c.id=$2',[who.id,id]);
    if(!rows[0]) throw new CareError(404,'Prescription not found.');
    const items=await pool.query('SELECT name,strength,dosage,frequency,duration,route,instructions FROM care_prescription_items WHERE prescription_id=$1 ORDER BY position',[rows[0].id]);
    return {record:rows[0],plan:{assessment:rows[0].assessment,notes:who.kind==='doctor'?rows[0].notes:'',
        advice:rows[0].advice,followUp:rows[0].follow_up,medicines:items.rows as Medicine[]} };
}

export const prescriptions=Router();
prescriptions.get('/',endpoint(async(req,res)=>{
    const p=page(req);
    const admin=req.user.kind==='admin'||req.user.kind==='superadmin';
    const clinical=!admin || await explicitPrivilege(req.user,'clinicalAccess');
    const {start,end}=dateRange(req.query.start,req.query.end);
    const doctor=req.query.doctor?integer(req.query.doctor,'Doctor ID',1,2147483647,'doctor'):null;
    const {rows}=await pool.query(`SELECT r.id,r.reference,r.submitted_at,c.id AS consultation_id,c.reference AS consultation_reference,
        CASE WHEN $2 THEN c.patient_name END AS patient_name,COALESCE(r.doctor_snapshot->>'name',d.name) AS doctor_name,
        COALESCE(r.doctor_snapshot->>'specialty',c.specialty) AS specialty
        FROM care_prescriptions r JOIN care_consultations c ON c.id=r.consultation_id
        JOIN care_doctors d ON d.id=c.doctor_id WHERE `+scope(req.user)+` AND (r.reference::text ILIKE $3 OR d.name ILIKE $3 OR ($2 AND c.patient_name ILIKE $3))
        AND ($4::integer IS NULL OR c.doctor_id=$4) AND ($5::date IS NULL OR r.submitted_at >= $5)
        AND ($6::date IS NULL OR r.submitted_at < $6+interval '1 day') ORDER BY r.id DESC LIMIT $7 OFFSET $8`,
        [req.user.id,clinical,p.search,doctor,start,end,p.limit+1,p.offset]);
    respond(res,{items:rows.slice(0,p.limit),hasMore:rows.length>p.limit,clinical});
}));

prescriptions.get('/:id',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Consultation ID');
    if (req.user.kind==='doctor' && req.query.draft==='true') {
        await transaction(db=>assigned(db,id,req.user.id));
        const existing=await pool.query('SELECT 1 FROM care_prescriptions WHERE consultation_id=$1',[id]);
        if (!existing.rowCount) {respond(res,null);return;}
    }
    const {record,plan}=await visible(req.user,id);
    if(record.submitted_at) await transaction(db=>event(db,req.user,'prescription',record.id,'viewed'));
    const {signature: _signature,...summary}=printable(record);
    respond(res,{ ...summary,...plan });
}));

prescriptions.get('/:id/pdf',endpoint(async(req,res)=>{
    const {record,plan}=await visible(req.user,integer(req.params.id,'Consultation ID'));
    const pdf=await prescriptionPdf(printable(record),plan);
    if(record.submitted_at) await transaction(db=>event(db,req.user,'prescription',record.id,'pdf_accessed'));
    download(res,'application/pdf','ZoroCare-prescription.pdf',pdf,req.query.preview==='true');
}));

prescriptions.post('/:id/preview',endpoint(async(req,res)=>{
    if(req.user.kind!=='doctor') throw new CareError(403,'Only the assigned doctor can preview a draft.');
    const id=integer(req.params.id,'Consultation ID');
    const plan=draft(req.body,false);
    const row=await transaction(db=>assigned(db,id,req.user.id));
    const pdf=await prescriptionPdf(printable({...row,submitted_at:null}),plan);
    download(res,'application/pdf','ZoroCare-prescription-preview.pdf',pdf,true);
}));

prescriptions.put('/:id',endpoint(async(req,res)=>{
    if(req.user.kind!=='doctor') throw new CareError(403,'Only the assigned doctor can prescribe.');
    const id=integer(req.params.id,'Consultation ID');
    const body=input(req.body);
    const issuing=body.submit===true;
    if(issuing&&body.reviewed!==true) throw new FieldError({reviewed:'Confirm that you reviewed the prescription before submission.'});
    const plan=draft(body,issuing);
    const result=await transaction(async db=>{
        const c=await assigned(db,id,req.user.id);
        const stored=await db.query(`INSERT INTO care_prescriptions(consultation_id,assessment,notes,advice,follow_up)
            VALUES($1,$2,$3,$4,$5) ON CONFLICT(consultation_id) DO UPDATE SET assessment=excluded.assessment,
            notes=excluded.notes,advice=excluded.advice,follow_up=excluded.follow_up,updated_at=now()
            WHERE care_prescriptions.submitted_at IS NULL RETURNING id,reference`,[id,plan.assessment,plan.notes,plan.advice,plan.followUp]);
        const record=stored.rows[0];
        if(!record) throw new CareError(409,'This prescription has already been issued.');
        await db.query('DELETE FROM care_prescription_items WHERE prescription_id=$1',[record.id]);
        for(const [index,m] of plan.medicines.entries()) {
            await db.query(`INSERT INTO care_prescription_items(prescription_id,position,name,strength,dosage,frequency,duration,route,instructions)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[record.id,index+1,m.name,m.strength,m.dosage,m.frequency,m.duration,m.route,m.instructions]);
        }
        if(issuing) {
            const doctor={name:c.name,specialty:c.specialty,registration:c.registration};
            const now=new Date();
            try { await prescriptionPdf(printable({...c, ...record, submitted_at:now,doctor_snapshot:doctor}),plan); }
            catch { throw new CareError(422,'The signature could not be rendered. Ask management to replace it before issuing.'); }
            await db.query(`UPDATE care_prescriptions SET doctor_snapshot=$1,signature_mime=$2,signature=$3,submitted_at=$4 WHERE id=$5`,
                [doctor,c.signature_mime,c.signature,now,record.id]);
        }
        await event(db,req.user,'prescription',record.id,issuing?'submitted':'draft_saved');
        return {reference:record.reference,submitted:issuing};
    });
    respond(res,result);
}));
