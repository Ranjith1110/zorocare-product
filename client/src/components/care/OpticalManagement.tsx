import { useState } from 'react';
import type { FormEvent } from 'react';
import { FiArrowLeft, FiCheckCircle, FiDownload, FiEdit2, FiEye, FiPlus, FiTrash2 } from 'react-icons/fi';
import Button from '../common/Button';
import { CardGrid, DataTable, EmptyState, FilterSelect, FormCard, FormPage, IconAction, ImageChip, MediaCard, SearchField, SectionHeader, TabStack, Td, Toolbar, Tr } from '../common/service-management/serviceUi';
import { FieldError } from '../../../../server/src/care/validationRules';
import { lensFields, lensRules, lensTypes, opticalStatuses, opticalTransitions } from '../../../../server/src/care/partnerRules';
import type { OpticalStatus } from '../../../../server/src/care/partnerRules';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { care, careBlob, downloadFile, encodeFile, formatDate, query } from './careApi';
import type { Account, Paged } from './careApi';
import { rupees, useAuthImage } from './authImageHooks';
import { Area, Badge, Dialog, Facts, Field, Notice, Pages, Picker, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { human } from './display';
import { useFormValidation } from './formValidation';
import { PartnerManager } from './PartnerManagement';
import type { Lens, OpticalOrder, Partner } from './partnerTypes';
import { RemovalDialog } from './RemovalDialog';
import { UploadField } from './UploadField';

export function OpticalManagement({ tab, role }: { tab: string; role: Account }) {
    const [lensPartner, setLensPartner] = useState<Partner>();
    if (tab === 'Optical Request') return <OrderTab role={role} scope="open" />;
    if (tab === 'History') return <OrderTab role={role} scope="history" />;
    if (lensPartner) return <LensManager role={role} partner={lensPartner} back={() => setLensPartner(undefined)} />;
    return <PartnerManager role={role} service="optical" extra={partner => <Button variant="neutral" disabled={!partner.verified_at} onClick={() => setLensPartner(partner)}>Lenses ({partner.lenses ?? 0})</Button>} />;
}

/* ------------------------------------------------------------------ lenses */
function LensManager({ role, partner, back }: { role: Account; partner: Partner; back: () => void }) {
    const [search, setSearch] = useState('');
    const [type, setType] = useState('All');
    const [stock, setStock] = useState('All');
    const [status, setStatus] = useState('All');
    const [pageNo, setPageNo] = useState(1);
    const [form, setForm] = useState<Lens | 'new'>();
    const [view, setView] = useState<Lens>();
    const [removing, setRemoving] = useState<Lens>();
    const [stockFor, setStockFor] = useState<Lens>();
    const reset = (fn: () => void) => { fn(); setPageNo(1); };
    const list = useCare<Paged<Lens>>(role, '/optical/lenses' + query({ partner: partner.id, q: search, type: type === 'All' ? '' : type, availability: stock === 'All' ? '' : stock === 'In stock' ? 'in_stock' : 'out_of_stock',
        status: status === 'All' ? '' : status.toLowerCase(), page: pageNo }), 30000);
    const action = useCareAction();
    async function toggle(item: Lens) {
        const hit = await action.run(() => care(role, '/optical/lenses/' + item.id + '/status', { method: 'POST', body: { active: !item.active } }), item.active ? 'Lens deactivated.' : 'Lens activated.');
        if (hit !== undefined) list.reload();
    }
    if (form) return <LensForm role={role} partner={partner} record={form === 'new' ? undefined : form} close={() => setForm(undefined)} saved={list.reload} />;
    const items = list.data?.items ?? [];
    return <TabStack>
        <div className="flex items-center gap-3"><button type="button" onClick={back} aria-label="Back to optical partners" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface hover:bg-surface-2"><FiArrowLeft className="h-4 w-4" /></button>
            <div className="min-w-0"><h3 className="text-[17px] font-semibold leading-tight text-fg">Lens catalogue</h3><p className="truncate text-[12px] text-fg-muted">{partner.name} · {partner.city}</p></div></div>
        <Toolbar>
            <SearchField value={search} onChange={value => reset(() => setSearch(value))} placeholder="Search lenses..." />
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
                <FilterSelect value={type} onChange={value => reset(() => setType(value))} options={['All', ...lensTypes]} label="Filter by lens type" allLabel="All lens types" />
                <FilterSelect value={stock} onChange={value => reset(() => setStock(value))} options={['All', 'In stock', 'Out of stock']} label="Filter by availability" allLabel="All availability" />
                <FilterSelect value={status} onChange={value => reset(() => setStatus(value))} options={['All', 'Active', 'Inactive']} label="Filter by status" />
                <Button data-tour="svc-add-lens" variant="primary" icon={<FiPlus className="h-4 w-4" />} className="w-full sm:w-auto" onClick={() => setForm('new')}>Add Lens</Button>
            </div>
        </Toolbar>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {!list.loading && !items.length && !list.error && <EmptyState title="No lenses yet" hint="Add the lenses this partner can supply." />}
        <CardGrid>{items.map(item => <LensCard key={item.id} role={role} item={item} busy={action.busy} view={() => setView(item)} edit={() => setForm(item)} remove={() => setRemoving(item)} toggle={() => void toggle(item)} stock={() => setStockFor(item)} />)}</CardGrid>
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {view && <Dialog title={view.name} onClose={() => setView(undefined)}>
            <Facts items={[['Partner', view.partner_name], ['Lens type', view.lens_type], ['Brand', view.brand], ['Manufacturer', view.manufacturer], ['Material', view.material], ['Coating', view.coating], ['Specification', view.specification],
                ['Actual price', rupees(view.actual_price)], ['Offer price', rupees(view.offer_price)], ['Quantity', view.quantity], ['Prescription', view.requires_prescription ? 'Required' : 'Not required'], ['Status', view.active ? 'Active' : 'Inactive'], ['Description', view.description]]} />
            <div className="mt-4 flex justify-end gap-2"><Button variant="neutral" onClick={() => setView(undefined)}>Close</Button><Button variant="primary" onClick={() => { setForm(view); setView(undefined); }}>Edit</Button></div></Dialog>}
        {stockFor && <StockDialog role={role} lens={stockFor} close={() => setStockFor(undefined)} done={() => { setStockFor(undefined); list.reload(); }} />}
        {removing && <RemovalDialog role={role} path={'/optical/lenses/' + removing.id} noun="lens" onClose={() => setRemoving(undefined)}
            onDone={message => { setRemoving(undefined); void action.run(async () => undefined, message); list.reload(); }} />}
    </TabStack>;
}

function LensCard({ role, item, busy, view, edit, remove, toggle, stock }: { role: Account; item: Lens; busy: boolean; view: () => void; edit: () => void; remove: () => void; toggle: () => void; stock: () => void }) {
    const img = useAuthImage(role, item.has_image ? '/optical/lenses/' + item.id + '/image' : null);
    return <MediaCard title={item.name} img={img} chips={<><ImageChip>{item.active ? 'Active' : 'Inactive'}</ImageChip><ImageChip tone="dark">{item.quantity > 0 ? item.quantity + ' in stock' : 'Out of stock'}</ImageChip></>}
        footerLeft={<span>{item.lens_type}</span>}
        footerRight={<div className="flex items-center gap-0.5"><IconAction label={'View ' + item.name} icon={<FiEye className="h-4 w-4" />} onClick={view} />
            <IconAction label={'Edit ' + item.name} icon={<FiEdit2 className="h-4 w-4" />} onClick={edit} />
            <IconAction label={'Delete ' + item.name} icon={<FiTrash2 className="h-4 w-4" />} onClick={remove} /></div>}>
        <p>{item.brand}{item.material ? ' · ' + item.material : ''}{item.coating ? ' · ' + item.coating : ''}</p>
        <p><span className="text-[14px] font-semibold text-fg">{rupees(item.offer_price)}</span> <s className="text-fg-subtle">{rupees(item.actual_price)}</s></p>
        <div className="flex flex-wrap gap-2 pt-1"><Button variant="neutral" disabled={busy} onClick={stock}>Stock &amp; price</Button><Button variant="neutral" disabled={busy} onClick={toggle}>{item.active ? 'Deactivate' : 'Activate'}</Button></div>
    </MediaCard>;
}

function StockDialog({ role, lens, close, done }: { role: Account; lens: Lens; close: () => void; done: () => void }) {
    const validation = useFormValidation();
    const action = useCareAction();
    const [quantity, setQuantity] = useState(String(lens.quantity));
    const [actual, setActual] = useState(lens.actual_price);
    const [offer, setOffer] = useState(lens.offer_price);
    async function save() {
        const results: unknown[] = [];
        if (!validation.check(() => { lensRules.quantity(quantity); lensRules.actual(actual); lensRules.offer(offer); if (Number(offer) > Number(actual)) throw new FieldError({ offer: 'Offer price cannot exceed the actual price.' }); })) return;
        const hit = await action.run(async () => {
            if (quantity !== String(lens.quantity)) results.push(await care(role, '/optical/lenses/' + lens.id + '/availability', { method: 'POST', body: { quantity } }));
            if (actual !== lens.actual_price || offer !== lens.offer_price) results.push(await care(role, '/optical/lenses/' + lens.id + '/price', { method: 'POST', body: { actual, offer } }));
            return true;
        }, undefined, validation.report);
        if (hit) done();
    }
    return <Dialog title={'Stock and price — ' + lens.name} onClose={close}>
        <div className="grid gap-3">
            <Field label="Available quantity" inputMode="numeric" {...validation.field('quantity')} value={quantity} onChange={e => setQuantity(e.target.value)} />
            <Field label="Actual price (₹)" inputMode="decimal" {...validation.field('actual')} value={actual} onChange={e => setActual(e.target.value)} />
            <Field label="Offer price (₹)" inputMode="decimal" {...validation.field('offer')} value={offer} onChange={e => setOffer(e.target.value)} helper="Existing orders keep the price they were placed at." />
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
        </div>
        <div className="mt-4 flex justify-end gap-2"><Button variant="neutral" onClick={close}>Cancel</Button><Button variant="primary" disabled={action.busy} onClick={() => void save()}>{action.busy ? 'Saving…' : 'Save'}</Button></div>
    </Dialog>;
}

function LensForm({ role, partner, record, close, saved }: { role: Account; partner: Partner; record?: Lens; close: () => void; saved: () => void }) {
    const validation = useFormValidation();
    const action = useCareAction();
    const [v, setV] = useState({ name: record?.name ?? '', lensType: record?.lens_type ?? '', brand: record?.brand ?? '', manufacturer: record?.manufacturer ?? '', material: record?.material ?? '', coating: record?.coating ?? '',
        specification: record?.specification ?? '', actual: record?.actual_price ?? '', offer: record?.offer_price ?? '', quantity: record ? String(record.quantity) : '', description: record?.description ?? '', requiresPrescription: record ? (record.requires_prescription ? 'yes' : 'no') : '' });
    const [image, setImage] = useState<File>();
    const [checking, setChecking] = useState(false);
    const [preview, setPreview] = useState<Blob>();
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const f = (name: string) => validation.field(name);
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking) return;
        const body: Record<string, unknown> = { ...v, partnerId: partner.id, requiresPrescription: v.requiresPrescription === 'yes' ? true : v.requiresPrescription === 'no' ? false : undefined };
        if (!validation.check(() => { try { lensFields(body); } catch (error) { if (error instanceof FieldError && validation.errors.lensImage) error.fields.lensImage = validation.errors.lensImage; throw error; } }) || validation.errors.lensImage) return;
        const hit = await action.run(async () => {
            if (image) body.lensImage = { name: image.name, mime: image.type, data: await encodeFile(image, uploadRules.lensImage.maxBytes) };
            return care(role, '/optical/lenses' + (record ? '/' + record.id : ''), { method: record ? 'PUT' : 'POST', body });
        }, undefined, validation.report);
        if (hit) { saved(); close(); }
    }
    async function existing() {
        if (!record) return;
        const blob = await action.run(() => careBlob(role, '/optical/lenses/' + record.id + '/image'));
        if (blob) setPreview(blob);
    }
    return <FormPage title={(record ? 'Edit' : 'Add') + ' Lens'} subtitle={'For ' + partner.name} onBack={close}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-4" data-tour="svc-lens-form">
            <FormCard title="Lens details">
                <Field label="Lens Name" required {...f('name')} value={v.name} maxLength={160} onChange={set('name')} />
                <Picker label="Lens Type" required {...f('lensType')} value={v.lensType} onChange={value => setV(old => ({ ...old, lensType: value }))} empty="Select lens type" options={lensTypes.map(value => ({ value, label: value }))} />
                <Field label="Brand" required {...f('brand')} value={v.brand} onChange={set('brand')} />
                <Field label="Manufacturer" {...f('manufacturer')} value={v.manufacturer} onChange={set('manufacturer')} />
                <Field label="Lens Material" {...f('material')} value={v.material} onChange={set('material')} />
                <Field label="Lens Coating" {...f('coating')} value={v.coating} onChange={set('coating')} />
                <div className="md:col-span-2"><Area label="Lens Specification" {...f('specification')} value={v.specification} onChange={value => setV(old => ({ ...old, specification: value }))} /></div>
                <div className="md:col-span-2"><Area label="Description" {...f('description')} value={v.description} onChange={value => setV(old => ({ ...old, description: value }))} /></div>
            </FormCard>
            <FormCard title="Price and availability">
                <Field label="Actual Price (₹)" required inputMode="decimal" {...f('actual')} value={v.actual} onChange={set('actual')} />
                <Field label="Offer Price (₹)" required inputMode="decimal" {...f('offer')} value={v.offer} onChange={set('offer')} helper="Must not exceed the actual price." />
                <Field label="Available Quantity" required inputMode="numeric" {...f('quantity')} value={v.quantity} onChange={set('quantity')} />
                <Picker label="Prescription Required" required {...f('requiresPrescription')} value={v.requiresPrescription} onChange={value => setV(old => ({ ...old, requiresPrescription: value }))} empty="Select" options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
            </FormCard>
            <FormCard title="Image"><div className="md:col-span-2"><UploadField kind="lensImage" file={image} error={validation.errors.lensImage} existing={!!record?.has_image} busy={action.busy}
                onPending={setChecking} onPreview={record?.has_image ? () => void existing() : undefined} select={(file, error) => { setImage(file); validation.setField('lensImage', error); }} /></div></FormCard>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <Button variant="neutral" onClick={close} className="w-full sm:w-auto">Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy || checking} icon={<FiCheckCircle className="h-4 w-4" />} className="w-full sm:w-auto">{action.busy ? 'Saving…' : record ? 'Save Changes' : 'Add Lens'}</Button>
            </div>
        </form>
        {preview && <Preview blob={preview} title="Lens image" close={() => setPreview(undefined)} />}
    </FormPage>;
}

