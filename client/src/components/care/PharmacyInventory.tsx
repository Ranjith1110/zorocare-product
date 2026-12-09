import { FieldError, inventoryFields, inventoryRules } from '../../../../server/src/care/validationRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { UploadField } from './UploadField';
import { useFormValidation } from './formValidation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Button from '../common/Button';
import { DataTable,Td,Tr } from '../common/service-management/serviceUi';
import { care,careBlob,downloadFile,encodeFile,money,query } from './careApi';
import type { Account,Paged } from './careApi';
import { useCare,useCareAction,useFilters } from './careHooks';
import type { InventoryItem,Store } from './careTypes';
import { Badge, Dialog, Field, Notice, Pages, Picker } from './CareUi';
import { options } from './display';

const fields=[['name','Medicine name'],['generic','Generic name'],['brand','Brand'],['category','Category'],
    ['manufacturer','Manufacturer'],['strength','Strength'],['form','Dosage form'],['pack','Pack size'],
    ['batch','Batch number'],['expiry','Expiry date'],['mrp','MRP (₹)'],['price','Selling price (₹)'],['stock','Available quantity']] as const;

function InventoryForm({role,store,item,close,saved}:{
    role:Account;store:Store;item:InventoryItem|null;close:()=>void;saved:()=>void;
}) {
    const action=useCareAction();
    const validation=useFormValidation();
    async function submit(e:FormEvent<HTMLFormElement>){
        e.preventDefault();
        const fields=new FormData(e.currentTarget);
        const body={...Object.fromEntries(fields),active:fields.has('active'),requiresRx:fields.has('requiresRx'),version:item?.version};
        if(!validation.check(()=>inventoryFields(body)))return;
        const result=await action.run(()=>care(role,'/inventory/'+store.id+(item?'/'+item.id:''),{method:item?'PUT':'POST',body}),undefined,validation.report);
        if(result){saved();close();}
    }
    return <Dialog title={item?'Edit '+item.name:'Add medicine'} onClose={close}>
        <form noValidate onSubmit={e=>void submit(e)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {fields.map(([key,label])=><Field key={key} label={label} {...validation.field(key,inventoryRules[key])}
                    type={key==='expiry'?'date':['mrp','price','stock'].includes(key)?'number':'text'}
                    min={key==='mrp'||key==='price'?0.01:key==='stock'?0:undefined}
                    step={key==='mrp'||key==='price'?0.01:undefined}
                    required={!['generic','brand','batch','expiry'].includes(key)}
                    defaultValue={item?(key==='mrp'||key==='price'?item[key]/100:item[key]??''):undefined}/>)}
            </div>
            <label className="flex gap-2 text-sm"><input type="checkbox" name="requiresRx" defaultChecked={item?.requires_rx}/> Requires a prescription</label>
            <label className="flex gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={item?.active??true}/> Active listing</label>
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)}/>
            <div className="flex justify-end gap-2"><Button variant="neutral" onClick={close}>Cancel</Button>
                <Button type="submit" disabled={action.busy}>Save medicine</Button></div>
        </form>
    </Dialog>;
}

