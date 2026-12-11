import { useRef, useState } from 'react';
import { FiDownload, FiUploadCloud } from 'react-icons/fi';
import Button from '../common/Button';
import { StatusBadge } from '../common/service-management/serviceUi';
import { care, careBlob, downloadFile, encodeFile } from '../care/careApi';
import { Dialog, Notice, Metrics } from '../care/CareUi';
import { useCareAction } from '../care/careHooks';
import { UploadField } from '../care/UploadField';
import { BULK_ERRORS_NAME, BULK_MAX_ROWS, BULK_TEMPLATE_NAME } from '../../../../server/src/care/clinicRules';
import { sizeLabel, uploadRules } from '../../../../server/src/care/uploadRules';

interface PreviewRow { row: number; name: string; type: string; contact: string; location: string; status: 'valid' | 'invalid' | 'duplicate'; errors: string[] }
interface Preview { fileName: string; summary: { total: number; valid: number; invalid: number; duplicates: number; ready: number }; rows: PreviewRow[] }
interface Result { id: number; total: number; imported: number; skipped: number; failed: number; errors: { row: number; name: string; status: string; errors: string[] }[] }

/** Download template, choose a file, review the server-side validation, confirm, then see the result. Preview never saves anything. */
export function BulkUpload({ role, close, imported }: { role: 'admin' | 'superadmin'; close: () => void; imported: () => void }) {
    const action = useCareAction();
    const [file, setFile] = useState<File>();
    const [fileError, setFileError] = useState<string>();
    const [checking, setChecking] = useState(false);
    const [preview, setPreview] = useState<Preview>();
    const [result, setResult] = useState<Result>();
    const [showAll, setShowAll] = useState(false);
    const requestKey = useRef<string>('');

    const encoded = async () => ({ name: file!.name, mime: file!.type, data: await encodeFile(file!, uploadRules.clinicImport.maxBytes) });
    async function template() {
        const blob = await action.run(() => careBlob(role, '/medical-centers/bulk/template'));
        if (blob) downloadFile(blob, BULK_TEMPLATE_NAME);
    }
    async function validate() {
        if (!file) return;
        const data = await action.run(async () => care<Preview>(role, '/medical-centers/bulk/preview', { method: 'POST', body: { file: await encoded() } }));
        if (data) { setPreview(data); requestKey.current = crypto.randomUUID(); }
    }
    async function confirm() {
        if (!file || !preview) return;
        const data = await action.run(async () => care<Result>(role, '/medical-centers/bulk/import', { method: 'POST', body: { file: await encoded(), requestKey: requestKey.current } }));
        if (data) { setResult(data); imported(); }
    }
    async function errorReport() {
        if (!result) return;
        const blob = await action.run(() => careBlob(role, '/medical-centers/bulk/imports/' + result.id + '/errors'));
        if (blob) downloadFile(blob, BULK_ERRORS_NAME);
    }
    function reset(next?: File, error?: string) { setFile(next); setFileError(error); setPreview(undefined); setResult(undefined); }

    const rows = preview ? (showAll ? preview.rows : preview.rows.filter(row => row.status !== 'valid')) : [];
    return <Dialog title="Bulk Upload Clinics" onClose={close}>
        <div className="space-y-4 text-sm">
            {!result && <>
                <ol className="list-decimal space-y-1 pl-5 text-fg-muted">
                    <li>Download the Excel template and add one medical center per row on the “Clinic Data” sheet.</li>
                    <li>Upload the completed .xlsx file (maximum {sizeLabel('clinicImport')} and {BULK_MAX_ROWS.toLocaleString()} rows).</li>
                    <li>Review the validation results. Nothing is saved until you confirm the import.</li>
                </ol>
                <p className="text-xs text-fg-muted">Imported clinics stay inactive and unverified. Existing clinics are never changed. Documents and logos can be added afterwards by editing a clinic.</p>
                <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy} onClick={() => void template()}>Download Sample Excel</Button>
                <UploadField kind="clinicImport" required file={file} error={fileError} busy={action.busy} onPending={setChecking} select={(next, error) => reset(next, error)} />
                {file && !preview && <Button variant="primary" icon={<FiUploadCloud className="h-4 w-4" />} disabled={action.busy || checking} onClick={() => void validate()}>
                    {action.busy ? 'Validating…' : 'Validate File'}</Button>}
            </>}
            <Notice error={action.notice?.error ? action.notice.text : undefined} />
            {preview && !result && <div className="space-y-3">
                <Metrics items={[{ name: 'Total rows', value: preview.summary.total }, { name: 'Valid', value: preview.summary.valid }, { name: 'Invalid', value: preview.summary.invalid },
                    { name: 'Duplicates', value: preview.summary.duplicates }, { name: 'Ready to import', value: preview.summary.ready }]} />
                <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{showAll ? 'All rows' : 'Rows that need attention'}</h3>
                    <Button variant="neutral" onClick={() => setShowAll(v => !v)}>{showAll ? 'Show problems only' : 'Show all rows'}</Button></div>
                <div className="max-h-72 overflow-auto rounded-lg border border-line">
                    <table className="w-full min-w-[640px] text-left text-xs">
                        <thead className="sticky top-0 bg-surface-2"><tr>{['Row', 'Clinic', 'Type', 'Contact', 'Location', 'Status', 'Problems'].map(h => <th key={h} className="px-3 py-2 font-semibold text-fg-subtle">{h}</th>)}</tr></thead>
                        <tbody className="divide-y divide-line">{rows.map(row => <tr key={row.row}>
                            <td className="px-3 py-2">{row.row}</td><td className="px-3 py-2 font-medium">{row.name || '—'}</td><td className="px-3 py-2">{row.type || '—'}</td>
                            <td className="px-3 py-2">{row.contact || '—'}</td><td className="px-3 py-2">{row.location || '—'}</td>
                            <td className="px-3 py-2"><StatusBadge status={row.status === 'valid' ? 'Valid' : row.status === 'duplicate' ? 'Duplicate' : 'Invalid'} tone={row.status === 'valid' ? 'success' : row.status === 'duplicate' ? 'warning' : 'danger'} /></td>
                            <td className="px-3 py-2 text-danger">{row.errors.join(' ')}</td></tr>)}
                            {!rows.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-fg-muted">No problems found.</td></tr>}</tbody>
                    </table>
                </div>
                {preview.summary.ready === 0
                    ? <Notice error="No valid rows to import. Fix the problems in your file and upload it again." />
                    : preview.summary.ready < preview.summary.total && <Notice text={`Only the ${preview.summary.ready} valid row${preview.summary.ready === 1 ? '' : 's'} will be imported. The other ${preview.summary.total - preview.summary.ready} will be skipped and listed in a downloadable error report.`} />}
                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="neutral" onClick={() => reset()}>Choose another file</Button>
                    <Button variant="primary" disabled={action.busy || preview.summary.ready === 0} onClick={() => void confirm()}>
                        {action.busy ? 'Importing…' : `Import ${preview.summary.ready} clinic${preview.summary.ready === 1 ? '' : 's'}`}</Button>
                </div>
            </div>}
            {result && <div className="space-y-3">
                <Notice text={result.imported ? `${result.imported} clinic${result.imported === 1 ? '' : 's'} imported. They are inactive until verified.` : 'No clinics were imported.'} />
                <Metrics items={[{ name: 'Imported', value: result.imported }, { name: 'Skipped (duplicates)', value: result.skipped }, { name: 'Failed validation', value: result.failed }]} />
                <div className="flex flex-wrap justify-end gap-2">
                    {result.skipped + result.failed > 0 && <Button variant="neutral" icon={<FiDownload className="h-4 w-4" />} disabled={action.busy} onClick={() => void errorReport()}>Download Error Report</Button>}
                    <Button variant="primary" onClick={close}>Done</Button>
                </div>
            </div>}
        </div>
    </Dialog>;
}
