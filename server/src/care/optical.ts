import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import type { Principal } from '../middleware/authMiddleware.js';
import { CareError, choice, download, endpoint, event, flag, input, integer, limited, page, respond, scopedAdminId, text, transaction } from './core.js';
import type { CareRequest } from './core.js';
import { removalRoutes } from './lifecycle.js';
import { documentTable, makePdf } from './pdf.js';
import { partnerBrowse } from './partners.js';
import {
    addressRule, lensFields, lensRules, lensTypes, opticalOrderRules, opticalStatuses, opticalTransitions, prescriptionFields, statusLabel,
} from './partnerRules.js';
import type { OpticalStatus } from './partnerRules.js';
import { asset } from './uploadValidation.js';
import { FieldError, checkFields, dateRange, intRule, oneOf, phoneRule, pinRule } from './validationRules.js';

const money = (paise: number | string | null) => paise == null ? null : (Number(paise) / 100).toFixed(2);
const lensColumns = `l.id,l.partner_id,p.name AS partner_name,p.city AS partner_city,l.name,l.lens_type,l.brand,l.manufacturer,l.material,l.coating,l.specification,l.actual_paise,
    l.offer_paise,l.quantity,l.description,l.requires_prescription,l.active,l.created_at,l.updated_at,(l.image_file IS NOT NULL) AS has_image`;
const lensFrom = 'FROM care_lenses l JOIN care_partners p ON p.id=l.partner_id AND p.archived_at IS NULL';
const presentLens = (row: Record<string,unknown>) => {
    const { actual_paise,offer_paise,...rest } = row as Record<string,unknown> & { actual_paise:number; offer_paise:number };
    return { ...rest, actual_price:money(actual_paise), offer_price:money(offer_paise) };
};

/* ================================================================== management */
export const opticalAdmin = Router();
export const lenses = Router();
opticalAdmin.use('/lenses',lenses);

lenses.get('/',endpoint(async(req,res)=>{
    const p = page(req);
    const partner = req.query.partner ? integer(req.query.partner,'Partner',1,2147483647,'partner') : null;
    const type = choice(req.query.type ?? '',['',...lensTypes],'Lens type','type');
    const availability = choice(req.query.availability ?? '',['','in_stock','out_of_stock'],'Availability','availability');
    const status = choice(req.query.status ?? '',['','active','inactive'],'Status','status');
    const {rows} = await pool.query(`SELECT ${lensColumns} ${lensFrom} WHERE l.archived_at IS NULL AND ($1::integer IS NULL OR p.operator_id=$1)
        AND (l.name ILIKE $2 OR l.brand ILIKE $2 OR l.material ILIKE $2) AND ($3::integer IS NULL OR l.partner_id=$3) AND ($4='' OR l.lens_type=$4)
        AND ($5='' OR ($5='in_stock' AND l.quantity>0) OR ($5='out_of_stock' AND l.quantity=0))
        AND ($6='' OR ($6='active' AND l.active) OR ($6='inactive' AND NOT l.active)) ORDER BY l.id DESC LIMIT $7 OFFSET $8`,
        [scopedAdminId(req.user),p.search,partner,type,availability,status,p.limit+1,p.offset]);
    respond(res,{ items:rows.slice(0,p.limit).map(presentLens), hasMore:rows.length>p.limit });
}));

async function ownLens(db: PoolClient | typeof pool, id: number, admin: number | null, lock = false) {
    const {rows} = await db.query(`SELECT ${lensColumns} ${lensFrom} WHERE l.id=$1 AND l.archived_at IS NULL AND ($2::integer IS NULL OR p.operator_id=$2)${lock?' FOR UPDATE OF l':''}`,[id,admin]);
    if (!rows[0]) throw new CareError(404,'Lens not found.');
    return rows[0];
}
lenses.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const row = await ownLens(pool,id,scopedAdminId(req.user));
    const {rows} = await pool.query('SELECT count(*)::integer AS orders FROM care_optical_orders WHERE lens_id=$1',[id]);
    respond(res,{ ...presentLens(row), ...rows[0] });
}));

