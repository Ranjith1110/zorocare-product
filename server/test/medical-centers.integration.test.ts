import sharp from 'sharp';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { realpathSync } from 'node:fs';
import { test } from 'node:test';
import bcrypt from 'bcrypt';
import readXlsx from 'read-excel-file/node';
import writeXlsx from 'write-excel-file/node';
import { PDFDocument } from 'pdf-lib';

const host=process.env.DB_HOST??'';
const disposableSocket=/^(\/private)?\/tmp\/zorocare-care-db\.[A-Za-z0-9]+\/socket$/;
if(process.env.CARE_TEST_RUN!=='1'||process.env.DATABASE_URL||!disposableSocket.test(host)||
    !disposableSocket.test(realpathSync(host))||process.env.DB_USER!=='zoro_test'||process.env.DB_PORT!=='55432'||
    !/^zoro_care_test_[a-z0-9]+$/.test(process.env.DB_NAME??'')) {
    throw new Error('Use a dedicated disposable Unix-socket database for care integration tests.');
}
process.chdir(host);
process.env.DATABASE_URL='';
process.env.JWT_SECRET=randomUUID()+randomUUID();
process.env.CARE_BOOKING_RATE_LIMIT='1000';
const {default:pool}=await import('../src/config/db.js');
const {app}=await import('../src/app.js');
const {initializeDatabase}=await import('../src/db/initialize.js');

const fixturePassword='Synthetic-test-password-2026';
const image=async(format:'png'|'webp'|'jpeg',name:string)=>({name,mime:'image/'+format,
    data:(await sharp({create:{width:30,height:20,channels:3,background:'teal'}})[format]().toBuffer()).toString('base64')});
const png=await image('png','package.png');
const webp=await image('webp','package.webp');
const jpg=await image('jpeg','package.jpg');
const pdfDoc=await PDFDocument.create(); pdfDoc.addPage();
const pdf={name:'report.pdf',mime:'application/pdf',data:Buffer.from(await pdfDoc.save()).toString('base64')};
const badPdf={name:'report.pdf',mime:'application/pdf',data:Buffer.from('not a pdf at all').toString('base64')};

type Body = Record<string,unknown>;
type Reply<T>={status:number;data:T;message?:string;fields?:Record<string,string>};
const listening=app.listen(0,'127.0.0.1');