/* ------------------------------------------------------------------ orders */
function OrderTab({ role, scope }: { role: Account; scope: 'open' | 'history' }) {
    const history = scope === 'history';
    const blank = { q: '', partner: '', type: 'All', status: 'All', from: '', to: '' };
    const [f, setF] = useState(blank);
    const [pageNo, setPageNo] = useState(1);
    const [detail, setDetail] = useState<number>();
    const set = (key: keyof typeof blank, value: string) => { setF(old => ({ ...old, [key]: value })); setPageNo(1); };
    const rangeError = f.from && f.to && f.from > f.to ? 'End date cannot be before the start date.' : undefined;
    const params = { q: f.q, partner: f.partner, type: f.type === 'All' ? '' : f.type, status: f.status === 'All' ? '' : f.status.toLowerCase().replace(/ /g, '_'), from: f.from, to: f.to, scope };
    const list = useCare<Paged<OpticalOrder>>(role, rangeError ? null : '/optical/orders' + query({ ...params, page: pageNo }), 15000);
    const partners = useCare<Paged<Partner>>(role, '/partners/optical');
    const action = useCareAction();
    async function exportFile(format: 'xlsx' | 'pdf') {
        const blob = await action.run(() => careBlob(role, '/optical/orders/export/' + format + query(params)));
        if (blob) downloadFile(blob, 'optical-orders.' + format);
    }
    const items = list.data?.items ?? [];
    const statusOptions = ['All', ...opticalStatuses.filter(s => history ? s === 'completed' || s === 'cancelled' : s !== 'completed' && s !== 'cancelled').map(human)];
    return <TabStack>
        <SectionHeader title={history ? 'Optical history' : 'Optical orders'} subtitle={history ? 'Completed and cancelled orders. Lens and price are shown as ordered; prescriptions are never exported.' : 'Orders that still need action.'}
            actions={history ? <><Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !!rangeError} onClick={() => void exportFile('xlsx')}>Excel</Button>
                <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !!rangeError} onClick={() => void exportFile('pdf')}>PDF</Button></> : undefined} />
        <Toolbar>
            <SearchField value={f.q} onChange={value => set('q', value)} placeholder="Search by ID, patient or lens..." />
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
                <select aria-label="Filter by partner" value={f.partner} onChange={e => set('partner', e.target.value)} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg sm:w-44">
                    <option value="">All partners</option>{partners.data?.items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
                <FilterSelect value={f.type} onChange={value => set('type', value)} options={['All', ...lensTypes]} label="Filter by lens type" allLabel="All lens types" />
                <FilterSelect value={f.status} onChange={value => set('status', value)} options={statusOptions} label="Filter by status" />
                <label className="flex items-center gap-1.5 text-xs text-fg-muted">From<input type="date" value={f.from} onChange={e => set('from', e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg" /></label>
                <label className="flex items-center gap-1.5 text-xs text-fg-muted">To<input type="date" value={f.to} onChange={e => set('to', e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg" /></label>
            </div>
        </Toolbar>
        <Notice error={rangeError || list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} />
        <DataTable head={['Order ID', 'User', 'Patient', 'Lens', 'Partner', 'Total', 'Status', 'Actions']} empty={!list.loading && !items.length}
            emptyTitle={history ? 'No optical history yet' : 'No open optical orders'} emptyHint={history ? 'Closed orders appear here.' : 'New orders from users appear here automatically.'}>
            {items.map(item => <Tr key={item.id}>
                <Td strong>{item.reference}</Td><Td>{item.user_name}</Td><Td>{item.patient_name}</Td><Td muted>{item.lens_name} × {item.quantity}</Td><Td muted>{item.partner_name}</Td>
                <Td>{rupees(item.total_amount)}</Td><Td><Badge value={item.status} /></Td>
                <Td><IconAction label={'View order ' + item.reference} icon={<FiEye className="h-4 w-4" />} onClick={() => setDetail(item.id)} /></Td>
            </Tr>)}
        </DataTable>
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {detail && <OrderDialog role={role} id={detail} close={() => setDetail(undefined)} changed={list.reload} />}
    </TabStack>;
}

function OrderDialog({ role, id, close, changed }: { role: Account; id: number; close: () => void; changed: () => void }) {
    const detail = useCare<OpticalOrder>(role, '/optical/orders/' + id);
    const action = useCareAction();
    const [file, setFile] = useState<Blob>();
    const o = detail.data;
    const next = o ? opticalTransitions[o.status as OpticalStatus] ?? [] : [];
    async function post(path: string, body: unknown, message: string) {
        const hit = await action.run(() => care(role, '/optical/orders/' + id + path, { method: 'POST', body }), message);
        if (hit !== undefined) { detail.reload(); changed(); }
    }
    async function open() {
        const blob = await action.run(() => careBlob(role, '/optical/orders/' + id + '/prescription'));
        if (blob) setFile(blob);
    }
    const rx = o?.prescription;
    const eye = (side: 'od' | 'os') => ['sph', 'cyl', 'axis', 'add'].map(key => rx?.[side]?.[key] || '—').join(' / ');
    return <Dialog title={o ? 'Order ' + o.reference : 'Order'} onClose={close}>
        <Notice error={detail.error || (action.notice?.error ? action.notice.text : undefined)} loading={detail.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {o && <div className="space-y-4">
            <Facts items={[['Status', human(o.status)], ['Patient', o.patient_name], ['User', o.user_name], ['Contact', o.contact], ['Partner', o.partner_name + ', ' + o.partner_city], ['Lens', o.lens_name], ['Lens type', o.lens_type], ['Brand', o.lens_brand],
                ['Specification', o.lens_specification], ['Quantity', o.quantity], ['Unit price', rupees(o.unit_price)], ['Total', rupees(o.total_amount)], ['Fulfilment', human(o.fulfilment)], ['Delivery address', o.address ? o.address + ' ' + o.pin : null],
                ['Prescription', o.prescription_status], ['Ordered', formatDate(o.created_at)]]} />
            {o.requires_prescription && <div className="space-y-2 rounded-lg border border-line p-3 text-sm">
                <h4 className="font-semibold">Prescription (as entered by the customer)</h4>
                {rx && <dl className="grid gap-1 text-xs"><div><dt className="inline text-fg-muted">OD — SPH / CYL / AXIS / ADD: </dt><dd className="inline">{eye('od')}</dd></div>
                    <div><dt className="inline text-fg-muted">OS — SPH / CYL / AXIS / ADD: </dt><dd className="inline">{eye('os')}</dd></div><div><dt className="inline text-fg-muted">PD: </dt><dd className="inline">{rx.pd || '—'}</dd></div></dl>}
                <div className="flex flex-wrap gap-2">{o.has_prescription_file && <Button variant="neutral" disabled={action.busy} onClick={() => void open()}>View prescription document</Button>}
                    {!o.rx_verified_at && o.status !== 'completed' && o.status !== 'cancelled' && <Button variant="primary" disabled={action.busy} onClick={() => void post('/verify-prescription', {}, 'Prescription verified.')}>Mark prescription verified</Button>}</div>
                <p className="text-xs text-fg-muted">ZoroCare does not interpret or recommend prescription values. Verify them against the document before processing.</p>
            </div>}
            {next.length > 0 && <div className="flex flex-wrap gap-2">{next.map(to => <Button key={to} variant={to === 'cancelled' ? 'danger' : 'primary'} disabled={action.busy || (to === 'processing' && o.requires_prescription && !o.rx_verified_at)}
                onClick={() => void post('/status', { status: to }, 'Order marked ' + human(to).toLowerCase() + '.')}>{to === 'cancelled' ? 'Cancel order' : to === 'ready' ? 'Mark ready for ' + (o.fulfilment === 'delivery' ? 'delivery' : 'collection') : 'Mark ' + human(to).toLowerCase()}</Button>)}</div>}
        </div>}
        <div className="mt-4 flex justify-end"><Button variant="neutral" onClick={close}>Close</Button></div>
        {file && <Preview blob={file} title="Prescription" close={() => setFile(undefined)} restricted />}
    </Dialog>;
}
