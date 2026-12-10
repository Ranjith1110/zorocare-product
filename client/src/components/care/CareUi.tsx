import { human } from './display';
import { useEffect, useId, useState } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import Button from '../common/Button';
import { Panel } from '../common/service-management/serviceUi';
import type { FieldFeedback } from './formValidation';
import { downloadFile } from './careApi';

const inputClass='w-full min-w-0 rounded-lg border bg-surface px-3 py-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-1';

function useFeedback(error?:string,rule?:FieldFeedback['rule'],onValidated?:FieldFeedback['onValidated']) {
    const id=useId();
    const [local,setLocal]=useState<string>();
    const message=error??local;
    function validate(value:string) {
        let issue:string|undefined;
        try {rule?.(value);}
        catch(error){issue=(error as Error).message;}
        if(onValidated) onValidated(issue);
        else setLocal(issue);
    }
    return {id,message,validate};
}
const invalidClass=' border-danger focus-visible:outline-danger';

function Feedback({id,message}:{id:string;message?:string}) {
    return message ? <span id={id} className="break-words text-xs font-medium text-danger" role="alert">{message}</span> : null;
}

export function Field({label,error,rule,onValidated,onChange,onBlur,required,helper,...rest}:
    InputHTMLAttributes<HTMLInputElement>&FieldFeedback&{label:string;helper?:string}) {
    const {id,message,validate}=useFeedback(error,rule,onValidated);
    const controlId=rest.id??id+'-control';
    const describedBy=[helper?id+'-hint':null,message?id:null].filter(Boolean).join(' ')||undefined;
    return <div className="grid min-w-0 gap-1 text-sm font-medium text-fg"><label htmlFor={controlId}>{label}{required&&<span aria-hidden="true"> *</span>}</label>
        <input {...rest} id={controlId} required={required} aria-invalid={!!message||undefined} aria-describedby={describedBy||rest['aria-describedby']}
            className={inputClass+(message?invalidClass:' border-line focus-visible:outline-brand')}
            onChange={e=>{onChange?.(e);if(message)validate(e.currentTarget.value);}}
            onBlur={e=>{onBlur?.(e);if(rule&&!rest.readOnly)validate(e.currentTarget.value);}} />
        {helper&&<span id={id+'-hint'} className="text-xs font-normal text-fg-muted">{helper}</span>}
        <Feedback id={id} message={message}/>
    </div>;
}

export function Area({label,value,onChange,required,name,error,rule,onValidated}: FieldFeedback & {
    label:string;value:string;onChange:(v:string)=>void;required?:boolean;name?:string;
}) {
    const {id,message,validate}=useFeedback(error,rule,onValidated);
    return <div className="grid min-w-0 gap-1 text-sm font-medium text-fg"><label htmlFor={id+'-control'}>{label}{required&&<span aria-hidden="true"> *</span>}</label>
        <textarea id={id+'-control'} name={name} className={inputClass+(message?invalidClass:' border-line focus-visible:outline-brand')} rows={3} value={value}
            onChange={e=>{onChange(e.target.value);if(message)validate(e.target.value);}}
            onBlur={e=>{if(rule)validate(e.target.value);}} required={required}
            aria-invalid={!!message||undefined} aria-describedby={message?id:undefined}/>
        <Feedback id={id} message={message}/>
    </div>;
}

