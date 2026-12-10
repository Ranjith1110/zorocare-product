import { Router } from 'express';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import { removalRoutes } from './lifecycle.js';
import { asset } from './uploadValidation.js';
import { assignedOperator } from './access.js';
import { CareError, choice, download, endpoint, event, flag, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { FieldError, checkField, checkFields, dateRule, oneOf } from './validationRules.js';
import { billingCycles, moneyRule, programNameRule, programServices, programServicesRule } from './healthRules.js';

const programFields = `p.id,p.service,p.name,p.services,p.price_paise,p.billing_cycle,p.active,p.version,p.created_at,p.updated_at,(p.image_file IS NOT NULL) AS has_image,
    (SELECT count(*)::integer FROM care_program_enrollments e WHERE e.program_id=p.id) AS enrollments,
    (SELECT count(*)::integer FROM care_program_enrollments e WHERE e.program_id=p.id AND e.status='active') AS active_enrollments`;

const present = (row: Record<string,unknown>) => {
    const { price_paise,...rest } = row as Record<string,unknown> & { price_paise:number };
    return { ...rest, price:(price_paise/100).toFixed(2) };
};

const serviceOf = (req: CareRequest) => choice(req.params.service,programServices,'Service','service');

export const programs = Router();

programs.get('/:service/overview',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const {rows} = await pool.query(`WITH scope AS (SELECT e.*,p.name AS current_name FROM care_program_enrollments e JOIN care_programs p ON p.id=e.program_id
            WHERE p.service=$1 AND ($2::integer IS NULL OR p.operator_id=$2))
        SELECT (SELECT count(*)::integer FROM care_programs WHERE service=$1 AND active AND archived_at IS NULL AND ($2::integer IS NULL OR operator_id=$2)) AS active_programs,
        (SELECT count(DISTINCT user_id)::integer FROM scope WHERE status='active') AS enrolled_users,
        (SELECT count(*)::integer FROM scope) AS total_enrollments,
        (SELECT count(*)::integer FROM scope WHERE status='completed') AS completed,
        (SELECT count(*)::integer FROM scope WHERE status<>'cancelled') AS countable,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('label',month,'count',n) ORDER BY ord) FROM
            (SELECT to_char(date_trunc('month',enrolled_at),'Mon') AS month,date_trunc('month',enrolled_at) AS ord,count(*)::integer AS n FROM scope
             WHERE enrolled_at>=date_trunc('month',now())-interval '5 months' GROUP BY 1,2) t),'[]') AS trend,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('label',program_name,'count',n) ORDER BY n DESC) FROM
            (SELECT program_name,count(*)::integer AS n FROM scope GROUP BY program_name ORDER BY n DESC LIMIT 5) t),'[]') AS top`,
        [service,scopedAdminId(req.user)]);
    const {completed,countable,...rest} = rows[0];
    respond(res,{ ...rest, completion_rate: countable ? Math.round(completed*100/countable) : null });
}));

function enrollmentFilters(req: CareRequest, service: string) {
    const values: unknown[] = [service,scopedAdminId(req.user)];
    const conditions = ['p.service=$1','($2::integer IS NULL OR p.operator_id=$2)'];
    const add = (sql: (n: string) => string, value: unknown) => { values.push(value); conditions.push(sql('$'+values.length)); };
    const q = text(req.query.q,'Search',100,true,'q');
    if (q) add(n=>`(u.name ILIKE ${n} OR e.program_name ILIKE ${n} OR ('ENR-'||e.id) ILIKE ${n})`,'%'+q+'%');
    if (req.query.programId) add(n=>`e.program_id=${n}`,integer(req.query.programId,'Program',1,2147483647,'programId'));
    const status = choice(req.query.status ?? '',['','active','completed','cancelled'],'Status','status');
    if (status) add(n=>`e.status=${n}`,status);
    const from = checkField('from',dateRule('start date'),req.query.from);
    const to = checkField('to',dateRule('end date'),req.query.to);
    if (from && to && from > to) throw new FieldError({ to:'End date cannot be before the start date.' });
    if (from) add(n=>`(e.enrolled_at AT TIME ZONE 'Asia/Kolkata')::date>=${n}::date`,from);
    if (to) add(n=>`(e.enrolled_at AT TIME ZONE 'Asia/Kolkata')::date<=${n}::date`,to);
    return { where:conditions.join(' AND '), values };
}

const enrollmentFrom = `FROM care_program_enrollments e JOIN care_programs p ON p.id=e.program_id JOIN platform_users u ON u.id=e.user_id`;
const enrollmentColumns = `e.id,'ENR-'||e.id AS reference,u.name AS user_name,e.program_id,e.program_name,e.service,e.organization,e.status,
    e.enrolled_at,e.starts_on::text AS starts_on,e.completed_at`;

programs.get('/:service/enrollments',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const f = enrollmentFilters(req,service);
    const p = page(req);
    const [summary,{rows}] = await Promise.all([
        pool.query(`SELECT count(*)::integer AS total,count(*) FILTER(WHERE e.status='active')::integer AS active,
            count(*) FILTER(WHERE e.status='completed')::integer AS completed,count(*) FILTER(WHERE e.status='cancelled')::integer AS cancelled
            ${enrollmentFrom} WHERE ${f.where}`,f.values),
        pool.query(`SELECT ${enrollmentColumns} ${enrollmentFrom} WHERE ${f.where} ORDER BY e.enrolled_at DESC,e.id DESC LIMIT ${p.limit+1} OFFSET ${p.offset}`,f.values),
    ]);
    respond(res,{ summary:summary.rows[0], items:rows.slice(0,p.limit), hasMore:rows.length>p.limit });
}));

