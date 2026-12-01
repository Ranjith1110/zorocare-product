import { Ambulance, Building2, CalendarDays, ChevronsRight, HeartPulse, House, Phone, ShieldCheck, Stethoscope } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { memberCatalogue } from '../../constants/memberCatalogue';
import { useMemberData } from '../../hooks/useMemberData';
import { getMemberOfferings } from '../../services/memberPortalService';
import { OfferingCatalogue } from '../../components/user/CatalogueBooking';
import LabBooking from '../../components/user/LabBooking';
import { MemberHeading, MemberLoad, MemberNotice } from '../../components/user/MemberShared';

const specialities = ['Gynecology', 'Cardiology', 'Orthopedics', 'Dermatology', 'ENT', 'Gastroenterology', 'Neurology', 'Pediatrics', 'General Surgery'];
const regionalNumber = import.meta.env.VITE_MEMBER_AMBULANCE_PHONE as string | undefined;
const regionalLabel = import.meta.env.VITE_MEMBER_AMBULANCE_LABEL as string | undefined;
const regionalContact = regionalNumber && /^\+?[0-9]{3,15}$/.test(regionalNumber) && regionalLabel?.trim()
    ? { number: regionalNumber, label: regionalLabel.trim() } : undefined;
const scheduled = new Set(['teleconsultation', 'lab-tests', 'wellness', 'care-programs', 'dental', 'eye-care']);

