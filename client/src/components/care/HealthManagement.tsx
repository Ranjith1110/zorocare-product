import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FiDownload, FiEdit2, FiEye, FiMapPin, FiPlus, FiShield, FiTrash2 } from 'react-icons/fi';
import Button from '../common/Button';
import { BarRows, CardGrid, ChartCard, DataTable, EmptyState, FilterSelect, IconAction, ImageChip, MediaCard, MetaLine, OverviewGrid,
    SearchField, SectionHeader, TabStack, Td, Toolbar, Tr, TrendArea } from '../common/service-management/serviceUi';
import { bookingTypeLabels, bookingTypes } from '../../../../server/src/care/healthRules';
import { care, careBlob, downloadFile, formatDate, mountingRole, query } from './careApi';
import type { Account } from './careApi';
import { rupees, useAuthImage } from './authImageHooks';
import { Badge, Dialog, Field, Metrics, Notice, Pages, Picker } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { human } from './display';
import { HealthPackageForm } from './HealthPackageForm';
import type { HealthBooking, HealthPackage } from './healthTypes';
import type { Paged } from './careApi';
import { ProviderManager } from './ProviderPicker';
import type { AccentKey } from '../common/service-management/serviceAccents';
import { SponsorMembers } from './SponsorMembers';
import { PackageDetail } from './CatalogDetails';
import { RemovalDialog } from './RemovalDialog';
import { ServiceSettingsPanel } from './ServiceSettingsPanel';

type Counts={label:string;count:number}[];

export function HealthManagement({tab,accent}:{tab:string;accent:AccentKey}) {
    const role=mountingRole(useLocation().pathname);
    if(tab==='Overview')return <HealthOverview role={role} accent={accent}/>;
    if(tab==='Health Packages')return <PackageTab role={role} kind="customized"/>;
    if(tab==='Sponsored Health Checkups')return <PackageTab role={role} kind="sponsored"/>;
    if(tab==='Reports')return <HealthReports role={role}/>;
    return <ServiceSettingsPanel role={role} service="health_checkup" title="Booking Preferences"/>;
}

function HealthOverview({role,accent}:{role:Account;accent:AccentKey}) {
    const data=useCare<{providers:number;active_packages:number;bookings_this_month:number;sponsored_bookings:number;trend:Counts;top_providers:Counts}>(role,'/health/overview');
    const d=data.data;
    return <TabStack>
        <Notice error={data.error} loading={data.loading}/>
        {d&&<>
            <Metrics items={[{name:'Active hospitals and diagnostic centres',value:d.providers},{name:'Active packages',value:d.active_packages},
                {name:'Bookings (this month)',value:d.bookings_this_month},{name:'Sponsored bookings (all time)',value:d.sponsored_bookings}]}/>
            <OverviewGrid>
                <ChartCard title="Bookings per week" range="Last 6 weeks">
                    {d.trend.length>1?<TrendArea values={d.trend.map(x=>x.count)} xLabels={d.trend.map(x=>x.label)} accent={accent} label="Bookings per week"/>
                        :<EmptyState title="Not enough booking history yet" hint="The trend appears once bookings span more than one week."/>}
                </ChartCard>
                <ChartCard title="Most booked centres">
                    {d.top_providers.length?<BarRows accent={accent} rows={d.top_providers.map(x=>({label:x.label,value:x.count,display:String(x.count)}))}/>
                        :<EmptyState title="No bookings yet"/>}
                </ChartCard>
            </OverviewGrid>
        </>}
    </TabStack>;
}

