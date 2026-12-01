import { Building2, CalendarDays, CheckCircle2, ChevronRight, Clock, LockKeyhole } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { memberError, useMemberData } from '../../hooks/useMemberData';
import { getDependents, getOfferingSlots, requestCatalogueBooking } from '../../services/memberPortalService';
import type { CatalogueBookingInput, MemberOffering, ServiceRequest } from '../../types/memberPortal';
import { amountLabel, appointmentTime, localAppointmentDate } from '../../utils/memberBooking';
import { shortDate } from '../../utils/memberDates';
import { BeneficiarySelector, MemberLoad, MemberNotice } from './MemberShared';

const loadDependents = (_: string, signal: AbortSignal) => getDependents(signal);

export function OfferingCatalogue({ offers, image, imageAlt }: { offers: MemberOffering[]; image?: string; imageAlt?: string }) {
    const [params, setParams] = useSearchParams();
    const [locationFilter, setLocationFilter] = useState('');
    const selected = offers.find(offer => offer.id === params.get('offer'));
    const visible = offers.filter(offer => `${offer.location} ${offer.provider}`.toLowerCase().includes(locationFilter.trim().toLowerCase()));
    if (selected) return <CatalogueBooking key={selected.id} offer={selected} onBack={() => {
        const next = new URLSearchParams(params);
        next.delete('offer'); next.delete('step');
        setParams(next);
    }} />;
    return <section className="member-panel member-flow">
        <h2>Available services</h2>
        {offers[0]?.service === 'lab-tests' && <label className="member-field">Find a clinic
            <input type="search" value={locationFilter} onChange={event => setLocationFilter(event.target.value)} placeholder="City, PIN code or clinic name" />
        </label>}
        {!visible.length && <MemberNotice title="No clinics match your search">Try a different city, PIN code, or clinic name.</MemberNotice>}
        <div className="member-offer-grid">
            {visible.map(offer => <article className="member-offer-card" key={offer.id}>
                {image && <img src={image} alt={imageAlt ?? ''} />}
                <div><small>{offer.optionLabel}</small><h3>{offer.title}</h3><p>{offer.description}</p>
                    <p><Building2 size={15} aria-hidden="true" /> {offer.provider} · {offer.location}</p>
                    <strong>{amountLabel(offer.amountMinor, offer.currency)}</strong>
                    <button type="button" className="member-secondary" onClick={() => {
                        const next = new URLSearchParams(params); next.set('offer', offer.id); next.delete('step'); setParams(next);
                    }}>View details <ChevronRight size={16} aria-hidden="true" /></button>
                </div>
            </article>)}
        </div>
    </section>;
}