export function Picker({label,value,onChange,options,required,empty,name,error,rule,onValidated}: FieldFeedback & {
    label:string;value:string;onChange:(v:string)=>void;options:{value:string;label:string}[];required?:boolean;empty?:string;name?:string;
}) {
    const {id,message,validate}=useFeedback(error,rule,onValidated);
    return <div className="grid min-w-0 gap-1 text-sm font-medium text-fg"><label htmlFor={id+'-control'}>{label}{required&&<span aria-hidden="true"> *</span>}</label>
        <select id={id+'-control'} name={name} className={inputClass+(message?invalidClass:' border-line focus-visible:outline-brand')} value={value} required={required}
            aria-invalid={!!message||undefined} aria-describedby={message?id:undefined}
            onBlur={e=>{if(rule)validate(e.target.value);}} onChange={e=>{onChange(e.target.value);if(message)validate(e.target.value);}}>
            {empty && <option value="">{empty}</option>}
            {options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <Feedback id={id} message={message}/>
    </div>;
}

export function Notice({error,loading,text}:{error?:string;loading?:boolean;text?:string}) {
    if(!error&&!loading&&!text)return null;
    return <p role={error?'alert':'status'} className={'rounded-lg border px-3 py-2 text-sm '+(error?'border-red-500/40 bg-red-50 text-red-700 dark:text-red-300':'border-line bg-surface-2 text-fg-muted')}>
        {error || text || 'Loading…'}
    </p>;
}

export function Pages({page,more,go}:{page:number;more:boolean;go:(p:number)=>void}) {
    return <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-fg-muted">
        <Button variant="neutral" disabled={page<=1} onClick={()=>go(page-1)}>Previous</Button>
        <span aria-live="polite">Page {page}</span>
        <Button variant="neutral" disabled={!more} onClick={()=>go(page+1)}>Next</Button>
    </div>;
}

export function Dialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
    const id=useId();
    return <div className="zc-modal-overlay z-50" role="dialog" aria-modal="true" aria-labelledby={id} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
        <Panel className="w-full max-w-3xl overflow-y-auto px-4 py-3 sm:px-6">
            <div className="mb-4 flex items-start justify-between gap-3">
                <h2 id={id} className="font-heading text-lg font-bold text-fg">{title}</h2>
                <Button variant="neutral" data-zc-close onClick={onClose}>Close</Button>
            </div>
            {children}
        </Panel>
    </div>;
}

export function Preview({blob,title,close,restricted=false}:{blob:Blob;title:string;close:()=>void;restricted?:boolean}) {
    const [asset,setAsset]=useState<{blob:Blob;url:string}>();
    useEffect(()=>{
        const url=URL.createObjectURL(blob);
        void Promise.resolve().then(()=>setAsset({blob,url}));
        return ()=>URL.revokeObjectURL(url);
    },[blob]);
    const url=asset?.blob===blob?asset.url:undefined;
    return <Dialog title={title} onClose={close}>
        {url && (blob.type.startsWith('image/')?<img src={url} alt={title} className="mx-auto max-h-96 rounded object-contain" />:
            <iframe className="h-[60dvh] w-full rounded border border-line" title={title} src={url} sandbox={restricted?'allow-scripts':undefined} />)}
        <Button variant="neutral" className="mt-3" onClick={()=>downloadFile(blob,title+(blob.type==='application/pdf'?'.pdf':blob.type.endsWith('png')?'.png':'.jpg'))}>Download</Button>
    </Dialog>;
}

export function Metrics({items}:{items:{name:string;value:ReactNode}[]}) {
    return <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">{items.map(({name,value})=>
        <div key={name} className="min-w-0 rounded-lg border border-line bg-surface p-3">
            <dt className="text-xs text-fg-muted">{name}</dt><dd className="mt-1 font-heading text-xl font-semibold text-fg">{value}</dd>
        </div>)}</dl>;
}

export function Badge({value}:{value:string}) {
    const done=['completed','delivered','generated','verified','active','available'].includes(value);
    const stopped=['declined','cancelled','inactive','missed','out_of_stock'].includes(value);
    return <span className={'inline-block rounded-md px-2 py-1 text-xs font-semibold '+(done?'bg-emerald-50 text-emerald-700 dark:text-emerald-300':stopped?'bg-surface-2 text-fg-muted':'bg-brand-soft text-brand')}>{human(value)}</span>;
}

export function Specialty({ choices,label='Specialization',value,set,required,...feedback }: FieldFeedback & {
    choices:string[]; label?:string; value:string; set:(v:string)=>void; required?:boolean; name?:string;
}) {
    const id=useId();
    return <div>
        <Field {...feedback} label={label} value={value} list={id} required={required} onChange={e=>set(e.target.value)} />
        <datalist id={id}>{choices.map(s=><option key={s} value={s} />)}</datalist>
    </div>;
}

export function DateFilters({set,start,end,issues}:{set:(key:string,value:string)=>void; start:string; end:string; issues?:Record<string,string>}) {
    return <><Field label="From" error={issues?.start} type="date" value={start} onChange={e=>set('start',e.target.value)} />
        <Field label="To" error={issues?.end} type="date" value={end} onChange={e=>set('end',e.target.value)} /></>;
}

/** Compact read-only label and value grid used by every View dialog. */
export function Facts({items}:{items:readonly (readonly [string,ReactNode])[]}) {
    return <dl className="grid gap-3 sm:grid-cols-2">{items.map(([label,value])=><div key={label} className="min-w-0">
        <dt className="text-xs text-fg-muted">{label}</dt>
        <dd className="break-words text-sm text-fg">{value===null||value===undefined||value===''?'—':value}</dd>
    </div>)}</dl>;
}
