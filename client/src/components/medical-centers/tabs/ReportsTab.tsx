import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { FiDownload, FiPlus } from 'react-icons/fi';
import Button from '../../common/Button';
import { DataTable, EmptyState, SearchField, Td, Tr } from '../../common/service-management/serviceUi';
import { care, careBlob, downloadFile, encodeFile, formatDate, query } from '../../care/careApi';
import { Area, Dialog, Notice, Pages, Preview } from '../../care/CareUi';
import { useCare, useCareAction } from '../../care/careHooks';
import { useFormValidation } from '../../care/formValidation';
import { UploadField } from '../../care/UploadField';
import { uploadRules } from '../../../../../server/src/care/uploadRules';
import { Status } from './shared';
import { formatSize, inputClass } from './styles';
import type { CheckupRow, ReportRow, Scope } from '../types';

export function ReportsTab({ scope }: { scope: Scope }) {
    const { role, clinic } = scope;
    const base = '/medical-centers/' + clinic.id;
    const [status, setStatus] = useState(''); const [search, setSearch] = useState(''); const [term, setTerm] = useState('');
    const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [pageNo, setPageNo] = useState(1);
    const [upload, setUpload] = useState<{ checkupId?: number } | undefined>();
    const [preview, setPreview] = useState<{ blob: Blob; title: string }>();
    const action = useCareAction();
    useEffect(() => { const t = window.setTimeout(() => { setTerm(search); setPageNo(1); }, 300); return () => window.clearTimeout(t); }, [search]);
    const filters = useMemo(() => query({ status, q: term, from, to, page: pageNo, rev: scope.rev }), [status, term, from, to, pageNo, scope.rev]);
    const list = useCare<{ items: ReportRow[]; hasMore: boolean }>(role, base + '/reports' + filters);
    const items = list.data?.items ?? [];
    const open = async (r: ReportRow, download: boolean) => {
        const blob = await action.run(() => careBlob(role, base + '/reports/' + r.id + '/file' + (download ? '?download=1' : '')));
        if (!blob) return;
        if (download) downloadFile(blob, r.file_name); else setPreview({ blob, title: r.reference + ' v' + r.version });
    };
    async function call(method: 'POST' | 'DELETE', path: string, message: string) {
        const hit = await action.run(() => care(role, base + path, { method, body: method === 'POST' ? {} : undefined }), message);
        if (hit !== undefined) scope.bump();
    }
    async function exportRows() {
        const blob = await action.run(() => careBlob(role, base + '/reports/export' + query({ status, q: term, from, to })));
        if (blob) downloadFile(blob, 'ZoroCare-clinic-reports.xlsx');
    }
    return <div className="space-y-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <SearchField value={search} onChange={setSearch} placeholder="Search by patient, booking or report ID…" />
            <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Report status" className={inputClass} value={status} onChange={e => { setStatus(e.target.value); setPageNo(1); }}>
                    <option value="">All statuses</option><option value="draft">Draft</option><option value="released">Released</option><option value="superseded">Superseded</option></select>
                <input type="date" aria-label="Uploaded from" className={inputClass} value={from} max={to || undefined} onChange={e => { setFrom(e.target.value); setPageNo(1); }} />
                <input type="date" aria-label="Uploaded to" className={inputClass} value={to} min={from || undefined} onChange={e => { setTo(e.target.value); setPageNo(1); }} />
                <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy || !items.length} onClick={() => void exportRows()}>Export</Button>
                <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => setUpload({})}>Upload Report</Button>
            </div>
        </div>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading && !list.data} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {list.data && (items.length ? <DataTable head={['Report ID', 'Booking', 'Patient', 'Package', 'Uploaded', 'Status', 'Uploaded By', 'Actions']} minWidth={980}>
            {items.map(r => <Tr key={r.id}><Td muted>{r.reference} <span className="text-xs">v{r.version}</span></Td><Td muted>{r.booking_code}</Td><Td strong>{r.patient_name}</Td><Td>{r.package_name}</Td>
                <Td muted>{formatDate(r.uploaded_at)}<div className="text-xs">{r.file_name} · {formatSize(r.file_size)}</div></Td><Td><Status value={r.status} /></Td><Td muted>{r.uploaded_by ?? '—'}</Td>
                <Td><div className="flex flex-wrap gap-1"><Button variant="neutral" disabled={action.busy} onClick={() => void open(r, false)}>Preview</Button>
                    <Button variant="neutral" disabled={action.busy} onClick={() => void open(r, true)}>Download</Button>
                    {r.status === 'draft' && <><Button variant="primary" disabled={action.busy} onClick={() => void call('POST', '/reports/' + r.id + '/release', 'Report released to the patient.')}>Release</Button>
                        <Button variant="neutral" onClick={() => setUpload({ checkupId: r.checkup_id })}>Replace</Button>
                        <Button variant="danger" disabled={action.busy} onClick={() => void call('DELETE', '/reports/' + r.id, 'Draft discarded.')}>Discard</Button></>}
                    {r.status === 'released' && <Button variant="neutral" onClick={() => setUpload({ checkupId: r.checkup_id })}>Upload correction</Button>}</div></Td></Tr>)}
        </DataTable> : <EmptyState title="No reports found" hint={status || term || from || to ? 'No report matches these filters.' : 'Upload a report once a checkup is in progress or completed. Reports reach the patient only after you release them.'} />)}
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {upload && <UploadReport scope={scope} checkupId={upload.checkupId} close={() => setUpload(undefined)} saved={() => { setUpload(undefined); scope.bump(); }} />}
        {preview && <Preview blob={preview.blob} title={preview.title} close={() => setPreview(undefined)} restricted />}
    </div>;
}