programs.get('/:service/enrollments/export/xlsx',limited(10,60000),endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const f = enrollmentFilters(req,service);
    const {rows} = await pool.query(`SELECT ${enrollmentColumns} ${enrollmentFrom} WHERE ${f.where} ORDER BY e.enrolled_at DESC,e.id DESC LIMIT 5000`,f.values);
    const head = ['Reference','User','Program','Organization','Enrolled on','Start date','Completed on','Status'];
    const day = (value: unknown) => value ? new Date(value as string).toISOString().slice(0,10) : '';
    const data = await writeXlsx([{ sheet:service === 'care' ? 'Care program history' : 'Wellness program history', data:[head,
        ...rows.map((row: Record<string,unknown>)=>[row.reference,row.user_name,row.program_name,row.organization ?? '',day(row.enrolled_at),row.starts_on ?? '',day(row.completed_at),row.status].map(String))] }]).toBuffer();
    download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-'+service+'-program-history.xlsx',data);
}));

programs.get('/:service',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const p = page(req);
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const {rows} = await pool.query(`SELECT ${programFields} FROM care_programs p WHERE p.service=$1 AND ($2::integer IS NULL OR p.operator_id=$2) AND p.archived_at IS NULL
        AND (p.name ILIKE $3 OR p.services ILIKE $3) AND ($4='' OR ($4='active' AND p.active) OR ($4='inactive' AND NOT p.active))
        ORDER BY p.id DESC LIMIT $5 OFFSET $6`,[service,scopedAdminId(req.user),p.search,status,p.limit+1,p.offset]);
    respond(res,{ items:rows.slice(0,p.limit).map(present), hasMore:rows.length>p.limit });
}));

async function ownedProgram(db: typeof pool | import('pg').PoolClient, req: CareRequest, service: string, id: number, lock = false) {
    const {rows} = await db.query(`SELECT ${programFields} FROM care_programs p WHERE p.id=$1 AND p.service=$2 AND ($3::integer IS NULL OR p.operator_id=$3) AND p.archived_at IS NULL`+(lock?' FOR UPDATE OF p':''),
        [id,service,scopedAdminId(req.user)]);
    if (!rows[0]) throw new CareError(404,'Program not found.');
    return rows[0];
}

programs.get('/:service/:id',endpoint(async(req,res)=>{
    respond(res,present(await ownedProgram(pool,req,serviceOf(req),integer(req.params.id,'Program ID'))));
}));

programs.get('/:service/:id/image',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const id = integer(req.params.id,'Program ID');
    const {rows} = await pool.query('SELECT image_mime,image_file FROM care_programs WHERE id=$1 AND service=$2 AND ($3::integer IS NULL OR operator_id=$3)',[id,service,scopedAdminId(req.user)]);
    if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
    download(res,rows[0].image_mime,'program-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
}));

const saveProgram = (editing: boolean) => endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const body = input(req.body);
    const id = editing ? integer(req.params.id,'Program ID') : null;
    if (id) await ownedProgram(pool,req,service,id);
    const clean = checkFields({ name:programNameRule, services:programServicesRule, price:moneyRule('Price'), billing:oneOf(billingCycles,'Billing cycle') },
        { name:body.name, services:body.services, price:body.price, billing:body.billingCycle });
    const image = Object.hasOwn(body,'image') && body.image != null ? await asset('programImage',body.image) : null;
    const saved = await transaction(async db=>{
        if (id) {
            await ownedProgram(db,req,service,id,true);
            await db.query(`UPDATE care_programs SET name=$1,services=$2,price_paise=$3,billing_cycle=$4,image_name=COALESCE($5,image_name),
                image_mime=COALESCE($6,image_mime),image_file=COALESCE($7,image_file),version=version+1,updated_at=now() WHERE id=$8`,
                [clean.name,clean.services,clean.price,clean.billing,image?'program':null,image?.mime ?? null,image?.content ?? null,id]);
            await event(db,req.user,'care_program',id,'updated');
            return id;
        }
        const {rows} = await db.query(`INSERT INTO care_programs(service,name,services,price_paise,billing_cycle,image_name,image_mime,image_file,operator_id)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,[service,clean.name,clean.services,clean.price,clean.billing,image?'program':null,image?.mime ?? null,image?.content ?? null,
                await assignedOperator(db,req.user,body.operatorId)]);
        await event(db,req.user,'care_program',rows[0].id,'created');
        return rows[0].id as number;
    });
    respond(res,present(await ownedProgram(pool,req,service,saved)),editing?200:201);
});
programs.post('/:service',limited(60,60000),saveProgram(false));
programs.put('/:service/:id',limited(60,60000),saveProgram(true));
programs.post('/:service/:id/status',endpoint(async(req,res)=>{
    const service = serviceOf(req);
    const id = integer(req.params.id,'Program ID');
    const active = flag(input(req.body).active,'Program status');
    await transaction(async db=>{
        await ownedProgram(db,req,service,id,true);
        await db.query('UPDATE care_programs SET active=$1,updated_at=now() WHERE id=$2',[active,id]);
        await event(db,req.user,'care_program',id,active?'activated':'deactivated');
    });
    respond(res,{ id, active });
}));

removalRoutes(programs,'care_program','/:service/:id',req=>({ id:integer(req.params.id,'Program ID'), extra:serviceOf(req as CareRequest) }));
