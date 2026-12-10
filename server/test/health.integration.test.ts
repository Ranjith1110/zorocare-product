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
    const today=new Date(Date.now()+330*60000).toISOString().slice(0,10);
    const inDays=(days:number)=>new Date(Date.parse(today+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);

    const provider=(name:string,extra:Body={})=>({name,providerType:'Diagnostic Centre',city:'Bengaluru',state:'Karnataka',pin:'560001',address:'Synthetic road',supportsHomeCollection:false,...extra});
    let diagnostics=0,hospital=0,homeLab=0,inactiveLab=0;
    let customized=0,sponsored=0,sponsoredBroker=0;
    const parameters=['Complete Blood Count','Lipid Profile','Fasting Blood Sugar'];

    await test('health roles, permissions and persisted settings',async()=>{
        for(const path of ['/health/providers','/health/packages','/health/bookings','/programs/care','/settings/health_checkup']) {
            await expected(401,json(m+path));
            await expected(403,json(m+path,user1));
            await expected(403,json(m+path,corporate));
            await expected(403,json(m+path,broker));
            await expected(403,json(m+path,restricted));
        }
        await expected(403,json(u+'/health/packages',admin));
        await expected(401,json(u+'/health/packages'));
        const defaults=await expected<{items:{key:string;enabled:boolean}[]}>(200,json(m+'/settings/health_checkup',admin));
        assert.deepEqual(defaults.items.map(item=>item.key),['requireFasting','autoAssign','allowHomeCollection','whatsappReports']);
        assert.ok(defaults.items.every(item=>item.enabled));
        const care=await expected<{items:{key:string;enabled:boolean}[]}>(200,json(m+'/settings/care_program',admin));
        assert.equal(care.items.find(item=>item.key==='allowPlanPausing')?.enabled,false);
        await expected(400,json(m+'/settings/unknown',admin));
        await invalid(400,'values',json(m+'/settings/health_checkup',admin,'PUT',{values:{unknown:true}}));
        await invalid(400,'whatsappReports',json(m+'/settings/health_checkup',admin,'PUT',{values:{whatsappReports:'yes'}}));
        await expected(403,json(m+'/settings/health_checkup',user1,'PUT',{values:{whatsappReports:false}}));
        const saved=await expected<{items:{key:string;enabled:boolean}[]}>(200,json(m+'/settings/health_checkup',secondAdmin,'PUT',{values:{whatsappReports:false}}));
        assert.equal(saved.items.find(item=>item.key==='whatsappReports')?.enabled,false);
        const again=await expected<{items:{key:string;enabled:boolean}[]}>(200,json(m+'/settings/health_checkup',admin));
        assert.equal(again.items.find(item=>item.key==='whatsappReports')?.enabled,false);
        await expected(200,json(m+'/settings/health_checkup',admin,'PUT',{values:{whatsappReports:true}}));
    });

    await test('providers, customized packages, parameters and image validation',async()=>{
        diagnostics=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Synthetic Diagnostics')))).id;
        hospital=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Synthetic Hospital',{providerType:'Hospital',city:'Mysuru',pin:'570001'})))).id;
        homeLab=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Synthetic Home Lab',{supportsHomeCollection:true})))).id;
        inactiveLab=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Synthetic Closed Lab',{pin:'560002'})))).id;
        await expected(200,json(m+'/health/providers/'+inactiveLab+'/status',admin,'POST',{active:false}));
        await invalid(409,'name',json(m+'/health/providers',admin,'POST',provider('synthetic diagnostics')));
        await invalid(400,'pin',json(m+'/health/providers',admin,'POST',provider('Bad pin lab',{pin:'12'})));
        await invalid(400,'providerType',json(m+'/health/providers',admin,'POST',provider('Bad type lab',{providerType:'Clinic'})));
        await invalid(400,'name',json(m+'/health/providers',admin,'POST',provider('   ')));
        const otherProvider=(await expected<{id:number}>(201,json(m+'/health/providers',secondAdmin,'POST',provider('Operator two lab',{pin:'560003'})))).id;
        const visibleToTwo=await expected<{items:{id:number}[]}>(200,json(m+'/health/providers',secondAdmin));
        assert.deepEqual(visibleToTwo.items.map(item=>item.id),[otherProvider]);
        const all=await expected<{items:{id:number}[]}>(200,json(m+'/health/providers',superAdmin));
        assert.equal(all.items.length,5);

        const good={kind:'customized',name:'  Synthetic Full Body Checkup ',actualPrice:'2499.50',offerPrice:'1999',parameters,providerIds:[diagnostics,hospital],image:png};
        await invalid(400,'name',json(m+'/health/packages',admin,'POST',{...good,name:'  '}));
        await invalid(400,'name',json(m+'/health/packages',admin,'POST',{...good,name:'ab'}));
        await invalid(400,'actualPrice',json(m+'/health/packages',admin,'POST',{...good,actualPrice:'-5'}));
        await invalid(400,'actualPrice',json(m+'/health/packages',admin,'POST',{...good,actualPrice:'abc'}));
        await invalid(400,'actualPrice',json(m+'/health/packages',admin,'POST',{...good,actualPrice:'10.999'}));
        await invalid(400,'offerPrice',json(m+'/health/packages',admin,'POST',{...good,offerPrice:'2500'}));
        await invalid(400,'parameters',json(m+'/health/packages',admin,'POST',{...good,parameters:[]}));
        await invalid(400,'parameters.1',json(m+'/health/packages',admin,'POST',{...good,parameters:['Lipid Profile','  ']}));
        await invalid(400,'parameters.1',json(m+'/health/packages',admin,'POST',{...good,parameters:['Lipid Profile','lipid   profile']}));
        await invalid(400,'providerIds',json(m+'/health/packages',admin,'POST',{...good,providerIds:[]}));
        await invalid(400,'providerIds',json(m+'/health/packages',admin,'POST',{...good,providerIds:[999999]}));
        await invalid(400,'providerIds',json(m+'/health/packages',admin,'POST',{...good,providerIds:[otherProvider]}));
        await invalid(400,'providerIds',json(m+'/health/packages',admin,'POST',{...good,providerIds:[inactiveLab]}));
        await invalid(400,'packageImage',json(m+'/health/packages',admin,'POST',{...good,image:{...png,name:'package.gif',mime:'image/gif'}}));
        await invalid(400,'packageImage',json(m+'/health/packages',admin,'POST',{...good,image:{...png,mime:'image/jpeg',name:'spoof.jpg'}}));
        await invalid(400,'packageImage',json(m+'/health/packages',admin,'POST',{...good,image:{name:'broken.png',mime:'image/png',data:Buffer.from('not an image').toString('base64')}}));
        await invalid(400,'packageImage',json(m+'/health/packages',admin,'POST',{...good,image:{name:'empty.png',mime:'image/png',data:''}}));
        await invalid(400,'packageImage',json(m+'/health/packages',admin,'POST',{...good,image:{name:'../evil.png',mime:'image/png',data:png.data}}));
        await invalid(400,'packageImage',json(m+'/health/packages',admin,'POST',{...good,image:{name:'big.png',mime:'image/png',data:Buffer.alloc(2*1024*1024+10).toString('base64')}}));
        await invalid(400,'kind',json(m+'/health/packages',admin,'POST',{...good,kind:'other'}));

        const created=await expected<{id:number;name:string;actual_price:string;offer_price:string;parameter_count:number;has_image:boolean;providers:unknown[];active:boolean}>(201,json(m+'/health/packages',admin,'POST',good));
        customized=created.id;
        assert.equal(created.name,'Synthetic Full Body Checkup');
        assert.equal(created.actual_price,'2499.50');
        assert.equal(created.offer_price,'1999.00');
        assert.equal(created.parameter_count,3);
        assert.equal(created.has_image,true);
        assert.equal(created.providers.length,2);
        await invalid(409,'name',json(m+'/health/packages',admin,'POST',{...good,name:'synthetic full body checkup'}));
        const detail=await expected<{parameters:string[]}>(200,json(m+'/health/packages/'+customized,admin));
        assert.deepEqual(detail.parameters,parameters);
        const imageReply=await request(m+'/health/packages/'+customized+'/image',admin);
        assert.equal(imageReply.status,200);
        assert.equal(imageReply.headers.get('content-type'),'image/png');
        assert.equal(imageReply.headers.get('x-content-type-options'),'nosniff');
        await expected(404,json(m+'/health/packages/'+customized,secondAdmin));
        const hidden=await request(m+'/health/packages/'+customized+'/image',secondAdmin);
        assert.equal(hidden.status,404);
        // Edit without re-uploading keeps the image. A webp then a jpg replacement are accepted.
        const edited=await expected<{has_image:boolean;offer_price:string}>(200,json(m+'/health/packages/'+customized,admin,'PUT',{...good,image:undefined,offerPrice:'1899'}));
        assert.equal(edited.has_image,true);
        assert.equal(edited.offer_price,'1899.00');
        await expected(200,json(m+'/health/packages/'+customized,admin,'PUT',{...good,offerPrice:'1899',image:webp}));
        assert.equal((await request(m+'/health/packages/'+customized+'/image',admin)).headers.get('content-type'),'image/webp');
        await invalid(400,'packageImage',json(m+'/health/packages/'+customized,admin,'PUT',{...good,offerPrice:'1899',image:{name:'x.png',mime:'image/png',data:'AAAA'}}));
        assert.equal((await request(m+'/health/packages/'+customized+'/image',admin)).headers.get('content-type'),'image/webp');
        await expected(200,json(m+'/health/packages/'+customized,admin,'PUT',{...good,offerPrice:'1899',image:jpg}));
        const listing=await expected<{items:{id:number}[]}>(200,json(m+'/health/packages?q=body&kind=customized&status=active',admin));
        assert.deepEqual(listing.items.map(item=>item.id),[customized]);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/packages?q=nomatch',admin))).items.length,0);
        await expected(200,json(m+'/health/packages/'+customized+'/status',admin,'POST',{active:false}));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/packages?status=active',admin))).items.length,0);
        await expected(200,json(m+'/health/packages/'+customized+'/status',admin,'POST',{active:true}));
    });

    await test('sponsored packages, organizations and verified eligibility',async()=>{
        await expected(403,json(m+'/health/organizations?kind=corporate',secondAdmin));
        const corporates=await expected<{items:{id:number}[]}>(200,json(m+'/health/organizations?kind=corporate',admin));
        assert.equal(corporates.items.length,2);
        const brokers=await expected<{items:{id:number}[]}>(200,json(m+'/health/organizations?kind=insurance',superAdmin));
        assert.equal(brokers.items.length,1);
        await invalid(400,'kind',json(m+'/health/organizations?kind=other',admin));
        const body={kind:'sponsored',name:'Synthetic Annual Employee Check',sponsorKind:'corporate',organizationId:corp1,bookingType:'clinic_visit',parameters,providerIds:[diagnostics],image:png};
        await invalid(400,'organizationId',json(m+'/health/packages',admin,'POST',{...body,organizationId:undefined}));
        await invalid(400,'organizationId',json(m+'/health/packages',admin,'POST',{...body,organizationId:999999}));
        await invalid(400,'sponsorKind',json(m+'/health/packages',admin,'POST',{...body,sponsorKind:'both'}));
        await invalid(400,'bookingType',json(m+'/health/packages',admin,'POST',{...body,bookingType:'at_sea'}));
        await invalid(400,'providerIds',json(m+'/health/packages',admin,'POST',{...body,bookingType:'home_collection'}));
        await invalid(400,'sponsorKind',json(m+'/health/packages',secondAdmin,'POST',body));
        sponsored=(await expected<{id:number}>(201,json(m+'/health/packages',admin,'POST',body))).id;
        sponsoredBroker=(await expected<{id:number}>(201,json(m+'/health/packages',admin,'POST',{...body,name:'Synthetic Policyholder Screening',sponsorKind:'insurance',
            organizationId:brokerId,bookingType:'home_collection',providerIds:[homeLab],image:undefined}))).id;
        const row=await expected<{actual_price:null;offer_price:null;sponsor:{kind:string;name:string}}>(200,json(m+'/health/packages/'+sponsored,admin));
        assert.equal(row.actual_price,null);
        assert.equal(row.sponsor.name,'Synthetic corporate');

        // No relationship exists yet: sponsored packages are invisible and unbookable.
        const none=await expected<{items:{id:number}[]}>(200,json(u+'/health/packages',user1));
        assert.deepEqual(none.items.map(item=>item.id),[customized]);
        await expected(404,json(u+'/health/packages/'+sponsored,user1));
        assert.equal((await request(u+'/health/packages/'+sponsored+'/image',user1)).status,404);
        await expected(404,json(u+'/health/bookings',user1,'POST',{packageId:sponsored,bookingType:'clinic_visit',date:inDays(2),slot:'10:00 AM',requestKey:'sponsored-before-link'}));

        await expected(403,json(m+'/health/sponsorship/users',secondAdmin));
        await expected(403,json(m+'/health/sponsorship/users/'+userA,secondAdmin,'PUT',{sponsorKind:'corporate',organizationId:corp1}));
        await invalid(400,'organizationId',json(m+'/health/sponsorship/users/'+userA,admin,'PUT',{sponsorKind:'corporate',organizationId:999999}));
        await expected(404,json(m+'/health/sponsorship/users/999999',admin,'PUT',{sponsorKind:'none'}));
        await expected(200,json(m+'/health/sponsorship/users/'+userA,admin,'PUT',{sponsorKind:'corporate',organizationId:corp1}));
        await expected(200,json(m+'/health/sponsorship/users/'+userC,superAdmin,'PUT',{sponsorKind:'insurance',organizationId:brokerId}));
        await expected(200,json(m+'/health/sponsorship/users/'+userB,admin,'PUT',{sponsorKind:'corporate',organizationId:corp2}));
        const linked=await expected<{items:{id:number;corporate_name:string|null}[]}>(200,json(m+'/health/sponsorship/users?q=user%20A',admin));
        assert.equal(linked.items[0].corporate_name,'Synthetic corporate');

        const eligibleA=await expected<{items:{id:number}[]}>(200,json(u+'/health/packages',user1));
        assert.deepEqual(eligibleA.items.map(item=>item.id).sort(),[customized,sponsored].sort());
        const eligibleB=await expected<{items:{id:number}[]}>(200,json(u+'/health/packages?kind=sponsored',user2));
        assert.equal(eligibleB.items.length,0);
        const eligibleC=await expected<{items:{id:number}[]}>(200,json(u+'/health/packages?kind=sponsored',user3));
        assert.deepEqual(eligibleC.items.map(item=>item.id),[sponsoredBroker]);
        await expected(404,json(u+'/health/packages/'+sponsoredBroker,user1));
        await expected(404,json(u+'/health/packages/'+sponsored,user2));
        const sponsorDetail=await expected<{parameters:string[];providers:{id:number}[];sponsor_name:string}>(200,json(u+'/health/packages/'+sponsored,user1));
        assert.deepEqual(sponsorDetail.parameters,parameters);
        assert.equal(sponsorDetail.providers.length,1);
        assert.equal((await request(u+'/health/packages/'+sponsored+'/image',user1)).status,200);

        // A deactivated sponsoring organization stops new bookings; a deactivated package disappears.
        await pool.query("UPDATE corporates SET status='Inactive' WHERE id=$1",[corp1]);
        await expected(404,json(u+'/health/packages/'+sponsored,user1));
        await pool.query("UPDATE corporates SET status='Active' WHERE id=$1",[corp1]);
        await expected(200,json(u+'/health/packages/'+sponsored,user1));
    });

    let firstBooking=0;
    let firstLegacy=0;
    await test('user booking validation, price integrity and settings effects',async()=>{
        const options=await expected<{dependents:{id:number}[];slots:string[];settings:Record<string,boolean>}>(200,json(u+'/health/options',user1));
        assert.deepEqual(options.dependents.map(item=>item.id),[ownDependent]);
        assert.equal(options.settings.allowHomeCollection,true);
        const book=(extra:Body={},token=user1)=>json<Record<string,any>>(u+'/health/bookings',token,'POST',{packageId:customized,bookingType:'clinic_visit',date:inDays(3),slot:'10:00 AM',
            providerId:diagnostics,fastingConfirmed:true,requestKey:randomUUID(),...extra});
        await invalid(400,'date',book({date:inDays(-1)}));
        await invalid(400,'date',book({date:inDays(120)}));
        await invalid(400,'date',book({date:'2026-02-31'}));
        await invalid(400,'slot',book({slot:'03:17 AM'}));
        await invalid(400,'bookingType',book({bookingType:'telepathy'}));
        await invalid(400,'requestKey',book({requestKey:'x'}));
        await invalid(400,'fastingConfirmed',book({fastingConfirmed:false}));
        await invalid(400,'providerId',book({providerId:hospital+9999}));
        await invalid(400,'providerId',book({providerId:homeLab}));
        await invalid(400,'providerId',book({providerId:inactiveLab}));
        await invalid(400,'address',book({bookingType:'home_collection',providerId:homeLab}));
        await invalid(400,'pin',book({bookingType:'home_collection',providerId:homeLab,address:'12 Synthetic Road',pin:'0'}));
        await invalid(400,'providerId',book({bookingType:'home_collection',providerId:diagnostics,address:'12 Synthetic Road',pin:'560001'}));
        await expected(404,book({packageId:999999}));
        await invalid(404,'dependentId',book({dependentId:foreignDependent}));
        await expected(404,book({packageId:sponsored},user2));

        // The client price is ignored. The persisted offer price is the authoritative charge.
        const created=await expected<Record<string,any>>(201,book({price:1,amount:1,offerPrice:'1',dependentId:ownDependent,requestKey:'booking-key-1'}));
        firstBooking=created.id;
        firstLegacy=created.booking_id;
        assert.equal(created.status,'pending');
        assert.equal(created.charged_amount,'1899.00');
        assert.equal(created.patient_name,'Synthetic dependent');
        assert.equal(created.provider_name,'Synthetic Diagnostics');
        assert.deepEqual(created.parameters,parameters);
        const again=await expected<Record<string,any>>(201,book({dependentId:ownDependent,requestKey:'booking-key-1',date:inDays(9)}));
        assert.equal(again.id,firstBooking);
        assert.equal((await pool.query('SELECT count(*)::int AS n FROM care_health_bookings')).rows[0].n,1);
        await invalid(409,'date',book({dependentId:ownDependent}));
        const legacy=(await pool.query('SELECT status,amount,payment_type,service_id,care_dependent_id FROM user_service_bookings WHERE id=$1',[created.booking_id])).rows[0];
        assert.deepEqual(legacy,{status:'Confirmed',amount:1899,payment_type:'Paid',service_id:'full-body-checkup',care_dependent_id:ownDependent});

        // Another user cannot read or cancel the booking.
        await expected(404,json(u+'/health/bookings/'+firstBooking,user2));
        await expected(404,json(u+'/health/bookings/'+firstBooking+'/cancel',user2,'POST',{}));
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/health/bookings',user2))).items.length,0);
        assert.equal((await expected<{items:unknown[]}>(200,json(u+'/health/bookings',user1))).items.length,1);

        // Legacy endpoints cannot bypass the authoritative flow.
        await expected(409,json('/api/user/bookings',user1,'POST',{serviceId:'full-body-checkup',serviceTitle:'Preventive Health Checkup',consultationType:'Paid Service',
            bookingDate:'Thu, Nov 14, 2026',bookingTime:'10:30 AM',paymentType:'Paid',paymentMethod:'UPI',amount:1}));
        await expected(409,json('/api/user/bookings/'+created.booking_id+'/cancel',user1,'PUT',{}));

        // Settings change behaviour.
        await expected(200,json(m+'/settings/health_checkup',admin,'PUT',{values:{requireFasting:false}}));
        const noFasting=await expected<Record<string,any>>(201,book({fastingConfirmed:false,date:inDays(4)}));
        assert.equal(noFasting.fasting_confirmed,false);
        await expected(200,json(m+'/settings/health_checkup',admin,'PUT',{values:{requireFasting:true,allowHomeCollection:false}}));
        await invalid(400,'bookingType',book({bookingType:'home_collection',providerId:homeLab,address:'12 Synthetic Road',pin:'560001',date:inDays(5)}));
        await expected(200,json(m+'/settings/health_checkup',admin,'PUT',{values:{allowHomeCollection:true}}));
        await expected(200,json(m+'/settings/health_checkup',admin,'PUT',{values:{autoAssign:false}}));
        await invalid(400,'providerId',book({providerId:undefined,date:inDays(6)}));
        await expected(200,json(m+'/settings/health_checkup',admin,'PUT',{values:{autoAssign:true}}));
        const auto=await expected<Record<string,any>>(201,book({providerId:undefined,date:inDays(6)}));
        assert.equal(auto.provider_name,'Synthetic Diagnostics');
        const home=await expected<Record<string,any>>(201,json(u+'/health/bookings',user3,'POST',{packageId:sponsoredBroker,bookingType:'home_collection',date:inDays(2),slot:'09:00 AM',
            address:'12 Synthetic Road',pin:'400001',fastingConfirmed:true,requestKey:randomUUID()}));
        assert.equal(home.charged_amount,'0.00');
        assert.equal(home.provider_name,'Synthetic Home Lab');
        await invalid(400,'bookingType',json(u+'/health/bookings',user3,'POST',{packageId:sponsoredBroker,bookingType:'clinic_visit',date:inDays(2),slot:'09:00 AM',fastingConfirmed:true,requestKey:randomUUID()}));
    });

    await test('status lifecycle, history integrity, reports and authorization scope',async()=>{
        // History stays intact when the package, price, parameters or providers change afterwards.
        await expected(200,json(m+'/health/packages/'+customized,admin,'PUT',{kind:'customized',name:'Renamed package',actualPrice:'5000',offerPrice:'4000',parameters:['Only one'],providerIds:[hospital]}));
        const snapshot=await expected<Record<string,any>>(200,json(u+'/health/bookings/'+firstBooking,user1));
        assert.equal(snapshot.package_name,'Synthetic Full Body Checkup');
        assert.equal(snapshot.charged_amount,'1899.00');
        assert.deepEqual(snapshot.parameters,parameters);
        assert.equal(snapshot.provider_name,'Synthetic Diagnostics');
        await expected(200,json(m+'/health/providers/'+diagnostics+'/status',admin,'POST',{active:false}));
        assert.equal((await expected<Record<string,any>>(200,json(u+'/health/bookings/'+firstBooking,user1))).provider_name,'Synthetic Diagnostics');
        await expected(200,json(m+'/health/providers/'+diagnostics+'/status',admin,'POST',{active:true}));
        await expected(200,json(m+'/health/packages/'+customized,admin,'PUT',{kind:'customized',name:'Synthetic Full Body Checkup',actualPrice:'2499.50',offerPrice:'1899',parameters,providerIds:[diagnostics,hospital]}));

        // Transitions are enforced by the server.
        await expected(409,json(m+'/health/bookings/'+firstBooking+'/status',admin,'POST',{status:'completed'}));
        await expected(403,json(m+'/health/bookings/'+firstBooking+'/status',user1,'POST',{status:'confirmed'}));
        await expected(404,json(m+'/health/bookings/'+firstBooking+'/status',secondAdmin,'POST',{status:'confirmed'}));
        await expected(400,json(m+'/health/bookings/'+firstBooking+'/status',admin,'POST',{status:'pending'}));
        const confirmed=await expected<{status:string}>(200,json(m+'/health/bookings/'+firstBooking+'/status',admin,'POST',{status:'confirmed'}));
        assert.equal(confirmed.status,'confirmed');
        await expected(409,json(m+'/health/bookings/'+firstBooking+'/status',admin,'POST',{status:'completed'}));
        await expected(409,json(m+'/health/bookings/'+firstBooking+'/status',admin,'POST',{status:'confirmed'}));
        const detail=await expected<Record<string,any>>(200,json(m+'/health/bookings/'+firstBooking,admin));
        assert.ok(detail.confirmed_at);
        assert.equal(detail.completed_at,null);

        // Today's appointment can be completed. A completed or cancelled booking is final.
        const todayBooking=await expected<Record<string,any>>(201,json(u+'/health/bookings',user1,'POST',{packageId:customized,bookingType:'clinic_visit',date:today,slot:'05:00 PM',
            providerId:hospital,fastingConfirmed:true,requestKey:randomUUID()}));
        await expected(200,json(m+'/health/bookings/'+todayBooking.id+'/status',superAdmin,'POST',{status:'confirmed'}));
        await expected(200,json(m+'/health/bookings/'+todayBooking.id+'/status',superAdmin,'POST',{status:'completed'}));
        assert.equal((await pool.query('SELECT status FROM user_service_bookings WHERE id=$1',[todayBooking.booking_id])).rows[0].status,'Completed');
        await expected(409,json(u+'/health/bookings/'+todayBooking.id+'/cancel',user1,'POST',{}));
        const cancelled=await expected<{status:string}>(200,json(u+'/health/bookings/'+firstBooking+'/cancel',user1,'POST',{}));
        assert.equal(cancelled.status,'cancelled');
        assert.equal((await pool.query("SELECT status FROM user_service_bookings WHERE id=$1",[firstLegacy])).rows[0].status,'Cancelled');
        await expected(409,json(m+'/health/bookings/'+firstBooking+'/status',admin,'POST',{status:'confirmed'}));
        // A cancelled slot can be booked again.
        await expected(201,json(u+'/health/bookings',user1,'POST',{packageId:customized,bookingType:'clinic_visit',date:inDays(3),slot:'10:00 AM',providerId:diagnostics,
            dependentId:ownDependent,fastingConfirmed:true,requestKey:randomUUID()}));

        // Reports use persisted records and honour filters and scope.
        const report=await expected<{summary:Record<string,number>;items:Record<string,any>[];hasMore:boolean}>(200,json(m+'/health/bookings',admin));
        assert.equal(report.summary.total,report.items.length);
        assert.equal(report.summary.completed,1);
        assert.equal(report.summary.cancelled,1);
        assert.equal(report.summary.sponsored,1);
        assert.equal(report.summary.customized,report.summary.total-1);
        assert.equal(report.summary.pending+report.summary.confirmed+report.summary.completed+report.summary.cancelled,report.summary.total);
        const sponsoredRows=report.items.filter(item=>item.package_kind==='sponsored');
        assert.equal(sponsoredRows[0].sponsor.name,'Synthetic broker');
        const filtered=await expected<{summary:Record<string,number>;items:Record<string,any>[]}>(200,json(m+'/health/bookings?status=completed&kind=customized&bookingType=clinic_visit&dateField=appointment&from='+today+'&to='+today,admin));
        assert.equal(filtered.items.length,1);
        assert.equal(filtered.summary.total,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/bookings?q=Synthetic%20user%20C',admin))).items.length,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/bookings?q='+encodeURIComponent(todayBooking.booking_code),admin))).items.length,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/bookings?providerId='+homeLab,admin))).items.length,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/bookings?sponsorKind=insurance&organizationId='+brokerId,admin))).items.length,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/bookings?package=full%20body&provider=synthetic%20diag',admin))).items.length>=1,true);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/health/bookings?package=nothing',admin))).items.length,0);
        await invalid(400,'to',json(m+'/health/bookings?from=2026-12-10&to=2026-12-01',admin));
        await invalid(400,'status',json(m+'/health/bookings?status=nonsense',admin));
        // The second admin owns no packages. It sees none of the bookings. The sponsor name is hidden without organization permission.
        const scoped=await expected<{summary:{total:number};items:unknown[]}>(200,json(m+'/health/bookings',secondAdmin));
        assert.equal(scoped.summary.total,0);
        await pool.query("UPDATE care_health_packages SET operator_id=(SELECT id FROM admins WHERE email='admin2@example.invalid') WHERE id=$1",[sponsoredBroker]);
        const limited=await expected<{items:Record<string,any>[]}>(200,json(m+'/health/bookings',secondAdmin));
        assert.equal(limited.items.length,1);
        assert.equal(limited.items[0].sponsor.name,null);
        assert.equal(limited.items[0].sponsor.restricted,true);
        await expected(403,json(m+'/health/bookings?sponsorKind=insurance',secondAdmin));
        await expected(404,json(m+'/health/bookings/'+firstBooking,secondAdmin));
        const xlsx=await request(m+'/health/bookings/export/xlsx?status=completed',admin);
        assert.equal(xlsx.status,200);
        const sheets=await readXlsx(Buffer.from(await xlsx.arrayBuffer()));
        assert.equal(sheets[0].data.length,2);
        const pdf=await request(m+'/health/bookings/export/pdf',admin);
        assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
        await expected(400,json(m+'/health/bookings/export/csv',admin));
        const overview=await expected<Record<string,any>>(200,json(m+'/health/overview',admin));
        assert.equal(overview.sponsored_bookings,0);
        assert.ok(overview.bookings_this_month>=3);
        assert.ok(overview.providers>=3);
        // Inactive package cannot take bookings, inactive provider cannot be booked.
        await expected(200,json(m+'/health/packages/'+customized+'/status',admin,'POST',{active:false}));
        await expected(404,json(u+'/health/bookings',user1,'POST',{packageId:customized,bookingType:'clinic_visit',date:inDays(8),slot:'10:00 AM',providerId:diagnostics,fastingConfirmed:true,requestKey:randomUUID()}));
        await expected(200,json(m+'/health/packages/'+customized+'/status',admin,'POST',{active:true}));
        await expected(200,json(m+'/health/providers/'+hospital+'/status',admin,'POST',{active:false}));
        await invalid(400,'providerId',json(u+'/health/bookings',user1,'POST',{packageId:customized,bookingType:'clinic_visit',date:inDays(8),slot:'10:00 AM',providerId:hospital,fastingConfirmed:true,requestKey:randomUUID()}));
        await expected(200,json(m+'/health/providers/'+hospital+'/status',admin,'POST',{active:true}));
    });

    await test('care and wellness programs, history reports and settings',async()=>{
        const program={name:'Synthetic Diabetic Care',services:'Doctor consults, Foot care',price:'2499',billingCycle:'Monthly',image:png};
        for(const service of ['care','wellness']) {
            await invalid(400,'name',json(m+'/programs/'+service,admin,'POST',{...program,name:' '}));
            await invalid(400,'services',json(m+'/programs/'+service,admin,'POST',{...program,services:''}));
            await invalid(400,'price',json(m+'/programs/'+service,admin,'POST',{...program,price:'-1'}));
            await invalid(400,'billing',json(m+'/programs/'+service,admin,'POST',{...program,billingCycle:'Weekly'}));
            await invalid(400,'programImage',json(m+'/programs/'+service,admin,'POST',{...program,image:{name:'a.svg',mime:'image/svg+xml',data:png.data}}));
        }
        await expected(400,json(m+'/programs/other',admin));
        const care=await expected<Record<string,any>>(201,json(m+'/programs/care',admin,'POST',program));
        const wellness=await expected<Record<string,any>>(201,json(m+'/programs/wellness',admin,'POST',{...program,name:'Synthetic Yoga',billingCycle:'Quarterly',image:undefined}));
        await invalid(409,'name',json(m+'/programs/care',admin,'POST',{...program,name:'synthetic diabetic care'}));
        await expected(201,json(m+'/programs/wellness',admin,'POST',{...program,image:webp}));
        assert.equal(care.price,'2499.00');
        assert.equal(care.has_image,true);
        assert.equal(wellness.has_image,false);
        await expected(404,json(m+'/programs/care/'+wellness.id,admin));
        await expected(404,json(m+'/programs/care/'+care.id,secondAdmin));
        assert.equal((await request(m+'/programs/care/'+care.id+'/image',admin)).headers.get('content-type'),'image/png');
        assert.equal((await request(m+'/programs/wellness/'+wellness.id+'/image',admin)).status,404);
        const edited=await expected<Record<string,any>>(200,json(m+'/programs/care/'+care.id,admin,'PUT',{...program,image:undefined,price:'2999.50'}));
        assert.equal(edited.price,'2999.50');
        assert.equal(edited.has_image,true);
        assert.equal(edited.version,2);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/programs/care?q=diabetic',admin))).items.length,1);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/programs/care?status=inactive',admin))).items.length,0);

        // Enrollment history is written by a future enrollment feature; the report reads real rows.
        await pool.query(`INSERT INTO care_program_enrollments(program_id,user_id,service,program_name,organization,status,enrolled_at,starts_on,completed_at) VALUES
            ($1,$2,'care','Synthetic Diabetic Care','Synthetic corporate','completed',now()-interval '40 days','2026-10-01',now()-interval '5 days'),
            ($1,$3,'care','Synthetic Diabetic Care',NULL,'active',now()-interval '3 days','2026-12-01',NULL),
            ($1,$3,'care','Synthetic Diabetic Care',NULL,'cancelled',now()-interval '1 days',NULL,NULL)`,[care.id,userA,userB]);
        const history=await expected<{summary:Record<string,number>;items:Record<string,any>[]}>(200,json(m+'/programs/care/enrollments',admin));
        assert.deepEqual(history.summary,{total:3,active:1,completed:1,cancelled:1});
        assert.equal(history.items[0].user_name,'Synthetic user B');
        assert.match(history.items[0].reference,/^ENR-\d+$/);
        const filtered=await expected<{summary:Record<string,number>;items:unknown[]}>(200,json(m+'/programs/care/enrollments?status=completed&programId='+care.id+'&q=user%20A',admin));
        assert.equal(filtered.items.length,1);
        assert.equal(filtered.summary.total,1);
        await invalid(400,'to',json(m+'/programs/care/enrollments?from=2026-12-10&to=2026-12-01',admin));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/programs/care/enrollments',secondAdmin))).items.length,0);
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/programs/wellness/enrollments',admin))).items.length,0);
        // Deactivation keeps history and changes later listings only.
        await expected(200,json(m+'/programs/care/'+care.id+'/status',admin,'POST',{active:false}));
        assert.equal((await expected<{items:unknown[]}>(200,json(m+'/programs/care/enrollments',admin))).items.length,3);
        const overview=await expected<Record<string,any>>(200,json(m+'/programs/care/overview',admin));
        assert.equal(overview.active_programs,0);
        assert.equal(overview.enrolled_users,1);
        assert.equal(overview.total_enrollments,3);
        assert.equal(overview.completion_rate,50);
        assert.equal(overview.top[0].label,'Synthetic Diabetic Care');
        const wellnessOverview=await expected<Record<string,any>>(200,json(m+'/programs/wellness/overview',admin));
        assert.equal(wellnessOverview.active_programs,2);
        assert.equal(wellnessOverview.completion_rate,null);
        const xlsx=await request(m+'/programs/care/enrollments/export/xlsx?status=active',admin);
        const sheets=await readXlsx(Buffer.from(await xlsx.arrayBuffer()));
        assert.equal(sheets[0].data.length,2);
        // Settings persist per service.
        await expected(200,json(m+'/settings/care_program',admin,'PUT',{values:{allowPlanPausing:true}}));
        await expected(200,json(m+'/settings/wellness_program',admin,'PUT',{values:{weeklyReminders:false}}));
        const careSettings=await expected<{items:{key:string;enabled:boolean}[]}>(200,json(m+'/settings/care_program',superAdmin));
        assert.equal(careSettings.items.find(item=>item.key==='allowPlanPausing')?.enabled,true);
        const wellnessSettings=await expected<{items:{key:string;enabled:boolean}[]}>(200,json(m+'/settings/wellness_program',superAdmin));
        assert.equal(wellnessSettings.items.find(item=>item.key==='weeklyReminders')?.enabled,false);
        assert.equal(wellnessSettings.items.find(item=>item.key==='groupClasses')?.enabled,true);
    });
} finally {
    await new Promise<void>(resolve=>listening.close(()=>resolve()));
    await pool.end();
}
