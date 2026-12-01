import { ArrowRight, CalendarDays, FileHeart, ShieldCheck, ShieldPlus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { memberCatalogue } from '../../constants/memberCatalogue';
import { useAuth } from '../../hooks/useAuth';
import { useMemberData } from '../../hooks/useMemberData';
import { getHistorySummary, getMemberHistory } from '../../services/memberPortalService';
import { requestTime } from '../../utils/memberBooking';
import { MemberLoad } from './MemberShared';

export default function UserDashboardCom() {
    const { session } = useAuth();
    const member = session?.user;
    const history = useMemberData(getMemberHistory, 'status=pending_confirmation');
    const pending = history.data?.items[0];
    const summary = useMemberData(getHistorySummary, 'self');
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const services = memberCatalogue.filter(service => service.slug !== 'health-insurance' && (!service.permission ||
        service.permission.some(key => member?.permissions?.[key] === true)));

    return <div className="member-portal">
        <section className="member-welcome">
            <div><h1>{greeting}, {member?.name || 'Member'}</h1>
                <p>Find healthcare services for yourself and your family.</p>
                {member?.organization && member.organization !== 'Individual' && <small>{member.organization}</small>}
            </div>
            <img src="/home/ecosystem-features/care-for-loved-ones.png" alt="Family gathered around an older loved one" />
            <div className="member-glance">
                <h2>Your Health at a Glance</h2>
                <MemberLoad {...summary} />
                {summary.data && <dl className="member-glance-stats">
                    <div><dt>Pending</dt><dd>{summary.data.pending_confirmation ?? 0}</dd></div>
                    <div><dt>Upcoming</dt><dd>{(summary.data.confirmed ?? 0) + (summary.data.upcoming ?? 0)}</dd></div>
                    <div><dt>Completed</dt><dd>{summary.data.completed ?? 0}</dd></div>
                </dl>}
                <Link to="/user/bookings">My Bookings <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
        </section>

        <section aria-labelledby="member-services-title">
            <div className="member-section-heading"><h2 id="member-services-title">Book a Service</h2>
                <Link className="member-secondary" to="/user/health-insurance"><ShieldPlus size={16} aria-hidden="true" /> Health Insurance</Link>
            </div>
            <div className="member-service-grid">
                {services.map(service => {
                    const Icon = service.icon;
                    return <article className="member-service-card" data-color={service.color} key={service.slug}>
                        <div className="member-service-copy">
                            <Icon className="member-service-icon" size={22} aria-hidden="true" />
                            <h3>{service.title}</h3>
                            <p>{service.summary}</p>
                            <Link to={'/user/' + service.slug}>{service.action} <ArrowRight size={14} aria-hidden="true" /></Link>
                        </div>
                        {service.image
                            ? <img src={service.image} alt={service.alt ?? ''} loading="lazy" />
                            : <span className="member-service-art" aria-hidden="true"><Icon size={50} strokeWidth={1.45} /></span>}
                    </article>;
                })}
            </div>
        </section>

        <div className="member-support-grid">
            <section className="member-panel">
                <h2><CalendarDays size={19} aria-hidden="true" /> Latest booking request</h2>
                {pending && <><strong>{pending.offeringTitle ?? 'Home Sample Collection'}</strong><p>{requestTime(pending)} · Pending Confirmation</p>
                    <Link to={'/user/history?record=' + pending.reference}>View request</Link></>}
                {history.loading && <p role="status">Loading booking requests…</p>}
                {history.data && !pending && <p>Your submitted requests will appear here.</p>}
                {history.error && <Link to="/user/history">Open Service History</Link>}
            </section>
            <section className="member-panel">
                <h2><ShieldCheck size={19} aria-hidden="true" /> My Plan</h2>
                <p>Check plan and coverage availability for your account.</p>
                <Link to="/user/benefits">View My Plan</Link>
            </section>
            <section className="member-panel">
                <h2>{member?.permissions?.dependent ? <Users size={19} aria-hidden="true" /> : <FileHeart size={19} aria-hidden="true" />} Family care</h2>
                <p>{member?.permissions?.dependent ? 'Manage dependent profiles and access authorized records.' : 'Find your health reports in one place.'}</p>
                <Link to={member?.permissions?.dependent ? '/user/dependents' : '/user/health'}>
                    {member?.permissions?.dependent ? 'Manage dependents' : 'Open Health Reports'}
                </Link>
            </section>
        </div>
    </div>;
}