function CatalogueBooking({ offer, onBack }: { offer: MemberOffering; onBack: () => void }) {
    const { session } = useAuth();
    const [params, setParams] = useSearchParams();
    const slots = useMemberData(getOfferingSlots, offer.id);
    const dependents = useMemberData(loadDependents, String(session?.user.id ?? ''), session?.user.permissions?.dependent === true);
    const [beneficiary, setBeneficiary] = useState(params.get('beneficiary') ?? 'self');
    const [slotSelection, setSlotSelection] = useState('');
    const [dateSelection, setDateSelection] = useState('');
    const [draft, setDraft] = useState<CatalogueBookingInput>();
    const [success, setSuccess] = useState<ServiceRequest>();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string>();
    const inFlight = useRef(false);
    const reviewing = params.get('step') === 'review' && !!draft;
    const dates = [...new Set(slots.data?.map(slot => localAppointmentDate(slot.startsAt)))];
    const activeDate = dates.includes(dateSelection) ? dateSelection : dates[0];
    const visibleSlots = slots.data?.filter(slot => localAppointmentDate(slot.startsAt) === activeDate) ?? [];
    const selected = (reviewing ? slots.data : visibleSlots)?.find(slot => slot.id === (reviewing ? draft.slotId : slotSelection));
    const reviewedDependent = reviewing ? draft.dependentId : beneficiary === 'self' ? null : beneficiary;
    const patient = dependents.data?.find(person => person.id === reviewedDependent && person.canBook);
    const patientValid = reviewedDependent === null || !!patient;
    const name = patient?.fullName ?? session?.user.name ?? 'Myself';

    function setReview(review: boolean, replace = false) {
        const next = new URLSearchParams(params);
        if (review) next.set('step', 'review');
        else next.delete('step');
        setParams(next, { replace });
    }

    function review(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selected || !patientValid) return;
        if (draft?.slotId !== selected.id || draft.dependentId !== reviewedDependent || draft.expectedAmountMinor !== offer.amountMinor) {
            setDraft({
                offeringId: offer.id, slotId: selected.id, dependentId: reviewedDependent,
                expectedAmountMinor: offer.amountMinor, requestKey: crypto.randomUUID(),
            });
        }
        setError(undefined);
        setReview(true);
    }

    async function submit() {
        if (!draft || !patientValid || inFlight.current || offer.bookingPolicy !== 'request_only') return;
        inFlight.current = true; setSubmitting(true); setError(undefined);
        try {
            setSuccess(await requestCatalogueBooking(draft));
            setDraft(undefined);
            setReview(false, true);
        } catch (failure) {
            setError(memberError(failure));
        } finally {
            inFlight.current = false; setSubmitting(false);
        }
    }

    if (success) return <section className="member-panel member-confirmation" aria-live="polite">
        <CheckCircle2 size={36} aria-hidden="true" /><h2>Booking request received</h2>
        <p>{offer.service === 'lab-tests' ? 'Our Zoro Care Team will confirm your booking shortly.' : 'Your requested time is pending confirmation.'}</p>
        <p>{success.offeringTitle} · {success.scheduledAt && appointmentTime(success.scheduledAt)}</p>
        <p>Reference <strong>{success.reference}</strong></p>
        <span className="member-status">Pending Confirmation</span>
        <Link className="member-primary" to={'/user/history?' + new URLSearchParams({
            record: success.reference, ...(success.dependentId ? { beneficiary: success.dependentId } : {}),
        })}>View request</Link>
    </section>;

    return <section className="member-panel member-flow">
        <button className="member-text-button" type="button" onClick={onBack} disabled={submitting}>All available services</button>
        <div><h2>{offer.title}</h2><p>{offer.description}</p><p>{offer.provider} · {offer.location}</p></div>
        <ol className="member-stepper" aria-label="Booking steps">
            <li aria-current={reviewing ? undefined : 'step'}>1. Patient and time</li>
            <li aria-current={reviewing ? 'step' : undefined}>2. Review</li>
            <li>3. Request status</li>
        </ol>
        <MemberLoad {...dependents} />
        {error && <MemberNotice title={error} error><button className="member-text-button" type="button" onClick={() => {
            setReview(false); setSlotSelection(''); setError(undefined); slots.reload();
        }}>Choose another time</button></MemberNotice>}
        {reviewing ? <div className="member-form">
            <h3>Review booking details</h3>
            <dl className="member-details">
                <div><dt>Booking for</dt><dd>{patientValid ? name : 'Beneficiary unavailable'}</dd></div>
                <div><dt>Requested time</dt><dd>{selected ? appointmentTime(selected.startsAt) : 'Time no longer listed'}</dd></div>
                <div><dt>Provider</dt><dd>{offer.provider}</dd></div>
                <div><dt>Quoted price</dt><dd>{amountLabel(offer.amountMinor, offer.currency)}</dd></div>
            </dl>
            {offer.bookingPolicy === 'payment_required'
                ? <MemberNotice title="Online payment is unavailable">This service requires payment before a request can be placed.</MemberNotice>
                : <p>Payment is not collected here. The provider must confirm your appointment.</p>}
            <div className="member-actions">
                <button type="button" className="member-secondary" onClick={() => setReview(false)} disabled={submitting}>Edit details</button>
                <button type="button" className="member-primary" disabled={submitting || !patientValid || !selected || offer.bookingPolicy === 'payment_required'}
                    onClick={() => void submit()}>
                    {offer.bookingPolicy === 'payment_required' && <LockKeyhole size={16} aria-hidden="true" />}
                    {offer.bookingPolicy === 'payment_required' ? 'Pay & Book' : submitting ? 'Submitting…' : 'Request booking'}
                </button>
            </div>
        </div> : <form className="member-form" onSubmit={review}>
            <BeneficiarySelector value={beneficiary} onChange={setBeneficiary} name={session?.user.name} dependents={dependents.data} disabled={dependents.loading} />
            {!patientValid && !dependents.loading && <MemberNotice title="Beneficiary access unavailable">
                <button type="button" className="member-text-button" onClick={() => setBeneficiary('self')}>Switch to Myself</button>
            </MemberNotice>}
            <h3><CalendarDays size={18} aria-hidden="true" /> Available appointment times</h3>
            <MemberLoad {...slots} />
            {slots.data?.length === 0 && <MemberNotice title="No times are available">Check back for availability or choose another offering.</MemberNotice>}
            {!!dates.length && <label className="member-field">Appointment date
                <select value={activeDate} onChange={event => { setDateSelection(event.target.value); setSlotSelection(''); }}>
                    {dates.map(date => <option key={date} value={date}>{shortDate(date)}</option>)}
                </select>
            </label>}
            {!!visibleSlots.length && <div className="member-option-grid" aria-label="Appointment times">
                {visibleSlots.map(slot => <button type="button" key={slot.id} aria-pressed={slot.id === slotSelection}
                    onClick={() => setSlotSelection(slot.id)}><Clock size={16} aria-hidden="true" /> {appointmentTime(slot.startsAt)}</button>)}
            </div>}
            <p>Quoted price <strong>{amountLabel(offer.amountMinor, offer.currency)}</strong></p>
            <div className="member-actions"><button className="member-primary" type="submit" disabled={!selected || !patientValid}>Review booking</button></div>
        </form>}
    </section>;
}
