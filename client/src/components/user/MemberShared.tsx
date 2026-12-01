import { ArrowLeft, ArrowRight, CalendarDays, CircleAlert, Info, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { requestTime, statuses } from '../../utils/memberBooking';
import type { ReactNode } from 'react';
import type { Dependent, ServiceRequest } from '../../types/memberPortal';

export function MemberHeading({ title, description, back = '/user/dashboard' }: {
    title: string; description: string; back?: string;
}) {
    return <header className="member-heading">
        <Link to={back} className="member-back"><ArrowLeft size={16} aria-hidden="true" /> Back</Link>
        <h1>{title}</h1>
        <p>{description}</p>
    </header>;
}

export function MemberNotice({ title, children, error = false }: { title: string; children?: ReactNode; error?: boolean }) {
    const Icon = error ? CircleAlert : Info;
    return <div className={`member-notice${error ? ' member-error' : ''}`} role={error ? 'alert' : undefined}>
        <Icon size={20} aria-hidden="true" />
        <div><strong>{title}</strong>{children && <div>{children}</div>}</div>
    </div>;
}

export function MemberLoad({ loading, error, reload }: { loading: boolean; error?: string; reload: () => void }) {
    if (loading) return <p className="member-loading" role="status">Loading…</p>;
    if (error) return <MemberNotice title={error} error><button className="member-text-button" type="button" onClick={reload}>Try again</button></MemberNotice>;
    return null;
}

export function BeneficiarySelector({ value, onChange, dependents = [], name, disabled, label = 'Booking for' }: {
    value: string; onChange: (value: string) => void; dependents?: Dependent[]; name?: string; disabled?: boolean; label?: string;
}) {
    return <label className="member-field">{label}
        <select value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>
            <option value="self">{name ? `Myself (${name})` : 'Myself'}</option>
            {dependents.filter(dependent => dependent.canBook).map(dependent =>
                <option key={dependent.id} value={dependent.id}>{dependent.fullName}</option>)}
        </select>
    </label>;
}

export function RecordRow({ request, onOpen }: { request: Omit<ServiceRequest, 'collectionAddress'>; onOpen: () => void }) {
    return <button type="button" className="member-record" onClick={onOpen}>
        <span className="member-icon"><CalendarDays size={20} aria-hidden="true" /></span>
        <span className="member-record-content"><strong>{request.offeringTitle ?? 'Home Sample Collection'}</strong>
            <small>{requestTime(request)}</small>
            <small>{request.reference}</small>
        </span>
        <span className="member-status" data-status={request.status}>{statuses[request.status]}</span>
        <ArrowRight size={16} aria-hidden="true" />
    </button>;
}

export function ProfileInitial({ name }: { name: string }) {
    return <span className="member-profile-initial" aria-hidden="true">
        {name.trim().slice(0, 1).toUpperCase() || <UserRound size={19} />}
    </span>;
}

