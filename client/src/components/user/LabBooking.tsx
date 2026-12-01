import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardList } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { memberError, useMemberData } from '../../hooks/useMemberData';
import { getDependents, getMemberCapabilities, requestHomeCollection } from '../../services/memberPortalService';
import type { CollectionWindow, LabRequestInput } from '../../types/memberPortal';
import { BeneficiarySelector, MemberLoad, MemberNotice } from './MemberShared';
import { shortDate } from '../../utils/memberDates';

const windows: CollectionWindow[] = ['morning', 'afternoon', 'evening'];
const loadOptions = (_key: string, signal: AbortSignal) => getMemberCapabilities(signal);
const loadDependents = (_key: string, signal: AbortSignal) => getDependents(signal);

export default function LabBooking({ beneficiary }: { beneficiary: string }) {
    const { session } = useAuth();
    const [params, setParams] = useSearchParams();
    const [draft, setDraft] = useState<LabRequestInput>();
    const [success, setSuccess] = useState<{ reference: string; dependentId: string | null; name: string; date: string; window: string }>();
    const [selected, setSelected] = useState(beneficiary);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string>();
    const inFlight = useRef(false);
    const key = session?.user.id.toString() ?? '';
    const options = useMemberData(loadOptions, key);
    const dependents = useMemberData(loadDependents, key, session?.user.permissions?.dependent === true);
    const memberName = session?.user.name ?? 'Myself';
    const eligibleDependent = dependents.data?.find(dependent => dependent.canBook && dependent.id === selected);
    const today = new Date().toISOString().slice(0, 10);
    const reviewing = params.get('step') === 'review' && !!draft;
    const beneficiaryReady = selected === 'self' || !!eligibleDependent;
    const reviewedDependent = dependents.data?.find(dependent => dependent.canBook && dependent.id === draft?.dependentId);
    const reviewReady = draft?.dependentId === null || !!reviewedDependent;

    function setStep(step?: string, replace = false) {
        const next = new URLSearchParams(params);
        if (step) next.set('step', step);
        else next.delete('step');
        setParams(next, { replace });
    }

    function review(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!beneficiaryReady) return;
        const form = new FormData(event.currentTarget);
        const preferredDate = String(form.get('date'));
        const preferredWindow = String(form.get('window')) as CollectionWindow;
        const collectionAddress = String(form.get('address')).trim();
        const dependentId = eligibleDependent?.id ?? null;
        if (collectionAddress.length < 8) {
            setError('Enter the full sample collection address.');
            return;
        }
        if (!draft || draft.dependentId !== dependentId || draft.preferredDate !== preferredDate ||
            draft.preferredWindow !== preferredWindow || draft.collectionAddress !== collectionAddress) {
            setDraft({ dependentId, preferredDate, preferredWindow, collectionAddress, requestKey: crypto.randomUUID() });
        }
        setError(undefined);
        setStep('review');
    }

    async function submit() {
        if (!draft || !reviewReady || inFlight.current) return;
        const name = reviewedDependent?.fullName ?? memberName;
        inFlight.current = true;
        setSubmitting(true);
        setError(undefined);
        try {
            const data = await requestHomeCollection(draft);
            setSuccess({ reference: data.reference, dependentId: data.dependentId, name, date: data.preferredDate ?? draft.preferredDate, window: data.preferredWindow ?? draft.preferredWindow });
            setDraft(undefined);
            setSelected('self');
            setStep(undefined, true);
        } catch (failure) {
            setError(memberError(failure));
        } finally {
            inFlight.current = false;
            setSubmitting(false);
        }
    }

    if (success) return <section className="member-panel member-confirmation" aria-live="polite">
        <CheckCircle2 size={40} aria-hidden="true" />
        <h2>Booking request received</h2>
        <p>Our Zorocare Team will confirm your booking shortly.</p>
        <p>Home Sample Collection · {success.name} · {shortDate(success.date)} · {success.window} preferred</p>
        <p>Reference <strong>{success.reference}</strong></p>
        <span className="member-status">Pending Confirmation</span>
        <Link className="member-primary" to={'/user/history?' + new URLSearchParams({
            record: success.reference, ...(success.dependentId ? { beneficiary: success.dependentId } : {}),
        })}>View request</Link>
    </section>;

    return <section className="member-panel member-flow" aria-label="Home sample collection request">
        <MemberLoad {...options} />
        {options.data?.homeLabRequests === false && <MemberNotice title="Home sample collection requests are unavailable">
            Collection dates can be requested once a team is available to confirm and coordinate visits.
        </MemberNotice>}
        {options.data?.homeLabRequests && <>
            <ol className="member-stepper" aria-label="Booking steps">
                <li aria-current={reviewing ? undefined : 'step'}>1. Collection details</li>
                <li aria-current={reviewing ? 'step' : undefined}>2. Review request</li>
                <li>3. Acknowledgment</li>
            </ol>
            <MemberLoad {...dependents} />
            {error && <MemberNotice title={error} error>
                {reviewing && <Link to="/user/history">Check Service History</Link>}
            </MemberNotice>}
            {reviewing ? <div className="member-form">
                <h2><ClipboardList size={20} aria-hidden="true" /> Review your request</h2>
                <dl className="member-details">
                    <div><dt>Booking for</dt><dd>{reviewedDependent?.fullName ?? (draft.dependentId === null ? memberName : 'Unavailable')}</dd></div>
                    <div><dt>Collection address</dt><dd>{draft.collectionAddress}</dd></div>
                    <div><dt>Preferred date</dt><dd>{shortDate(draft.preferredDate)}</dd></div>
                    <div><dt>Preferred window</dt><dd className="capitalize">{draft.preferredWindow}</dd></div>
                </dl>
                <p>The date and time are preferences. No payment is collected through this request.</p>
                <div className="member-actions">
                    <button className="member-secondary" type="button" disabled={submitting} onClick={() => { setStep(); setError(undefined); }}>Edit details</button>
                    <button className="member-primary" type="button" disabled={submitting || !reviewReady} onClick={() => void submit()}>
                        {submitting ? 'Submitting…' : 'Book Now'}
                    </button>
                </div>
            </div> : <form className="member-form" onSubmit={review}>
                <h2>Collection details</h2>
                <BeneficiarySelector label="Booking for" name={memberName} value={selected} onChange={setSelected} dependents={dependents.data}
                    disabled={dependents.loading || submitting} />
                {selected !== 'self' && !dependents.loading && !eligibleDependent && <MemberNotice title="Beneficiary access unavailable">
                    <button className="member-text-button" type="button" onClick={() => setSelected('self')}>Switch to Myself</button>
                </MemberNotice>}
                <label className="member-field">Full collection address
                    <textarea name="address" rows={3} required minLength={8} maxLength={400} defaultValue={draft?.collectionAddress}
                        autoComplete="street-address" disabled={submitting} />
                </label>
                <div className="member-form-grid">
                    <label className="member-field">Preferred date
                        <input name="date" type="date" min={today} required defaultValue={draft?.preferredDate} disabled={submitting} />
                    </label>
                    <label className="member-field">Preferred time window
                        <select name="window" defaultValue={draft?.preferredWindow ?? ''} required disabled={submitting}>
                            <option value="">Choose a preference</option>
                            {windows.map(window => <option key={window} value={window}>{window[0].toUpperCase() + window.slice(1)}</option>)}
                        </select>
                    </label>
                </div>
                <div className="member-actions"><button type="submit" className="member-primary" disabled={!beneficiaryReady || submitting}>Review request</button></div>
            </form>}
        </>}
    </section>;
}