function PackageTab({role,kind}:{role:Account;kind:'customized'|'sponsored'}) {
    const [search,setSearch]=useState('');
    const [status,setStatus]=useState('All');
    const [pageNo,setPageNo]=useState(1);
    const [form,setForm]=useState<HealthPackage|'new'>();
    const [view,setView]=useState<HealthPackage>();
    const [removing,setRemoving]=useState<HealthPackage>();
    const [providers,setProviders]=useState(false);
    const [members,setMembers]=useState(false);
    const list=useCare<Paged<HealthPackage>>(role,'/health/packages'+query({kind,q:search,status:status==='All'?'':status.toLowerCase(),page:pageNo}));
    const action=useCareAction();
    const sponsored=kind==='sponsored';
    async function toggle(item:HealthPackage) {
        const hit=await action.run(()=>care(role,'/health/packages/'+item.id+'/status',{method:'POST',body:{active:!item.active}}),item.active?'Package deactivated.':'Package activated.');
        if(hit!==undefined)list.reload();
    }
    if(form)return <HealthPackageForm role={role} kind={kind} record={form==='new'?undefined:form} close={()=>setForm(undefined)} saved={list.reload}/>;
    const items=list.data?.items??[];
    return <TabStack>
        <Toolbar>
            <SearchField value={search} onChange={value=>{setSearch(value);setPageNo(1);}} placeholder="Search packages..."/>
            <div className="flex flex-col gap-2.5 sm:flex-row">
                <FilterSelect value={status} onChange={value=>{setStatus(value);setPageNo(1);}} options={['All','Active','Inactive']} label="Filter packages by status"/>
                <Button variant="neutral" onClick={()=>setProviders(true)}>Hospitals &amp; Centres</Button>
                {sponsored&&<Button variant="neutral" onClick={()=>setMembers(true)}>Eligible Members</Button>}
                <Button data-tour="svc-create-package" variant="primary" icon={<FiPlus className="h-4 w-4"/>} className="w-full sm:w-auto" onClick={()=>setForm('new')}>
                    {sponsored?'Create Sponsored Package':'Create Customized Package'}</Button>
            </div>
        </Toolbar>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading} text={action.notice&&!action.notice.error?action.notice.text:undefined}/>
        {!list.loading&&!items.length&&!list.error&&<EmptyState title={sponsored?'No sponsored packages yet':'No customized packages yet'} hint="Create one to make it available for booking."/>}
        <CardGrid>{items.map(item=><PackageCard key={item.id} role={role} item={item} sponsored={sponsored} busy={action.busy} view={()=>setView(item)} remove={()=>setRemoving(item)} edit={()=>setForm(item)} toggle={()=>void toggle(item)}/>)}</CardGrid>
        {list.data&&<Pages page={pageNo} more={list.data.hasMore} go={setPageNo}/>}
        {view&&<PackageDetail role={role} item={view} close={()=>setView(undefined)} edit={()=>{setForm(view);setView(undefined);}}
            changed={message=>{void action.run(async()=>undefined,message);list.reload();}}/>}
        {removing&&<RemovalDialog role={role} path={'/health/packages/'+removing.id} noun="health package" onClose={()=>setRemoving(undefined)}
            onDone={message=>{setRemoving(undefined);void action.run(async()=>undefined,message);list.reload();}}/>}
        {providers&&<ProviderManager role={role} close={()=>setProviders(false)}/>}
        {members&&<SponsorMembers role={role} close={()=>setMembers(false)}/>}
    </TabStack>;
}

function PackageCard({role,item,sponsored,busy,view,edit,remove,toggle}:{role:Account;item:HealthPackage;sponsored:boolean;busy:boolean;view:()=>void;edit:()=>void;remove:()=>void;toggle:()=>void}) {
    const img=useAuthImage(role,item.has_image?'/health/packages/'+item.id+'/image':null,item.version);
    return <MediaCard title={item.name} img={img}
            chips={<ImageChip>{item.active?'Active':'Inactive'}</ImageChip>}
            footerLeft={<span>{item.parameter_count} parameter{item.parameter_count===1?'':'s'}</span>}
            footerRight={<div className="flex items-center gap-0.5"><IconAction label={'View '+item.name} icon={<FiEye className="h-4 w-4"/>} onClick={view}/>
                <IconAction label={'Edit '+item.name} icon={<FiEdit2 className="h-4 w-4"/>} onClick={edit}/>
                <IconAction label={'Delete '+item.name} icon={<FiTrash2 className="h-4 w-4"/>} onClick={remove}/>
                <Button variant="neutral" disabled={busy} onClick={toggle}>{item.active?'Deactivate':'Activate'}</Button></div>}>
            {sponsored?<>
                <MetaLine icon={<FiShield className="h-3.5 w-3.5"/>}>{item.sponsor?.name??(item.sponsor?.restricted?'Organization restricted':'—')} ({item.sponsor?.kind==='insurance'?'Insurance Broker':'Corporate'})</MetaLine>
                <MetaLine icon={<FiMapPin className="h-3.5 w-3.5"/>}>{item.booking_type?bookingTypeLabels[item.booking_type]:'—'}</MetaLine>
            </>:<p><span className="text-[14px] font-semibold text-fg">{rupees(item.offer_price)}</span> <s className="text-fg-subtle">{rupees(item.actual_price)}</s></p>}
            <p>{item.providers.length} hospital{item.providers.length===1?'':'s'} / centre{item.providers.length===1?'':'s'}: {item.providers.slice(0,2).map(p=>p.name).join(', ')}{item.providers.length>2?' +'+(item.providers.length-2):''}</p>
        </MediaCard>;
}