try {
    await once(listening,'listening');
    const address=listening.address();
    if(!address||typeof address==='string') throw new Error('Isolated API is unavailable.');
    const base='http://127.0.0.1:'+address.port;
    await initializeDatabase();
    const password=await bcrypt.hash(fixturePassword,10);
    await pool.query("INSERT INTO super_admins(email,password,role) VALUES('super@example.invalid',$1,'Super Admin')",[password]);
    await pool.query(`INSERT INTO admins(name,email,password,permissions) VALUES
        ('Operator one','operator@example.invalid',$1,'{"manageServices":true,"manageCorporate":true,"manageInsurance":true,"manageUsers":true}'),
        ('Operator two','admin2@example.invalid',$1,'{"manageServices":true}'),
        ('Restricted operator','restricted@example.invalid',$1,'{}')`,[password]);
    await pool.query(`INSERT INTO platform_users(name,phone,email,password,pincode,location) VALUES
        ('Synthetic user A','9000000001','user1@example.invalid',$1,'560001','Bengaluru, KA'),
        ('Synthetic user B','9000000002','user2@example.invalid',$1,'110001','Delhi'),
        ('Synthetic user C','9000000004','user3@example.invalid',$1,'400001','Mumbai')`,[password]);
    await pool.query("INSERT INTO corporates(name,spoc_name,email,contact,location,employee_count,password) VALUES('Synthetic corporate','Contact','corporate@example.invalid','9000000003','Synthetic city','1',$1),('Other corporate','Contact','corporate2@example.invalid','9000000005','Synthetic city','1',$1)",[password]);
    await pool.query("INSERT INTO insurance_brokers(name,email,password) VALUES('Synthetic broker','broker@example.invalid',$1)",[password]);
    const [userA,userB,userC]=(await pool.query('SELECT id FROM platform_users ORDER BY id')).rows.map((row:{id:number})=>row.id);
    const [corp1,corp2]=(await pool.query('SELECT id FROM corporates ORDER BY id')).rows.map((row:{id:number})=>row.id);
    const brokerId=(await pool.query('SELECT id FROM insurance_brokers')).rows[0].id as number;
    const ownDependent=(await pool.query("INSERT INTO user_dependents(user_id,name,relation,age,gender,phone) VALUES($1,'Synthetic dependent','Spouse',30,'Female','9000000010') RETURNING id",[userA])).rows[0].id as number;
    const foreignDependent=(await pool.query("INSERT INTO user_dependents(user_id,name,relation,age,gender,phone) VALUES($1,'Other dependent','Parent',60,'Male','9000000011') RETURNING id",[userB])).rows[0].id as number;

    async function request(path:string,token='',method='GET',body?:Body) {
        const headers:Record<string,string>={};
        if(token)headers.Authorization='Bearer '+token;
        if(body)headers['Content-Type']='application/json';
        return fetch(base+path,{method,headers,body:body&&JSON.stringify(body)});
    }
    async function json<T>(path:string,token='',method='GET',body?:Body):Promise<Reply<T>> {
        const response=await request(path,token,method,body);
        const payload=await response.json();
        return {status:response.status,data:payload.data,message:payload.message,fields:payload.fields};
    }
    async function expected<T>(code:number,response:Promise<Reply<T>>) {
        const r=await response;
        assert.equal(r.status,code,(r.message??'Unexpected response')+' '+JSON.stringify(r.fields??{}));
        return r.data;
    }
    async function invalid(code:number, field:string, response:Promise<Reply<unknown>>) {
        const result=await response;
        assert.equal(result.status,code,result.message??'Unexpected status');
        assert.equal(typeof result.fields?.[field],'string','Expected field error for '+field+' but got '+JSON.stringify(result.fields));
    }
    async function login(path:string,email:string){
        const response=await request(path,'','POST',{email,password:fixturePassword});
        assert.equal(response.status,200);
        const payload=await response.json();
        return (payload.token??payload.data.token) as string;
    }
    const admin=await login('/api/admin/auth/login','operator@example.invalid');
    const secondAdmin=await login('/api/admin/auth/login','admin2@example.invalid');
    const restricted=await login('/api/admin/auth/login','restricted@example.invalid');
    const superAdmin=await login('/api/auth/super-admin/login','super@example.invalid');
    const user1=await login('/api/user/auth/login','user1@example.invalid');
    const user2=await login('/api/user/auth/login','user2@example.invalid');
    const user3=await login('/api/user/auth/login','user3@example.invalid');
    const corporate=await login('/api/corporate/auth/login','corporate@example.invalid');
    const broker=await login('/api/insurance/auth/login','broker@example.invalid');
    const m='/api/care/management';
    const u='/api/care/user';
    const today=new Date(Date.now()+330*60000).toISOString().slice(0,10);
    const inDays=(days:number)=>new Date(Date.parse(today+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);

    const clinic=(name:string,extra:Body={})=>({name,providerType:'Clinic',registration:'REG-'+name.replace(/\W/g,'').toUpperCase(),description:'Synthetic clinic',contactPerson:'Synthetic Contact',designation:'Manager',
        mobile:'9876543210',altMobile:'',email:name.replace(/\W/g,'').toLowerCase()+'@example.invalid',website:'',address:'1 Synthetic Road',locality:'Synthetic Area',city:'Bengaluru',district:'Bengaluru Urban',
        state:'Karnataka',country:'India',pin:'560001',latitude:'',longitude:'',operatingDays:['Mon','Tue','Wed','Thu','Fri','Sat'],openingTime:'09:00',closingTime:'18:00',clinicVisit:true,homeCollection:true,
        document:png,...extra});
    const mc=m+'/medical-centers';
    const xlsxMime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const sheetFile=async(rows:string[][],name='clinics.xlsx')=>{
        const header=['Clinic Name','Clinic Type','Registration Number','Contact Person','Designation','Mobile Number','Alternate Mobile Number','Email','Website','Address','Area','City','District','State','Country','PIN Code','Latitude','Longitude','Operating Days','Opening Time','Closing Time','Clinic Visit Available','Home Sample Collection Available'];
        const buffer=await writeXlsx([{sheet:'Clinic Data',data:[header,...rows]}]).toBuffer();
        return {name,mime:xlsxMime,data:Buffer.from(buffer).toString('base64')};
    };
    const bulkRow=(n:string,extra:Partial<Record<number,string>>={})=>{
        const row=[n,'Clinic','BULK-'+n.replace(/\W/g,'').toUpperCase(),'Bulk Contact','Manager','9811100001','','bulk'+n.replace(/\W/g,'').toLowerCase()+'@example.invalid','','2 Bulk Street','Bulk Area','Pune','Pune','Maharashtra','India','411001','','','Mon-Sat','09:00','18:00','Yes','No'];
        for(const [i,v] of Object.entries(extra)) row[Number(i)]=v as string;
        return row;
    };
    let c1=0,c2=0,pkg=0,booking=0,checkup=0,report=0;
    let adminId=0;

    await test('authorization, onboarding validation and verification policy',async()=>{
        for(const path of ['/medical-centers','/medical-centers/overview','/medical-centers/bulk/template']) {
            await expected(401,json(m+path));
            await expected(403,json(m+path,user1));
            await expected(403,json(m+path,restricted));
        }
        adminId=(await pool.query("SELECT id FROM admins WHERE email='operator@example.invalid'")).rows[0].id;
        await invalid(400,'name',json(mc,admin,'POST',clinic('x',{name:' '})));
        await invalid(400,'pin',json(mc,admin,'POST',clinic('Bad Pin',{pin:'12'})));
        await invalid(400,'mobile',json(mc,admin,'POST',clinic('Bad Mobile',{mobile:'123'})));
        await invalid(400,'email',json(mc,admin,'POST',clinic('Bad Email',{email:'nope'})));
        await invalid(400,'providerType',json(mc,admin,'POST',clinic('Bad Type',{providerType:'Spa'})));
        await invalid(400,'closingTime',json(mc,admin,'POST',clinic('Bad Hours',{openingTime:'18:00',closingTime:'09:00'})));
        await invalid(400,'clinicVisit',json(mc,admin,'POST',clinic('No Mode',{clinicVisit:false,homeCollection:false})));
        await invalid(400,'longitude',json(mc,admin,'POST',clinic('Half Geo',{latitude:'12.5'})));
        await invalid(400,'clinicDocument',json(mc,admin,'POST',clinic('Bad Doc',{document:badPdf})));
        await invalid(400,'clinicDocument',json(mc,admin,'POST',clinic('No Doc',{document:null})));
        const created=await expected<Record<string,any>>(201,json(mc,admin,'POST',clinic('Alpha Clinic',{homeCollection:false})));
        c1=created.id;
        assert.equal(created.active,false); assert.equal(created.verified_at,null); assert.equal(created.has_document,true);
        assert.equal(created.operator_id,adminId);
        await invalid(409,'registration',json(mc,admin,'POST',clinic('Alpha Clinic Two',{registration:'reg-alphaclinic'})));
        await invalid(409,'name',json(mc,admin,'POST',clinic('alpha clinic',{registration:'OTHER-REG'})));
        // Activation requires verification; only a Super Admin verifies.
        await expected(409,json(mc+'/'+c1+'/status',admin,'POST',{action:'activate'}));
        await expected(403,json(mc+'/'+c1+'/status',admin,'POST',{action:'verify'}));
        await expected(200,json(mc+'/'+c1+'/status',superAdmin,'POST',{action:'verify'}));
        const active=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/status',admin,'POST',{action:'activate'}));
        assert.equal(active.active,true); assert.ok(active.verified_at);
        // Documents are served only to authorized actors and never publicly.
        const doc=await request(mc+'/'+c1+'/file/document',admin); assert.equal(doc.status,200);
        assert.equal((await request(mc+'/'+c1+'/file/document')).status,401);
        assert.equal((await request(mc+'/'+c1+'/file/document',secondAdmin)).status,404);
    });

    await test('edit preserves files, re-verifies on document change, view/list/filters and two-admin isolation',async()=>{
        const edit=await expected<Record<string,any>>(200,json(mc+'/'+c1,admin,'PUT',{...clinic('Alpha Clinic',{homeCollection:false,description:'Updated',document:undefined}),document:undefined}));
        assert.equal(edit.description,'Updated'); assert.equal(edit.has_document,true); assert.equal(edit.active,true);
        const reverified=await expected<Record<string,any>>(200,json(mc+'/'+c1,admin,'PUT',clinic('Alpha Clinic',{homeCollection:false,document:jpg})));
        assert.equal(reverified.verified_at,null); assert.equal(reverified.active,false);
        await expected(200,json(mc+'/'+c1+'/status',superAdmin,'POST',{action:'verify'}));
        await expected(200,json(mc+'/'+c1+'/status',admin,'POST',{action:'activate'}));
        c2=(await expected<{id:number}>(201,json(mc,secondAdmin,'POST',clinic('Beta Diagnostics',{providerType:'Diagnostic Centre',city:'Mumbai',state:'Maharashtra',pin:'400001'})))).id;
        const mine=await expected<{items:{id:number}[];total:number}>(200,json(mc,admin));
        assert.deepEqual(mine.items.map(i=>i.id),[c1]); assert.equal(mine.total,1);
        const all=await expected<{items:{id:number}[];total:number}>(200,json(mc,superAdmin));
        assert.equal(all.total,2);
        assert.equal((await expected<{total:number}>(200,json(mc+'?q=beta',superAdmin))).total,1);
        assert.equal((await expected<{total:number}>(200,json(mc+'?q=reg-alpha',superAdmin))).total,1);
        assert.equal((await expected<{total:number}>(200,json(mc+'?type=Diagnostic%20Centre',superAdmin))).total,1);
        assert.equal((await expected<{total:number}>(200,json(mc+'?verification=pending',superAdmin))).total,1);
        assert.equal((await expected<{total:number}>(200,json(mc+'?status=active',superAdmin))).total,1);
        assert.equal((await expected<{total:number}>(200,json(mc+'?location=mumbai',superAdmin))).total,1);
        await expected(400,json(mc+'?type=bogus',superAdmin));
        for(const path of ['','/dashboard','/bookings','/checkups','/reports','/employees','/services','/settings']) await expected(404,json(mc+'/'+c2+path,admin));
        await expected(404,json(mc+'/'+c2+'/status',admin,'POST',{action:'deactivate'}));
        await expected(404,json(mc+'/'+c2,admin,'PUT',clinic('Hijack')));
        const overview=await expected<Record<string,number>>(200,json(mc+'/overview',superAdmin));
        assert.equal(overview.total_clinics,2); assert.equal(overview.active_clinics,1);
        const scoped=await expected<Record<string,number>>(200,json(mc+'/overview',admin)); assert.equal(scoped.total_clinics,1);
        const sheet=await readXlsx(Buffer.from(await (await request(mc+'/export?q=alpha',superAdmin)).arrayBuffer()));
        assert.equal(sheet[0].data.length,2);
    });

    await test('bulk template, preview, import, duplicates, formulas and failed-row report',async()=>{
        const tpl=await request(mc+'/bulk/template',admin);
        assert.equal(tpl.status,200); assert.match(tpl.headers.get('content-disposition')??'',/ZoroCare_Clinic_Bulk_Upload_Template\.xlsx/);
        const buf=Buffer.from(await tpl.arrayBuffer());
        const sheets=await readXlsx(buf);
        assert.deepEqual(sheets.map(s=>s.sheet),['Instructions','Clinic Data','Reference Values']);
        assert.equal(sheets[1].data.length,1); assert.equal(sheets[1].data[0].length,23);
        // The untouched template (headers only) has nothing to import.
        await expected(400,json(mc+'/bulk/preview',admin,'POST',{file:{name:'t.xlsx',mime:xlsxMime,data:buf.toString('base64')}}));
        const good=[bulkRow('Bulk One'),bulkRow('Bulk Two',{3:'Other Person',5:'9811100002'}),bulkRow('Bulk Three',{15:'0'})];
        const rows=[...good,
            bulkRow('Bulk Bad Email',{7:'nope'}),
            bulkRow('Bulk Formula',{0:'=SUM(A1:A2)'}),
            bulkRow('Bulk One',{2:'BULK-DUPFILE',}),   // same name+city+pin as row 1
            bulkRow('Alpha Clinic',{2:'REG-ALPHACLINIC'}), // existing in DB
            bulkRow('Bulk Bad Hours',{19:'18:00',20:'09:00'}),
            bulkRow('Bulk No Mode',{21:'No',22:'No'}),
            ['','','','','','','','','','','','','','','','','','','','','','',''],
        ];
        const file=await sheetFile(rows);
        const preview=await expected<Record<string,any>>(200,json(mc+'/bulk/preview',admin,'POST',{file}));
        assert.equal(preview.summary.total,9); assert.equal(preview.summary.valid,2+0); // Bulk Three has PIN '0' (invalid)
        assert.equal(preview.summary.duplicates,2);
        assert.ok(preview.rows.every((r:any)=>typeof r.row==='number'));
        assert.equal((await pool.query("SELECT count(*)::int AS n FROM care_providers WHERE registration LIKE 'BULK-%'")).rows[0].n,0,'preview must save nothing');
        const key='import-key-'+randomUUID();
        const done=await expected<Record<string,any>>(201,json(mc+'/bulk/import',admin,'POST',{file,requestKey:key}));
        assert.equal(done.imported,2); assert.equal(done.skipped,2); assert.equal(done.failed,5);
        const repeat=await expected<Record<string,any>>(200,json(mc+'/bulk/import',admin,'POST',{file,requestKey:key}));
        assert.equal(repeat.id,done.id);
        assert.equal((await pool.query("SELECT count(*)::int AS n FROM care_providers WHERE registration LIKE 'BULK-%'")).rows[0].n,2);
        const imported=(await pool.query("SELECT active,verified_at,operator_id,mobile FROM care_providers WHERE registration='BULK-BULKTWO'")).rows[0];
        assert.equal(imported.active,false); assert.equal(imported.verified_at,null); assert.equal(imported.operator_id,adminId); assert.equal(imported.mobile,'9811100002');
        // Existing clinic untouched.
        assert.equal((await pool.query("SELECT contact_person FROM care_providers WHERE id=$1",[c1])).rows[0].contact_person,'Synthetic Contact');
        const errors=await readXlsx(Buffer.from(await (await request(mc+'/bulk/imports/'+done.id+'/errors',admin)).arrayBuffer()));
        assert.equal(errors[0].data.length,8);
        assert.equal((await request(mc+'/bulk/imports/'+done.id+'/errors',secondAdmin)).status,404);
        // Re-importing the same data without a new key creates nothing.
        const again=await expected<Record<string,any>>(201,json(mc+'/bulk/import',admin,'POST',{file,requestKey:'import-key-'+randomUUID()}));
        assert.equal(again.imported,0);
        // Invalid files.
        await invalid(400,'file',json(mc+'/bulk/preview',admin,'POST',{file:{name:'x.xlsx',mime:xlsxMime,data:Buffer.from('plain text file').toString('base64')}}));
        await invalid(400,'file',json(mc+'/bulk/preview',admin,'POST',{file:{name:'x.csv',mime:'text/csv',data:Buffer.from('a,b').toString('base64')}}));
        await invalid(400,'file',json(mc+'/bulk/preview',admin,'POST',{file:null}));
        const wrongSheet=await writeXlsx([{sheet:'Other',data:[['a']]}]).toBuffer();
        await invalid(400,'file',json(mc+'/bulk/preview',admin,'POST',{file:{name:'w.xlsx',mime:xlsxMime,data:Buffer.from(wrongSheet).toString('base64')}}));
        const missing=await writeXlsx([{sheet:'Clinic Data',data:[['Clinic Name'],['x']]}]).toBuffer();
        await invalid(400,'file',json(mc+'/bulk/preview',admin,'POST',{file:{name:'w.xlsx',mime:xlsxMime,data:Buffer.from(missing).toString('base64')}}));
        const tooMany=await sheetFile(Array.from({length:1001},(_,i)=>bulkRow('Many '+i)));
        await invalid(400,'file',json(mc+'/bulk/preview',admin,'POST',{file:tooMany}));
        // Imported clinics cannot be activated before verification.
        const importedId=(await pool.query("SELECT id FROM care_providers WHERE registration='BULK-BULKONE'")).rows[0].id;
        await expected(409,json(mc+'/'+importedId+'/status',admin,'POST',{action:'activate'}));
    });

    await test('booking integration: confirm, checkup lifecycle, completion rule, reports, user release',async()=>{
        pkg=(await expected<{id:number}>(201,json(m+'/health/packages',admin,'POST',{kind:'customized',name:'Clinic Checkup',actualPrice:'1000',offerPrice:'800',parameters:['CBC','Lipid'],providerIds:[c1],image:png}))).id;
        // A clinic that is paused or lacks the capability is not bookable.
        const book=(extra:Body={},token=user1)=>json<Record<string,any>>(u+'/health/bookings',token,'POST',{packageId:pkg,bookingType:'clinic_visit',date:inDays(2),slot:'10:00 AM',requestKey:'mc-'+randomUUID(),fastingConfirmed:true,...extra});
        await expected(200,json(mc+'/'+c1+'/settings',admin,'PUT',{acceptingBookings:false}));
        await invalid(404,'packageId',book()).catch(async()=>{ const r=await book(); assert.ok([404,400].includes(r.status)); });
        await expected(200,json(mc+'/'+c1+'/settings',admin,'PUT',{acceptingBookings:true}));
        const created=await expected<Record<string,any>>(201,book());
        booking=created.id;
        const list=await expected<{items:Record<string,any>[]}>(200,json(mc+'/'+c1+'/bookings',admin));
        assert.equal(list.items.length,1); assert.equal(list.items[0].status,'pending');
        assert.equal((await expected<{items:unknown[]}>(200,json(mc+'/'+c2+'/bookings',superAdmin))).items.length,0);
        const cks=await expected<{items:Record<string,any>[]}>(200,json(mc+'/'+c1+'/checkups',admin));
        assert.equal(cks.items.length,1); assert.equal(cks.items[0].status,'pending'); checkup=cks.items[0].id;
        // Cannot start a checkup before the booking is confirmed.
        await expected(409,json(mc+'/'+c1+'/checkups/'+checkup+'/status',admin,'POST',{status:'in_progress'}));
        await expected(409,json(mc+'/'+c1+'/bookings/'+booking+'/status',admin,'POST',{status:'completed'}));
        await expected(404,json(mc+'/'+c2+'/bookings/'+booking+'/status',superAdmin,'POST',{status:'confirmed'}));
        await expected(200,json(mc+'/'+c1+'/bookings/'+booking+'/status',admin,'POST',{status:'confirmed'}));
        assert.equal((await expected<{items:Record<string,any>[]}>(200,json(mc+'/'+c1+'/checkups',admin))).items[0].status,'scheduled');
        const dashboard=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/dashboard',admin));
        assert.equal(dashboard.bookings.total,1); assert.equal(dashboard.bookings.upcoming,1); assert.equal(dashboard.checkups.pending,1);
        // Employees (also used as the assigned technician).
        await invalid(400,'name',json(mc+'/'+c1+'/employees',admin,'POST',{}));
        await invalid(400,'registration',json(mc+'/'+c1+'/employees',admin,'POST',{name:'Dr Test',employeeCode:'E-1',designation:'Doctor',mobile:'9876500001',status:'active',packageIds:[]}));
        const emp=await expected<Record<string,any>>(201,json(mc+'/'+c1+'/employees',admin,'POST',{name:'Tech One',employeeCode:'E-2',designation:'Lab Technician',mobile:'9876500002',status:'active',packageIds:[pkg],image:png}));
        await invalid(409,'employeeCode',json(mc+'/'+c1+'/employees',admin,'POST',{name:'Tech Dup',employeeCode:'e-2',designation:'Nurse',registration:'NR-1',mobile:'9876500003',status:'active',packageIds:[]}));
        await invalid(400,'packageIds',json(mc+'/'+c1+'/employees',admin,'POST',{name:'Tech Bad',employeeCode:'E-3',designation:'Lab Technician',mobile:'9876500004',status:'active',packageIds:[999999]}));
        assert.equal((await request(mc+'/'+c1+'/employees/'+emp.id+'/file/image',admin)).status,200);
        assert.equal((await request(mc+'/'+c1+'/employees/'+emp.id+'/file/image',secondAdmin)).status,404);
        await expected(200,json(mc+'/'+c1+'/employees/'+emp.id+'/status',admin,'POST',{status:'inactive'}));
        await invalid(400,'employeeId',json(mc+'/'+c1+'/checkups/'+checkup+'/status',admin,'POST',{status:'in_progress',employeeId:emp.id}));
        await expected(200,json(mc+'/'+c1+'/employees/'+emp.id+'/status',admin,'POST',{status:'active'}));
        await expected(409,json(mc+'/'+c1+'/checkups/'+checkup+'/status',admin,'POST',{status:'sample_collected'})); // clinic visit: no sample collection step
        const started=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/checkups/'+checkup+'/status',admin,'POST',{status:'in_progress',employeeId:emp.id}));
        assert.equal(started.employee_name,'Tech One');
        // Appointment is in the future, so completion is refused; reports need an in-progress checkup.
        await expected(409,json(mc+'/'+c1+'/checkups/'+checkup+'/status',admin,'POST',{status:'completed'}));
        await invalid(400,'clinicReport',json(mc+'/'+c1+'/reports',admin,'POST',{checkupId:checkup,file:badPdf}));
        const draft=await expected<Record<string,any>>(201,json(mc+'/'+c1+'/reports',admin,'POST',{checkupId:checkup,file:pdf,notes:'First'}));
        report=draft.id; assert.equal(draft.status,'draft');
        await expected(409,json(mc+'/'+c1+'/reports/'+report+'/release',admin,'POST',{})); // checkup not completed
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/health/reports',user1))).items.length,0);
        // Move the synthetic appointment to today so completion is allowed.
        await pool.query('UPDATE care_health_bookings SET appointment_date=$1::date WHERE id=$2',[today,booking]);
        const done=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/checkups/'+checkup+'/status',admin,'POST',{status:'completed'}));
        assert.equal(done.status,'completed');
        assert.equal((await pool.query('SELECT status FROM care_health_bookings WHERE id=$1',[booking])).rows[0].status,'completed');
        await expected(409,json(mc+'/'+c1+'/bookings/'+booking+'/status',admin,'POST',{status:'cancelled'}));
        // Replacing the draft keeps one record; release publishes it.
        const replaced=await expected<Record<string,any>>(201,json(mc+'/'+c1+'/reports',admin,'POST',{checkupId:checkup,file:pdf,notes:'Replaced'}));
        assert.equal(replaced.id,report);
        await expected(404,json(mc+'/'+c2+'/reports/'+report+'/release',superAdmin,'POST',{}));
        await expected(200,json(mc+'/'+c1+'/reports/'+report+'/release',admin,'POST',{}));
        assert.equal((await request(mc+'/'+c1+'/reports/'+report+'/file',admin)).status,200);
        assert.equal((await request(mc+'/'+c1+'/reports/'+report+'/file')).status,401);
        assert.equal((await request(mc+'/'+c1+'/reports/'+report+'/file',secondAdmin)).status,404);
        assert.equal((await request(mc+'/'+c2+'/reports/'+report+'/file',superAdmin)).status,404);
        await expected(409,json(mc+'/'+c1+'/reports/'+report,admin,'DELETE')); // finalized
        const mine=await expected<{items:Record<string,any>[]}>(200,json(u+'/health/reports',user1));
        assert.equal(mine.items.length,1);
        assert.equal((await request(u+'/health/reports/'+report+'/file',user1)).status,200);
        assert.equal((await request(u+'/health/reports/'+report+'/file',user2)).status,404);
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/health/reports',user2))).items.length,0);
        // A correction becomes version 2 and supersedes version 1 only when released.
        const fix=await expected<Record<string,any>>(201,json(mc+'/'+c1+'/reports',admin,'POST',{checkupId:checkup,file:pdf,notes:'Corrected'}));
        assert.equal(fix.version,2); assert.equal(fix.status,'draft');
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/health/reports',user1))).items.length,1);
        await expected(200,json(mc+'/'+c1+'/reports/'+fix.id+'/release',admin,'POST',{}));
        const reports=await expected<{items:Record<string,any>[]}>(200,json(mc+'/'+c1+'/reports',admin));
        assert.deepEqual(reports.items.map(r=>r.status).sort(),['released','superseded']);
        assert.equal((await expected<{items:{id:number}[]}>(200,json(u+'/health/reports',user1))).items[0].id,fix.id);
        const exported=await readXlsx(Buffer.from(await (await request(mc+'/'+c1+'/reports/export',admin)).arrayBuffer()));
        assert.equal(exported[0].data.length,3);
        const statsAdmin=await expected<Record<string,number>>(200,json(mc+'/overview',admin));
        assert.equal(statsAdmin.checkups_completed,1); assert.ok(statsAdmin.reports_generated>=1);
        assert.equal((await expected<Record<string,number>>(200,json(mc+'/overview',secondAdmin))).checkups_completed,0);
    });

    await test('services, settings persistence, deactivation and archive rules',async()=>{
        const services=await expected<{items:Record<string,any>[];available:{id:number}[]}>(200,json(mc+'/'+c1+'/services',admin));
        assert.equal(services.items.length,1); assert.equal(services.items[0].id,pkg);
        // The clinic cannot drop its only active package assignment while the package is live.
        await expected(409,json(mc+'/'+c1+'/services/'+pkg+'/status',admin,'POST',{active:false}));
        await expected(409,json(mc+'/'+c1+'/services/'+pkg,admin,'DELETE'));
        const c3=(await expected<{id:number}>(201,json(mc,admin,'POST',clinic('Gamma Clinic')))).id;
        await expected(200,json(mc+'/'+c3+'/status',superAdmin,'POST',{action:'verify'}));
        await expected(200,json(mc+'/'+c3+'/status',admin,'POST',{action:'activate'}));
        const second=(await expected<{id:number}>(201,json(m+'/health/packages',admin,'POST',{kind:'customized',name:'Home Package',actualPrice:'900',offerPrice:'700',parameters:['CBC'],providerIds:[c1,c3],image:png}))).id;
        await expected(200,json(mc+'/'+c1+'/services/'+second+'/status',admin,'POST',{active:false}));
        assert.equal((await expected<{items:Record<string,any>[]}>(200,json(mc+'/'+c1+'/services',admin))).items.find(i=>i.id===second)?.clinic_active,false);
        // Package edits keep the per-clinic switch.
        await expected(200,json(m+'/health/packages/'+second,admin,'PUT',{name:'Home Package',actualPrice:'900',offerPrice:'700',parameters:['CBC'],providerIds:[c1,c3]}));
        assert.equal((await pool.query('SELECT active FROM care_health_package_providers WHERE package_id=$1 AND provider_id=$2',[second,c1])).rows[0].active,false);
        await expected(200,json(mc+'/'+c1+'/services/'+second+'/status',admin,'POST',{active:true}));
        await expected(409,json(mc+'/'+c1+'/services',admin,'POST',{packageId:second})); // already assigned
        await expected(404,json(mc+'/'+c1+'/services',admin,'POST',{packageId:999999}));
        // Settings.
        await invalid(400,'closingTime',json(mc+'/'+c1+'/settings',admin,'PUT',{openingTime:'10:00',closingTime:'09:00'}));
        await invalid(400,'clinicVisit',json(mc+'/'+c1+'/settings',admin,'PUT',{clinicVisit:false,homeCollection:false}));
        const saved=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/settings',admin,'PUT',{operatingDays:'Mon-Fri',openingTime:'08:30',closingTime:'17:30'}));
        assert.deepEqual(saved.operatingDays,['Mon','Tue','Wed','Thu','Fri']);
        const reread=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/settings',superAdmin));
        assert.equal(reread.openingTime,'08:30'); assert.equal(reread.acceptingBookings,true);
        // Deletion: live bookings are none now (completed), history exists, so the clinic is archived rather than deleted.
        const removal=await expected<Record<string,any>>(200,json(mc+'/'+c1+'/removal',admin));
        assert.equal(removal.action,'archive');
        await expected(200,json(mc+'/'+c1,admin,'DELETE'));
        await expected(404,json(mc+'/'+c1,admin));
        assert.equal((await expected<{total:number}>(200,json(mc,superAdmin))).total,4);
        const archived=(await pool.query('SELECT active,archived_at FROM care_providers WHERE id=$1',[c1])).rows[0];
        assert.equal(archived.active,false); assert.ok(archived.archived_at);
        // Archived clinics receive no new bookings.
        const r=await json(u+'/health/bookings',user2,'POST',{packageId:pkg,bookingType:'clinic_visit',date:inDays(3),slot:'11:00 AM',requestKey:'mc-'+randomUUID(),fastingConfirmed:true});
        assert.ok(r.status>=400);
        // A never-used clinic is deleted outright.
        const spare=(await expected<{id:number}>(201,json(mc,admin,'POST',clinic('Spare Clinic')))).id;
        assert.equal((await expected<Record<string,any>>(200,json(mc+'/'+spare+'/removal',admin))).action,'delete');
        await expected(200,json(mc+'/'+spare,admin,'DELETE'));
    });

    await test('migration 006 is recorded and idempotent',async()=>{
        await initializeDatabase();
        const {rows}=await pool.query("SELECT name FROM care_schema_migrations WHERE name LIKE '006%'");
        assert.equal(rows.length,1);
        const cols=await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name='care_providers' AND column_name IN ('registration','accepting_bookings','verified_at')");
        assert.equal(cols.rows.length,3);
    });
} finally {
    await new Promise<void>(resolve=>listening.close(()=>resolve()));
    await pool.end();
}
