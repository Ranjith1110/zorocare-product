import { useAuth } from '../../hooks/useAuth';
import { DashboardHeader, DashboardLinks, UnavailableMetrics } from '../common/dashboard/DashboardSections';
import PersonalAccount from '../common/dashboard/PersonalAccount';

const destinations = ['benefits', 'sponsored-services', 'health', 'bookings', 'history', 'dependents', 'smart-ring', 'subscription'];

export default function UserDashboardCom() {
    const { session } = useAuth();
    return <div className="dash-workspace">
        <DashboardHeader label="Member portal" title={session?.user.name ? `Welcome, ${session.user.name}` : 'Your healthcare workspace'}
            description="Review your membership and open your healthcare modules." />
        <div className="dash-columns dash-personal-columns">
            <DashboardLinks title="Your healthcare modules" targets={destinations} samplePaths={destinations} />
            <PersonalAccount />
        </div>
        <UnavailableMetrics title="Personal health information"
            reason="The portal has no live personal health records, appointments, or wearable readings to show on this dashboard."
            items={['Verified benefits and eligibility', 'Upcoming appointments and booking history', 'Health measurements and wearable data']} />
    </div>;
}