const statuses=['All','Pending','Confirmed','Completed','Cancelled'];
function HealthReports({role}:{role:Account}) {
    const blank={q:'',package:'',provider:'',status:'All',kind:'All',bookingType:'',dateField:'booked',from:'',to:''};
    const [filters,setFilters]=useState(blank);
    const [pageNo,setPageNo]=useState(1);
    const [detail,setDetail]=useState<number>();
    const rangeError=filters.from&&filters.to&&filters.from>filters.to?'End date cannot be before the start date.':undefined;
    const set=(key:keyof typeof blank,value:string)=>{setFilters(old=>({...old,[key]:value}));setPageNo(1);};
    const params={q:filters.q,package:filters.package,provider:filters.provider,status:filters.status==='All'?'':filters.status.toLowerCase(),
        kind:filters.kind==='All'?'':filters.kind.toLowerCase(),bookingType:filters.bookingType,dateField:filters.dateField,from:filters.from,to:filters.to};
    const list=useCare<Paged<HealthBooking>&{summary:Record<string,number>}>(role,rangeError?null:'/health/bookings'+query({...params,page:pageNo}));
    const action=useCareAction();
    async function exportFile(format:'xlsx'|'pdf') {
        const blob=await action.run(()=>careBlob(role,'/health/bookings/export/'+format+query(params)));
        if(blob)downloadFile(blob,'health-checkup-bookings.'+format);
    }
    async function setStatus(item:HealthBooking,status:string) {
        const hit=await action.run(()=>care(role,'/health/bookings/'+item.id+'/status',{method:'POST',body:{status}}),'Booking '+status+'.');
        if(hit!==undefined)list.reload();
    }
    const s=list.data?.summary;
    const items=list.data?.items??[];
    return <TabStack>
        <SectionHeader title="Booking report" subtitle="Every booking, with the package and centre as they were when booked."
            actions={<><Button variant="neutral" icon={<FiDownload className="h-4 w-4"/>} disabled={action.busy||!!rangeError} onClick={()=>void exportFile('xlsx')}>Excel</Button>
                <Button variant="neutral" icon={<FiDownload className="h-4 w-4"/>} disabled={action.busy||!!rangeError} onClick={()=>void exportFile('pdf')}>PDF</Button></>}/>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Search" type="search" value={filters.q} onChange={e=>set('q',e.target.value)} placeholder="Booking ID or user"/>
            <Field label="Package" value={filters.package} onChange={e=>set('package',e.target.value)}/>
            <Field label="Hospital / Diagnostic centre" value={filters.provider} onChange={e=>set('provider',e.target.value)}/>
            <Picker label="Status" value={filters.status} onChange={v=>set('status',v)} options={statuses.map(v=>({value:v,label:v==='All'?'All statuses':v}))}/>
            <Picker label="Package type" value={filters.kind} onChange={v=>set('kind',v)} options={['All','Customized','Sponsored'].map(v=>({value:v,label:v==='All'?'All package types':v}))}/>
            <Picker label="Booking type" value={filters.bookingType} onChange={v=>set('bookingType',v)} empty="All booking types" options={bookingTypes.map(v=>({value:v,label:bookingTypeLabels[v]}))}/>
            <Picker label="Date type" value={filters.dateField} onChange={v=>set('dateField',v)} options={[{value:'booked',label:'Booking date'},{value:'appointment',label:'Appointment date'}]}/>
            <div className="grid grid-cols-2 gap-2"><Field label="From" type="date" value={filters.from} onChange={e=>set('from',e.target.value)}/>
                <Field label="To" type="date" error={rangeError} value={filters.to} onChange={e=>set('to',e.target.value)}/></div>
        </div>
        <Notice error={list.error||(action.notice?.error?action.notice.text:undefined)} loading={list.loading} text={action.notice&&!action.notice.error?action.notice.text:undefined}/>
        {s&&<Metrics items={[{name:'Total bookings',value:s.total},{name:'Pending',value:s.pending},{name:'Confirmed',value:s.confirmed},{name:'Completed',value:s.completed},
            {name:'Cancelled',value:s.cancelled},{name:'Customized',value:s.customized},{name:'Sponsored',value:s.sponsored}]}/>}
        <DataTable head={['Booking ID','User / Patient','Package','Hospital / Centre','Booking type','Appointment','Status','Actions']} empty={!list.loading&&!items.length}
            emptyTitle="No bookings match" emptyHint="Adjust the filters or date range." minWidth={980}>
            {items.map(item=><Tr key={item.id}>
                <Td strong>{item.booking_code}</Td>
                <Td>{item.user_name}<span className="block text-xs text-fg-muted">{item.patient_name}</span></Td>
                <Td>{item.package_name}<span className="block text-xs text-fg-muted">{human(item.package_kind)}{item.sponsor?' · '+(item.sponsor.name??'Restricted'):''}</span></Td>
                <Td>{item.provider_name}<span className="block text-xs text-fg-muted">{item.provider_city}</span></Td>
                <Td>{item.booking_type_label}</Td>
                <Td>{item.appointment_date}<span className="block text-xs text-fg-muted">{item.appointment_slot}</span></Td>
                <Td><Badge value={item.status}/></Td>
                <Td><div className="flex flex-wrap gap-1">
                    <Button variant="neutral" onClick={()=>setDetail(item.id)}>View</Button>
                    {item.status==='pending'&&<Button variant="secondary" disabled={action.busy} onClick={()=>void setStatus(item,'confirmed')}>Confirm</Button>}
                    {item.status==='confirmed'&&<Button variant="secondary" disabled={action.busy} onClick={()=>void setStatus(item,'completed')}>Complete</Button>}
                    {(item.status==='pending'||item.status==='confirmed')&&<Button variant="neutral" disabled={action.busy} onClick={()=>void setStatus(item,'cancelled')}>Cancel</Button>}
                </div></Td>
            </Tr>)}
        </DataTable>
        {list.data&&<Pages page={pageNo} more={list.data.hasMore} go={setPageNo}/>}
        {detail&&<BookingDetail role={role} id={detail} close={()=>setDetail(undefined)}/>}
    </TabStack>;
}

