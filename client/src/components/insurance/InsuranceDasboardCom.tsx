import { DashboardHeader, DashboardLinks, UnavailableMetrics } from '../common/dashboard/DashboardSections';
import PersonalAccount from '../common/dashboard/PersonalAccount';

const destinations = ['corporate-management', 'user-management', 'sponsored-services', 'healthcheckups', 'other-services', 'history'];

export default function InsuranceDasboardCom() {
    return <div className="dash-workspace">
        <DashboardHeader label="Insurance Broker" title="Broker overview" description="Review your broker account and open your authorized service modules." />
        <div className="dash-columns dash-personal-columns">
            <PersonalAccount />
            <UnavailableMetrics title="Portfolio reporting"
                reason="Broker-to-corporate and corporate-to-member assignments cannot be verified in the current database."
                items={['Assigned corporate organizations', 'Covered members and enrollment trends', 'Sponsored-service and checkup utilization']} />
        </div>
        <DashboardLinks title="Broker workspace" targets={destinations} samplePaths={destinations} />
    </div>;
}
