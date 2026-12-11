import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FC } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { FiActivity, FiDownload, FiEdit2, FiEye, FiFileText, FiFilter, FiGrid, FiPlus, FiShield, FiTrendingUp, FiUploadCloud, FiXCircle, FiCheckCircle } from 'react-icons/fi';
import { BsBuilding } from 'react-icons/bs';
import Button from '../common/Button';
import { DataTable, EmptyState, IconAction, Panel, SearchField, Td, Tr } from '../common/service-management/serviceUi';
import { care, careBlob, downloadFile, mountingRole, query } from '../care/careApi';
import { Notice, Pages } from '../care/CareUi';
import { useCare, useCareAction } from '../care/careHooks';
import { RemovalDialog } from '../care/RemovalDialog';
import { clinicTypes } from '../../../../server/src/care/clinicRules';
import { BulkUpload } from './BulkUpload';
import { ActionsMenu, Avatar, StatCard, StatusPill } from './ClinicParts';
import { ClinicForm } from './ClinicForm';
import { ClinicView } from './ClinicView';
import { WorkspaceTabs } from './WorkspaceTabs';
import { location, tabs } from './types';
import type { Clinic, ClinicPage, Overview, TabKey } from './types';

const selectClass = 'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg';
const pct = (now: number, before: number) => before > 0 ? Math.round((now - before) / before * 100) : null;
const growth = (now: number, before: number) => {
    const change = pct(now, before);
    return change === null ? 'Comparison unavailable' : (change >= 0 ? '+' : '') + change + '% vs last month';
};

