import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import Button from '../common/Button';
import { DataTable, EmptyState, Td, Tr } from '../common/service-management/serviceUi';
import { FieldError, oneOf, phoneRule, pinRule } from '../../../../server/src/care/validationRules';
import { appointmentDate, appointmentSlots, istToday, maxBookingDays } from '../../../../server/src/care/healthRules';
import { addressRule, ambulanceTypes, nriCountries, nriRequestRules, internationalMobile, notesRule, opticalOrderRules, prescriptionFields, statusLabel } from '../../../../server/src/care/partnerRules';
import { care, encodeFile, formatDate, query } from './careApi';
import { uploadRules } from '../../../../server/src/care/uploadRules';
import { AuthImage } from './AuthImage';
import { rupees } from './authImageHooks';
import { Area, Badge, Dialog, Facts, Field, Notice, Picker, Preview } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import { human } from './display';
import { useFormValidation } from './formValidation';
import { inr, price } from './nriFormat';
import type { Dependent, Lens, NriPackage, NriRequest, OpticalOrder, Profile, PublicPartner, ServiceRequest } from './partnerTypes';
import { careBlob } from './careApi';
import { UploadField } from './UploadField';


type Tabs<T extends string> = { id: T; label: string }[];
function Shell<T extends string>({ title, label, tabs, tab, setTab, children }: { title: string; label: string; tabs: Tabs<T>; tab: T; setTab: (tab: T) => void; children: ReactNode }) {
    return <section className="space-y-4" aria-label={label}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="font-heading text-xl font-bold text-fg">{title}</h1>
            <div role="tablist" aria-label={title + ' sections'} className="flex gap-2">{tabs.map(item =>
                <Button key={item.id} variant={tab === item.id ? 'primary' : 'neutral'} role="tab" aria-selected={tab === item.id} onClick={() => setTab(item.id)}>{item.label}</Button>)}</div></div>
        {children}
    </section>;
}

const Summary = ({ rows }: { rows: [string, string | undefined | null][] }) => <dl className="grid gap-2 rounded-lg border border-line p-3 text-sm sm:grid-cols-2">
    {rows.map(([k, v]) => <div key={k}><dt className="text-xs text-fg-muted">{k}</dt><dd className="break-words font-medium">{v || '—'}</dd></div>)}</dl>;

type Options = { dependents: Dependent[]; profile: Profile };
const patientOptions = (o: Options) => o.dependents.map(item => ({ value: String(item.id), label: item.name + ' (' + item.relation + ')' }));

/* ============================================================ ambulance */
export function UserAmbulance() {
    const [tab, setTab] = useState<'request' | 'mine'>('request');
    return <Shell title="Ambulance" label="Ambulance request" tab={tab} setTab={setTab} tabs={[{ id: 'request', label: 'Request an ambulance' }, { id: 'mine', label: 'My requests' }]}>
        <div role="note" className="rounded-lg border border-red-500/40 bg-red-50 p-3 text-sm text-red-800 dark:text-red-200">
            <strong>In an emergency, call 112 (or your local emergency number) first.</strong> This form sends a request to verified ambulance partners. ZoroCare does not dispatch vehicles, track them or promise an arrival time.
        </div>
        {tab === 'request' ? <AmbulanceForm done={() => setTab('mine')} /> : <MyRequests service="ambulance" />}
    </Shell>;
}

