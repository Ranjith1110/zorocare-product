import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import ServiceDetailShell from '../ServiceDetailShell';
import type { ServiceDetailProps } from '../serviceTypes';
import { mountingRole } from '../../../care/careApi';
import { PartnerManager } from '../../../care/PartnerManagement';
import { ServiceRequests } from '../../../care/ServiceRequests';
import { RulesPanel, ServiceOverview } from '../../../care/ServiceTabs';
const tabs = ['Overview', 'Dental Clinic Partner', 'Dental Clinic Request', 'History', 'Settings'].map(label => ({ id: label, label }));

const rules: [string, string][] = [
    ['Eligibility', 'Only verified, active clinics that offer the requested service can be assigned or shown to users.'],
    ['Lifecycle', 'Pending, Confirmed, Completed. A request can be rejected or cancelled with a reason.'],
    ['Appointments', 'The date and time are the user preference. They are not guaranteed until the request is Confirmed, and a request cannot be completed before its date.'],
    ['Records', 'Requests are never deleted. History keeps the clinic and service as they were recorded.'],
];

export default function DentalServicesDetails({ service }: ServiceDetailProps) {
    const [tab, setTab] = useState('Overview');
    const role = mountingRole(useLocation().pathname);
    return <ServiceDetailShell service={service} kpis={[]} tabs={tabs} activeTab={tab} onTabChange={setTab}>
        {tab === 'Overview' ? <ServiceOverview role={role} service="dental" /> : tab === 'Dental Clinic Partner' ? <PartnerManager role={role} service="dental" />
            : tab === 'Dental Clinic Request' ? <ServiceRequests role={role} service="dental" scope="open" /> : tab === 'History' ? <ServiceRequests role={role} service="dental" scope="history" />
            : <RulesPanel title="Dental care rules" rules={rules} />}
    </ServiceDetailShell>;
}
