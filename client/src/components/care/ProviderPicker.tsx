import { useState } from 'react';
import type { FormEvent } from 'react';
import { FiPlus } from 'react-icons/fi';
import Button from '../common/Button';
import { indianStates } from '../../../../server/src/care/validationRules';
import { providerRules, providerTypes } from '../../../../server/src/care/healthRules';
import { pinRule } from '../../../../server/src/care/validationRules';
import { care, query } from './careApi';
import type { Account } from './careApi';
import { Badge, Dialog, Field, Notice, Picker } from './CareUi';
import { ProviderDetail } from './CatalogDetails';
import { useCare, useCareAction } from './careHooks';
import { useFormValidation } from './formValidation';
import type { Provider } from './healthTypes';

/** Searchable multi-select of hospitals and diagnostic centres. Inactive providers stay visible only when already assigned. */
export function ProviderPicker({role,value,onChange,error,known=[],homeOnly}:{role:Account;value:number[];onChange:(ids:number[])=>void;error?:string;
    known?:{id:number;name:string;active:boolean}[];homeOnly?:boolean}) {
    const [search,setSearch]=useState('');
    const [adding,setAdding]=useState(false);
    const list=useCare<{items:Provider[]}>(role,'/health/providers'+query({q:search}));
    const [added,setAdded]=useState<Provider[]>([]);
    const lookup=new Map<number,{name:string}>([...known,...added,...(list.data?.items??[])].map(item=>[item.id,item]));
    const assigned=known.map(item=>item.id);
    const shown=(list.data?.items??[]).filter(item=>item.active||assigned.includes(item.id));
    const toggle=(id:number)=>onChange(value.includes(id)?value.filter(x=>x!==id):[...value,id]);
    return <div className="grid min-w-0 gap-2 md:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
            <Field label="Hospitals and diagnostic centres" required name="providerIds" value={search} placeholder="Search by name…" type="search"
                onChange={e=>setSearch(e.target.value)} helper={homeOnly?'Only centres offering home sample collection can be assigned to a home collection package.':undefined}/>
            <Button variant="neutral" icon={<FiPlus className="h-4 w-4"/>} onClick={()=>setAdding(true)}>Add provider</Button>
        </div>
        {!!value.length&&<ul className="flex flex-wrap gap-1.5" aria-label="Selected providers">{value.map(id=><li key={id}>
            <button type="button" onClick={()=>toggle(id)} aria-label={'Remove '+(lookup.get(id)?.name??'provider '+id)}
                className="rounded-md bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">{lookup.get(id)?.name??'Provider '+id} ×</button></li>)}</ul>}
        <div role="group" aria-label="Available providers" className="max-h-56 overflow-y-auto rounded-lg border border-line bg-surface">
            {list.loading&&<p className="p-3 text-xs text-fg-muted">Loading providers…</p>}
            {list.error&&<p role="alert" className="p-3 text-xs text-danger">{list.error}</p>}
            {!list.loading&&!shown.length&&!list.error&&<p className="p-3 text-xs text-fg-muted">No providers found. Use Add provider to create one.</p>}
            {shown.map(item=>{
                const blocked=!!homeOnly&&!item.supports_home_collection;
                return <label key={item.id} className={'flex min-w-0 cursor-pointer items-start gap-2 border-b border-line px-3 py-2 text-sm last:border-b-0 '+(blocked?'opacity-50':'')}>
                    <input type="checkbox" className="mt-1" checked={value.includes(item.id)} disabled={blocked&&!value.includes(item.id)} onChange={()=>toggle(item.id)}/>
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium text-fg">{item.name}</span>
                        <span className="block text-xs text-fg-muted">{item.provider_type} · {item.city}, {item.state}{item.supports_home_collection?' · Home collection':''}</span></span>
                    {!item.active&&<Badge value="inactive"/>}
                </label>;
            })}
        </div>
        {error&&<p role="alert" className="text-xs font-medium text-danger">{error}</p>}
        {adding&&<ProviderDialog role={role} close={()=>setAdding(false)} saved={provider=>{setAdded(old=>[...old,provider]);onChange([...value,provider.id]);list.reload();}}/>}
    </div>;
}

