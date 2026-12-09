import { FieldError, checkFields, medicineRules, prescriptionRules } from '../../../../server/src/care/validationRules';
import { useFormValidation } from './formValidation';
import { useState } from 'react';
import Button from '../common/Button';
import { care, careBlob, shortRef } from './careApi';
import { Area, Dialog, Field, Notice, Preview } from './CareUi';
import type { Consultation, Draft, Medicine } from './careTypes';
import { useCare, useCareAction } from './careHooks';

const empty:Draft={assessment:'',notes:'',advice:'',followUp:'',medicines:[]};
const medicine:Medicine={name:'',strength:'',dosage:'',frequency:'',duration:'',route:'',instructions:''};
const keys:[keyof Medicine,string][]=[['name','Medicine'],['strength','Strength'],['dosage','Dosage'],
    ['frequency','Frequency'],['duration','Duration'],['route','Route'],['instructions','Instructions']];

export function PrescriptionEditor({consultation,close}:{consultation:Consultation;close:()=>void}) {
    const path='/prescriptions/'+consultation.id;
    const existing=useCare<Draft|null>('doctor',path+'?draft=true');
    if(existing.loading||existing.error) return <Dialog title="Prescription draft" onClose={close}><Notice loading={existing.loading} error={existing.error}/></Dialog>;
    return <Editor initial={existing.data??empty} consultation={consultation} path={path} close={close}/>;
}

function Editor({initial,consultation,path,close}:{initial:Draft;consultation:Consultation;path:string;close:()=>void}) {
    const [draft,setDraft]=useState<Draft>(initial);
    const [preview,setPreview]=useState<Blob>();
    const [reviewed,setReviewed]=useState(false);
    const action=useCareAction();
    const validation=useFormValidation();
    const rules=prescriptionRules(false);
    const rowRules=medicineRules(false);
    function validate(final:boolean) {
        return validation.check(()=>{
            const fields:Record<string,string>={};
            const collect=(run:()=>void)=>{
                try {run();}
                catch(error) {if(error instanceof FieldError)Object.assign(fields,error.fields);else throw error;}
            };
            collect(()=>checkFields(prescriptionRules(final),{...draft}));
            draft.medicines.forEach((row,i)=>collect(()=>checkFields(medicineRules(final),{...row},'medicines.'+i+'.')));
            if(Object.keys(fields).length)throw new FieldError(fields);
        });
    }
    function update(change:Partial<Draft>){setDraft(d=>({...d,...change}));setReviewed(false);}
    async function save(submit:boolean){
        if(!validate(submit))return;
        if(submit&&!reviewed){validation.report(new Error('Preview and review the prescription before issuing it.'));return;}
        if(submit&&!window.confirm('Issue this reviewed prescription with your signature image? Submitted records cannot be overwritten.'))return;
        const done=await action.run(()=>care('doctor',path,{method:'PUT',body:{...draft,submit,reviewed}}),submit?undefined:'Draft saved.',validation.report);
        if(done&&submit)close();
    }
    if(preview)return <Preview blob={preview} title="Prescription review preview" close={()=>{setPreview(undefined);setReviewed(true);}} />;
    return <Dialog title="Prescription draft" onClose={close}>
        <div className="space-y-4">
            <div className="rounded-lg border border-line bg-surface-2 p-3 text-sm">
                <p className="font-semibold">{consultation.patient_name}</p>
                <p className="text-fg-muted">Consultation {shortRef(consultation.reference)} · {consultation.doctor_name} · {consultation.specialty}</p>
                <p className="text-fg-muted">{[consultation.patient_age!=null?'Age '+consultation.patient_age:'',consultation.patient_gender].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
                <Area label="Clinical assessment" {...validation.field('assessment',rules.assessment)} value={draft.assessment} onChange={v=>update({assessment:v})} required/>
                <Area label="Internal clinical notes" {...validation.field('notes',rules.notes)} value={draft.notes} onChange={v=>update({notes:v})}/>
                <Area label="Advice and recommendations" {...validation.field('advice',rules.advice)} value={draft.advice} onChange={v=>update({advice:v})}/>
                <Area label="Follow-up instructions" {...validation.field('followUp',rules.followUp)} value={draft.followUp} onChange={v=>update({followUp:v})}/>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">Prescribed medicines</h3>
                <Button variant="secondary" disabled={draft.medicines.length>=30}
                    onClick={()=>update({medicines:[...draft.medicines,{...medicine}]})}>Add medicine</Button>
            </div>
            {draft.medicines.map((row,index)=><fieldset key={index} className="rounded-lg border border-line p-3">
                <legend className="px-1 text-sm font-medium">Medicine {index+1}</legend>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{keys.map(([key,label])=>
                    <Field key={key} label={label} {...validation.field('medicines.'+index+'.'+key,rowRules[key])}
                        required={['name','dosage','frequency','duration'].includes(key)} value={row[key]} onChange={e=>{
                        const value=e.target.value;
                        update({medicines:draft.medicines.map((entry,i)=>i===index?{...entry,[key]:value}:entry)});
                    }}/>)}</div>
                <Button variant="neutral" className="mt-2" onClick={()=>{validation.check(()=>{});update({medicines:draft.medicines.filter((_,i)=>i!==index)});}}>Remove medicine {index+1}</Button>
            </fieldset>)}
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)} text={action.notice?.error?undefined:action.notice?.text}/>
            <div className="flex flex-wrap gap-2">
                <Button variant="neutral" disabled={action.busy} onClick={()=>void save(false)}>Save draft</Button>
                <Button variant="secondary" disabled={action.busy} onClick={async()=>{
                    if(!validate(false))return;
                    const file=await action.run(()=>careBlob('doctor',path+'/preview',{body:draft}),undefined,validation.report);
                    if(file)setPreview(file);
                }}>Preview prescription</Button>
                <Button disabled={action.busy} onClick={()=>void save(true)}>Review and submit</Button>
            </div>
            <p className="text-xs text-fg-muted">Review the preview before issuing. Your signature image is applied only when you submit.</p>
        </div>
    </Dialog>;
}
