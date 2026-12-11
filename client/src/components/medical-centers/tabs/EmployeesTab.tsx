import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { FiEdit2, FiEye, FiPlus } from 'react-icons/fi';
import Button from '../../common/Button';
import { DataTable, EmptyState, IconAction, SearchField, Td, Tr } from '../../common/service-management/serviceUi';
import { care, careBlob, encodeFile, query } from '../../care/careApi';
import { useAuthImage } from '../../care/authImageHooks';
import { Dialog, Facts, Field, Notice, Pages, Picker, Preview } from '../../care/CareUi';
import { useCare, useCareAction } from '../../care/careHooks';
import { useFormValidation } from '../../care/formValidation';
import { UploadField } from '../../care/UploadField';
import { designations, employeeFields, employeeStatuses, registrationRequiredFor } from '../../../../../server/src/care/clinicRules';
import { FieldError } from '../../../../../server/src/care/validationRules';
import { uploadRules } from '../../../../../server/src/care/uploadRules';
import { Status } from './shared';
import { inputClass } from './styles';
import { day, initials } from '../types';
import type { Employee, Scope, ServiceRow } from '../types';

function Face({ scope, e }: { scope: Scope; e: Employee }) {
    const src = useAuthImage(scope.role, e.has_image ? '/medical-centers/' + scope.clinic.id + '/employees/' + e.id + '/file/image' : null);
    return src ? <img src={src} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
        : <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{initials(e.name)}</span>;
}

