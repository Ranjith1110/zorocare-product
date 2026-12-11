import { useState } from 'react';
import type { FormEvent } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import Button from '../common/Button';
import { FormCard, FormPage } from '../common/service-management/serviceUi';
import { care, careBlob, encodeFile } from '../care/careApi';
import { Area, Field, Notice, Picker, Preview } from '../care/CareUi';
import { useCareAction } from '../care/careHooks';
import { useFormValidation } from '../care/formValidation';
import { UploadField } from '../care/UploadField';
import { clinicFields, clinicRules, clinicTypes, weekdays } from '../../../../server/src/care/clinicRules';
import { FieldError, indianStates } from '../../../../server/src/care/validationRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import type { Clinic } from './types';

const stateOptions = indianStates.map(value => ({ value, label: value }));
const typeOptions = clinicTypes.map(value => ({ value, label: value }));

/** Onboarding and edit form. The same shared rules run here and on the server. */
export function ClinicForm({ role, record, close, saved }: {
    role: 'admin' | 'superadmin'; record?: Clinic; close: () => void; saved: (clinic: Clinic) => void;
}) {
    const validation = useFormValidation();
    const action = useCareAction();
    const [v, setV] = useState(() => ({
        name: record?.name ?? '', providerType: record?.provider_type ?? '', registration: record?.registration ?? '', description: record?.description ?? '',
        contactPerson: record?.contact_person ?? '', designation: record?.designation ?? '', mobile: record?.mobile ?? '', altMobile: record?.alt_mobile ?? '',
        email: record?.email ?? '', website: record?.website ?? '', address: record?.address ?? '', locality: record?.locality ?? '', city: record?.city ?? '',
        district: record?.district ?? '', state: record?.state ?? '', country: record?.country ?? 'India', pin: record?.pin ?? '',
        latitude: record?.latitude == null ? '' : String(record.latitude), longitude: record?.longitude == null ? '' : String(record.longitude),
        openingTime: record?.opening_time ?? '09:00', closingTime: record?.closing_time ?? '18:00',
    }));
    const [days, setDays] = useState<string[]>(record?.operating_days ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    const [clinicVisit, setClinicVisit] = useState(record?.clinic_visit ?? true);
    const [homeCollection, setHomeCollection] = useState(record?.supports_home_collection ?? false);
    const [image, setImage] = useState<File>();
    const [document, setDocument] = useState<File>();
    const [checking, setChecking] = useState(0);
    const [preview, setPreview] = useState<Blob>();
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const pick = (key: keyof typeof v) => (value: string) => setV(old => ({ ...old, [key]: value }));
    const f = (name: keyof typeof clinicRules) => validation.field(name, clinicRules[name] as never);

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking || action.busy) return;
        const body: Record<string, unknown> = { ...v, operatingDays: days, clinicVisit, homeCollection };
        const ok = validation.check(() => {
            try { clinicFields(body); } catch (error) {
                if (error instanceof FieldError) {
                    if (!record && !document) error.fields.clinicDocument = 'Upload the registration document.';
                    for (const key of ['clinicImage', 'clinicDocument']) if (validation.errors[key] && !error.fields[key]) error.fields[key] = validation.errors[key];
                }
                throw error;
            }
            if (!record && !document) throw new FieldError({ clinicDocument: 'Upload the registration document.' });
        });
        if (!ok || validation.errors.clinicImage || validation.errors.clinicDocument) return;
        const result = await action.run(async () => {
            if (image) body.image = { name: image.name, mime: image.type, data: await encodeFile(image, uploadRules.clinicImage.maxBytes) };
            if (document) body.document = { name: document.name, mime: document.type, data: await encodeFile(document, uploadRules.clinicDocument.maxBytes) };
            return care<Clinic>(role, '/medical-centers' + (record ? '/' + record.id : ''), { method: record ? 'PUT' : 'POST', body });
        }, undefined, validation.report);
        if (result) saved(result);
    }
    async function existing(kind: 'document' | 'image') {
        if (!record) return;
        const blob = await action.run(() => careBlob(role, '/medical-centers/' + record.id + '/file/' + kind));
        if (blob) setPreview(blob);
    }
    const pending = (on: boolean) => setChecking(n => Math.max(0, n + (on ? 1 : -1)));
    const toggleDay = (day: string, on: boolean) => setDays(old => weekdays.filter(item => item === day ? on : old.includes(item)));

    return <FormPage title={record ? 'Edit Clinic' : 'Onboard New Clinic'} onBack={close}
        subtitle={record ? 'Changing the registration number or document requires verification again.' : 'New clinics stay inactive until their registration is verified.'}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-4" data-tour="mc-form">
            <FormCard title="Clinic details">
                <Field label="Clinic Name" required {...f('name')} value={v.name} maxLength={120} onChange={set('name')} />
                <Picker label="Clinic Type" required {...f('providerType')} value={v.providerType} onChange={pick('providerType')} empty="Select clinic type" options={typeOptions} />
                <Field label="Registration Number" required {...f('registration')} value={v.registration} maxLength={80} onChange={set('registration')} />
                <div className="md:col-span-2"><Area label="Description" {...f('description')} value={v.description} onChange={pick('description')} /></div>
            </FormCard>
            <FormCard title="Contact">
                <Field label="Contact Person" required {...f('contactPerson')} value={v.contactPerson} maxLength={120} onChange={set('contactPerson')} />
                <Field label="Designation" {...f('designation')} value={v.designation} maxLength={80} onChange={set('designation')} />
                <Field label="Mobile Number" required inputMode="tel" {...f('mobile')} value={v.mobile} onChange={set('mobile')} />
                <Field label="Alternate Mobile Number" inputMode="tel" {...f('altMobile')} value={v.altMobile} onChange={set('altMobile')} />
                <Field label="Email" type="email" required {...f('email')} value={v.email} onChange={set('email')} />
                <Field label="Website" {...f('website')} value={v.website} onChange={set('website')} placeholder="www.example.com" />
            </FormCard>
            <FormCard title="Address and location">
                <div className="md:col-span-2"><Area label="Address" required {...f('address')} value={v.address} onChange={pick('address')} /></div>
                <Field label="Area / Locality" required {...f('locality')} value={v.locality} onChange={set('locality')} />
                <Field label="City" required {...f('city')} value={v.city} onChange={set('city')} />
                <Field label="District" required {...f('district')} value={v.district} onChange={set('district')} />
                <Picker label="State" required {...f('state')} value={v.state} onChange={pick('state')} empty="Select state" options={stateOptions} />
                <Picker label="Country" required {...f('country')} value={v.country} onChange={pick('country')} options={[{ value: 'India', label: 'India' }]} />
                <Field label="PIN Code" required inputMode="numeric" maxLength={6} {...f('pin')} value={v.pin} onChange={set('pin')} />
                <Field label="Latitude (optional)" inputMode="decimal" {...f('latitude')} value={v.latitude} onChange={set('latitude')} />
                <Field label="Longitude (optional)" inputMode="decimal" {...f('longitude')} value={v.longitude} onChange={set('longitude')} helper="Enter both coordinates, or neither." />
            </FormCard>
            <FormCard title="Operations">
                <fieldset className="md:col-span-2"><legend className="text-sm font-medium text-fg">Operating Days <span aria-hidden="true">*</span></legend>
                    <div className="mt-1.5 flex flex-wrap gap-2">{weekdays.map(day => <label key={day} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                        <input type="checkbox" checked={days.includes(day)} onChange={e => toggleDay(day, e.target.checked)} />{day}</label>)}</div>
                    {validation.errors.operatingDays && <p role="alert" className="mt-1 text-xs font-medium text-danger">{validation.errors.operatingDays}</p>}</fieldset>
                <Field label="Opening Time" type="time" required {...f('openingTime')} value={v.openingTime} onChange={set('openingTime')} />
                <Field label="Closing Time" type="time" required {...f('closingTime')} value={v.closingTime} onChange={set('closingTime')} />
                <fieldset className="md:col-span-2"><legend className="text-sm font-medium text-fg">Availability <span aria-hidden="true">*</span></legend>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                        <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><input type="checkbox" name="clinicVisit" checked={clinicVisit} onChange={e => setClinicVisit(e.target.checked)} />Clinic visit available</label>
                        <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><input type="checkbox" name="homeCollection" checked={homeCollection} onChange={e => setHomeCollection(e.target.checked)} />Home sample collection available</label>
                    </div>
                    {(validation.errors.clinicVisit || validation.errors.homeCollection) && <p role="alert" className="mt-1 text-xs font-medium text-danger">{validation.errors.clinicVisit || validation.errors.homeCollection}</p>}
                    <p className="mt-1 text-xs text-fg-muted">Services available at this clinic are assigned from the Services tab once it is onboarded.</p></fieldset>
            </FormCard>
            <FormCard title="Registration document and logo">
                <UploadField kind="clinicDocument" required={!record} file={document} error={validation.errors.clinicDocument} existing={!!record?.has_document} busy={action.busy}
                    onPending={pending} onPreview={record?.has_document ? () => void existing('document') : undefined} select={(file, error) => { setDocument(file); validation.setField('clinicDocument', error); }} />
                <UploadField kind="clinicImage" file={image} error={validation.errors.clinicImage} existing={!!record?.has_image} busy={action.busy}
                    onPending={pending} onPreview={record?.has_image ? () => void existing('image') : undefined} select={(file, error) => { setImage(file); validation.setField('clinicImage', error); }} />
            </FormCard>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button data-tour="mc-back" variant="neutral" onClick={close} className="w-full sm:w-auto">Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy || checking > 0} icon={<FiCheckCircle className="h-4 w-4" />} className="w-full sm:w-auto">
                    {action.busy ? 'Saving…' : checking ? 'Checking file…' : record ? 'Save Changes' : 'Onboard Clinic'}</Button>
            </div>
        </form>
        {preview && <Preview blob={preview} title="Current file" close={() => setPreview(undefined)} restricted />}
    </FormPage>;
}