export function ProviderDialog({role,provider,close,saved}:{role:Account;provider?:Provider;close:()=>void;saved:(provider:Provider)=>void}) {
    const validation=useFormValidation();
    const action=useCareAction();
    const [type,setType]=useState<string>(provider?.provider_type??providerTypes[0]);
    const [state,setState]=useState(provider?.state??'');
    const [home,setHome]=useState(provider?.supports_home_collection??false);
    async function submit(e:FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form=new FormData(e.currentTarget);
        const body={name:form.get('name'),providerType:type,city:form.get('city'),state,pin:form.get('pin'),address:form.get('address'),supportsHomeCollection:home};
        if(!validation.check(()=>{
            const errors:Record<string,string>={};
            for(const [key,rule] of Object.entries({...providerRules,pin:pinRule}) as [keyof typeof body,(v:unknown)=>unknown][]) {
                try {rule(body[key]);} catch(error) {errors[key]=(error as Error).message;}
            }
            if(!(indianStates as readonly string[]).includes(state))errors.state='Select an Indian state or union territory.';
            if(Object.keys(errors).length)throw Object.assign(new Error('Check the highlighted fields.'),{fields:errors});
        }))return;
        const result=await action.run(()=>care<Provider>(role,'/health/providers'+(provider?'/'+provider.id:''),{method:provider?'PUT':'POST',body}),undefined,validation.report);
        if(result){saved(result);close();}
    }
    return <Dialog title={provider?'Edit provider':'Add hospital or diagnostic centre'} onClose={close}>
        <form noValidate onSubmit={e=>void submit(e)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" required {...validation.field('name',providerRules.name)} defaultValue={provider?.name}/>
                <Picker label="Type" required name="providerType" value={type} onChange={setType} options={providerTypes.map(value=>({value,label:value}))}/>
                <Field label="City" required {...validation.field('city',providerRules.city)} defaultValue={provider?.city}/>
                <Picker label="State" required {...validation.field('state')} value={state} onChange={setState} empty="Select state" options={indianStates.map(value=>({value,label:value}))}/>
                <Field label="PIN code" required inputMode="numeric" {...validation.field('pin',pinRule)} defaultValue={provider?.pin}/>
                <Field label="Address" {...validation.field('address',providerRules.address)} defaultValue={provider?.address}/>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={home} onChange={e=>setHome(e.target.checked)}/> Offers home sample collection</label>
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)}/>
            <div className="flex flex-wrap justify-end gap-2"><Button variant="neutral" onClick={close}>Cancel</Button>
                <Button type="submit" disabled={action.busy}>{action.busy?'Saving…':'Save provider'}</Button></div>
        </form>
    </Dialog>;
}

/** Provider directory with activation, used from the packages tab. Deactivated providers keep their historical bookings. */
export function ProviderManager({role,close}:{role:Account;close:()=>void}) {
    const [search,setSearch]=useState('');
    const [edit,setEdit]=useState<Provider|'new'>();
    const [view,setView]=useState<Provider>();
    const list=useCare<{items:Provider[]}>(role,'/health/providers'+query({q:search}));
    const action=useCareAction();
    async function toggle(item:Provider) {
        const hit=await action.run(()=>care(role,'/health/providers/'+item.id+'/status',{method:'POST',body:{active:!item.active}}));
        if(hit!==undefined)list.reload();
    }
    return <Dialog title="Hospitals and diagnostic centres" onClose={close}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <Field label="Search providers" type="search" value={search} onChange={e=>setSearch(e.target.value)}/>
            <Button icon={<FiPlus className="h-4 w-4"/>} onClick={()=>setEdit('new')}>Add provider</Button>
        </div>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading}/>
        <ul className="divide-y divide-line">{(list.data?.items??[]).map(item=><li key={item.id} className="flex flex-wrap items-center gap-2 py-2">
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{item.name}</span>
                <span className="block text-xs text-fg-muted">{item.provider_type} · {item.city} · {item.packages??0} package(s){item.supports_home_collection?' · Home collection':''}</span></span>
            <Badge value={item.active?'active':'inactive'}/>
            <Button variant="neutral" onClick={()=>setView(item)}>View</Button>
            <Button variant="neutral" onClick={()=>setEdit(item)}>Edit</Button>
            <Button variant="neutral" disabled={action.busy} onClick={()=>void toggle(item)}>{item.active?'Deactivate':'Activate'}</Button>
        </li>)}</ul>
        {view&&!edit&&<ProviderDetail role={role} item={view} close={()=>setView(undefined)} edit={()=>{setEdit(view);setView(undefined);}}
            changed={()=>list.reload()}/>}
        {edit&&<ProviderDialog role={role} provider={edit==='new'?undefined:edit} close={()=>setEdit(undefined)} saved={()=>list.reload()}/>}
    </Dialog>;
}