function AmbulanceForm({ done }: { done: () => void }) {
    const options = useCare<Options>('user', '/ambulance/options');
    const validation = useFormValidation();
    const action = useCareAction();
    const [requestKey, setKey] = useState(() => crypto.randomUUID());
    const [v, setV] = useState({ dependentId: '', contact: '', ambulanceType: '', pickupAddress: '', pickupCity: '', pickupPin: '', destination: '', notes: '' });
    const [review, setReview] = useState(false);
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const pin = /^\d{6}$/.test(v.pickupPin) ? v.pickupPin : '';
    const partners = useCare<{ items: PublicPartner[] }>('user', pin ? '/ambulance/partners' + query({ pin, offering: v.ambulanceType }) : null);
    const o = options.data;
    const contact = v.contact || o?.profile.phone || '';
    function verify() {
        const errors: Record<string, string> = {};
        const attempt = (key: string, work: () => void) => { try { work(); } catch (error) { errors[key] = (error as Error).message; } };
        attempt('contact', () => phoneRule(contact)); attempt('ambulanceType', () => oneOf(ambulanceTypes, 'Ambulance type')(v.ambulanceType)); attempt('pickupAddress', () => addressRule(v.pickupAddress));
        attempt('pickupCity', () => { if (v.pickupCity.trim().length < 2) throw new Error('Enter the pickup city.'); }); attempt('pickupPin', () => pinRule(v.pickupPin)); attempt('notes', () => notesRule(v.notes));
        if (Object.keys(errors).length) throw new FieldError(errors);
    }
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!review) { if (validation.check(verify)) setReview(true); return; }
        const body = { ...v, contact, requestKey, dependentId: v.dependentId || null };
        const hit = await action.run(() => care<ServiceRequest>('user', '/ambulance/requests', { method: 'POST', body }), undefined, error => { setReview(false); validation.report(error); });
        if (hit) { setKey(crypto.randomUUID()); done(); }
    }
    return <form noValidate onSubmit={e => void submit(e)} className="space-y-4 rounded-xl border border-line bg-surface p-4">
        <Notice error={options.error} loading={options.loading} />
        {o && !review && <div className="grid gap-3 sm:grid-cols-2">
            <Picker label="Patient" value={v.dependentId} onChange={value => setV(old => ({ ...old, dependentId: value }))} empty={'Myself (' + o.profile.name + ')'} options={patientOptions(o)} />
            <Field label="Contact number" required inputMode="tel" {...validation.field('contact')} value={contact} onChange={set('contact')} />
            <Picker label="Ambulance type" required {...validation.field('ambulanceType')} value={v.ambulanceType} onChange={value => setV(old => ({ ...old, ambulanceType: value }))} empty="Select type" options={ambulanceTypes.map(value => ({ value, label: value }))} />
            <Field label="Pickup PIN code" required inputMode="numeric" maxLength={6} {...validation.field('pickupPin')} value={v.pickupPin} onChange={set('pickupPin')} />
            <div className="sm:col-span-2"><Area label="Pickup address" required {...validation.field('pickupAddress')} value={v.pickupAddress} onChange={value => setV(old => ({ ...old, pickupAddress: value }))} /></div>
            <Field label="Pickup city" required {...validation.field('pickupCity')} value={v.pickupCity} onChange={set('pickupCity')} />
            <Field label="Destination hospital (optional)" {...validation.field('destination')} value={v.destination} onChange={set('destination')} />
            <div className="sm:col-span-2"><Area label="Notes (optional)" {...validation.field('notes')} value={v.notes} onChange={value => setV(old => ({ ...old, notes: value }))} /></div>
        </div>}
        {o && !review && pin && <div className="text-sm"><h2 className="mb-1 font-semibold">Verified partners covering {pin}</h2>
            <Notice loading={partners.loading} error={partners.error} />
            {partners.data && !partners.data.items.length && <p className="text-fg-muted">No available partner currently covers this PIN code for the selected type. You can still submit; the request stays pending until a partner can take it.</p>}
            <ul className="mt-1 space-y-1">{partners.data?.items.map(item => <li key={item.id} className="rounded-lg border border-line px-3 py-1.5 text-xs">{item.name} · {item.locality}, {item.city} · {item.ambulance_types.join(', ')}</li>)}</ul></div>}
        {o && review && <Summary rows={[['Patient', v.dependentId ? o.dependents.find(x => String(x.id) === v.dependentId)?.name : o.profile.name], ['Contact', contact], ['Ambulance type', v.ambulanceType],
            ['Pickup', v.pickupAddress + ', ' + v.pickupCity + ' ' + v.pickupPin], ['Destination', v.destination], ['Notes', v.notes]]} />}
        <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
        {o && <div className="flex flex-wrap justify-end gap-2">
            {review && <Button variant="neutral" onClick={() => setReview(false)}>Edit details</Button>}
            <Button type="submit" disabled={action.busy}>{action.busy ? 'Sending…' : review ? 'Send request' : 'Review request'}</Button></div>}
    </form>;
}

/* ============================================================ clinics (dental, eye) */
const clinicText = { dental: { title: 'Dental Care', noun: 'dental clinic', emptyHint: 'Verified dental clinics appear here once they are onboarded.' },
    eye: { title: 'Eye Care', noun: 'eye clinic', emptyHint: 'Verified eye clinics appear here once they are onboarded.' } } as const;

export function UserClinics({ service }: { service: 'dental' | 'eye' }) {
    const t = clinicText[service];
    const [tab, setTab] = useState<'book' | 'mine'>('book');
    const [search, setSearch] = useState('');
    const [city, setCity] = useState('');
    const [selected, setSelected] = useState<PublicPartner>();
    const [done, setDone] = useState<ServiceRequest>();
    const list = useCare<{ items: PublicPartner[] }>('user', tab === 'book' ? '/' + service + '/partners' + query({ q: search, city }) : null);
    return <Shell title={t.title} label={t.title + ' appointments'} tab={tab} setTab={setTab} tabs={[{ id: 'book', label: 'Find a clinic' }, { id: 'mine', label: 'My requests' }]}>
        {tab === 'book' && <>
            <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-fg-muted">You request a preferred date and time. The clinic confirms it; nothing is guaranteed until the status is Confirmed.</p>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Search clinics" type="search" value={search} onChange={e => setSearch(e.target.value)} /><Field label="City" value={city} onChange={e => setCity(e.target.value)} /></div>
            <Notice error={list.error} loading={list.loading} />
            {!list.loading && !list.error && !list.data?.items.length && <EmptyState title={'No ' + t.noun + 's available'} hint={t.emptyHint} />}
            <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">{(list.data?.items ?? []).map(item => <article key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                {item.has_image && <AuthImage role="user" path={'/' + service + '/partners/' + item.id + '/image'} alt={item.name} className="h-32 w-full object-cover" />}
                <div className="flex flex-1 flex-col gap-2 p-4"><h2 className="text-[14px] font-semibold text-fg">{item.name}</h2>
                    <p className="text-xs text-fg-muted">{item.locality}, {item.city}, {item.state} {item.pin}{item.hours ? ' · ' + item.hours : ''}</p>
                    <p className="line-clamp-2 text-xs text-fg-muted">{item.services.join(', ')}</p>
                    <Button className="mt-auto" onClick={() => setSelected(item)}>Request appointment</Button></div></article>)}</div>
        </>}
        {tab === 'mine' && <MyRequests service={service} />}
        {selected && <ClinicRequestDialog service={service} clinic={selected} close={() => setSelected(undefined)} booked={request => { setSelected(undefined); setDone(request); setTab('mine'); }} />}
        {done && <Dialog title="Request sent" onClose={() => setDone(undefined)}><p className="text-sm">Your request <strong>{done.reference}</strong> was sent to {done.partner_name ?? 'the clinic'}. It is <strong>pending</strong> until the clinic confirms a time. Track it under My requests.</p>
            <Button className="mt-3" onClick={() => setDone(undefined)}>Done</Button></Dialog>}
    </Shell>;
}

