import { useState } from 'react';
import type { FormEvent } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import Button from '../common/Button';
import { FormCard, FormPage } from '../common/service-management/serviceUi';
import { FieldError } from '../../../../server/src/care/validationRules';
import { bookingTypeLabels, bookingTypes, customizedPackageFields, packageNameRule, sponsoredPackageFields, sponsorKinds } from '../../../../server/src/care/healthRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { care, careBlob, encodeFile } from './careApi';
import type { Account } from './careApi';
import { Field, Notice, Picker, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { useFormValidation } from './formValidation';
import type { HealthPackage, Organization } from './healthTypes';
import { ParameterList } from './ParameterList';
import { ProviderPicker } from './ProviderPicker';
import { UploadField } from './UploadField';

const sponsorLabels={corporate:'Corporate',insurance:'Insurance Broker'} as const;

/** One form for both package kinds. Sponsored packages have no price fields; customized packages have no organization or booking type. */
export function HealthPackageForm({role,kind,record,close,saved}:{role:Account;kind:'customized'|'sponsored';record?:HealthPackage;close:()=>void;saved:()=>void}) {
    const sponsored=kind==='sponsored';
    const validation=useFormValidation();
    const action=useCareAction();
    const detail=useCare<HealthPackage>(role,record?'/health/packages/'+record.id:null);
    if(record&&!detail.data) return <FormPage title="Edit package" subtitle="Loading package details…" onBack={close}><Notice error={detail.error} loading={!detail.error}/></FormPage>;
    return <PackageFields key={detail.data?.id??'new'} {...{role,kind,sponsored,record:detail.data,close,saved,validation,action}}/>;
}

function PackageFields({role,kind,sponsored,record,close,saved,validation,action}:{role:Account;kind:'customized'|'sponsored';sponsored:boolean;record?:HealthPackage;
    close:()=>void;saved:()=>void;validation:ReturnType<typeof useFormValidation>;action:ReturnType<typeof useCareAction>}) {
    const [name,setName]=useState(record?.name??'');
    const [actual,setActual]=useState(record?.actual_price??'');
    const [offer,setOffer]=useState(record?.offer_price??'');
    const [parameters,setParameters]=useState<string[]>(record?.parameters?.length?record.parameters:['']);
    const [providers,setProviders]=useState<number[]>(record?.providers.map(item=>item.id)??[]);
    const [sponsor,setSponsor]=useState<string>(record?.sponsor?.kind??'');
    const [organization,setOrganization]=useState(record?.sponsor?.id?String(record.sponsor.id):'');
    const [bookingType,setBookingType]=useState<string>(record?.booking_type??'');
    const [image,setImage]=useState<File>();
    const [checking,setChecking]=useState(false);
    const [preview,setPreview]=useState<Blob>();
    const orgs=useCare<{items:Organization[]}>(role,sponsored&&sponsor?'/health/organizations?kind='+sponsor:null);
    const orgOptions=[...(orgs.data?.items??[])];
    if(record?.sponsor?.id&&sponsor===record.sponsor.kind&&!orgOptions.some(item=>item.id===record.sponsor!.id))orgOptions.unshift({id:record.sponsor.id,name:record.sponsor.name??'Current organization',location:null,status:'Active'});

    async function submit(e:FormEvent) {
        e.preventDefault();
        if(checking)return;
        const body:Record<string,unknown>={name,parameters,providerIds:providers};
        if(sponsored)Object.assign(body,{sponsorKind:sponsor,organizationId:organization,bookingType});
        else Object.assign(body,{actualPrice:actual.replace(/^₹\s?/,'').replace(/,/g,''),offerPrice:offer.replace(/^₹\s?/,'').replace(/,/g,'')});
        if(!validation.check(()=>{
            try {if(sponsored)sponsoredPackageFields(body);else customizedPackageFields(body);}
            catch(error) {
                if(error instanceof FieldError&&!image&&validation.errors.image)error.fields.image=validation.errors.image;
                throw error;
            }
        }))return;
        if(validation.errors.image&&!image)return;
        const hit=await action.run(async()=>{
            if(image)body.image={name:image.name,mime:image.type,data:await encodeFile(image,uploadRules.packageImage.maxBytes)};
            if(!record)body.kind=kind;
            return care(role,'/health/packages'+(record?'/'+record.id:''),{method:record?'PUT':'POST',body});
        },undefined,validation.report);
        if(hit){saved();close();}
    }
    async function existing() {
        if(!record)return;
        const blob=await action.run(()=>careBlob(role,'/health/packages/'+record.id+'/image'));
        if(blob)setPreview(blob);
    }
    const title=(record?'Edit ':'Create ')+(sponsored?'Sponsored Health Package':'Customized Package');
    return <FormPage title={title} subtitle={sponsored?'Sponsored packages are free for eligible members; no prices apply.':'Set the pricing, parameters and where the package can be booked.'} onBack={close}>
        <form noValidate onSubmit={e=>void submit(e)} className="space-y-4" data-tour="svc-package-form">
            <FormCard title="Package details">
                <Field label="Package Name" required {...validation.field('name',packageNameRule)} value={name} maxLength={120} onChange={e=>setName(e.target.value)}/>
                {!sponsored&&<>
                    <Field label="Actual Price (₹)" required inputMode="decimal" {...validation.field('actualPrice')} value={actual} onChange={e=>setActual(e.target.value)} helper="Standard price before any offer."/>
                    <Field label="Offer Price (₹)" required inputMode="decimal" {...validation.field('offerPrice')} value={offer} onChange={e=>setOffer(e.target.value)} helper="Must not exceed the actual price. This is what the user pays."/>
                </>}
                {sponsored&&<>
                    <Picker label="Assigned To" required {...validation.field('sponsorKind')} value={sponsor} onChange={value=>{setSponsor(value);setOrganization('');}}
                        empty="Select type" options={sponsorKinds.map(value=>({value,label:sponsorLabels[value]}))}/>
                    <Picker label={sponsor?sponsorLabels[sponsor as 'corporate']:'Organization'} required {...validation.field('organizationId')} value={organization} onChange={setOrganization}
                        empty={sponsor?(orgs.loading?'Loading…':'Select organization'):'Choose Assigned To first'} options={orgOptions.map(item=>({value:String(item.id),label:item.name+(item.location?' — '+item.location:'')+(item.status!=='Active'?' (inactive)':'')}))}/>
                    <Picker label="Booking Type" required {...validation.field('bookingType')} value={bookingType} onChange={setBookingType} empty="Select booking type"
                        options={bookingTypes.map(value=>({value,label:bookingTypeLabels[value]}))}/>
                </>}
                <div className="md:col-span-2"><UploadField kind="packageImage" file={image} error={validation.errors.image} existing={!!record?.has_image} busy={action.busy}
                    onPending={setChecking} onPreview={record?.has_image?()=>void existing():undefined}
                    select={(file,error)=>{setImage(file);validation.setField('image',error);}}/></div>
            </FormCard>
            <FormCard title="Parameters"><ParameterList value={parameters} onChange={setParameters} errors={validation.errors} disabled={action.busy} clear={key=>validation.setField(key)}/></FormCard>
            <FormCard title="Where it can be booked">
                <ProviderPicker role={role} value={providers} onChange={setProviders} error={validation.errors.providerIds} known={record?.providers}
                    homeOnly={sponsored&&bookingType==='home_collection'}/>
            </FormCard>
            <Notice error={validation.general||(action.notice?.error?action.notice.text:undefined)}/>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button variant="neutral" onClick={close} className="w-full sm:w-auto">Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy||checking} icon={<FiCheckCircle className="h-4 w-4"/>} className="w-full sm:w-auto">
                    {action.busy?'Saving…':checking?'Checking image…':record?'Save Changes':'Create Package'}</Button>
            </div>
        </form>
        {preview&&<Preview blob={preview} title="Package image" close={()=>setPreview(undefined)}/>}
    </FormPage>;
}
