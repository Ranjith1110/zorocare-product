import { checkFields, doctorRules, FieldError, indianStates, optionalId, storeRules } from '../../../../server/src/care/validationRules';
import type { Rules } from '../../../../server/src/care/validationRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import type { UploadKind } from '../../../../server/src/care/uploadRules';
import { UploadField } from './UploadField';
import { useFormValidation } from './formValidation';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Button from '../common/Button';
import { DataTable, Td, Tr } from '../common/service-management/serviceUi';
import { care, careBlob, encodeFile, query } from './careApi';
import type { Account, Paged } from './careApi';
import { useCare, useCareAction, useFilters } from './careHooks';
import type { Doctor, Store } from './careTypes';
import { Badge, Dialog, Field, Notice, Pages, Picker, Preview, Specialty } from './CareUi';
import { options } from './display';

type RecordField = {key:string;label:string;type?:string;optional?:boolean};
const doctorFields: RecordField[]=[{key:'name',label:'Doctor name'},{key:'mobile',label:'Mobile number',type:'tel'},
    {key:'email',label:'Email',type:'email'},{key:'registration',label:'Medical registration number'}];
const storeFields: RecordField[]=[{key:'name',label:'Medical store name'},{key:'contact',label:'Owner or contact person'},
    {key:'mobile',label:'Mobile number',type:'tel'},{key:'email',label:'Email',type:'email'},
    {key:'licence',label:'Pharmacy or drug licence'},{key:'gst',label:'GST number',optional:true},
    {key:'address',label:'Store address'},{key:'locality',label:'Area or locality'},{key:'city',label:'City'},
    {key:'district',label:'District'},{key:'state',label:'State'},{key:'pin',label:'PIN code'},
    {key:'latitude',label:'Latitude',optional:true},{key:'longitude',label:'Longitude',optional:true},
    {key:'hours',label:'Operating hours'}];
const doctorFiles:UploadKind[]=['photo','certificate','signature'];
const storeFiles:UploadKind[]=['document'];

function DoctorPhoto({role,id,name}:{role:Account;id:number;name:string}) {
    const host=useRef<HTMLSpanElement>(null);
    const [url,setUrl]=useState<string>();
    useEffect(()=>{
        const element=host.current;
        if(!element)return;
        let active=true;
        let objectUrl:string|undefined;
        const load=()=>{
            void careBlob(role,'/doctors/'+id+'/file/photo').then(blob=>{
                if(!active)return;
                objectUrl=URL.createObjectURL(blob);
                setUrl(objectUrl);
            }).catch(()=>{});
        };
        const observer=new IntersectionObserver(entries=>{
            if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}
        });
        observer.observe(element);
        return ()=>{active=false;observer.disconnect();if(objectUrl)URL.revokeObjectURL(objectUrl);};
    },[role,id]);
    return <span ref={host} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs text-brand">
        {url?<img className="h-8 w-8 rounded-full object-cover" alt="" src={url}/>:name.slice(0,1).toUpperCase()}
    </span>;
}

