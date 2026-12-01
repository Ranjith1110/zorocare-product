import { useRef, useState, type FormEvent } from 'react';
import { CalendarDays, FileHeart, FlaskConical, Pencil, Plus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import SurfaceDialog from '../../components/common/SurfaceDialog';
import { MemberHeading, MemberLoad, MemberNotice, ProfileInitial } from '../../components/user/MemberShared';
import { useAuth } from '../../hooks/useAuth';
import { memberError, useMemberData } from '../../hooks/useMemberData';
import { getDependents, saveDependent } from '../../services/memberPortalService';
import type { Dependent, Gender, Relationship } from '../../types/memberPortal';
import { shortDate } from '../../utils/memberDates';

const relationships: Record<Relationship, string> = { child: 'Child', spouse: 'Spouse or partner', parent: 'Parent', other: 'Other' };
const genders: Record<Gender, string> = {
    female: 'Female', male: 'Male', nonbinary: 'Non-binary', self_described: 'Self-described', prefer_not_to_say: 'Prefer not to say',
};
const loadDependents = (_member: string, signal: AbortSignal) => getDependents(signal);

export default function UserDependents() {
    const { session } = useAuth();
    const [active, setActive] = useState('self');
    const [editor, setEditor] = useState<Dependent | 'new'>();
    const roster = useMemberData(loadDependents, session?.user.id.toString() ?? '');
    const dependent = roster.data?.find(item => item.id === active);
    const name = session?.user.name ?? 'Account Holder';

    return <div className="member-portal">
        <MemberHeading title="Dependents" description="Manage family profiles, bookings and access to records." />
        <div className="member-record-layout">
            <section className="member-panel">
                <div className="member-section-heading"><h2>Family roster</h2>
                    <button type="button" className="member-secondary" onClick={() => setEditor('new')}><Plus size={16} aria-hidden="true" /> Add dependent</button>
                </div>
                <MemberLoad {...roster} />
                <div className="member-roster">
                    <button type="button" aria-pressed={active === 'self'} onClick={() => setActive('self')}>
                        <ProfileInitial name={name} /><span><strong>{name}</strong><small>Account Holder</small></span>
                    </button>
                    {roster.data?.map(item => <button key={item.id} type="button" aria-pressed={active === item.id} onClick={() => setActive(item.id)}>
                        <ProfileInitial name={item.fullName} /><span><strong>{item.fullName}</strong><small>{relationships[item.relationship]}</small></span>
                    </button>)}
                </div>
                {roster.data?.length === 0 && <p className="member-muted">No dependent profiles yet.</p>}
            </section>

            <section className="member-panel member-flow">
                {active === 'self' && <>
                    <div className="member-profile-heading"><ProfileInitial name={name} /><div><h2>{name}</h2><p>Account Holder</p></div></div>
                    <div className="member-quick-links">
                        <Link to="/user/history"><CalendarDays size={18} aria-hidden="true" /> Booking history</Link>
                        <Link to="/user/health"><FileHeart size={18} aria-hidden="true" /> Health reports</Link>
                    </div>
                </>}
                {active !== 'self' && !dependent && <MemberLoad {...roster} />}
                {dependent && <>
                    <div className="member-profile-heading"><ProfileInitial name={dependent.fullName} />
                        <div><h2>{dependent.fullName}</h2><p>{relationships[dependent.relationship]}</p></div>
                        <button className="member-secondary" type="button" onClick={() => setEditor(dependent)}><Pencil size={15} aria-hidden="true" /> Edit profile</button>
                    </div>
                    <dl className="member-details">
                        <div><dt>Date of birth</dt><dd>{shortDate(dependent.birthDate)}</dd></div>
                        <div><dt>Gender</dt><dd>{genders[dependent.gender]}</dd></div>
                        {dependent.contact && <div><dt>Contact</dt><dd>{dependent.contact}</dd></div>}
                    </dl>
                    {dependent.canBook ? <div className="member-quick-links">
                        {session?.user.permissions?.healthcheckups && <Link to={'/user/lab-tests?type=home&beneficiary=' + dependent.id}><FlaskConical size={18} aria-hidden="true" /> Book a lab test</Link>}
                        <Link to={'/user/history?beneficiary=' + dependent.id}><CalendarDays size={18} aria-hidden="true" /> Booking history</Link>
                        <Link to={'/user/health?beneficiary=' + dependent.id}><FileHeart size={18} aria-hidden="true" /> Health reports</Link>
                    </div> : <MemberNotice title="Booking and record access are unavailable for this profile">
                        Guardian attestation is required for a child. Adult dependents require a separate consent process.
                    </MemberNotice>}
                </>}
            </section>
        </div>
        {editor && <DependentEditor dependent={editor === 'new' ? undefined : editor} onDismiss={() => setEditor(undefined)}
            onSaved={id => { setActive(id); setEditor(undefined); roster.reload(); }} />}
    </div>;
}

function DependentEditor({ dependent, onDismiss, onSaved }: {
    dependent?: Dependent; onDismiss: () => void; onSaved: (id: string) => void;
}) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string>();
    const [relationship, setRelationship] = useState<Relationship>(dependent?.relationship ?? 'child');
    const [attested, setAttested] = useState(dependent?.canBook ?? false);
    const inFlight = useRef(false);
    const today = new Date();
    const latest = today.toISOString().slice(0, 10);
    today.setUTCFullYear(today.getUTCFullYear() - 18);
    const guardianAvailable = relationship === 'child';
    const adultCutoff = today.toISOString().slice(0, 10);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (inFlight.current) return;
        const form = new FormData(event.currentTarget);
        const birthDate = String(form.get('birthDate'));
        if (guardianAvailable && attested && birthDate <= adultCutoff) {
            setError('Guardian attestation is available for children under 18.');
            return;
        }
        inFlight.current = true;
        setSaving(true);
        setError(undefined);
        try {
            const saved = await saveDependent({
                fullName: String(form.get('name')), relationship, birthDate, gender: String(form.get('gender')) as Gender,
                contact: String(form.get('contact')), guardianAttested: guardianAvailable && attested,
            }, dependent?.id);
            onSaved(saved.id);
        } catch (failure) {
            setError(memberError(failure));
        } finally {
            inFlight.current = false;
            setSaving(false);
        }
    }

    const heading = dependent ? 'Edit dependent' : 'Add dependent';
    return <SurfaceDialog name={heading} onDismiss={() => { if (!inFlight.current) onDismiss(); }} className="member-dialog">
        <div className="member-section-heading"><h2>{heading}</h2>
            <button className="workspace-icon" type="button" aria-label="Close dependent form" onClick={onDismiss} disabled={saving}><X size={20} aria-hidden="true" /></button>
        </div>
        <form className="member-form" onSubmit={submit}>
            {error && <MemberNotice title={error} error />}
            <fieldset disabled={saving} className="member-form">
                <label className="member-field">Full name <input name="name" autoComplete="off" required minLength={2} maxLength={120} defaultValue={dependent?.fullName} /></label>
                <div className="member-form-grid">
                    <label className="member-field">Relationship <select value={relationship} onChange={event => setRelationship(event.target.value as Relationship)}>
                        {Object.entries(relationships).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                    <label className="member-field">Date of birth <input name="birthDate" type="date" required max={latest} min="1900-01-01" defaultValue={dependent?.birthDate} /></label>
                </div>
                <label className="member-field">Gender <select name="gender" defaultValue={dependent?.gender ?? 'prefer_not_to_say'}>
                    {Object.entries(genders).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label className="member-field">Contact (optional) <input name="contact" maxLength={160} defaultValue={dependent?.contact ?? ''} /></label>
                {guardianAvailable && <label className="member-check">
                    <input type="checkbox" checked={attested} onChange={event => setAttested(event.target.checked)} />
                    I am authorized as the parent or legal guardian of this child under 18 to request services on their behalf.
                </label>}
            </fieldset>
            <div className="member-actions"><button className="member-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div>
        </form>
    </SurfaceDialog>;
}