function ClinicRequestDialog({ service, clinic, close, booked }: { service: 'dental' | 'eye'; clinic: PublicPartner; close: () => void; booked: (r: ServiceRequest) => void }) {
    const options = useCare<Options>('user', '/' + service + '/options');
    const validation = useFormValidation();
    const action = useCareAction();
    const [requestKey] = useState(() => crypto.randomUUID());
    const [v, setV] = useState({ dependentId: '', contact: '', serviceName: '', date: '', slot: '', notes: '' });
    const [review, setReview] = useState(false);
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const o = options.data;
    const contact = v.contact || o?.profile.phone || '';
    const max = new Date(Date.parse(istToday() + 'T00:00:00Z') + maxBookingDays * 86400000).toISOString().slice(0, 10);
    function verify() {
        const errors: Record<string, string> = {};
        const attempt = (key: string, work: () => void) => { try { work(); } catch (error) { errors[key] = (error as Error).message; } };
        attempt('contact', () => phoneRule(contact)); attempt('serviceName', () => oneOf(clinic.services, 'Service')(v.serviceName)); attempt('date', () => appointmentDate(v.date));
        attempt('slot', () => oneOf(appointmentSlots, 'Preferred time')(v.slot)); attempt('notes', () => notesRule(v.notes));
        if (Object.keys(errors).length) throw new FieldError(errors);
    }
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (!review) { if (validation.check(verify)) setReview(true); return; }
        const body = { ...v, contact, partnerId: clinic.id, requestKey, dependentId: v.dependentId || null };
        const hit = await action.run(() => care<ServiceRequest>('user', '/' + service + '/requests', { method: 'POST', body }), undefined, error => { setReview(false); validation.report(error); });
        if (hit) booked(hit);
    }
    return <Dialog title={clinic.name} onClose={close}>
        <Notice error={options.error} loading={options.loading} />
        {o && <form noValidate onSubmit={e => void submit(e)} className="space-y-4">
            {!review && <div className="grid gap-3 sm:grid-cols-2">
                <Picker label="Patient" value={v.dependentId} onChange={value => setV(old => ({ ...old, dependentId: value }))} empty={'Myself (' + o.profile.name + ')'} options={patientOptions(o)} />
                <Field label="Contact number" required inputMode="tel" {...validation.field('contact')} value={contact} onChange={set('contact')} />
                <Picker label="Service" required {...validation.field('serviceName')} value={v.serviceName} onChange={value => setV(old => ({ ...old, serviceName: value }))} empty="Select service" options={clinic.services.map(value => ({ value, label: value }))} />
                <Field label="Preferred date" required type="date" min={istToday()} max={max} {...validation.field('date')} value={v.date} onChange={set('date')} />
                <Picker label="Preferred time" required {...validation.field('slot')} value={v.slot} onChange={value => setV(old => ({ ...old, slot: value }))} empty="Select time" options={appointmentSlots.map(value => ({ value, label: value }))} />
                <div className="sm:col-span-2"><Area label="Notes (optional)" {...validation.field('notes')} value={v.notes} onChange={value => setV(old => ({ ...old, notes: value }))} /></div>
            </div>}
            {review && <><Summary rows={[['Clinic', clinic.name + ', ' + clinic.city], ['Patient', v.dependentId ? o.dependents.find(x => String(x.id) === v.dependentId)?.name : o.profile.name], ['Service', v.serviceName], ['Preferred', v.date + ' · ' + v.slot], ['Contact', contact]]} />
                <p className="text-xs text-fg-muted">This is your preference. The clinic will confirm or propose a change.</p></>}
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-wrap justify-end gap-2"><Button variant="neutral" onClick={review ? () => setReview(false) : close}>{review ? 'Edit details' : 'Cancel'}</Button>
                <Button type="submit" disabled={action.busy}>{action.busy ? 'Sending…' : review ? 'Send request' : 'Review request'}</Button></div>
        </form>}
    </Dialog>;
}

