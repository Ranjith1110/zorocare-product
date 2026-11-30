import { DashboardHeader, DashboardLinks, UnavailableMetrics } from '../common/dashboard/DashboardSections';
import PersonalAccount from '../common/dashboard/PersonalAccount';

const destinations = ['user-management', 'sponsored-services', 'healthcheckups', 'other-services', 'wellness-services', 'care-programs', 'dental', 'history'];

export default function CorporateDashboardCom() {
    return <div className="dash-workspace">
        <DashboardHeader label="Corporate Partner" title="Employee healthcare overview" description="Review your organization’s account and access the services available to your portal." />
        <div className="dash-columns dash-personal-columns">
            <PersonalAccount />
            <DashboardLinks title="Employee healthcare modules" targets={destinations} samplePaths={destinations} />
        </div>
        <UnavailableMetrics title="Employee health reporting"
            reason="The current database has no verified employee relationship or healthcare usage records for this organization."
            items={['Linked employees and enrollments', 'Health checkup participation', 'Sponsored-service utilization and history']} />
    </div>;
}