function RecordForm({role,kind,record,specialties,close,saved}: {
    role:Account;kind:'doctors'|'stores';record:Doctor|Store|null;specialties:string[];close:()=>void;saved:()=>void;
}) {
    const doctor=kind==='doctors';
    const fields=doctor?doctorFields:storeFields;
    const files=doctor?doctorFiles:storeFiles;
    const [specialty,setSpecialty]=useState(record&&'specialty' in record?record.specialty:'');
    const stateBefore=record&&'state' in record?record.state:'';
    const [state,setState]=useState(stateBefore);
    const operators=useCare<{id:number;name:string}[]>(role,role==='superadmin'&&!record?'/operators':null);
    const [operator,setOperator]=useState('');
    const [uploads,setUploads]=useState<Partial<Record<UploadKind,File>>>({});
    const [checking,setChecking]=useState<Partial<Record<UploadKind,boolean>>>({});
    const [preview,setPreview]=useState<{blob:Blob;title:string}>();
    const validation=useFormValidation();
    const action=useCareAction();
    const pending=Object.values(checking).some(Boolean);
    const rules:Rules=doctor?doctorRules:storeRules;
    const states=[...indianStates,...(stateBefore&&!indianStates.some(item=>item===stateBefore)?[stateBefore]:[])];
    async function submit(e:FormEvent<HTMLFormElement>){
        e.preventDefault();
        if(pending)return;
        const form=new FormData(e.currentTarget);
        const payload:Record<string,unknown>=Object.fromEntries(fields.filter(f=>f.key!=='state').map(f=>[f.key,form.get(f.key)]));
        if(doctor)payload.specialty=specialty;
        else payload.state=state;
        if(operator)payload.operatorId=operator;
        if(!validation.check(()=>{
            const errors:Record<string,string>={};
            try {checkFields(rules,payload);}
            catch(error) {if(error instanceof FieldError)Object.assign(errors,error.fields);else throw error;}
            if(!doctor&&state&&!states.includes(state))errors.state='Select an Indian state or union territory.';
            if(operator&&!operators.data?.some(option=>String(option.id)===operator))errors.operatorId='Select an available Admin.';
            for(const kind of files) {
                if(!uploads[kind]&&validation.errors[kind])errors[kind]=validation.errors[kind];
                else if(!record&&!uploads[kind])errors[kind]=uploadRules[kind].label+' is required.';
            }
            if(Object.keys(errors).length)throw new FieldError(errors);
        }))return;
        const hit=await action.run(async()=>{
            for(const kind of files) {
                const file=uploads[kind];
                if(file)payload[kind]={name:file.name,mime:file.type,data:await encodeFile(file,uploadRules[kind].maxBytes)};
            }
            return care(role,'/'+kind+(record?'/'+record.id:''),{method:record?'PUT':'POST',body:payload});
        },undefined,validation.report);
        if(hit){saved();close();}
    }
    async function existingFile(kindFile:UploadKind) {
        if(!record)return;
        const path=doctor?'/doctors/'+record.id+'/file/'+kindFile:'/stores/'+record.id+'/licence';
        const blob=await action.run(()=>careBlob(role,path));
        if(blob)setPreview({blob,title:uploadRules[kindFile].label});
    }
    return <>
        <Dialog title={record?(doctor?'Edit doctor':'Edit medical store'):(doctor?'Onboard doctor':'Onboard medical store')} onClose={close}>
            <form noValidate onSubmit={e=>void submit(e)} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                    {fields.filter(f=>f.key!=='state').map(f=><Field key={f.key} label={f.label} {...validation.field(f.key,rules[f.key])}
                        type={f.type??'text'} required={!f.optional}
                        helper={f.key==='hours'?'For example, Mon–Fri 09:00–18:00.':undefined}
                        defaultValue={record?String((record as unknown as Record<string,unknown>)[f.key]??''):undefined} />)}
                    {doctor ? <Specialty {...validation.field('specialty',doctorRules.specialty)} choices={specialties} value={specialty} set={setSpecialty} required />:
                        <Picker {...validation.field('state',storeRules.state)} label="State" value={state} onChange={setState}
                            options={states.map(value=>({label:value,value}))} empty="Select state" required />}
                    {role==='superadmin'&&!record&&<Picker {...validation.field('operatorId',optionalId)} label="Assigned Admin" value={operator} onChange={setOperator}
                        empty="Platform only" options={(operators.data??[]).map(admin=>({value:String(admin.id),label:admin.name}))}/>}
                    {files.map(kindFile=><UploadField key={kindFile} kind={kindFile} required={!record} existing={!!record} busy={action.busy}
                        file={uploads[kindFile]} error={validation.errors[kindFile]}
                        onPending={value=>setChecking(old=>({...old,[kindFile]:value}))}
                        onPreview={record&&kindFile!=='signature'?()=>void existingFile(kindFile):undefined}
                        select={(file,error)=>{
                            setUploads(old=>({...old,[kindFile]:file}));
                            validation.setField(kindFile,error);
                        }}/>)}
                </div>
                <p className="text-xs text-fg-muted">{record?'Changing verification documents requires another review.':'Review the documents before verification and activation.'}</p>
                <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)} />
                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="neutral" onClick={close}>Cancel</Button>
                    <Button type="submit" disabled={action.busy||pending}>{action.busy?'Saving…':pending?'Checking files…':'Save'}</Button>
                </div>
            </form>
        </Dialog>
        {preview&&<Preview blob={preview.blob} title={preview.title} restricted close={()=>setPreview(undefined)} />}
    </>;

}

