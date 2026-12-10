import { asset } from './uploadValidation.js';
import { FieldError, checkFields, indianStates, storeRules } from './validationRules.js';
import { assignedOperator } from './access.js';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import { removalRoutes } from './lifecycle.js';
import { CareError, choice, download, endpoint, event, input, integer, page, respond, scopedAdminId, text, transaction } from './core.js';

export const storeFields='id,name,contact,mobile,email,licence,gst,address,locality,city,district,state,pin,latitude,longitude,hours,verified_at,active,created_at';

export async function manageStore(db: PoolClient | typeof pool, store: number, admin: number | null, lock=false) {
    const {rows}=await db.query('SELECT '+storeFields+' FROM care_stores WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL'+
        (lock?' FOR UPDATE':''),[store,admin]);
    if(!rows[0]) throw new CareError(404,'Medical store not found.');
    return rows[0];
}

export const stores=Router();
stores.get('/',endpoint(async(req,res)=>{
    const p=page(req);
    const location=text(req.query.location,'Location',80,true,'location');
    const status=choice(req.query.status??'',['','active','inactive','unverified'],'Store status','status');
    const {rows}=await pool.query('SELECT '+storeFields+`,(SELECT count(*)::integer FROM care_inventory i WHERE i.store_id=s.id) AS listings,
        (SELECT count(*)::integer FROM care_orders o WHERE o.store_id=s.id) AS orders FROM care_stores s
        WHERE ($1::integer IS NULL OR operator_id=$1) AND archived_at IS NULL AND (name ILIKE $2 OR licence ILIKE $2 OR contact ILIKE $2)
        AND concat_ws(' ',pin,locality,city,district,state) ILIKE $3
        AND ($4='' OR ($4='active' AND active) OR ($4='inactive' AND NOT active) OR ($4='unverified' AND verified_at IS NULL))
        ORDER BY id DESC LIMIT $5 OFFSET $6`,[scopedAdminId(req.user),p.search,'%'+location+'%',status,p.limit+1,p.offset]);
    respond(res,{items:rows.slice(0,p.limit),hasMore:rows.length>p.limit});
}));

const save = (editing:boolean)=>endpoint(async(req,res)=>{
    const fields=input(req.body);
    const id=editing?integer(req.params.id,'Store ID'):null;
    if(id)await manageStore(pool,id,scopedAdminId(req.user));
    const store=checkFields(storeRules,fields);
    const {licence,state}=store;
    const values=[store.name,store.contact,store.mobile,store.email,licence,store.gst,store.address,store.locality,
        store.city,store.district,state,store.pin,store.latitude,store.longitude,store.hours];
    const file=(!id||Object.hasOwn(fields,'document'))?await asset('document',fields.document):null;
    const result=await transaction(async db=>{
        if(id){
            const prior=await manageStore(db,id,scopedAdminId(req.user),true);
            if(state!==prior.state&&!indianStates.some(value=>value===state)) throw new FieldError({state:'Select an Indian state or union territory.'});
            const reverify=!!file||prior.licence!==licence;
            await db.query(`UPDATE care_stores SET name=$1,contact=$2,mobile=$3,email=$4,licence=$5,gst=$6,
                address=$7,locality=$8,city=$9,district=$10,state=$11,pin=$12,latitude=$13,longitude=$14,hours=$15,
                licence_mime=COALESCE($16,licence_mime),licence_file=COALESCE($17,licence_file),
                verified_at=CASE WHEN $18 THEN NULL ELSE verified_at END,active=active AND NOT $18,updated_at=now() WHERE id=$19`,
                [...values,file?.mime??null,file?.content??null,reverify,id]);
            await event(db,req.user,'store',id,'updated');
            return id;
        }
        if(!indianStates.some(value=>value===state)) throw new FieldError({state:'Select an Indian state or union territory.'});
        if(!file) throw new CareError(400,'A licence document is required.');
        const {rows}=await db.query(`INSERT INTO care_stores(name,contact,mobile,email,licence,gst,address,locality,city,district,state,pin,latitude,longitude,hours,
            licence_mime,licence_file,operator_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`,
            [...values,file.mime,file.content,await assignedOperator(db,req.user,fields.operatorId)]);
        await event(db,req.user,'store',rows[0].id,'onboarded');
        return rows[0].id;
    });
    respond(res,{id:result},editing?200:201);
});
stores.get('/:id',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Store ID');
    const {rows}=await pool.query('SELECT '+storeFields+`,operator_id,updated_at,(SELECT a.name FROM admins a WHERE a.id=s.operator_id) AS operator_name,
        (SELECT count(*)::integer FROM care_inventory i WHERE i.store_id=s.id AND i.archived_at IS NULL) AS listings,
        (SELECT count(*)::integer FROM care_inventory i WHERE i.store_id=s.id AND i.archived_at IS NULL AND i.active AND i.stock>0 AND (i.expiry IS NULL OR i.expiry>=current_date)) AS available_listings,
        (SELECT count(*)::integer FROM care_orders o WHERE o.store_id=s.id) AS orders FROM care_stores s
        WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2) AND archived_at IS NULL`,[id,scopedAdminId(req.user)]);
    if(!rows[0]) throw new CareError(404,'Medical store not found.');
    respond(res,rows[0]);
}));
stores.post('/',save(false));
stores.put('/:id',save(true));
stores.post('/:id/status',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Store ID');
    const action=choice(input(req.body).action,['verify','activate','deactivate'],'Store action');
    await transaction(async db=>{
        const row=await manageStore(db,id,scopedAdminId(req.user),true);
        if(action==='activate'&&!row.verified_at) throw new CareError(409,'Review and verify this store’s licence before activation.');
        if(action==='verify') await db.query('UPDATE care_stores SET verified_at=COALESCE(verified_at,now()),updated_at=now() WHERE id=$1',[id]);
        else await db.query('UPDATE care_stores SET active=$1,updated_at=now() WHERE id=$2',[action==='activate',id]);
        await event(db,req.user,'store',id,action);
    });
    respond(res,{id});
}));
stores.get('/:id/licence',endpoint(async(req,res)=>{
    const id=integer(req.params.id,'Store ID');
    const {rows}=await pool.query('SELECT licence_mime,licence_file FROM care_stores WHERE id=$1 AND ($2::integer IS NULL OR operator_id=$2)',
        [id,scopedAdminId(req.user)]);
    const row=rows[0];
    if(!row) throw new CareError(404,'Licence not found.');
    await transaction(db=>event(db,req.user,'store',id,'licence_accessed'));
    const ext=row.licence_mime==='application/pdf'?'pdf':row.licence_mime==='image/png'?'png':'jpg';
    download(res,row.licence_mime,'store-licence.'+ext,row.licence_file);
}));

removalRoutes(stores,'store','/:id',req=>({ id:integer(req.params.id,'Store ID'), extra:null }));
