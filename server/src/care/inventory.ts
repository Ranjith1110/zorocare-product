import { FieldError, inventoryFields, textRule } from './validationRules.js';
import { unpackFile } from './uploadValidation.js';
import { Router } from 'express';
import { readSheet } from 'read-excel-file/node';
import { parse } from 'csv-parse/sync';
import yauzl from 'yauzl';
import type { PoolClient } from 'pg';
import pool from '../config/db.js';
import { removalRoutes } from './lifecycle.js';
import { CareError, choice, download, endpoint, event, input, integer, limited, page, pin, respond, scopedAdminId, text, transaction } from './core.js';
import type { Input } from './core.js';
import { manageStore } from './stores.js';

const columns=['name','generic','brand','category','manufacturer','strength','form','pack','batch','expiry','mrp','price','stock','requiresRx','active'];
const select='i.id,i.store_id,i.name,i.generic,i.brand,i.category,i.manufacturer,i.strength,i.form,i.pack,i.batch,i.expiry::text,i.mrp,i.price,i.stock,i.requires_rx,i.active,i.version';

function values(f:Input) {
    const v=inventoryFields(f);
    return [v.name,v.generic,v.brand,v.category,v.manufacturer,v.strength,v.form,v.pack,v.batch,v.expiry,
        v.mrp,v.price,v.stock,v.requiresRx,v.active];
}

interface RowIssue { row:number; column:string; value:string; message:string }
class ImportConflict extends Error {
    constructor(readonly issue:RowIssue){super(issue.message);}
}
async function insert(db:PoolClient,store:number,fields:ReturnType<typeof values>, bulk=false) {
    const {rows}=await db.query(`INSERT INTO care_inventory(store_id,name,generic,brand,category,manufacturer,strength,form,pack,batch,expiry,mrp,price,stock,requires_rx,active)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`+(bulk?' ON CONFLICT DO NOTHING':'')+' RETURNING id',[store,...fields]);
    return rows[0]?.id as number|undefined;
}

