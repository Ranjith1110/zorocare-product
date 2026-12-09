import type { FieldFeedback } from './formValidation';
import { FieldError, checkFields, deliveryAddressRule, intRule, oneOf, optionalId, orderQuantityRule, pinRule } from '../../../../server/src/care/validationRules';
import { useFormValidation } from './formValidation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../common/Button';
import { DataTable,Td,Tr } from '../common/service-management/serviceUi';
import { care, money, query, shortRef } from './careApi';
import type { Paged } from './careApi';
import { Area, Dialog, Field, Notice, Pages, Picker, Specialty } from './CareUi';
import { options } from './display';
import { useCare, useCareAction, useFilters } from './careHooks';
import type { InventoryItem, Order, PrescriptionRow } from './careTypes';
import { ConsultationList, PrescriptionHistory } from './ConsultationList';
import { OrderList } from './OrderList';

interface Options {
    bookings:{id:number;booking_code:string;patient_name:string;service_title:string;booking_time:string;booking_date:string;booked_specialty:string|null;care_dependent_id:number|null}[];
    dependents:{id:number;name:string;relation:string}[];
    doctors:{id:number;name:string;specialty:string}[];
    specialties:string[];
}
export function UserConsultations() {
    const [params]=useSearchParams();
    const [booking,setBooking]=useState(params.get('booking')??'');
    const [dependent,setDependent]=useState('');
    const [doctor,setDoctor]=useState('');
    const [specialty,setSpecialty]=useState('');
    const [mode,setMode]=useState('video');
    const [tab,setTab]=useState<'consultations'|'prescriptions'>('consultations');
    const [refresh,setRefresh]=useState(0);
    const opts=useCare<Options>('user','/consultations/options',8000);
    const action=useCareAction();
    const validation=useFormValidation();
    const selected=opts.data?.bookings.find(b=>String(b.id)===booking || b.booking_code===booking);
    const chosenSpecialty=selected?.booked_specialty??specialty;
    const patientId=selected?.care_dependent_id?String(selected.care_dependent_id):dependent;
    async function request(e:FormEvent<HTMLFormElement>){
        e.preventDefault();
        if(!validation.check(()=>checkFields({
            bookingId:intRule('Consultation booking'),dependentId:optionalId,doctorId:optionalId,
            specialty:oneOf(opts.data?.specialties??[],'Specialization'),mode:oneOf(['voice','video'],'Consultation mode'),
        },{bookingId:selected?.id,dependentId:patientId,doctorId:doctor,specialty:chosenSpecialty,mode}))||!selected)return;
        const response=await action.run(()=>care('user','/consultations',{
            method:'POST',body:{bookingId:selected.id,dependentId:patientId,doctorId:doctor,specialty:chosenSpecialty,mode},
        }),'Consultation requested. Check this page for the doctor’s response.',validation.report);
        if(response){setBooking('');setDependent('');opts.reload();setTab('consultations');setRefresh(v=>v+1);}
    }
    return <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h1 className="font-heading text-xl font-bold sm:text-2xl">Instant Doctor Consultation</h1>
                <p className="text-sm text-fg-muted">Connect to a verified doctor from an existing consultation booking.</p></div>
            <Link className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-brand" to="/user/services">Your benefits</Link>
        </div>
        <div className="space-y-3 rounded-lg border border-line bg-surface p-3 sm:p-4">
            <h2 className="font-semibold">Request a consultation</h2>
            <Notice error={opts.error||validation.general||(action.notice?.error?action.notice.text:undefined)} loading={opts.loading}
                text={action.notice?.error?undefined:action.notice?.text}/>
            {opts.data&&opts.data.bookings.length===0&&<p className="text-sm text-fg-muted">You have no confirmed consultation bookings waiting to be connected.</p>}
            {opts.data&&opts.data.bookings.length>0&&<form noValidate className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={e=>void request(e)}>
                <Picker {...validation.field('bookingId',intRule('Consultation booking'))} label="Consultation booking" value={selected?String(selected.id):''} required empty="Select booking"
                    options={opts.data.bookings.map(b=>({value:String(b.id),label:b.booking_code+' · '+b.patient_name+' · '+b.booking_date+' '+b.booking_time}))} onChange={value=>{setBooking(value);setDoctor('');setDependent('');}}/>
                {selected?.care_dependent_id?<Field {...validation.field('dependentId')} label="Booked patient" value={selected.patient_name} readOnly/>:
                    <Picker {...validation.field('dependentId',optionalId)} label="Patient" value={dependent} empty="Myself" options={opts.data.dependents.map(d=>({value:String(d.id),label:d.name+' · '+d.relation}))} onChange={setDependent}/>}
                {selected?.booked_specialty?<Field {...validation.field('specialty')} label="Booked specialization" value={selected.booked_specialty} readOnly/>:
                    <Specialty {...validation.field('specialty',oneOf(opts.data.specialties,'Specialization'))} choices={opts.data.specialties} value={specialty} required set={value=>{setSpecialty(value);setDoctor('');}}/>}
                <Picker {...validation.field('doctorId',optionalId)} label="Doctor" value={doctor} empty="First available verified doctor"
                    options={opts.data.doctors.filter(d=>d.specialty===chosenSpecialty).map(d=>({value:String(d.id),label:d.name}))} onChange={setDoctor}/>
                <Picker {...validation.field('mode',oneOf(['voice','video'],'Consultation mode'))} required label="Consultation mode" value={mode} options={options(['voice','video'])} onChange={setMode}/>
                <Button type="submit" disabled={action.busy}>{action.busy?'Submitting…':'Submit request'}</Button>
            </form>}
        </div>
        <div className="flex flex-wrap gap-2"><Button variant={tab==='consultations'?'primary':'neutral'} onClick={()=>setTab('consultations')}>Consultation history</Button>
            <Button variant={tab==='prescriptions'?'primary':'neutral'} onClick={()=>setTab('prescriptions')}>Prescriptions</Button></div>
        {tab==='consultations'?<ConsultationList key={refresh} role="user" refresh specialties={opts.data?.specialties}/>:<PrescriptionHistory role="user"/>}
    </section>;
}