/* Ambulance, dental and eye share one "My requests" list. */
function MyRequests({ service }: { service: 'ambulance' | 'dental' | 'eye' }) {
    const [pageNo, setPageNo] = useState(1);
    const [detail, setDetail] = useState<ServiceRequest>();
    const list = useCare<{ items: ServiceRequest[]; hasMore: boolean }>('user', '/' + service + '/requests' + query({ page: pageNo }), 15000);
    const action = useCareAction();
    async function cancel(item: ServiceRequest) {
        const hit = await action.run(() => care('user', '/' + service + '/requests/' + item.id + '/cancel', { method: 'POST' }), 'Request cancelled.');
        if (hit) { setDetail(undefined); list.reload(); }
    }
    const items = list.data?.items ?? [];
    const cancellable = (item: ServiceRequest) => ['pending', 'assigned', 'confirmed'].includes(item.status);
    return <div className="space-y-3">
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        <DataTable head={['Request ID', 'Patient', service === 'ambulance' ? 'Pickup' : 'Clinic and service', 'Preferred', 'Requested', 'Status', 'Actions']} empty={!list.loading && !items.length}
            emptyTitle="No requests yet" emptyHint="Requests you send appear here with their status.">
            {items.map(item => <Tr key={item.id}><Td strong>{item.reference}</Td><Td>{item.patient_name}</Td>
                <Td muted>{service === 'ambulance' ? (item.pickup_city ?? '') + ' ' + (item.pickup_pin ?? '') : (item.partner_name ?? '') + ' · ' + item.service_name}</Td>
                <Td muted>{service === 'ambulance' ? '—' : formatDate(item.preferred_date) + ' ' + (item.preferred_time ?? '')}</Td><Td muted>{formatDate(item.created_at)}</Td><Td><Badge value={item.status} /></Td>
                <Td><div className="flex gap-2"><Button variant="neutral" onClick={() => setDetail(item)}>View</Button>
                    {cancellable(item) && <Button variant="neutral" disabled={action.busy} onClick={() => void cancel(item)}>Cancel</Button>}</div></Td></Tr>)}
        </DataTable>
        {list.data && (pageNo > 1 || list.data.hasMore) && <div className="flex justify-end gap-2"><Button variant="neutral" disabled={pageNo === 1} onClick={() => setPageNo(pageNo - 1)}>Previous</Button>
            <Button variant="neutral" disabled={!list.data.hasMore} onClick={() => setPageNo(pageNo + 1)}>Next</Button></div>}
        {detail && <Dialog title={'Request ' + detail.reference} onClose={() => setDetail(undefined)}>
            <Facts items={[['Status', statusLabel(detail.status)], ['Patient', detail.patient_name], ['Partner', detail.partner_name ?? 'Waiting for a partner'], ['Service', detail.service_name],
                ...(service === 'ambulance' ? [['Pickup', detail.pickup_address + ', ' + detail.pickup_city + ' ' + detail.pickup_pin], ['Destination', detail.destination]] as const : [['Preferred', formatDate(detail.preferred_date) + ' ' + (detail.preferred_time ?? '')]] as const),
                ['Notes', detail.notes], ['Reason', detail.status_reason], ['Requested', formatDate(detail.created_at)]]} />
            <div className="mt-4 flex justify-end gap-2"><Button variant="neutral" onClick={() => setDetail(undefined)}>Close</Button>
                {cancellable(detail) && <Button variant="danger" disabled={action.busy} onClick={() => void cancel(detail)}>Cancel request</Button>}</div></Dialog>}
    </div>;
}

/* ============================================================ optical */
export function UserOptical() {
    const [tab, setTab] = useState<'shop' | 'orders'>('shop');
    const [search, setSearch] = useState('');
    const [type, setType] = useState('');
    const [selected, setSelected] = useState<Lens>();
    const [done, setDone] = useState<OpticalOrder>();
    const options = useCare<{ lensTypes: string[] } & Options>('user', '/optical/options');
    const list = useCare<{ items: (Lens & { in_stock: boolean; quantity_available: number })[] }>('user', tab === 'shop' ? '/optical/lenses' + query({ q: search, type }) : null);
    return <Shell title="Optical" label="Optical orders" tab={tab} setTab={setTab} tabs={[{ id: 'shop', label: 'Browse lenses' }, { id: 'orders', label: 'My orders' }]}>
        {tab === 'shop' && <>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Search lenses" type="search" value={search} onChange={e => setSearch(e.target.value)} />
                <Picker label="Lens type" value={type} onChange={setType} empty="All types" options={(options.data?.lensTypes ?? []).map(value => ({ value, label: value }))} /></div>
            <Notice error={list.error} loading={list.loading} />
            {!list.loading && !list.error && !list.data?.items.length && <EmptyState title="No lenses available" hint="Lenses from verified optical partners appear here." />}
            <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">{(list.data?.items ?? []).map(item => <article key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                {item.has_image && <AuthImage role="user" path={'/optical/lenses/' + item.id + '/image'} alt={item.name} className="h-32 w-full object-cover" />}
                <div className="flex flex-1 flex-col gap-2 p-4"><h2 className="text-[14px] font-semibold text-fg">{item.name}</h2>
                    <p className="text-xs text-fg-muted">{item.lens_type} · {item.brand}{item.material ? ' · ' + item.material : ''}{item.coating ? ' · ' + item.coating : ''}</p>
                    <p className="text-xs text-fg-muted">{item.partner_name}, {item.partner_city}{item.requires_prescription ? ' · Prescription required' : ''}</p>
                    <p className="mt-auto text-sm"><strong>{rupees(item.offer_price)}</strong> <s className="text-fg-subtle">{rupees(item.actual_price)}</s></p>
                    <Button disabled={!item.in_stock} onClick={() => setSelected(item)}>{item.in_stock ? 'Order' : 'Out of stock'}</Button></div></article>)}</div>
        </>}
        {tab === 'orders' && <MyOrders />}
        {selected && options.data && <OrderDialog lens={selected} options={options.data} close={() => setSelected(undefined)} placed={order => { setSelected(undefined); setDone(order); setTab('orders'); }} />}
        {done && <Dialog title="Order placed" onClose={() => setDone(undefined)}><p className="text-sm">Your order <strong>{done.reference}</strong> for {done.lens_name} is <strong>pending</strong>. {done.requires_prescription ? 'The partner must verify your prescription before it is processed.' : ''}</p>
            <Button className="mt-3" onClick={() => setDone(undefined)}>Done</Button></Dialog>}
    </Shell>;
}

