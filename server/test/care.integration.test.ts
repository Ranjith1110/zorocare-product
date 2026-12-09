import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { realpathSync } from 'node:fs';
import { test } from 'node:test';
import bcrypt from 'bcrypt';
import readXlsx from 'read-excel-file/node';
import writeXlsx from 'write-excel-file/node';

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
const {default:pool}=await import('../src/config/db.js');
const {app}=await import('../src/app.js');
const {migrateCare}=await import('../src/care/migrate.js');
const {initSuperAdminDb}=await import('../src/models/superadmin/saAuthModel.js');
const {initUsersDb}=await import('../src/models/superadmin/saUserModel.js');
const {initUserDependentsDb}=await import('../src/models/user/userDependentModel.js');
const {initUserBookingsDb}=await import('../src/models/user/userBookingModel.js');
const {initUserSubscriptionsDb}=await import('../src/models/user/userSubscriptionModel.js');
const {initCorporateDb}=await import('../src/models/superadmin/saCorporateModel.js');
const {initInsuranceBrokersDb}=await import('../src/models/superadmin/saInsuranceBrokerModel.js');

const fixturePassword='Synthetic-test-password-2026';
const png={name:'fixture.png',mime:'image/png',data:(await sharp({create:{width:12,height:12,channels:3,background:'black'}}).png().toBuffer()).toString('base64')};
const pdf=await PDFDocument.create();
pdf.addPage();
const document={name:'licence.pdf',mime:'application/pdf',data:Buffer.from(await pdf.save()).toString('base64')};
const csvFile=(data:string)=>({name:'inventory.csv',mime:'text/csv',data});

type Body = Record<string,unknown>;
const listening=app.listen(0,'127.0.0.1');
type Reply<T>={status:number;data:T;message?:string;fields?:Record<string,string>};

