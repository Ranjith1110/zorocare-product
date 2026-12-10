import { FieldError, checkField, dateRange, deliveryAddressRule, optionalId, orderQuantityRule } from './validationRules.js';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import type { Principal } from '../middleware/authMiddleware.js';
import { explicitPrivilege } from './access.js';
import { CareError, choice, endpoint, event, input, integer, limited, page, pin, respond, scopedAdminId, text, transaction } from './core.js';

export const orderStatuses=['pending','confirmed','processing','ready','out_for_delivery','delivered','cancelled'] as const;
type OrderStatus=typeof orderStatuses[number];
const nextStatus: Partial<Record<OrderStatus,OrderStatus>>={
    pending:'confirmed',confirmed:'processing',processing:'ready',ready:'out_for_delivery',out_for_delivery:'delivered',
};
const cancellable: readonly OrderStatus[]=['pending','confirmed','processing','ready'];
type Order={id:number;reference:string;status:OrderStatus;store_id:number;requires_rx:boolean;prescription_id:number|null;rx_verified_at:Date|null};

function filterScope(who:Principal) {
    if(who.kind==='user') return 'o.user_id=$1';
    if(who.kind==='admin') return 's.operator_id=$1';
    return '$1::integer IS NOT NULL';
}
const join=' FROM care_orders o JOIN care_stores s ON s.id=o.store_id JOIN platform_users u ON u.id=o.user_id';
const fields=`o.id,o.reference,o.source,o.status,o.store_id,s.name AS store_name,o.total::text,o.created_at,
    u.name AS customer_name,o.requires_rx,o.rx_verified_at,o.pin,
    (SELECT count(*)::integer FROM care_order_items i WHERE i.order_id=o.id) AS medicine_count,
    (SELECT COALESCE(sum(i.quantity),0)::integer FROM care_order_items i WHERE i.order_id=o.id) AS quantity`;

export function orderFilters(req: Parameters<typeof page>[0]) {
    const p=page(req);
    const {start,end}=dateRange(req.query.start,req.query.end);
    const store=req.query.store ? integer(req.query.store,'Store ID',1,2147483647,'store'):null;
    const location=text(req.query.location,'Location',80,true,'location');
    const status=choice(req.query.status??'', ['' as const,...orderStatuses],'Status');
    const source=choice(req.query.source??'',['','zorocare'],'Source');
    const conditions=` AND ($2::integer IS NULL OR o.store_id=$2)
        AND concat_ws(' ',o.pin,s.city,s.locality) ILIKE $3 AND ($4='' OR o.status=$4)
        AND ($5='' OR o.source=$5) AND ($6::date IS NULL OR o.created_at >= $6)
        AND ($7::date IS NULL OR o.created_at < $7+interval '1 day')`;
    return {p,values:[store,'%'+location+'%',status,source,start,end],conditions};
}

export const orders=Router();
orders.get('/',endpoint(async(req,res)=>{
    const f=orderFilters(req);
    const {rows}=await pool.query('SELECT '+fields+join+' WHERE '+filterScope(req.user)+f.conditions+
        ' AND (o.reference::text ILIKE $8 OR u.name ILIKE $8 OR s.name ILIKE $8) ORDER BY o.id DESC LIMIT $9 OFFSET $10',
        [req.user.id,...f.values,f.p.search,f.p.limit+1,f.p.offset]);
    respond(res,{items:rows.slice(0,f.p.limit),hasMore:rows.length>f.p.limit});
}));

