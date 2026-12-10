import { useState } from 'react';
import type { FormEvent } from 'react';
import Button from '../common/Button';
import { DataTable, EmptyState, Td, Tr } from '../common/service-management/serviceUi';
import { FieldError, deliveryAddressRule, oneOf, pinRule } from '../../../../server/src/care/validationRules';
import { appointmentDate, appointmentSlots, bookingTypeLabels, istToday, maxBookingDays } from '../../../../server/src/care/healthRules';
import { care, formatDate, query } from './careApi';
import { AuthImage } from './AuthImage';
import { rupees } from './authImageHooks';
import { Area, Badge, Dialog, Field, Notice, Picker } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { useFormValidation } from './formValidation';
import { human } from './display';
import type { HealthBooking } from './healthTypes';

interface UserPackage {id:number;kind:'customized'|'sponsored';name:string;actual_price:string|null;offer_price:string|null;booking_type:'clinic_visit'|'home_collection'|null;
    has_image:boolean;parameter_count:number;sponsor_name:string|null}
interface PackageDetail extends UserPackage {parameters:string[];providers:{id:number;name:string;provider_type:string;city:string;state:string;supports_home_collection:boolean}[]}
interface Options {dependents:{id:number;name:string;relation:string}[];slots:string[];bookingTypes:{value:'clinic_visit'|'home_collection';label:string}[];
    profile:{name:string;pincode:string|null;location:string|null};settings:{requireFasting:boolean;autoAssign:boolean;allowHomeCollection:boolean}}

export function UserHealthCheckups() {
    const [tab,setTab]=useState<'book'|'bookings'>('book');
    const [search,setSearch]=useState('');
    const [kind,setKind]=useState('');
    const [selected,setSelected]=useState<number>();
    const [done,setDone]=useState<HealthBooking>();
    const list=useCare<{items:UserPackage[]}>('user',tab==='book'?'/health/packages'+query({q:search,kind}):null);
    return <section className="space-y-4" aria-label="Health checkup booking">
        <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="font-heading text-xl font-bold text-fg">Health Checkups</h1>
            <div role="tablist" aria-label="Health checkup sections" className="flex gap-2">
                {(['book','bookings'] as const).map(id=><Button key={id} variant={tab===id?'primary':'neutral'} role="tab" aria-selected={tab===id} onClick={()=>setTab(id)}>{id==='book'?'Book a checkup':'My bookings'}</Button>)}
            </div></div>
        {tab==='book'&&<>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Search packages" type="search" value={search} onChange={e=>setSearch(e.target.value)}/>
                <Picker label="Package type" value={kind} onChange={setKind} empty="All packages" options={[{value:'customized',label:'Health packages'},{value:'sponsored',label:'Sponsored by my organization'}]}/></div>
            <Notice error={list.error} loading={list.loading}/>
            {!list.loading&&!list.error&&!list.data?.items.length&&<EmptyState title="No packages available" hint="Packages offered to you will appear here."/>}
            <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">{(list.data?.items??[]).map(item=><article key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                {item.has_image&&<AuthImage role="user" path={'/health/packages/'+item.id+'/image'} alt={item.name} className="h-32 w-full object-cover"/>}
                <div className="flex flex-1 flex-col gap-2 p-4">
                    <h2 className="text-[14px] font-semibold text-fg">{item.name}</h2>
                    <p className="text-xs text-fg-muted">{item.parameter_count} parameter{item.parameter_count===1?'':'s'}{item.kind==='sponsored'?' · Sponsored by '+(item.sponsor_name??'your organization')+' · '+(item.booking_type?bookingTypeLabels[item.booking_type]:''):''}</p>
                    <p className="mt-auto text-sm">{item.kind==='sponsored'?<strong className="text-emerald-600">Covered — no charge</strong>:<><strong>{rupees(item.offer_price)}</strong> <s className="text-fg-subtle">{rupees(item.actual_price)}</s></>}</p>
                    <Button onClick={()=>setSelected(item.id)}>View &amp; book</Button>
                </div></article>)}</div>
        </>}
        {tab==='bookings'&&<MyBookings/>}
        {selected&&<BookingDialog id={selected} close={()=>setSelected(undefined)} booked={booking=>{setSelected(undefined);setDone(booking);setTab('bookings');}}/>}
        {done&&<Dialog title="Booking confirmed" onClose={()=>setDone(undefined)}><p className="text-sm">Your booking <strong>{done.booking_code}</strong> for {done.package_name} at {done.provider_name} on {done.appointment_date}, {done.appointment_slot} has been placed.
            Status: {human(done.status)}.</p><Button className="mt-3" onClick={()=>setDone(undefined)}>Done</Button></Dialog>}
    </section>;
}

