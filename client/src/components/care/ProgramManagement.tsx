import { useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { FiActivity, FiCheckCircle, FiDownload, FiEdit2, FiEye, FiPlus, FiTrash2, FiUsers } from 'react-icons/fi';
import Button from '../common/Button';
import { BarRows, CardGrid, ChartCard, DataTable, EmptyState, FilterSelect, FormCard, FormPage, IconAction, ImageChip, MediaCard, MetaLine,
    OverviewGrid, Panel, SearchField, SectionHeader, TabStack, Td, Toolbar, Tr, TrendArea } from '../common/service-management/serviceUi';
import { billingCycles, programNameRule, programServicesRule } from '../../../../server/src/care/healthRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { care, careBlob, downloadFile, encodeFile, formatDate, mountingRole, query } from './careApi';
import type { Account, Paged } from './careApi';
import { rupees, useAuthImage } from './authImageHooks';
import { Area, Badge, Field, Metrics, Notice, Pages, Picker, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { useFormValidation } from './formValidation';
import type { Enrollment, Program } from './healthTypes';
import type { AccentKey } from '../common/service-management/serviceAccents';
import { ServiceSettingsPanel } from './ServiceSettingsPanel';
import { UploadField } from './UploadField';
import { ProgramDetail } from './CatalogDetails';
import { RemovalDialog } from './RemovalDialog';

export interface ProgramWords {singular:string;searchPlaceholder:string;formTitle:string;formSubtitle:string;namePlaceholder:string;servicesPlaceholder:string;reportHeader:string;reportsTitle:string}
type Counts={label:string;count:number}[];
const settingTitles={care:'Program Management Rules',wellness:'Program Management Rules'};

export function ProgramManagement({service,words,tab,accent}:{service:'care'|'wellness';words:ProgramWords;tab:string;accent:AccentKey}) {
    const role=mountingRole(useLocation().pathname);
    if(tab==='Overview')return <ProgramOverview role={role} service={service} accent={accent}/>;
    if(tab==='Programs')return <ProgramList role={role} service={service} words={words}/>;
    if(tab==='Reports')return <ProgramReports role={role} service={service} words={words}/>;
    return <ServiceSettingsPanel role={role} service={service==='care'?'care_program':'wellness_program'} title={settingTitles[service]}/>;
}

function ProgramOverview({role,service,accent}:{role:Account;service:'care'|'wellness';accent:AccentKey}) {
    const data=useCare<{active_programs:number;enrolled_users:number;total_enrollments:number;completion_rate:number|null;trend:Counts;top:Counts}>(role,'/programs/'+service+'/overview');
    const d=data.data;
    return <TabStack>
        <Notice error={data.error} loading={data.loading}/>
        {d&&<>
            <Metrics items={[{name:'Active programs',value:d.active_programs},{name:'Enrolled users',value:d.enrolled_users},{name:'Total enrollments',value:d.total_enrollments},
                {name:'Completion rate',value:d.completion_rate==null?'—':d.completion_rate+'%'}]}/>
            <OverviewGrid>
                <ChartCard title="Enrollment Growth" range="Last 6 Months">
                    {d.trend.length>1?<TrendArea label="Enrollments over the last six months" accent={accent} values={d.trend.map(x=>x.count)} xLabels={d.trend.map(x=>x.label)}/>
                        :<EmptyState title="No enrollment history yet" hint="Growth appears once users are enrolled in programs."/>}
                </ChartCard>
                <ChartCard title="Top Programs">
                    {d.top.length?<BarRows accent={accent} rows={d.top.map(x=>({label:x.label,value:x.count,display:String(x.count)}))}/>:<EmptyState title="No enrollments yet"/>}
                </ChartCard>
            </OverviewGrid>
        </>}
    </TabStack>;
}

function ProgramList({role,service,words}:{role:Account;service:'care'|'wellness';words:ProgramWords}) {
    const [search,setSearch]=useState('');
    const [status,setStatus]=useState('All');
    const [pageNo,setPageNo]=useState(1);
    const [form,setForm]=useState<Program|'new'>();
    const list=useCare<Paged<Program>>(role,'/programs/'+service+query({q:search,status:status==='All'?'':status.toLowerCase(),page:pageNo}));
    const action=useCareAction();
    async function toggle(item:Program) {
        const hit=await action.run(()=>care(role,'/programs/'+service+'/'+item.id+'/status',{method:'POST',body:{active:!item.active}}),item.active?'Program deactivated.':'Program activated.');
        if(hit!==undefined)list.reload();
    }
    const [view,setView]=useState<Program>();
    const [removing,setRemoving]=useState<Program>();
    if(form)return <ProgramForm role={role} service={service} words={words} record={form==='new'?undefined:form} close={()=>setForm(undefined)} saved={list.reload}/>;
    const items=list.data?.items??[];
    return <TabStack>
        <Toolbar>
            <SearchField value={search} onChange={v=>{setSearch(v);setPageNo(1);}} placeholder={words.searchPlaceholder}/>
            <div className="flex flex-col gap-2.5 sm:flex-row">
                <FilterSelect value={status} onChange={v=>{setStatus(v);setPageNo(1);}} options={['All','Active','Inactive']} label="Filter programs by status"/>
                <Button variant="primary" icon={<FiPlus className="h-4 w-4"/>} onClick={()=>setForm('new')} className="w-full sm:w-auto">Add New {words.singular} Program</Button>
            </div>
        </Toolbar>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading} text={action.notice&&!action.notice.error?action.notice.text:undefined}/>
        {!list.loading&&!items.length&&!list.error&&<Panel><EmptyState title="No programs found" hint="Create a program or try a different search."/></Panel>}
        <CardGrid>{items.map(item=><ProgramCard key={item.id} role={role} service={service} item={item} busy={action.busy} view={()=>setView(item)} remove={()=>setRemoving(item)} edit={()=>setForm(item)} toggle={()=>void toggle(item)}/>)}</CardGrid>
        {list.data&&<Pages page={pageNo} more={list.data.hasMore} go={setPageNo}/>}
        {view&&<ProgramDetail role={role} service={service} item={view} close={()=>setView(undefined)} edit={()=>{setForm(view);setView(undefined);}}
            changed={message=>{void action.run(async()=>undefined,message);list.reload();}}/>}
        {removing&&<RemovalDialog role={role} path={'/programs/'+service+'/'+removing.id} noun="program" onClose={()=>setRemoving(undefined)}
            onDone={message=>{setRemoving(undefined);void action.run(async()=>undefined,message);list.reload();}}/>}
    </TabStack>;
}

function ProgramCard({role,service,item,busy,view,edit,remove,toggle}:{role:Account;service:'care'|'wellness';item:Program;busy:boolean;view:()=>void;edit:()=>void;remove:()=>void;toggle:()=>void}) {
    const img=useAuthImage(role,item.has_image?'/programs/'+service+'/'+item.id+'/image':null,item.version);
    return <MediaCard title={item.name} img={img}
        chips={<ImageChip>{rupees(item.price)}/{item.billing_cycle==='Monthly'?'mo':item.billing_cycle==='Quarterly'?'qtr':'yr'}</ImageChip>}
        footerLeft={<><FiUsers className="h-3.5 w-3.5 shrink-0"/><span>{item.enrollments} Enrolled</span></>}
        footerRight={<div className="flex items-center gap-0.5"><Badge value={item.active?'active':'inactive'}/>
            <IconAction label={'View '+item.name} icon={<FiEye className="h-4 w-4"/>} onClick={view}/>
            <IconAction label={'Edit '+item.name} icon={<FiEdit2 className="h-4 w-4"/>} onClick={edit}/>
            <IconAction label={'Delete '+item.name} icon={<FiTrash2 className="h-4 w-4"/>} onClick={remove}/>
            <Button variant="neutral" disabled={busy} onClick={toggle}>{item.active?'Deactivate':'Activate'}</Button></div>}>
        <MetaLine icon={<FiActivity className="h-3.5 w-3.5"/>}>{item.services}</MetaLine>
    </MediaCard>;
}

function ProgramForm({role,service,words,record,close,saved}:{role:Account;service:'care'|'wellness';words:ProgramWords;record?:Program;close:()=>void;saved:()=>void}) {
    const validation=useFormValidation();
    const action=useCareAction();
    const [image,setImage]=useState<File>();
    const [checking,setChecking]=useState(false);
    const [services,setServices]=useState(record?.services??'');
    const [billing,setBilling]=useState<string>(record?.billing_cycle??'Monthly');
    const [preview,setPreview]=useState<Blob>();
    async function submit(e:FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if(checking)return;
        const form=new FormData(e.currentTarget);
        const body:Record<string,unknown>={name:form.get('name'),services,price:String(form.get('price')??'').trim(),billingCycle:billing};
        if(!validation.check(()=>{
            const errors:Record<string,string>={};
            try {programNameRule(body.name);} catch(error) {errors.name=(error as Error).message;}
            try {programServicesRule(body.services);} catch(error) {errors.services=(error as Error).message;}
            if(!/^\d{1,7}(\.\d{1,2})?$/.test(String(body.price)))errors.price='Enter a valid price in rupees, up to two decimal places.';
            if(!(billingCycles as readonly string[]).includes(billing))errors.billingCycle='Select a billing cycle.';
            if(validation.errors.image&&!image)errors.image=validation.errors.image;
            if(Object.keys(errors).length)throw Object.assign(new Error('Check the highlighted fields.'),{fields:errors});
        }))return;
        const hit=await action.run(async()=>{
            if(image)body.image={name:image.name,mime:image.type,data:await encodeFile(image,uploadRules.programImage.maxBytes)};
            return care(role,'/programs/'+service+(record?'/'+record.id:''),{method:record?'PUT':'POST',body});
        },undefined,validation.report);
        if(hit){saved();close();}
    }
    return <FormPage title={record?'Edit '+words.singular+' Program':words.formTitle} subtitle={words.formSubtitle} onBack={close}>
        <form noValidate onSubmit={e=>void submit(e)} className="space-y-4">
            <FormCard title="Program Details">
                <div className="md:col-span-2"><Field label="Program Name" required {...validation.field('name',programNameRule)} defaultValue={record?.name} placeholder={words.namePlaceholder} maxLength={120}/></div>
                <div className="md:col-span-2"><Area label="Included Services (comma separated)" required value={services} onChange={setServices} {...validation.field('services',programServicesRule)}/></div>
                <Field label="Price (₹)" required inputMode="decimal" {...validation.field('price')} defaultValue={record?.price.replace(/[^\d.]/g,'')} placeholder="Enter amount"/>
                <Picker label="Billing Cycle" required {...validation.field('billingCycle')} value={billing} onChange={setBilling} options={billingCycles.map(value=>({value,label:value}))}/>
                <div className="md:col-span-2"><UploadField kind="programImage" file={image} error={validation.errors.image} existing={!!record?.has_image} busy={action.busy} onPending={setChecking}
                    onPreview={record?.has_image?()=>void careBlob(role,'/programs/'+service+'/'+record.id+'/image').then(setPreview):undefined}
                    select={(file,error)=>{setImage(file);validation.setField('image',error);}}/></div>
            </FormCard>
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)}/>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button variant="neutral" onClick={close} className="w-full sm:w-auto">Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy||checking} icon={<FiCheckCircle className="h-4 w-4"/>} className="w-full sm:w-auto">
                    {action.busy?'Saving…':checking?'Checking image…':record?'Save Changes':'Create Program'}</Button>
            </div>
        </form>
        {preview&&<Preview blob={preview} title="Program image" close={()=>setPreview(undefined)}/>}
    </FormPage>;
}