const saveLens = (editing: boolean) => endpoint(async(req,res)=>{
    const fields = input(req.body);
    const id = editing ? integer(req.params.id,'Lens ID') : null;
    const clean = lensFields(fields);
    const image = Object.hasOwn(fields,'lensImage') && fields.lensImage != null ? await asset('lensImage',fields.lensImage) : null;
    const values = [clean.name,clean.lensType,clean.brand,clean.manufacturer,clean.material,clean.coating,clean.specification,clean.actual,clean.offer,clean.quantity,
        clean.description,clean.requiresPrescription];
    const result = await transaction(async db=>{
        if (id) {
            await ownLens(db,id,scopedAdminId(req.user),true);
            await db.query(`UPDATE care_lenses SET name=$1,lens_type=$2,brand=$3,manufacturer=$4,material=$5,coating=$6,specification=$7,actual_paise=$8,offer_paise=$9,quantity=$10,
                description=$11,requires_prescription=$12,image_mime=COALESCE($13,image_mime),image_file=COALESCE($14,image_file),updated_at=now() WHERE id=$15`,
                [...values,image?.mime??null,image?.content??null,id]);
            await event(db,req.user,'lens',id,'updated');
            return id;
        }
        const partnerId = checkFields({ partnerId:intRule('Optical partner',1) },fields).partnerId;
        const partner = await db.query(`SELECT id FROM care_partners WHERE id=$1 AND service='optical' AND archived_at IS NULL AND ($2::integer IS NULL OR operator_id=$2) FOR SHARE`,[partnerId,scopedAdminId(req.user)]);
        if (!partner.rowCount) throw new FieldError({ partnerId:'Select one of your optical partners.' },404);
        const {rows} = await db.query(`INSERT INTO care_lenses(name,lens_type,brand,manufacturer,material,coating,specification,actual_paise,offer_paise,quantity,description,
            requires_prescription,image_mime,image_file,partner_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,[...values,image?.mime??null,image?.content??null,partnerId]);
        await event(db,req.user,'lens',rows[0].id,'created');
        return rows[0].id as number;
    });
    respond(res,{ id:result },editing?200:201);
});
lenses.post('/',saveLens(false));
lenses.put('/:id',saveLens(true));
lenses.post('/:id/status',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const active = flag(input(req.body).active,'Lens status');
    await transaction(async db=>{
        await ownLens(db,id,scopedAdminId(req.user),true);
        await db.query('UPDATE care_lenses SET active=$1,updated_at=now() WHERE id=$2',[active,id]);
        await event(db,req.user,'lens',id,active?'activated':'deactivated');
    });
    respond(res,{ id, active });
}));
lenses.post('/:id/availability',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const quantity = checkFields({ quantity:intRule('Available quantity',0,1000000) },input(req.body)).quantity;
    await transaction(async db=>{
        await ownLens(db,id,scopedAdminId(req.user),true);
        await db.query('UPDATE care_lenses SET quantity=$1,updated_at=now() WHERE id=$2',[quantity,id]);
        await event(db,req.user,'lens',id,'availability_updated');
    });
    respond(res,{ id, quantity });
}));
lenses.post('/:id/price',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const price = checkFields({ actual:lensRules.actual, offer:lensRules.offer },input(req.body));
    if (price.offer > price.actual) throw new FieldError({ offer:'Offer price cannot exceed the actual price.' });
    await transaction(async db=>{
        await ownLens(db,id,scopedAdminId(req.user),true);
        await db.query('UPDATE care_lenses SET actual_paise=$1,offer_paise=$2,updated_at=now() WHERE id=$3',[price.actual,price.offer,id]);
        await event(db,req.user,'lens',id,'price_updated');
    });
    respond(res,{ id });
}));
lenses.get('/:id/image',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const {rows} = await pool.query(`SELECT l.image_mime,l.image_file ${lensFrom} WHERE l.id=$1 AND ($2::integer IS NULL OR p.operator_id=$2) AND l.archived_at IS NULL`,[id,scopedAdminId(req.user)]);
    if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
    download(res,rows[0].image_mime,'lens-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
}));
removalRoutes(lenses,'lens','/:id',req=>({ id:integer(req.params.id,'Lens ID'), extra:null }));

/* ---------------------------------------------------------------------- orders */
const orderColumns = `o.id,o.reference,o.patient_name,o.contact,o.partner_id,o.partner_name,o.partner_city,o.lens_id,o.lens_name,o.lens_type,o.lens_brand,o.lens_specification,o.quantity,
    o.unit_paise,o.total_paise,o.requires_prescription,o.prescription,(o.prescription_file IS NOT NULL) AS has_prescription_file,o.rx_verified_at,o.fulfilment,o.address,o.pin,o.status,
    o.created_at,o.updated_at,o.confirmed_at,o.processing_at,o.ready_at,o.completed_at,o.cancelled_at,u.name AS user_name`;
const orderFrom = 'FROM care_optical_orders o JOIN platform_users u ON u.id=o.user_id JOIN care_partners p ON p.id=o.partner_id';
const presentOrder = (row: Record<string,unknown>) => {
    const { unit_paise,total_paise,...rest } = row as Record<string,unknown> & { unit_paise:number; total_paise:string };
    return { ...rest, unit_price:money(unit_paise), total_amount:money(total_paise),
        prescription_status:!rest.requires_prescription ? 'Not required' : rest.rx_verified_at ? 'Verified' : 'Awaiting verification' };
};

function orderFilters(req: CareRequest, values: unknown[]) {
    const where: string[] = [];
    const add = (sql: string, value: unknown) => { values.push(value); where.push(sql.replaceAll('?','$'+values.length)); };
    const q = text(req.query.q,'Search',100,true,'q');
    const partner = req.query.partner ? integer(req.query.partner,'Partner',1,2147483647,'partner') : null;
    const type = choice(req.query.type ?? '',['',...lensTypes],'Lens type','type');
    const status = choice(req.query.status ?? '',['',...opticalStatuses],'Status','status');
    const scope = choice(req.query.scope ?? '',['','open','history'],'Scope','scope');
    const range = dateRange(req.query.from,req.query.to);
    if (q) add('(o.reference ILIKE ? OR u.name ILIKE ? OR o.patient_name ILIKE ? OR o.lens_name ILIKE ?)','%'+q+'%');
    if (partner) add('o.partner_id=?',partner);
    if (type) add('o.lens_type=?',type);
    if (status) add('o.status=?',status);
    if (scope === 'open') where.push("o.status NOT IN ('completed','cancelled')");
    if (scope === 'history') where.push("o.status IN ('completed','cancelled')");
    if (range.start) add("(o.created_at AT TIME ZONE 'Asia/Kolkata')::date>=?::date",range.start);
    if (range.end) add("(o.created_at AT TIME ZONE 'Asia/Kolkata')::date<=?::date",range.end);
    return where.length ? ' AND ' + where.join(' AND ') : '';
}

const orders = Router();
opticalAdmin.use('/orders',orders);

async function listOrders(req: CareRequest, paged: boolean) {
    const values: unknown[] = [scopedAdminId(req.user)];
    const where = orderFilters(req,values);
    const p = paged ? page(req) : { limit:5000, offset:0 };
    values.push(p.limit+1,p.offset);
    const {rows} = await pool.query(`SELECT ${orderColumns.replace('o.prescription,','')} ${orderFrom} WHERE ($1::integer IS NULL OR p.operator_id=$1)${where}
        ORDER BY o.id DESC LIMIT $${values.length-1} OFFSET $${values.length}`,values);
    return { rows, p };
}
orders.get('/',endpoint(async(req,res)=>{
    const { rows,p } = await listOrders(req,true);
    respond(res,{ items:rows.slice(0,p.limit).map(presentOrder), hasMore:rows.length>p.limit });
}));
orders.get('/export/:format',limited(10,60000),endpoint(async(req,res)=>{
    const format = choice(req.params.format,['xlsx','pdf'],'Format');
    const { rows } = await listOrders(req,false);
    const items = rows.map(presentOrder) as unknown as Array<Record<string,any>>;
    // Prescription values and files are never exported.
    const head = ['Order ID','User','Optical partner','Lens','Lens type','Quantity','Amount (INR)','Prescription','Ordered on','Completed on','Status'];
    const cells = items.map(o=>[o.reference,o.user_name,o.partner_name,o.lens_name,o.lens_type,o.quantity,o.total_amount,o.prescription_status,
        new Date(o.created_at).toISOString().slice(0,10),o.completed_at?new Date(o.completed_at).toISOString().slice(0,10):'',statusLabel(o.status)].map(String));
    if (format === 'xlsx') {
        const data = await writeXlsx([{ sheet:'Optical orders', data:[head,...cells] }]).toBuffer();
        download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ZoroCare-optical-orders.xlsx',data);
        return;
    }
    const data = await makePdf('Optical order report',doc=>{
        doc.fontSize(9).text('Order values are quoted at order time; payment settlement is not part of this report.').moveDown();
        documentTable(doc,['Order ID','Partner','Lens','Qty','Amount (INR)','Status'],cells.map(c=>[c[0],c[2],c[3],c[5],c[6],c[10]]),[85,110,120,30,85,77]);
    });
    download(res,'application/pdf','ZoroCare-optical-orders.pdf',data);
}));

async function adminOrder(db: PoolClient | typeof pool, id: number, admin: number | null, lock = false) {
    const {rows} = await db.query(`SELECT o.* ${orderFrom} WHERE o.id=$1 AND ($2::integer IS NULL OR p.operator_id=$2)${lock?' FOR UPDATE OF o':''}`,[id,admin]);
    if (!rows[0]) throw new CareError(404,'Optical order not found.');
    return rows[0];
}
orders.get('/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Order ID');
    await adminOrder(pool,id,scopedAdminId(req.user));
    const {rows} = await pool.query(`SELECT ${orderColumns} ${orderFrom} WHERE o.id=$1`,[id]);
    respond(res,presentOrder(rows[0]));
}));
orders.get('/:id/prescription',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Order ID');
    const row = await adminOrder(pool,id,scopedAdminId(req.user));
    if (!row.prescription_file) throw new CareError(404,'No prescription document was uploaded.');
    await transaction(db=>event(db,req.user,'optical_order',id,'prescription_accessed'));
    const extension = row.prescription_mime === 'application/pdf' ? 'pdf' : row.prescription_mime === 'image/png' ? 'png' : 'jpg';
    download(res,row.prescription_mime,'prescription-'+id+'.'+extension,row.prescription_file);
}));
orders.post('/:id/verify-prescription',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Order ID');
    await transaction(async db=>{
        const row = await adminOrder(db,id,scopedAdminId(req.user),true);
        if (!row.requires_prescription) throw new CareError(409,'This order does not require a prescription.');
        if (row.status === 'completed' || row.status === 'cancelled') throw new CareError(409,'This order is closed.');
        if (row.rx_verified_at) throw new CareError(409,'The prescription is already verified.');
        await db.query('UPDATE care_optical_orders SET rx_verified_at=now(),updated_at=now() WHERE id=$1',[id]);
        await event(db,req.user,'optical_order',id,'prescription_verified');
    });
    respond(res,{ id });
}));

export async function moveOrder(db: PoolClient, who: Principal, id: number, status: OpticalStatus, owner?: number) {
    const {rows} = owner === undefined
        ? await db.query(`SELECT o.* ${orderFrom} WHERE o.id=$1 AND ($2::integer IS NULL OR p.operator_id=$2) FOR UPDATE OF o`,[id,scopedAdminId(who)])
        : await db.query('SELECT o.* FROM care_optical_orders o WHERE o.id=$1 AND o.user_id=$2 FOR UPDATE',[id,owner]);
    const order = rows[0];
    if (!order) throw new CareError(404,'Optical order not found.');
    if (!opticalTransitions[order.status as OpticalStatus].includes(status)) {
        throw new CareError(409,'This order cannot move from '+statusLabel(order.status)+' to '+statusLabel(status)+'.');
    }
    if (owner !== undefined && !(status === 'cancelled' && ['pending','confirmed'].includes(order.status))) {
        throw new CareError(403,'You can cancel your order only before it is processed.');
    }
    if (status === 'confirmed') {
        const partner = await db.query('SELECT 1 FROM care_partners WHERE id=$1 AND active AND verified_at IS NOT NULL AND archived_at IS NULL',[order.partner_id]);
        if (!partner.rowCount) throw new CareError(409,'This optical partner is no longer active.');
    }
    if (status === 'processing' && order.requires_prescription && !order.rx_verified_at) {
        throw new CareError(409,'Verify the prescription before processing this order.');
    }
    if (status === 'cancelled') await db.query('UPDATE care_lenses SET quantity=quantity+$1,updated_at=now() WHERE id=$2',[order.quantity,order.lens_id]);
    await db.query(`UPDATE care_optical_orders SET status=$1,updated_at=now(),confirmed_at=CASE WHEN $1='confirmed' THEN now() ELSE confirmed_at END,
        processing_at=CASE WHEN $1='processing' THEN now() ELSE processing_at END,ready_at=CASE WHEN $1='ready' THEN now() ELSE ready_at END,
        completed_at=CASE WHEN $1='completed' THEN now() ELSE completed_at END,cancelled_at=CASE WHEN $1='cancelled' THEN now() ELSE cancelled_at END WHERE id=$2`,[status,id]);
    await event(db,who,'optical_order',id,status);
}
orders.post('/:id/status',limited(120,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Order ID');
    const status = oneOf(opticalStatuses,'Order status')(input(req.body).status);
    await transaction(db=>moveOrder(db,req.user,id,status));
    respond(res,{ id, status });
}));

/* =================================================================== user side */
export const opticalUser = Router();
partnerBrowse(opticalUser,'optical');
opticalUser.get('/options',endpoint(async(req,res)=>{
    const [dependents,profile] = await Promise.all([
        pool.query('SELECT id,name,relation FROM user_dependents WHERE user_id=$1 ORDER BY name',[req.user.id]),
        pool.query('SELECT name,phone,pincode,location FROM platform_users WHERE id=$1',[req.user.id]),
    ]);
    respond(res,{ dependents:dependents.rows, profile:profile.rows[0], lensTypes });
}));

const orderable = `${lensFrom} AND p.service='optical' AND p.active AND p.verified_at IS NOT NULL WHERE l.archived_at IS NULL AND l.active`;
const userLens = (row: Record<string,unknown>) => {
    const quantity = Number(row.quantity);
    const { quantity:_hidden,...rest } = presentLens(row) as Record<string,unknown>;
    void _hidden;
    return { ...rest, in_stock:quantity>0, quantity_available:Math.min(quantity,20) };
};
opticalUser.get('/lenses',endpoint(async(req,res)=>{
    const q = '%'+text(req.query.q,'Search',100,true,'q')+'%';
    const partner = req.query.partner ? integer(req.query.partner,'Partner',1,2147483647,'partner') : null;
    const type = choice(req.query.type ?? '',['',...lensTypes],'Lens type','type');
    const {rows} = await pool.query(`SELECT ${lensColumns} ${orderable} AND l.quantity>0 AND (l.name ILIKE $1 OR l.brand ILIKE $1 OR l.material ILIKE $1)
        AND ($2::integer IS NULL OR l.partner_id=$2) AND ($3='' OR l.lens_type=$3) ORDER BY l.name,l.id LIMIT 100`,[q,partner,type]);
    respond(res,{ items:rows.map(userLens) });
}));
opticalUser.get('/lenses/:id',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const {rows} = await pool.query(`SELECT ${lensColumns} ${orderable} AND l.id=$1`,[id]);
    if (!rows[0]) throw new CareError(404,'This lens is not available.');
    respond(res,userLens(rows[0]));
}));
opticalUser.get('/lenses/:id/image',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Lens ID');
    const {rows} = await pool.query(`SELECT l.image_mime,l.image_file ${orderable} AND l.id=$1`,[id]);
    if (!rows[0]?.image_file) throw new CareError(404,'No image is available.');
    download(res,rows[0].image_mime,'lens-'+id+'.'+String(rows[0].image_mime).split('/')[1].replace('jpeg','jpg'),rows[0].image_file,true);
}));

async function ownOrder(user: number, id: number) {
    const {rows} = await pool.query(`SELECT ${orderColumns.replace(',u.name AS user_name','')} FROM care_optical_orders o WHERE o.id=$1 AND o.user_id=$2`,[id,user]);
    if (!rows[0]) throw new CareError(404,'Order not found.');
    return presentOrder(rows[0]);
}

opticalUser.post('/orders',limited(Number(process.env.CARE_BOOKING_RATE_LIMIT) || 12,60000),endpoint(async(req,res)=>{
    const body = input(req.body);
    const fields = checkFields({ ...opticalOrderRules, contact:phoneRule, dependentId:(value: unknown)=>value==null||value===''?null:intRule('Patient',1)(value) },body);
    const home = fields.fulfilment === 'delivery' ? checkFields({ address:addressRule, pin:pinRule },{ address:body.address, pin:body.pin }) : null;
    const values = prescriptionFields(body.prescription);
    const file = body.prescriptionFile != null ? await asset('prescription',body.prescriptionFile) : null;
    const id = await transaction(async db=>{
        const existing = await db.query('SELECT id FROM care_optical_orders WHERE user_id=$1 AND request_key=$2',[req.user.id,fields.requestKey]);
        if (existing.rows[0]) return existing.rows[0].id as number;
        const {rows:found} = await db.query(`SELECT l.*,p.name AS partner_name,p.city AS partner_city ${orderable} AND l.id=$1 FOR UPDATE OF l`,[fields.lensId]);
        const lens = found[0];
        if (!lens) throw new FieldError({ lensId:'This lens is not available.' },404);
        if (lens.requires_prescription && !values && !file) {
            throw new FieldError({ prescription:'Enter your prescription values or upload the prescription document.' });
        }
        const claimed = await db.query('UPDATE care_lenses SET quantity=quantity-$1,updated_at=now() WHERE id=$2 AND quantity>=$1 RETURNING quantity',[fields.quantity,lens.id]);
        if (!claimed.rowCount) throw new FieldError({ quantity:lens.quantity>0?'Only '+lens.quantity+' available.':'This lens is out of stock.' },409);
        const {rows:me} = await db.query('SELECT name FROM platform_users WHERE id=$1',[req.user.id]);
        let patient = me[0].name as string;
        let dependent: number | null = null;
        if (fields.dependentId) {
            const {rows} = await db.query('SELECT id,name FROM user_dependents WHERE id=$1 AND user_id=$2',[fields.dependentId,req.user.id]);
            if (!rows[0]) throw new FieldError({ dependentId:'Select one of your dependents.' },404);
            patient = rows[0].name; dependent = rows[0].id;
        }
        const keep = lens.requires_prescription;
        for (let attempt = 0; attempt < 5; attempt++) {
            const reference = 'OPT-'+randomBytes(5).toString('hex').toUpperCase();
            const inserted = await db.query(`INSERT INTO care_optical_orders(reference,request_key,user_id,dependent_id,patient_name,contact,partner_id,partner_name,partner_city,lens_id,lens_name,
                lens_type,lens_brand,lens_specification,quantity,unit_paise,total_paise,requires_prescription,prescription,prescription_mime,prescription_file,fulfilment,address,pin)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20,$21,$22,$23,$24) ON CONFLICT (reference) DO NOTHING RETURNING id`,
                [reference,fields.requestKey,req.user.id,dependent,patient,fields.contact,lens.partner_id,lens.partner_name,lens.partner_city,lens.id,lens.name,lens.lens_type,lens.brand,
                    lens.specification,fields.quantity,lens.offer_paise,lens.offer_paise*fields.quantity,keep,keep&&values?JSON.stringify(values):null,keep&&file?file.mime:null,
                    keep&&file?file.content:null,fields.fulfilment,home?.address??null,home?.pin??null]);
            if (inserted.rows[0]) {
                await event(db,req.user,'optical_order',inserted.rows[0].id,'created');
                return inserted.rows[0].id as number;
            }
        }
        throw new CareError(500,'Unable to complete the operation.');
    });
    respond(res,await ownOrder(req.user.id,id),201);
}));
opticalUser.get('/orders',endpoint(async(req,res)=>{
    const p = page(req);
    const {rows} = await pool.query('SELECT id FROM care_optical_orders WHERE user_id=$1 ORDER BY id DESC LIMIT $2 OFFSET $3',[req.user.id,p.limit+1,p.offset]);
    const items = await Promise.all(rows.slice(0,p.limit).map((row: {id:number})=>ownOrder(req.user.id,row.id)));
    respond(res,{ items, hasMore:rows.length>p.limit });
}));
opticalUser.get('/orders/:id',endpoint(async(req,res)=>respond(res,await ownOrder(req.user.id,integer(req.params.id,'Order ID')))));
opticalUser.get('/orders/:id/prescription',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Order ID');
    const {rows} = await pool.query('SELECT prescription_mime,prescription_file FROM care_optical_orders WHERE id=$1 AND user_id=$2',[id,req.user.id]);
    if (!rows[0]?.prescription_file) throw new CareError(404,'No prescription document was uploaded.');
    const extension = rows[0].prescription_mime === 'application/pdf' ? 'pdf' : rows[0].prescription_mime === 'image/png' ? 'png' : 'jpg';
    download(res,rows[0].prescription_mime,'prescription-'+id+'.'+extension,rows[0].prescription_file);
}));
opticalUser.post('/orders/:id/cancel',limited(30,60000),endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Order ID');
    await transaction(db=>moveOrder(db,req.user,id,'cancelled',req.user.id));
    respond(res,await ownOrder(req.user.id,id));
}));