function BookingDialog({id,close,booked}:{id:number;close:()=>void;booked:(b:HealthBooking)=>void}) {
    const detail=useCare<PackageDetail>('user','/health/packages/'+id);
    const options=useCare<Options>('user','/health/options');
    const validation=useFormValidation();
    const action=useCareAction();
    const [requestKey]=useState(()=>crypto.randomUUID());
    const [dependent,setDependent]=useState('');
    const [type,setType]=useState('');
    const [provider,setProvider]=useState('');
    const [date,setDate]=useState('');
    const [slot,setSlot]=useState('');
    const [address,setAddress]=useState('');
    const [pin,setPin]=useState('');
    const [fasting,setFasting]=useState(false);
    const [review,setReview]=useState(false);
    const d=detail.data,o=options.data;
    const sponsored=d?.kind==='sponsored';
    const bookingType=(sponsored?d?.booking_type:type)??'';
    const home=bookingType==='home_collection';
    const providers=(d?.providers??[]).filter(item=>!home||item.supports_home_collection);
    const types=(o?.bookingTypes??[]).filter(item=>item.value!=='home_collection'||o?.settings.allowHomeCollection);
    const max=new Date(Date.parse(istToday()+'T00:00:00Z')+maxBookingDays*86400000).toISOString().slice(0,10);
    function verify() {
        const errors:Record<string,string>={};
        const attempt=(key:string,work:()=>void)=>{try{work();}catch(error){errors[key]=(error as Error).message;}};
        attempt('bookingType',()=>{if(!bookingType)throw new Error('Select a booking type.');});
        attempt('date',()=>appointmentDate(date));
        attempt('slot',()=>oneOf(appointmentSlots,'Appointment slot')(slot));
        if(!provider&&!(o?.settings.autoAssign&&providers.length))errors.providerId='Select a hospital or diagnostic centre.';
        if(home){attempt('address',()=>deliveryAddressRule(address));attempt('pin',()=>pinRule(pin));}
        if(o?.settings.requireFasting&&!fasting)errors.fastingConfirmed='Confirm that you have read the fasting guidance.';
        if(Object.keys(errors).length)throw new FieldError(errors);
    }
    async function submit(e:FormEvent) {
        e.preventDefault();
        if(!review){if(validation.check(verify))setReview(true);return;}
        const body={packageId:id,bookingType,date,slot,requestKey,providerId:provider||null,dependentId:dependent||null,fastingConfirmed:fasting,...(home?{address,pin}:{})};
        const hit=await action.run(()=>care<HealthBooking>('user','/health/bookings',{method:'POST',body}),undefined,error=>{setReview(false);validation.report(error);});
        if(hit)booked(hit);
    }
    const chosen=d?.providers.find(item=>String(item.id)===provider);
    return <Dialog title={d?.name??'Package'} onClose={close}>
        <Notice error={detail.error||options.error} loading={detail.loading||options.loading}/>
        {d&&o&&<form noValidate onSubmit={e=>void submit(e)} className="space-y-4">
            <details className="rounded-lg border border-line p-3 text-sm" open><summary className="cursor-pointer font-medium">{d.parameters.length} parameter{d.parameters.length===1?'':'s'} included</summary>
                <ul className="mt-2 flex flex-wrap gap-1">{d.parameters.map(p=><li key={p} className="rounded bg-surface-2 px-2 py-0.5 text-xs">{p}</li>)}</ul></details>
            <p className="text-sm">{sponsored?<strong className="text-emerald-600">Sponsored by {d.sponsor_name} — no charge</strong>:<>Amount: <strong>{rupees(d.offer_price)}</strong> <s className="text-fg-subtle">{rupees(d.actual_price)}</s> <span className="text-xs text-fg-muted">Payable at the centre; not collected online.</span></>}</p>
            {!review&&<div className="grid gap-3 sm:grid-cols-2">
                <Picker label="Patient" value={dependent} onChange={setDependent} empty={'Myself ('+o.profile.name+')'} {...validation.field('dependentId')} options={o.dependents.map(x=>({value:String(x.id),label:x.name+' ('+x.relation+')'}))}/>
                {sponsored?<Field label="Booking type" readOnly value={d.booking_type?bookingTypeLabels[d.booking_type]:''} helper="Fixed for this sponsored package."/>
                    :<Picker label="Booking type" required value={type} onChange={v=>{setType(v);setProvider('');}} empty="Select booking type" {...validation.field('bookingType')} options={types}/>}
                <Picker label="Hospital / Diagnostic centre" required value={provider} onChange={setProvider} {...validation.field('providerId')}
                    empty={o.settings.autoAssign?'Assign the nearest automatically':'Select a centre'}
                    options={providers.map(x=>({value:String(x.id),label:x.name+' — '+x.city}))}/>
                <Field label="Appointment date" required type="date" min={istToday()} max={max} value={date} onChange={e=>setDate(e.target.value)} {...validation.field('date')}/>
                <Picker label="Time slot" required value={slot} onChange={setSlot} empty="Select slot" {...validation.field('slot')} options={appointmentSlots.map(x=>({value:x,label:x}))}/>
                {home&&<><div className="sm:col-span-2"><Area label="Collection address" required value={address} onChange={setAddress} {...validation.field('address',deliveryAddressRule)}/></div>
                    <Field label="PIN code" required inputMode="numeric" value={pin} onChange={e=>setPin(e.target.value)} {...validation.field('pin',pinRule)}/></>}
                {o.settings.requireFasting&&<label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" className="mt-1" checked={fasting} onChange={e=>setFasting(e.target.checked)}/>
                    <span>I will follow the fasting guidance for this checkup (typically 8–12 hours unless the centre advises otherwise).
                        {validation.errors.fastingConfirmed&&<span role="alert" className="block text-xs font-medium text-danger">{validation.errors.fastingConfirmed}</span>}</span></label>}
            </div>}
            {review&&<dl className="grid gap-2 rounded-lg border border-line p-3 text-sm sm:grid-cols-2">
                {([['Patient',dependent?o.dependents.find(x=>String(x.id)===dependent)?.name:o.profile.name],['Booking type',bookingTypeLabels[bookingType as 'clinic_visit']],
                    ['Centre',chosen?chosen.name+', '+chosen.city:'Assigned automatically'],['Date & slot',date+' · '+slot],...(home?[['Address',address+' · '+pin]]:[])] as [string,string|undefined][]).map(([k,v])=>
                    <div key={k}><dt className="text-xs text-fg-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>}
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)}/>
            <div className="flex flex-wrap justify-end gap-2">
                <Button variant="neutral" onClick={review?()=>setReview(false):close}>{review?'Edit details':'Cancel'}</Button>
                <Button type="submit" disabled={action.busy}>{action.busy?'Booking…':review?'Confirm booking':'Review booking'}</Button>
            </div>
        </form>}
    </Dialog>;
}

const steps:{key:keyof HealthBooking;label:string}[]=[{key:'created_at',label:'Booked'},{key:'confirmed_at',label:'Confirmed'},{key:'completed_at',label:'Completed'},{key:'cancelled_at',label:'Cancelled'}];
function MyBookings() {
    const [status,setStatus]=useState('');
    const [pageNo,setPageNo]=useState(1);
    const list=useCare<{items:HealthBooking[];hasMore:boolean}>('user','/health/bookings'+query({status,page:pageNo}));
    const action=useCareAction();
    async function cancel(item:HealthBooking) {
        const hit=await action.run(()=>care('user','/health/bookings/'+item.id+'/cancel',{method:'POST'}),'Booking cancelled.');
        if(hit)list.reload();
    }
    const items=list.data?.items??[];
    return <div className="space-y-3">
        <div className="max-w-xs"><Picker label="Status" value={status} onChange={v=>{setStatus(v);setPageNo(1);}} empty="All bookings" options={['pending','confirmed','completed','cancelled'].map(v=>({value:v,label:human(v)}))}/></div>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading} text={action.notice&&!action.notice.error?action.notice.text:undefined}/>
        <DataTable head={['Booking','Package','Centre','Appointment','Status','Tracking','']} empty={!list.loading&&!items.length} emptyTitle="No health checkup bookings yet" emptyHint="Book a checkup to see it here." minWidth={900}>
            {items.map(item=><Tr key={item.id}>
                <Td strong>{item.booking_code}<span className="block text-xs font-normal text-fg-muted">{item.patient_name}</span></Td>
                <Td>{item.package_name}<span className="block text-xs text-fg-muted">{item.booking_type_label} · {Number(item.charged_amount)===0?'Sponsored':rupees(item.charged_amount)}</span></Td>
                <Td>{item.provider_name}<span className="block text-xs text-fg-muted">{item.provider_city}</span></Td>
                <Td>{item.appointment_date}<span className="block text-xs text-fg-muted">{item.appointment_slot}</span></Td>
                <Td><Badge value={item.status}/></Td>
                <Td><ol className="text-xs text-fg-muted">{steps.filter(step=>item[step.key]).map(step=><li key={step.key}>{step.label}: {formatDate(item[step.key] as string)}</li>)}</ol></Td>
                <Td>{(item.status==='pending'||item.status==='confirmed')&&<Button variant="neutral" disabled={action.busy} onClick={()=>void cancel(item)}>Cancel</Button>}</Td>
            </Tr>)}
        </DataTable>
        <div className="flex justify-end gap-2"><Button variant="neutral" disabled={pageNo<=1} onClick={()=>setPageNo(pageNo-1)}>Previous</Button>
            <Button variant="neutral" disabled={!list.data?.hasMore} onClick={()=>setPageNo(pageNo+1)}>Next</Button></div>
    </div>;
}