function UploadReport({ scope, checkupId, close, saved }: { scope: Scope; checkupId?: number; close: () => void; saved: () => void }) {
    const base = '/medical-centers/' + scope.clinic.id;
    const progress = useCare<{ items: CheckupRow[] }>(scope.role, base + '/checkups?status=in_progress');
    const done = useCare<{ items: CheckupRow[] }>(scope.role, base + '/checkups?status=completed');
    const validation = useFormValidation(); const action = useCareAction();
    const [selected, setSelected] = useState(checkupId ? String(checkupId) : '');
    const [notes, setNotes] = useState(''); const [file, setFile] = useState<File>(); const [checking, setChecking] = useState(false);
    const options = [...(progress.data?.items ?? []), ...(done.data?.items ?? [])];
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking) return;
        if (!selected) { validation.report({ fields: {}, message: 'Select the checkup this report belongs to.' }); return; }
        if (!file) { validation.setField('clinicReport', 'Choose the report file.'); return; }
        if (validation.errors.clinicReport) return;
        const hit = await action.run(async () => care(scope.role, base + '/reports', { method: 'POST',
            body: { checkupId: Number(selected), notes, file: { name: file.name, mime: file.type, data: await encodeFile(file, uploadRules.clinicReport.maxBytes) } } }),
            undefined, validation.report);
        if (hit) saved();
    }
    return <Dialog title={checkupId ? 'Upload or replace report' : 'Upload Report'} onClose={close}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-3">
            <label className="grid gap-1 text-sm font-medium text-fg">Checkup <span className="sr-only">(required)</span>
                <select name="checkupId" className={inputClass} value={selected} disabled={!!checkupId} onChange={e => setSelected(e.target.value)}>
                    <option value="">Select a checkup</option>
                    {options.map(c => <option key={c.id} value={c.id}>{c.reference} · {c.patient_name} · {c.package_name} ({c.status_label})</option>)}
                    {checkupId && !options.some(c => c.id === checkupId) && <option value={checkupId}>Checkup #{checkupId}</option>}</select></label>
            {!options.length && !progress.loading && !done.loading && <p className="text-xs text-fg-muted">Reports can be uploaded for checkups that are in progress or completed.</p>}
            <UploadField kind="clinicReport" required file={file} error={validation.errors.clinicReport} busy={action.busy} onPending={setChecking} select={(next, error) => { setFile(next); validation.setField('clinicReport', error); }} />
            <Area label="Notes (optional)" name="notes" value={notes} onChange={setNotes} />
            <p className="text-xs text-fg-muted">The report is saved as a draft. The patient sees it only after you release it, and a released report can only be corrected by uploading a new version.</p>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex justify-end gap-2"><Button variant="neutral" onClick={close}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy || checking}>{action.busy ? 'Uploading…' : 'Save Draft'}</Button></div>
        </form>
    </Dialog>;
}