export function ManagementRecords({role,kind,specialties,openInventory,openOrders}:{
    role:Account;kind:'doctors'|'stores';specialties?:string[];openInventory?:(store:Store)=>void;openOrders?:(store:Store)=>void;
}) {
    const doctor=kind==='doctors';
    const {filters,applied,set,page,issues}=useFilters();
    const list=useCare<Paged<Doctor|Store>>(role,'/'+kind+query(applied));
    const [edit,setEdit]=useState<{record:Doctor|Store|null}>();
    const [detail,setDetail]=useState<Doctor|Store>();
    const [preview,setPreview]=useState<{blob:Blob;title:string}>();
    const [invite,setInvite]=useState<{name:string;url:string}>();
    const action=useCareAction();
    async function status(record:Doctor|Store,update:string) {
        const hit=await action.run(()=>care(role,'/'+kind+'/'+record.id+'/status',{method:'POST',body:{action:update}}),'Status updated.');
        if(hit){setDetail(undefined);list.reload();}
    }
    async function asset(record:Doctor|Store,kindFile:string,title:string) {
        const path=doctor?'/file/'+kindFile:'/licence';
        const file=await action.run(()=>careBlob(role,'/'+kind+'/'+record.id+path));
        if(file)setPreview({blob:file,title});
    }
    async function activation(record:Doctor) {
        const result=await action.run(()=>care<{code:string}>(role,'/doctors/'+record.id+'/activation',{method:'POST'}));
        if(result)setInvite({name:record.name,url:window.location.origin+'/doctor-login#activate='+encodeURIComponent(result.code)});
    }
    return <section className="space-y-3">
        <div className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
            <Field label={doctor?'Search doctors':'Search stores'} error={issues.q} value={String(filters.q??'')} onChange={e=>set('q',e.target.value)} />
            {doctor?<Specialty choices={specialties??[]} value={String(filters.specialty??'')} set={value=>set('specialty',value)}/>:
                <Field label="Location" error={issues.location} value={String(filters.location??'')} onChange={e=>set('location',e.target.value)} />}
            <Picker label="Account status" value={String(filters.status??'')} onChange={value=>set('status',value)}
                empty="All statuses" options={options(['active','inactive','unverified'])} />
            <Button onClick={()=>setEdit({record:null})}>{doctor?'Onboard doctor':'Onboard medical store'}</Button>
        </div>
        <Notice error={list.error|| (action.notice?.error?action.notice.text:undefined)} loading={list.loading}
            text={action.notice?.error?undefined:action.notice?.text} />
        {list.data&&<><DataTable head={doctor?['Doctor','Specialization','Contact','Registration','Verification','Availability','Account','Consultations','Actions']:
            ['Store','Location','Contact','Licence','Verification','Status','Inventory','Orders','Actions']} empty={!list.data.items.length}
            emptyTitle={doctor?'No doctors match the filters':'No medical stores match the filters'} minWidth={925}>
            {list.data.items.map(record=><Tr key={record.id}>
                <Td strong><div className="flex min-w-0 items-center gap-2">
                    {doctor&&<DoctorPhoto role={role} id={record.id} name={record.name}/>}
                    <div className="min-w-0 break-words">{record.name}<span className="block text-xs text-fg-muted">ID {record.id}</span></div>
                </div></Td>
                <Td>{'specialty' in record?record.specialty:record.city+' · '+record.pin}</Td>
                <Td><span className="block break-all">{record.email}</span>{record.mobile}</Td>
                <Td>{'registration' in record?record.registration:record.licence}</Td>
                <Td><Badge value={record.verified_at?'verified':'unverified'}/></Td>
                {'specialty' in record && <Td><Badge value={record.available?'available':'unavailable'} /></Td>}
                <Td><Badge value={record.active?'active':'inactive'}/></Td>
                {'specialty' in record ? <Td>{record.consultation_count}</Td>:<><Td>{record.listings}</Td><Td>{record.orders}</Td></>}
                <Td><Button variant="neutral" onClick={()=>setDetail(record)}>View</Button></Td>
            </Tr>)}
        </DataTable><Pages page={page} more={list.data.hasMore} go={p=>set('page',p)} /></>}
        {edit&&<RecordForm role={role} kind={kind} record={edit.record} specialties={specialties??[]} close={()=>setEdit(undefined)} saved={list.reload} />}
        {detail&&!edit&&!preview&&!invite&&<Dialog title={detail.name} onClose={()=>setDetail(undefined)}>
            <div className="mb-3 flex flex-wrap gap-2"><Badge value={detail.verified_at?'verified':'unverified'}/><Badge value={detail.active?'active':'inactive'}/></div>
            <dl className="grid gap-3 sm:grid-cols-2">{(doctor?doctorFields:storeFields).map(f=><div key={f.key} className="min-w-0">
                <dt className="text-xs text-fg-muted">{f.label}</dt><dd className="break-words text-sm text-fg">{String((detail as unknown as Record<string,unknown>)[f.key]??'')||'—'}</dd>
            </div>)}</dl>
            <Notice error={action.notice?.error?action.notice.text:undefined}/>
            <div className="mt-4 flex flex-wrap gap-2">
                {'specialty' in detail?<><Button variant="neutral" disabled={action.busy} onClick={()=>void asset(detail,'photo','Doctor photo')}>View photo</Button>
                    <Button variant="neutral" disabled={action.busy} onClick={()=>void asset(detail,'certificate','Medical certificate')}>View certificate</Button></>:
                    <><Button variant="neutral" disabled={action.busy} onClick={()=>void asset(detail,'document','Pharmacy licence')}>View licence</Button>
                    <Button variant="neutral" onClick={()=>{openInventory?.(detail);setDetail(undefined);}}>Inventory</Button>
                    <Button variant="neutral" onClick={()=>{openOrders?.(detail);setDetail(undefined);}}>Store orders</Button></>}
                <Button variant="neutral" onClick={()=>setEdit({record:detail})}>Edit</Button>
                {!detail.verified_at&&<Button variant="secondary" disabled={action.busy}
                    onClick={()=>{if(window.confirm('I have reviewed the original credentials and verified this record.'))void status(detail,'verify');}}>Verify credentials</Button>}
                {(detail.verified_at||detail.active)&&<Button variant={detail.active?'danger':'secondary'} disabled={action.busy}
                    onClick={()=>void status(detail,detail.active?'deactivate':'activate')}>{detail.active?'Deactivate':'Activate'}</Button>}
                {'specialty' in detail&&detail.active&&!detail.activated&&<Button disabled={action.busy} onClick={()=>void activation(detail)}>Issue invitation</Button>}
            </div>
        </Dialog>}
        {preview&&<Preview blob={preview.blob} title={preview.title} restricted close={()=>setPreview(undefined)} />}
        {invite&&<Dialog title={'Invitation for '+invite.name} onClose={()=>setInvite(undefined)}>
            <p className="mb-3 text-sm text-fg-muted">Send this single-use link privately to the verified doctor. It expires in one hour.</p>
            <Field label="Activation link" readOnly value={invite.url} onFocus={e=>e.target.select()} />
        </Dialog>}
    </section>;
}
