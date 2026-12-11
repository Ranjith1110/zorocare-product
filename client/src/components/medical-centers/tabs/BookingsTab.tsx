import { useEffect, useMemo, useState } from 'react';
import { FiEye, FiFilter } from 'react-icons/fi';
import Button from '../../common/Button';
import { DataTable, EmptyState, IconAction, SearchField, Td, Tr } from '../../common/service-management/serviceUi';
import { care, formatDate, query } from '../../care/careApi';
import { Dialog, Facts, Notice, Pages } from '../../care/CareUi';
import { useCare, useCareAction } from '../../care/careHooks';
import { Chips, Status } from './shared';
import { inputClass } from './styles';
import { day } from '../types';
import type { BookingRow, Scope, ServiceRow } from '../types';

type View = 'all' | 'upcoming' | 'pending' | 'confirmed' | 'completed' | 'cancelled';
const chips: { value: View; label: string }[] = [{ value: 'all', label: 'All Bookings' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }];

export function BookingsTab({ scope }: { scope: Scope }) {
    const { role, clinic } = scope;
    const base = '/medical-centers/' + clinic.id;
    const [view, setView] = useState<View>('all');
    const [search, setSearch] = useState(''); const [term, setTerm] = useState('');
    const [from, setFrom] = useState(''); const [to, setTo] = useState('');
    const [packageId, setPackageId] = useState(''); const [bookingType, setBookingType] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [pageNo, setPageNo] = useState(1);
    const [open, setOpen] = useState<number>();
    const action = useCareAction();
    useEffect(() => { const t = window.setTimeout(() => { setTerm(search); setPageNo(1); }, 300); return () => window.clearTimeout(t); }, [search]);
    const filters = useMemo(() => query({ view, q: term, from, to, packageId, bookingType, page: pageNo, rev: scope.rev }), [view, term, from, to, packageId, bookingType, pageNo, scope.rev]);
    const list = useCare<{ items: BookingRow[]; hasMore: boolean; total: number }>(role, base + '/bookings' + filters);
    const services = useCare<{ items: ServiceRow[] }>(role, showFilters ? base + '/services' : null);
    const reset = (fn: () => void) => { fn(); setPageNo(1); };
    const items = list.data?.items ?? [];
    const dateIssue = from && to && from > to ? 'End date cannot be before the start date.' : undefined;
    async function move(row: BookingRow, status: 'confirmed' | 'cancelled' | 'completed') {
        const hit = await action.run(() => care(role, base + '/bookings/' + row.id + '/status', { method: 'POST', body: { status } }), 'Booking ' + status + '.');
        if (hit !== undefined) { scope.bump(); setOpen(undefined); }
    }
    return <div className="space-y-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <Chips label="Booking filter" value={view} options={chips} onChange={v => reset(() => setView(v))} />
            <div className="flex min-w-0 flex-wrap items-center gap-2">
                <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 text-[13px] text-fg-muted" role="group" aria-label="Appointment date range">
                    <input type="date" aria-label="From date" className={inputClass + " min-w-0 flex-1"} value={from} max={to || undefined} onChange={e => reset(() => setFrom(e.target.value))} />
                    <span aria-hidden="true">–</span>
                    <input type="date" aria-label="To date" className={inputClass + " min-w-0 flex-1"} value={to} min={from || undefined} onChange={e => reset(() => setTo(e.target.value))} /></div>
                <Button variant="neutral" aria-expanded={showFilters} icon={<FiFilter className="h-4 w-4" />} onClick={() => setShowFilters(v => !v)}>Filter</Button>
            </div>
        </div>
        {showFilters && <div className="grid gap-2 rounded-lg border border-line bg-surface-2 p-3 sm:grid-cols-4">
            <SearchField value={search} onChange={setSearch} placeholder="Booking ID or patient…" className="sm:w-full" />
            <select aria-label="Service" className={inputClass} value={packageId} onChange={e => reset(() => setPackageId(e.target.value))}><option value="">All services</option>
                {services.data?.items.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <select aria-label="Booking type" className={inputClass} value={bookingType} onChange={e => reset(() => setBookingType(e.target.value))}><option value="">All booking types</option>
                <option value="clinic_visit">Clinic visit</option><option value="home_collection">Home sample collection</option></select>
            <select aria-label="Status" className={inputClass} value={view} onChange={e => reset(() => setView(e.target.value as View))}>
                {['all', 'upcoming', 'pending', 'confirmed', 'completed', 'cancelled'].map(v => <option key={v} value={v}>{v === 'all' ? 'All statuses' : v[0].toUpperCase() + v.slice(1)}</option>)}</select>
        </div>}
        <Notice error={dateIssue || list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading && !list.data} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {list.data && (items.length ? <DataTable head={['Booking ID', 'Patient Name', 'Service', 'Booking Date', 'Status', 'Actions']} minWidth={720}>
            {items.map(b => <Tr key={b.id}><Td muted>{b.booking_code}</Td><Td strong>{b.patient_name}</Td><Td>{b.package_name}</Td><Td muted>{day(b.appointment_date)}, {b.appointment_slot}</Td>
                <Td><Status value={b.status} /></Td><Td><div className="flex items-center gap-1"><IconAction label={'View booking ' + b.booking_code} icon={<FiEye className="h-4 w-4" />} onClick={() => setOpen(b.id)} />
                    {b.status === 'pending' && <Button variant="primary" disabled={action.busy} onClick={() => void move(b, 'confirmed')}>Confirm</Button>}
                    {(b.status === 'pending' || b.status === 'confirmed') && <Button variant="danger" disabled={action.busy} onClick={() => void move(b, 'cancelled')}>Cancel</Button>}</div></Td></Tr>)}
        </DataTable> : <EmptyState title="No bookings found" hint={view !== 'all' || term || from || to || packageId || bookingType ? 'No booking matches these filters.' : 'Bookings made for this clinic through Health Checkups appear here automatically.'} />)}
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {open && <BookingDetail scope={scope} id={open} busy={action.busy} close={() => setOpen(undefined)} move={(row, s) => void move(row, s)} />}
    </div>;
}

function BookingDetail({ scope, id, busy, close, move }: { scope: Scope; id: number; busy: boolean; close: () => void; move: (row: BookingRow, status: 'confirmed' | 'cancelled' | 'completed') => void }) {
    const detail = useCare<BookingRow & { parameters: string[]; confirmed_at: string | null; completed_at: string | null; cancelled_at: string | null }>(scope.role, '/medical-centers/' + scope.clinic.id + '/bookings/' + id);
    const b = detail.data;
    return <Dialog title={b ? 'Booking ' + b.booking_code : 'Booking'} onClose={close}>
        <Notice error={detail.error} loading={detail.loading} />
        {b && <>
            <Facts items={[['Patient', b.patient_name], ['Service', b.package_name], ['Booking type', b.booking_type_label], ['Appointment', day(b.appointment_date) + ', ' + b.appointment_slot], ['Status', <Status key="s" value={b.status} />],
                ['Booked on', formatDate(b.created_at)], ['Checkup', b.checkup_reference ? b.checkup_reference + ' (' + b.checkup_status + ')' : null], ['Parameters', b.parameters?.join(', ')],
                ['Home address', b.address ? b.address + (b.pin ? ' – ' + b.pin : '') : null], ['Confirmed', b.confirmed_at ? formatDate(b.confirmed_at) : null], ['Completed', b.completed_at ? formatDate(b.completed_at) : null], ['Cancelled', b.cancelled_at ? formatDate(b.cancelled_at) : null]]} />
            <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button variant="neutral" onClick={close}>Close</Button>
                {b.status === 'pending' && <Button variant="primary" disabled={busy} onClick={() => move(b, 'confirmed')}>Confirm booking</Button>}
                {b.status === 'confirmed' && <Button variant="primary" disabled={busy} onClick={() => move(b, 'completed')}>Mark completed</Button>}
                {(b.status === 'pending' || b.status === 'confirmed') && <Button variant="danger" disabled={busy} onClick={() => move(b, 'cancelled')}>Cancel booking</Button>}
            </div>
            <p className="mt-2 text-xs text-fg-muted">Rescheduling is not supported by the booking lifecycle; cancel and ask the patient to book a new slot.</p>
        </>}
    </Dialog>;
}