type Cart = { item:InventoryItem; quantity:string };
export function UserMedicineOrders() {
    const [zip,setZip]=useState('');
    const [location,setLocation]=useState('');
    const [tab,setTab]=useState<'shop'|'orders'>('shop');
    const [cart,setCart]=useState<Cart[]>([]);
    const [checkout,setCheckout]=useState<string>();
    const [accepted,setAccepted]=useState<Order>();
    const {filters,applied,set,page,issues}=useFilters();
    const list=useCare<Paged<InventoryItem>>('user',location?'/pharmacy'+query({...applied,pin:location}):null);
    const rxNeeded=cart.some(line=>line.item.requires_rx);
    const prescription=useCare<Paged<PrescriptionRow>>('user',checkout&&rxNeeded?'/prescriptions':null);
    const action=useCareAction();
    const lookup=useFormValidation();
    const validation=useFormValidation();
    const total=cart.reduce((sum,line)=>sum+line.item.price*(Number(line.quantity)||0),0);
    const qtyRule=(item:InventoryItem)=>intRule('Quantity',1,Math.min(item.stock,100));
    function verifyCart() {
        const errors:Record<string,string>={};
        cart.forEach(({item,quantity},i)=>{
            try {qtyRule(item)(quantity);}
            catch(error) {errors['items.'+i+'.quantity']=(error as Error).message;}
        });
        if(!cart.length)errors.items='Select at least one medicine.';
        if(cart.length>30)errors.items='Select at most 30 medicines.';
        if(Object.keys(errors).length)throw new FieldError(errors);
    }
    function add(item:InventoryItem) {
        if(cart[0]&&cart[0].item.store_id!==item.store_id)return;
        setCart(lines=>lines.some(line=>line.item.id===item.id)?lines:lines.concat({item,quantity:'1'}));
    }
    async function place(e:FormEvent<HTMLFormElement>){
        e.preventDefault();
        const form=new FormData(e.currentTarget);
        if(!cart[0]||!checkout)return;
        if(!validation.check(()=>{
            checkFields({address:deliveryAddressRule,prescriptionId:rxNeeded?intRule('Prescription'):optionalId},Object.fromEntries(form));
            verifyCart();
        }))return;
        const placed=await action.run(()=>care<Order>('user','/orders',{method:'POST',body:{
            storeId:cart[0].item.store_id,pin:location,address:form.get('address'),prescriptionId:form.get('prescriptionId'),
            requestKey:checkout,items:cart.map(l=>({id:l.item.id,quantity:orderQuantityRule(l.quantity),expectedUnitPrice:l.item.price})),
        }}),undefined,validation.report);
        if(placed){setAccepted(placed);setCheckout(undefined);setCart([]);setTab('orders');list.reload();}
    }
    return <section className="space-y-4">
        <div><h1 className="font-heading text-xl font-bold sm:text-2xl">Order Medicine</h1>
            <p className="text-sm text-fg-muted">Browse stock at verified ZoroCare pharmacies serving your delivery PIN code.</p></div>
        <div className="flex flex-wrap gap-2">
            <Button variant={tab==='shop'?'primary':'neutral'} onClick={()=>setTab('shop')}>Find medicines</Button>
            <Button variant={tab==='orders'?'primary':'neutral'} onClick={()=>setTab('orders')}>My orders</Button>
        </div>
        {accepted&&<Notice text={'Order '+shortRef(accepted.reference)+' placed · '+money(accepted.total)} />}
        {tab==='orders'?<OrderList role="user"/>:<div className="space-y-3">
            <form noValidate className="flex flex-wrap items-end gap-2" onSubmit={e=>{
                e.preventDefault();
                if(!lookup.check(()=>checkFields({pin:pinRule},{pin:zip})))return;
                const code=pinRule(zip);
                if(location!==code&&cart.length&&!window.confirm('Changing location clears the current order. Continue?'))return;
                if(location!==code)setCart([]);
                setZip(code);setLocation(code);set('page',1);list.reload();
            }}>
                <Field {...lookup.field('pin',pinRule)} label="Delivery PIN code" value={zip} inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" required onChange={e=>setZip(e.target.value)}/>
                <Button type="submit">Check availability</Button>
                {location&&<Field label="Search medicines" error={issues.q} value={String(filters.q??'')} onChange={e=>set('q',e.target.value)}/>}
            </form>
            <Notice loading={list.loading} error={list.error||lookup.general}/>
            {list.data&&<><DataTable head={['Medicine','Store','Price','Availability','Action']} empty={!list.data.items.length}
                emptyTitle="No available medicines match this location and search" minWidth={570}>
                {list.data.items.map(item=><Tr key={item.id}>
                    <Td strong>{item.name}<span className="block text-xs text-fg-muted">{item.strength} · {item.form} · {item.pack}</span></Td>
                    <Td>{item.store_name}</Td><Td>{money(item.price)}</Td><Td>{item.stock>5?'In stock':item.stock+' available'}
                        {item.requires_rx&&<span className="block text-xs text-fg-muted">Prescription required</span>}</Td>
                    <Td><Button variant="secondary" onClick={()=>add(item)} disabled={!!cart[0]&&cart[0].item.store_id!==item.store_id||cart.some(l=>l.item.id===item.id)}>
                        {cart.some(l=>l.item.id===item.id)?'Added':'Add'}</Button></Td>
                </Tr>)}
            </DataTable><Pages page={page} more={list.data.hasMore} go={v=>set('page',v)}/></>}
            {!!cart.length&&<section className="space-y-3 rounded-lg border border-line bg-surface p-3">
                <h2 className="font-semibold">{cart[0].item.store_name} order</h2>
                <p className="text-xs text-fg-muted">Each order is fulfilled by one store.</p>
                {cart.map(({item,quantity},index)=><div className="flex flex-wrap items-end gap-3" key={item.id}>
                    <p className="min-w-32 flex-1 self-center text-sm">{item.name} · {money(item.price)}</p>
                    <div className="w-36"><Field label="Quantity" {...validation.field('items.'+index+'.quantity',qtyRule(item))}
                        type="number" value={quantity} min={1} max={Math.min(item.stock,100)} required
                        onChange={e=>{const count=e.target.value;setCart(old=>old.map(line=>line.item.id===item.id?{item,quantity:count}:line));}}/></div>
                    <Button variant="neutral" onClick={()=>{validation.check(()=>{});setCart(old=>old.filter(l=>l.item.id!==item.id));}}>Remove {item.name}</Button>
                </div>)}
                <Notice error={validation.errors.items}/>
                <div className="flex flex-wrap items-center justify-between gap-2"><strong>Order value {money(total)}</strong>
                    <Button onClick={()=>{if(validation.check(verifyCart))setCheckout(crypto.randomUUID());}}>Review order</Button></div>
            </section>}
        </div>}
        {checkout&&<Dialog title="Review medicine order" onClose={()=>setCheckout(undefined)}>
            <form noValidate onSubmit={e=>void place(e)} className="space-y-3">
                <ul className="space-y-1 text-sm">{cart.map(({item,quantity})=><li key={item.id}>{item.name} {item.strength} × {quantity} · {money(item.price*Number(quantity))}</li>)}</ul>
                <p className="text-sm font-semibold">Order value {money(total)} · PIN {location}</p>
                <Address feedback={validation.field('address',deliveryAddressRule)}/>
                {rxNeeded&&<><PrescriptionPicker items={prescription.data?.items??[]} feedback={validation.field('prescriptionId',intRule('Prescription'))}/>
                    <Notice error={prescription.error} loading={prescription.loading}/></>}
                <Notice error={validation.general||validation.errors.pin||(action.notice?.error?action.notice.text:undefined)}/>
                <p className="text-xs text-fg-muted">Availability and prices are checked again when you confirm. Prescription orders wait for authorized pharmacy review.</p>
                <Button type="submit" disabled={action.busy}>{action.busy?'Submitting…':'Confirm order'}</Button>
            </form>
        </Dialog>}
    </section>;
}

function Address({feedback}:{feedback:FieldFeedback&{name?:string}}){
    const [value,setValue]=useState('');
    return <Area {...feedback} label="Delivery address" value={value} onChange={setValue} required/>;
}
function PrescriptionPicker({items,feedback}:{items:PrescriptionRow[];feedback:FieldFeedback&{name?:string}}){
    const [id,setId]=useState('');
    return <Picker {...feedback} label="Submitted ZoroCare prescription" empty="Select a prescription" required value={id} onChange={setId}
        options={items.filter(r=>r.submitted_at).map(r=>({value:String(r.id),label:shortRef(r.reference)+' · '+r.patient_name+' · '+r.doctor_name}))}/>;
}
