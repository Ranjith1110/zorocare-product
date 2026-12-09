import { useState } from 'react';
import Button from '../common/Button';
import { DataTable, Td, Tr } from '../common/service-management/serviceUi';
import type { Account, Paged } from './careApi';
import { care, careBlob, formatDate, query, shortRef } from './careApi';
import { Badge, DateFilters, Dialog, Field, Notice, Pages, Picker, Preview, Specialty } from './CareUi';
import { human, options } from './display';
import { useCare, useCareAction, useFilters } from './careHooks';
import type { Consultation, PrescriptionRow } from './careTypes';
import { CallRoom } from './CallRoom';
import { PrescriptionEditor } from './PrescriptionEditor';

const statuses=['pending','accepted','in_progress','completed','declined','cancelled','missed'];
const prescriptionStatuses=['not_generated','pending','generated'];

export function ConsultationList({role,specialties=[],refresh=false,compact=false,initialStatus=''}:{
    role:Account;specialties?:string[];refresh?:boolean;compact?:boolean;initialStatus?:string;
}) {
    const {filters,applied,set,page,issues}=useFilters();
    const [selected,setSelected]=useState<number>();
    const data=useCare<Paged<Consultation>>(role,'/consultations'+query({status:initialStatus,...applied}),refresh?6000:undefined);
    return <section className="space-y-3">
        {!compact&&<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Consultation, patient or doctor" error={issues.q} value={String(filters.q??'')} onChange={e=>set('q',e.target.value)} />
            <Picker label="Consultation status" value={String(filters.status??initialStatus)} onChange={v=>set('status',v)} empty="All statuses" options={options(statuses)} />
            <Picker label="Prescription status" value={String(filters.prescription??'')} onChange={v=>set('prescription',v)} empty="All prescriptions" options={options(prescriptionStatuses)} />
            <Picker label="Consultation type" value={String(filters.mode??'')} onChange={v=>set('mode',v)} empty="All types" options={options(['voice','video'])} />
            {specialties.length>0&&<Specialty choices={specialties} value={String(filters.specialty??'')} set={v=>set('specialty',v)} />}
            <DateFilters set={set} issues={issues} start={String(filters.start??'')} end={String(filters.end??'')}/>
        </div>}
        <Notice loading={data.loading} error={data.error}/>
        {data.data&&<><DataTable head={['Consultation','Patient','Doctor','Type','Requested','Status','Prescription','Duration','Actions']}
            empty={!data.data.items.length} emptyTitle="No consultations found" minWidth={880}>
            {(compact?data.data.items.slice(0,5):data.data.items).map(c=><Tr key={c.id}>
                <Td strong>{shortRef(c.reference)}</Td><Td>{c.patient_name??'Restricted'}</Td>
                <Td>{c.doctor_name}<span className="block text-xs text-fg-muted">{c.specialty}</span></Td>
                <Td>{human(c.mode)}</Td><Td>{formatDate(c.requested_at)}</Td><Td><Badge value={c.status}/></Td>
                <Td><Badge value={c.prescription_status}/></Td>
                <Td>{c.started_at&&c.completed_at?Math.round((Date.parse(c.completed_at)-Date.parse(c.started_at))/60000)+' min':'—'}</Td>
                <Td><Button variant="neutral" onClick={()=>setSelected(c.id)}>Details</Button></Td>
            </Tr>)}
        </DataTable>{!compact&&<Pages page={page} more={data.data.hasMore} go={v=>set('page',v)}/>}</>}
        {selected&&<ConsultationDetail role={role} id={selected} close={()=>{setSelected(undefined);data.reload();}}/>}
    </section>;
}

