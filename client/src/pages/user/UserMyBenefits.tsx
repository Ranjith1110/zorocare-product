import { ShieldCheck, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MemberHeading, MemberNotice } from '../../components/user/MemberShared';
import { useAuth } from '../../hooks/useAuth';

export default function UserMyBenefits({ subscription = false }: { subscription?: boolean }) {
    const { session } = useAuth();
    const hasSubscription = session?.user.permissions?.subscription === true;
    const title = subscription ? 'Subscription' : 'My Plan';
    const Icon = subscription ? WalletCards : ShieldCheck;

    return <div className="member-portal member-inner">
        <MemberHeading title={title} description={subscription ? 'Review subscription availability and plan information.' : 'View verified coverage and plan information.'} />
        <section className="member-panel member-flow">
            <h2><Icon size={22} aria-hidden="true" /> {subscription ? 'Subscription details' : 'Plan and coverage'}</h2>
            <MemberNotice title={subscription ? 'Subscription billing is unavailable' : 'Verified plan information is unavailable'}>
                {subscription ? 'Pricing, renewal and cancellation terms are required before subscription management can open.'
                    : 'A verified plan source is required before coverage, validity and benefit usage can be shown.'}
            </MemberNotice>
            <div className="member-quick-links">
                {subscription ? <Link to="/user/benefits">View My Plan</Link> : hasSubscription && <Link to="/user/subscription">View Subscription</Link>}
                <Link to="/user/health-insurance">Explore Health Insurance</Link>
            </div>
        </section>
    </div>;
}