export function EmployeesTab({ scope }: { scope: Scope }) {
    const { role, clinic } = scope;
    const base = '/medical-centers/' + clinic.id;
    const [search, setSearch] = useState(''); const [term, setTerm] = useState(''); const [status, setStatus] = useState(''); const [designation, setDesignation] = useState(''); const [pageNo, setPageNo] = useState(1);
    const [form, setForm] = useState<Employee | 'new'>(); const [view, setView] = useState<Employee>(); const [archiving, setArchiving] = useState<Employee>();
    const action = useCareAction();
    useEffect(() => { const t = window.setTimeout(() => { setTerm(search); setPageNo(1); }, 300); return () => window.clearTimeout(t); }, [search]);
    const filters = useMemo(() => query({ q: term, status, designation, page: pageNo, rev: scope.rev }), [term, status, designation, pageNo, scope.rev]);
    const list = useCare<{ items: Employee[]; hasMore: boolean }>(role, base + '/employees' + filters);
    const services = useCare<{ items: ServiceRow[] }>(role, base + '/services?rev=' + scope.rev);
    const items = list.data?.items ?? [];
    const names = new Map((services.data?.items ?? []).map(s => [s.id, s.name]));
    async function call(method: 'POST' | 'DELETE', path: string, body: unknown, message: string) {
        const hit = await action.run(() => care(role, base + path, { method, body }), message);
        if (hit !== undefined) scope.bump();
        return hit !== undefined;
    }
    return <div className="space-y-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2"><SearchField value={search} onChange={setSearch} placeholder="Search by name, employee ID or mobile…" />
                <select aria-label="Designation" className={inputClass} value={designation} onChange={e => { setDesignation(e.target.value); setPageNo(1); }}><option value="">All designations</option>{designations.map(d => <option key={d}>{d}</option>)}</select>
                <select aria-label="Employee status" className={inputClass} value={status} onChange={e => { setStatus(e.target.value); setPageNo(1); }}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
            <Button variant="primary" icon={<FiPlus className="h-4 w-4" />} onClick={() => setForm('new')}>Add Employee</Button>
        </div>
        <p className="text-xs text-fg-muted">Employee records are an operational directory only. They do not create logins or grant permissions.</p>
        <Notice error={list.error || (action.notice?.error ? action.notice.text : undefined)} loading={list.loading && !list.data} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        {list.data && (items.length ? <DataTable head={['Employee', 'Employee ID', 'Designation', 'Department', 'Mobile', 'Joined', 'Status', 'Actions']} minWidth={900}>
            {items.map(e => <Tr key={e.id}><Td strong><span className="flex items-center gap-2"><Face scope={scope} e={e} />{e.name}</span></Td><Td muted>{e.employee_code}</Td><Td>{e.designation}</Td><Td muted>{e.department || '—'}</Td><Td muted>{e.mobile}</Td>
                <Td muted>{e.joining_date ? day(e.joining_date) : '—'}</Td><Td><Status value={e.status} /></Td>
                <Td><div className="flex flex-wrap items-center gap-1"><IconAction label={'View ' + e.name} icon={<FiEye className="h-4 w-4" />} onClick={() => setView(e)} />
                    <IconAction label={'Edit ' + e.name} icon={<FiEdit2 className="h-4 w-4" />} onClick={() => setForm(e)} />
                    <Button variant="neutral" disabled={action.busy} onClick={() => void call('POST', '/employees/' + e.id + '/status', { status: e.status === 'active' ? 'inactive' : 'active' }, e.status === 'active' ? 'Employee deactivated.' : 'Employee activated.')}>{e.status === 'active' ? 'Deactivate' : 'Activate'}</Button>
                    <Button variant="danger" disabled={action.busy} onClick={() => setArchiving(e)}>Archive</Button></div></Td></Tr>)}
        </DataTable> : <EmptyState title="No employees found" hint={term || status || designation ? 'No employee matches these filters.' : 'Add the staff who work at this clinic.'} />)}
        {list.data && <Pages page={pageNo} more={list.data.hasMore} go={setPageNo} />}
        {form && <EmployeeForm scope={scope} record={form === 'new' ? undefined : form} services={services.data?.items.filter(s => s.clinic_active) ?? []} close={() => setForm(undefined)} saved={() => { setForm(undefined); scope.bump(); }} />}
        {view && <Dialog title={view.name} onClose={() => setView(undefined)}>
            <Facts items={[['Employee ID', view.employee_code], ['Designation', view.designation], ['Department', view.department], ['Mobile', view.mobile], ['Email', view.email], ['Joining date', view.joining_date ? day(view.joining_date) : null],
                ['Status', view.status], ['Professional registration', view.registration], ['Assigned services', view.package_ids.map(id => names.get(id) ?? 'Service #' + id).join(', ')]]} />
            <div className="mt-4 flex justify-end gap-2"><Button variant="neutral" onClick={() => setView(undefined)}>Close</Button><Button variant="primary" onClick={() => { setForm(view); setView(undefined); }}>Edit</Button></div></Dialog>}
        {archiving && <Dialog title="Archive employee" onClose={() => setArchiving(undefined)}>
            <p className="text-sm text-fg">Archive <strong>{archiving.name}</strong>? They are removed from the active directory and can no longer be assigned to checkups. Past checkup records keep their name.</p>
            <div className="mt-4 flex justify-end gap-2"><Button variant="neutral" onClick={() => setArchiving(undefined)}>Cancel</Button>
                <Button variant="danger" disabled={action.busy} onClick={() => void call('DELETE', '/employees/' + archiving.id, undefined, 'Employee archived.').then(ok => { if (ok) setArchiving(undefined); })}>Archive employee</Button></div></Dialog>}
    </div>;
}

