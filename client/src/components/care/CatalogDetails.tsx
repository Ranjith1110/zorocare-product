import { useState } from 'react';
import Button from '../common/Button';
import { bookingTypeLabels } from '../../../../server/src/care/healthRules';
import { formatDate } from './careApi';
import type { Account } from './careApi';
import { useCare } from './careHooks';
import { rupees, useAuthImage } from './authImageHooks';
import { Badge, Dialog, Facts, Notice } from './CareUi';
import type { HealthPackage, Program, Provider } from './healthTypes';
import { RemovalDialog } from './RemovalDialog';

type Stamped = { created_at?: string; updated_at?: string };

function Frame({title,loading,error,badges,children,actions}:{title:string;loading:boolean;error?:string;badges?:React.ReactNode;children?:React.ReactNode;actions?:React.ReactNode}) {
    return <>
        <Notice loading={loading} error={error}/>
        {badges&&<div className="mb-3 flex flex-wrap gap-2">{badges}</div>}
        {children}
        <div className="mt-4 flex flex-wrap justify-end gap-2">{actions}</div>
        <span className="sr-only">{title}</span>
    </>;
}

export function PackageDetail({role,item,close,edit,changed}:{role:Account;item:HealthPackage;close:()=>void;edit:()=>void;changed:(message:string)=>void}) {
    const detail=useCare<HealthPackage&Stamped>(role,'/health/packages/'+item.id);
    const [removing,setRemoving]=useState(false);
    const d=detail.data;
    const img=useAuthImage(role,d?.has_image?'/health/packages/'+d.id+'/image':null,d?.version);
    if(removing)return <RemovalDialog role={role} path={'/health/packages/'+item.id} noun="health package" onClose={()=>setRemoving(false)}
        onDone={message=>{setRemoving(false);close();changed(message);}}/>;
    return <Dialog title={d?.name??item.name} onClose={close}>
        <Frame title="Package details" loading={detail.loading} error={detail.error}
            badges={d&&<><Badge value={d.active?'active':'inactive'}/><Badge value={d.kind}/></>}
            actions={d&&<><Button variant="neutral" onClick={edit}>Edit</Button><Button variant="danger" onClick={()=>setRemoving(true)}>Delete</Button></>}>
            {d&&<div className="space-y-3">
                {img&&<img src={img} alt={d.name+' image'} className="max-h-48 w-full rounded-lg object-cover"/>}
                <Facts items={[['Reference','ZC-PK-'+d.id],['Package type',d.kind==='sponsored'?'Sponsored':'Customized'],
                    ...(d.kind==='sponsored'?[['Sponsoring organization',d.sponsor?.name??(d.sponsor?.restricted?'Restricted':null)] as const,
                        ['Booking type',d.booking_type?bookingTypeLabels[d.booking_type]:null] as const]:
                        [['Actual price',rupees(d.actual_price)] as const,['Offer price',rupees(d.offer_price)] as const]),
                    ['Created',formatDate(d.created_at)],['Updated',formatDate(d.updated_at)]]}/>
                <div><p className="text-xs text-fg-muted">Parameters ({d.parameters?.length??0})</p>
                    <ul className="mt-1 flex flex-wrap gap-1">{(d.parameters??[]).map(name=><li key={name} className="rounded bg-surface-2 px-2 py-0.5 text-xs">{name}</li>)}</ul></div>
                <div><p className="text-xs text-fg-muted">Hospitals and diagnostic centres ({d.providers.length})</p>
                    <ul className="mt-1 space-y-1 text-sm">{d.providers.map(p=><li key={p.id} className="break-words">{p.name} <span className="text-xs text-fg-muted">· {p.type} · {p.city}{p.active?'':' · inactive'}</span></li>)}</ul></div>
            </div>}
        </Frame>
    </Dialog>;
}

export function ProviderDetail({role,item,close,edit,changed}:{role:Account;item:Provider;close:()=>void;edit:()=>void;changed:(message:string)=>void}) {
    const detail=useCare<Provider&Stamped&{assigned_packages:{id:number;name:string}[];bookings:number}>(role,'/health/providers/'+item.id);
    const [removing,setRemoving]=useState(false);
    const d=detail.data;
    if(removing)return <RemovalDialog role={role} path={'/health/providers/'+item.id} noun="provider" onClose={()=>setRemoving(false)}
        onDone={message=>{setRemoving(false);close();changed(message);}}/>;
    return <Dialog title={d?.name??item.name} onClose={close}>
        <Frame title="Provider details" loading={detail.loading} error={detail.error} badges={d&&<><Badge value={d.active?'active':'inactive'}/></>}
            actions={d&&<><Button variant="neutral" onClick={edit}>Edit</Button><Button variant="danger" onClick={()=>setRemoving(true)}>Delete</Button></>}>
            {d&&<div className="space-y-3">
                <Facts items={[['Reference','ZC-HP-'+d.id],['Type',d.provider_type],['City',d.city],['State',d.state],['PIN code',d.pin],['Address',d.address],
                    ['Home sample collection',d.supports_home_collection?'Supported':'Not supported'],['Bookings',d.bookings],['Created',formatDate(d.created_at)],['Updated',formatDate(d.updated_at)]]}/>
                <div><p className="text-xs text-fg-muted">Assigned packages ({d.assigned_packages.length})</p>
                    <ul className="mt-1 flex flex-wrap gap-1">{d.assigned_packages.map(p=><li key={p.id} className="rounded bg-surface-2 px-2 py-0.5 text-xs">{p.name}</li>)}</ul></div>
            </div>}
        </Frame>
    </Dialog>;
}

export function ProgramDetail({role,service,item,close,edit,changed}:{role:Account;service:'care'|'wellness';item:Program;close:()=>void;edit:()=>void;changed:(message:string)=>void}) {
    const detail=useCare<Program&Stamped>(role,'/programs/'+service+'/'+item.id);
    const [removing,setRemoving]=useState(false);
    const d=detail.data;
    const img=useAuthImage(role,d?.has_image?'/programs/'+service+'/'+d.id+'/image':null,d?.version);
    if(removing)return <RemovalDialog role={role} path={'/programs/'+service+'/'+item.id} noun="program" onClose={()=>setRemoving(false)}
        onDone={message=>{setRemoving(false);close();changed(message);}}/>;
    return <Dialog title={d?.name??item.name} onClose={close}>
        <Frame title="Program details" loading={detail.loading} error={detail.error} badges={d&&<Badge value={d.active?'active':'inactive'}/>}
            actions={d&&<><Button variant="neutral" onClick={edit}>Edit</Button><Button variant="danger" onClick={()=>setRemoving(true)}>Delete</Button></>}>
            {d&&<div className="space-y-3">
                {img&&<img src={img} alt={d.name+' image'} className="max-h-48 w-full rounded-lg object-cover"/>}
                <Facts items={[['Reference','ZC-'+(service==='care'?'CP-':'WP-')+d.id],['Price',rupees(d.price)],['Billing cycle',d.billing_cycle],['Included services',d.services],
                    ['Enrolled (all time)',d.enrollments],['Active participants',d.active_enrollments],['Created',formatDate(d.created_at)],['Updated',formatDate(d.updated_at)]]}/>
            </div>}
        </Frame>
    </Dialog>;
}
