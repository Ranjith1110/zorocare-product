import { useEffect, useMemo, useState } from 'react';
import Button from '../../common/Button';
import ToggleSwitch from '../../common/ToggleSwitch';
import { DataTable, EmptyState, SearchField, Td, Tr } from '../../common/service-management/serviceUi';
import { care, query } from '../../care/careApi';
import { Notice } from '../../care/CareUi';
import { useCare, useCareAction } from '../../care/careHooks';
import { Status } from './shared';
import { inputClass } from './styles';
import type { Scope, ServiceRow } from '../types';

interface Data { items: ServiceRow[]; available: { id: number; name: string; kind: string; booking_type: string | null }[] }

export function ServicesTab({ scope }: { scope: Scope }) {
    const { role, clinic } = scope;
    const base = '/medical-centers/' + clinic.id;
    const [search, setSearch] = useState(''); const [term, setTerm] = useState(''); const [status, setStatus] = useState(''); const [kind, setKind] = useState('');
    const [choice, setChoice] = useState('');
    const action = useCareAction();
    useEffect(() => { const t = window.setTimeout(() => setTerm(search), 300); return () => window.clearTimeout(t); }, [search]);
    const filters = useMemo(() => query({ q: term, status, kind, rev: scope.rev }), [term, status, kind, scope.rev]);
    const list = useCare<Data>(role, base + '/services' + filters);
    async function call(method: 'POST' | 'DELETE', path: string, body: unknown, message: string) {
        const hit = await action.run(() => care(role, base + path, { method, body }), message);
        if (hit !== undefined) { setChoice(''); scope.bump(); }
    }
    const items = list.data?.items ?? [];
    return <div className="space-y-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
                <SearchField value={search} onChange={setSearch} placeholder="Search services…" />
                <select aria-label="Service status" className={inputClass} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active at this clinic</option><option value="inactive">Switched off</option></select>
                <select aria-label="Service category" className={inputClass} value={kind} onChange={e => setKind(e.target.value)}><option value="">All categories</option><option value="customized">Customized</option><option value="sponsored">Sponsored</option></select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Service to assign" className={inputClass} value={choice} onChange={e => setChoice(e.target.value)}><option value="">Select a service to assign</option>
                    {list.data?.available.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
                <Button variant="primary" disabled={!choice || action.busy} onClick={() => void call('POST', '/services', { packageId: Number(choice) }, 'Service assigned.')}>Assign Service</Button>
            </div>
        </div>
        <p className="text-xs text-fg-muted">Prices are set centrally in Health Checkups and are not changed here. Only services this clinic can deliver (clinic visit or home sample collection) are offered for assignment.</p>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading && !list.data} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {list.data && (items.length ? <DataTable head={['Service', 'Category', 'Actual / Offer Price', 'Booking Type', 'Availability at this clinic', 'Status', 'Actions']} minWidth={900}>
            {items.map(s => <Tr key={s.id}><Td strong>{s.name}<div className="text-xs font-normal text-fg-muted">{s.parameter_count} parameters</div></Td><Td muted>{s.kind === 'sponsored' ? 'Sponsored' : 'Customized'}</Td>
                <Td muted>{s.actual_price ? '₹' + s.actual_price : '—'} / {s.offer_price ? '₹' + s.offer_price : 'Sponsored'}</Td><Td muted>{s.booking_type_label ?? 'Clinic visit or home collection'}</Td>
                <Td><ToggleSwitch checked={s.clinic_active} disabled={action.busy} label={'Offer ' + s.name + ' at this clinic'} onChange={checked => void call('POST', '/services/' + s.id + '/status', { active: checked }, checked ? 'Service switched on.' : 'Service switched off.')} /></Td>
                <Td><Status value={s.package_active && s.clinic_active ? 'active' : 'inactive'} label={!s.package_active ? 'Package inactive' : s.clinic_active ? 'Active' : 'Switched off'} /></Td>
                <Td><Button variant="danger" disabled={action.busy} onClick={() => void call('DELETE', '/services/' + s.id, undefined, 'Service removed from this clinic.')}>Remove</Button></Td></Tr>)}
        </DataTable> : <EmptyState title="No services assigned" hint={term || status || kind ? 'No service matches these filters.' : 'Assign a health checkup package so patients can book it at this clinic.'} />)}
    </div>;
}
