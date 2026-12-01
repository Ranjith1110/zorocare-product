import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MemberHeading, MemberNotice } from '../../components/user/MemberShared';
import { memberCatalogue } from '../../constants/memberCatalogue';
import { useAuth } from '../../hooks/useAuth';

const related = new Set(['teleconsultation', 'lab-tests', 'wellness', 'ambulance', 'care-programs', 'dental', 'eye-care']);

export default function UserSponsoredServices() {
    const { session } = useAuth();
    const services = memberCatalogue.filter(item => related.has(item.slug) &&
        (!item.permission || item.permission.some(key => session?.user.permissions?.[key] === true)));
    return <div className="member-portal">
        <MemberHeading title="Sponsored Services" description="Check verified benefit availability or explore standard services." />
        <section className="member-feature" data-color="violet">
            <div><span className="member-icon"><ShieldCheck size={24} aria-hidden="true" /></span>
                <h2>Sponsored benefit verification is unavailable</h2>
                <p>Coverage, allowances and copayments can be shown after policy and benefit verification is connected.</p>
                <Link className="member-secondary" to="/user/health-insurance">Explore insurance availability</Link>
            </div>
        </section>
        <section className="member-panel member-flow">
            <h2>Standard service options</h2>
            <p>Each service shows its current booking availability. Prices appear when verified.</p>
            <div className="member-option-grid">
                {services.map(item => <Link key={item.slug} to={'/user/' + item.slug}><item.icon size={19} aria-hidden="true" /> {item.title}</Link>)}
            </div>
            {!services.length && <MemberNotice title="No standard service options are available for your account" />}
        </section>
    </div>;
}
