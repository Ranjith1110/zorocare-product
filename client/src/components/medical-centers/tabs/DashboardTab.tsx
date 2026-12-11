import { useCare } from '../../care/careHooks';
import { Metrics, Notice } from '../../care/CareUi';
import { formatDate } from '../../care/careApi';
import { human } from '../../care/display';
import { EmptyState } from '../../common/service-management/serviceUi';
import { Status } from './shared';
import { day } from '../types';
import type { DashboardData, Scope, TabKey } from '../types';

const actions: Record<string, string> = { onboarded: 'Clinic onboarded', imported: 'Clinic imported', updated: 'Details updated', verified: 'Registration verified', activated: 'Clinic activated',
    deactivated: 'Clinic deactivated', settings_updated: 'Settings updated', document_accessed: 'Registration document opened' };

function List<T extends { id: number }>({ title, items, empty, render }: { title: string; items: T[]; empty: string; render: (item: T) => React.ReactNode }) {
    return <section className="min-w-0 rounded-lg border border-line p-3">
        <h4 className="mb-2 text-[13px] font-semibold text-fg">{title}</h4>
        {items.length ? <ul className="divide-y divide-line">{items.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]">{render(item)}</li>)}</ul>
            : <p className="py-3 text-[13px] text-fg-muted">{empty}</p>}
    </section>;
}

export function DashboardTab({ scope, goTo }: { scope: Scope; goTo: (tab: TabKey) => void }) {
    const data = useCare<DashboardData>(scope.role, '/medical-centers/' + scope.clinic.id + '/dashboard?rev=' + scope.rev);
    const d = data.data;
    return <div className="space-y-4">
        <Notice error={data.error} loading={data.loading} />
        {d && <>
            <Metrics items={[{ name: 'Total bookings', value: d.bookings.total }, { name: "Today's bookings", value: d.bookings.today }, { name: 'Upcoming bookings', value: d.bookings.upcoming },
                { name: 'Completed bookings', value: d.bookings.completed }, { name: 'Pending checkups', value: d.checkups.pending }, { name: 'Completed checkups', value: d.checkups.completed },
                { name: 'Reports', value: d.reports }, { name: 'Active employees', value: d.activeEmployees }, { name: 'Active services', value: d.activeServices }]} />
            <section className="rounded-lg border border-line p-3"><h4 className="mb-2 text-[13px] font-semibold text-fg">Booking status summary</h4>
                <div className="flex flex-wrap gap-2 text-[13px]">{(['pending', 'confirmed', 'completed', 'cancelled'] as const).map(s => <span key={s} className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-1.5">
                    <Status value={s} /><strong>{d.bookings[s]}</strong></span>)}</div></section>
            <div className="grid gap-4 lg:grid-cols-2">
                <List title="Today's appointments" items={d.today} empty="No appointments today." render={b => <>
                    <span className="min-w-0"><strong>{b.patient_name}</strong><br /><span className="text-fg-muted">{b.package_name} · {b.appointment_slot}</span></span><Status value={b.status} /></>} />
                <List title="Upcoming bookings" items={d.upcoming} empty="No upcoming bookings." render={b => <>
                    <span className="min-w-0"><strong>{b.patient_name}</strong><br /><span className="text-fg-muted">{b.package_name} · {day(b.appointment_date)}, {b.appointment_slot}</span></span><Status value={b.status} /></>} />
                <List title="Recent checkups" items={d.recentCheckups} empty="No checkups yet." render={c => <>
                    <span className="min-w-0"><strong>{c.patient_name}</strong><br /><span className="text-fg-muted">{c.reference} · {c.package_name}</span></span><Status value={c.status} /></>} />
                <List title="Recent reports" items={d.recentReports} empty="No reports uploaded yet." render={r => <>
                    <span className="min-w-0"><strong>{r.patient_name}</strong><br /><span className="text-fg-muted">{r.reference} v{r.version} · {formatDate(r.uploaded_at)}</span></span><Status value={r.status} /></>} />
            </div>
            <section className="rounded-lg border border-line p-3"><h4 className="mb-2 text-[13px] font-semibold text-fg">Service-wise summary</h4>
                {d.services.length ? <div className="overflow-x-auto"><table className="w-full min-w-[320px] text-left text-[13px]"><thead><tr className="text-fg-subtle"><th className="py-1 pr-3 font-semibold">Service</th><th className="py-1 pr-3 font-semibold">Bookings</th><th className="py-1 font-semibold">Completed</th></tr></thead>
                    <tbody className="divide-y divide-line">{d.services.map(s => <tr key={s.label}><td className="py-1.5 pr-3">{s.label}</td><td className="py-1.5 pr-3">{s.count}</td><td className="py-1.5">{s.completed}</td></tr>)}</tbody></table></div>
                    : <p className="text-[13px] text-fg-muted">No bookings for any service yet.</p>}</section>
            <section className="rounded-lg border border-line p-3"><h4 className="mb-2 text-[13px] font-semibold text-fg">Recent activity</h4>
                {d.activity.length ? <ul className="space-y-1.5 text-[13px]">{d.activity.map((a, i) => <li key={i} className="flex justify-between gap-3"><span>{actions[a.action] ?? human(a.action)}</span><span className="text-fg-muted">{formatDate(a.created_at)}</span></li>)}</ul>
                    : <p className="text-[13px] text-fg-muted">No activity recorded yet.</p>}</section>
            {d.bookings.total === 0 && <EmptyState title="No bookings yet" hint="Assign services in the Services tab. Bookings made through Health Checkups for this clinic appear here automatically." />}
            <div className="flex flex-wrap gap-2 text-[13px]">{(['bookings', 'checkups', 'reports'] as const).map(t => <button key={t} type="button" onClick={() => goTo(t)} className="text-brand underline">Open {t}</button>)}</div>
        </>}
    </div>;
}