function EmployeeForm({ scope, record, services, close, saved }: { scope: Scope; record?: Employee; services: ServiceRow[]; close: () => void; saved: () => void }) {
    const base = '/medical-centers/' + scope.clinic.id + '/employees';
    const validation = useFormValidation(); const action = useCareAction();
    const [v, setV] = useState({ name: record?.name ?? '', employeeCode: record?.employee_code ?? '', designation: record?.designation ?? '', department: record?.department ?? '', mobile: record?.mobile ?? '',
        email: record?.email ?? '', joiningDate: record?.joining_date ?? '', status: record?.status ?? 'active', registration: record?.registration ?? '' });
    const [ids, setIds] = useState<number[]>(record?.package_ids ?? []);
    const [image, setImage] = useState<File>(); const [doc, setDoc] = useState<File>(); const [checking, setChecking] = useState(0); const [preview, setPreview] = useState<Blob>();
    const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV(o => ({ ...o, [k]: e.target.value }));
    const f = (name: string) => validation.field(name);
    const needsRegistration = registrationRequiredFor.includes(v.designation);
    const pending = (on: boolean) => setChecking(n => Math.max(0, n + (on ? 1 : -1)));
    async function submit(e: FormEvent) {
        e.preventDefault();
        if (checking) return;
        const body: Record<string, unknown> = { ...v, packageIds: ids };
        const ok = validation.check(() => {
            try { employeeFields(body); } catch (error) {
                if (error instanceof FieldError) for (const key of ['employeeImage', 'qualification']) if (validation.errors[key] && !error.fields[key]) error.fields[key] = validation.errors[key];
                throw error;
            }
        });
        if (!ok || validation.errors.employeeImage || validation.errors.qualification) return;
        const hit = await action.run(async () => {
            if (image) body.image = { name: image.name, mime: image.type, data: await encodeFile(image, uploadRules.employeeImage.maxBytes) };
            if (doc) body.document = { name: doc.name, mime: doc.type, data: await encodeFile(doc, uploadRules.qualification.maxBytes) };
            return care(scope.role, base + (record ? '/' + record.id : ''), { method: record ? 'PUT' : 'POST', body });
        }, undefined, validation.report);
        if (hit) saved();
    }
    async function existing(kind: 'image' | 'document') {
        if (!record) return;
        const blob = await action.run(() => careBlob(scope.role, base + '/' + record.id + '/file/' + kind));
        if (blob) setPreview(blob);
    }
    return <Dialog title={record ? 'Edit Employee' : 'Add Employee'} onClose={close}>
        <form noValidate onSubmit={e => void submit(e)} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Employee Name" required {...f('name')} value={v.name} maxLength={120} onChange={set('name')} />
                <Field label="Employee ID" required {...f('employeeCode')} value={v.employeeCode} maxLength={40} onChange={set('employeeCode')} />
                <Picker label="Designation" required {...f('designation')} value={v.designation} onChange={d => setV(o => ({ ...o, designation: d }))} empty="Select designation" options={designations.map(d => ({ value: d, label: d }))} />
                <Field label="Department" {...f('department')} value={v.department} maxLength={80} onChange={set('department')} />
                <Field label="Mobile Number" required inputMode="tel" {...f('mobile')} value={v.mobile} onChange={set('mobile')} />
                <Field label="Email" type="email" {...f('email')} value={v.email} onChange={set('email')} />
                <Field label="Joining Date" type="date" {...f('joiningDate')} value={v.joiningDate} onChange={set('joiningDate')} />
                <Picker label="Status" required {...f('status')} value={v.status} onChange={s => setV(o => ({ ...o, status: s as 'active' }))} options={employeeStatuses.map(s => ({ value: s, label: s === 'active' ? 'Active' : 'Inactive' }))} />
                {needsRegistration && <div className="sm:col-span-2"><Field label="Professional Registration Number" required {...f('registration')} value={v.registration} maxLength={60} onChange={set('registration')} /></div>}
            </div>
            <fieldset><legend className="text-sm font-medium text-fg">Assigned services</legend>
                {services.length ? <div className="mt-1.5 flex flex-wrap gap-2">{services.map(s => <label key={s.id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                    <input type="checkbox" checked={ids.includes(s.id)} onChange={e => setIds(o => e.target.checked ? [...o, s.id] : o.filter(i => i !== s.id))} />{s.name}</label>)}</div>
                    : <p className="mt-1 text-xs text-fg-muted">Assign services to this clinic first (Services tab).</p>}
                {validation.errors.packageIds && <p role="alert" className="mt-1 text-xs font-medium text-danger">{validation.errors.packageIds}</p>}</fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
                <UploadField kind="employeeImage" file={image} error={validation.errors.employeeImage} existing={!!record?.has_image} busy={action.busy} onPending={pending}
                    onPreview={record?.has_image ? () => void existing('image') : undefined} select={(file, error) => { setImage(file); validation.setField('employeeImage', error); }} />
                <UploadField kind="qualification" file={doc} error={validation.errors.qualification} existing={!!record?.has_document} busy={action.busy} onPending={pending}
                    onPreview={record?.has_document ? () => void existing('document') : undefined} select={(file, error) => { setDoc(file); validation.setField('qualification', error); }} />
            </div>
            <Notice error={validation.general || (action.notice?.error ? action.notice.text : undefined)} />
            <div className="flex justify-end gap-2"><Button variant="neutral" onClick={close}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={action.busy || checking > 0}>{action.busy ? 'Saving…' : record ? 'Save Changes' : 'Add Employee'}</Button></div>
        </form>
        {preview && <Preview blob={preview} title="Current file" close={() => setPreview(undefined)} restricted />}
    </Dialog>;
}