export function PharmacyInventory({role,store,close}:{role:Account;store:Store;close:()=>void}) {
    const {filters,applied,set,page,issues}=useFilters();
    const list=useCare<Paged<InventoryItem>>(role,'/inventory'+query({...applied,store:store.id}));
    const [edit,setEdit]=useState<{item:InventoryItem|null}>();
    const [upload,setUpload]=useState(false);
    const [errors,setErrors]=useState<{row:number;column:string;value:string;message:string}[]>([]);
    const [file,setFile]=useState<File>();
    const [checking,setChecking]=useState(false);
    const validation=useFormValidation();
    const action=useCareAction();
    async function importFile(e:FormEvent<HTMLFormElement>){
        e.preventDefault();
        setErrors([]);
        if(checking)return;
        if(!file){validation.report(new FieldError({file:validation.errors.file??'Choose a CSV or Excel inventory file.'}));return;}
        const result=await action.run(async()=>{
            const data=await encodeFile(file,uploadRules.inventory.maxBytes);
            return care<{added:number;errors:{row:number;column:string;value:string;message:string}[]}>(role,'/inventory/'+store.id+'/upload',
                {method:'POST',body:{name:file.name,mime:file.type,data}});
        },undefined,validation.report);
        if(result?.errors.length)setErrors(result.errors);
        if(result?.added){setUpload(false);setFile(undefined);list.reload();}
    }
    return <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="font-semibold text-fg">{store.name} inventory</h3><p className="text-sm text-fg-muted">{store.city} · {store.pin}</p></div>
            <Button variant="neutral" onClick={close}>Back to stores</Button>
        </div>
        <div className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto]">
            <Field label="Search medicines" error={issues.q} value={String(filters.q??'')} onChange={e=>set('q',e.target.value)}/>
            <Field label="Category" error={issues.category} value={String(filters.category??'')} onChange={e=>set('category',e.target.value)}/>
            <Picker label="Stock availability" value={String(filters.stock??'')} empty="All stock" options={options(['available','low','out','expired'])} onChange={v=>set('stock',v)}/>
            <Button variant="secondary" onClick={()=>{setErrors([]);setFile(undefined);validation.setField('file');setUpload(true);}}>Bulk upload</Button>
            <Button onClick={()=>setEdit({item:null})}>Add medicine</Button>
        </div>
        <Notice error={list.error} loading={list.loading}/>
        {list.data&&<><DataTable head={['Medicine','Category','Batch and expiry','MRP','Price','Stock','Status','Actions']} empty={!list.data.items.length}
            emptyTitle="No matching medicines" minWidth={780}>
            {list.data.items.map(i=><Tr key={i.id}>
                <Td strong>{i.name}<span className="block text-xs text-fg-muted">{[i.strength,i.form,i.pack].join(' · ')}</span></Td>
                <Td>{i.category}</Td><Td>{i.batch||'—'}<span className="block text-xs text-fg-muted">{i.expiry?.slice(0,10)||'—'}</span></Td>
                <Td>{money(i.mrp)}</Td><Td>{money(i.price)}</Td><Td>{i.stock} {i.stock<=5&&<Badge value={i.stock?'low_stock':'out_of_stock'}/>}</Td>
                <Td><Badge value={i.active?'active':'inactive'}/>{i.requires_rx&&<span className="block text-xs text-fg-muted">Prescription required</span>}</Td>
                <Td><Button variant="neutral" onClick={()=>setEdit({item:i})}>View or edit</Button></Td>
            </Tr>)}
        </DataTable><Pages page={page} more={list.data.hasMore} go={v=>set('page',v)}/></>}
        {edit&&<InventoryForm role={role} store={store} item={edit.item} close={()=>setEdit(undefined)} saved={list.reload}/>}
        {upload&&<Dialog title="Bulk upload medicines" onClose={()=>setUpload(false)}>
            <form noValidate className="space-y-3" onSubmit={e=>void importFile(e)}>
                <p className="text-sm text-fg-muted">The import is applied only when every row passes validation.</p>
                <Button variant="secondary" disabled={action.busy} onClick={()=>void action.run(async()=>{
                    downloadFile(await careBlob(role,'/inventory/template'),'ZoroCare-medicine-template.csv');
                })}>Download CSV template</Button>
                <UploadField kind="inventory" file={file} required error={validation.errors.file} onPending={setChecking} busy={action.busy}
                    select={(picked,error)=>{setFile(picked);setErrors([]);validation.setField('file',error);}} />
                <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)}/>
                {!!errors.length&&<div role="alert" className="space-y-1">
                    <p className="text-sm font-semibold text-danger">No rows imported. Correct the following issues.</p>
                    <ul className="max-h-48 space-y-1 overflow-y-auto break-words text-sm text-danger">
                        {errors.map((error,index)=><li key={index}>Row {error.row} · {fields.find(([key])=>key===error.column)?.[1]??error.column}
                            {' · '}{error.value||'Empty'} · {error.message}</li>)}
                    </ul>
                </div>}
                <Button type="submit" disabled={action.busy||checking}>{action.busy?'Validating…':'Validate and import'}</Button>
            </form>
        </Dialog>}
    </section>;
}
