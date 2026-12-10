import { useState } from 'react';
import type { FormEvent } from 'react';
import { FiCheckCircle, FiDownload, FiEdit2, FiEye, FiGlobe, FiPlus, FiTrash2 } from 'react-icons/fi';
import Button from '../common/Button';
import { CardGrid, DataTable, EmptyState, FilterSelect, FormCard, FormPage, IconAction, ImageChip, MediaCard, MetaLine, SearchField, SectionHeader, TabStack, Td, Toolbar, Tr } from '../common/service-management/serviceUi';
import { FieldError } from '../../../../server/src/care/validationRules';
import { leadTransitions, nriCategories, nriCountries, nriPackageFields, nriServiceStatuses, serviceTransitions } from '../../../../server/src/care/partnerRules';
import { billingCycles } from '../../../../server/src/care/healthRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { care, careBlob, downloadFile, encodeFile, formatDate, query } from './careApi';
import type { Account, Paged } from './careApi';
import { useAuthImage } from './authImageHooks';
import { inr, price } from './nriFormat';
import { Area, Badge, Dialog, Facts, Field, Notice, Pages, Picker, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { human } from './display';
import { useFormValidation } from './formValidation';
import { ListInput } from './ListInput';
import type { NriPackage, NriRequest } from './partnerTypes';
import { RemovalDialog } from './RemovalDialog';
import { UploadField } from './UploadField';

export function NriManagement({ tab, role }: { tab: string; role: Account }) {
    if (tab === 'NRI Request') return <NriRequests role={role} scope="open" />;
    if (tab === 'NRI Package') return <PackageTab role={role} />;
    return <NriRequests role={role} scope="history" />;
}

/* ------------------------------------------------------------------ packages */
function PackageTab({ role }: { role: Account }) {
    const [search, setSearch] = useState('');
    const [country, setCountry] = useState('All');
    const [status, setStatus] = useState('All');
    const [pageNo, setPageNo] = useState(1);
    const [form, setForm] = useState<NriPackage | 'new'>();
    const [view, setView] = useState<NriPackage>();
    const [removing, setRemoving] = useState<NriPackage>();
    const currency = nriCountries.find(item => item.country === country)?.currency ?? '';
    const list = useCare<Paged<NriPackage>>(role, '/nri/packages' + query({ q: search, country: country === 'All' ? '' : country, currency, status: status === 'All' ? '' : status.toLowerCase(), page: pageNo }), 30000);
    const action = useCareAction();
    async function toggle(item: NriPackage) {
        const hit = await action.run(() => care(role, '/nri/packages/' + item.id + '/status', { method: 'POST', body: { active: !item.active } }), item.active ? 'Package deactivated.' : 'Package activated.');
        if (hit !== undefined) list.reload();
    }
    if (form) return <PackageForm role={role} record={form === 'new' ? undefined : form} close={() => setForm(undefined)} saved={list.reload} />;
    const items = list.data?.items ?? [];
    return <TabStack>
        <Toolbar>
            <SearchField value={search} onChange={value => { setSearch(value); setPageNo(1); }} placeholder="Search NRI packages..." />
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
                <FilterSelect value={country} onChange={value => { setCountry(value); setPageNo(1); }} options={['All', ...nriCountries.map(item => item.country)]} label="Filter by country" allLabel="All countries" />
                <FilterSelect value={status} onChange={value => { setStatus(value); setPageNo(1); }} options={['All', 'Active', 'Inactive']} label="Filter by status" />
                <Button data-tour="svc-add-nri-package" variant="primary" icon={<FiPlus className="h-4 w-4" />} className="w-full sm:w-auto" onClick={() => setForm('new')}>Create NRI Package</Button>
            </div>
        </Toolbar>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {!list.loading && !items.length && !list.error && <EmptyState title="No NRI packages yet" hint="Create a package with its country price and Indian rupee price." />}
        <CardGrid>{items.map(item => <PackageCard key={item.id} role={role} item={item} busy={action.busy} view={() => setView(item)} edit={() => setForm(item)} remove={() => setRemoving(item)} toggle={() => void toggle(item)} />)}</CardGrid>
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {view && <PackageView role={role} item={view} close={() => setView(undefined)} edit={() => { setForm(view); setView(undefined); }} />}
        {removing && <RemovalDialog role={role} path={'/nri/packages/' + removing.id} noun="NRI package" onClose={() => setRemoving(undefined)}
            onDone={message => { setRemoving(undefined); void action.run(async () => undefined, message); list.reload(); }} />}
    </TabStack>;
}

function PackageCard({ role, item, busy, view, edit, remove, toggle }: { role: Account; item: NriPackage; busy: boolean; view: () => void; edit: () => void; remove: () => void; toggle: () => void }) {
    const img = useAuthImage(role, item.has_image ? '/nri/packages/' + item.id + '/image' : null);
    return <MediaCard title={item.name} img={img} chips={<><ImageChip>{item.active ? 'Active' : 'Inactive'}</ImageChip><ImageChip tone="dark">{item.category}</ImageChip></>}
        footerLeft={<span>{item.requests ?? 0} inquir{item.requests === 1 ? 'y' : 'ies'}</span>}
        footerRight={<div className="flex items-center gap-0.5"><IconAction label={'View ' + item.name} icon={<FiEye className="h-4 w-4" />} onClick={view} />
            <IconAction label={'Edit ' + item.name} icon={<FiEdit2 className="h-4 w-4" />} onClick={edit} />
            <IconAction label={'Delete ' + item.name} icon={<FiTrash2 className="h-4 w-4" />} onClick={remove} />
            <Button variant="neutral" disabled={busy} onClick={toggle}>{item.active ? 'Deactivate' : 'Activate'}</Button></div>}>
        <MetaLine icon={<FiGlobe className="h-3.5 w-3.5" />}>{item.country}</MetaLine>
        <p><span className="text-[14px] font-semibold text-fg">{price(item.currency, item.country_price)}</span> <span className="text-fg-subtle">· {inr(item.inr_price)}</span> <span className="text-fg-subtle">/ {item.duration.toLowerCase()}</span></p>
        <p className="line-clamp-2">{item.smart_ring ? 'Smart Ring included · ' : ''}{item.services.join(', ')}</p>
    </MediaCard>;
}

function PackageView({ role, item, close, edit }: { role: Account; item: NriPackage; close: () => void; edit: () => void }) {
    const detail = useCare<NriPackage>(role, '/nri/packages/' + item.id);
    const p = detail.data ?? item;
    return <Dialog title={p.name} onClose={close}>
        <Notice error={detail.error} loading={detail.loading} />
        <Facts items={[['Status', p.active ? 'Active' : 'Inactive'], ['Category tier', p.category], ['Country', p.country], ['Currency', p.currency], ['Price in ' + p.currency, price(p.currency, p.country_price)], ['Price in INR', inr(p.inr_price)],
            ['Billing cycle', p.duration], ['Smart Ring', p.smart_ring ? 'Included' : 'Not included'], ['Included services', p.services.join(', ')], ['Description', p.description], ['Inquiries', p.requests]]} />
        <p className="mt-3 text-xs text-fg-muted">Both prices were entered by an administrator. No exchange rate is applied or implied.</p>
        <div className="mt-4 flex justify-end gap-2"><Button variant="neutral" onClick={close}>Close</Button><Button variant="primary" onClick={edit}>Edit</Button></div>
    </Dialog>;
}

function PackageForm({ role, record, close, saved }: { role: Account; record?: NriPackage; close: () => void; saved: () => void }) {
    const validation = useFormValidation();
    const action = useCareAction();
    const [v, setV] = useState({ name: record?.name ?? '', description: record?.description ?? '', category: record?.category ?? '', country: record?.country ?? '', countryPrice: record?.country_price ?? '', inrPrice: record?.inr_price ?? '', duration: record?.duration ?? '', smartRing: record ? (record.smart_ring ? 'yes' : 'no') : '' });
    const [services, setServices] = useState<string[]>(record?.services ?? []);
    const [image, setImage] = useState<File>();
    const [checking, setChecking] = useState(false);
    const [preview, setPreview] = useState<Blob>();
    const currency = nriCountries.find(item => item.country === v.country)?.currency ?? '';
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const f = (name: string) => validation.field(name);
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking) return;
        const body: Record<string, unknown> = { ...v, currency, services, smartRing: v.smartRing === 'yes' ? true : v.smartRing === 'no' ? false : undefined,
            countryPrice: v.countryPrice.replace(/,/g, ''), inrPrice: v.inrPrice.replace(/^₹\s?/, '').replace(/,/g, '') };
        if (!validation.check(() => {
            try { nriPackageFields(body); }
            catch (error) { if (error instanceof FieldError && validation.errors.nriImage) error.fields.nriImage = validation.errors.nriImage; throw error; }
        }) || validation.errors.nriImage) return;
        const hit = await action.run(async () => {
            if (image) body.nriImage = { name: image.name, mime: image.type, data: await encodeFile(image, uploadRules.nriImage.maxBytes) };
            return care(role, '/nri/packages' + (record ? '/' + record.id : ''), { method: record ? 'PUT' : 'POST', body });
        }, undefined, validation.report);
        if (hit) { saved(); close(); }
    }
    async function existing() {
        if (!record) return;
        const blob = await action.run(() => careBlob(role, '/nri/packages/' + record.id + '/image'));
        if (blob) setPreview(blob);
    }
    return <FormPage title={(record ? 'Edit' : 'Create') + ' NRI Package'} subtitle="Enter the price in the country's currency and the Indian rupee price separately. No exchange rate is applied." onBack={close}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-4" data-tour="svc-nri-form">
            <FormCard title="Package details">
                <Field label="Package Name" required {...f('name')} value={v.name} maxLength={120} onChange={set('name')} />
                <Picker label="Category Tier" required {...f('category')} value={v.category} onChange={value => setV(old => ({ ...old, category: value }))} empty="Select tier" options={nriCategories.map(value => ({ value, label: value }))} />
                <Picker label="Include Smart Ring" required {...f('smartRing')} value={v.smartRing} onChange={value => setV(old => ({ ...old, smartRing: value }))} empty="Select" options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
                <Picker label="Billing Cycle" required {...f('duration')} value={v.duration} onChange={value => setV(old => ({ ...old, duration: value }))} empty="Select billing cycle" options={billingCycles.map(value => ({ value, label: value }))} />
                <div className="md:col-span-2"><Area label="Description" {...f('description')} value={v.description} onChange={value => setV(old => ({ ...old, description: value }))} /></div>
                <div className="md:col-span-2"><ListInput label="Included Services" required name="services" value={services} onChange={setServices} error={validation.errors.services} placeholder="Type a service and press Add" disabled={action.busy} /></div>
            </FormCard>
            <FormCard title="Country and pricing">
                <Picker label="Country" required {...f('country')} value={v.country} onChange={value => setV(old => ({ ...old, country: value }))} empty="Select country" options={nriCountries.map(item => ({ value: item.country, label: item.country }))} />
                <Field label="Currency" readOnly value={currency || '—'} {...f('currency')} helper="Set by the country." />
                <Field label={'Price in ' + (currency || 'country currency')} required inputMode="decimal" {...f('countryPrice')} value={v.countryPrice} onChange={set('countryPrice')} helper="Two decimals at most." />
                <Field label="Price in INR (₹)" required inputMode="decimal" {...f('inrPrice')} value={v.inrPrice} onChange={set('inrPrice')} helper="Entered manually. Not converted from the other price." />
            </FormCard>
            <FormCard title="Image"><div className="md:col-span-2"><UploadField kind="nriImage" file={image} error={validation.errors.nriImage} existing={!!record?.has_image} busy={action.busy}
                onPending={setChecking} onPreview={record?.has_image ? () => void existing() : undefined} select={(file, error) => { setImage(file); validation.setField('nriImage', error); }} /></div></FormCard>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button variant="neutral" onClick={close} className="w-full sm:w-auto">Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy || checking} icon={<FiCheckCircle className="h-4 w-4" />} className="w-full sm:w-auto">{action.busy ? 'Saving…' : record ? 'Save Changes' : 'Create Package'}</Button>
            </div>
        </form>
        {preview && <Preview blob={preview} title="Package image" close={() => setPreview(undefined)} />}
    </FormPage>;
}