type EyeValues = { sph: string; cyl: string; axis: string; add: string };
const blankEye: EyeValues = { sph: '', cyl: '', axis: '', add: '' };

function OrderDialog({ lens, options, close, placed }: { lens: Lens & { quantity_available?: number }; options: Options; close: () => void; placed: (o: OpticalOrder) => void }) {
    const validation = useFormValidation();
    const action = useCareAction();
    const [requestKey] = useState(() => crypto.randomUUID());
    const [v, setV] = useState({ dependentId: '', contact: '', quantity: '1', fulfilment: 'collection', address: '', pin: '', pd: '' });
    const [od, setOd] = useState<EyeValues>(blankEye);
    const [os, setOs] = useState<EyeValues>(blankEye);
    const [mode, setMode] = useState<'values' | 'file'>('values');
    const [file, setFile] = useState<File>();
    const [checking, setChecking] = useState(false);
    const [review, setReview] = useState(false);
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const contact = v.contact || options.profile.phone || '';
    const rxNeeded = lens.requires_prescription;
    const rxBody = rxNeeded && mode === 'values' ? { od, os, pd: v.pd } : undefined;
    function verify() {
        const errors: Record<string, string> = {};
        const attempt = (key: string, work: () => void) => { try { work(); } catch (error) { if (error instanceof FieldError) Object.assign(errors, error.fields); else errors[key] = (error as Error).message; } };
        attempt('contact', () => phoneRule(contact)); attempt('quantity', () => opticalOrderRules.quantity(v.quantity)); attempt('fulfilment', () => opticalOrderRules.fulfilment(v.fulfilment));
        if (v.fulfilment === 'delivery') { attempt('address', () => addressRule(v.address)); attempt('pin', () => pinRule(v.pin)); }
        if (rxNeeded) {
            if (mode === 'file') { if (!file && !validation.errors.prescriptionFile) errors.prescriptionFile = 'Upload your prescription.'; }
            else attempt('prescription', () => { if (!prescriptionFields(rxBody)) throw new Error('Enter the values from your prescription.'); });
        }
        if (Object.keys(errors).length) throw new FieldError(errors);
    }
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking) return;
        if (!review) { if (validation.check(verify) && !validation.errors.prescriptionFile) setReview(true); return; }
        const body: Record<string, unknown> = { lensId: lens.id, quantity: Number(v.quantity), fulfilment: v.fulfilment, contact, requestKey, dependentId: v.dependentId || null,
            ...(v.fulfilment === 'delivery' ? { address: v.address, pin: v.pin } : {}) };
        const hit = await action.run(async () => {
            if (rxNeeded && mode === 'file' && file) body.prescriptionFile = { name: file.name, mime: file.type, data: await encodeFile(file, uploadRules.prescription.maxBytes) };
            else if (rxBody) body.prescription = rxBody;
            return care<OpticalOrder>('user', '/optical/orders', { method: 'POST', body });
        }, undefined, error => { setReview(false); validation.report(error); });
        if (hit) placed(hit);
    }
    const eyeInputs = (label: string, values: EyeValues, setter: (v: EyeValues) => void, key: 'od' | 'os') => <fieldset className="rounded-lg border border-line p-3"><legend className="px-1 text-xs font-semibold">{label}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{(['sph', 'cyl', 'axis', 'add'] as const).map(field => <Field key={field} label={field.toUpperCase()} inputMode="decimal" value={values[field]}
            error={validation.errors['prescription.' + key + '.' + field]} onChange={e => setter({ ...values, [field]: e.target.value })} />)}</div></fieldset>;
    return <Dialog title={lens.name} onClose={close}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-4">
            <p className="text-sm">{lens.partner_name}, {lens.partner_city} · <strong>{rupees(lens.offer_price)}</strong> each</p>
            {!review && <div className="grid gap-3 sm:grid-cols-2">
                <Picker label="Patient" value={v.dependentId} onChange={value => setV(old => ({ ...old, dependentId: value }))} empty={'Myself (' + options.profile.name + ')'} options={patientOptions(options)} />
                <Field label="Contact number" required inputMode="tel" {...validation.field('contact')} value={contact} onChange={set('contact')} />
                <Field label="Quantity" required inputMode="numeric" {...validation.field('quantity')} value={v.quantity} onChange={set('quantity')} helper={lens.quantity_available ? 'Up to ' + lens.quantity_available + ' available.' : undefined} />
                <Picker label="Collection or delivery" required {...validation.field('fulfilment')} value={v.fulfilment} onChange={value => setV(old => ({ ...old, fulfilment: value }))} options={[{ value: 'collection', label: 'Collect from the store' }, { value: 'delivery', label: 'Deliver to my address' }]} />
                {v.fulfilment === 'delivery' && <><div className="sm:col-span-2"><Area label="Delivery address" required {...validation.field('address')} value={v.address} onChange={value => setV(old => ({ ...old, address: value }))} /></div>
                    <Field label="PIN code" required inputMode="numeric" maxLength={6} {...validation.field('pin')} value={v.pin} onChange={set('pin')} /></>}
                {rxNeeded && <div className="space-y-3 sm:col-span-2">
                    <p className="text-sm font-medium">Prescription <span aria-hidden="true">*</span></p>
                    <p className="text-xs text-fg-muted">Enter the values exactly as written by your optometrist or eye doctor, or upload the document. ZoroCare does not calculate or suggest prescription values, and the store verifies them before processing.</p>
                    <div className="flex gap-2"><Button variant={mode === 'values' ? 'primary' : 'neutral'} onClick={() => setMode('values')}>Enter values</Button><Button variant={mode === 'file' ? 'primary' : 'neutral'} onClick={() => setMode('file')}>Upload document</Button></div>
                    {mode === 'values' ? <>{eyeInputs('Right eye (OD)', od, setOd, 'od')}{eyeInputs('Left eye (OS)', os, setOs, 'os')}
                        <Field label="PD (mm)" inputMode="decimal" {...validation.field('prescription.pd')} value={v.pd} onChange={set('pd')} />
                        {validation.errors.prescription && <p role="alert" className="text-xs font-medium text-danger">{validation.errors.prescription}</p>}</>
                        : <UploadField kind="prescription" required file={file} error={validation.errors.prescriptionFile} busy={action.busy} onPending={setChecking} select={(selected, error) => { setFile(selected); validation.setField('prescriptionFile', error); }} />}
                </div>}
            </div>}
            {review && <Summary rows={[['Lens', lens.name + ' × ' + v.quantity], ['Total', rupees((Number(lens.offer_price) * Number(v.quantity)).toFixed(2))], ['Patient', v.dependentId ? options.dependents.find(x => String(x.id) === v.dependentId)?.name : options.profile.name],
                ['Fulfilment', v.fulfilment === 'delivery' ? 'Delivery to ' + v.address + ' ' + v.pin : 'Collect from the store'], ['Prescription', !rxNeeded ? 'Not required' : mode === 'file' ? 'Document: ' + file?.name : 'Values entered']]} />}
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-wrap justify-end gap-2"><Button variant="neutral" onClick={review ? () => setReview(false) : close}>{review ? 'Edit details' : 'Cancel'}</Button>
                <Button type="submit" disabled={action.busy || checking}>{action.busy ? 'Ordering…' : review ? 'Place order' : 'Review order'}</Button></div>
        </form>
    </Dialog>;
}