try {
    await once(listening,'listening');
    const address=listening.address();
    if(!address||typeof address==='string') throw new Error('Isolated API is unavailable.');
    const base='http://127.0.0.1:'+address.port;
    for(const init of [initSuperAdminDb,initUsersDb,initUserDependentsDb,initUserBookingsDb,initUserSubscriptionsDb,initCorporateDb,initInsuranceBrokersDb]) await init();
    await migrateCare();
    await migrateCare();
    const password=await bcrypt.hash(fixturePassword,10);
    await pool.query("INSERT INTO super_admins(email,password,role) VALUES('super@example.invalid',$1,'Super Admin')",[password]);
    await pool.query(`INSERT INTO admins(name,email,password,permissions) VALUES
        ('Clinical operator','operator@example.invalid',$1,'{"manageServices":true,"clinicalAccess":true,"verifyPharmacyOrders":true}'),
        ('Second operator','admin2@example.invalid',$1,'{"manageServices":true}'),
        ('Restricted operator','restricted@example.invalid',$1,'{}')`,[password]);
    await pool.query(`INSERT INTO platform_users(name,phone,email,password) VALUES
        ('Synthetic user A','9000000001','user1@example.invalid',$1),('Synthetic user B','9000000002','user2@example.invalid',$1)`,[password]);
    await pool.query("INSERT INTO corporates(name,spoc_name,email,contact,location,employee_count,password) VALUES('Synthetic corporate','Contact','corporate@example.invalid','9000000003','Synthetic city','1',$1)",[password]);
    await pool.query("INSERT INTO insurance_brokers(name,email,password) VALUES('Synthetic broker','broker@example.invalid',$1)",[password]);

    async function request(path:string,token='',method='GET',body?:Body,room?:string) {
        const headers:Record<string,string>={};
        if(token)headers.Authorization='Bearer '+token;
        if(body)headers['Content-Type']='application/json';
        if(room)headers['X-Care-Room']=room;
        return fetch(base+path,{method,headers,body:body&&JSON.stringify(body)});
    }
    async function json<T>(path:string,token='',method='GET',body?:Body,room?:string):Promise<Reply<T>> {
        const response=await request(path,token,method,body,room);
        const payload=await response.json();
        return {status:response.status,data:payload.data,message:payload.message,fields:payload.fields};
    }
    async function expected<T>(code:number,response:Promise<Reply<T>>) {
        const r=await response;
        assert.equal(r.status,code,r.message??'Unexpected response');
        return r.data;
    }
    async function invalid(code:number, field:string, response:Promise<Reply<unknown>>) {
        const result=await response;
        assert.equal(result.status,code,result.message??'Unexpected status');
        assert.equal(typeof result.fields?.[field],'string','Expected field error for '+field);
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
    const user=await login('/api/user/auth/login','user1@example.invalid');
    const otherUser=await login('/api/user/auth/login','user2@example.invalid');
    const corporate=await login('/api/corporate/auth/login','corporate@example.invalid');
    const broker=await login('/api/insurance/auth/login','broker@example.invalid');
    const m='/api/care/management';
    const u='/api/care/user';
    const d='/api/care/doctor';
    let doc=0;
    let docToken='';
    let videoConsultation=0;
    let rx=0;
    let store=0;
    let medicine=0;
    let prescriptionMedicine=0;
    let expired=0;

    async function onboardDoctor(email:string,registration:string,mobile:string){
        return expected<{id:number}>(201,json(m+'/doctors',admin,'POST',{name:'Synthetic Doctor',email,mobile,registration,
            specialty:'General Physician',photo:png,certificate:png,signature:png}));
    }
    async function activate(id:number,email:string) {
        await expected(409,json(m+'/doctors/'+id+'/status',admin,'POST',{action:'activate'}));
        await expected(200,json(m+'/doctors/'+id+'/status',admin,'POST',{action:'verify'}));
        await expected(200,json(m+'/doctors/'+id+'/status',admin,'POST',{action:'activate'}));
        const offer=await expected<{code:string}>(200,json(m+'/doctors/'+id+'/activation',admin,'POST',{}));
        await expected(200,json(d+'/auth/activate','','POST',{code:offer.code,password:fixturePassword}));
        await expected(400,json(d+'/auth/activate','','POST',{code:offer.code,password:fixturePassword}));
        return login(d+'/auth/login',email);
    }
    async function book(name:string,mode:'voice'|'video',dependentId?:number) {
        const payment=mode==='voice'?{}:{paymentType:'Paid',amount:249};
        const booking=await expected<{id:number;payment_type:string;amount:string|number}>(201,json('/api/user/bookings',user,'POST',{
            serviceId:'tele-consultation',serviceTitle:'Tele consultation',consultationType:'Video Consultation',patientName:name,
            bookingDate:'2026-12-09',bookingTime:'18:00',dependentId,...payment,
        }));
        if(mode==='voice') {
            assert.equal(booking.payment_type,'Paid');
            assert.equal(Number(booking.amount),0);
        }
        return expected<{id:number}>(201,json(u+'/consultations',user,'POST',{bookingId:booking.id,mode,specialty:'General Physician',dependentId}));
    }
    await test('required role and current operational permission gates',async()=>{
        await expected(401,json('/api/superadmin/admins'));
        await expected(403,json('/api/superadmin/admins',admin));
        await expected(200,json('/api/superadmin/admins',superAdmin));
        await expected(403,json(m+'/doctors',restricted));
        await expected(403,json(d+'/profile',user));
        for(const who of [corporate,broker,admin,superAdmin]) await expected(403,json('/api/user/dependents',who));
        await expected(200,json('/api/corporate/auth/profile',corporate));
    });
    await test('doctor onboarding, documents, verification, activation and scope',async()=>{
        doc=(await onboardDoctor('doctor@example.invalid','TEST-1001','9000000021')).id;
        assert.equal((await request(m+'/doctors/'+doc+'/file/certificate',admin)).status,200);
        assert.equal((await request(m+'/doctors/'+doc+'/file/certificate',secondAdmin)).status,404);
        assert.equal((await request(m+'/doctors/'+doc+'/file/signature',admin)).status,400);
        assert.equal((await request(m+'/doctors/'+doc+'/file/certificate',user)).status,403);
        docToken=await activate(doc,'doctor@example.invalid');
        await expected(403,json(m+'/doctors',docToken));
        await expected(200,json(d+'/profile/availability',docToken,'PUT',{available:true}));
    });
    await test('doctor field validation, safe files, duplicate contact and edit without re-upload',async()=>{
        const valid={name:'தமிழ் மருத்துவர்',mobile:'9000000021',email:' doctor@example.invalid ',registration:'TEST-1001',
            specialty:'General Physician'};
        const upload={photo:png,certificate:png,signature:png};
        const path=m+'/doctors/'+doc;
        const baseline=await pool.query('SELECT kind,content FROM care_doctor_files WHERE doctor_id=$1 ORDER BY kind',[doc]);
        await expected(200,json(path,admin,'PUT',valid));
        const preserved=await pool.query('SELECT kind,content FROM care_doctor_files WHERE doctor_id=$1 ORDER BY kind',[doc]);
        assert.deepEqual(preserved.rows,baseline.rows);
        await invalid(400,'name',json(path,admin,'PUT',{...valid,name:'   '}));
        await invalid(400,'name',json(path,admin,'PUT',{...valid,name:'Name\0X'}));
        await invalid(400,'email',json(path,admin,'PUT',{...valid,email:'wrong@host'}));
        await invalid(400,'mobile',json(path,admin,'PUT',{...valid,mobile:'+91 5123456789'}));
        await invalid(400,'specialty',json(path,admin,'PUT',{...valid,specialty:'Unknown specialty'}));
        await invalid(400,'registration',json(path,admin,'PUT',{...valid,registration:'////'}));
        await invalid(409,'mobile',json(m+'/doctors',admin,'POST',{...valid,...upload,mobile:'+91 9000000021',
            email:'another@example.invalid',registration:'TEST-5001'}));
        await invalid(409,'email',json(m+'/doctors',admin,'POST',{...valid,...upload,mobile:'9000000055',
            registration:'TEST-5001'}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{...png,name:'photo.svg'}}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{...png,name:'photo.exe.png'}}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{...png,mime:'image/jpeg'}}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{name:'pixel.jpg',mime:'image/jpeg',data:png.data}}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{...png,data:''}}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{...png,data:Buffer.alloc(1048577).toString('base64')}}));
        await invalid(400,'photo',json(path,admin,'PUT',{...valid,photo:{...png,
            data:Buffer.from(png.data,'base64').subarray(0,28).toString('base64')}}));
        await invalid(400,'certificate',json(path,admin,'PUT',{...valid,certificate:{...document,data:Buffer.from('%PDF-1.7\n%%EOF').toString('base64')}}));
        await expected(404,json(path,secondAdmin,'PUT',{...valid,photo:png}));
        await expected(403,json(path,user,'PUT',{...valid,photo:png}));
        await invalid(400,'code',json(d+'/auth/activate','','POST',{code:'short',password:fixturePassword}));
        await invalid(400,'password',json(d+'/auth/activate','','POST',{code:'A'.repeat(43),password:'short'}));
        await invalid(400,'bookingDate',json('/api/user/bookings',user,'POST',{serviceId:'tele-consultation',
            serviceTitle:'Tele consultation',consultationType:'General Physician',bookingDate:'2026-02-30',bookingTime:'24:00',
            paymentType:'Paid',amount:249}));
        await invalid(400,'mode',json(u+'/consultations',user,'POST',{bookingId:1,specialty:'General Physician',mode:'other'}));
    });
    await test('assigned video and voice rooms, participant scope, and lifecycle',async()=>{
        const family=await expected<{id:number}>(201,json('/api/user/dependents',user,'POST',
            {name:'Synthetic dependent',relation:'Child',age:15,gender:'Other',phone:'9000000041'}));
        videoConsultation=(await book('Synthetic dependent','video',family.id)).id;
        const path='/consultations/'+videoConsultation;
        await expected(404,json(u+path,otherUser));
        await expected(404,json(m+path,secondAdmin));
        await expected(409,json(u+path+'/room',user,'POST',{}));
        const attempts=await Promise.all([json(d+path+'/status',docToken,'PUT',{status:'accepted'}),json(d+path+'/status',docToken,'PUT',{status:'accepted'})]);
        assert.deepEqual(attempts.map(r=>r.status).sort(),[200,409]);
        const room=await expected<{token:string;mode:string}>(200,json(u+path+'/room',user,'POST',{}));
        assert.equal(room.mode,'video');
        await expected(200,json(d+path+'/room',docToken,'POST',{}));
        await expected(401,json(u+path+'/signals',user));
        await expected(201,json(u+path+'/signals',user,'POST',{type:'hello'},room.token));
        await expected(200,json(d+path+'/status',docToken,'PUT',{status:'in_progress'}));
        await expected(200,json(d+path+'/status',docToken,'PUT',{status:'completed'}));
        await expected(409,json(u+path+'/room',user,'POST',{}));
        const second=(await onboardDoctor('doctor2@example.invalid','TEST-1002','9000000022')).id;
        const secondDoctor=await activate(second,'doctor2@example.invalid');
        await expected(404,json(d+path,secondDoctor));
        const voice=(await book('Self','voice')).id;
        await expected(200,json(d+'/consultations/'+voice+'/status',docToken,'PUT',{status:'accepted'}));
        const voiceRoom=await expected<{mode:string}>(200,json(u+'/consultations/'+voice+'/room',user,'POST',{}));
        assert.equal(voiceRoom.mode,'voice');
        await expected(200,json(u+'/consultations/'+voice+'/status',user,'PUT',{status:'cancelled'}));
    });
    await test('draft, immutable issuance, dependent visibility and private PDF',async()=>{
        const path='/prescriptions/'+videoConsultation;
        const prescription={assessment:'Synthetic assessment',notes:'Internal test note',advice:'Synthetic advice',followUp:'',
            medicines:[{name:'Synthetic medicine',strength:'Test strength',dosage:'Test clinician field',frequency:'Test frequency',duration:'Test duration',route:'',instructions:''}]};
        await expected(200,json(d+path,docToken,'PUT',{...prescription,assessment:'',medicines:[{name:'Draft item'}]}));
        await invalid(400,'medicines.0.dosage',json(d+path,docToken,'PUT',{...prescription,reviewed:true,submit:true,
            medicines:[{name:'Unfinished item'}]}));
        await expected(200,json(d+path,docToken,'PUT',prescription));
        await expected(404,json(u+path,user));
        assert.equal((await request(d+path+'/preview',docToken,'POST',prescription)).headers.get('content-type'),'application/pdf');
        await expected(400,json(d+path,docToken,'PUT',{...prescription,submit:true}));
        await expected(200,json(d+path,docToken,'PUT',{...prescription,submit:true,reviewed:true}));
        await expected(409,json(d+path,docToken,'PUT',prescription));
        await expected(404,json(u+path,otherUser));
        await expected(403,json(m+path,superAdmin));
        const doc=await expected<{notes:string}>(200,json(u+path,user));
        assert.equal(doc.notes,'');
        const pdfResponse=await request(u+path+'/pdf',user);
        assert.equal(pdfResponse.status,200);
        assert.equal(Buffer.from(await pdfResponse.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
        assert.equal((await request(u+path+'/pdf',otherUser)).status,404);
        rx=(await expected<{items:{id:number}[]}>(200,json(u+'/prescriptions',user))).items[0].id;
    });
    const inventory={name:'Synthetic medicine',generic:'',brand:'',category:'Synthetic category',manufacturer:'Synthetic Manufacturer',
        strength:'Test strength',form:'Tablet',pack:'1 pack',batch:'TEST1',expiry:'2099-01-01',mrp:'120.00',price:'99.95',stock:5,requiresRx:false,active:true};
    await test('verified store, inventory and safe CSV/XLSX imports',async()=>{
        store=(await expected<{id:number}>(201,json(m+'/stores',admin,'POST',{name:'Synthetic store',contact:'Synthetic contact',mobile:'9000000060',
            email:'store@example.invalid',licence:'TEST-STORE-1001',document,gst:'',address:'Synthetic store address',locality:'Synthetic locality',
            city:'Synthetic city',district:'Synthetic district',state:'Karnataka',pin:'560001',hours:'10–18'}))).id;
        await expected(409,json(m+'/stores/'+store+'/status',admin,'POST',{action:'activate'}));
        await expected(200,json(m+'/stores/'+store+'/status',admin,'POST',{action:'verify'}));
        await expected(200,json(m+'/stores/'+store+'/status',admin,'POST',{action:'activate'}));
        assert.equal((await request(m+'/stores/'+store+'/licence',secondAdmin)).status,404);
        medicine=(await expected<{id:number}>(201,json(m+'/inventory/'+store,admin,'POST',inventory))).id;
        prescriptionMedicine=(await expected<{id:number}>(201,json(m+'/inventory/'+store,admin,'POST',{...inventory,batch:'TEST2',requiresRx:true}))).id;
        expired=(await expected<{id:number}>(201,json(m+'/inventory/'+store,admin,'POST',{...inventory,batch:'EXPIRED',expiry:'2000-01-01'}))).id;
        const baseline=await expected<{items:{id:number;version:number}[]}>(200,json(m+'/inventory?store='+store,admin));
        const current=baseline.items.find(item=>item.id===medicine);
        assert(current);
        await expected(200,json(m+'/inventory/'+store+'/'+medicine,admin,'PUT',{...inventory,version:current.version}));
        await expected(409,json(m+'/inventory/'+store+'/'+medicine,admin,'PUT',{...inventory,version:current.version}));
        const columns='name,generic,brand,category,manufacturer,strength,form,pack,batch,expiry,mrp,price,stock,requiresRx,active';
        const row=['Bulk medicine','','','Category','Synthetic', 'Test strength','Tablet','Test pack','Bulk1','2099-01-01','120','100','3','FALSE','TRUE'];
        const csv=Buffer.from(columns+'\n'+row.join(',')+'\n').toString('base64');
        await expected(201,json(m+'/inventory/'+store+'/upload',admin,'POST',csvFile(csv)));
        const excel=(await writeXlsx([columns.split(','),[...row.slice(0,8),'Bulk2',...row.slice(9)]]).toBuffer()).toString('base64');
        await expected(201,json(m+'/inventory/'+store+'/upload',admin,'POST',{name:'inventory.xlsx',mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',data:excel}));
        const bad=Buffer.from(columns+'\nInvalid row').toString('base64');
        const invalid=await expected<{added:number;errors:unknown[]}>(200,json(m+'/inventory/'+store+'/upload',admin,'POST',csvFile(bad)));
        assert.equal(invalid.added,0);
        assert(invalid.errors.length>0);
        const available=await expected<{items:{id:number}[]}>(200,json(u+'/pharmacy?pin=560001',user));
        assert.equal(available.items.length,4);
        const wrong=await expected<{items:unknown[]}>(200,json(u+'/pharmacy?pin=560002',user));
        assert.equal(wrong.items.length,0);
    });
    await test('store and inventory field errors, import row detail, and report validation',async()=>{
        const storeInput={name:'Synthetic store',contact:'Synthetic contact',mobile:'9000000060',email:'store@example.invalid',
            licence:'TEST-STORE-1001',gst:'',address:'Synthetic store address',locality:'Synthetic locality',
            city:'Synthetic city',district:'Synthetic district',state:'Karnataka',pin:'560001',hours:'10–18'};
        const path=m+'/stores/'+store;
        await expected(200,json(path,admin,'PUT',{...storeInput,contact:'தமிழ் தொடர்பு'}));
        const file=await request(path+'/licence',admin);
        assert.equal(file.status,200);
        assert.equal(Buffer.from(await file.arrayBuffer()).toString('base64'),document.data);
        await invalid(400,'pin',json(path,admin,'PUT',{...storeInput,pin:'12xyz'}));
        await invalid(400,'gst',json(path,admin,'PUT',{...storeInput,gst:'abc'}));
        await invalid(400,'latitude',json(path,admin,'PUT',{...storeInput,latitude:'91.0'}));
        await invalid(400,'hours',json(path,admin,'PUT',{...storeInput,hours:'Mon 24:99'}));
        await invalid(400,'state',json(path,admin,'PUT',{...storeInput,state:'Unknown'}));
        await invalid(400,'price',json(m+'/inventory/'+store,admin,'POST',{...inventory,price:'-1'}));
        await invalid(400,'price',json(m+'/inventory/'+store,admin,'POST',{...inventory,price:'2e1'}));
        await invalid(400,'price',json(m+'/inventory/'+store,admin,'POST',{...inventory,price:'121.999'}));
        await invalid(400,'stock',json(m+'/inventory/'+store,admin,'POST',{...inventory,stock:-1}));
        await invalid(400,'expiry',json(m+'/inventory/'+store,admin,'POST',{...inventory,expiry:'2026-02-29'}));
        await invalid(400,'requiresRx',json(m+'/inventory/'+store,admin,'POST',{...inventory,requiresRx:'maybe'}));
        const upload=m+'/inventory/'+store+'/upload';
        const header='name,generic,brand,category,manufacturer,strength,form,pack,batch,expiry,mrp,price,stock,requiresRx,active';
        const row='Synthetic batch,,,,Synthetic maker,Strength,Tablet,Pack,new,2099-01-01,120,bad,-10,FALSE,TRUE';
        await invalid(400,'file',json(upload,admin,'POST',csvFile(Buffer.from('old,headers\nrow').toString('base64'))));
        const rowErrors=await expected<{added:number;errors:{row:number;column:string;value:string}[]}>(200,
            json(upload,admin,'POST',csvFile(Buffer.from(header+'\n\n'+row).toString('base64'))));
        assert.equal(rowErrors.added,0);
        assert(rowErrors.errors.some(item=>item.row===3&&item.column==='stock'&&item.value==='-10'));
        assert(rowErrors.errors.some(item=>item.row===3&&item.column==='price'&&item.value==='bad'));
        const goodRow='Another medicine,,,Category,Maker,Strength,Tablet,Pack,copy,2099-01-01,120,80,2,FALSE,TRUE';
        const duplicate=await expected<{added:number;errors:{row:number;column:string}[]}>(200,
            json(upload,admin,'POST',csvFile(Buffer.from(header+'\n'+goodRow+'\n'+goodRow).toString('base64'))));
        assert.equal(duplicate.added,0);
        assert(duplicate.errors.some(item=>item.row===3&&item.column==='batch'));
        const formula=await expected<{added:number;errors:{column:string}[]}>(200,
            json(upload,admin,'POST',csvFile(Buffer.from(header+'\n'+goodRow.replace('Another medicine','=1+1')).toString('base64'))));
        assert.equal(formula.added,0);
        assert(formula.errors.some(item=>item.column==='name'));
        const existing=goodRow.replace('Another medicine,,,Category,Maker,Strength,Tablet,Pack,copy',
            'Synthetic medicine,,,Category,Maker,Test strength,Tablet,1 pack,TEST1');
        const rollback=await expected<{added:number;errors:{row:number;column:string}[]}>(200,
            json(upload,admin,'POST',csvFile(Buffer.from(header+'\n'+goodRow+'\n'+existing).toString('base64'))));
        assert.equal(rollback.added,0);
        assert(rollback.errors.some(item=>item.row===3&&item.column==='batch'));
        const rolledBack=await pool.query("SELECT 1 FROM care_inventory WHERE store_id=$1 AND batch='copy'",[store]);
        assert.equal(rolledBack.rowCount,0);
        await invalid(400,'file',json(upload,admin,'POST',{name:'renamed.xlsx',mime:'application/zip',data:Buffer.from('not a workbook').toString('base64')}));
        await invalid(400,'end',json(m+'/reports?start=2026-04-01&end=2026-03-01',admin));
        await invalid(400,'pin',json(u+'/pharmacy?pin=001234',user));
    });
    await test('canonical pricing, concurrent inventory, review, cancellation and exports',async()=>{
        const body=(id:number,quantity:number)=>({storeId:store,pin:'560001',address:'Synthetic delivery address',
            requestKey:randomUUID(),items:[{id,quantity,price:1}],total:1});
        await expected(409,json(u+'/orders',user,'POST',body(expired,1)));
        await invalid(400,'items.0.quantity',json(u+'/orders',user,'POST',body(medicine,0)));
        await invalid(400,'address',json(u+'/orders',user,'POST',{...body(medicine,1),address:'    '}));
        const held=await Promise.all([json<{id:number;total:string}>(u+'/orders',user,'POST',body(medicine,4)),
            json<{id:number;total:string}>(u+'/orders',otherUser,'POST',body(medicine,4))]);
        assert.deepEqual(held.map(o=>o.status).sort(),[201,409]);
        const index=held.findIndex(r=>r.status===201);
        const winner=index===0?user:otherUser;
        const outsider=index===0?otherUser:user;
        const first=held[index].data;
        assert.equal(first.total,'39980');
        await expected(404,json(u+'/orders/'+first.id,outsider));
        await expected(404,json(m+'/orders/'+first.id,secondAdmin));
        await expected(200,json(u+'/orders/'+first.id+'/status',winner,'PUT',{status:'cancelled'}));
        const stock=await pool.query('SELECT stock FROM care_inventory WHERE id=$1',[medicine]);
        assert.equal(stock.rows[0].stock,5);
        await expected(400,json(u+'/orders',user,'POST',body(prescriptionMedicine,1)));
        await expected(404,json(u+'/orders',otherUser,'POST',{...body(prescriptionMedicine,1),prescriptionId:rx}));
        const purchase={...body(prescriptionMedicine,1),prescriptionId:rx};
        const placed=await expected<{id:number}>(201,json(u+'/orders',user,'POST',purchase));
        const retry=await expected<{id:number}>(200,json(u+'/orders',user,'POST',purchase));
        assert.equal(placed.id,retry.id);
        const order=m+'/orders/'+placed.id;
        await expected(409,json(order+'/status',admin,'PUT',{status:'confirmed'}));
        await expected(403,json(order+'/review',superAdmin));
        await expected(200,json(order+'/review',admin));
        await expected(200,json(order+'/verify-prescription',admin,'POST',{attested:true}));
        for(const status of ['confirmed','processing','ready','out_for_delivery','delivered']) {
            await expected(200,json(order+'/status',admin,'PUT',{status}));
        }
        const report=await expected<{totals:{orders:number;order_value:string;units:string}}>(200,json(m+'/reports?status=delivered',admin));
        assert.equal(report.totals.orders,1);
        assert.equal(report.totals.order_value,'9995');
        assert.equal(report.totals.units,'1');
        const pdf=await request(m+'/reports/export/pdf?status=delivered',admin);
        assert.equal(pdf.status,200);
        assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
        const xlsx=await request(m+'/reports/export/xlsx?status=delivered',admin);
        assert.equal(xlsx.status,200);
        const sheets=await readXlsx(Buffer.from(await xlsx.arrayBuffer()));
        assert.equal(sheets.length,8);
    });
} finally {
    await new Promise<void>(resolve=>listening.close(()=>resolve()));
    await pool.end();
}
