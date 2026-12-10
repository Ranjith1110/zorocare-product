import { useState } from 'react';
import { FiDownload, FiEye } from 'react-icons/fi';
import Button from '../common/Button';
import { DataTable, FilterSelect, IconAction, SearchField, SectionHeader, TabStack, Td, Toolbar, Tr } from '../common/service-management/serviceUi';
import { requestStatuses, requestTransitions, statusLabel } from '../../../../server/src/care/partnerRules';
import type { RequestStatus } from '../../../../server/src/care/partnerRules';
import { care, careBlob, downloadFile, formatDate, query } from './careApi';
import type { Account, Paged } from './careApi';
import { Area, Badge, Dialog, Facts, Notice, Pages } from './CareUi';
import { useCare, useCareAction } from './careHooks';
import type { Partner, RequestService, ServiceRequest } from './partnerTypes';

const noun: Record<RequestService, string> = { ambulance: 'Ambulance', dental: 'Dental', eye: 'Eye care' };

export function ServiceRequests({ role, service, scope }: { role: Account; service: RequestService; scope: 'open' | 'history' }) {
    const history = scope === 'history';
    const blank = { q: '', partner: '', location: '', offering: '', status: 'All', from: '', to: '' };
    const [filters, setFilters] = useState(blank);
    const [pageNo, setPageNo] = useState(1);
    const [detail, setDetail] = useState<number>();
    const set = (key: keyof typeof blank, value: string) => { setFilters(old => ({ ...old, [key]: value })); setPageNo(1); };
    const rangeError = filters.from && filters.to && filters.from > filters.to ? 'End date cannot be before the start date.' : undefined;
    const params = { q: filters.q, partner: filters.partner, location: filters.location, offering: filters.offering, status: filters.status === 'All' ? '' : filters.status.toLowerCase().replace(' ', '_'), from: filters.from, to: filters.to, scope };
    const list = useCare<Paged<ServiceRequest>>(role, rangeError ? null : '/requests/' + service + query({ ...params, page: pageNo }), 15000);
    const partners = useCare<Paged<Partner>>(role, '/partners/' + service);
    const action = useCareAction();
    async function exportFile(format: 'xlsx' | 'pdf') {
        const blob = await action.run(() => careBlob(role, '/requests/' + service + '/export/' + format + query(params)));
        if (blob) downloadFile(blob, service + '-requests.' + format);
    }
    const items = list.data?.items ?? [];
    const statusOptions = ['All', ...requestStatuses.filter(s => service === 'ambulance' || (s !== 'assigned' && s !== 'in_progress')).filter(s => history ? ['completed', 'cancelled', 'rejected'].includes(s) : !['completed', 'cancelled', 'rejected'].includes(s)).map(statusLabel)];
    return <TabStack>
        <SectionHeader title={history ? noun[service] + ' history' : noun[service] + ' requests'} subtitle={history ? 'Completed, cancelled and rejected requests, with the partner as recorded at the time.' : 'Requests that still need action.'}
            actions={history ? <><Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !!rangeError} onClick={() => void exportFile('xlsx')}>Excel</Button>
                <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !!rangeError} onClick={() => void exportFile('pdf')}>PDF</Button></> : undefined} />
        <Toolbar>
            <SearchField value={filters.q} onChange={value => set('q', value)} placeholder="Search by ID, patient or user..." />
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
                <select aria-label="Filter by partner" value={filters.partner} onChange={e => set('partner', e.target.value)} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg sm:w-44">
                    <option value="">All partners</option>{partners.data?.items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
                <input aria-label="Filter by location" placeholder="Location or PIN" value={filters.location} onChange={e => set('location', e.target.value)} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg sm:w-36" />
                <FilterSelect value={filters.status} onChange={value => set('status', value)} options={statusOptions} label="Filter by status" />
                <label className="flex items-center gap-1.5 text-xs text-fg-muted">From<input type="date" value={filters.from} onChange={e => set('from', e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg" /></label>
                <label className="flex items-center gap-1.5 text-xs text-fg-muted">To<input type="date" value={filters.to} onChange={e => set('to', e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-2 text-sm text-fg" /></label>
            </div>
        </Toolbar>
        <Notice error={rangeError || list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading} />
        <DataTable head={['Request ID', 'User', 'Patient', 'Partner', service === 'ambulance' ? 'Pickup' : 'Appointment', 'Requested', 'Status', 'Actions']} empty={!list.loading && !items.length}
            emptyTitle={history ? 'No ' + noun[service].toLowerCase() + ' history yet' : 'No open ' + noun[service].toLowerCase() + ' requests'}
            emptyHint={history ? 'Closed requests appear here with their full record.' : 'New requests from users appear here automatically.'}>
            {items.map(item => <Tr key={item.id}>
                <Td strong>{item.reference}</Td><Td>{item.user_name}</Td><Td>{item.patient_name}</Td><Td muted>{item.partner_name ?? 'Unassigned'}</Td>
                <Td muted>{service === 'ambulance' ? (item.pickup_city ?? '') + ' ' + (item.pickup_pin ?? '') : formatDate(item.preferred_date) + (item.preferred_time ? ' · ' + item.preferred_time : '')}</Td>
                <Td muted>{formatDate(item.created_at)}</Td><Td><Badge value={item.status} /></Td>
                <Td><IconAction label={'View request ' + item.reference} icon={<FiEye className="h-4 w-4" />} onClick={() => setDetail(item.id)} /></Td>
            </Tr>)}
        </DataTable>
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {detail && <RequestDialog role={role} service={service} id={detail} close={() => setDetail(undefined)} changed={list.reload} />}
    </TabStack>;
}

function RequestDialog({ role, service, id, close, changed }: { role: Account; service: RequestService; id: number; close: () => void; changed: () => void }) {
    const detail = useCare<ServiceRequest>(role, '/requests/' + service + '/' + id);
    const status = detail.data?.status;
    const canAssign = status === 'pending' || (service === 'ambulance' && status === 'assigned');
    const eligible = useCare<{ items: { id: number; name: string; city: string; locality: string; mobile: string }[] }>(role, canAssign ? '/requests/' + service + '/' + id + '/eligible' : null);
    const action = useCareAction();
    const [partner, setPartner] = useState('');
    const [reason, setReason] = useState('');
    const [pendingStatus, setPendingStatus] = useState<RequestStatus>();
    const r = detail.data;
    const next = r ? requestTransitions[service][r.status as RequestStatus] ?? [] : [];
    async function assign() {
        const hit = await action.run(() => care(role, '/requests/' + service + '/' + id + '/assign', { method: 'POST', body: { partnerId: Number(partner) } }), 'Partner assigned.');
        if (hit !== undefined) { setPartner(''); detail.reload(); changed(); }
    }
    async function move(to: RequestStatus) {
        const needsReason = to === 'rejected' || to === 'cancelled';
        if (needsReason && pendingStatus !== to) { setPendingStatus(to); return; }
        const hit = await action.run(() => care(role, '/requests/' + service + '/' + id + '/status', { method: 'POST', body: { status: to, reason } }), 'Status updated to ' + statusLabel(to).toLowerCase() + '.');
        if (hit !== undefined) { setPendingStatus(undefined); setReason(''); detail.reload(); changed(); }
    }
    return <Dialog title={r ? 'Request ' + r.reference : 'Request'} onClose={close}>
        <Notice error={detail.error || (action.notice?.error ? action.notice.text : undefined)} loading={detail.loading} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {r && <div className="space-y-4">
            <Facts items={[['Status', statusLabel(r.status)], ['Patient', r.patient_name], ['User', r.user_name], ['Contact', r.contact],
                ...(service === 'ambulance' ? [['Pickup address', r.pickup_address], ['Pickup city / PIN', r.pickup_city + ' ' + r.pickup_pin], ['Destination', r.destination], ['Ambulance type', r.service_name]] as const
                    : [['Service', r.service_name], ['Preferred date', formatDate(r.preferred_date)], ['Preferred time', r.preferred_time]] as const),
                ['Partner', r.partner_name ?? 'Unassigned'], ['Partner contact', r.partner_mobile], ['Notes', r.notes], ['Reason', r.status_reason], ['Requested', formatDate(r.created_at)], ['Completed', formatDate(r.completed_at)]]} />
            {service !== 'ambulance' && <p className="rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-fg-muted">The date and time are the user's preference. The appointment is not guaranteed until the status is Confirmed.</p>}
            {canAssign && <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <label className="grid flex-1 gap-1 text-sm font-medium">Assign partner
                    <select value={partner} onChange={e => setPartner(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal">
                        <option value="">{eligible.loading ? 'Loading…' : eligible.data?.items.length ? 'Select an eligible partner' : 'No eligible partner'}</option>
                        {eligible.data?.items.filter(item => item.id !== r.partner_id).map(item => <option key={item.id} value={item.id}>{item.name} — {item.locality}, {item.city}</option>)}</select></label>
                <Button variant="primary" disabled={!partner || action.busy} onClick={() => void assign()}>{r.partner_id ? 'Reassign' : 'Assign'}</Button>
            </div>}
            {next.length > 0 && <div className="space-y-2">
                {pendingStatus && <Area label={'Reason for ' + statusLabel(pendingStatus).toLowerCase()} required value={reason} onChange={setReason} />}
                <div className="flex flex-wrap gap-2">{next.filter(to => !(service === 'ambulance' && to === 'assigned')).map(to => <Button key={to} variant={to === 'rejected' || to === 'cancelled' ? 'danger' : 'primary'} disabled={action.busy} onClick={() => void move(to)}>
                    {pendingStatus === to ? 'Confirm ' + statusLabel(to).toLowerCase() : to === 'rejected' ? 'Reject' : to === 'cancelled' ? 'Cancel request' : 'Mark ' + statusLabel(to).toLowerCase()}</Button>)}
                    {pendingStatus && <Button variant="neutral" onClick={() => { setPendingStatus(undefined); setReason(''); }}>Back</Button>}</div>
            </div>}
            {!!r.log?.length && <div><h4 className="mb-1.5 text-sm font-semibold">Status history</h4><ol className="space-y-1 text-xs text-fg-muted">{r.log.map((entry, index) =>
                <li key={index}>{formatDate(entry.at)} · {statusLabel(entry.to)}{entry.note ? ' — ' + entry.note : ''} <span className="text-fg-subtle">({entry.actor})</span></li>)}</ol></div>}
        </div>}
        <div className="mt-4 flex justify-end"><Button variant="neutral" onClick={close}>Close</Button></div>
    </Dialog>;
}
