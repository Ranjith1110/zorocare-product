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

    const provider=(name:string,extra:Body={})=>({name,providerType:'Diagnostic Centre',city:'Bengaluru',state:'Karnataka',pin:'560001',address:'Synthetic road',supportsHomeCollection:false,...extra});
    const sql = (text:string,params:unknown[]=[])=>pool.query(text,params);
    const doctorRow = async(name:string,suffix:string,operator:number|null=null)=>(await sql(
        `INSERT INTO care_doctors(operator_id,name,mobile,email,specialty,registration) VALUES($1,$2,$3,$4,'General',$5) RETURNING id`,
        [operator,name,'91000000'+suffix,name.toLowerCase().replace(/ /g,'.')+'@example.invalid','REG-'+suffix])).rows[0].id as number;
    const bookingRow = async(user:number,code:string)=>(await sql(
        `INSERT INTO user_service_bookings(booking_code,user_id,service_id,service_title,consultation_type,patient_name,booking_date,booking_time,payment_type,payment_method)
         VALUES($1,$2,'svc','Synthetic','Synthetic','Synthetic patient','2026-12-01','10:00','free','none') RETURNING id`,[code,user])).rows[0].id as number;
    const storeRow = async(name:string,licence:string,operator:number|null=null)=>(await sql(
        `INSERT INTO care_stores(operator_id,name,contact,mobile,email,licence,licence_mime,licence_file,address,locality,city,district,state,pin,hours)
         VALUES($1,$2,'Contact','9100000000','store@example.invalid',$3,'image/png','\\x89','Road','Area','Bengaluru','Bengaluru','Karnataka','560001','9-5') RETURNING id`,
        [operator,name,licence])).rows[0].id as number;
    const stockRow = async(store:number,name:string)=>(await sql(
        `INSERT INTO care_inventory(store_id,name,category,manufacturer,strength,form,pack,mrp,price,stock,requires_rx,batch)
         VALUES($1,$2,'Analgesic','Maker','500 mg','Tablet','10',100,90,50,false,'B1') RETURNING id`,[store,name])).rows[0].id as number;
    const orderRow = async(user:number,store:number,inventory:number,status:string)=>{
        const id=(await sql(`INSERT INTO care_orders(request_key,user_id,store_id,address,pin,requires_rx,total,status) VALUES(gen_random_uuid(),$1,$2,'Road','560001',false,90,$3) RETURNING id`,[user,store,status])).rows[0].id as number;
        await sql(`INSERT INTO care_order_items(order_id,inventory_id,medicine_name,strength,category,batch,unit_price,quantity) VALUES($1,$2,'Synthetic medicine','500 mg','Analgesic','B1',90,1)`,[id,inventory]);
        return id;
    };
    const present=async(path:string,token:string,id:number)=>{
        const list=await expected<{items:{id:number}[]}>(200,json(path,token));
        return list.items.some(item=>item.id===id);
    };
    const eventsFor=async(type:string,id:number)=>(await sql('SELECT action FROM care_events WHERE entity_type=$1 AND entity_id=$2 ORDER BY id',[type,id])).rows.map((r:{action:string})=>r.action);

    await test('catalog overview is empty on a fresh database, then follows real records',async()=>{
        type Overview={active_doctors:number;consultations:number;stores:number;orders:number;providers:number;active_packages:number;bookings:number;care_programs:number;
            wellness_programs:number;transactions:number;previous_transactions:number;booked_paise:number;recent:{name:string}[]};
        await expected(401,json(m+'/catalog'));
        await expected(403,json(m+'/catalog',user1));
        await expected(403,json(m+'/catalog',restricted));
        const empty=await expected<Overview>(200,json(m+'/catalog',superAdmin));
        for(const [key,value] of Object.entries(empty)) if(key!=='recent'&&key!=='services') assert.equal(value,0,key+' must be a real zero');
        assert.deepEqual(empty.recent,[]);
        const labId=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Overview Lab')))).id;
        const programId=(await expected<{id:number}>(201,json(m+'/programs/care',admin,'POST',{name:'Overview program',services:'Coaching',price:'100',billingCycle:'Monthly'}))).id;
        const after=await expected<Overview>(200,json(m+'/catalog',admin));
        assert.equal(after.providers,1); assert.equal(after.care_programs,1);
        assert.deepEqual(after.recent.map(item=>item.name).sort(),['Care Programs','Health Checkup Booking']);
        const other=await expected<Overview>(200,json(m+'/catalog',secondAdmin));
        assert.equal(other.providers,0); assert.equal(other.care_programs,0);
        await expected(200,json(m+'/health/providers/'+labId,admin,'DELETE'));
        await expected(200,json(m+'/programs/care/'+programId,admin,'DELETE'));
        const cleared=await expected<Overview>(200,json(m+'/catalog',admin));
        assert.equal(cleared.providers,0); assert.equal(cleared.care_programs,0);
    });

    await test('doctors: detail, delete when unused, archive with history, block when active',async()=>{
        const operatorOne=(await sql("SELECT id FROM admins WHERE email='operator@example.invalid'")).rows[0].id as number;
        const unused=await doctorRow('Unused Doctor','000001',operatorOne);
        const detail=await expected<{name:string;consultation_count:number;files:string[]}>(200,json(m+'/doctors/'+unused,admin));
        assert.equal(detail.name,'Unused Doctor'); assert.equal(detail.consultation_count,0); assert.deepEqual(detail.files,[]);
        await expected(403,json(m+'/doctors/'+unused,user1)); await expected(401,json(m+'/doctors/'+unused));
        const plan=await expected<{action:string}>(200,json(m+'/doctors/'+unused+'/removal',admin));
        assert.equal(plan.action,'delete');
        await expected(403,json(m+'/doctors/'+unused,restricted,'DELETE'));
        await expected(403,json(m+'/doctors/'+unused,user1,'DELETE'));
        await expected(404,json(m+'/doctors/'+unused,secondAdmin,'DELETE'));   // another operator cannot delete it
        await expected(200,json(m+'/doctors/'+unused,admin,'DELETE'));
        assert.equal((await sql('SELECT 1 FROM care_doctors WHERE id=$1',[unused])).rowCount,0);
        await expected(404,json(m+'/doctors/'+unused,admin,'DELETE'));      // repeated deletion
        await expected(400,json(m+'/doctors/abc',admin,'DELETE'));
        assert.deepEqual(await eventsFor('doctor',unused),['deleted']);

        const owned=await doctorRow('History Doctor','000002',(await sql("SELECT id FROM admins WHERE email='operator@example.invalid'")).rows[0].id);
        const booking=await bookingRow(userA,'ZC-DEL-1');
        await sql(`INSERT INTO care_consultations(user_id,booking_id,doctor_id,patient_name,specialty,mode,status) VALUES($1,$2,$3,'Synthetic patient','General','video','in_progress')`,[userA,booking,owned]);
        const blocked=await expected<{action:string}>(200,json(m+'/doctors/'+owned+'/removal',admin));
        assert.equal(blocked.action,'blocked');
        await expected(409,json(m+'/doctors/'+owned,admin,'DELETE'));
        assert.equal((await sql('SELECT 1 FROM care_doctors WHERE id=$1 AND archived_at IS NULL',[owned])).rowCount,1);
        await sql("UPDATE care_consultations SET status='completed' WHERE booking_id=$1",[booking]);
        assert.equal((await expected<{action:string}>(200,json(m+'/doctors/'+owned+'/removal',admin))).action,'archive');
        assert.equal(await present(m+'/doctors',admin,owned),true);
        const archived=await expected<{action:string}>(200,json(m+'/doctors/'+owned,admin,'DELETE'));
        assert.equal(archived.action,'archive');
        assert.equal(await present(m+'/doctors',admin,owned),false);
        await expected(404,json(m+'/doctors/'+owned,admin));                    // detail hidden
        await expected(404,json(m+'/doctors/'+owned,admin,'DELETE'));           // repeat is safe
        await expected(404,json(m+'/doctors/'+owned+'/status',admin,'POST',{action:'activate'}));
        const kept=(await sql('SELECT active,available,archived_at FROM care_doctors WHERE id=$1',[owned])).rows[0];
        assert.equal(kept.active,false); assert.ok(kept.archived_at);
        assert.equal((await sql('SELECT count(*)::int n FROM care_consultations WHERE doctor_id=$1',[owned])).rows[0].n,1,'history kept');
        assert.deepEqual(await eventsFor('doctor',owned),['archived']);
    });

    await test('stores and medicine: ownership, history, open orders',async()=>{
        const operatorId=(await sql("SELECT id FROM admins WHERE email='operator@example.invalid'")).rows[0].id as number;
        const empty=await storeRow('Empty Store','LIC-EMPTY',operatorId);
        const emptyStock=await stockRow(empty,'Unordered medicine');
        assert.equal((await expected<{listings:number}>(200,json(m+'/stores/'+empty,admin))).listings,1);
        const item=await expected<{name:string;store_name:string}>(200,json(m+'/inventory/'+empty+'/'+emptyStock,admin));
        assert.equal(item.store_name,'Empty Store');
        await expected(404,json(m+'/stores/'+empty,secondAdmin));                              // other tenant
        await expected(404,json(m+'/stores/'+empty,secondAdmin,'DELETE'));
        await expected(404,json(m+'/inventory/'+empty+'/'+emptyStock,secondAdmin,'DELETE'));
        assert.equal((await expected<{action:string}>(200,json(m+'/inventory/'+empty+'/'+emptyStock+'/removal',admin))).action,'delete');
        await expected(200,json(m+'/inventory/'+empty+'/'+emptyStock,admin,'DELETE'));
        assert.equal((await sql('SELECT 1 FROM care_inventory WHERE id=$1',[emptyStock])).rowCount,0);
        await expected(404,json(m+'/inventory/'+empty+'/'+emptyStock,admin,'DELETE'));
        await expected(404,json(m+'/inventory/'+(empty+999)+'/'+emptyStock,admin,'DELETE'));
        const second=await stockRow(empty,'Second unordered');
        await expected(200,json(m+'/stores/'+empty,admin,'DELETE'));
        assert.equal((await sql('SELECT 1 FROM care_stores WHERE id=$1',[empty])).rowCount,0);
        assert.equal((await sql('SELECT 1 FROM care_inventory WHERE id=$1',[second])).rowCount,0,'unused inventory goes with an unused store');

        const used=await storeRow('Used Store','LIC-USED',operatorId);
        const stock=await stockRow(used,'Ordered medicine');
        const open=await orderRow(userA,used,stock,'pending');
        assert.equal((await expected<{action:string}>(200,json(m+'/stores/'+used+'/removal',admin))).action,'blocked');
        await expected(409,json(m+'/stores/'+used,admin,'DELETE'));
        await expected(409,json(m+'/inventory/'+used+'/'+stock,admin,'DELETE'));
        await sql("UPDATE care_orders SET status='delivered' WHERE id=$1",[open]);
        assert.equal((await expected<{action:string}>(200,json(m+'/inventory/'+used+'/'+stock+'/removal',admin))).action,'archive');
        await expected(200,json(m+'/inventory/'+used+'/'+stock,admin,'DELETE'));
        const list=await expected<{items:{id:number}[]}>(200,json(m+'/inventory?store='+used,admin));
        assert.equal(list.items.some(row=>row.id===stock),false);
        assert.equal((await sql('SELECT 1 FROM care_order_items WHERE inventory_id=$1',[stock])).rowCount,1,'order line preserved');
        const archived=await expected<{action:string}>(200,json(m+'/stores/'+used,admin,'DELETE'));
        assert.equal(archived.action,'archive');
        assert.equal(await present(m+'/stores',admin,used),false);
        assert.equal((await sql('SELECT 1 FROM care_orders WHERE store_id=$1',[used])).rowCount,1,'order history kept');
        const orders=await expected<{items:{id:number}[]}>(200,json(m+'/orders',admin));
        assert.ok(orders.items.some(row=>row.id===open),'historical orders still listed');
        const summary=await expected<{stores:number;active_stores:number}>(200,json(m+'/orders/overview',admin));
        assert.equal(summary.stores,0);
        await expected(404,json(m+'/stores/'+used+'/status',admin,'POST',{action:'activate'}));
        await expected(404,json(m+'/stores/'+used,admin,'PUT',{name:'Edited'}));
    });

    await test('health providers, packages and programs: delete, archive, block and counts',async()=>{
        const lab=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Lifecycle Lab')))).id;
        const spare=(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Spare Lab',{pin:'560009'})))).id;
        const detail=await expected<{name:string;bookings:number;assigned_packages:unknown[]}>(200,json(m+'/health/providers/'+spare,admin));
        assert.equal(detail.name,'Spare Lab'); assert.equal(detail.bookings,0); assert.deepEqual(detail.assigned_packages,[]);
        await expected(404,json(m+'/health/providers/'+spare,secondAdmin));
        await expected(404,json(m+'/health/providers/'+spare,secondAdmin,'DELETE'));
        assert.equal((await expected<{action:string}>(200,json(m+'/health/providers/'+spare+'/removal',admin))).action,'delete');
        await expected(200,json(m+'/health/providers/'+spare,admin,'DELETE'));
        await expected(404,json(m+'/health/providers/'+spare,admin,'DELETE'));

        const pkg=(await expected<{id:number}>(201,json(m+'/health/packages',admin,'POST',{kind:'customized',name:'Lifecycle Package',actualPrice:'1000',offerPrice:'800',parameters:['CBC','Lipid'],providerIds:[lab],image:png}))).id;
        assert.equal((await expected<{action:string}>(200,json(m+'/health/providers/'+lab+'/removal',admin))).action,'archive','assigned provider is archived, not deleted');
        const booking=await bookingRow(userA,'ZC-DEL-2');
        const bookingId=(await sql(`INSERT INTO care_health_bookings(booking_id,user_id,patient_name,package_id,package_name,package_kind,parameters,charged_paise,provider_id,provider_name,provider_city,
            booking_type,appointment_date,appointment_slot,request_key,status) VALUES($1,$2,'Synthetic patient',$3,'Lifecycle Package','customized','[]',80000,$4,'Lifecycle Lab','Bengaluru','clinic_visit',current_date+3,'09:00-10:00','request-key-1','confirmed') RETURNING id`,[booking,userA,pkg,lab])).rows[0].id as number;
        assert.equal((await expected<{action:string}>(200,json(m+'/health/packages/'+pkg+'/removal',admin))).action,'blocked');
        await expected(409,json(m+'/health/packages/'+pkg,admin,'DELETE'));
        await expected(409,json(m+'/health/providers/'+lab,admin,'DELETE'));
        await sql("UPDATE care_health_bookings SET status='completed' WHERE id=$1",[bookingId]);
        const archivedPackage=await expected<{action:string}>(200,json(m+'/health/packages/'+pkg,admin,'DELETE'));
        assert.equal(archivedPackage.action,'archive');
        assert.equal(await present(m+'/health/packages',admin,pkg),false);
        await expected(404,json(m+'/health/packages/'+pkg,admin));
        await expected(404,json(m+'/health/packages/'+pkg+'/status',admin,'POST',{active:true}));
        const bookings=await expected<{items:{id:number}[]}>(200,json(m+'/health/bookings',admin));
        assert.ok(bookings.items.some(row=>row.id===bookingId),'booking history still listed');
        const eligible=await expected<{items:{id:number}[]}>(200,json(u+'/health/packages',user1));
        assert.equal(eligible.items.some(row=>row.id===pkg),false,'archived package is not offered to users');
        await expected(200,json(m+'/health/providers/'+lab,admin,'DELETE'));
        assert.equal(await present(m+'/health/providers',admin,lab),false);
        const overview=await expected<{providers:number;active_packages:number}>(200,json(m+'/health/overview',admin));
        assert.equal(overview.active_packages,0);

        const plain=(await expected<{id:number}>(201,json(m+'/health/packages',admin,'POST',{kind:'customized',name:'Unbooked Package',actualPrice:'500',offerPrice:'400',parameters:['CBC'],providerIds:[(await expected<{id:number}>(201,json(m+'/health/providers',admin,'POST',provider('Third Lab',{pin:'560010'})))).id],image:png}))).id;
        assert.equal((await expected<{action:string}>(200,json(m+'/health/packages/'+plain+'/removal',admin))).action,'delete');
        await expected(200,json(m+'/health/packages/'+plain,admin,'DELETE'));
        assert.equal((await sql('SELECT 1 FROM care_health_package_parameters WHERE package_id=$1',[plain])).rowCount,0);
        assert.equal((await sql('SELECT 1 FROM care_health_package_providers WHERE package_id=$1',[plain])).rowCount,0);

        for(const service of ['care','wellness'] as const) {
            const program=(await expected<{id:number}>(201,json(m+'/programs/'+service,admin,'POST',{name:'Lifecycle '+service,services:'Coaching',price:'100',billingCycle:'Monthly'}))).id;
            await expected(404,json(m+'/programs/'+service+'/'+program,secondAdmin,'DELETE'));
            await expected(404,json(m+'/programs/'+(service==='care'?'wellness':'care')+'/'+program,admin,'DELETE'));   // wrong service
            await sql(`INSERT INTO care_program_enrollments(program_id,user_id,service,program_name) VALUES($1,$2,$3,'Lifecycle')`,[program,userA,service]);
            await expected(409,json(m+'/programs/'+service+'/'+program,admin,'DELETE'));
            await sql("UPDATE care_program_enrollments SET status='completed' WHERE program_id=$1",[program]);
            assert.equal((await expected<{action:string}>(200,json(m+'/programs/'+service+'/'+program,admin,'DELETE'))).action,'archive');
            assert.equal((await sql('SELECT 1 FROM care_program_enrollments WHERE program_id=$1',[program])).rowCount,1);
            const listed=await expected<{items:{id:number}[]}>(200,json(m+'/programs/'+service,admin));
            assert.equal(listed.items.some(row=>row.id===program),false);
            const stats=await expected<{active_programs:number;total_enrollments:number}>(200,json(m+'/programs/'+service+'/overview',admin));
            assert.equal(stats.active_programs,0);
            assert.equal(stats.total_enrollments,1,'historical participation still reported');
            const unused=(await expected<{id:number}>(201,json(m+'/programs/'+service,admin,'POST',{name:'Unused '+service,services:'Coaching',price:'100',billingCycle:'Monthly'}))).id;
            assert.equal((await expected<{action:string}>(200,json(m+'/programs/'+service+'/'+unused,admin,'DELETE'))).action,'delete');
            assert.equal((await sql('SELECT 1 FROM care_programs WHERE id=$1',[unused])).rowCount,0);
        }
    });

    await test('concurrent deletion of one record applies once',async()=>{
        const id=await doctorRow('Race Doctor','000003');
        const results=await Promise.all([1,2,3].map(()=>json(m+'/doctors/'+id,superAdmin,'DELETE')));
        assert.deepEqual(results.map(r=>r.status).sort(),[200,404,404]);
    });
} finally {
    listening.close();
    await pool.end();
}