export default function UserService({ slug }: { slug: string }) {
    const [params, setParams] = useSearchParams();
    const service = memberCatalogue.find(item => item.slug === slug);
    const branch = params.get('type');
    const showCatalogue = scheduled.has(slug) &&
        (slug !== 'lab-tests' || branch === 'clinic') &&
        (slug !== 'teleconsultation' || branch === 'gp' || branch === 'speciality');
    const catalogue = useMemberData(getMemberOfferings, slug, showCatalogue);
    if (!service) return null;
    const selected = params.get('option');
    const options = catalogue.data?.filter(offer => slug !== 'teleconsultation' ||
        (branch === 'gp' ? offer.optionLabel.toLowerCase() === 'general physician' : offer.optionLabel.toLowerCase() !== 'general physician')) ?? [];
    const choices = slug === 'teleconsultation' && branch === 'speciality'
        ? [...new Set([...specialities, ...options.map(offer => offer.optionLabel)])]
        : service.choices && [...new Set([...service.choices, ...options.map(offer => offer.optionLabel)])];
    const visibleOffers = options.filter(offer => !selected || offer.optionLabel === selected);
    const activeChoice = choices?.find(choice => choice === selected);
    const Icon = service.icon;

    function selectType(type: string) {
        const next = new URLSearchParams(params);
        next.set('type', type);
        next.delete('option');
        next.delete('step');
        next.delete('offer');
        setParams(next);
    }

    function selectOption(option: string) {
        const next = new URLSearchParams(params);
        if (selected === option) next.delete('option');
        else next.set('option', option);
        next.delete('offer');
        next.delete('step');
        setParams(next);
    }

    return <div className="member-portal member-inner">
        <MemberHeading title={service.title} description={service.summary} />
        <section className="member-feature" data-color={service.color}>
            <div><span className="member-icon"><Icon size={25} aria-hidden="true" /></span>
                <h2>{service.category}</h2>
                {slug === 'teleconsultation' && <p>Choose a general physician for primary care or explore consultation specialities.</p>}
                {slug === 'lab-tests' && <p>Choose how you would prefer to provide your sample.</p>}
                {slug === 'ambulance' && <p>ZoroCare cannot dispatch ambulances from this portal.</p>}
                {slug === 'health-insurance' && <p>Find approved brokers and insurer plans when the member marketplace opens.</p>}
                {service.choices && <p>{service.summary}</p>}
            </div>
            {service.image && <img src={service.image} alt={service.alt ?? ''} />}
        </section>
        {slug === 'teleconsultation' && <>
            <div className="member-choice-grid" aria-label="Consultation type">
                <button type="button" aria-pressed={branch === 'gp'} onClick={() => selectType('gp')}>
                    <Stethoscope size={23} aria-hidden="true" /><span><strong>General Physician</strong><small>Online primary care consultation</small></span>
                </button>
                <button type="button" aria-pressed={branch === 'speciality'} onClick={() => selectType('speciality')}>
                    <HeartPulse size={23} aria-hidden="true" /><span><strong>Speciality Consultation</strong><small>Explore physician specialities</small></span>
                </button>
            </div>
            {branch === 'gp' && !catalogue.loading && !catalogue.error && !visibleOffers.length && <UnavailableReview title="General Physician" description="Explore a video consultation for general health concerns or a follow-up with a primary care physician."
                requirement="No approved physician schedule, fee or payment service is available." />}
        </>}
        {slug === 'lab-tests' && <>
            <div className="member-choice-grid" aria-label="Lab collection method">
                <button type="button" aria-pressed={branch === 'clinic'} onClick={() => selectType('clinic')}>
                    <Building2 size={23} aria-hidden="true" /><span><strong>Clinic Visit</strong><small>Provide a sample at a collection location</small></span>
                </button>
                <button type="button" aria-pressed={branch === 'home'} onClick={() => selectType('home')}>
                    <House size={23} aria-hidden="true" /><span><strong>Home Sample Collection</strong><small>Request collection at your address</small></span>
                </button>
            </div>
            {branch === 'clinic' && !catalogue.loading && !catalogue.error && !visibleOffers.length && <MemberNotice title="No verified clinic dates or locations are available">
                Clinic booking will open when the approved partner directory and appointment availability are connected.
            </MemberNotice>}
            {branch === 'home' && <LabBooking key={params.get('beneficiary') ?? 'self'} beneficiary={params.get('beneficiary') ?? 'self'} />}
        </>}
        {slug === 'ambulance' && <>
            <section className="member-panel member-emergency">
                <h2><Phone size={20} aria-hidden="true" /> Need emergency help now?</h2>
                <p>Call your local emergency number. In India, call 112 for emergency assistance.</p>
                <a className="member-secondary" href="tel:112">In India, call 112</a>
                {regionalContact && <a className="member-secondary" href={'tel:' + regionalContact.number}>
                    Call {regionalContact.label}
                </a>}
                <a className="member-source" href="https://www.mha.gov.in/emergency-response-support-system-erss">Ministry of Home Affairs emergency information</a>
            </section>
            <div className="member-choice-grid" aria-label="Transport type">
                <button type="button" aria-pressed={branch === 'emergency'} onClick={() => selectType('emergency')}>
                    <Ambulance size={23} aria-hidden="true" /><span><strong>Emergency</strong><small>Use local emergency services</small></span>
                </button>
                <button type="button" aria-pressed={branch === 'scheduled'} onClick={() => selectType('scheduled')}>
                    <CalendarDays size={23} aria-hidden="true" /><span><strong>Scheduled</strong><small>Arrange transport in advance when available</small></span>
                </button>
            </div>
            {branch === 'emergency' && <MemberNotice title="Emergency requests cannot be submitted here">
                Contact emergency services directly for dispatch.
            </MemberNotice>}
            {branch === 'scheduled' && <MemberNotice title="Scheduled transport is unavailable">
                Provider coverage, transport categories and dispatch confirmation are required before pickup details can be accepted.
            </MemberNotice>}
        </>}
        {slug === 'health-insurance' && <section className="member-panel member-flow">
            <h2><ShieldCheck size={20} aria-hidden="true" /> Broker offers</h2>
            <MemberNotice title="No approved offers are available">
                Broker and insurer information, policy terms, premiums and eligibility must be verified before applications can open.
            </MemberNotice>
            <Link to="/user/benefits">View My Plan</Link>
        </section>}
        {choices && <section className="member-panel member-flow">
            <div><h2>{slug === 'teleconsultation' ? 'Consultation specialities' : 'Explore categories'}</h2>
                <p>{options.length ? 'Choose a category to see its published offerings.' : 'Explore service categories while provider offerings are being prepared.'}</p></div>
            <div className="member-option-grid">{choices.map(choice => <button key={choice} type="button"
                aria-pressed={activeChoice === choice} onClick={() => selectOption(choice)}>
                <Icon size={18} aria-hidden="true" /><span>{choice}</span><ChevronsRight size={14} aria-hidden="true" />
            </button>)}</div>
            {activeChoice && !catalogue.loading && !catalogue.error && !visibleOffers.length && <UnavailableReview title={activeChoice}
                description={slug === 'teleconsultation' ? 'Online speciality consultation.' : service.summary}
                requirement={service.dependency ?? 'The speciality fee and physician availability require an approved provider.'} />}
        </section>}
        {showCatalogue && <MemberLoad {...catalogue} />}
        {!!visibleOffers.length && <OfferingCatalogue offers={visibleOffers} image={service.image} imageAlt={service.alt} />}
    </div>;
}

function UnavailableReview({ title, description, requirement }: { title: string; description: string; requirement: string }) {
    return <section className="member-panel member-flow">
        <div><h2>{title}</h2><p>{description}</p></div>
        <dl className="member-details">
            <div><dt>Availability</dt><dd>Provider availability unverified</dd></div>
            <div><dt>Price and coverage</dt><dd>Awaiting an approved quote</dd></div>
            <div><dt>Online payment</dt><dd>Unavailable</dd></div>
        </dl>
        <MemberNotice title="Booking is unavailable">{requirement}</MemberNotice>
    </section>;
}