function MyOrders() {
    const [pageNo, setPageNo] = useState(1);
    const [detail, setDetail] = useState<OpticalOrder>();
    const [file, setFile] = useState<Blob>();
    const list = useCare<{ items: OpticalOrder[]; hasMore: boolean }>('user', '/optical/orders' + query({ page: pageNo }), 15000);
    const action = useCareAction();
    async function cancel(item: OpticalOrder) {
        const hit = await action.run(() => care('user', '/optical/orders/' + item.id + '/cancel', { method: 'POST' }), 'Order cancelled.');
        if (hit) { setDetail(undefined); list.reload(); }
    }
    async function open(item: OpticalOrder) {
        const blob = await action.run(() => careBlob('user', '/optical/orders/' + item.id + '/prescription'));
        if (blob) setFile(blob);
    }
    const items = list.data?.items ?? [];
    const cancellable = (item: OpticalOrder) => item.status === 'pending' || item.status === 'confirmed';
    return <div className="space-y-3">
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        <DataTable head={['Order ID', 'Lens', 'Store', 'Total', 'Ordered', 'Status', 'Actions']} empty={!list.loading && !items.length} emptyTitle="No orders yet" emptyHint="Orders you place appear here with their status.">
            {items.map(item => <Tr key={item.id}><Td strong>{item.reference}</Td><Td>{item.lens_name} × {item.quantity}</Td><Td muted>{item.partner_name}</Td><Td>{rupees(item.total_amount)}</Td><Td muted>{formatDate(item.created_at)}</Td>
                <Td><Badge value={item.status} /></Td><Td><div className="flex gap-2"><Button variant="neutral" onClick={() => setDetail(item)}>View</Button>
                    {cancellable(item) && <Button variant="neutral" disabled={action.busy} onClick={() => void cancel(item)}>Cancel</Button>}</div></Td></Tr>)}
        </DataTable>
        {list.data && (pageNo > 1 || list.data.hasMore) && <div className="flex justify-end gap-2"><Button variant="neutral" disabled={pageNo === 1} onClick={() => setPageNo(pageNo - 1)}>Previous</Button>
            <Button variant="neutral" disabled={!list.data.hasMore} onClick={() => setPageNo(pageNo + 1)}>Next</Button></div>}
        {detail && <Dialog title={'Order ' + detail.reference} onClose={() => setDetail(undefined)}>
            <Facts items={[['Status', human(detail.status)], ['Lens', detail.lens_name + ' (' + detail.lens_type + ', ' + detail.lens_brand + ')'], ['Specification', detail.lens_specification], ['Quantity', detail.quantity], ['Unit price', rupees(detail.unit_price)], ['Total', rupees(detail.total_amount)],
                ['Store', detail.partner_name + ', ' + detail.partner_city], ['Fulfilment', human(detail.fulfilment)], ['Delivery address', detail.address ? detail.address + ' ' + detail.pin : null], ['Prescription', detail.prescription_status], ['Ordered', formatDate(detail.created_at)]]} />
            <div className="mt-4 flex flex-wrap justify-end gap-2">{detail.has_prescription_file && <Button variant="neutral" disabled={action.busy} onClick={() => void open(detail)}>View my prescription</Button>}
                <Button variant="neutral" onClick={() => setDetail(undefined)}>Close</Button>{cancellable(detail) && <Button variant="danger" disabled={action.busy} onClick={() => void cancel(detail)}>Cancel order</Button>}</div></Dialog>}
        {file && <Preview blob={file} title="Prescription" close={() => setFile(undefined)} restricted />}
    </div>;
}

