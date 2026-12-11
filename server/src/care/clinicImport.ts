import { Router } from 'express';
import { readSheet } from 'read-excel-file/node';
import writeXlsx from 'write-excel-file/node';
import pool from '../config/db.js';
import { CareError, download, endpoint, event, input, integer, limited, respond, transaction } from './core.js';
import { clinicColumns, clinicFields, clinicTypes, BULK_ERRORS_NAME, BULK_MAX_ROWS, BULK_SHEET, BULK_TEMPLATE_NAME, clinicCountries, weekdays } from './clinicRules.js';
import { formulaSafe } from './clinicAccess.js';
import { unpackFile } from './uploadValidation.js';
import { safeWorkbook } from './workbookSafety.js';
import { FieldError, indianStates, textRule } from './validationRules.js';

export interface RowResult {
    row: number;
    name: string;
    type: string;
    contact: string;
    location: string;
    status: 'valid' | 'invalid' | 'duplicate';
    errors: string[];
}
type Clean = ReturnType<typeof clinicFields>;
interface Analysis { fileName: string; results: RowResult[]; clean: Map<number,Clean>; summary: { total:number; valid:number; invalid:number; duplicates:number; ready:number } }

const FORMULA = /^\s*(?:=|[+@-][A-Za-z][A-Za-z0-9_.]*\()/u;
const header = (value: unknown) => String(value ?? '').trim().toLowerCase();

/** Excel stores times as dates or day fractions and long numbers as floats; turn every cell into the literal text a person typed. */
function cellValue(value: unknown, key: string): unknown {
    if (value == null) return '';
    if (value instanceof Date) {
        if (key === 'openingTime' || key === 'closingTime') return String(value.getUTCHours()).padStart(2,'0') + ':' + String(value.getUTCMinutes()).padStart(2,'0');
        return value.toISOString().slice(0,10);
    }
    if (typeof value === 'number') {
        if ((key === 'openingTime' || key === 'closingTime') && value >= 0 && value < 1) {
            const minutes = Math.round(value * 1440);
            return String(Math.floor(minutes / 60) % 24).padStart(2,'0') + ':' + String(minutes % 60).padStart(2,'0');
        }
        return Number.isInteger(value) ? String(value) : String(value);
    }
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return typeof value === 'string' ? value.trim() : String(value);
}

async function analyse(body: unknown): Promise<Analysis> {
    const { content } = unpackFile('clinicImport',body);
    if (content.subarray(0,4).toString('hex') !== '504b0304') throw new FieldError({ file:'The file is not a valid .xlsx workbook.' });
    await safeWorkbook(content);
    let rows: unknown[][];
    try { rows = await readSheet(content,BULK_SHEET) as unknown[][]; }
    catch { throw new FieldError({ file:'The workbook must contain a worksheet named "'+BULK_SHEET+'". Use the downloaded template.' }); }
    const head = rows.shift() ?? [];
    const index = new Map(head.map((value,i) => [header(value),i] as const));
    const missing = clinicColumns.filter(column => column.required && !index.has(header(column.header))).map(column => column.header);
    if (missing.length) throw new FieldError({ file:'Required columns are missing: '+missing.join(', ')+'.' });
    const body2 = rows.map((row,i) => ({ row:i+2, cells:row })).filter(item => item.cells.some(cell => cell !== '' && cell != null));
    if (!body2.length) throw new FieldError({ file:'The worksheet has no clinic rows.' });
    if (body2.length > BULK_MAX_ROWS) throw new FieldError({ file:'Upload at most '+BULK_MAX_ROWS+' clinic rows at a time.' });

    const results: RowResult[] = [];
    const clean = new Map<number,Clean>();
    for (const { row,cells } of body2) {
        const raw: Record<string,unknown> = {};
        const errors: string[] = [];
        for (const column of clinicColumns) {
            const position = index.get(header(column.header));
            const value = position == null ? '' : cellValue(cells[position],column.key);
            if (typeof value === 'string' && FORMULA.test(value)) errors.push(column.header+': Replace the formula with a plain value.');
            raw[column.key] = value;
        }
        const entry: RowResult = { row, name:String(raw.name ?? ''), type:String(raw.providerType ?? ''), contact:String(raw.contactPerson ?? ''),
            location:[raw.city,raw.state].filter(Boolean).join(', '), status:'valid', errors };
        if (!errors.length) {
            try { clean.set(row,clinicFields(raw)); }
            catch (error) {
                if (!(error instanceof FieldError)) throw error;
                for (const [key,message] of Object.entries(error.fields)) {
                    const column = clinicColumns.find(item => item.key === key || (key === 'homeCollection' && item.key === 'homeCollection'));
                    errors.push((column ? column.header + ': ' : '') + message);
                }
            }
        }
        if (errors.length) entry.status = 'invalid';
        results.push(entry);
    }

    const regSeen = new Map<string,number>();
    const keySeen = new Map<string,number>();
    const nameKey = (c: Clean) => (c.name+'|'+c.city+'|'+c.pin).toLowerCase();
    for (const entry of results) {
        const c = clean.get(entry.row);
        if (!c || entry.status !== 'valid') continue;
        const reg = c.registration.toLowerCase();
        const dup = regSeen.get(reg) ?? keySeen.get(nameKey(c));
        if (dup != null) {
            entry.status = 'duplicate';
            entry.errors.push('Duplicate of row '+dup+' in this file (same registration number, or same name, city and PIN code).');
            clean.delete(entry.row);
            continue;
        }
        regSeen.set(reg,entry.row); keySeen.set(nameKey(c),entry.row);
    }
    if (clean.size) {
        const all = [...clean.entries()];
        const {rows:found} = await pool.query(`SELECT lower(registration) AS reg,lower(name)||'|'||lower(city)||'|'||pin AS k FROM care_providers
            WHERE (archived_at IS NULL AND lower(registration)=ANY($1::text[])) OR lower(name)||'|'||lower(city)||'|'||pin=ANY($2::text[])`,
            [all.map(([,c])=>c.registration.toLowerCase()),all.map(([,c])=>nameKey(c))]);
        const regs = new Set(found.map((r: {reg:string|null})=>r.reg));
        const keys = new Set(found.map((r: {k:string})=>r.k));
        for (const [row,c] of all) {
            const hit = regs.has(c.registration.toLowerCase()) ? 'registration number' : keys.has(nameKey(c)) ? 'name, city and PIN code' : '';
            if (!hit) continue;
            const entry = results.find(item => item.row === row)!;
            entry.status = 'duplicate';
            entry.errors.push('A medical center with this '+hit+' already exists.');
            clean.delete(row);
        }
    }
    const count = (status: RowResult['status']) => results.filter(item => item.status === status).length;
    return { fileName:fileNameOf(body), results, clean,
        summary:{ total:results.length, valid:count('valid'), invalid:count('invalid'), duplicates:count('duplicate'), ready:count('valid') } };
}

function fileNameOf(body: unknown) {
    const name = body && typeof body === 'object' ? (body as Record<string,unknown>).name : '';
    return typeof name === 'string' ? name.slice(0,120) : 'upload.xlsx';
}

export const bulk = Router();

bulk.get('/template',endpoint(async(_req,res)=>{
    const bold = (value: string) => ({ value, fontWeight:'bold' as const });
    const instructions: (string | ReturnType<typeof bold>)[][] = [
        [bold('ZoroCare Clinic Bulk Upload')],
        ['Fill in the "'+BULK_SHEET+'" sheet, one medical center per row, then upload the file in Medical Centers > Bulk Upload. Rows in this sheet are never imported.'],
        [],
        [bold('How to complete the template')],
        ['1. Keep the header row of the "'+BULK_SHEET+'" sheet unchanged. Do not rename or delete the sheet.'],
        ['2. Enter one medical center per row. Maximum '+BULK_MAX_ROWS+' rows and 2 MB per upload. Only the .xlsx format is accepted.'],
        ['3. Enter plain values. Cells with formulas, links, macros or embedded content are rejected.'],
        ['4. Format Mobile Number, PIN Code, Opening Time and Closing Time as Text so Excel keeps their exact value.'],
        ['5. Documents and images are not part of the bulk upload; add them afterwards with Edit Clinic. Clinics are imported unverified and inactive and must be verified before they can receive bookings.'],
        [],
        [bold('Columns'),bold('Required'),bold('Format and notes'),bold('Illustrative value (not imported)')],
        ...clinicColumns.map(column => [column.header,column.required?'Required':'Optional',column.note,column.example]),
        [],
        [bold('Duplicate detection')],
        ['A row is a duplicate when its Registration Number, or its Clinic Name + City + PIN Code, repeats within the file or already exists in ZoroCare. Duplicates are skipped and never overwrite existing records.'],
        [bold('Import limitations')],
        ['Existing medical centers are never updated by a bulk upload. Invalid and duplicate rows are listed in the preview and in a downloadable error report; only valid rows are imported after you confirm.'],
    ];
    const data = [clinicColumns.map(column => bold(column.header))];
    const longest = Math.max(clinicTypes.length,indianStates.length,weekdays.length,2);
    const reference: (string | ReturnType<typeof bold>)[][] = [
        [bold('Clinic Type'),bold('State'),bold('Country'),bold('Yes / No fields'),bold('Operating Days'),bold('Capability'),bold('Meaning')],
    ];
    const capabilities = [['Clinic Visit Available','Patients can book an in-person visit.'],['Home Sample Collection Available','Samples can be collected at the patient address.']];
    for (let i = 0; i < Math.max(longest,capabilities.length); i++) {
        reference.push([clinicTypes[i] ?? '',indianStates[i] ?? '',clinicCountries[i] ?? '',['Yes','No'][i] ?? '',weekdays[i] ?? '',capabilities[i]?.[0] ?? '',capabilities[i]?.[1] ?? '']);
    }
    const file = await writeXlsx([
        { sheet:'Instructions', data:instructions, columns:[{width:34},{width:12},{width:80},{width:30}] },
        { sheet:BULK_SHEET, data, columns:clinicColumns.map(column => ({ width:Math.max(16,column.header.length+4) })), stickyRowsCount:1 },
        { sheet:'Reference Values', data:reference, columns:[{width:34},{width:42},{width:12},{width:16},{width:16},{width:34},{width:46}] },
    ]).toBuffer();
    download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',BULK_TEMPLATE_NAME,file);
}));

bulk.post('/preview',limited(20,60000),endpoint(async(req,res)=>{
    const body = input(req.body);
    const result = await analyse(body.file);
    respond(res,{ fileName:result.fileName, summary:result.summary, rows:result.results.map(({row,name,type,contact,location,status,errors})=>({row,name,type,contact,location,status,errors})) });
}));

bulk.post('/import',limited(10,60000),endpoint(async(req,res)=>{
    const body = input(req.body);
    const requestKey = textRule('Request key',80,false,{min:8})(body.requestKey);
    const result = await analyse(body.file);
    const admin = req.user.kind === 'admin' ? req.user.id : null;
    const outcome = await transaction(async db=>{
        const reserved = await db.query(`INSERT INTO care_clinic_imports(request_key,actor_kind,actor_id,file_name,total,imported,skipped,failed)
            VALUES($1,$2,$3,$4,$5,0,0,0) ON CONFLICT (actor_kind,actor_id,request_key) DO NOTHING RETURNING id`,
            [requestKey,req.user.kind,req.user.id,result.fileName,result.summary.total]);
        if (!reserved.rows[0]) {
            const {rows} = await db.query('SELECT id,total,imported,skipped,failed FROM care_clinic_imports WHERE actor_kind=$1 AND actor_id=$2 AND request_key=$3',[req.user.kind,req.user.id,requestKey]);
            return { ...rows[0], replay:true };
        }
        const importId = reserved.rows[0].id as number;
        let imported = 0;
        for (const entry of result.results) {
            const c = result.clean.get(entry.row);
            if (!c || entry.status !== 'valid') continue;
            const {rows} = await db.query(`INSERT INTO care_providers(name,provider_type,registration,description,contact_person,designation,mobile,alt_mobile,email,website,address,
                locality,city,district,state,country,pin,latitude,longitude,operating_days,opening_time,closing_time,clinic_visit,supports_home_collection,operator_id,active)
                VALUES($1,$2,$3,'',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,false) ON CONFLICT DO NOTHING RETURNING id`,
                [c.name,c.providerType,c.registration,c.contactPerson,c.designation,c.mobile,c.altMobile,c.email,c.website,c.address,c.locality,c.city,c.district,c.state,c.country,
                    c.pin,c.latitude,c.longitude,c.operatingDays,c.openingTime,c.closingTime,c.clinicVisit,c.homeCollection,admin]);
            if (rows[0]) { imported++; await event(db,req.user,'health_provider',rows[0].id,'imported'); }
            else { entry.status = 'duplicate'; entry.errors.push('A medical center with this registration number, or this name, city and PIN code, already exists.'); }
        }
        const problems = result.results.filter(entry => entry.status !== 'valid');
        const skipped = problems.filter(entry => entry.status === 'duplicate').length;
        const failed = problems.length - skipped;
        await db.query('UPDATE care_clinic_imports SET imported=$1,skipped=$2,failed=$3,errors=$4::jsonb WHERE id=$5',
            [imported,skipped,failed,JSON.stringify(problems.map(({row,name,status,errors})=>({row,name,status,errors}))),importId]);
        await event(db,req.user,'clinic_import',importId,'imported');
        return { id:importId, total:result.summary.total, imported, skipped, failed, replay:false };
    });
    const {rows} = await pool.query('SELECT errors FROM care_clinic_imports WHERE id=$1',[outcome.id]);
    respond(res,{ ...outcome, errors:rows[0]?.errors ?? [] },outcome.replay ? 200 : 201);
}));

bulk.get('/imports/:id/errors',endpoint(async(req,res)=>{
    const id = integer(req.params.id,'Import ID');
    const {rows} = await pool.query('SELECT errors FROM care_clinic_imports WHERE id=$1 AND actor_kind=$2 AND actor_id=$3',[id,req.user.kind,req.user.id]);
    if (!rows[0]) throw new CareError(404,'Import report not found.');
    const list = rows[0].errors as { row:number; name:string; status:string; errors:string[] }[];
    const head = ['Excel Row','Clinic Name','Result','Problems'].map(value => ({ value, fontWeight:'bold' as const }));
    const data = [head,...list.map(item => [String(item.row),formulaSafe(item.name),item.status === 'duplicate' ? 'Skipped (duplicate)' : 'Not imported (invalid)',formulaSafe(item.errors.join(' | '))])];
    const file = await writeXlsx([{ sheet:'Import errors', data, columns:[{width:12},{width:34},{width:24},{width:110}] }]).toBuffer();
    download(res,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',BULK_ERRORS_NAME,file);
}));
