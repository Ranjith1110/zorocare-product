import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../common/Button';
import { ChartCard, TrendArea } from '../common/service-management/serviceUi';
import { careBlob, mountingRole } from './careApi';
import type { Account } from './careApi';
import { Metrics, Notice, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { ConsultationList, PrescriptionHistory } from './ConsultationList';
import { ManagementRecords } from './ManagementRecords';
import { OrderList } from './OrderList';
import { PharmacyInventory } from './PharmacyInventory';
import { PharmacyReports } from './PharmacyReports';
import type { Store } from './careTypes';

const clinicalMetrics=[
    ['doctors','Onboarded doctors'],['active_doctors','Active doctors'],['available_doctors','Available doctors'],
    ['total','Consultations'],['pending','Pending consultations'],['in_progress','In progress'],
    ['completed','Completed consultations'],['generated','Prescriptions generated'],['prescription_pending','Prescriptions pending'],
];
const orderMetrics=[
    ['stores','Onboarded medical stores'],['active_stores','Active stores'],['listings','Available medicine listings'],
    ['orders','Medicine orders'],['pending','Pending orders'],['processing','Processing orders'],
    ['delivered','Delivered orders'],['cancelled','Cancelled orders'],
];

export function ConsultationManagement({tab}:{tab:string}) {
    const role=mountingRole(useLocation().pathname);
    const data=useCare<string[]>(role,tab==='Doctors'||tab==='Consultations'?'/specialties':null);
    if(tab==='Overview')return <ServiceOverview role={role} clinical/>;
    if(tab==='Doctors')return <><Notice error={data.error} loading={data.loading}/><ManagementRecords role={role} kind="doctors" specialties={data.data}/></>;
    if(tab==='Consultations')return <ConsultationList role={role} refresh specialties={data.data}/>;
    if(tab==='Prescription History')return <PrescriptionHistory role={role}/>;
    if(tab==='Prescription Templates')return <Template role={role}/>;
    return <ConsultationSettings role={role}/>;
}

export function PharmacyManagement({tab,openOrders,orderStore}:{tab:string;openOrders:(store:Store)=>void;orderStore?:number}) {
    const role=mountingRole(useLocation().pathname);
    const [store,setStore]=useState<Store>();
    if(tab==='Overview')return <ServiceOverview role={role}/>;
    if(tab==='Medicals')return store?<PharmacyInventory role={role} store={store} close={()=>setStore(undefined)}/>:
        <ManagementRecords role={role} kind="stores" openInventory={setStore} openOrders={openOrders}/>;
    if(tab==='Medicine Ordered')return <OrderList role={role} initialStore={orderStore}/>;
    return <PharmacyReports role={role}/>;
}

function ServiceOverview({role,clinical=false}:{role:Account;clinical?:boolean}) {
    const summary=useCare<{trends?:{day:string;count:number}[]} & Record<string,unknown>>(role,clinical?'/consultations/summary':'/orders/overview',15000);
    const trends=summary.data?.trends;
    return <section className="space-y-4">
        <Notice error={summary.error} loading={summary.loading}/>
        {summary.data&&<div data-tour="svc-kpis"><Metrics items={(clinical?clinicalMetrics:orderMetrics).map(([key,name])=>({name,value:Number(summary.data?.[key]??0)}))}/></div>}
        {trends&&trends.length>1&&<ChartCard title="Consultation requests" range="Last 30 days">
            <TrendArea label="Daily consultation requests" accent="purple" values={trends.map(x=>x.count)} xLabels={trends.map(x=>x.day.slice(5))}/>
        </ChartCard>}
        <div className="space-y-2"><h3 className="text-sm font-semibold">{clinical?'Recent consultations':'Recent medicine orders'}</h3>
            {clinical?<ConsultationList role={role} compact refresh/>:<OrderList role={role} compact/>}</div>
    </section>;
}

function Template({role}:{role:Account}) {
    const [preview,setPreview]=useState<Blob>();
    const action=useCareAction();
    return <section className="space-y-3 rounded-lg border border-line bg-surface p-4">
        <h3 className="font-semibold">Standard ZoroCare prescription</h3>
        <p className="text-sm text-fg-muted">The A4 template uses the assigned doctor’s details, the consultation record, and the prescription reviewed and submitted by the doctor.</p>
        <Notice error={action.notice?.error?action.notice.text:undefined}/>
        <Button variant="secondary" disabled={action.busy} onClick={async()=>{
            const file=await action.run(()=>careBlob(role,'/prescription-template'));
            if(file)setPreview(file);
        }}>Preview template</Button>
        {preview&&<Preview blob={preview} title="ZoroCare prescription template" close={()=>setPreview(undefined)}/>}
    </section>;
}

function ConsultationSettings({role}:{role:Account}) {
    const data=useCare<{turnConfigured:boolean;stunConfigured:boolean;roomSeconds:number}>(role,'/consultation-settings');
    return <section className="space-y-3">
        <h3 className="font-semibold">Consultation settings</h3>
        <Notice loading={data.loading} error={data.error}/>
        {data.data&&<dl className="grid gap-3 rounded-lg border border-line bg-surface p-3 sm:grid-cols-2">
            {[['Consultation modes','Voice and video'],['Doctor assignment','Verified, active and available doctors'],
                ['Room access',data.data.roomSeconds+' seconds per token'],['STUN',data.data.stunConfigured?'Configured':'Not configured'],
                ['TURN relay',data.data.turnConfigured?'Configured':'Not configured'],['Recording','Disabled']].map(([label,value])=>
                <div key={label}><dt className="text-xs text-fg-muted">{label}</dt><dd className="text-sm">{value}</dd></div>)}
        </dl>}
    </section>;
}
