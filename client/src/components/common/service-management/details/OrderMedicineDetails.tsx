import { useState } from 'react';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { PharmacyManagement } from '../../../care/ServiceOperations';

const tabs=['Overview','Medicals','Medicine Ordered','Reports','Settings'].map(label=>({id:label,label}));

/** Rules the order backend always enforces. They are shown for information; none of them is configurable. */
const orderRules:[string,string][]=[
    ['Prescription medicines','A submitted ZoroCare prescription belonging to the customer is required for any prescription-only item.'],
    ['Stock','Stock is checked and reserved in the same transaction that places the order, and restored if the order is cancelled.'],
    ['Store availability','Orders go only to stores that are verified, active and serve the delivery PIN code.'],
    ['Expiry and listings','Expired, inactive and archived medicine listings cannot be ordered.'],
];

function OrderSettings() {
    return <section className="space-y-3">
        <h3 className="font-semibold">Order rules</h3>
        <dl className="grid gap-3 rounded-lg border border-line bg-surface p-3 sm:grid-cols-2">
            {orderRules.map(([label,value])=><div key={label}><dt className="text-xs text-fg-muted">{label}</dt><dd className="text-sm">{value}</dd></div>)}
        </dl>
    </section>;
}

export default function OrderMedicineDetails({service}:ServiceDetailProps) {
    const [tab,setTab]=useState('Overview');
    const [store,setStore]=useState<number>();
    return <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={id=>{setTab(id);setStore(undefined);}}>
        {tab==='Settings'?<OrderSettings />:<PharmacyManagement tab={tab} orderStore={store} openOrders={record=>{setStore(record.id);setTab('Medicine Ordered');}}/>}
    </ServiceDetailShell>;
}