function safeWorkbook(data:Buffer): Promise<void> {
    return new Promise((resolve,reject)=>{
        const invalid=(message = 'Invalid or oversized Excel workbook.')=>reject(new FieldError({file:message}));
        yauzl.fromBuffer(data,{lazyEntries:true,validateEntrySizes:true},(err,zip)=>{
            if(err||!zip){invalid();return;}
            let expanded=0;
            let count=0;
            let failed=false;
            const stop=(reason?:string)=>{if(!failed){failed=true;zip.close();invalid(reason);}};
            zip.on('error',()=>stop());
            zip.on('end',()=>{if(!failed)resolve();});
            zip.on('entry',(entry:yauzl.Entry)=>{
                if(++count>120 || entry.uncompressedSize>4_000_000 || expanded+entry.uncompressedSize>8_000_000 ||
                    (/^xl\/(externalLinks|embeddings)\//i).test(entry.fileName)) {stop();return;}
                expanded+=entry.uncompressedSize;
                const markup=/\.(xml|rels)$/i.test(entry.fileName);
                if (/vbaProject|activeX|connections\.xml/i.test(entry.fileName)) {stop('Workbook macros and external content are unsupported.');return;}
                const chunks:Buffer[]=[];
                if(entry.fileName.endsWith('/')){zip.readEntry();return;}
                zip.openReadStream(entry,(error,stream)=>{
                    if(error||!stream){stop();return;}
                    stream.on('error',()=>stop());
                    if(markup) stream.on('data',chunk=>chunks.push(chunk));
                    stream.on('end',()=>{
                        if(failed)return;
                        if(markup) {
                            const xml=Buffer.concat(chunks).toString('utf8');
                            if(/\0|<!DOCTYPE|<!ENTITY|TargetMode\s*=\s*["']External|<(?:(?:[\w.-]+):)?f(?=[\s/>])/i.test(xml)) {
                                stop('Use an Excel workbook without formulas, external links or embedded documents.');
                                return;
                            }
                            if(/^xl\/worksheets\/[^/]+\.xml$/i.test(entry.fileName)) {
                                for(const match of xml.matchAll(/<(?:(?:[\w.-]+):)?c\b[^>]*\br\s*=\s*(["'])(.*?)\1/gi)) {
                                    const cell=/^([A-O])([1-9]\d{0,2})$/.exec(match[2]);
                                    if(!cell||Number(cell[2])>501) {
                                        stop('Use only the template columns and at most 500 medicine rows.');
                                        return;
                                    }
                                }
                            }
                        }
                        zip.readEntry();
                    });
                    stream.resume();
                });
            });
            zip.readEntry();
        });
    });
}

async function readRows(data:Buffer,format:'xlsx'|'csv'):Promise<unknown[][]> {
    if(format==='csv') {
        try { return parse(data,{bom:true,skip_empty_lines:false,to:502,max_record_size:4096,relax_column_count:true}); }
        catch { throw new FieldError({file:'The CSV could not be read. Use the provided template.'}); }
    }
    await safeWorkbook(data);
    try {
        const rows=await readSheet(data);
        if(!rows.length||rows.length>501||rows.some(row=>row.length>columns.length)) {
            throw new FieldError({file:'Use the first worksheet with at most 500 medicine rows.'});
        }
        return rows.map(row=>row.map(cell=>cell instanceof Date?cell.toISOString().slice(0,10):cell??''));
    } catch(error) {
        if(error instanceof FieldError) throw error;
        throw new FieldError({file:'The Excel workbook could not be read.'});
    }
}

function importFlag(value:unknown) {
    const checked=String(value).toLowerCase().trim();
    if(checked==='true'||checked==='yes'||checked==='1') return true;
    if(checked==='false'||checked==='no'||checked==='0') return false;
    throw new CareError(400,'Use TRUE or FALSE for prescription and active columns.');
}

export const inventory=Router();
inventory.get('/template',endpoint(async(_req,res)=>{
    download(res,'text/csv; charset=utf-8','ZoroCare-medicine-template.csv',Buffer.from(columns.join(',')+'\r\n','utf8'));
}));
inventory.get('/',endpoint(async(req,res)=>{
    const store=integer(req.query.store,'Store ID');
    await manageStore(pool,store,scopedAdminId(req.user));
    const p=page(req);
    const category=text(req.query.category,'Category',100,true,'category');
    const stock=choice(req.query.stock??'',['','available','low','out','expired'],'Stock filter','stock');
    const {rows}=await pool.query('SELECT '+select+` FROM care_inventory i WHERE store_id=$1 AND archived_at IS NULL
        AND (name ILIKE $2 OR generic ILIKE $2 OR brand ILIKE $2 OR batch ILIKE $2)
        AND ($3='' OR category ILIKE $3)
        AND ($4='' OR ($4='available' AND active AND stock>0 AND (expiry IS NULL OR expiry>=current_date))
             OR ($4='low' AND stock BETWEEN 1 AND 5) OR ($4='out' AND stock=0) OR ($4='expired' AND expiry<current_date))
        ORDER BY i.id DESC LIMIT $5 OFFSET $6`,[store,p.search,category,stock,p.limit+1,p.offset]);
    respond(res,{items:rows.slice(0,p.limit),hasMore:rows.length>p.limit});
}));
inventory.post('/:store/upload',limited(10,60000),endpoint(async(req,res)=>{
    const store=integer(req.params.store,'Store ID');
    await manageStore(pool,store,scopedAdminId(req.user));
    const {extension,content}=unpackFile('inventory',input(req.body));
    const format=extension==='xlsx'?'xlsx':'csv';
    if(format==='csv') {
        try {
            const decoded=new TextDecoder('utf-8',{fatal:true}).decode(content);
            textRule('CSV content',content.length,true,{multiline:true})(decoded);
        } catch { throw new FieldError({file:'Choose a UTF-8 CSV file without binary or control characters.'}); }
    }
    const rows=await readRows(content,format);
    const header=rows.shift();
    if(!header||header.length!==columns.length||!columns.every((key,i)=>header[i]===key)) {
        throw new FieldError({file:'The spreadsheet headers must match the inventory template.'});
    }
    if(!rows.length||rows.length>500) throw new FieldError({file:'Include between 1 and 500 medicine rows.'});
    const errors:RowIssue[]=[];
    const prepared:{row:number; raw:Record<string,unknown>; fields:ReturnType<typeof values>}[]=[];
    const seen=new Set<string>();
    for(const [i,row] of rows.entries()) {
        if(row.every(value=>value===''||value==null)) continue;
        const rowNumber=i+2;
        const f=Object.fromEntries(columns.map((k,j)=>[k,row[j]]));
        const issue=(column:string,message:string)=>{
            errors.push({row:rowNumber,column,value:String(f[column]??'').slice(0,120),message});
        };
        if(row.length>columns.length) {issue('row','This row contains more columns than the template.');continue;}
        const formulaColumns=columns.filter(column=>typeof f[column]==='string'&&/^\s*(?:=|[+@-][A-Za-z][A-Za-z0-9_.]*\()/u.test(String(f[column])));
        if(formulaColumns.length) {
            for(const column of formulaColumns) issue(column,'Replace the formula with a plain value.');
            continue;
        }
        const flags:Record<string,boolean>={};
        let invalidFlag=false;
        for(const key of ['requiresRx','active']) {
            try {flags[key]=importFlag(f[key]);}
            catch(error) {invalidFlag=true;issue(key,(error as Error).message);}
        }
        try {
            const record=values({...f,requiresRx:flags.requiresRx??false,active:flags.active??false});
            const key=[record[0],record[5],record[6],record[7],record[8]].map(value=>String(value).toLowerCase()).join('\0');
            if(seen.has(key)) {issue('batch','This medicine and batch is repeated in the file.');continue;}
            seen.add(key);
            if(!invalidFlag)prepared.push({row:rowNumber,raw:f,fields:record});
        } catch (error) {
            if(!(error instanceof FieldError))throw error;
            for(const [column,message] of Object.entries(error.fields)) issue(column,message);
        }
    }
    if(errors.length||!prepared.length) {
        respond(res,{added:0,errors:errors.length?errors:[{row:2,column:'name',value:'',message:'No medicine data found.'}]});
        return;
    }
    try {
        await transaction(async db=>{
            await manageStore(db,store,scopedAdminId(req.user),true);
            for(const data of prepared) {
                if(!await insert(db,store,data.fields,true)) throw new ImportConflict({
                    row:data.row,column:'batch',value:String(data.raw.batch??'').slice(0,120),
                    message:'This medicine and batch is already in the store inventory.',
                });
            }
            await event(db,req.user,'store',store,'inventory_imported');
        });
    } catch(error) {
        if(!(error instanceof ImportConflict))throw error;
        respond(res,{added:0,errors:[error.issue]});
        return;
    }
    respond(res,{added:prepared.length,errors:[]},201);
}));
inventory.post('/:store',endpoint(async(req,res)=>{
    const store=integer(req.params.store,'Store ID');
    const fields=values(input(req.body));
    const id=await transaction(async db=>{
        await manageStore(db,store,scopedAdminId(req.user),true);
        const result=await insert(db,store,fields);
        if(!result) throw new CareError(500,'Unable to save medicine.');
        await event(db,req.user,'inventory',result,'created');
        return result;
    });
    respond(res,{id},201);
}));
inventory.put('/:store/:id',endpoint(async(req,res)=>{
    const store=integer(req.params.store,'Store ID');
    const id=integer(req.params.id,'Medicine ID');
    const f=input(req.body);
    const fields=values(f);
    await transaction(async db=>{
        await manageStore(db,store,scopedAdminId(req.user),true);
        const {rows}=await db.query('SELECT batch,version FROM care_inventory WHERE id=$1 AND store_id=$2 FOR UPDATE',[id,store]);
        if(!rows[0]) throw new CareError(404,'Medicine not found.');
        if(rows[0].version!==integer(f.version,'Inventory revision',0)) throw new CareError(409,'Stock changed since the list loaded. Refresh and try again.');
        if(rows[0].batch!==fields[8]) {
            const previous=await db.query('SELECT 1 FROM care_order_items WHERE inventory_id=$1 LIMIT 1',[id]);
            if(previous.rowCount) throw new CareError(409,'Create a new listing for a different batch.');
        }
        await db.query(`UPDATE care_inventory SET name=$1,generic=$2,brand=$3,category=$4,manufacturer=$5,strength=$6,form=$7,
            pack=$8,batch=$9,expiry=$10,mrp=$11,price=$12,stock=$13,requires_rx=$14,active=$15,version=version+1,updated_at=clock_timestamp() WHERE id=$16`,[...fields,id]);
        await event(db,req.user,'inventory',id,'updated');
    });
    respond(res,{id});
}));

inventory.get('/:store/:id',endpoint(async(req,res)=>{
    const store=integer(req.params.store,'Store ID');
    const id=integer(req.params.id,'Medicine ID');
    const manageable=await manageStore(pool,store,scopedAdminId(req.user));
    const {rows}=await pool.query('SELECT '+select+',created_at,updated_at FROM care_inventory i WHERE i.id=$1 AND i.store_id=$2 AND i.archived_at IS NULL',[id,store]);
    if(!rows[0]) throw new CareError(404,'Medicine not found.');
    respond(res,{...rows[0],store_name:manageable.name});
}));
removalRoutes(inventory,'inventory','/:store/:id',req=>({ id:integer(req.params.id,'Medicine ID'), extra:integer(req.params.store,'Store ID') }));

export const pharmacyCatalog=Router();
pharmacyCatalog.get('/',endpoint(async(req,res)=>{
    const p=page(req);
    const code=pin(req.query.pin);
    const {rows}=await pool.query(`SELECT i.id,i.name,i.generic,i.brand,i.category,i.strength,i.form,i.pack,i.price,i.mrp,i.stock,i.requires_rx,
        i.store_id,s.name AS store_name,s.locality,s.city FROM care_inventory i JOIN care_stores s ON s.id=i.store_id
        WHERE s.pin=$1 AND s.active AND s.verified_at IS NOT NULL AND i.active AND i.stock>0 AND (i.expiry IS NULL OR i.expiry>=current_date)
        AND (i.name ILIKE $2 OR i.generic ILIKE $2 OR i.brand ILIKE $2) ORDER BY i.name,i.id LIMIT $3 OFFSET $4`,
        [code,p.search,p.limit+1,p.offset]);
    respond(res,{items:rows.slice(0,p.limit),hasMore:rows.length>p.limit,source:'zorocare'});
}));
