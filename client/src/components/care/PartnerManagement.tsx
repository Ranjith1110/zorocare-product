import { useState } from 'react';
import type { FormEvent } from 'react';
import { FiCheckCircle, FiEdit2, FiEye, FiMapPin, FiPhone, FiPlus, FiTrash2 } from 'react-icons/fi';
import Button from '../common/Button';
import { EmptyState, FilterSelect, FormCard, FormPage, IconAction, ImageChip, MediaCard, MetaLine, SearchField, TabStack, Toolbar, CardGrid } from '../common/service-management/serviceUi';
import { FieldError, indianStates } from '../../../../server/src/care/validationRules';
import { ambulanceAvailability, ambulanceTypes, partnerFields, partnerLabels, serviceSuggestions } from '../../../../server/src/care/partnerRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { care, careBlob, encodeFile, formatDate, query } from './careApi';
import type { Account, Paged } from './careApi';
import { useAuthImage } from './authImageHooks';
import { Area, Dialog, Facts, Field, Notice, Pages, Picker, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { human } from './display';
import { useFormValidation } from './formValidation';
import { ListInput } from './ListInput';
import type { Partner, PartnerService } from './partnerTypes';
import { RemovalDialog } from './RemovalDialog';
import { UploadField } from './UploadField';

const stateOptions = indianStates.map(value => ({ value, label: value }));
const standing = (partner: Partner) => !partner.verified_at ? 'Unverified' : partner.active ? 'Active' : 'Inactive';

export function PartnerManager({ role, service, extra }: { role: Account; service: PartnerService; extra?: (partner: Partner) => React.ReactNode }) {
    const labels = partnerLabels[service];
    const [search, setSearch] = useState('');
    const [location, setLocation] = useState('');
    const [offering, setOffering] = useState('');
    const [availability, setAvailability] = useState('All');
    const [status, setStatus] = useState('All');
    const [pageNo, setPageNo] = useState(1);
    const [form, setForm] = useState<Partner | 'new'>();
    const [view, setView] = useState<Partner>();
    const [removing, setRemoving] = useState<Partner>();
    const reset = (fn: () => void) => { fn(); setPageNo(1); };
    const list = useCare<Paged<Partner>>(role, '/partners/' + service + query({ q: search, location, offering, availability: availability === 'All' ? '' : availability.toLowerCase(),
        status: status === 'All' ? '' : status.toLowerCase(), page: pageNo }), 30000);
    const action = useCareAction();
    async function change(partner: Partner, verb: 'verify' | 'activate' | 'deactivate', message: string) {
        const hit = await action.run(() => care(role, '/partners/' + service + '/' + partner.id + '/status', { method: 'POST', body: { action: verb } }), message);
        if (hit !== undefined) list.reload();
    }
    if (form) return <PartnerForm role={role} service={service} record={form === 'new' ? undefined : form} close={() => setForm(undefined)} saved={list.reload} />;
    const items = list.data?.items ?? [];
    const offerings = service === 'ambulance' ? ambulanceTypes : serviceSuggestions[service];
    return <TabStack>
        <Toolbar>
            <SearchField value={search} onChange={value => reset(() => setSearch(value))} placeholder={'Search ' + labels.partner + 's...'} />
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
                <input aria-label="Filter by location" placeholder="Location, city or PIN" value={location} onChange={e => reset(() => setLocation(e.target.value))}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg sm:w-44" />
                <FilterSelect value={offering || 'All'} onChange={value => reset(() => setOffering(value === 'All' ? '' : value))} options={['All', ...offerings]} label={service === 'ambulance' ? 'Filter by ambulance type' : 'Filter by service'} allLabel={service === 'ambulance' ? 'All ambulance types' : 'All services'} className="sm:w-52" />
                {service === 'ambulance' && <FilterSelect value={availability} onChange={value => reset(() => setAvailability(value))} options={['All', 'Available', 'Busy', 'Offline']} label="Filter by availability" allLabel="All availability" />}
                <FilterSelect value={status} onChange={value => reset(() => setStatus(value))} options={['All', 'Active', 'Inactive', 'Unverified']} label="Filter by status" />
                <Button data-tour="svc-add-partner" variant="primary" icon={<FiPlus className="h-4 w-4" />} className="w-full sm:w-auto" onClick={() => setForm('new')}>Add {labels.title}</Button>
            </div>
        </Toolbar>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {!list.loading && !items.length && !list.error && <EmptyState title={'No ' + labels.partner + 's yet'} hint={search || location || offering || status !== 'All' ? 'No partner matches these filters.' : 'Add a partner to start receiving ' + labels.noun + 's.'} />}
        <CardGrid>{items.map(item => <PartnerCard key={item.id} role={role} item={item} busy={action.busy} view={() => setView(item)} edit={() => setForm(item)} remove={() => setRemoving(item)}
            verify={() => void change(item, 'verify', 'Partner verified.')} toggle={() => void change(item, item.active ? 'deactivate' : 'activate', item.active ? 'Partner deactivated.' : 'Partner activated.')} extra={extra?.(item)} />)}</CardGrid>
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {view && <PartnerView role={role} service={service} item={view} close={() => setView(undefined)} edit={() => { setForm(view); setView(undefined); }} />}
        {removing && <RemovalDialog role={role} path={'/partners/' + service + '/' + removing.id} noun={labels.partner} onClose={() => setRemoving(undefined)}
            onDone={message => { setRemoving(undefined); void action.run(async () => undefined, message); list.reload(); }} />}
    </TabStack>;
}

function PartnerCard({ role, item, busy, view, edit, remove, verify, toggle, extra }: { role: Account; item: Partner; busy: boolean; view: () => void; edit: () => void; remove: () => void; verify: () => void; toggle: () => void; extra?: React.ReactNode }) {
    const img = useAuthImage(role, item.has_image ? '/partners/' + item.service + '/' + item.id + '/file/image' : null);
    const offered = item.service === 'ambulance' ? item.ambulance_types : item.services;
    return <MediaCard title={item.name} img={img} chips={<><ImageChip>{standing(item)}</ImageChip>{item.service === 'ambulance' && <ImageChip tone="dark">{human(item.availability)}</ImageChip>}</>}
        footerLeft={<span>{item.requests ?? 0} request{item.requests === 1 ? '' : 's'}</span>}
        footerRight={<div className="flex flex-wrap items-center justify-end gap-0.5"><IconAction label={'View ' + item.name} icon={<FiEye className="h-4 w-4" />} onClick={view} />
            <IconAction label={'Edit ' + item.name} icon={<FiEdit2 className="h-4 w-4" />} onClick={edit} />
            <IconAction label={'Delete ' + item.name} icon={<FiTrash2 className="h-4 w-4" />} onClick={remove} /></div>}>
        <MetaLine icon={<FiMapPin className="h-3.5 w-3.5" />}>{item.locality}, {item.city}, {item.state} {item.pin}</MetaLine>
        <MetaLine icon={<FiPhone className="h-3.5 w-3.5" />}>{item.contact_person} · {item.mobile}</MetaLine>
        <p className="line-clamp-2">{offered.join(', ')}</p>
        <div className="flex flex-wrap gap-2 pt-1">
            {!item.verified_at ? <Button variant="primary" disabled={busy || !item.has_document && item.service !== 'optical'} onClick={verify}>Verify</Button>
                : <Button variant="neutral" disabled={busy} onClick={toggle}>{item.active ? 'Deactivate' : 'Activate'}</Button>}
            {extra}
        </div>
    </MediaCard>;
}

function PartnerView({ role, service, item, close, edit }: { role: Account; service: PartnerService; item: Partner; close: () => void; edit: () => void }) {
    const detail = useCare<Partner>(role, '/partners/' + service + '/' + item.id);
    const action = useCareAction();
    const [file, setFile] = useState<Blob>();
    const labels = partnerLabels[service];
    const p = detail.data ?? item;
    async function open(kind: 'document' | 'image') {
        const blob = await action.run(() => careBlob(role, '/partners/' + service + '/' + item.id + '/file/' + kind));
        if (blob) setFile(blob);
    }
    return <Dialog title={p.name} onClose={close}>
        <Notice error={detail.error || (action.notice?.error ? action.notice.text : undefined)} loading={detail.loading} />
        <Facts items={[['Status', standing(p)], ['Contact person', p.contact_person], ['Mobile', p.mobile], ['Alternate mobile', p.alt_mobile], ['Email', p.email],
            [labels.registration, p.registration], ['Address', p.address], ['Locality', p.locality], ['City', p.city], ['District', p.district], ['State', p.state], ['PIN code', p.pin],
            ['Location', p.latitude && p.longitude ? p.latitude + ', ' + p.longitude : null], ['Opening hours', p.hours],
            ...(service === 'ambulance' ? [['Ambulance types', p.ambulance_types.join(', ')], ['Availability', human(p.availability)], ['Service coverage', p.coverage.join(', ')]] as const : [['Services', p.services.join(', ')]] as const),
            ['Verified', p.verified_at ? formatDate(p.verified_at) : 'Not verified'], ['Added', formatDate(p.created_at)]]} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
            {p.has_document && <Button variant="neutral" disabled={action.busy} onClick={() => void open('document')}>View registration document</Button>}
            {p.has_image && <Button variant="neutral" disabled={action.busy} onClick={() => void open('image')}>View image</Button>}
            <Button variant="neutral" onClick={close}>Close</Button>
            <Button variant="primary" onClick={edit}>Edit</Button>
        </div>
        {file && <Preview blob={file} title={labels.registration} close={() => setFile(undefined)} restricted />}
    </Dialog>;
}

function PartnerForm({ role, service, record, close, saved }: { role: Account; service: PartnerService; record?: Partner; close: () => void; saved: () => void }) {
    const labels = partnerLabels[service];
    const validation = useFormValidation();
    const action = useCareAction();
    const [v, setV] = useState({
        name: record?.name ?? '', contactPerson: record?.contact_person ?? '', mobile: record?.mobile ?? '', altMobile: record?.alt_mobile ?? '', email: record?.email ?? '',
        registration: record?.registration ?? '', address: record?.address ?? '', locality: record?.locality ?? '', city: record?.city ?? '', district: record?.district ?? '',
        state: record?.state ?? '', pin: record?.pin ?? '', latitude: record?.latitude ?? '', longitude: record?.longitude ?? '', hours: record?.hours ?? '', availability: record?.availability ?? 'available',
    });
    const [types, setTypes] = useState<string[]>(record?.ambulance_types ?? []);
    const [coverage, setCoverage] = useState<string[]>(record?.coverage ?? []);
    const [services, setServices] = useState<string[]>(record?.services ?? []);
    const [image, setImage] = useState<File>();
    const [document, setDocument] = useState<File>();
    const [checking, setChecking] = useState(0);
    const [preview, setPreview] = useState<Blob>();
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const needDocument = service !== 'optical';

    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking) return;
        const body: Record<string, unknown> = { ...v, ambulanceTypes: types, coverage, services };
        const ok = validation.check(() => {
            try { partnerFields(service, body); }
            catch (error) {
                if (error instanceof FieldError) {
                    if (needDocument && !record?.has_document && !document) error.fields.partnerDocument = error.fields.partnerDocument ?? 'Upload the registration document.';
                    for (const key of ['partnerImage', 'partnerDocument']) if (validation.errors[key] && !error.fields[key]) error.fields[key] = validation.errors[key];
                }
                throw error;
            }
            if (needDocument && !record?.has_document && !document) throw new FieldError({ partnerDocument: 'Upload the registration document.' });
        });
        if (!ok || validation.errors.partnerImage || validation.errors.partnerDocument) return;
        const hit = await action.run(async () => {
            if (image) body.partnerImage = { name: image.name, mime: image.type, data: await encodeFile(image, uploadRules.partnerImage.maxBytes) };
            if (document) body.partnerDocument = { name: document.name, mime: document.type, data: await encodeFile(document, uploadRules.partnerDocument.maxBytes) };
            return care(role, '/partners/' + service + (record ? '/' + record.id : ''), { method: record ? 'PUT' : 'POST', body });
        }, undefined, validation.report);
        if (hit) { saved(); close(); }
    }
    async function existing(kind: 'document' | 'image') {
        if (!record) return;
        const blob = await action.run(() => careBlob(role, '/partners/' + service + '/' + record.id + '/file/' + kind));
        if (blob) setPreview(blob);
    }
    const f = (name: string) => validation.field(name);
    const pending = (on: boolean) => setChecking(n => Math.max(0, n + (on ? 1 : -1)));
    return <FormPage title={(record ? 'Edit ' : 'Add ') + labels.title} subtitle={record ? 'Changing the registration number or document requires verification again.' : 'New partners stay inactive until verified.'} onBack={close}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-4" data-tour="svc-partner-form">
            <FormCard title="Partner details">
                <Field label={service === 'ambulance' ? 'Ambulance Partner Name' : service === 'optical' ? 'Store / Partner Name' : 'Clinic Name'} required {...f('name')} value={v.name} maxLength={160} onChange={set('name')} />
                <Field label="Contact Person Name" required {...f('contactPerson')} value={v.contactPerson} maxLength={160} onChange={set('contactPerson')} />
                <Field label="Mobile Number" required inputMode="tel" {...f('mobile')} value={v.mobile} onChange={set('mobile')} />
                <Field label="Alternate Mobile Number" inputMode="tel" {...f('altMobile')} value={v.altMobile} onChange={set('altMobile')} />
                <Field label="Email" type="email" required {...f('email')} value={v.email} onChange={set('email')} />
                <Field label={labels.registration} required {...f('registration')} value={v.registration} maxLength={80} onChange={set('registration')} />
            </FormCard>
            <FormCard title="Address and location">
                <div className="md:col-span-2"><Area label="Address" required {...f('address')} value={v.address} onChange={value => setV(old => ({ ...old, address: value }))} /></div>
                <Field label="Area / Locality" required {...f('locality')} value={v.locality} onChange={set('locality')} />
                <Field label="City" required {...f('city')} value={v.city} onChange={set('city')} />
                <Field label="District" required {...f('district')} value={v.district} onChange={set('district')} />
                <Picker label="State" required {...f('state')} value={v.state} onChange={value => setV(old => ({ ...old, state: value }))} empty="Select state" options={stateOptions} />
                <Field label="PIN Code" required inputMode="numeric" maxLength={6} {...f('pin')} value={v.pin} onChange={set('pin')} />
                <Field label="Latitude (optional)" inputMode="decimal" {...f('latitude')} value={v.latitude} onChange={set('latitude')} />
                <Field label="Longitude (optional)" inputMode="decimal" {...f('longitude')} value={v.longitude} onChange={set('longitude')} helper="Enter both coordinates, or neither." />
            </FormCard>
            <FormCard title={service === 'ambulance' ? 'Ambulance services' : 'Services and hours'}>
                {service === 'ambulance' ? <>
                    <fieldset className="md:col-span-2"><legend className="text-sm font-medium text-fg">Ambulance Types <span aria-hidden="true">*</span></legend>
                        <div className="mt-1.5 flex flex-wrap gap-2">{ambulanceTypes.map(type => <label key={type} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                            <input type="checkbox" checked={types.includes(type)} onChange={e => setTypes(old => e.target.checked ? [...old, type] : old.filter(item => item !== type))} />{type}</label>)}</div>
                        {validation.errors.ambulanceTypes && <p role="alert" className="mt-1 text-xs font-medium text-danger">{validation.errors.ambulanceTypes}</p>}</fieldset>
                    <Picker label="Availability" required {...f('availability')} value={v.availability} onChange={value => setV(old => ({ ...old, availability: value }))} options={ambulanceAvailability.map(value => ({ value, label: human(value) }))} />
                    <div className="md:col-span-2"><ListInput label="Service Coverage" required name="coverage" value={coverage} onChange={setCoverage} error={validation.errors.coverage} disabled={action.busy}
                        placeholder="City, PIN code or 3-digit PIN prefix" helper="Requests are matched on these cities and PIN areas." /></div>
                </> : <>
                    <div className="md:col-span-2"><ListInput label={service === 'optical' ? 'Optical Services' : 'Services Provided'} required name="services" value={services} onChange={setServices} error={validation.errors.services}
                        suggestions={serviceSuggestions[service]} placeholder="Type a service and press Add" disabled={action.busy} /></div>
                    <Field label="Operating Hours" required {...f('hours')} value={v.hours} onChange={set('hours')} placeholder="09:00–18:00" helper="For example 09:00–18:00 or Mon–Sat 09:00–18:00." />
                </>}
            </FormCard>
            <FormCard title="Documents and image">
                <UploadField kind="partnerDocument" required={needDocument && !record?.has_document} file={document} error={validation.errors.partnerDocument} existing={!!record?.has_document} busy={action.busy}
                    onPending={pending} onPreview={record?.has_document ? () => void existing('document') : undefined} select={(file, error) => { setDocument(file); validation.setField('partnerDocument', error); }} />
                <UploadField kind="partnerImage" file={image} error={validation.errors.partnerImage} existing={!!record?.has_image} busy={action.busy}
                    onPending={pending} onPreview={record?.has_image ? () => void existing('image') : undefined} select={(file, error) => { setImage(file); validation.setField('partnerImage', error); }} />
            </FormCard>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button variant="neutral" onClick={close} className="w-full sm:w-auto">Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy || checking > 0} icon={<FiCheckCircle className="h-4 w-4" />} className="w-full sm:w-auto">
                    {action.busy ? 'Saving…' : checking ? 'Checking file…' : record ? 'Save Changes' : 'Add Partner'}</Button>
            </div>
        </form>
        {preview && <Preview blob={preview} title="Current file" close={() => setPreview(undefined)} restricted />}
    </FormPage>;
}