/* ============================================================ NRI */
export function UserNri() {
    const [tab, setTab] = useState<'packages' | 'mine'>('packages');
    const [country, setCountry] = useState('');
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<NriPackage | 'general'>();
    const [done, setDone] = useState<NriRequest>();
    const list = useCare<{ items: NriPackage[] }>('user', tab === 'packages' ? '/nri/packages' + query({ q: search, country }) : null);
    return <Shell title="NRI Services" label="NRI services" tab={tab} setTab={setTab} tabs={[{ id: 'packages', label: 'Packages' }, { id: 'mine', label: 'My inquiries' }]}>
        {tab === 'packages' && <>
            <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-fg-muted">Prices are set by ZoroCare in each currency. No exchange rate is applied. Sending an inquiry does not buy anything; our team will contact you.</p>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><Field label="Search packages" type="search" value={search} onChange={e => setSearch(e.target.value)} />
                <Picker label="Country" value={country} onChange={setCountry} empty="All countries" options={nriCountries.map(item => ({ value: item.country, label: item.country }))} />
                <Button variant="neutral" onClick={() => setSelected('general')}>General inquiry</Button></div>
            <Notice error={list.error} loading={list.loading} />
            {!list.loading && !list.error && !list.data?.items.length && <EmptyState title="No packages available" hint="You can still send a general inquiry." />}
            <div className="grid grid-cols-1 gap-3 min-[560px]:grid-cols-2 xl:grid-cols-3">{(list.data?.items ?? []).map(item => <article key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                {item.has_image && <AuthImage role="user" path={'/nri/packages/' + item.id + '/image'} alt={item.name} className="h-32 w-full object-cover" />}
                <div className="flex flex-1 flex-col gap-2 p-4"><h2 className="text-[14px] font-semibold text-fg">{item.name}</h2>
                    <p className="text-xs text-fg-muted">{item.category} · {item.country}{item.smart_ring ? ' · Smart Ring included' : ''}</p>
                    <p className="line-clamp-3 text-xs text-fg-muted">{item.services.join(', ')}</p>
                    <p className="mt-auto text-sm"><strong>{price(item.currency, item.country_price)}</strong> <span className="text-fg-muted">· {inr(item.inr_price)}</span> <span className="text-xs text-fg-subtle">/ {item.duration.toLowerCase()}</span></p>
                    <Button onClick={() => setSelected(item)}>Send inquiry</Button></div></article>)}</div>
        </>}
        {tab === 'mine' && <MyInquiries />}
        {selected && <InquiryDialog pack={selected === 'general' ? undefined : selected} close={() => setSelected(undefined)} sent={request => { setSelected(undefined); setDone(request); setTab('mine'); }} />}
        {done && <Dialog title="Inquiry sent" onClose={() => setDone(undefined)}><p className="text-sm">Your inquiry <strong>{done.reference}</strong> was received. Our team will contact you by your preferred method. Track it under My inquiries.</p>
            <Button className="mt-3" onClick={() => setDone(undefined)}>Done</Button></Dialog>}
    </Shell>;
}

