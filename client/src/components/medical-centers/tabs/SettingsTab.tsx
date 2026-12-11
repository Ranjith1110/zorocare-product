import { useState } from 'react';
import Button from '../../common/Button';
import ToggleSwitch from '../../common/ToggleSwitch';
import { care } from '../../care/careApi';
import { Field, Notice } from '../../care/CareUi';
import { useCare, useCareAction } from '../../care/careHooks';
import { useFormValidation } from '../../care/formValidation';
import { weekdays } from '../../../../../server/src/care/clinicRules';
import { Status } from './shared';
import type { ClinicSettings, Scope } from '../types';

export function SettingsTab({ scope }: { scope: Scope }) {
    const path = '/medical-centers/' + scope.clinic.id + '/settings';
    const data = useCare<ClinicSettings>(scope.role, path + '?rev=' + scope.rev);
    const action = useCareAction();
    return <div className="space-y-3"><Notice error={data.error} loading={data.loading && !data.data} />
        {data.data && <SettingsForm key={JSON.stringify(data.data)} scope={scope} path={path} initial={data.data} action={action} />}</div>;
}

function Row({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
    return <div className="flex items-start justify-between gap-4 py-3"><div className="min-w-0"><p className="text-[14px] font-semibold text-fg">{title}</p><p className="text-xs text-fg-muted">{desc}</p></div><div className="shrink-0">{children}</div></div>;
}

function SettingsForm({ scope, path, initial, action }: { scope: Scope; path: string; initial: ClinicSettings; action: ReturnType<typeof useCareAction> }) {
    const c = scope.clinic;
    const validation = useFormValidation();
    const [days, setDays] = useState(initial.operatingDays);
    const [opening, setOpening] = useState(initial.openingTime); const [closing, setClosing] = useState(initial.closingTime);
    const [clinicVisit, setClinicVisit] = useState(initial.clinicVisit); const [home, setHome] = useState(initial.homeCollection);
    const [accepting, setAccepting] = useState(initial.acceptingBookings);
    const dirty = JSON.stringify([days, opening, closing, clinicVisit, home, accepting]) !== JSON.stringify([initial.operatingDays, initial.openingTime, initial.closingTime, initial.clinicVisit, initial.homeCollection, initial.acceptingBookings]);
    async function save() {
        const hit = await action.run(() => care<ClinicSettings>(scope.role, path, { method: 'PUT', body: { operatingDays: days, openingTime: opening, closingTime: closing, clinicVisit, homeCollection: home, acceptingBookings: accepting } }),
            'Settings saved.', validation.report);
        if (hit) scope.bump();
    }
    return <div className="max-w-3xl space-y-4">
        <section className="rounded-lg border border-line p-4"><h4 className="mb-2 text-[14px] font-semibold text-fg">General information</h4>
            <dl className="grid gap-3 text-[13px] sm:grid-cols-2">{[['Clinic', c.name], ['Type', c.provider_type], ['Registration number', c.registration], ['Contact', [c.contact_person, c.mobile].filter(Boolean).join(' · ')]].map(([k, v]) =>
                <div key={k}><dt className="text-xs text-fg-muted">{k}</dt><dd className="break-words text-fg">{v || '—'}</dd></div>)}</dl>
            <p className="mt-2 text-xs text-fg-muted">Profile details are changed with Edit above.</p></section>
        <section className="rounded-lg border border-line p-4"><h4 className="text-[14px] font-semibold text-fg">Verification and activation</h4>
            <div className="mt-2 flex flex-wrap gap-2 text-[13px]"><Status value={initial.verified ? 'completed' : 'pending'} label={initial.verified ? 'Verified' : 'Not verified'} /><Status value={initial.active ? 'active' : 'inactive'} label={initial.active ? 'Active' : 'Inactive'} /></div>
            <p className="mt-2 text-xs text-fg-muted">Verification (Super Admin) and activation are separate actions in the Clinic Overview and are not changed here.</p></section>
        <section className="rounded-lg border border-line px-4 divide-y divide-line">
            <Row title="Accepting New Bookings" desc="When off, patients cannot choose or be assigned this clinic for new bookings. Existing bookings are unaffected."><ToggleSwitch checked={accepting} disabled={action.busy} label="Accepting new bookings" onChange={setAccepting} /></Row>
            <Row title="Clinic visit available" desc="Allows in-person appointments. Cannot be turned off while clinic visit bookings are pending or confirmed."><ToggleSwitch checked={clinicVisit} disabled={action.busy} label="Clinic visit available" onChange={setClinicVisit} /></Row>
            <Row title="Home sample collection available" desc="Allows home-collection bookings. Cannot be turned off while home-collection services or open bookings exist."><ToggleSwitch checked={home} disabled={action.busy} label="Home sample collection available" onChange={setHome} /></Row>
        </section>
        <section className="rounded-lg border border-line p-4"><h4 className="mb-2 text-[14px] font-semibold text-fg">Operating days and hours</h4>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Operating days">{weekdays.map(d => <label key={d} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                <input type="checkbox" checked={days.includes(d)} onChange={e => setDays(old => weekdays.filter(x => x === d ? e.target.checked : old.includes(x)))} />{d}</label>)}</div>
            {validation.errors.operatingDays && <p role="alert" className="mt-1 text-xs font-medium text-danger">{validation.errors.operatingDays}</p>}
            <div className="mt-3 grid gap-3 sm:grid-cols-2"><Field label="Opening Time" type="time" name="openingTime" value={opening} onChange={e => setOpening(e.target.value)} error={validation.errors.openingTime} />
                <Field label="Closing Time" type="time" name="closingTime" value={closing} onChange={e => setClosing(e.target.value)} error={validation.errors.closingTime} /></div>
            <p className="mt-2 text-xs text-fg-muted">Operating days and hours are shown to the clinic team and used for its profile. Appointment slots offered to patients are standard across all providers.</p></section>
        {(validation.errors.clinicVisit || validation.errors.homeCollection) && <Notice error={validation.errors.clinicVisit || validation.errors.homeCollection} />}
        <Notice error={action.notice?.error ? action.notice.text : undefined} text={action.notice && !action.notice.error ? action.notice.text : undefined} />
        <div className="flex justify-end"><Button variant="primary" disabled={!dirty || action.busy} onClick={() => void save()}>{action.busy ? 'Saving…' : 'Save Settings'}</Button></div>
    </div>;
}
