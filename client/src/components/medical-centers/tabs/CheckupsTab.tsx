import { useEffect, useMemo, useState } from 'react';
import Button from '../../common/Button';
import { DataTable, EmptyState, SearchField, Td, Tr } from '../../common/service-management/serviceUi';
import { care, query } from '../../care/careApi';
import { Notice, Pages } from '../../care/CareUi';
import { useCare, useCareAction } from '../../care/careHooks';
import { checkupLabels, checkupStatuses, checkupTransitions } from '../../../../../server/src/care/clinicRules';
import { Status } from './shared';
import { inputClass } from './styles';
import { day } from '../types';
import type { CheckupRow, Employee, Scope } from '../types';

const next: Record<string, string> = { sample_collected: 'Mark sample collected', in_progress: 'Start checkup', completed: 'Mark completed' };

export function CheckupsTab({ scope }: { scope: Scope }) {
    const { role, clinic } = scope;
    const base = '/medical-centers/' + clinic.id;
    const [status, setStatus] = useState(''); const [search, setSearch] = useState(''); const [term, setTerm] = useState(''); const [pageNo, setPageNo] = useState(1);
    const [employee, setEmployee] = useState('');
    const action = useCareAction();
    useEffect(() => { const t = window.setTimeout(() => { setTerm(search); setPageNo(1); }, 300); return () => window.clearTimeout(t); }, [search]);
    const filters = useMemo(() => query({ status, q: term, page: pageNo, rev: scope.rev }), [status, term, pageNo, scope.rev]);
    const list = useCare<{ items: CheckupRow[]; hasMore: boolean }>(role, base + '/checkups' + filters);
    const staff = useCare<{ items: Employee[] }>(role, base + '/employees?status=active&rev=' + scope.rev);
    async function move(row: CheckupRow, to: string) {
        const hit = await action.run(() => care(role, base + '/checkups/' + row.id + '/status', { method: 'POST', body: { status: to, employeeId: employee || undefined } }), 'Checkup updated.');
        if (hit !== undefined) scope.bump();
    }
    const items = list.data?.items ?? [];
    return <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <SearchField value={search} onChange={setSearch} placeholder="Search by patient, booking or checkup ID…" />
            <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Checkup status" className={inputClass} value={status} onChange={e => { setStatus(e.target.value); setPageNo(1); }}>
                    <option value="">All statuses</option>{checkupStatuses.map(s => <option key={s} value={s}>{checkupLabels[s]}</option>)}<option value="report_available">Report available</option></select>
                <select aria-label="Assign employee to the next step" className={inputClass} value={employee} onChange={e => setEmployee(e.target.value)}>
                    <option value="">No employee assigned</option>{staff.data?.items.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select>
            </div>
        </div>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading && !list.data} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {list.data && (items.length ? <DataTable head={['Checkup ID', 'Booking', 'Patient', 'Package', 'Parameters', 'Type', 'Scheduled', 'Employee', 'Status', 'Completed', 'Actions']} minWidth={1100}>
            {items.map(c => <Tr key={c.id}><Td muted>{c.reference}</Td><Td muted>{c.booking_code}</Td><Td strong>{c.patient_name}</Td><Td>{c.package_name}</Td><Td muted>{c.parameter_count}</Td><Td muted>{c.booking_type_label}</Td>
                <Td muted>{day(c.appointment_date)}, {c.appointment_slot}</Td><Td muted>{c.employee_name ?? '—'}</Td><Td><Status value={c.report_status === 'released' && c.status === 'completed' ? 'completed' : c.status} label={c.status_label} /></Td>
                <Td muted>{c.completed_at ? day(c.completed_at.slice(0, 10)) : '—'}</Td>
                <Td><div className="flex flex-wrap gap-1">{(checkupTransitions[c.booking_type as 'clinic_visit']?.[c.status as 'pending'] ?? []).map(to =>
                    <Button key={to} variant="secondary" disabled={action.busy} onClick={() => void move(c, to)}>{next[to]}</Button>)}
                    {c.status === 'pending' && <span className="text-xs text-fg-muted">Confirm the booking first</span>}</div></Td></Tr>)}
        </DataTable> : <EmptyState title="No checkups found" hint="A checkup is created automatically for every health checkup booking at this clinic." />)}
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
    </div>;
}