function ProgramReports({role,service,words}:{role:Account;service:'care'|'wellness';words:ProgramWords}) {
    const [filters,setFilters]=useState({q:'',status:'',from:'',to:''});
    const [pageNo,setPageNo]=useState(1);
    const rangeError=filters.from&&filters.to&&filters.from>filters.to?'End date cannot be before the start date.':undefined;
    const set=(key:keyof typeof filters,value:string)=>{setFilters(old=>({...old,[key]:value}));setPageNo(1);};
    const list=useCare<Paged<Enrollment>&{summary:{total:number;active:number;completed:number;cancelled:number}}>(role,rangeError?null:'/programs/'+service+'/enrollments'+query({...filters,page:pageNo}));
    const action=useCareAction();
    async function exportFile() {
        const blob=await action.run(()=>careBlob(role,'/programs/'+service+'/enrollments/export/xlsx'+query(filters)));
        if(blob)downloadFile(blob,service+'-program-enrollments.xlsx');
    }
    const s=list.data?.summary,items=list.data?.items??[];
    return <TabStack>
        <SectionHeader title={words.reportsTitle} subtitle="Enrollment history from recorded program enrollments."
            actions={<Button variant="neutral" icon={<FiDownload className="h-4 w-4"/>} disabled={action.busy||!!rangeError} onClick={()=>void exportFile()}>Export Report</Button>}/>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Search" type="search" value={filters.q} onChange={e=>set('q',e.target.value)} placeholder="User, program or enrollment ID"/>
            <Picker label="Status" value={filters.status} onChange={v=>set('status',v)} empty="All statuses" options={['active','completed','cancelled'].map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)}))}/>
            <Field label="From" type="date" value={filters.from} onChange={e=>set('from',e.target.value)}/>
            <Field label="To" type="date" error={rangeError} value={filters.to} onChange={e=>set('to',e.target.value)}/>
        </div>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading}/>
        {s&&<Metrics items={[{name:'Total enrollments',value:s.total},{name:'Active',value:s.active},{name:'Completed',value:s.completed},{name:'Cancelled',value:s.cancelled}]}/>}
        <DataTable head={['Enrollment ID',words.reportHeader,'User','Organization','Enrolled on','Status']} empty={!list.loading&&!items.length}
            emptyTitle="No enrollment history yet" emptyHint="Enrollments will be listed here once recorded." minWidth={760}>
            {items.map(item=><Tr key={item.id}>
                <Td strong>{item.reference}</Td><Td>{item.program_name}</Td><Td>{item.user_name}</Td><Td muted>{item.organization??'—'}</Td>
                <Td>{formatDate(item.enrolled_at)}</Td><Td><Badge value={item.status}/></Td>
            </Tr>)}
        </DataTable>
        {list.data&&<Pages page={pageNo} more={list.data.hasMore} go={setPageNo}/>}
    </TabStack>;
}