function BookingDetail({role,id,close}:{role:Account;id:number;close:()=>void}) {
    const data=useCare<HealthBooking>(role,'/health/bookings/'+id);
    const b=data.data;
    return <Dialog title={b?'Booking '+b.booking_code:'Booking'} onClose={close}>
        <Notice error={data.error} loading={data.loading}/>
        {b&&<div className="space-y-3 text-sm">
            <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">{([['User',b.user_name],['Patient',b.patient_name],['Package',b.package_name],['Hospital / Centre',b.provider_name+', '+b.provider_city],
                ['Booking type',b.booking_type_label],['Appointment',b.appointment_date+' · '+b.appointment_slot],['Status',human(b.status)],['Charged',rupees(b.charged_amount)],
                ['Booked',formatDate(b.created_at)],['Sponsor',b.sponsor?(b.sponsor.name??'Restricted'):'—'],
                ...(b.address?[['Collection address',b.address+(b.pin?' · '+b.pin:'')]]:[])] as [string,string|undefined][]).map(([k,v])=>
                <div key={k}><dt className="text-xs text-fg-muted">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}</dl>
            {b.parameters&&<div><p className="text-xs text-fg-muted">Parameters included</p><ul className="mt-1 flex flex-wrap gap-1">{b.parameters.map(p=><li key={p} className="rounded bg-surface-2 px-2 py-0.5 text-xs">{p}</li>)}</ul></div>}
        </div>}
    </Dialog>;
}
