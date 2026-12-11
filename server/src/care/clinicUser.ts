import { Router } from 'express';
import pool from '../config/db.js';
import { CareError, download, endpoint, event, integer, page, respond, transaction } from './core.js';

/** Released medical reports for the signed-in patient. Drafts are never visible here. */
export const userClinicReports = Router();
const columns = `r.id,r.reference,r.version,r.released_at,r.file_name,r.file_mime,b.id AS booking_id,lb.booking_code,b.patient_name,b.package_name,b.provider_name,b.appointment_date::text AS appointment_date`;
const from = 'FROM care_clinic_reports r JOIN care_health_bookings b ON b.id=r.booking_id JOIN user_service_bookings lb ON lb.id=b.booking_id';
userClinicReports.get('/',endpoint(async(req,res)=>{
    const p = page(req);
    const {rows} = await pool.query(`SELECT ${columns} ${from} WHERE r.user_id=$1 AND r.status='released' ORDER BY r.released_at DESC LIMIT ${p.limit+1} OFFSET ${p.offset}`,[req.user.id]);
    respond(res,{ items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));
userClinicReports.get('/:id/file',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Report ID');
    const {rows} = await pool.query("SELECT file_name,file_mime,file_content FROM care_clinic_reports WHERE id=$1 AND user_id=$2 AND status='released'",[id,req.user.id]);
    if (!rows[0]) throw new CareError(404,'Report not found.');
    await transaction(db=>event(db,req.user,'clinic_report',id,'accessed'));
    download(res,rows[0].file_mime,rows[0].file_name,rows[0].file_content,req.query.download !== '1');
}));