orders.post('/',limited(20,60000),endpoint(async(req,res)=>{
    if(req.user.kind!=='user') throw new CareError(403,'Only users can place an order.');
    const body=input(req.body);
    const store=integer(body.storeId,'Medical store');
    const code=pin(body.pin);
    const address=checkField('address',deliveryAddressRule,body.address);
    const key=text(body.requestKey,'Order reference',36);
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(key)) {
        throw new CareError(400,'Order reference is invalid.');
    }
    const prescription=checkField('prescriptionId',optionalId,body.prescriptionId);
    if(!Array.isArray(body.items)||body.items.length===0||body.items.length>30) throw new CareError(400,'Select between one and 30 medicines.');
    const quantities=new Map<number,number>();
    const quotedPrices=new Map<number,number>();
    for(const [index,value] of body.items.entries()) {
        const item=input(value);
        const id=integer(item.id,'Medicine');
        if(quantities.has(id)) throw new CareError(400,'Choose each medicine once.');
        quantities.set(id,checkField('items.'+index+'.quantity',orderQuantityRule,item.quantity));
        if(item.expectedUnitPrice!==undefined) quotedPrices.set(id,integer(item.expectedUnitPrice,'Quoted price'));
    }
    const result=await transaction(async db=>{
        await db.query('SELECT pg_advisory_xact_lock($1,$2)',[347711,req.user.id]);
        const previous=(await db.query('SELECT id,reference,status,total::text FROM care_orders WHERE user_id=$1 AND request_key=$2',
            [req.user.id,key])).rows[0];
        if(previous) return {record:previous,created:false};
        const active=await db.query('SELECT 1 FROM care_stores WHERE id=$1 AND pin=$2 AND active AND verified_at IS NOT NULL FOR UPDATE',[store,code]);
        if(!active.rowCount) throw new FieldError({pin:'That store is unavailable at the selected PIN code.'},409);
        const {rows}=await db.query(`SELECT id,name,strength,category,batch,price,stock,requires_rx
            FROM care_inventory WHERE id=ANY($1::integer[]) AND store_id=$2 AND active AND (expiry IS NULL OR expiry>=current_date)
            ORDER BY id FOR UPDATE`,[[...quantities.keys()],store]);
        if(rows.length!==quantities.size) throw new CareError(409,'A selected medicine is no longer available at this store.');
        const rx=rows.some(item=>item.requires_rx);
        if(rx&&!prescription) throw new FieldError({prescriptionId:'A submitted ZoroCare prescription is required for this order.'});
        if(rx) {
            const valid=await db.query(`SELECT 1 FROM care_prescriptions r JOIN care_consultations c ON c.id=r.consultation_id
                WHERE r.id=$1 AND r.submitted_at IS NOT NULL AND c.user_id=$2`,[prescription,req.user.id]);
            if(!valid.rowCount) throw new FieldError({prescriptionId:'Prescription is unavailable.'},404);
        }
        let total=0;
        for(const row of rows) {
            const quantity=quantities.get(row.id) as number;
            if(quotedPrices.has(row.id)&&quotedPrices.get(row.id)!==row.price) throw new CareError(409,'A store price changed. Review the updated price before confirming.');
            if(row.stock<quantity) throw new CareError(409,'A medicine does not have enough stock.');
            total+=row.price*quantity;
        }
        const {rows:[record]}=await db.query(`INSERT INTO care_orders(user_id,store_id,address,pin,requires_rx,prescription_id,total,request_key)
            VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id,reference,status,total::text`,
            [req.user.id,store,address,code,rx,rx?prescription:null,total,key]);
        for(const row of rows){
            const quantity=quantities.get(row.id) as number;
            await db.query('UPDATE care_inventory SET stock=stock-$1,version=version+1,updated_at=clock_timestamp() WHERE id=$2',[quantity,row.id]);
            await db.query(`INSERT INTO care_order_items(order_id,inventory_id,medicine_name,strength,category,batch,unit_price,quantity)
                VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[record.id,row.id,row.name,row.strength,row.category,row.batch,row.price,quantity]);
        }
        await event(db,req.user,'order',record.id,'pending');
        return {record,created:true};
    });
    respond(res,result.record,result.created?201:200);
}));

async function order(who:Principal,id:number,db:PoolClient|typeof pool=pool,lock=false):Promise<Order> {
    const {rows}=await db.query<Order>('SELECT o.id,o.reference,o.status,o.store_id,o.requires_rx,o.prescription_id,o.rx_verified_at'+
        join+' WHERE '+filterScope(who)+' AND o.id=$2'+(lock?' FOR UPDATE OF o':''),[who.id,id]);
    if(!rows[0]) throw new CareError(404,'Order not found.');
    return rows[0];
}

orders.get('/:id',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Order ID');
    const {rows}=await pool.query('SELECT '+fields+',o.address,s.address AS store_address'+join+' WHERE '+filterScope(req.user)+' AND o.id=$2',[req.user.id,id]);
    if(!rows[0]) throw new CareError(404,'Order not found.');
    const [lines,timeline]=await Promise.all([
        pool.query('SELECT medicine_name,strength,category,batch,unit_price,quantity FROM care_order_items WHERE order_id=$1 ORDER BY inventory_id',[id]),
        pool.query("SELECT action,created_at FROM care_events WHERE entity_type='order' AND entity_id=$1 ORDER BY id",[id]),
    ]);
    respond(res,{...rows[0],lines:lines.rows,timeline:timeline.rows});
}));

orders.get('/:id/review',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Order ID');
    if(!await explicitPrivilege(req.user,'verifyPharmacyOrders')) throw new CareError(403,'Pharmacy prescription verification requires an explicit grant.');
    const o=await order(req.user,id);
    if(!o.prescription_id||o.status!=='pending') throw new CareError(409,'This order is not awaiting prescription review.');
    const [prescription,items]=await Promise.all([
        pool.query(`SELECT r.reference,r.submitted_at,c.patient_name,r.doctor_snapshot->>'name' AS doctor,
            r.doctor_snapshot->>'registration' AS registration FROM care_prescriptions r JOIN care_consultations c ON c.id=r.consultation_id
            WHERE r.id=$1 AND r.submitted_at IS NOT NULL`,[o.prescription_id]),
        pool.query('SELECT name,strength,dosage,frequency,duration,route,instructions FROM care_prescription_items WHERE prescription_id=$1 ORDER BY position',[o.prescription_id]),
    ]);
    await transaction(db=>event(db,req.user,'order',id,'prescription_reviewed'));
    respond(res,{...prescription.rows[0],medicines:items.rows});
}));

orders.post('/:id/verify-prescription',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Order ID');
    if(!await explicitPrivilege(req.user,'verifyPharmacyOrders')) throw new CareError(403,'Pharmacy prescription verification requires an explicit grant.');
    if(input(req.body).attested!==true) throw new CareError(400,'Confirm that you reviewed the prescription for the requested items.');
    await transaction(async db=>{
        const o=await order(req.user,id,db,true);
        if(!o.requires_rx||o.status!=='pending'||o.rx_verified_at) throw new CareError(409,'This order does not need a prescription review.');
        await db.query('UPDATE care_orders SET rx_verified_at=now(),updated_at=now() WHERE id=$1',[id]);
        await event(db,req.user,'order',id,'prescription_verified');
    });
    respond(res,{id,verified:true});
}));

orders.put('/:id/status',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Order ID');
    const next=choice(input(req.body).status,orderStatuses,'Order status');
    await transaction(async db=>{
        const current=await order(req.user,id,db,true);
        if(req.user.kind==='user' && (next!=='cancelled'||current.status!=='pending')) throw new CareError(403,'Users can cancel pending orders only.');
        if(next==='cancelled'?!cancellable.includes(current.status):nextStatus[current.status]!==next) {
            throw new CareError(409,'The requested order transition is unavailable.');
        }
        if(next==='confirmed' && current.requires_rx && !current.rx_verified_at){
            throw new CareError(409,'An authorized pharmacy reviewer must verify the prescription first.');
        }
        if(next==='confirmed'||next==='out_for_delivery'){
            const available=await db.query(`SELECT 1 FROM care_stores s WHERE s.id=$1 AND s.active AND s.verified_at IS NOT NULL
                AND NOT EXISTS(SELECT 1 FROM care_order_items line JOIN care_inventory i ON i.id=line.inventory_id
                    WHERE line.order_id=$2 AND (NOT i.active OR i.expiry<current_date))`,[current.store_id,id]);
            if(!available.rowCount) throw new CareError(409,'Review the store and medicine availability before continuing.');
        }
        if(next==='cancelled'){
            await db.query(`SELECT i.id FROM care_inventory i JOIN care_order_items line ON line.inventory_id=i.id
                WHERE line.order_id=$1 ORDER BY i.id FOR UPDATE OF i`,[id]);
            await db.query(`UPDATE care_inventory i SET stock=i.stock+line.quantity,version=i.version+1,updated_at=clock_timestamp()
                FROM care_order_items line WHERE line.order_id=$1 AND i.id=line.inventory_id`,[id]);
        }
        await db.query('UPDATE care_orders SET status=$1,updated_at=now() WHERE id=$2',[next,id]);
        await event(db,req.user,'order',id,next);
    });
    respond(res,{id,status:next});
}));

export const orderSummary=Router();
orderSummary.get('/',endpoint(async(req,res)=>{
    const operator=scopedAdminId(req.user);
    const {rows}=await pool.query(`WITH stores AS (SELECT id,active FROM care_stores WHERE ($1::integer IS NULL OR operator_id=$1) AND archived_at IS NULL),
        orders AS (SELECT o.status FROM care_orders o JOIN stores s ON s.id=o.store_id)
        SELECT (SELECT count(*)::integer FROM stores) AS stores,(SELECT count(*)::integer FROM stores WHERE active) AS active_stores,
        (SELECT count(*)::integer FROM care_inventory i JOIN stores s ON s.id=i.store_id
            WHERE s.active AND i.active AND i.archived_at IS NULL AND i.stock>0 AND (i.expiry IS NULL OR i.expiry>=current_date)) AS listings,
        count(*)::integer AS orders,count(*) FILTER (WHERE status='pending')::integer AS pending,
        count(*) FILTER (WHERE status='processing')::integer AS processing,
        count(*) FILTER (WHERE status='delivered')::integer AS delivered,
        count(*) FILTER (WHERE status='cancelled')::integer AS cancelled FROM orders`,[operator]);
    respond(res,rows[0]);
}));