const MedicalCenters: FC = () => {
    const role = mountingRole(useLocation().pathname) === 'admin' ? 'admin' : 'superadmin';
    const [params, setParams] = useSearchParams();
    const selectedId = Number(params.get('clinic')) || null;
    const tabParam = params.get('tab');
    const tab: TabKey = tabs.some(item => item.key === tabParam) ? tabParam as TabKey : 'dashboard';
    const [rev, setRev] = useState(0);
    const bump = useCallback(() => setRev(n => n + 1), []);
    const [mode, setMode] = useState<'list' | 'form' | 'bulk'>('list');
    const [editing, setEditing] = useState<Clinic>();
    const [viewing, setViewing] = useState<number>();
    const [removing, setRemoving] = useState<Clinic>();
    const [search, setSearch] = useState('');
    const [term, setTerm] = useState('');
    const [filters, setFilters] = useState({ type: '', verification: '', status: '' });
    const [showFilters, setShowFilters] = useState(false);
    const [pageNo, setPageNo] = useState(1);
    const action = useCareAction();

    useEffect(() => { const timer = window.setTimeout(() => { setTerm(search); setPageNo(1); }, 300); return () => window.clearTimeout(timer); }, [search]);
    const listQuery = useMemo(() => query({ q: term, ...filters, page: pageNo }), [term, filters, pageNo]);
    const list = useCare<ClinicPage>(role, '/medical-centers' + listQuery + (listQuery ? '&' : '?') + 'rev=' + rev);
    const stats = useCare<Overview>(role, '/medical-centers/overview?rev=' + rev);
    const detail = useCare<Clinic>(role, selectedId ? '/medical-centers/' + selectedId + '?rev=' + rev : null);

    const select = useCallback((id: number | null, nextTab?: TabKey) => setParams(old => {
        const next = new URLSearchParams(old);
        if (id) next.set('clinic', String(id)); else { next.delete('clinic'); next.delete('tab'); }
        if (nextTab) next.set('tab', nextTab);
        return next;
    }, { replace: true }), [setParams]);
    const setTab = (key: TabKey) => setParams(old => { const next = new URLSearchParams(old); next.set('tab', key); return next; }, { replace: true });
    // A clinic that was deleted, archived or is outside the signed-in account's scope is no longer selectable.
    useEffect(() => { if (selectedId && detail.error && /not found/i.test(detail.error)) select(null); }, [selectedId, detail.error, select]);

    const clinic = detail.data && detail.data.id === selectedId ? detail.data : undefined;
    const items = list.data?.items ?? [];
    const filtered = Boolean(term || filters.type || filters.verification || filters.status);

    async function change(target: Clinic, verb: 'verify' | 'activate' | 'deactivate', message: string) {
        const hit = await action.run(() => care(role, '/medical-centers/' + target.id + '/status', { method: 'POST', body: { action: verb } }), message);
        if (hit !== undefined) bump();
    }
    async function exportList() {
        const blob = await action.run(() => careBlob(role, '/medical-centers/export' + listQuery));
        if (blob) downloadFile(blob, 'ZoroCare-medical-centers.xlsx');
    }
    const menu = (target: Clinic) => [
        { label: 'View Details', onSelect: () => setViewing(target.id) },
        { label: 'Verify', hidden: role !== 'superadmin' || !!target.verified_at || !target.registration, onSelect: () => void change(target, 'verify', 'Clinic verified.') },
        { label: target.active ? 'Deactivate' : 'Activate', onSelect: () => void change(target, target.active ? 'deactivate' : 'activate', target.active ? 'Clinic deactivated.' : 'Clinic activated.') },
        { label: 'Delete / Archive', danger: true, onSelect: () => setRemoving(target) },
    ];
    const stat = stats.data;
    const done = (message: string) => { void action.run(async () => undefined, message); bump(); };

    if (mode === 'form') return <ClinicForm role={role} record={editing} close={() => setMode('list')} saved={saved => {
        setMode('list'); setEditing(undefined); bump(); select(saved.id, editing ? tab : 'dashboard');
        void action.run(async () => undefined, editing ? 'Clinic details saved.' : 'Clinic onboarded and selected. It stays inactive until verified.');
    }} />;

    return <div className="w-full space-y-5 pb-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
                <h2 className="font-heading text-2xl font-bold leading-tight text-fg lg:text-[28px]">Clinic Management</h2>
                <p className="mt-1 text-[13px] font-medium text-fg-muted">Onboard and manage clinics, diagnostic centers and home sample collection services</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="neutral" icon={<FiUploadCloud className="h-4 w-4" />} onClick={() => setMode('bulk')} className="w-full sm:w-auto">Bulk Upload</Button>
                <Button data-tour="mc-onboard" variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => { setEditing(undefined); setMode('form'); }} className="w-full sm:w-auto">Onboard New Clinic</Button>
            </div>
        </div>

        <Notice error={action.notice?.error ? action.notice.text : undefined} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        <div data-tour="mc-kpis" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {stats.error ? <div className="col-span-full"><Notice error={stats.error} /></div> : <>
                <StatCard title="Total Clinics" value={stat ? stat.total_clinics : '…'} note="All onboarded clinics" icon={<BsBuilding className="h-5 w-5" />} tone="bg-purple-100 text-purple-600" />
                <StatCard title="Active Clinics" value={stat ? stat.active_clinics : '…'} note={stat ? (stat.total_clinics ? Math.round(stat.active_clinics / stat.total_clinics * 100) + '% of total clinics' : 'No clinics yet') : ''} icon={<FiShield className="h-5 w-5" />} tone="bg-emerald-50 text-emerald-600" />
                <StatCard title="Health Checkups (This Month)" value={stat ? stat.checkups_this_month : '…'} note={stat ? growth(stat.checkups_this_month, stat.checkups_last_month) : ''} icon={<FiActivity className="h-5 w-5" />} tone="bg-orange-50 text-orange-600" />
                <StatCard title="Reports Generated" value={stat ? stat.reports_generated : '…'} note={stat ? growth(stat.reports_this_month, stat.reports_last_month).replace('vs last month', 'this month vs last') : ''} icon={<FiFileText className="h-5 w-5" />} tone="bg-blue-50 text-blue-600" />
                <StatCard title="Checkups Completed" value={stat ? stat.checkups_completed : '…'} note={stat ? growth(stat.completed_this_month, stat.completed_last_month).replace('vs last month', 'this month vs last') : ''} icon={<FiTrendingUp className="h-5 w-5" />} tone="bg-purple-100 text-purple-600" />
            </>}
        </div>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
            <Panel className="min-w-0 p-4 xl:col-span-2"><div data-tour="mc-list">
                <div data-tour="mc-toolbar" className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-[16px] font-semibold text-fg">Clinics List</h3>
                    <div className="flex items-center gap-2">
                        <SearchField value={search} onChange={setSearch} placeholder="Search by clinic name, registration, contact, city…" className="sm:w-72" />
                        <Button variant="neutral" aria-expanded={showFilters} icon={<FiFilter className="h-4 w-4" />} onClick={() => setShowFilters(v => !v)}>Filter</Button>
                        <Button variant="neutral" aria-label="Export clinics to Excel" disabled={action.busy || !list.data?.total} onClick={() => void exportList()} icon={<FiDownload className="h-4 w-4" />}>{null}</Button>
                    </div>
                </div>
                {showFilters && <div className="mb-3 grid gap-2 rounded-lg border border-line bg-surface-2 p-3 sm:grid-cols-4">
                    <label className="text-xs font-medium text-fg-muted">Type<select className={selectClass} value={filters.type} onChange={e => { setFilters(f => ({ ...f, type: e.target.value })); setPageNo(1); }}>
                        <option value="">All types</option>{clinicTypes.map(t => <option key={t}>{t}</option>)}</select></label>
                    <label className="text-xs font-medium text-fg-muted">Verification<select className={selectClass} value={filters.verification} onChange={e => { setFilters(f => ({ ...f, verification: e.target.value })); setPageNo(1); }}>
                        <option value="">All</option><option value="verified">Verified</option><option value="pending">Pending verification</option></select></label>
                    <label className="text-xs font-medium text-fg-muted">Status<select className={selectClass} value={filters.status} onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPageNo(1); }}>
                        <option value="">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
                    <div className="flex items-end"><Button variant="neutral" className="w-full" disabled={!filtered} onClick={() => { setFilters({ type: '', verification: '', status: '' }); setSearch(''); setTerm(''); setPageNo(1); }}>Clear</Button></div>
                </div>}
                <Notice error={list.error} loading={list.loading && !list.data} />
                {list.data && (items.length ? <DataTable head={['Clinic Name', 'Type', 'Contact Person', 'Location', 'Status', 'Actions']} minWidth={760}>
                    {items.map((item, index) => <Tr key={item.id}>
                        <Td strong><button type="button" onClick={() => select(item.id, tab)} aria-pressed={item.id === selectedId}
                            className={'flex max-w-full items-center gap-3 text-left font-semibold hover:underline ' + (item.id === selectedId ? 'text-brand' : 'text-fg')}>
                            <Avatar role={role} clinic={item} /><span className="min-w-0 break-words">{item.name}</span></button></Td>
                        <Td><span className="inline-block rounded-md bg-brand-soft px-2 py-1 text-[11px] font-semibold text-brand">{item.provider_type}</span></Td>
                        <Td><div className="font-semibold">{item.contact_person || '—'}</div><div className="text-[11px] text-fg-muted">{item.mobile || ''}</div></Td>
                        <Td muted>{location(item)}</Td>
                        <Td><StatusPill clinic={item} /></Td>
                        <Td><div data-tour={index === 0 ? 'mc-row-actions' : undefined} className="flex items-center gap-1">
                            <IconAction label={'View ' + item.name} icon={<FiEye className="h-4 w-4" />} onClick={() => setViewing(item.id)} />
                            <IconAction label={'Edit ' + item.name} icon={<FiEdit2 className="h-4 w-4" />} onClick={() => void care<Clinic>(role, '/medical-centers/' + item.id).then(full => { setEditing(full); setMode('form'); })} />
                            <ActionsMenu label={'More actions for ' + item.name} items={menu(item)} /></div></Td>
                    </Tr>)}
                </DataTable> : <EmptyState title={filtered ? 'No medical centers match these filters.' : 'No medical centers have been onboarded yet.'}
                    hint={filtered ? 'Clear the search or filters to see every clinic.' : 'Onboard a clinic or upload an Excel file to get started.'} />)}
                {list.data && !items.length && !filtered && <div className="flex flex-wrap justify-center gap-2 pb-2">
                    <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => { setEditing(undefined); setMode('form'); }}>Onboard New Clinic</Button>
                    <Button variant="neutral" icon={<FiUploadCloud className="h-4 w-4" />} onClick={() => setMode('bulk')}>Bulk Upload</Button></div>}
                {list.data && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
                    <span>{list.data.total} clinic{list.data.total === 1 ? '' : 's'}</span><Pages page={pageNo} more={list.data.hasMore} go={setPageNo} /></div>}
            </div></Panel>

            <Panel className="min-w-0 p-4"><div data-tour="mc-quick">
                <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-fg">Clinic Overview</h3>
                    {clinic && <div className="flex items-center gap-1"><StatusPill clinic={clinic} /><ActionsMenu label="Clinic actions" items={menu(clinic)} /></div>}
                </div>
                {!selectedId && <EmptyState title="Select a clinic to manage its bookings, checkups, reports, employees, services and settings." />}
                {selectedId && !clinic && <Notice error={detail.error} loading={detail.loading} />}
                {clinic && <div className="space-y-4">
                    <div className="flex items-start gap-3"><Avatar role={role} clinic={clinic} size="lg" />
                        <div className="min-w-0"><h4 className="break-words text-[17px] font-semibold text-fg">{clinic.name}</h4>
                            <p className="break-all text-[13px] text-fg-muted">{clinic.email}</p><p className="text-[13px] text-fg-muted">{clinic.mobile}</p>
                            <p className="mt-1 text-[12px] text-fg-subtle">{clinic.provider_type} · {location(clinic)}</p></div></div>
                    {!clinic.verified_at && clinic.registration && <p className="rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                        Registration is not verified yet. A clinic must be verified before it can be activated and receive bookings.</p>}
                    <div><p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">Quick Actions</p>
                        <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
                            <Button variant="secondary" icon={<FiGrid className="h-4 w-4" />} onClick={() => setTab('dashboard')}>Dashboard</Button>
                            <Button variant="neutral" icon={<FiEdit2 className="h-4 w-4" />} onClick={() => { setEditing(clinic); setMode('form'); }}>Edit</Button>
                            {clinic.active
                                ? <Button variant="danger" icon={<FiXCircle className="h-4 w-4" />} disabled={action.busy} onClick={() => void change(clinic, 'deactivate', 'Clinic deactivated.')}>Deactivate</Button>
                                : <Button variant="primary" icon={<FiCheckCircle className="h-4 w-4" />} disabled={action.busy || (!clinic.verified_at && !!clinic.registration)} onClick={() => void change(clinic, 'activate', 'Clinic activated.')}>Activate</Button>}
                        </div>
                        {role === 'superadmin' && !clinic.verified_at && clinic.registration && <Button variant="primary" className="mt-2 w-full" disabled={action.busy} onClick={() => void change(clinic, 'verify', 'Clinic verified.')}>Verify Registration</Button>}
                    </div>
                </div>}
            </div></Panel>
        </div>

        <WorkspaceTabs role={role} clinic={clinic} selected={selectedId} tab={tab} setTab={setTab} rev={rev} bump={bump} error={selectedId && !clinic ? detail.error : undefined} />

        {mode === 'bulk' && <BulkUpload role={role} close={() => setMode('list')} imported={bump} />}
        {viewing && <ClinicView role={role} id={viewing} close={() => setViewing(undefined)} edit={() => {
            void care<Clinic>(role, '/medical-centers/' + viewing).then(full => { setViewing(undefined); setEditing(full); setMode('form'); });
        }} />}
        {removing && <RemovalDialog role={role} path={'/medical-centers/' + removing.id} noun="medical center" onClose={() => setRemoving(undefined)}
            onDone={message => { if (removing.id === selectedId) select(null); setRemoving(undefined); done(message); }} />}
    </div>;
};

export default MedicalCenters;