function InquiryDialog({ pack, close, sent }: { pack?: NriPackage; close: () => void; sent: (r: NriRequest) => void }) {
    const options = useCare<{ profile: Profile; countries: typeof nriCountries }>('user', '/nri/options');
    const validation = useFormValidation();
    const action = useCareAction();
    const [requestKey] = useState(() => crypto.randomUUID());
    const [v, setV] = useState({ customerName: '', country: pack?.country ?? '', mobile: '', email: '', contactMethod: 'whatsapp', requestedService: pack?.name ?? '', beneficiaryName: '', beneficiaryRelation: '', beneficiaryAge: '', serviceCity: '', servicePin: '', message: '' });
    const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV(old => ({ ...old, [key]: e.target.value }));
    const p = options.data?.profile;
    const merged = { ...v, customerName: v.customerName || p?.name || '', email: v.email || p?.email || '' };
    async function submit(e: FormEvent) {
        e.preventDefault();
        const body = { ...merged, packageId: pack?.id ?? null, requestKey };
        if (!validation.check(() => {
            const errors: Record<string, string> = {};
            for (const [key, rule] of Object.entries(nriRequestRules)) {
                if (key === 'packageId' || key === 'requestKey') continue;
                try { rule((body as Record<string, unknown>)[key]); } catch (error) { errors[key] = (error as Error).message; }
            }
            if (!errors.mobile) { try { internationalMobile(body.mobile, body.country); } catch (error) { errors.mobile = (error as Error).message; } }
            if (Object.keys(errors).length) throw new FieldError(errors);
        })) return;
        const hit = await action.run(() => care<NriRequest>('user', '/nri/requests', { method: 'POST', body }), undefined, validation.report);
        if (hit) sent(hit);
    }
    const f = (name: string) => validation.field(name);
    return <Dialog title={pack ? 'Inquire about ' + pack.name : 'General NRI inquiry'} onClose={close}>
        <Notice error={options.error} loading={options.loading} />
        {options.data && <form noValidate onSubmit={e => void submit(e)} className="space-y-4">
            {pack && <p className="text-sm">Quoted: <strong>{price(pack.currency, pack.country_price)}</strong> · {inr(pack.inr_price)} / {pack.duration.toLowerCase()}. This price is recorded with your inquiry.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Your name" required {...f('customerName')} value={merged.customerName} onChange={set('customerName')} />
                <Picker label="Country you live in" required {...f('country')} value={v.country} onChange={value => setV(old => ({ ...old, country: value }))} empty="Select country" options={nriCountries.map(item => ({ value: item.country, label: item.country }))} />
                <Field label="Mobile (with country code)" required inputMode="tel" placeholder="+1 415 555 0123" {...f('mobile')} value={v.mobile} onChange={set('mobile')} />
                <Field label="Email" type="email" required {...f('email')} value={merged.email} onChange={set('email')} />
                <Picker label="Preferred contact method" required {...f('contactMethod')} value={v.contactMethod} onChange={value => setV(old => ({ ...old, contactMethod: value }))} options={[{ value: 'whatsapp', label: 'WhatsApp' }, { value: 'call', label: 'Phone call' }, { value: 'email', label: 'Email' }]} />
                <Field label="Service you need" required {...f('requestedService')} value={v.requestedService} onChange={set('requestedService')} />
                <Field label="Beneficiary name" required {...f('beneficiaryName')} value={v.beneficiaryName} onChange={set('beneficiaryName')} />
                <Field label="Relationship" required {...f('beneficiaryRelation')} value={v.beneficiaryRelation} onChange={set('beneficiaryRelation')} />
                <Field label="Beneficiary age" inputMode="numeric" {...f('beneficiaryAge')} value={v.beneficiaryAge} onChange={set('beneficiaryAge')} />
                <Field label="City in India" required {...f('serviceCity')} value={v.serviceCity} onChange={set('serviceCity')} />
                <Field label="PIN code in India" required inputMode="numeric" maxLength={6} {...f('servicePin')} value={v.servicePin} onChange={set('servicePin')} />
                <div className="sm:col-span-2"><Area label="Message (optional)" {...f('message')} value={v.message} onChange={value => setV(old => ({ ...old, message: value }))} /></div>
            </div>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex flex-wrap justify-end gap-2"><Button variant="neutral" onClick={close}>Cancel</Button><Button type="submit" disabled={action.busy}>{action.busy ? 'Sending…' : 'Send inquiry'}</Button></div>
        </form>}
    </Dialog>;
}

function MyInquiries() {
    const [pageNo, setPageNo] = useState(1);
    const [detail, setDetail] = useState<number>();
    const list = useCare<{ items: NriRequest[]; hasMore: boolean }>('user', '/nri/requests' + query({ page: pageNo }), 15000);
    const open = useCare<NriRequest>('user', detail ? '/nri/requests/' + detail : null);
    const items = list.data?.items ?? [];
    const r = open.data;
    return <div className="space-y-3">
        <Notice error={list.error} loading={list.loading} />
        <DataTable head={['Inquiry ID', 'Package / service', 'Quoted price', 'Sent', 'Status', 'Actions']} empty={!list.loading && !items.length} emptyTitle="No inquiries yet" emptyHint="Inquiries you send appear here with their status.">
            {items.map(item => <Tr key={item.id}><Td strong>{item.reference}</Td><Td>{item.package_name ?? item.requested_service}</Td>
                <Td muted>{item.package_name ? price(item.package_currency, item.package_country_price) + ' · ' + inr(item.package_inr_price) : '—'}</Td><Td muted>{formatDate(item.created_at)}</Td>
                <Td><Badge value={item.lead_status} /></Td><Td><Button variant="neutral" onClick={() => setDetail(item.id)}>View</Button></Td></Tr>)}
        </DataTable>
        {list.data && (pageNo > 1 || list.data.hasMore) && <div className="flex justify-end gap-2"><Button variant="neutral" disabled={pageNo === 1} onClick={() => setPageNo(pageNo - 1)}>Previous</Button>
            <Button variant="neutral" disabled={!list.data.hasMore} onClick={() => setPageNo(pageNo + 1)}>Next</Button></div>}
        {detail && <Dialog title={r ? 'Inquiry ' + r.reference : 'Inquiry'} onClose={() => setDetail(undefined)}>
            <Notice error={open.error} loading={open.loading} />
            {r && <><Facts items={[['Status', human(r.lead_status)], ['Service status', r.lead_status === 'converted' ? human(r.service_status) : null], ['Package', r.package_name], ['Quoted price', r.package_name ? price(r.package_currency, r.package_country_price) + ' · ' + inr(r.package_inr_price) : null],
                ['Beneficiary', r.beneficiary_name + ' (' + r.beneficiary_relation + ')'], ['City', r.service_city + ' ' + r.service_pin], ['Service date', formatDate(r.service_date)], ['Sent', formatDate(r.created_at)]]} />
                {!!r.timeline?.length && <ol className="mt-3 space-y-1 text-xs text-fg-muted">{r.timeline.map((entry, index) => <li key={index}>{formatDate(entry.at)} · {entry.kind === 'created' ? 'Inquiry received' : human(entry.to ?? entry.kind)}</li>)}</ol>}</>}
            <div className="mt-4 flex justify-end"><Button variant="neutral" onClick={() => setDetail(undefined)}>Close</Button></div></Dialog>}
    </div>;
}