function ConsultationDetail({role,id,close}:{role:Account;id:number;close:()=>void}) {
    const detail=useCare<Consultation>(role,'/consultations/'+id,5000);
    const [room,setRoom]=useState(false);
    const [editing,setEditing]=useState(false);
    const [preview,setPreview]=useState<Blob>();
    const action=useCareAction();
    const c=detail.data;
    async function change(status:string) {
        const result=await action.run(()=>care(role,'/consultations/'+id+'/status',{method:'PUT',body:{status}}));
        if(result){detail.reload();return true;}
        return false;
    }
    if(room&&c&&['accepted','in_progress'].includes(c.status)&&(role==='doctor'||role==='user')) {
        return <CallRoom role={role} id={id} mode={c.mode} close={()=>setRoom(false)}
            complete={role==='doctor'?()=>change('completed'):undefined} />;
    }
    if(editing&&c) return <PrescriptionEditor consultation={c} close={()=>{setEditing(false);detail.reload();}} />;
    if(preview)return <Preview blob={preview} title="ZoroCare prescription" close={()=>setPreview(undefined)} />;
    return <Dialog title={c?'Consultation '+shortRef(c.reference):'Consultation'} onClose={close}>
        <Notice loading={detail.loading&&!c} error={detail.error|| (action.notice?.error?action.notice.text:undefined)} />
        {c&&<div className="space-y-4">
            <div className="flex gap-2"><Badge value={c.status}/><Badge value={c.prescription_status}/></div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
                {[['Consultation reference',c.reference],['Patient',c.patient_name??'Restricted'],['Doctor',c.doctor_name],['Specialization',c.specialty],['Mode',human(c.mode)],
                    ['Requested',formatDate(c.requested_at)],['Accepted',formatDate(c.accepted_at)],['Started',formatDate(c.started_at)],
                    ['Completed',formatDate(c.completed_at)]].map(([key,value])=><div className="min-w-0" key={key}><dt className="text-xs text-fg-muted">{key}</dt><dd className="break-words">{value}</dd></div>)}
            </dl>
            <ol className="space-y-1 border-t border-line pt-3 text-sm">
                {c.history?.map((h,i)=><li key={i}>{human(h.action)} <span className="text-fg-muted">· {formatDate(h.created_at)}</span></li>)}
            </ol>
            <div className="flex flex-wrap gap-2">
                {role==='doctor'&&c.status==='pending'&&<><Button disabled={action.busy} onClick={()=>void change('accepted')}>Accept</Button>
                    <Button variant="neutral" disabled={action.busy} onClick={()=>void change('declined')}>Decline</Button></>}
                {role==='doctor'&&c.status==='accepted'&&<Button variant="neutral" disabled={action.busy} onClick={()=>void change('missed')}>Mark missed</Button>}
                {(role==='doctor'||role==='user')&&['accepted','in_progress'].includes(c.status)&&<Button disabled={action.busy} onClick={async()=>{
                    if(role==='doctor'&&c.status==='accepted') {
                        const result=await action.run(()=>care(role,'/consultations/'+id+'/status',{method:'PUT',body:{status:'in_progress'}}));
                        if(!result)return;
                    }
                    setRoom(true);
                }}>Join {c.mode} call</Button>}
                {role==='doctor'&&c.status==='in_progress'&&<Button variant="neutral" disabled={action.busy}
                    onClick={()=>{if(window.confirm('Mark this consultation completed?'))void change('completed');}}>Complete consultation</Button>}
                {role==='user'&&['pending','accepted'].includes(c.status)&&<Button variant="danger" disabled={action.busy} onClick={()=>void change('cancelled')}>Cancel consultation</Button>}
                {role==='doctor'&&c.prescription_status==='pending'&&<Button onClick={()=>setEditing(true)}>Create or edit prescription</Button>}
                {c.prescription_status==='generated'&&<Button variant="secondary" disabled={action.busy} onClick={async()=>{
                    const blob=await action.run(()=>careBlob(role,'/prescriptions/'+id+'/pdf?preview=true'));
                    if(blob)setPreview(blob);
                }}>View prescription</Button>}
            </div>
        </div>}
    </Dialog>;
}

export function PrescriptionHistory({role}:{role:Account}) {
    const {filters,applied,set,page,issues}=useFilters();
    const list=useCare<Paged<PrescriptionRow>&{clinical:boolean}>(role,'/prescriptions'+query(applied));
    const [preview,setPreview]=useState<Blob>();
    const action=useCareAction();
    return <section className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Search prescriptions" error={issues.q} value={String(filters.q??'')} onChange={e=>set('q',e.target.value)}/>
            {(role==='admin'||role==='superadmin')&&<Field label="Doctor ID" type="number" min={1} error={issues.doctor} value={String(filters.doctor??'')} onChange={e=>set('doctor',e.target.value)}/>}
            <DateFilters set={set} issues={issues} start={String(filters.start??'')} end={String(filters.end??'')}/>
        </div>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading}/>
        {list.data&&<><DataTable head={['Prescription','Consultation','Patient','Doctor','Specialty','Issued','Status','Actions']}
            empty={!list.data.items.length} emptyTitle="No matching prescriptions" minWidth={800}>
            {list.data.items.map(r=><Tr key={r.id}><Td strong>{shortRef(r.reference)}</Td><Td>{shortRef(r.consultation_reference)}</Td>
                <Td>{r.patient_name??'Restricted'}</Td><Td>{r.doctor_name}</Td><Td>{r.specialty}</Td><Td>{formatDate(r.submitted_at)}</Td>
                <Td><Badge value={r.submitted_at?'generated':'draft'}/></Td>
                <Td>{list.data?.clinical&&<Button variant="secondary" disabled={action.busy} onClick={async()=>{
                    const file=await action.run(()=>careBlob(role,'/prescriptions/'+r.consultation_id+'/pdf?preview=true'));
                    if(file)setPreview(file);
                }}>Preview PDF</Button>}</Td></Tr>)}
        </DataTable><Pages page={page} more={list.data.hasMore} go={n=>set('page',n)} /></>}
        {preview&&<Preview blob={preview} title="ZoroCare prescription" close={()=>setPreview(undefined)}/>}
    </section>;
}