/* ------------------------------------------------------------------ leads */
function NriRequests({ role, scope }: { role: Account; scope: 'open' | 'history' }) {
    const history = scope === 'history';
    const blank = { q: '', country: 'All', lead: 'All', serviceStatus: 'All', from: '', to: '' };
    const [f, setF] = useState(blank);
    const [pageNo, setPageNo] = useState(1);
    const [detail, setDetail] = useState<number>();
    const set = (key: keyof typeof blank, value: string) => { setF(old => ({ ...old, [key]: value })); setPageNo(1); };
    const rangeError = f.from && f.to && f.from > f.to ? 'End date cannot be before the start date.' : undefined;
    const params = { q: f.q, country: f.country === 'All' ? '' : f.country, lead: f.lead === 'All' ? '' : f.lead.toLowerCase().replace(' ', '_'), serviceStatus: f.serviceStatus === 'All' ? '' : f.serviceStatus.toLowerCase().replace(' ', '_'), from: f.from, to: f.to, scope };
    const list = useCare<Paged<NriRequest>>(role, rangeError ? null : '/nri/requests' + query({ ...params, page: pageNo }), 15000);
    const action = useCareAction();
    async function exportFile(format: 'xlsx' | 'pdf') {
        const blob = await action.run(() => careBlob(role, '/nri/requests/export/' + format + query(params)));
        if (blob) downloadFile(blob, 'nri-requests.' + format);
    }
    const items = list.data?.items ?? [];
    const leadOptions = (history ? ['converted', 'closed'] : ['new', 'contacted', 'in_progress']).map(human);
    return <TabStack>
        <SectionHeader title={history ? 'NRI history' : 'NRI requests'} subtitle={history ? 'Converted and closed leads. Prices are shown in each currency as quoted; they are not revenue.' : 'Inquiries that still need follow-up.'}
            actions={history ? <><Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !!rangeError} onClick={() => void exportFile('xlsx')}>Excel</Button>
                <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !!rangeError} onClick={() => void exportFile('pdf')}>PDF</Button></> : undefined} />
        <Toolbar>
            <SearchField value={f.q} onChange={value => set('q', value)} placeholder="Search by ID, name or email..." />
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
                <FilterSelect value={f.country} onChange={value => set('country', value)} options={['All', ...nriCountries.map(item => item.country)]} label="Filter by country" allLabel="All countries" />
                <FilterSelect value={f.lead} onChange={value => set('lead', value)} options={['All', ...leadOptions]} label="Filter by lead status" allLabel="All lead statuses" />
                {history && <FilterSelect value={f.serviceStatus} onChange={value => set('serviceStatus', value)} options={['All', ...nriServiceStatuses.map(human)]} label="Filter by service status" allLabel="All service statuses" />}
                <label className="flex items-center gap-1.5 text-xs text-fg-muted">From<input type="date" value={f.from} onChange={e => set('from', e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg" /></label>
                <label className="flex items-center gap-1.5 text-xs text-fg-muted">To<input type="date" value={f.to} onChange={e => set('to', e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg" /></label>
            </div>
        </Toolbar>
        <Notice error={rangeError || list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} />
        <DataTable head={['Request ID', 'Customer', 'Country', 'Package', 'Quoted price', 'Requested', 'Status', 'Actions']} empty={!list.loading && !items.length}
            emptyTitle={history ? 'No NRI history yet' : 'No open NRI requests'} emptyHint={history ? 'Converted and closed leads appear here.' : 'New inquiries appear here automatically.'}>
            {items.map(item => <Tr key={item.id}>
                <Td strong>{item.reference}</Td><Td>{item.customer_name}</Td><Td muted>{item.country}</Td><Td muted>{item.package_name ?? item.requested_service}</Td>
                <Td muted>{item.package_name ? price(item.package_currency, item.package_country_price) + ' / ' + inr(item.package_inr_price) : '—'}</Td>
                <Td muted>{formatDate(item.created_at)}</Td><Td><Badge value={item.lead_status} /></Td>
                <Td><IconAction label={'View request ' + item.reference} icon={<FiEye className="h-4 w-4" />} onClick={() => setDetail(item.id)} /></Td>
            </Tr>)}
        </DataTable>
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {detail && <LeadDialog role={role} id={detail} close={() => setDetail(undefined)} changed={list.reload} />}
    </TabStack>;
}

function LeadDialog({ role, id, close, changed }: { role: Account; id: number; close: () => void; changed: () => void }) {
    const detail = useCare<NriRequest>(role, '/nri/requests/' + id);
    const action = useCareAction();
    const [note, setNote] = useState('');
    const [date, setDate] = useState('');
    const r = detail.data;
    const base = '/nri/requests/' + id;
    async function post(path: string, body: unknown, message: string) {
        const hit = await action.run(() => care(role, base + path, { method: 'POST', body }), message);
        if (hit !== undefined) { detail.reload(); changed(); return true; }
    }
    async function leadTo(status: string) { if (await post('/lead-status', { status, note }, 'Lead moved to ' + human(status).toLowerCase() + '.')) setNote(''); }
    async function addNote() { if (await post('/notes', { note }, 'Follow-up note added.')) setNote(''); }
    const leadNext = r ? leadTransitions[r.lead_status as keyof typeof leadTransitions] ?? [] : [];
    const serviceNext = r && r.lead_status === 'converted' ? serviceTransitions[r.service_status as keyof typeof serviceTransitions] ?? [] : [];
    return <Dialog title={r ? 'NRI request ' + r.reference : 'NRI request'} onClose={close}>
        <Notice error={detail.error || (action.notice?.error ? action.notice.text : undefined)} loading={detail.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {r && <div className="space-y-4">
            <Facts items={[['Lead status', human(r.lead_status)], ['Service status', human(r.service_status)], ['Customer', r.customer_name], ['Country', r.country], ['Mobile', r.mobile], ['Email', r.email], ['Preferred contact', human(r.contact_method)],
                ['Requested service', r.requested_service], ['Package', r.package_name], ['Quoted price', r.package_name ? price(r.package_currency, r.package_country_price) : null], ['Quoted price (INR)', r.package_name ? inr(r.package_inr_price) : null],
                ['Beneficiary', r.beneficiary_name + ' (' + r.beneficiary_relation + (r.beneficiary_age != null ? ', ' + r.beneficiary_age : '') + ')'], ['Service city / PIN', r.service_city + ' ' + r.service_pin],
                ['Service date', formatDate(r.service_date)], ['Assigned to', r.assigned_admin ?? 'Unassigned'], ['Message', r.message], ['Received', formatDate(r.created_at)]]} />
            <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-fg-muted">Converting a lead records that the customer agreed to proceed. It does not mean the service was delivered; service status is tracked separately.</p>
            {r.lead_status !== 'closed' && <>
                <Area label="Follow-up note" value={note} onChange={setNote} />
                <div className="flex flex-wrap gap-2">
                    <Button variant="neutral" disabled={action.busy || !note.trim()} onClick={() => void addNote()}>Add note</Button>
                    {leadNext.map(to => <Button key={to} variant={to === 'closed' ? 'danger' : 'primary'} disabled={action.busy} onClick={() => void leadTo(to)}>{to === 'closed' ? 'Close lead' : 'Mark ' + human(to).toLowerCase()}</Button>)}
                    {role === 'admin' && !r.assigned_admin_id && <Button variant="neutral" disabled={action.busy} onClick={() => void post('/assign', {}, 'Assigned to you.')}>Assign to me</Button>}
                    {role === 'superadmin' && r.assigned_admin_id != null && <Button variant="neutral" disabled={action.busy} onClick={() => void post('/assign', { adminId: null }, 'Assignment cleared.')}>Clear assignment</Button>}
                </div>
            </>}
            {r.lead_status === 'converted' && serviceNext.length > 0 && <div className="space-y-2"><h4 className="text-sm font-semibold">Service delivery</h4>
                {r.service_status === 'not_started' && <label className="grid gap-1 text-sm font-medium">Service date<input type="date" value={date} onChange={e => setDate(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal" /></label>}
                <div className="flex flex-wrap gap-2">{serviceNext.map(to => <Button key={to} variant={to === 'cancelled' ? 'danger' : 'primary'} disabled={action.busy || (to === 'scheduled' && !date)}
                    onClick={() => void post('/service-status', { status: to, serviceDate: to === 'scheduled' ? date : undefined }, 'Service marked ' + human(to).toLowerCase() + '.')}>{to === 'cancelled' ? 'Cancel service' : 'Mark ' + human(to).toLowerCase()}</Button>)}</div></div>}
            {!!r.activity?.length && <div><h4 className="mb-1.5 text-sm font-semibold">Activity</h4><ol className="space-y-1 text-xs text-fg-muted">{r.activity.map((entry, index) =>
                <li key={index}>{formatDate(entry.at)} · {human(entry.kind)}{entry.to ? ' → ' + human(entry.to) : ''}{entry.note ? ' — ' + entry.note : ''}</li>)}</ol></div>}
        </div>}
        <div className="mt-4 flex justify-end"><Button variant="neutral" onClick={close}>Close</Button></div>
    </Dialog>;
}
