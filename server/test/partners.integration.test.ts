import sharp from 'sharp';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { realpathSync } from 'node:fs';
import { test } from 'node:test';
import bcrypt from 'bcrypt';
import readXlsx from 'read-excel-file/node';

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

    const sql = (text:string,params:unknown[]=[])=>pool.query(text,params);
    const day=(offset:number)=>new Date(Date.now()+330*60000+offset*86400000).toISOString().slice(0,10);
    const pdfBlob={name:'doc.pdf',mime:'application/pdf',data:Buffer.from('not a pdf').toString('base64')};
    const eventsFor=async(type:string,id:number)=>(await sql('SELECT action FROM care_events WHERE entity_type=$1 AND entity_id=$2 ORDER BY id',[type,id])).rows.map((r:{action:string})=>r.action);
    const sheetRows=async(response:Response)=>{const parsed=await readXlsx(Buffer.from(await response.arrayBuffer())) as unknown as ({data:unknown[][]}[]|unknown[][]);return (Array.isArray(parsed[0])?parsed:(parsed as {data:unknown[][]}[])[0].data) as unknown[][];};
    let counter=0;
    const partnerBody=(service:string,extra:Body={})=>{
        counter++;
        return {name:'Synthetic '+service+' partner '+counter,contactPerson:'Contact Person',mobile:'91000002'+String(counter).padStart(2,'0'),altMobile:'',email:service+counter+'@example.invalid',
            registration:'REG-'+service.toUpperCase()+'-'+counter,address:'12 Synthetic Road',locality:'Central',city:'Bengaluru',district:'Bengaluru Urban',state:'Karnataka',pin:'560001',
            latitude:'12.9716',longitude:'77.5946',partnerDocument:png,partnerImage:jpg,
            ...(service==='ambulance'?{ambulanceTypes:['Basic Life Support','ICU Ambulance'],availability:'available',coverage:['Bengaluru','560']}
                :{services:service==='dental'?['Teeth Cleaning','Root Canal Treatment']:service==='eye'?['Vision Checkup','Cataract Consultation']:['Eye Testing'],hours:'09:00–18:00'}),...extra};
    };
    const onboard=async(service:string,token=admin,extra:Body={})=>{
        const body=partnerBody(service,extra);
        const id=(await expected<{id:number}>(201,json(m+'/partners/'+service,token,'POST',body))).id;
        return {id,body};
    };
    const activate=async(service:string,id:number,token=admin)=>{
        await expected(200,json(m+'/partners/'+service+'/'+id+'/status',token,'POST',{action:'verify'}));
        await expected(200,json(m+'/partners/'+service+'/'+id+'/status',token,'POST',{action:'activate'}));
    };
    const ambulanceRequest=(token:string,extra:Body={},key=randomUUID())=>json<{id:number;status:string;reference:string}>(u+'/ambulance/requests',token,'POST',
        {contact:'9000000001',ambulanceType:'Basic Life Support',pickupAddress:'5 Synthetic Lane',pickupCity:'Bengaluru',pickupPin:'560001',pickupLatitude:'12.97',pickupLongitude:'77.59',
            destination:'Synthetic Hospital',notes:'',requestKey:key,...extra});

    await test('an empty database reports zero for every service and no records',async()=>{
        type Overview={services:{partners:Record<string,{partners:number;active_partners:number}>;requests:Record<string,{requests:number;open:number}>;nri:{packages:number;leads:number};optical:{lenses:number;orders:number}}};
        const empty=await expected<Overview>(200,json(m+'/catalog',superAdmin));
        for(const service of ['ambulance','dental','eye','optical']) assert.deepEqual(empty.services.partners[service],{service,partners:0,active_partners:0});
        for(const service of ['ambulance','dental','eye']) assert.equal(empty.services.requests[service].requests,0);
        assert.equal(empty.services.nri.packages,0); assert.equal(empty.services.optical.orders,0);
        for(const service of ['ambulance','dental','eye','optical']) assert.deepEqual((await expected<{items:unknown[]}>(200,json(m+'/partners/'+service,superAdmin))).items,[]);
        for(const service of ['ambulance','dental','eye']) assert.deepEqual((await expected<{items:unknown[]}>(200,json(m+'/requests/'+service,superAdmin))).items,[]);
        assert.deepEqual((await expected<{items:unknown[]}>(200,json(m+'/nri/packages',superAdmin))).items,[]);
        assert.deepEqual((await expected<{items:unknown[]}>(200,json(m+'/nri/requests',superAdmin))).items,[]);
        assert.deepEqual((await expected<{items:unknown[]}>(200,json(m+'/optical/orders',superAdmin))).items,[]);
        assert.deepEqual((await expected<{items:unknown[]}>(200,json(u+'/dental/partners',user1))).items,[]);
    });

    await test('partner management is authenticated, validated, scoped and protects documents',async()=>{
        await expected(401,json(m+'/partners/ambulance'));
        await expected(403,json(m+'/partners/ambulance',user1));
        await expected(403,json(m+'/partners/ambulance',restricted));
        await expected(400,json(m+'/partners/unknown',admin));
        await invalid(400,'pin',json(m+'/partners/dental',admin,'POST',partnerBody('dental',{pin:'12'})));
        await invalid(400,'email',json(m+'/partners/dental',admin,'POST',partnerBody('dental',{email:'nope'})));
        await invalid(400,'services',json(m+'/partners/dental',admin,'POST',partnerBody('dental',{services:[]})));
        await invalid(400,'ambulanceTypes',json(m+'/partners/ambulance',admin,'POST',partnerBody('ambulance',{ambulanceTypes:['Flying']})));
        await invalid(400,'partnerDocument',json(m+'/partners/dental',admin,'POST',(()=>{const b=partnerBody('dental');delete (b as Body).partnerDocument;return b;})()));
        await invalid(400,'partnerDocument',json(m+'/partners/dental',admin,'POST',partnerBody('dental',{partnerDocument:pdfBlob})));
        await invalid(400,'longitude',json(m+'/partners/dental',admin,'POST',partnerBody('dental',{longitude:''})));
        const {id,body}=await onboard('dental');
        await invalid(409,'registration',json(m+'/partners/dental',admin,'POST',{...partnerBody('dental'),registration:body.registration.toLowerCase()}));
        const detail=await expected<{active:boolean;verified_at:string|null;has_document:boolean;has_image:boolean;services:string[]}>(200,json(m+'/partners/dental/'+id,admin));
        assert.equal(detail.active,false); assert.equal(detail.verified_at,null); assert.equal(detail.has_document,true); assert.equal(detail.has_image,true);
        assert.deepEqual(detail.services,['Teeth Cleaning','Root Canal Treatment']);
        await expected(404,json(m+'/partners/dental/'+id,secondAdmin));
        await expected(404,json(m+'/partners/eye/'+id,admin),);
        await expected(409,json(m+'/partners/dental/'+id+'/status',admin,'POST',{action:'activate'}));
        assert.equal((await request(m+'/partners/dental/'+id+'/file/document',admin)).status,200);
        assert.equal((await request(m+'/partners/dental/'+id+'/file/document',secondAdmin)).status,404);
        assert.equal((await request(m+'/partners/dental/'+id+'/file/document',user1)).status,403);
        assert.ok((await eventsFor('partner',id)).includes('document_accessed'));
        await activate('dental',id);
        await expected(200,json(m+'/partners/dental/'+id,admin,'PUT',{...body,partnerDocument:undefined,partnerImage:undefined,name:'Renamed dental clinic'}));
        let edited=await expected<{active:boolean;name:string;has_image:boolean}>(200,json(m+'/partners/dental/'+id,admin));
        assert.equal(edited.name,'Renamed dental clinic'); assert.equal(edited.active,true,'unchanged registration keeps verification'); assert.equal(edited.has_image,true,'image kept when not replaced');
        await expected(200,json(m+'/partners/dental/'+id,admin,'PUT',{...body,name:'Renamed dental clinic',registration:'REG-CHANGED-9',partnerDocument:undefined}));
        edited=await expected(200,json(m+'/partners/dental/'+id,admin));
        assert.equal(edited.active,false,'a new registration number requires verification again');
        const listed=await expected<{items:{id:number}[]}>(200,json(m+'/partners/dental?q=renamed&location=bengaluru&offering=Teeth%20Cleaning',admin));
        assert.ok(listed.items.some(item=>item.id===id));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/partners/dental?q=renamed',secondAdmin))).items.length,0);
        assert.equal((await expected<{action:string}>(200,json(m+'/partners/dental/'+id,admin,'DELETE'))).action,'delete');
    });

    await test('ambulance request lifecycle from user request to archived history',async()=>{
        const {id:partner}=await onboard('ambulance');
        const {id:foreign}=await onboard('ambulance',secondAdmin,{coverage:['Mumbai'],city:'Mumbai',pin:'400001',state:'Maharashtra'});
        await expected(200,json(u+'/ambulance/options',user1));
        let visibleToUsers=await expected<{items:{id:number}[]}>(200,json(u+'/ambulance/partners?pin=560001',user1));
        assert.equal(visibleToUsers.items.length,0,'unverified partners are never shown to users');
        await activate('ambulance',partner); await activate('ambulance',foreign,secondAdmin);
        visibleToUsers=await expected(200,json(u+'/ambulance/partners?pin=560001&offering=ICU%20Ambulance',user1));
        assert.deepEqual(visibleToUsers.items.map(item=>item.id),[partner]);
        assert.equal(JSON.stringify(visibleToUsers).includes('mobile'),false,'partner contact details stay private');

        await expected(401,json(u+'/ambulance/requests'));
        await invalid(400,'pickupPin',ambulanceRequest(user1,{pickupPin:'11'}));
        await invalid(400,'ambulanceType',ambulanceRequest(user1,{ambulanceType:'Helicopter'}));
        await invalid(400,'pickupAddress',ambulanceRequest(user1,{pickupAddress:'  '}));
        const key=randomUUID();
        const created=await expected<{id:number;status:string;reference:string}>(201,ambulanceRequest(user1,{},key));
        assert.equal(created.status,'pending'); assert.match(created.reference,/^AMB-[0-9A-F]{10}$/);
        const again=await expected<{id:number}>(201,ambulanceRequest(user1,{},key));
        assert.equal(again.id,created.id,'a repeated submission returns the same request');
        assert.equal((await ambulanceRequest(user1)).status,409,'one open request per patient');
        await expected(404,json(u+'/ambulance/requests/'+created.id,user2));
        await expected(404,json(u+'/dental/requests/'+created.id,user1));

        const seen=async(token:string)=>(await expected<{items:{id:number}[]}>(200,json(m+'/requests/ambulance?scope=open',token))).items.some(item=>item.id===created.id);
        assert.equal(await seen(admin),true,'owner of an eligible partner sees the unassigned request');
        assert.equal(await seen(secondAdmin),false,'an admin without an eligible partner does not');
        assert.equal(await seen(superAdmin),true);
        await expected(404,json(m+'/requests/ambulance/'+created.id,secondAdmin));
        await expected(403,json(m+'/requests/ambulance/'+created.id,user1));

        const base=m+'/requests/ambulance/'+created.id;
        const eligible=await expected<{items:{id:number}[]}>(200,json(base+'/eligible',admin));
        assert.deepEqual(eligible.items.map(item=>item.id),[partner]);
        await invalid(409,'partnerId',json(base+'/assign',admin,'POST',{partnerId:foreign}));
        await expected(404,json(base+'/assign',secondAdmin,'POST',{partnerId:foreign}));
        await expected(409,json(base+'/status',admin,'POST',{status:'confirmed'}));
        await expected(409,json(base+'/status',admin,'POST',{status:'completed'}));
        await expected(200,json(base+'/assign',admin,'POST',{partnerId:partner}));
        await expected(409,json(base+'/assign',admin,'POST',{partnerId:partner}));
        assert.equal((await expected<{status:string;partner_name:string}>(200,json(base,admin))).status,'assigned');
        await invalid(400,'reason',json(base+'/status',admin,'POST',{status:'rejected'}));
        await expected(409,json(base+'/status',admin,'POST',{status:'in_progress'}));
        await expected(200,json(base+'/status',admin,'POST',{status:'confirmed'}));
        await expected(200,json(base+'/status',admin,'POST',{status:'in_progress'}));
        await expected(409,json(u+'/ambulance/requests/'+created.id+'/cancel',user1,'POST'));
        await expected(200,json(base+'/status',admin,'POST',{status:'completed'}));
        await expected(409,json(base+'/status',admin,'POST',{status:'cancelled',reason:'late'}));
        const done=await expected<{status:string;completed_at:string|null;log:{to:string}[]}>(200,json(base,admin));
        assert.equal(done.status,'completed'); assert.ok(done.completed_at);
        assert.deepEqual(done.log.map(entry=>entry.to),['pending','assigned','confirmed','in_progress','completed']);

        const history=await expected<{items:{id:number;partner_name:string}[]}>(200,json(m+'/requests/ambulance?scope=history&from='+day(-1)+'&to='+day(1),admin));
        assert.ok(history.items.some(item=>item.id===created.id));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/requests/ambulance?scope=history&from='+day(5),admin))).items.length,0);
        await invalid(400,'end',json(m+'/requests/ambulance?from='+day(2)+'&to='+day(1),admin));
        const xlsx=await request(m+'/requests/ambulance/export/xlsx?scope=history',admin);
        assert.equal(xlsx.status,200); assert.match(xlsx.headers.get('content-type')??'',/spreadsheetml/);
        const rows=await sheetRows(xlsx);
        assert.equal(rows.length,2); assert.equal(rows[1][0],created.reference);
        const pdf=await request(m+'/requests/ambulance/export/pdf',admin);
        assert.equal((Buffer.from(await pdf.arrayBuffer())).subarray(0,5).toString(),'%PDF-');

        await expected(200,json(m+'/partners/ambulance/'+partner,admin,'PUT',{...partnerBody('ambulance'),name:'Edited ambulance partner',partnerDocument:undefined,partnerImage:undefined}));
        const kept=await expected<{items:{partner_name:string}[]}>(200,json(m+'/requests/ambulance?scope=history',admin));
        assert.notEqual(kept.items[0].partner_name,'Edited ambulance partner','history keeps the partner name recorded at assignment');
        const open=(await expected<{id:number}>(201,ambulanceRequest(user2,{},randomUUID()))).id;
        assert.ok(open);
        const plan=await expected<{action:string}>(200,json(m+'/partners/ambulance/'+partner+'/removal',admin));
        assert.equal(plan.action,'archive');
        await activate('ambulance',partner);
        await expected(200,json(m+'/requests/ambulance/'+open+'/assign',admin,'POST',{partnerId:partner}));
        await expected(409,json(m+'/partners/ambulance/'+partner,admin,'DELETE'));
        await expected(200,json(m+'/requests/ambulance/'+open+'/status',admin,'POST',{status:'cancelled',reason:'Synthetic'}));
        assert.equal((await expected<{action:string}>(200,json(m+'/partners/ambulance/'+partner,admin,'DELETE'))).action,'archive');
        assert.equal((await sql('SELECT 1 FROM care_service_requests WHERE partner_id=$1',[partner])).rowCount,2,'request history preserved');
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/ambulance/partners?pin=560001',user1))).items.length,0,'archived partners receive no new requests');
        await expected(404,json(m+'/partners/ambulance/'+partner,admin));
    });

    for(const service of ['dental','eye'] as const) await test(service+' clinic booking lifecycle',async()=>{
        const offered=service==='dental'?'Teeth Cleaning':'Vision Checkup';
        const {id:clinic}=await onboard(service);
        const {id:second}=await onboard(service);
        const {id:hidden}=await onboard(service);
        await activate(service,clinic); await activate(service,second);
        const book=(token:string,extra:Body={},key=randomUUID())=>json<{id:number;status:string}>(u+'/'+service+'/requests',token,'POST',
            {contact:'9000000001',partnerId:clinic,serviceName:offered,date:day(3),slot:'10:00 AM',notes:'',requestKey:key,...extra});
        const clinics=await expected<{items:{id:number}[]}>(200,json(u+'/'+service+'/partners?city=Bengaluru',user1));
        assert.deepEqual(clinics.items.map(item=>item.id).sort(),[clinic,second].sort(),'only verified, active clinics are listed');
        assert.equal((await request(u+'/'+service+'/partners/'+clinic+'/image',user1)).status,200);
        assert.equal((await request(u+'/'+service+'/partners/'+hidden+'/image',user1)).status,404);
        await invalid(404,'partnerId',book(user1,{partnerId:hidden}));
        await invalid(400,'serviceName',book(user1,{serviceName:'Unlisted procedure'}));
        await invalid(400,'date',book(user1,{date:day(-1)}));
        await invalid(400,'date',book(user1,{date:'2026-02-31'}));
        await invalid(400,'slot',book(user1,{slot:'3 AM'}));
        const created=await expected<{id:number;status:string}>(201,book(user1));
        assert.equal(created.status,'pending');
        await invalid(409,'date',book(user1));
        const path=m+'/requests/'+service+'/'+created.id;
        await expected(404,json(path,secondAdmin));
        await expected(409,json(path+'/assign',admin,'POST',{partnerId:clinic}));
        await invalid(409,'partnerId',json(path+'/assign',admin,'POST',{partnerId:hidden}));
        await expected(200,json(path+'/assign',admin,'POST',{partnerId:second}));
        assert.equal((await expected<{partner_id:number;status:string}>(200,json(path,admin))).partner_id,second);
        await expected(409,json(path+'/status',admin,'POST',{status:'completed'}));
        await expected(200,json(path+'/status',admin,'POST',{status:'confirmed'}));
        await expected(409,json(path+'/status',admin,'POST',{status:'completed'}));
        await sql("UPDATE care_service_requests SET preferred_date=current_date-1 WHERE id=$1",[created.id]);
        await expected(200,json(path+'/status',admin,'POST',{status:'completed'}));
        const cancelled=await expected<{id:number}>(201,book(user2,{partnerId:clinic},randomUUID()));
        await expected(404,json(u+'/'+service+'/requests/'+cancelled.id+'/cancel',user1,'POST'));
        await expected(200,json(u+'/'+service+'/requests/'+cancelled.id+'/cancel',user2,'POST'));
        await expected(409,json(u+'/'+service+'/requests/'+cancelled.id+'/cancel',user2,'POST'));
        const history=await expected<{items:{id:number;status:string}[]}>(200,json(m+'/requests/'+service+'?scope=history&partner='+second+'&offering='+encodeURIComponent(offered),admin));
        assert.deepEqual(history.items.map(item=>item.status),['completed']);
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/'+service+'/requests',user1))).items.length,1);
        await expected(200,json(m+'/partners/'+service+'/'+second+'/status',admin,'POST',{action:'deactivate'}));
        await invalid(404,'partnerId',book(user3,{partnerId:second}));
        assert.equal((await expected<{action:string}>(200,json(m+'/partners/'+service+'/'+second,admin,'DELETE'))).action,'archive');
    });

    await test('NRI packages carry independent country and INR prices; leads follow an explicit lifecycle',async()=>{
        const pkg=(extra:Body={})=>({name:'NRI Care '+(++counter),description:'Synthetic',category:'Premium',smartRing:true,country:'United States',currency:'USD',countryPrice:'100.00',
            inrPrice:'9000',services:['Dedicated manager','Weekly vitals'],duration:'Monthly',nriImage:png,...extra});
        await expected(401,json(m+'/nri/packages'));
        await expected(403,json(m+'/nri/packages',user1));
        await invalid(400,'currency',json(m+'/nri/packages',admin,'POST',pkg({currency:'GBP'})));
        await invalid(400,'countryPrice',json(m+'/nri/packages',admin,'POST',pkg({countryPrice:'-5'})));
        await invalid(400,'countryPrice',json(m+'/nri/packages',admin,'POST',pkg({countryPrice:'10.123'})));
        await invalid(400,'inrPrice',json(m+'/nri/packages',admin,'POST',pkg({inrPrice:'0'})));
        await invalid(400,'country',json(m+'/nri/packages',admin,'POST',pkg({country:'Atlantis'})));
        await invalid(400,'services',json(m+'/nri/packages',admin,'POST',pkg({services:[]})));
        await invalid(400,'nriImage',json(m+'/nri/packages',admin,'POST',pkg({nriImage:pdfBlob})));
        const body=pkg();
        const id=(await expected<{id:number}>(201,json(m+'/nri/packages',admin,'POST',body))).id;
        await invalid(409,'name',json(m+'/nri/packages',admin,'POST',{...body,name:String(body.name).toUpperCase()}));
        const uk=(await expected<{id:number}>(201,json(m+'/nri/packages',admin,'POST',pkg({country:'United Kingdom',currency:'GBP',countryPrice:'80',inrPrice:'9500.50'})))).id;
        const detail=await expected<{country_price:string;inr_price:string;currency:string;has_image:boolean}>(200,json(m+'/nri/packages/'+id,admin));
        assert.equal(detail.country_price,'100.00'); assert.equal(detail.inr_price,'9000.00'); assert.equal(detail.currency,'USD'); assert.equal(detail.has_image,true);
        assert.equal((await expected<{inr_price:string}>(200,json(m+'/nri/packages/'+uk,admin))).inr_price,'9500.50');
        await expected(404,json(m+'/nri/packages/'+id,secondAdmin));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/nri/packages?country=United%20Kingdom&currency=GBP',admin))).items.length,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/nri/packages?status=inactive',admin))).items.length,0);
        await expected(200,json(m+'/nri/packages/'+id,admin,'PUT',{...body,nriImage:undefined,inrPrice:'9100'}));
        assert.equal((await expected<{inr_price:string;has_image:boolean}>(200,json(m+'/nri/packages/'+id,admin))).has_image,true);

        const userPackages=await expected<{items:{id:number;country_price:string;inr_price:string}[]}>(200,json(u+'/nri/packages',user1));
        assert.ok(userPackages.items.some(item=>item.id===id&&item.inr_price==='9100.00'));
        assert.equal((await request(u+'/nri/packages/'+id+'/image',user1)).status,200);

        const inquiry=(extra:Body={},key=randomUUID())=>json<{id:number;reference:string;package_inr_price:string|null;lead_status:string}>(u+'/nri/requests',user1,'POST',
            {customerName:'NRI Customer',country:'United States',mobile:'+14155550123',email:'nri@example.invalid',contactMethod:'whatsapp',requestedService:'Parent care',packageId:id,
                beneficiaryName:'Parent One',beneficiaryRelation:'Mother',beneficiaryAge:'65',serviceCity:'Bengaluru',servicePin:'560001',message:'',requestKey:key,...extra});
        await invalid(400,'mobile',inquiry({mobile:'9876543210'}));
        await invalid(400,'mobile',inquiry({mobile:'abc'}));
        await invalid(400,'servicePin',inquiry({servicePin:'1'}));
        await invalid(400,'contactMethod',inquiry({contactMethod:'pigeon'}));
        await invalid(404,'packageId',inquiry({packageId:999999}));
        const key=randomUUID();
        const lead=await expected<{id:number;reference:string;package_inr_price:string|null;lead_status:string;package_country_price:string}>(201,inquiry({},key));
        assert.equal(lead.lead_status,'new'); assert.equal(lead.package_inr_price,'9100.00'); assert.equal(lead.package_country_price,'100.00');
        assert.equal((await expected<{id:number}>(201,inquiry({},key))).id,lead.id);
        await expected(200,json(m+'/nri/packages/'+id,admin,'PUT',{...body,nriImage:undefined,countryPrice:'120',inrPrice:'11000'}));
        const snap=await expected<{package_country_price:string;package_inr_price:string}>(200,json(m+'/nri/requests/'+lead.id,admin));
        assert.equal(snap.package_country_price,'100.00','later price changes do not rewrite the request'); assert.equal(snap.package_inr_price,'9100.00');
        await expected(404,json(u+'/nri/requests/'+lead.id,user2));

        const lp=m+'/nri/requests/'+lead.id;
        await expected(404,json(lp,secondAdmin));
        await expected(409,json(lp+'/lead-status',admin,'POST',{status:'converted'}));
        await expected(409,json(lp+'/service-status',admin,'POST',{status:'scheduled',serviceDate:day(5)}));
        await expected(200,json(lp+'/lead-status',admin,'POST',{status:'contacted',note:'Called'}));
        await expected(201,json(lp+'/notes',admin,'POST',{note:'Family prefers evenings'}));
        await invalid(400,'note',json(lp+'/notes',admin,'POST',{note:' '}));
        await expected(200,json(lp+'/',admin,'PUT',{contactMethod:'call',requestedService:'Parent care plus',beneficiaryName:'Parent One',beneficiaryRelation:'Mother',beneficiaryAge:'66',serviceCity:'Bengaluru',servicePin:'560002'}));
        await expected(200,json(lp+'/lead-status',admin,'POST',{status:'in_progress'}));
        await expected(404,json(lp+'/assign',secondAdmin,'POST',{adminId:null}));
        const operatorId=(await sql("SELECT id FROM admins WHERE email='operator@example.invalid'")).rows[0].id as number;
        const restrictedId=(await sql("SELECT id FROM admins WHERE email='restricted@example.invalid'")).rows[0].id as number;
        await invalid(400,'adminId',json(lp+'/assign',superAdmin,'POST',{adminId:restrictedId}));
        await expected(200,json(lp+'/assign',superAdmin,'POST',{adminId:operatorId}));
        await expected(409,json(lp+'/assign',superAdmin,'POST',{adminId:operatorId}));
        await expected(409,json(m+'/nri/packages/'+id,admin,'DELETE'));
        await expected(200,json(lp+'/lead-status',admin,'POST',{status:'converted'}));
        await expected(409,json(lp+'/service-status',admin,'POST',{status:'completed'}));
        await invalid(400,'serviceDate',json(lp+'/service-status',admin,'POST',{status:'scheduled'}));
        await expected(200,json(lp+'/service-status',admin,'POST',{status:'scheduled',serviceDate:day(5)}));
        const full=await expected<{lead_status:string;service_status:string;activity:{kind:string}[]}>(200,json(lp,admin));
        assert.equal(full.lead_status,'converted'); assert.equal(full.service_status,'scheduled');
        assert.ok(full.activity.some(item=>item.kind==='note')&&full.activity.some(item=>item.kind==='details'));
        const own=await expected<{timeline:{kind:string}[]}>(200,json(u+'/nri/requests/'+lead.id,user1));
        assert.equal(JSON.stringify(own).includes('Family prefers evenings'),false,'internal follow-up notes never reach the user');
        assert.ok(own.timeline.length>=3);
        const inHistory=await expected<{items:{id:number}[]}>(200,json(m+'/nri/requests?scope=history&country=United%20States&package='+id+'&lead=converted&serviceStatus=scheduled&from='+day(0)+'&to='+day(0),admin));
        assert.deepEqual(inHistory.items.map(item=>item.id),[lead.id]);
        const xlsx=await request(m+'/nri/requests/export/xlsx?scope=history',admin);
        assert.equal(xlsx.status,200);
        const sheet=await sheetRows(xlsx);
        assert.equal(sheet[1][0],lead.reference); assert.equal(sheet[1][6],'USD 100.00'); assert.equal(sheet[1][7],'INR 9100.00');
        assert.equal(Buffer.from(await (await request(m+'/nri/requests/export/pdf',admin)).arrayBuffer()).subarray(0,5).toString(),'%PDF-');
        await expected(200,json(lp+'/lead-status',admin,'POST',{status:'closed'}));
        await expected(409,json(lp,admin,'PUT',{contactMethod:'call',requestedService:'x1',beneficiaryName:'Parent One',beneficiaryRelation:'Mother',beneficiaryAge:'66',serviceCity:'Bengaluru',servicePin:'560002'}));
        assert.equal((await expected<{action:string}>(200,json(m+'/nri/packages/'+id,admin,'DELETE'))).action,'archive');
        assert.equal((await sql('SELECT 1 FROM care_nri_requests WHERE package_id=$1',[id])).rowCount,1);
        assert.equal((await expected<{items:{id:number}[]}>(200,json(u+'/nri/packages',user1))).items.some(item=>item.id===id),false);
        assert.equal((await expected<{action:string}>(200,json(m+'/nri/packages/'+uk,admin,'DELETE'))).action,'delete');
    });

    await test('optical lens catalogue, stock-safe ordering, protected prescriptions and history',async()=>{
        const lens=(partnerId:number,extra:Body={})=>({partnerId,name:'Lens '+(++counter),lensType:'Progressive',brand:'Synthetic Optics',manufacturer:'Maker',material:'Polycarbonate',
            coating:'Anti-glare',specification:'1.59 index',actual:'4000',offer:'3500',quantity:'5',description:'Synthetic',requiresPrescription:true,lensImage:png,...extra});
        const {id:store}=await onboard('optical',admin,{partnerDocument:undefined});
        const {id:otherStore}=await onboard('optical',secondAdmin,{partnerDocument:undefined});
        await expected(404,json(m+'/optical/lenses',admin,'POST',lens(otherStore)));
        await invalid(400,'offer',json(m+'/optical/lenses',admin,'POST',lens(store,{offer:'5000'})));
        await invalid(400,'lensType',json(m+'/optical/lenses',admin,'POST',lens(store,{lensType:'Telescope'})));
        await invalid(400,'quantity',json(m+'/optical/lenses',admin,'POST',lens(store,{quantity:'-1'})));
        await invalid(400,'lensImage',json(m+'/optical/lenses',admin,'POST',lens(store,{lensImage:pdfBlob})));
        const lensId=(await expected<{id:number}>(201,json(m+'/optical/lenses',admin,'POST',lens(store)))).id;
        const plain=(await expected<{id:number}>(201,json(m+'/optical/lenses',admin,'POST',lens(store,{lensType:'Photochromic',requiresPrescription:false,quantity:'2'})))).id;
        await expected(404,json(m+'/optical/lenses/'+lensId,secondAdmin));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/optical/lenses?partner='+store+'&type=Progressive&availability=in_stock',admin))).items.length,1);
        const none=await expected<{items:unknown[]}>(200,json(u+'/optical/lenses',user1));
        assert.equal(none.items.length,0,'lenses of an unverified partner are not orderable');
        await activate('optical',store);
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/optical/lenses?type=Progressive&partner='+store,user1))).items.length,1);
        assert.equal((await request(u+'/optical/lenses/'+lensId+'/image',user1)).status,200);

        const order=(token:string,extra:Body={},key=randomUUID())=>json<{id:number;reference:string;status:string;total_amount:string;prescription_status:string}>(u+'/optical/orders',token,'POST',
            {lensId,quantity:1,fulfilment:'collection',contact:'9000000001',requestKey:key,prescription:{od:{sph:'-1.25',cyl:'-0.50',axis:'90'},os:{sph:'-1.00'},pd:'62'},...extra});
        await expected(401,json(u+'/optical/orders'));
        await invalid(400,'prescription',order(user1,{prescription:undefined}));
        await invalid(400,'prescription.od.sph',order(user1,{prescription:{od:{sph:'-1.30'}}}));
        await invalid(400,'prescription.od.axis',order(user1,{prescription:{od:{sph:'-1.25',cyl:'-0.50'}}}));
        await invalid(400,'prescription.od.axis',order(user1,{prescription:{od:{sph:'-1.25',cyl:'-0.50',axis:'200'}}}));
        await invalid(400,'quantity',order(user1,{quantity:0}));
        await invalid(400,'address',order(user1,{fulfilment:'delivery'}));
        await invalid(400,'prescription',order(user1,{prescription:undefined,prescriptionFile:pdfBlob}));
        await invalid(409,'quantity',order(user1,{quantity:6}));
        assert.equal((await sql('SELECT quantity FROM care_lenses WHERE id=$1',[lensId])).rows[0].quantity,5,'a rejected order leaves stock untouched');
        const key=randomUUID();
        const placed=await expected<{id:number;reference:string;status:string;total_amount:string;prescription_status:string}>(201,order(user1,{quantity:2},key));
        assert.equal(placed.total_amount,'7000.00'); assert.equal(placed.status,'pending'); assert.equal(placed.prescription_status,'Awaiting verification');
        assert.equal((await expected<{id:number}>(201,order(user1,{quantity:2},key))).id,placed.id);
        assert.equal((await sql('SELECT quantity FROM care_lenses WHERE id=$1',[lensId])).rows[0].quantity,3);
        const results=await Promise.all([1,2,3].map(()=>order(user2,{quantity:3})));
        assert.deepEqual(results.map(r=>r.status).sort(),[201,409,409],'concurrent orders cannot oversell');
        const second=results.find(r=>r.status===201)!.data.id;
        assert.equal((await sql('SELECT quantity FROM care_lenses WHERE id=$1',[lensId])).rows[0].quantity,0);
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/optical/lenses?partner='+store,user1))).items.length,1,'out-of-stock lenses stay hidden except in-stock ones');
        await expected(404,json(u+'/optical/orders/'+placed.id,user2));
        const ordered=await expected<{lens_name:string;unit_price:string}>(200,json(u+'/optical/orders/'+placed.id,user1));
        await expected(200,json(m+'/optical/lenses/'+lensId+'/price',admin,'POST',{actual:'9000',offer:'8000'}));
        const after=await expected<{unit_price:string;lens_name:string}>(200,json(m+'/optical/orders/'+placed.id,admin));
        assert.equal(after.unit_price,ordered.unit_price,'order keeps the price at order time'); assert.equal(after.lens_name,ordered.lens_name);

        const op=m+'/optical/orders/'+placed.id;
        await expected(404,json(op,secondAdmin));
        await expected(403,json(op,user1));
        await expected(409,json(op+'/status',admin,'POST',{status:'processing'}));
        await expected(200,json(op+'/status',admin,'POST',{status:'confirmed'}));
        await expected(409,json(op+'/status',admin,'POST',{status:'processing'}));
        await expected(404,json(u+'/optical/orders/'+placed.id+'/prescription',user1));
        await expected(404,json(op+'/prescription',admin));
        await expected(200,json(op+'/verify-prescription',admin,'POST'));
        await expected(409,json(op+'/verify-prescription',admin,'POST'));
        await expected(200,json(op+'/status',admin,'POST',{status:'processing'}));
        await expected(403,json(u+'/optical/orders/'+placed.id+'/cancel',user1,'POST'));
        await expected(200,json(op+'/status',admin,'POST',{status:'ready'}));
        await expected(200,json(op+'/status',admin,'POST',{status:'completed'}));
        await expected(409,json(op+'/status',admin,'POST',{status:'cancelled'}));
        const cancelled=await expected<{status:string}>(200,json(u+'/optical/orders/'+second+'/cancel',user2,'POST'));
        assert.equal(cancelled.status,'cancelled');
        assert.equal((await sql('SELECT quantity FROM care_lenses WHERE id=$1',[lensId])).rows[0].quantity,3,'a cancelled order returns its stock');
        await expected(200,json(m+'/optical/lenses/'+lensId+'/availability',admin,'POST',{quantity:'7'}));

        const filePlaced=await expected<{id:number}>(201,order(user3,{prescription:undefined,prescriptionFile:{name:'rx.png',mime:'image/png',data:png.data}}));
        assert.equal((await request(m+'/optical/orders/'+filePlaced.id+'/prescription',admin)).status,200);
        assert.equal((await request(m+'/optical/orders/'+filePlaced.id+'/prescription',secondAdmin)).status,404);
        assert.equal((await request(u+'/optical/orders/'+filePlaced.id+'/prescription',user3)).status,200);
        assert.equal((await request(u+'/optical/orders/'+filePlaced.id+'/prescription',user1)).status,404);
        assert.ok((await eventsFor('optical_order',filePlaced.id)).includes('prescription_accessed'));
        const noRx=await expected<{id:number;prescription_status:string}>(201,json(u+'/optical/orders',user1,'POST',{lensId:plain,quantity:1,fulfilment:'delivery',address:'Synthetic road',pin:'560001',contact:'9000000001',requestKey:randomUUID()}));
        assert.equal(noRx.prescription_status,'Not required');
        await expected(200,json(m+'/optical/orders/'+noRx.id+'/status',admin,'POST',{status:'confirmed'}));
        await expected(200,json(m+'/optical/orders/'+noRx.id+'/status',admin,'POST',{status:'processing'}));

        const history=await expected<{items:{id:number}[]}>(200,json(m+'/optical/orders?scope=history&type=Progressive&partner='+store+'&from='+day(0)+'&to='+day(0),admin));
        assert.deepEqual(history.items.map(item=>item.id).sort(),[placed.id,second].sort());
        assert.equal(JSON.stringify(history).includes('"prescription":'),false);
        const xlsx=await request(m+'/optical/orders/export/xlsx',admin);
        assert.equal(xlsx.status,200);
        assert.equal(JSON.stringify(await sheetRows(xlsx)).includes('-1.25'),false,'exports never contain prescription values');

        await expected(409,json(m+'/optical/lenses/'+plain,admin,'DELETE'));
        await expected(409,json(m+'/optical/lenses/'+lensId,admin,'DELETE'));
        await expected(409,json(m+'/partners/optical/'+store,admin,'DELETE'));
        await expected(200,json(m+'/optical/orders/'+filePlaced.id+'/status',admin,'POST',{status:'cancelled'}));
        await expected(200,json(m+'/optical/orders/'+noRx.id+'/status',admin,'POST',{status:'cancelled'}));
        assert.equal((await expected<{action:string}>(200,json(m+'/optical/lenses/'+lensId,admin,'DELETE'))).action,'archive');
        assert.equal((await sql('SELECT 1 FROM care_optical_orders WHERE lens_id=$1',[lensId])).rowCount,3);
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/optical/lenses?type=Progressive&partner='+store,user1))).items.length,0,'archived lenses are not orderable');
        assert.equal((await expected<{action:string}>(200,json(m+'/partners/optical/'+store,admin,'DELETE'))).action,'archive');
        assert.equal((await expected<{action:string}>(200,json(m+'/partners/optical/'+otherStore,secondAdmin,'DELETE'))).action,'delete');
    });

    await test('catalog overview counts the five services from real records',async()=>{
        type Overview={services:{partners:Record<string,{partners:number}>;requests:Record<string,{requests:number}>;nri:{leads:number};optical:{orders:number;lenses:number}}};
        const all=await expected<Overview>(200,json(m+'/catalog',superAdmin));
        assert.ok(all.services.requests.ambulance.requests>=2); assert.ok(all.services.nri.leads>=1); assert.ok(all.services.optical.orders>=3);
        const scoped=await expected<Overview>(200,json(m+'/catalog',secondAdmin));
        assert.equal(scoped.services.nri.leads,0); assert.equal(scoped.services.optical.orders,0);
    });
} finally {
    listening.close();
    await pool.end();
}
