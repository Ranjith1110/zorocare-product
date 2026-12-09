import { orderStatuses } from './display';
import { useState } from 'react';
import Button from '../common/Button';
import { DataTable,Td,Tr } from '../common/service-management/serviceUi';
import { care,formatDate,money,query,shortRef } from './careApi';
import type { Account,Paged } from './careApi';
import { Badge, DateFilters, Dialog, Field, Notice, Pages, Picker } from './CareUi';
import { human, options } from './display';
import { useCare,useCareAction,useFilters } from './careHooks';
import type { Medicine,Order } from './careTypes';

const nextStatuses:Record<string,string>={pending:'confirmed',confirmed:'processing',processing:'ready',ready:'out_for_delivery',out_for_delivery:'delivered'};
interface RxReview {reference:string;patient_name:string;submitted_at:string;doctor:string;registration:string;medicines:Medicine[]}

export function OrderList({role,initialStore,compact=false}:{role:Account;initialStore?:number;compact?:boolean}) {
    const {filters,applied,set,page,issues}=useFilters();
    const data=useCare<Paged<Order>>(role,'/orders'+query({store:initialStore,...applied}));
    const [selected,setSelected]=useState<number>();
    return <section className="space-y-3">
        {!compact&&<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Order ID or customer" error={issues.q} value={String(filters.q??'')} onChange={e=>set('q',e.target.value)}/>
            {role!=='user'&&<Field label="Store ID" type="number" min={1} error={issues.store} value={String(filters.store??initialStore??'')} onChange={e=>set('store',e.target.value)}/>}
            <Field label="Location" error={issues.location} value={String(filters.location??'')} onChange={e=>set('location',e.target.value)}/>
            <Picker label="Order status" value={String(filters.status??'')} empty="All statuses" options={options(orderStatuses)} onChange={v=>set('status',v)}/>
            {role!=='user'&&<Picker label="Source" value={String(filters.source??'')} empty="All sources" options={[{value:'zorocare',label:'ZoroCare stores'}]} onChange={v=>set('source',v)}/>}
            <DateFilters set={set} issues={issues} start={String(filters.start??'')} end={String(filters.end??'')}/>
        </div>}
        <Notice loading={data.loading} error={data.error}/>
        {data.data&&<><DataTable head={['Order','Customer','Store','Source','Medicines','Quantity','Order value','Date','Status','Actions']}
            empty={!data.data.items.length} emptyTitle="No orders match the filters" minWidth={900}>
            {(compact?data.data.items.slice(0,5):data.data.items).map(o=><Tr key={o.id}>
                <Td strong>{shortRef(o.reference)}</Td><Td>{o.customer_name}</Td><Td>{o.store_name}</Td><Td>ZoroCare</Td>
                <Td>{o.medicine_count}</Td><Td>{o.quantity}</Td><Td>{money(o.total)}</Td><Td>{formatDate(o.created_at)}</Td>
                <Td><Badge value={o.status}/></Td><Td><Button variant="neutral" onClick={()=>setSelected(o.id)}>View order</Button></Td>
            </Tr>)}
        </DataTable>{!compact&&<Pages page={page} more={data.data.hasMore} go={v=>set('page',v)}/>}</>}
        {selected&&<OrderDetail role={role} id={selected} close={()=>{setSelected(undefined);data.reload();}}/>}
    </section>;
}

function OrderDetail({role,id,close}:{role:Account;id:number;close:()=>void}) {
    const path='/orders/'+id;
    const detail=useCare<Order>(role,path);
    const action=useCareAction();
    const [review,setReview]=useState<RxReview>();
    const [attested,setAttested]=useState(false);
    const o=detail.data;
    const next=o&&role!=='user'?nextStatuses[o.status]:undefined;
    const cancel=o&&(role==='user'?o.status==='pending':['pending','confirmed','processing','ready'].includes(o.status));
    async function change(status:string){
        const result=await action.run(()=>care(role,path+'/status',{method:'PUT',body:{status}}),'Order updated.');
        if(result)detail.reload();
    }
    return <Dialog title={o?'Order '+shortRef(o.reference):'Order details'} onClose={close}>
        <Notice loading={detail.loading} error={detail.error||(action.notice?.error?action.notice.text:undefined)} text={action.notice?.error?undefined:action.notice?.text}/>
        {o&&<div className="space-y-3">
            <div className="flex flex-wrap gap-2"><Badge value={o.status}/>{o.requires_rx&&<Badge value={o.rx_verified_at?'prescription_verified':'prescription_review_pending'}/>}</div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
                {[['Order reference',o.reference],['Customer',o.customer_name],['Store',o.store_name],['Delivery address',(o.address??'')+' · '+o.pin],
                    ['Store address',o.store_address??'—'],['Order value',money(o.total)],['Order date',formatDate(o.created_at)]].map(([name,value])=><div key={name} className="min-w-0"><dt className="text-xs text-fg-muted">{name}</dt><dd className="break-words">{value}</dd></div>)}
            </dl>
            <DataTable head={['Medicine','Strength','Quantity','Unit price','Line total']} minWidth={480}>
                {o.lines?.map((line,i)=><Tr key={i}><Td strong>{line.medicine_name}</Td><Td>{line.strength}</Td>
                    <Td>{line.quantity}</Td><Td>{money(line.unit_price)}</Td><Td>{money(line.unit_price*line.quantity)}</Td></Tr>)}
            </DataTable>
            <ol className="space-y-1 text-sm">{o.timeline?.map((e,i)=><li key={i}>{human(e.action)} <span className="text-fg-muted">· {formatDate(e.created_at)}</span></li>)}</ol>
            {review&&<section className="space-y-2 rounded border border-line p-3">
                <h3 className="font-semibold">Prescription {shortRef(review.reference)}</h3>
                <p className="text-sm">{review.patient_name} · {review.doctor} · {review.registration} · {formatDate(review.submitted_at)}</p>
                <ul className="space-y-1 text-sm">{review.medicines.map((m,i)=><li key={i}>{[m.name,m.strength,m.dosage,m.frequency,m.duration,m.route,m.instructions].filter(Boolean).join(' · ')}</li>)}</ul>
                <label className="flex gap-2 text-sm"><input type="checkbox" checked={attested} onChange={e=>setAttested(e.target.checked)}/>
                    I have checked the prescription’s validity and confirmed that it covers the medicines being fulfilled.</label>
                <Button disabled={!attested||action.busy} onClick={async()=>{
                    const done=await action.run(()=>care(role,path+'/verify-prescription',{method:'POST',body:{attested:true}}),'Prescription verification saved.');
                    if(done){setReview(undefined);detail.reload();}
                }}>Confirm verification</Button>
            </section>}
            <div className="flex flex-wrap gap-2">
                {role!=='user'&&o.status==='pending'&&o.requires_rx&&!o.rx_verified_at&&!review&&<Button variant="secondary" disabled={action.busy} onClick={async()=>{
                    const result=await action.run(()=>care<RxReview>(role,path+'/review'));
                    if(result)setReview(result);
                }}>Review prescription</Button>}
                {next&&<Button disabled={action.busy||(next==='confirmed'&&o.requires_rx&&!o.rx_verified_at)} onClick={()=>void change(next)}>Mark {human(next).toLowerCase()}</Button>}
                {cancel&&<Button variant="danger" disabled={action.busy} onClick={()=>{
                    if(window.confirm('Cancel this order and restore its reserved inventory?'))void change('cancelled');
                }}>Cancel order</Button>}
            </div>
        </div>}
    </Dialog>;
}
